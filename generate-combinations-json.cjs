/**
 * 生成所有有效组合并导出为JSON文件
 * 用于后续的查询和分析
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

// 使用真实关系编码算法的生成器
class RealRelationEncodingGenerator {
  constructor() {
    const data = loadPrecomputedData();
    this.validGroups = data.validGroups;
    this.compatibilityTable = data.compatibilityTable;
    
    // 构建按入口代码分组的映射（与test-encoding-count-real.js保持一致）
    this.groupsByEntryCode = new Map();
    for (const group of this.validGroups) {
      if (!this.groupsByEntryCode.has(group.entryCode)) {
        this.groupsByEntryCode.set(group.entryCode, []);
      }
      this.groupsByEntryCode.get(group.entryCode).push(group);
    }
    
    console.log(`加载了 ${this.validGroups.length} 个有效连接组`);
    console.log(`兼容性表维度: ${this.compatibilityTable.length}×${this.compatibilityTable[0].length}×${this.compatibilityTable[0][0].length}×${this.compatibilityTable[0][0][0].length}`);
  }

  getValidConnectionGroups() {
    return this.validGroups;
  }

  // 使用与test-encoding-count-real.js相同的兼容性检查逻辑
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
      
      // 处理连接组的编码（与test-encoding-count-real.js保持一致）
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

class JSONStorageManager {
  constructor() {
    this.combinations = [];
    this.connectionGroups = [];
    this.stats = null;
  }

  addConnectionGroups(groups) {
    // 添加0连接组（如果不存在）
    const hasZeroGroup = groups.some(group => group.id === 0);
    if (!hasZeroGroup) {
      this.connectionGroups.push({
        id: 0,
        encoding: 0,
        entryCode: 0,
        exitCode: 0,
        entryPattern: 0,
        exitPattern: 0,
        connections: []
      });
    }
    
    // 添加所有连接组
    this.connectionGroups.push(...groups.map(group => ({
      id: group.id,
      encoding: group.encoding,
      entryCode: group.entryCode,
      exitCode: group.exitCode,
      entryPattern: group.entryPattern,
      exitPattern: group.exitPattern,
      connections: group.connections || []
    })));
    
    const totalGroups = hasZeroGroup ? groups.length : groups.length + 1;
    console.log(`准备了 ${totalGroups} 个连接组（包括0连接组）`);
  }

  addCombination(sequence, encodingBits) {
    const zeroCount = sequence.filter(g => g.id === 0).length;
    const hasZeroGroups = zeroCount > 0;
    
    // 将36位布尔数组转换为字符串（更紧凑的存储）
    const encodingString = encodingBits.map(b => b ? '1' : '0').join('');
    
    this.combinations.push({
      id: this.combinations.length + 1,
      groups: [sequence[0].id, sequence[1].id, sequence[2].id, sequence[3].id],
      encoding: encodingString,
      zeroCount: zeroCount,
      hasZeroGroups: hasZeroGroups
    });
  }

  setStats(stats) {
    this.stats = {
      totalCombinations: stats.totalCombinations,
      generationTimeSeconds: stats.generationTimeSeconds,
      combinationsPerSecond: stats.combinationsPerSecond,
      zeroGroupCombinations: stats.zeroGroupCombinations,
      nonZeroCombinations: stats.nonZeroCombinations,
      generatedAt: new Date().toISOString()
    };
  }

  async saveToJSON() {
    // 确保config目录存在
    const configDir = path.join(__dirname, 'src/config');
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    const outputData = {
      metadata: {
        description: "All valid slot machine pattern combinations using real relation encoding algorithm",
        algorithm: "Real Relation Encoding with 4D Compatibility Table",
        generatedBy: "generate-combinations-json.cjs",
        ...this.stats
      },
      connectionGroups: this.connectionGroups,
      combinations: this.combinations
    };
    
    const outputPath = path.join(configDir, 'slot-combinations.json');
    
    console.log('正在保存JSON文件...');
    const jsonString = JSON.stringify(outputData, null, 2);
    fs.writeFileSync(outputPath, jsonString, 'utf8');
    
    const fileSizeMB = (fs.statSync(outputPath).size / 1024 / 1024).toFixed(2);
    console.log(`✅ JSON文件已保存: ${outputPath}`);
    console.log(`📁 文件大小: ${fileSizeMB} MB`);
    
    return outputPath;
  }
}

class CombinationsJSONGenerator {
  constructor() {
    this.generator = new RealRelationEncodingGenerator();
    this.validGroups = this.generator.getValidConnectionGroups();
    this.compatibilityTable = this.generator.compatibilityTable;
    this.storage = new JSONStorageManager();
    
    // 使用与test-encoding-count-real.js完全一致的0连接组
    this.zeroGroup = {
      id: 0,
      encoding: Array(9).fill(false),
      entryCode: 0,
      exitCode: 0,
      entryPattern: 0,
      exitPattern: 0,
      connections: []
    };
    
    console.log(`初始化完成: ${this.validGroups.length} 个有效连接组 + 1个0连接组`);
  }

  // 计算需要处理的总序列数量（使用与生成完全相同的遍历逻辑）
  calculateTotalSequences() {
    console.log('🔢 正在计算需要处理的序列总数...');
    let totalCount = 0;
    
    // 使用与generateAndStore中traverse完全相同的遍历逻辑
    const traverse = (currentSequence, level) => {
      // 支持1-4个连接组的序列，后面可以用0连接组填充
      if (level >= 1 && level <= 4) {
        totalCount++;
      }

      // 如果还没到最大长度，继续添加连接组
      if (level < 4) {
        // 选择下一个连接组（与生成过程完全一致）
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

    // 开始计算
    traverse([], 0);
    
    return totalCount;
  }

  // 等待用户确认
  async waitForUserConfirmation(totalSequences) {
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log('\n📊 序列处理预估信息:');
    console.log(`总序列数量: ${totalSequences.toLocaleString()}`);
    console.log(`预估处理时间: ${Math.ceil(totalSequences / 50000)} 秒 (约 ${Math.ceil(totalSequences / 50000 / 60)} 分钟)`);
    console.log(`JSON文件大小预估: ${Math.ceil(totalSequences * 100 / 1024 / 1024)} MB`);
    console.log(`处理速度预估: ~50,000 序列/秒 (JSON比SQLite快很多)`);

    return new Promise((resolve) => {
      rl.question('\n❓ 是否继续生成JSON文件？(y/n): ', (answer) => {
        rl.close();
        resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
      });
    });
  }

  async generateAndStore() {
    // 首先计算总序列数量
    const totalSequences = this.calculateTotalSequences();
    
    // 等待用户确认
    const shouldContinue = await this.waitForUserConfirmation(totalSequences);
    
    if (!shouldContinue) {
      console.log('❌ 用户取消了JSON生成操作');
      return { cancelled: true };
    }

    console.log('\n✅ 用户确认继续，开始生成JSON文件...');
    
    const startTime = Date.now();
    let processedCount = 0;
    let zeroGroupCount = 0;
    let lastReportTime = Date.now();
    
    console.log('开始生成并存储到内存...');

    // 添加连接组定义
    this.storage.addConnectionGroups(this.validGroups);

    // 递归遍历所有连接组序列
    const traverse = (currentSequence, level) => {
      // 支持1-4个连接组的序列，后面可以用0连接组填充
      if (level >= 1 && level <= 4) {
        // 用0连接组填充到4个位置
        const paddedSequence = [...currentSequence];
        while (paddedSequence.length < 4) {
          paddedSequence.push(this.zeroGroup);
        }

        // 转换为36位编码
        const encoding = this.generator.sequenceToFullEncoding(paddedSequence);
        
        // 存储到内存
        this.storage.addCombination(paddedSequence, encoding);
        
        processedCount++;
        if (paddedSequence.some(g => g.id === 0)) {
          zeroGroupCount++;
        }

        // 每100万次或每30秒输出进度
        const currentTime = Date.now();
        if (processedCount % 1000000 === 0 || currentTime - lastReportTime > 30000) {
          const timeElapsed = (currentTime - startTime) / 1000;
          const rate = processedCount / timeElapsed;
          const progress = ((processedCount / totalSequences) * 100).toFixed(2);
          const remainingTime = Math.ceil((totalSequences - processedCount) / rate);
          
          console.log(`进度: 已处理 ${processedCount.toLocaleString()} / ${totalSequences.toLocaleString()} 个序列 (${progress}%)`);
          console.log(`      包含0连接组: ${zeroGroupCount.toLocaleString()} 个`);
          console.log(`      处理速度: ${Math.round(rate).toLocaleString()} 序列/秒`);
          console.log(`      已耗时: ${timeElapsed.toFixed(1)}秒`);
          console.log(`      预计剩余: ${Math.floor(remainingTime / 60)}分${remainingTime % 60}秒`);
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

    const stats = {
      totalCombinations: processedCount,
      generationTimeSeconds: timeSpent / 1000,
      combinationsPerSecond: Math.round(processedCount / (timeSpent / 1000)),
      zeroGroupCombinations: zeroGroupCount,
      nonZeroCombinations: processedCount - zeroGroupCount
    };

    // 保存统计信息
    this.storage.setStats(stats);

    console.log('\n=== 内存生成完成，开始保存JSON文件 ===');
    console.log(`总序列数: ${stats.totalCombinations.toLocaleString()}`);
    console.log(`包含0连接组: ${stats.zeroGroupCombinations.toLocaleString()}`);
    console.log(`纯有效连接组: ${stats.nonZeroCombinations.toLocaleString()}`);
    console.log(`总耗时: ${stats.generationTimeSeconds.toFixed(2)}秒`);
    console.log(`平均速度: ${stats.combinationsPerSecond.toLocaleString()} 序列/秒`);

    // 保存到JSON文件
    const outputPath = await this.storage.saveToJSON();

    console.log('\n=== JSON文件生成完成 ===');
    console.log(`📁 输出文件: ${outputPath}`);
    console.log(`📊 数据包含 ${stats.totalCombinations.toLocaleString()} 个组合记录`);
    console.log('可以直接加载JSON进行后续分析和使用');

    return { ...stats, outputPath };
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

// 运行生成器
async function main() {
  try {
    console.log('📄 JSON组合文件生成开始（使用真实兼容性数据）...\n');
    
    const generator = new CombinationsJSONGenerator();
    const result = await generator.generateAndStore();
    
    if (result.cancelled) {
      console.log('操作已取消');
      return;
    }
    
    console.log('\n✅ JSON文件生成完成！');
    console.log(`🎯 使用真实关系编码算法，生成了 ${result.totalCombinations.toLocaleString()} 个组合记录`);
    console.log(`📁 文件位置: ${result.outputPath}`);
    console.log('🚀 JSON格式加载速度比SQLite快很多，适合频繁查询使用');
    
    // 显示使用示例
    console.log('\n📋 使用示例:');
    console.log('```javascript');
    console.log('const data = JSON.parse(fs.readFileSync("src/config/slot-combinations.json"));');
    console.log('console.log(`总组合数: ${data.combinations.length}`);');
    console.log('const nonZeroCombinations = data.combinations.filter(c => !c.hasZeroGroups);');
    console.log('const group1Stats = data.combinations.reduce((acc, c) => {');
    console.log('  acc[c.groups[0]] = (acc[c.groups[0]] || 0) + 1;');
    console.log('  return acc;');
    console.log('}, {});');
    console.log('```');
    
  } catch (error) {
    console.error('❌ JSON文件生成失败:', error.message);
    console.error('错误详情:', error);
  }
}

// 执行生成
main();