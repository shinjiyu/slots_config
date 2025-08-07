/**
 * 创建SQLite数据库并存储遍历结果
 * 用于后续的查询和分析
 * 使用真实的关系编码算法兼容性表
 */

const sqlite3 = require('sqlite3').verbose();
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

class SQLiteStorageManager {
  constructor(dbPath = 'slot_combinations.db') {
    this.dbPath = dbPath;
    this.db = null;
    this.insertStmt = null;
    this.batchSize = 10000;
    this.currentBatch = [];
  }

  async initialize() {
    return new Promise((resolve, reject) => {
      // 如果数据库文件已存在，删除它
      if (fs.existsSync(this.dbPath)) {
        fs.unlinkSync(this.dbPath);
        console.log('删除已存在的数据库文件');
      }

      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          reject(err);
          return;
        }
        console.log(`创建SQLite数据库: ${this.dbPath}`);
        this.createTables().then(resolve).catch(reject);
      });
    });
  }

  async createTables() {
    return new Promise((resolve, reject) => {
      const createTablesSQL = `
        -- 连接组定义表
        CREATE TABLE connection_groups (
          id INTEGER PRIMARY KEY,
          encoding INTEGER NOT NULL,
          entry_code INTEGER NOT NULL,
          exit_code INTEGER NOT NULL,
          entry_pattern INTEGER NOT NULL,
          exit_pattern INTEGER NOT NULL,
          connections TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 组合表
        CREATE TABLE combinations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          group1_id INTEGER NOT NULL,
          group2_id INTEGER NOT NULL,
          group3_id INTEGER NOT NULL,
          group4_id INTEGER NOT NULL,
          encoding_bits BLOB NOT NULL,
          zero_count INTEGER NOT NULL,
          has_zero_groups BOOLEAN NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (group1_id) REFERENCES connection_groups(id),
          FOREIGN KEY (group2_id) REFERENCES connection_groups(id),
          FOREIGN KEY (group3_id) REFERENCES connection_groups(id),
          FOREIGN KEY (group4_id) REFERENCES connection_groups(id)
        );

        -- 索引
        CREATE INDEX idx_combinations_group1 ON combinations(group1_id);
        CREATE INDEX idx_combinations_groups_12 ON combinations(group1_id, group2_id);
        CREATE INDEX idx_combinations_zero_count ON combinations(zero_count);
        CREATE INDEX idx_combinations_has_zero ON combinations(has_zero_groups);
        CREATE INDEX idx_combinations_composite ON combinations(group1_id, zero_count, has_zero_groups);

        -- 统计表
        CREATE TABLE generation_stats (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          total_combinations INTEGER NOT NULL,
          generation_time_seconds REAL NOT NULL,
          combinations_per_second INTEGER NOT NULL,
          zero_group_combinations INTEGER NOT NULL,
          non_zero_combinations INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `;

      this.db.exec(createTablesSQL, (err) => {
        if (err) {
          reject(err);
          return;
        }
        console.log('数据库表创建成功');
        resolve();
      });
    });
  }

  async insertConnectionGroups(groups) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        INSERT INTO connection_groups (id, encoding, entry_code, exit_code, entry_pattern, exit_pattern, connections)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      this.db.serialize(() => {
        this.db.run("BEGIN TRANSACTION");
        
        // 检查是否已经有ID为0的连接组，如果没有则插入0连接组
        const hasZeroGroup = groups.some(group => group.id === 0);
        if (!hasZeroGroup) {
          stmt.run(0, 0, 0, 0, 0, 0, JSON.stringify([]));
        }
        
        // 插入所有连接组（包括可能已存在的0连接组）
        groups.forEach(group => {
          stmt.run(
            group.id,
            group.encoding,
            group.entryCode,
            group.exitCode,
            group.entryPattern,
            group.exitPattern,
            JSON.stringify(group.connections || [])
          );
        });

        this.db.run("COMMIT", (err) => {
          if (err) {
            reject(err);
            return;
          }
          stmt.finalize();
          const totalGroups = hasZeroGroup ? groups.length : groups.length + 1;
          console.log(`插入了 ${totalGroups} 个连接组（包括0连接组）`);
          resolve();
        });
      });
    });
  }

  prepareBatchInsert() {
    this.insertStmt = this.db.prepare(`
      INSERT INTO combinations (group1_id, group2_id, group3_id, group4_id, encoding_bits, zero_count, has_zero_groups)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
  }

  addCombination(sequence, encodingBits) {
    const zeroCount = sequence.filter(g => g.id === 0).length;
    const hasZeroGroups = zeroCount > 0;
    
    // 将36位布尔数组转换为字节数组
    const bytes = new Uint8Array(5); // 36位需要5个字节（40位，浪费4位）
    for (let i = 0; i < 36; i++) {
      if (encodingBits[i]) {
        const byteIndex = Math.floor(i / 8);
        const bitIndex = i % 8;
        bytes[byteIndex] |= (1 << bitIndex);
      }
    }

    this.currentBatch.push([
      sequence[0].id,
      sequence[1].id,
      sequence[2].id,
      sequence[3].id,
      Buffer.from(bytes),
      zeroCount,
      hasZeroGroups ? 1 : 0
    ]);

    if (this.currentBatch.length >= this.batchSize) {
      this.flushBatch();
    }
  }

  flushBatch() {
    if (this.currentBatch.length === 0) return;

    this.db.serialize(() => {
      this.db.run("BEGIN TRANSACTION");
      
      this.currentBatch.forEach(data => {
        this.insertStmt.run(...data);
      });

      this.db.run("COMMIT");
    });

    this.currentBatch = [];
  }

  async finalizeBatchInsert() {
    return new Promise((resolve) => {
      this.flushBatch(); // 插入剩余的批次
      this.insertStmt.finalize(() => {
        console.log('批量插入完成');
        resolve();
      });
    });
  }

  async insertGenerationStats(stats) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        INSERT INTO generation_stats (
          total_combinations, generation_time_seconds, combinations_per_second,
          zero_group_combinations, non_zero_combinations
        ) VALUES (?, ?, ?, ?, ?)
      `);

      stmt.run(
        stats.totalCombinations,
        stats.generationTimeSeconds,
        stats.combinationsPerSecond,
        stats.zeroGroupCombinations,
        stats.nonZeroCombinations,
        (err) => {
          if (err) {
            reject(err);
            return;
          }
          stmt.finalize();
          console.log('生成统计信息已保存');
          resolve();
        }
      );
    });
  }

  close() {
    return new Promise((resolve) => {
      this.db.close((err) => {
        if (err) {
          console.error('关闭数据库时出错:', err);
        } else {
          console.log('数据库连接已关闭');
        }
        resolve();
      });
    });
  }
}

