/**
 * 编码计数测试脚本（内存高效版）
 * 使用Bloom Filter近似计数，避免内存限制
 * 使用真实的关系编码算法兼容性表
 */

const fs = require('fs');
const path = require('path');

// 加载预计算的关系数据
function loadPrecomputedData() {
  const fullDataPath = path.join(__dirname, 'src/config/precomputed-relation-data.json');
  const lightDataPath = path.join(__dirname, 'src/config/relation-data-light.json');
  
  try {
    if (fs.existsSync(fullDataPath)) {
      console.log('加载完整预计算数据...');
      return JSON.parse(fs.readFileSync(fullDataPath, 'utf8'));
    } else if (fs.existsSync(lightDataPath)) {
      console.log('加载轻量级预计算数据...');
      return JSON.parse(fs.readFileSync(lightDataPath, 'utf8'));
    } else {
      throw new Error('未找到预计算数据文件');
    }
  } catch (error) {
    console.error('加载预计算数据失败:', error.message);
    throw error;
  }
}

// 简单的Bloom Filter实现
class BloomFilter {
  constructor(size = 50000000, hashFunctions = 3) {
    this.size = size;
    this.hashFunctions = hashFunctions;
    this.bitArray = new Uint8Array(Math.ceil(size / 8));
    this.estimatedCount = 0;
    this.totalInserts = 0;
  }

  // 简单的哈希函数
  hash(str, seed) {
    let hash = seed;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash + str.charCodeAt(i)) & 0xffffffff;
    }
    return Math.abs(hash) % this.size;
  }

  // 添加元素
  add(item) {
    let wasNew = true;
    for (let i = 0; i < this.hashFunctions; i++) {
      const index = this.hash(item, i);
      const byteIndex = Math.floor(index / 8);
      const bitIndex = index % 8;
      
      if (this.bitArray[byteIndex] & (1 << bitIndex)) {
        wasNew = false;
      } else {
        this.bitArray[byteIndex] |= (1 << bitIndex);
      }
    }
    
    this.totalInserts++;
    if (wasNew) {
      this.estimatedCount++;
    }
    
    return wasNew;
  }

  // 估算唯一元素数量
  getEstimatedCount() {
    return this.estimatedCount;
  }
}

// 使用真实关系编码算法的生成器
class RealRelationEncodingGenerator {
  constructor() {
    const data = loadPrecomputedData();
    this.validGroups = data.validGroups;
    this.compatibilityTable = data.compatibilityTable;
    console.log(`加载了 ${this.validGroups.length} 个有效连接组`);
    console.log(`兼容性表维度: ${this.compatibilityTable.length}×${this.compatibilityTable[0].length}×${this.compatibilityTable[0][0].length}×${this.compatibilityTable[0][0][0].length}`);
  }

  getValidConnectionGroups() {
    return this.validGroups;
  }

  getCompatibleNextGroups(currentGroup) {
    const compatibleGroups = [];
    
    for (const group of this.validGroups) {
      const entryCode = group.entryCode;
      const entryPattern = group.entryPattern;
      
      // 使用真实的4维兼容性表进行检查
      if (this.compatibilityTable[currentGroup.exitCode][entryCode][currentGroup.exitPattern][entryPattern]) {
        compatibleGroups.push(group);
      }
    }
    
    return compatibleGroups;
  }

  sequenceToFullEncoding(sequence) {
    // 将4个连接组序列转换为36位布尔数组
    const encoding = new Array(36).fill(false);
    
    for (let i = 0; i < 4; i++) {
      const group = sequence[i];
      const startBit = i * 9;
      
      // 将连接组的9位编码转换为布尔值
      for (let bit = 0; bit < 9; bit++) {
        encoding[startBit + bit] = (group.encoding & (1 << bit)) !== 0;
      }
    }
    
    return encoding;
  }
}

class EncodingCountTest {
  constructor() {
    this.generator = new MockRelationEncodingGenerator();
    this.validGroups = this.generator.getValidConnectionGroups();
    
    // 创建0连接组
    this.zeroGroup = {
      id: 0,
      encoding: 0,
      entryCode: 0,
      exitCode: 0,
      entryPattern: 0,
      exitPattern: 0,
      connections: []
    };
    
    console.log(`初始化完成: ${this.validGroups.length} 个有效连接组 + 1个0连接组`);
  }

