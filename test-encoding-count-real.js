/**
 * 编码计数测试脚本（使用真实兼容性表）
 * 基于实际的关系编码算法数据进行测试
 */

const fs = require('fs');
const path = require('path');

// 读取真实的预计算数据
function loadPrecomputedData() {
  try {
    const dataPath = path.join(__dirname, 'src/config/precomputed-relation-data.json');
    const rawData = fs.readFileSync(dataPath, 'utf8');
    return JSON.parse(rawData);
  } catch (error) {
    console.error('无法加载预计算数据:', error.message);
    console.log('尝试使用轻量版数据...');
    
    try {
      const lightDataPath = path.join(__dirname, 'src/config/relation-data-light.json');
      const rawData = fs.readFileSync(lightDataPath, 'utf8');
      return JSON.parse(rawData);
    } catch (lightError) {
      console.error('无法加载轻量版数据:', lightError.message);
      throw new Error('无法加载任何预计算数据文件');
    }
  }
}

// 真实的关系编码生成器
class RealRelationEncodingGenerator {
  constructor() {
    console.log('正在加载真实的预计算数据...');
    const data = loadPrecomputedData();
    
    this.validGroups = data.validGroups;
    this.compatibilityTable = data.compatibilityTable;
    
    // 创建0连接组
    this.zeroGroup = {
      id: 0,
      encoding: Array(9).fill(false),
      entryCode: 0,
      exitCode: 0,
      entryPattern: 0,
      exitPattern: 0,
      connections: []
    };
    
    // 构建按入口代码分组的映射
    this.groupsByEntryCode = new Map();
    for (const group of this.validGroups) {
      if (!this.groupsByEntryCode.has(group.entryCode)) {
        this.groupsByEntryCode.set(group.entryCode, []);
      }
      this.groupsByEntryCode.get(group.entryCode).push(group);
    }
    
    console.log(`✅ 数据加载完成:`);
    console.log(`   - 有效连接组: ${this.validGroups.length} 个`);
    console.log(`   - 兼容性表维度: ${this.compatibilityTable.length}×${this.compatibilityTable[0].length}×${this.compatibilityTable[0][0].length}×${this.compatibilityTable[0][0][0].length}`);
  }

  getValidConnectionGroups() {
    return this.validGroups;
  }

  getCompatibilityTable() {
    return this.compatibilityTable;
  }

  // 使用真实的兼容性表检查
  getCompatibleNextGroups(currentGroup) {
    const compatibleGroups = [];
    
    // 遍历所有可能的入口代码
    for (let entryCode = 0; entryCode <= 7; entryCode++) {
      // 检查4维兼容性表
      if (this.compatibilityTable[currentGroup.exitCode] &&
          this.compatibilityTable[currentGroup.exitCode][entryCode] &&
          this.compatibilityTable[currentGroup.exitCode][entryCode][currentGroup.exitPattern] &&
          this.compatibilityTable[currentGroup.exitCode][entryCode][currentGroup.exitPattern][currentGroup.entryPattern]) {
        
        // 获取该入口代码对应的所有连接组
        const groups = this.groupsByEntryCode.get(entryCode) || [];
        for (const group of groups) {
          if (group.entryPattern === currentGroup.exitPattern) {
            compatibleGroups.push(group);
          }
        }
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
      
      // 处理连接组的编码
      if (group.encoding) {
        if (Array.isArray(group.encoding)) {
          // 如果是布尔数组
          for (let bit = 0; bit < 9; bit++) {
            encoding[startBit + bit] = group.encoding[bit] || false;
          }
        } else if (typeof group.encoding === 'number') {
          // 如果是数字编码，转换为布尔值
          for (let bit = 0; bit < 9; bit++) {
            encoding[startBit + bit] = (group.encoding & (1 << bit)) !== 0;
          }
        }
      }
    }
    
    return encoding;
  }
}

class RealEncodingCountTest {
  constructor() {
    this.generator = new RealRelationEncodingGenerator();
    this.validGroups = this.generator.getValidConnectionGroups();
    this.compatibilityTable = this.generator.getCompatibilityTable();
    this.zeroGroup = this.generator.zeroGroup;
    
    console.log(`\n🔧 测试环境初始化完成:`);
    console.log(`   - 有效连接组: ${this.validGroups.length} 个`);
    console.log(`   - 0连接组: 1 个`);
    console.log(`   - 总连接组: ${this.validGroups.length + 1} 个`);
  }