class EncodingDatabaseGenerator {
  constructor() {
    this.generator = new RealRelationEncodingGenerator();
    this.validGroups = this.generator.getValidConnectionGroups();
    this.compatibilityTable = this.generator.compatibilityTable;
    this.storage = new SQLiteStorageManager();
    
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
    console.log(`预估处理时间: ${Math.ceil(totalSequences / 23000)} 秒 (约 ${Math.ceil(totalSequences / 23000 / 60)} 分钟)`);
    console.log(`数据库大小预估: ${Math.ceil(totalSequences * 50 / 1024 / 1024)} MB`);
    console.log(`处理速度预估: ~23,000 序列/秒`);

    return new Promise((resolve) => {
      rl.question('\n❓ 是否继续生成数据库？(y/n): ', (answer) => {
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
      console.log('❌ 用户取消了数据库生成操作');
      return { cancelled: true };
    }

    console.log('\n✅ 用户确认继续，开始生成数据库...');
    
    const startTime = Date.now();
    let processedCount = 0;
    let zeroGroupCount = 0;
    let lastReportTime = Date.now();
    
    console.log('开始生成并存储到SQLite数据库...');

    // 初始化数据库
    await this.storage.initialize();
    
    // 插入连接组定义
    await this.storage.insertConnectionGroups(this.validGroups);
    
    // 准备批量插入
    this.storage.prepareBatchInsert();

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
        
        // 存储到数据库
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
          console.log(`进度: 已处理 ${processedCount.toLocaleString()} 个序列`);
          console.log(`      包含0连接组: ${zeroGroupCount.toLocaleString()} 个`);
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

    // 完成批量插入
    await this.storage.finalizeBatchInsert();

    const endTime = Date.now();
    const timeSpent = endTime - startTime;

    const stats = {
      totalCombinations: processedCount,
      generationTimeSeconds: timeSpent / 1000,
      combinationsPerSecond: Math.round(processedCount / (timeSpent / 1000)),
      zeroGroupCombinations: zeroGroupCount,
      nonZeroCombinations: processedCount - zeroGroupCount
    };

    // 保存生成统计信息
    await this.storage.insertGenerationStats(stats);

    console.log('\n=== 数据库生成完成 ===');
    console.log(`总序列数: ${stats.totalCombinations.toLocaleString()}`);
    console.log(`包含0连接组: ${stats.zeroGroupCombinations.toLocaleString()}`);
    console.log(`纯有效连接组: ${stats.nonZeroCombinations.toLocaleString()}`);
    console.log(`总耗时: ${stats.generationTimeSeconds.toFixed(2)}秒`);
    console.log(`平均速度: ${stats.combinationsPerSecond.toLocaleString()} 序列/秒`);
    console.log(`数据库文件: ${this.storage.dbPath}`);

    // 关闭数据库
    await this.storage.close();

    return stats;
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
    console.log('🗄️ SQLite数据库生成开始（使用真实兼容性数据）...\n');
    
    const generator = new EncodingDatabaseGenerator();
    const stats = await generator.generateAndStore();
    
    console.log('\n✅ 数据库生成完成！');
    console.log(`使用真实关系编码算法，数据库包含 ${stats.totalCombinations.toLocaleString()} 个组合记录`);
    console.log('可以使用SQL查询进行后续分析和使用');
    
    // 显示一些示例查询
    console.log('\n📋 示例查询:');
    console.log('1. 查询所有不包含0连接组的组合:');
    console.log('   SELECT * FROM combinations WHERE has_zero_groups = 0;');
    console.log('2. 按第一个连接组统计:');
    console.log('   SELECT group1_id, COUNT(*) FROM combinations GROUP BY group1_id;');
    console.log('3. 查询特定模式:');
    console.log('   SELECT * FROM combinations WHERE group1_id = 25 AND zero_count <= 1;');
    
  } catch (error) {
    console.error('❌ 数据库生成失败:', error.message);
    console.error('错误详情:', error);
  }
}

// 检查sqlite3模块是否安装
try {
  require('sqlite3');
  main();
} catch (err) {
  console.error('❌ 请先安装sqlite3模块:');
  console.error('npm install sqlite3');
  process.exit(1);
}