/**
 * SQLite数据库查询示例
 * 演示如何查询和分析存储的组合数据
 */

const sqlite3 = require('sqlite3').verbose();

class DatabaseQueryManager {
  constructor(dbPath = 'slot_combinations.db') {
    this.dbPath = dbPath;
    this.db = null;
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, sqlite3.OPEN_READONLY, (err) => {
        if (err) {
          reject(err);
          return;
        }
        console.log(`连接到数据库: ${this.dbPath}`);
        resolve();
      });
    });
  }

  async getBasicStats() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          COUNT(*) as total_combinations,
          COUNT(CASE WHEN has_zero_groups = 1 THEN 1 END) as with_zero_groups,
          COUNT(CASE WHEN has_zero_groups = 0 THEN 1 END) as without_zero_groups,
          AVG(zero_count) as avg_zero_count,
          MIN(zero_count) as min_zero_count,
          MAX(zero_count) as max_zero_count
        FROM combinations
      `;

      this.db.get(query, (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(row);
      });
    });
  }

  async getGroupDistribution() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          group1_id,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM combinations), 2) as percentage
        FROM combinations 
        GROUP BY group1_id 
        ORDER BY count DESC 
        LIMIT 10
      `;

      this.db.all(query, (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      });
    });
  }

  async getZeroGroupStats() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          zero_count,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM combinations), 2) as percentage
        FROM combinations 
        GROUP BY zero_count 
        ORDER BY zero_count
      `;

      this.db.all(query, (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      });
    });
  }

  async getGenerationStats() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT * FROM generation_stats ORDER BY created_at DESC LIMIT 1
      `;

      this.db.get(query, (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(row);
      });
    });
  }

  async getSampleCombinations(limit = 10) {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          c.*,
          g1.encoding as g1_encoding,
          g2.encoding as g2_encoding,
          g3.encoding as g3_encoding,
          g4.encoding as g4_encoding
        FROM combinations c
        JOIN connection_groups g1 ON c.group1_id = g1.id
        JOIN connection_groups g2 ON c.group2_id = g2.id
        JOIN connection_groups g3 ON c.group3_id = g3.id
        JOIN connection_groups g4 ON c.group4_id = g4.id
        ORDER BY RANDOM()
        LIMIT ?
      `;

      this.db.all(query, [limit], (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      });
    });
  }

  async searchCombinations(criteria) {
    return new Promise((resolve, reject) => {
      let query = `
        SELECT c.*, 
               g1.encoding as g1_encoding,
               g2.encoding as g2_encoding,
               g3.encoding as g3_encoding,
               g4.encoding as g4_encoding
        FROM combinations c
        JOIN connection_groups g1 ON c.group1_id = g1.id
        JOIN connection_groups g2 ON c.group2_id = g2.id
        JOIN connection_groups g3 ON c.group3_id = g3.id
        JOIN connection_groups g4 ON c.group4_id = g4.id
        WHERE 1=1
      `;
      
      const params = [];

      if (criteria.group1Id !== undefined) {
        query += ` AND c.group1_id = ?`;
        params.push(criteria.group1Id);
      }

      if (criteria.hasZeroGroups !== undefined) {
        query += ` AND c.has_zero_groups = ?`;
        params.push(criteria.hasZeroGroups ? 1 : 0);
      }

      if (criteria.maxZeroCount !== undefined) {
        query += ` AND c.zero_count <= ?`;
        params.push(criteria.maxZeroCount);
      }

      if (criteria.minZeroCount !== undefined) {
        query += ` AND c.zero_count >= ?`;
        params.push(criteria.minZeroCount);
      }

      query += ` ORDER BY c.id LIMIT ${criteria.limit || 100}`;

      this.db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      });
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

// 主查询函数
async function runQueries() {
  const queryManager = new DatabaseQueryManager();
  
  try {
    await queryManager.connect();

    console.log('=== 数据库基本统计 ===');
    const basicStats = await queryManager.getBasicStats();
    console.log(`总组合数: ${basicStats.total_combinations.toLocaleString()}`);
    console.log(`包含0连接组: ${basicStats.with_zero_groups.toLocaleString()}`);
    console.log(`不包含0连接组: ${basicStats.without_zero_groups.toLocaleString()}`);
    console.log(`平均0连接组数量: ${basicStats.avg_zero_count.toFixed(2)}`);
    console.log(`0连接组数量范围: ${basicStats.min_zero_count} - ${basicStats.max_zero_count}`);

    console.log('\n=== 第一个连接组分布（前10） ===');
    const groupDist = await queryManager.getGroupDistribution();
    groupDist.forEach((row, index) => {
      console.log(`${index + 1}. 连接组${row.group1_id}: ${row.count.toLocaleString()}次 (${row.percentage}%)`);
    });

    console.log('\n=== 0连接组数量分布 ===');
    const zeroStats = await queryManager.getZeroGroupStats();
    zeroStats.forEach(row => {
      console.log(`${row.zero_count}个0连接组: ${row.count.toLocaleString()}次 (${row.percentage}%)`);
    });

    console.log('\n=== 生成统计信息 ===');
    const genStats = await queryManager.getGenerationStats();
    if (genStats) {
      console.log(`生成时间: ${genStats.generation_time_seconds.toFixed(2)}秒`);
      console.log(`生成速度: ${genStats.combinations_per_second.toLocaleString()}组合/秒`);
      console.log(`生成时间: ${genStats.created_at}`);
    }

    console.log('\n=== 随机样本组合（5个）===');
    const samples = await queryManager.getSampleCombinations(5);
    samples.forEach((row, index) => {
      console.log(`${index + 1}. ID${row.id}: [${row.group1_id},${row.group2_id},${row.group3_id},${row.group4_id}] (0连接组:${row.zero_count}个)`);
    });

    console.log('\n=== 查询示例：不包含0连接组的组合（前5个）===');
    const noZeroResults = await queryManager.searchCombinations({
      hasZeroGroups: false,
      limit: 5
    });
    noZeroResults.forEach((row, index) => {
      console.log(`${index + 1}. ID${row.id}: [${row.group1_id},${row.group2_id},${row.group3_id},${row.group4_id}]`);
    });

    console.log('\n=== 查询示例：第一个连接组为25的组合（前5个）===');
    const group25Results = await queryManager.searchCombinations({
      group1Id: 25,
      limit: 5
    });
    group25Results.forEach((row, index) => {
      console.log(`${index + 1}. ID${row.id}: [${row.group1_id},${row.group2_id},${row.group3_id},${row.group4_id}] (0连接组:${row.zero_count}个)`);
    });

  } catch (error) {
    console.error('查询失败:', error.message);
  } finally {
    await queryManager.close();
  }
}

// 检查数据库文件是否存在
const fs = require('fs');
if (!fs.existsSync('slot_combinations.db')) {
  console.error('❌ 数据库文件不存在，请先运行 create-sqlite-database.js 生成数据库');
  process.exit(1);
}

// 运行查询
runQueries();