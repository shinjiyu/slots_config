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
    

    console.log(`加载了 ${this.validGroups.length} 个有效连接组`);
    console.log(`兼容性表维度: ${this.compatibilityTable.length}×${this.compatibilityTable[0].length}×${this.compatibilityTable[0][0].length}×${this.compatibilityTable[0][0][0].length}`);
  }

  getValidConnectionGroups() {
    return this.validGroups;
  }

  // 使用与test-encoding-count-real.js相同的兼容性检查逻辑
  getCompatibleNextGroups(currentGroup) {
    const compatibleGroups = [];
    
    for (const group of this.validGroups) {
         if (this.compatibilityTable[currentGroup.exitCode] &&
          this.compatibilityTable[currentGroup.exitCode][group.entryCode] &&
          this.compatibilityTable[currentGroup.exitCode][group.entryCode][currentGroup.exitPattern] &&
          this.compatibilityTable[currentGroup.exitCode][group.entryCode][currentGroup.exitPattern][group.entryPattern]) 
          {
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
   this.connectionGroups.push(this.zeroGroup);
    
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
    
    const totalGroups =  groups.length + 1;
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
    
    // 将数据分成多个文件保存，避免JSON.stringify的字符串长度限制
    console.log('正在保存JSON文件（分块模式）...');
    
    // 1. 保存元数据和连接组
    const metadataPath = path.join(configDir, 'slot-combinations-metadata.json');
    const metadataData = {
      metadata: {
        description: "All valid slot machine pattern combinations using real relation encoding algorithm",
        algorithm: "Real Relation Encoding with 4D Compatibility Table",
        generatedBy: "generate-combinations-json.cjs",
        ...this.stats
      },
      connectionGroups: this.connectionGroups
    };
    
    fs.writeFileSync(metadataPath, JSON.stringify(metadataData, null, 2), 'utf8');
    console.log(`✅ 元数据和连接组已保存: ${metadataPath}`);
    
    // 2. 将组合数据分块保存
    const CHUNK_SIZE = 100000; // 每个文件保存10万条记录
    const totalChunks = Math.ceil(this.combinations.length / CHUNK_SIZE);
    console.log(`总组合数: ${this.combinations.length}, 分为 ${totalChunks} 个文件保存`);
    
    const combinationsDir = path.join(configDir, 'slot-combinations-chunks');
    if (!fs.existsSync(combinationsDir)) {
      fs.mkdirSync(combinationsDir, { recursive: true });
    }
    
    // 创建索引文件
    const indexPath = path.join(configDir, 'slot-combinations-index.json');
    const indexData = {
      totalCombinations: this.combinations.length,
      chunkSize: CHUNK_SIZE,
      totalChunks: totalChunks,
      chunkFiles: []
    };
    
    // 分块保存组合数据
    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, this.combinations.length);
      const chunk = this.combinations.slice(start, end);
      
      const chunkFileName = `combinations-chunk-${i+1}.json`;
      const chunkPath = path.join(combinationsDir, chunkFileName);
      
      fs.writeFileSync(chunkPath, JSON.stringify(chunk), 'utf8');
      
      indexData.chunkFiles.push({
        fileName: chunkFileName,
        startId: chunk[0].id,
        endId: chunk[chunk.length - 1].id,
        count: chunk.length
      });
      
      console.log(`✅ 已保存分块 ${i+1}/${totalChunks}: ${chunkPath}`);
    }
    
    // 保存索引文件
    fs.writeFileSync(indexPath, JSON.stringify(indexData, null, 2), 'utf8');
    console.log(`✅ 索引文件已保存: ${indexPath}`);
    
    // 创建一个加载器脚本，方便用户使用
    const loaderPath = path.join(configDir, 'load-combinations.js');
    const loaderScript = `
/**
 * 组合数据加载器
 * 用于加载分块保存的组合数据
 */
const fs = require('fs');
const path = require('path');

class CombinationsLoader {
  constructor() {
    this.metadata = null;
    this.connectionGroups = null;
    this.index = null;
    this.loadedChunks = new Map();
  }
  
  /**
   * 加载元数据和连接组
   */
  loadMetadata() {
    if (this.metadata) return this.metadata;
    
    const metadataPath = path.join(__dirname, 'slot-combinations-metadata.json');
    const data = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    
    this.metadata = data.metadata;
    this.connectionGroups = data.connectionGroups;
    
    return this.metadata;
  }
  
  /**
   * 加载索引文件
   */
  loadIndex() {
    if (this.index) return this.index;
    
    const indexPath = path.join(__dirname, 'slot-combinations-index.json');
    this.index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    
    return this.index;
  }
  
  /**
   * 加载指定的分块
   * @param {number} chunkIndex - 分块索引（从0开始）
   */
  loadChunk(chunkIndex) {
    if (this.loadedChunks.has(chunkIndex)) {
      return this.loadedChunks.get(chunkIndex);
    }
    
    const index = this.loadIndex();
    if (chunkIndex < 0 || chunkIndex >= index.totalChunks) {
      throw new Error(\`分块索引超出范围: \${chunkIndex}\`);
    }
    
    const chunkInfo = index.chunkFiles[chunkIndex];
    const chunkPath = path.join(__dirname, 'slot-combinations-chunks', chunkInfo.fileName);
    const chunk = JSON.parse(fs.readFileSync(chunkPath, 'utf8'));
    
    this.loadedChunks.set(chunkIndex, chunk);
    return chunk;
  }
  
  /**
   * 根据ID获取组合
   * @param {number} id - 组合ID
   */
  getCombinationById(id) {
    const index = this.loadIndex();
    
    // 二分查找确定分块
    let left = 0;
    let right = index.chunkFiles.length - 1;
    
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const chunkInfo = index.chunkFiles[mid];
      
      if (id >= chunkInfo.startId && id <= chunkInfo.endId) {
        // 找到包含该ID的分块
        const chunk = this.loadChunk(mid);
        return chunk.find(c => c.id === id);
      }
      
      if (id < chunkInfo.startId) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    }
    
    return null; // 未找到
  }
  
  /**
   * 获取指定范围的组合
   * @param {number} start - 起始索引
   * @param {number} count - 获取数量
   */
  getCombinationsRange(start, count) {
    const index = this.loadIndex();
    const result = [];
    
    let remainingCount = count;
    let currentIndex = start;
    
    while (remainingCount > 0 && currentIndex < index.totalCombinations) {
      // 确定当前索引所在的分块
      const chunkIndex = Math.floor(currentIndex / index.chunkSize);
      const offsetInChunk = currentIndex % index.chunkSize;
      
      if (chunkIndex >= index.totalChunks) break;
      
      // 加载分块
      const chunk = this.loadChunk(chunkIndex);
      
      // 计算在当前分块中要获取的数量
      const availableInChunk = chunk.length - offsetInChunk;
      const countFromChunk = Math.min(availableInChunk, remainingCount);
      
      // 添加到结果中
      for (let i = 0; i < countFromChunk; i++) {
        result.push(chunk[offsetInChunk + i]);
      }
      
      // 更新计数
      remainingCount -= countFromChunk;
      currentIndex += countFromChunk;
    }
    
    return result;
  }
  
  /**
   * 获取所有组合（警告：可能非常大）
   */
  getAllCombinations() {
    console.warn('警告：获取所有组合可能会消耗大量内存！');
    
    const index = this.loadIndex();
    let allCombinations = [];
    
    for (let i = 0; i < index.totalChunks; i++) {
      const chunk = this.loadChunk(i);
      allCombinations = allCombinations.concat(chunk);
    }
    
    return allCombinations;
  }
  
  /**
   * 按条件过滤组合（高效实现）
   * @param {Function} filterFn - 过滤函数
   * @param {number} limit - 最大返回数量
   */
  filterCombinations(filterFn, limit = Infinity) {
    const index = this.loadIndex();
    const result = [];
    
    for (let i = 0; i < index.totalChunks; i++) {
      if (result.length >= limit) break;
      
      const chunk = this.loadChunk(i);
      const filteredFromChunk = chunk.filter(filterFn);
      
      // 添加到结果中，但不超过限制
      const remaining = limit - result.length;
      result.push(...filteredFromChunk.slice(0, remaining));
    }
    
    return result;
  }
  
  /**
   * 获取统计信息
   */
  getStats() {
    this.loadMetadata();
    this.loadIndex();
    
    return {
      ...this.metadata,
      totalCombinations: this.index.totalCombinations,
      totalChunks: this.index.totalChunks,
      chunkSize: this.index.chunkSize
    };
  }
}

// 导出加载器
module.exports = new CombinationsLoader();
`;
    
    fs.writeFileSync(loaderPath, loaderScript, 'utf8');
    console.log(`✅ 加载器脚本已保存: ${loaderPath}`);
    
    // 计算总大小
    let totalSizeMB = 0;
    
    // 元数据文件大小
    totalSizeMB += fs.statSync(metadataPath).size / (1024 * 1024);
    
    // 索引文件大小
    totalSizeMB += fs.statSync(indexPath).size / (1024 * 1024);
    
    // 所有分块文件大小
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(combinationsDir, `combinations-chunk-${i+1}.json`);
      totalSizeMB += fs.statSync(chunkPath).size / (1024 * 1024);
    }
    
    console.log(`📁 总文件大小: ${totalSizeMB.toFixed(2)} MB`);
    
    return {
      metadataPath,
      indexPath,
      combinationsDir,
      totalChunks,
      totalSizeMB: totalSizeMB.toFixed(2)
    };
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
      id: -1,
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
      if (level === 4) {
        let pass = true;
        for(let i = 0; i < 3; i++) {
          {
            if(currentSequence[i].exitPattern !== currentSequence[i+1].entryPattern &&  currentSequence[i+1].id!=-1) 
            {
              pass = false

              const c = currentSequence[i];
              const n = currentSequence[i+1];

              const mask = this.generator.compatibilityTable[c.exitCode][n.entryCode][c.exitPattern][n.entryPattern]

              console.log(`不满足c.id:${c.id} n.id:${n.id} mask:${mask}`);

              
            }
          }
        }

         if(!pass)
          {
            console.log('不满足要求')

            return;
          }
        totalCount++;
      }

      // 如果还没到最大长度，继续添加连接组
      if (level < 4) {
        // 选择下一个连接组（与生成过程完全一致）
        const candidateGroups = level === 0 ?
          this.validGroups : // 第一个位置只能选择有效连接组
          this.getEnhancedCompatibleGroups(currentSequence[level - 1]); // 后续位置使用增强兼容性
        

        let temp = 0;

        for (const group of candidateGroups) {
          currentSequence.push(group);
          traverse(currentSequence, level + 1);
          currentSequence.pop();
          if(level === 1)
          {
            temp ++;
          }
        }

        if(level=== 1)
        {
          console.log(`${currentSequence[0].id} 找到了: ${temp} 个后续`);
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
      if (level === 4) {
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
        if (paddedSequence.some(g => g.id === this.zeroGroup.id)) {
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

    // 保存到JSON文件（分块模式）
    const result = await this.storage.saveToJSON();

    console.log('\n=== JSON文件生成完成（分块模式） ===');
    console.log(`📁 元数据文件: ${result.metadataPath}`);
    console.log(`📁 索引文件: ${result.indexPath}`);
    console.log(`📁 分块目录: ${result.combinationsDir} (${result.totalChunks}个分块)`);
    console.log(`📊 数据包含 ${stats.totalCombinations.toLocaleString()} 个组合记录`);
    console.log(`📦 总文件大小: ${result.totalSizeMB} MB`);
    console.log('可以使用load-combinations.js加载器脚本进行后续分析和使用');

    return { ...stats, outputPath: result.outputPath};
  }

  getEnhancedCompatibleGroups(currentGroup) {
    if (currentGroup.id === this.zeroGroup.id) {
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