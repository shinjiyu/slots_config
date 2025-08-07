/**
 * 编码计数测试脚本
 * 直接运行测试，输出结果到控制台
 */

// 模拟必要的类型和接口
class MockRelationEncodingGenerator {
  getValidConnectionGroups() {
    // 模拟127个有效连接组
    const groups = [];
    for (let i = 1; i <= 127; i++) {
      groups.push({
        id: i,
        encoding: i,
        entryCode: (i % 7) + 1,
        exitCode: ((i + 1) % 7) + 1,
        entryPattern: i % 4,
        exitPattern: (i + 1) % 4,
        connections: [`connection_${i}`]
      });
    }
    return groups;
  }

  getCompatibilityTable() {
    // 简化的兼容性表，假设大部分组合都兼容
    const table = {};
    for (let exit = 1; exit <= 7; exit++) {
      table[exit] = {};
      for (let entry = 1; entry <= 7; entry++) {
        table[exit][entry] = {};
        for (let exitPattern = 0; exitPattern < 4; exitPattern++) {
          table[exit][entry][exitPattern] = {};
          for (let entryPattern = 0; entryPattern < 4; entryPattern++) {
            // 简单的兼容性规则：相邻代码兼容
            table[exit][entry][exitPattern][entryPattern] = Math.abs(exit - entry) <= 2;
          }
        }
      }
    }
    return table;
  }

  getCompatibleNextGroups(currentGroup) {
    // 简化的兼容性检查
    return this.getValidConnectionGroups().filter(group => {
      return Math.abs(currentGroup.exitCode - group.entryCode) <= 2;
    });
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
    this.compatibilityTable = this.generator.getCompatibilityTable();
    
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
    const uniqueEncodings = new Set();
    let processedCount = 0;
    
    console.log('开始计算不同编码结果的数量...');
    
    // 估算总组合数
    const estimatedTotal = this.estimateTotalCombinations();
    console.log(`估算总组合数: ${estimatedTotal.toLocaleString()}`);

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
        uniqueEncodings.add(encodingString);
        
        processedCount++;

        // 进度输出
        if (processedCount % 10000 === 0) {
          const progress = (processedCount / estimatedTotal * 100).toFixed(1);
          console.log(`进度: ${progress}% (${processedCount.toLocaleString()}/${estimatedTotal.toLocaleString()})`);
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
      uniqueEncodings: uniqueEncodings.size,
      timeSpent
    };

    console.log('\n=== 计算完成 ===');
    console.log(`总序列数: ${result.totalSequences.toLocaleString()}`);
    console.log(`不同编码数: ${result.uniqueEncodings.toLocaleString()}`);
    console.log(`重复率: ${((1 - result.uniqueEncodings / result.totalSequences) * 100).toFixed(2)}%`);
    console.log(`耗时: ${(timeSpent / 1000).toFixed(2)}秒`);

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

  estimateTotalCombinations() {
    // 新的估算方法：考虑1-4个有效连接组的所有可能组合
    let totalCombinations = 0;
    
    // 1个有效连接组 + 3个0连接组
    totalCombinations += this.validGroups.length;
    
    // 2个有效连接组 + 2个0连接组 (简化估算)
    const avgCompatible = 20; // 假设平均每个组有20个兼容组
    totalCombinations += this.validGroups.length * avgCompatible;
    
    // 3个有效连接组 + 1个0连接组
    totalCombinations += this.validGroups.length * avgCompatible * avgCompatible;
    
    // 4个有效连接组
    totalCombinations += this.validGroups.length * avgCompatible * avgCompatible * avgCompatible;
    
    return totalCombinations;
  }
}

// 运行测试
async function runTest() {
  try {
    console.log('🧮 编码计数测试开始...\n');
    
    const test = new EncodingCountTest();
    const result = await test.countUniqueEncodings();
    
    console.log('\n✅ 测试完成！');
    console.log(`在关系编码算法下，共遍历了 ${result.totalSequences.toLocaleString()} 个序列组合，`);
    console.log(`产生了 ${result.uniqueEncodings.toLocaleString()} 个不同的36位编码结果。`);
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

// 执行测试
runTest();