  async countUniqueEncodings() {
    const startTime = Date.now();
    // 使用Bloom Filter进行近似计数
    const bloomFilter = new BloomFilter();
    let processedCount = 0;
    let lastReportTime = Date.now();
    
    console.log('开始计算不同编码结果的数量（使用Bloom Filter近似计数）...');

    // 递归遍历所有连接组序列
    const traverse = (currentSequence, level) => {
      // 支持1-4个连接组的序列，后面可以用0连接组填充
      if (level >= 1 && level <= 4) {
        // 用0连接组填充到4个位置
        const paddedSequence = [...currentSequence];
        while (paddedSequence.length < 4) {
          paddedSequence.push(this.zeroGroup);
        }

        // 转换为36位编码并记录
        const encoding = this.generator.sequenceToFullEncoding(paddedSequence);
        const encodingString = encoding.map(b => b ? '1' : '0').join('');
        
        // 使用Bloom Filter添加
        bloomFilter.add(encodingString);
        processedCount++;

        // 每100万次或每30秒输出进度
        const currentTime = Date.now();
        if (processedCount % 1000000 === 0 || currentTime - lastReportTime > 30000) {
          const timeElapsed = (currentTime - startTime) / 1000;
          const rate = processedCount / timeElapsed;
          console.log(`进度: 已处理 ${processedCount.toLocaleString()} 个序列`);
          console.log(`      估算不同编码: ${bloomFilter.getEstimatedCount().toLocaleString()} 个`);
          console.log(`      处理速度: ${Math.round(rate).toLocaleString()} 序列/秒`);
          console.log(`      耗时: ${timeElapsed.toFixed(1)}秒`);
          console.log('---');
          lastReportTime = currentTime;
        }
      }

      // 如果还没到最大长度，继续添加连接组
      if (level < 4) {
        // 选择下一个连接组
        const candidateGroups = level === 0 ?
          this.validGroups : // 第一个位置只能选择有效连接组
          this.getEnhancedCompatibleGroups(currentSequence[level - 1]); // 后续位置使用增强兼容性

        for (const group of candidateGroups) {
          currentSequence.push(group);
          traverse(currentSequence, level + 1);
          currentSequence.pop();
        }
      }
    };

    // 开始遍历
    traverse([], 0);

    const endTime = Date.now();
    const timeSpent = endTime - startTime;

    const result = {
      totalSequences: processedCount,
      estimatedUniqueEncodings: bloomFilter.getEstimatedCount(),
      timeSpent,
      estimatedDuplicateCount: processedCount - bloomFilter.getEstimatedCount(),
      estimatedCompressionRatio: ((bloomFilter.getEstimatedCount() / processedCount) * 100).toFixed(2)
    };

    console.log('\n=== 最终计算结果（Bloom Filter估算）===');
    console.log(`总序列数: ${result.totalSequences.toLocaleString()}`);
    console.log(`估算不同编码数: ${result.estimatedUniqueEncodings.toLocaleString()}`);
    console.log(`估算重复序列数: ${result.estimatedDuplicateCount.toLocaleString()}`);
    console.log(`估算编码压缩率: ${result.estimatedCompressionRatio}%`);
    console.log(`总耗时: ${(timeSpent / 1000).toFixed(2)}秒`);
    console.log(`平均速度: ${Math.round(result.totalSequences / (timeSpent / 1000)).toLocaleString()} 序列/秒`);

    console.log('\n注意：由于使用Bloom Filter，结果为近似值，实际唯一编码数可能略有差异');

    return result;
  }

  getEnhancedCompatibleGroups(currentGroup) {
    if (currentGroup.id === 0) {
      // 0连接组后面只能接0连接组
      return [this.zeroGroup];
    } else {
      // 有效连接组后面可以接兼容的有效连接组或0连接组
      const compatibleValid = this.generator.getCompatibleNextGroups(currentGroup);
      return [...compatibleValid, this.zeroGroup];
    }
  }
}

// 运行测试
async function runTest() {
  try {
    console.log('🧮 编码计数测试开始（内存高效版）...\n');
    
    const test = new EncodingCountTest();
    const result = await test.countUniqueEncodings();
    
    console.log('\n✅ 测试完成！');
    console.log(`使用真实关系编码算法，共遍历了 ${result.totalSequences.toLocaleString()} 个序列组合，`);
    console.log(`估算产生了 ${result.estimatedUniqueEncodings.toLocaleString()} 个不同的36位编码结果。`);
    console.log(`估算编码压缩效率: ${result.estimatedCompressionRatio}%`);
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error('错误详情:', error);
  }
}

// 执行测试
runTest();