  async countUniqueEncodings() {
    const startTime = Date.now();
    const uniqueEncodings = new Map();
    let processedCount = 0;
    let lastReportTime = Date.now();
    let zeroConnectionCount = 0;
    
    console.log('\n🚀 开始使用真实兼容性表计算编码数量...');
    console.log('📊 这将提供准确的关系编码算法性能数据\n');

    // 递归遍历所有连接组序列
    const traverse = (currentSequence, level) => {
      // 支持1-4个连接组的序列，后面可以用0连接组填充
      if (level >= 1 && level <= 4) {
        // 用0连接组填充到4个位置
        const paddedSequence = [...currentSequence];
        while (paddedSequence.length < 4) {
          paddedSequence.push(this.zeroGroup);
        }

        // 检查是否包含0连接组
        const hasZeroConnection = paddedSequence.some(group => group.id === 0);
        if (hasZeroConnection) {
          zeroConnectionCount++;
        }

        // 转换为36位编码并记录
        const encoding = this.generator.sequenceToFullEncoding(paddedSequence);
        const encodingString = encoding.map(b => b ? '1' : '0').join('');
        
        // 使用Map计数
        if (uniqueEncodings.has(encodingString)) {
          uniqueEncodings.set(encodingString, uniqueEncodings.get(encodingString) + 1);
        } else {
          uniqueEncodings.set(encodingString, 1);
        }
        
        processedCount++;

        // 每30秒或每100万次输出进度
        const currentTime = Date.now();
        if (processedCount % 1000000 === 0 || currentTime - lastReportTime > 30000) {
          const timeElapsed = (currentTime - startTime) / 1000;
          const rate = processedCount / timeElapsed;
          console.log(`📈 进度报告:`);
          console.log(`   已处理序列: ${processedCount.toLocaleString()}`);
          console.log(`   不同编码: ${uniqueEncodings.size.toLocaleString()}`);
          console.log(`   包含0连接: ${zeroConnectionCount.toLocaleString()}`);
          console.log(`   处理速度: ${Math.round(rate).toLocaleString()} 序列/秒`);
          console.log(`   耗时: ${timeElapsed.toFixed(1)}秒`);
          console.log(`   重复率: ${((1 - uniqueEncodings.size / processedCount) * 100).toFixed(2)}%`);
          console.log('   ---');
          lastReportTime = currentTime;
        }
      }

      // 如果还没到最大长度，继续添加连接组
      if (level < 4) {
        // 选择下一个连接组
        const candidateGroups = level === 0 ?
          this.validGroups : // 第一个位置只能选择有效连接组
          this.getEnhancedCompatibleGroups(currentSequence[level - 1]); // 后续位置使用真实兼容性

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
      uniqueEncodings: uniqueEncodings.size,
      zeroConnectionCount,
      timeSpent,
      duplicateCount: processedCount - uniqueEncodings.size,
      compressionRatio: ((uniqueEncodings.size / processedCount) * 100).toFixed(2)
    };

    console.log('\n🎯 === 真实兼容性表测试结果 ===');
    console.log(`总序列数: ${result.totalSequences.toLocaleString()}`);
    console.log(`不同编码数: ${result.uniqueEncodings.toLocaleString()}`);
    console.log(`包含0连接序列: ${result.zeroConnectionCount.toLocaleString()}`);
    console.log(`重复序列数: ${result.duplicateCount.toLocaleString()}`);
    console.log(`编码压缩率: ${result.compressionRatio}%`);
    console.log(`总耗时: ${(timeSpent / 1000).toFixed(2)}秒`);
    console.log(`平均速度: ${Math.round(result.totalSequences / (timeSpent / 1000)).toLocaleString()} 序列/秒`);

    // 与理论值对比
    const theoreticalMax = Math.pow(127, 4); // 127^4
    const actualVsTheoretical = (result.totalSequences / theoreticalMax * 100).toFixed(2);
    console.log(`\n📊 === 算法效率分析 ===`);
    console.log(`理论最大组合数: ${theoreticalMax.toLocaleString()} (127^4)`);
    console.log(`实际有效组合数: ${result.totalSequences.toLocaleString()}`);
    console.log(`兼容性过滤效率: ${actualVsTheoretical}%`);
    console.log(`搜索空间压缩比: ${Math.round(theoreticalMax / result.totalSequences).toLocaleString()}:1`);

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
async function runRealTest() {
  try {
    console.log('🔬 真实关系编码算法测试开始...\n');
    
    const test = new RealEncodingCountTest();
    const result = await test.countUniqueEncodings();
    
    console.log('\n✅ === 测试完成 ===');
    console.log(`🎉 使用真实兼容性表，共遍历了 ${result.totalSequences.toLocaleString()} 个有效序列组合，`);
    console.log(`🎯 产生了 ${result.uniqueEncodings.toLocaleString()} 个不同的36位编码结果。`);
    console.log(`📈 编码压缩效率: ${result.compressionRatio}%`);
    console.log(`⚡ 这是关系编码算法的真实性能表现！`);
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error('错误详情:', error);
    
    // 提供故障排除建议
    console.log('\n🔧 故障排除建议:');
    console.log('1. 确保 src/config/precomputed-relation-data.json 文件存在');
    console.log('2. 确保 src/config/relation-data-light.json 文件存在');
    console.log('3. 检查文件路径是否正确');
    console.log('4. 确保JSON文件格式正确');
  }
}

// 执行测试
runRealTest();