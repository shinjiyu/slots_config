/**
 * 增强的连续检测算法测试
 * 从真实数据中随机选择测试案例进行测试
 */

import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { EnhancedConsecutiveDetector } from './enhanced-consecutive-detection.js';

const require = createRequire(import.meta.url);

class EnhancedConsecutiveTest {
  constructor() {
    this.dataPath = path.join(process.cwd(), 'src/config/slot-combinations.json');
    this.testCases = [];
  }

  /**
   * 运行增强的连续检测测试
   * @param {number} testCount - 测试案例数量
   */
  async runTest(testCount = 10) {
    console.log('🧪 增强的连续检测算法测试');
    console.log('=' .repeat(50));
    console.log(`测试数据源: ${this.dataPath}`);
    console.log(`测试案例数: ${testCount}\n`);

    try {
      // 读取真实数据并随机选择测试案例
      const testCases = await this.loadRandomTestCases(testCount);
      
      if (testCases.length === 0) {
        console.log('❌ 未找到有效的测试案例');
        return;
      }

      console.log(`✅ 成功加载 ${testCases.length} 个随机测试案例\n`);
      this.testCases = testCases;

      // 执行测试
      const results = [];
      for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        console.log(`🔬 测试案例 ${i + 1}:`);
        console.log('-'.repeat(30));
        
        const result = this.testSingleCase(testCase, i);
        results.push(result);
        
        console.log();
      }

      // 汇总结果
      this.summarizeResults(results);

    } catch (error) {
      console.error('❌ 测试执行失败:', error.message);
      throw error;
    }
  }

  /**
   * 加载随机测试案例
   * @param {number} count - 案例数量
   * @returns {Promise<Array>} 测试案例数组
   */
  async loadRandomTestCases(count) {
    console.log('📖 正在加载随机测试数据...');
    
    try {
      const data = await fs.promises.readFile(this.dataPath, 'utf8');
      const jsonData = JSON.parse(data);
      
      // 检查是否为新格式数据
      if (jsonData && jsonData.combinations && Array.isArray(jsonData.combinations)) {
        console.log('📊 检测到新格式数据结构');
        return this.extractRandomTestCasesFromNewDataset(jsonData, count);
      }
      
      // 旧格式数据处理
      if (!Array.isArray(jsonData)) {
        throw new Error('数据格式错误：期望数组格式');
      }

      console.log(`📊 数据文件包含 ${jsonData.length} 条记录`);
      
      // 随机提取有效的测试案例
      return this.extractRandomTestCases(jsonData, count);

    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('⚠️  数据文件不存在，尝试加载分块数据...');
        return this.loadRandomTestCasesFromChunks(count);
      }
      throw error;
    }
  }
  
  /**
   * 从分块数据中加载随机测试案例
   * @param {number} count - 案例数量
   * @returns {Promise<Array>} 测试案例数组
   */
  async loadRandomTestCasesFromChunks(count) {
    console.log('📖 正在从分块数据中加载随机测试数据...');
    
    try {
      const chunksDir = path.join(process.cwd(), 'src/config/slot-combinations-chunks');
      const files = await fs.promises.readdir(chunksDir);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      if (jsonFiles.length === 0) {
        console.log('⚠️  未找到分块数据文件，使用模拟数据');
        return this.generateMockTestCases(count);
      }
      
      console.log(`📊 找到 ${jsonFiles.length} 个分块数据文件`);
      
      // 随机选择分块文件
      const selectedFiles = [];
      const filesToSelect = Math.min(3, jsonFiles.length); // 最多选择3个文件
      
      while (selectedFiles.length < filesToSelect) {
        const randomIndex = Math.floor(Math.random() * jsonFiles.length);
        const file = jsonFiles[randomIndex];
        if (!selectedFiles.includes(file)) {
          selectedFiles.push(file);
        }
      }
      
      console.log(`📊 随机选择了 ${selectedFiles.length} 个分块文件`);
      
      // 从选定的文件中加载数据
      const allCombinations = [];
      for (const file of selectedFiles) {
        const filePath = path.join(chunksDir, file);
        const data = await fs.promises.readFile(filePath, 'utf8');
        const jsonData = JSON.parse(data);
        
        if (jsonData && jsonData.combinations && Array.isArray(jsonData.combinations)) {
          allCombinations.push(...jsonData.combinations);
        } else if (Array.isArray(jsonData)) {
          allCombinations.push(...jsonData);
        }
      }
      
      console.log(`📊 从分块文件中加载了 ${allCombinations.length} 个组合`);
      
      if (allCombinations.length === 0) {
        console.log('⚠️  分块数据为空，使用模拟数据');
        return this.generateMockTestCases(count);
      }
      
      // 随机提取有效的测试案例
      return this.extractRandomTestCasesFromArray(allCombinations, count);
      
    } catch (error) {
      console.log('⚠️  加载分块数据失败，使用模拟数据:', error.message);
      return this.generateMockTestCases(count);
    }
  }
  
  /**
   * 从数组中随机提取测试案例
   * @param {Array} array - 数据数组
   * @param {number} count - 案例数量
   * @returns {Array} 测试案例数组
   */
  extractRandomTestCasesFromArray(array, count) {
    const testCases = [];
    const indices = new Set();
    
    // 随机选择不重复的索引
    while (indices.size < count && indices.size < array.length) {
      const randomIndex = Math.floor(Math.random() * array.length);
      if (!indices.has(randomIndex)) {
        indices.add(randomIndex);
      }
    }
    
    // 提取测试案例
    for (const index of indices) {
      const record = array[index];
      const relationEncoding = this.extractRelationEncoding(record);
      
      if (relationEncoding) {
        testCases.push({
          index,
          relationEncoding,
          originalData: record
        });
      }
    }
    
    if (testCases.length === 0) {
      console.log('⚠️  未能提取有效测试案例，使用模拟数据');
      return this.generateMockTestCases(count);
    }
    
    return testCases;
  }
  
  /**
   * 从数据集中随机提取测试案例
   * @param {Array} jsonData - 数据集
   * @param {number} count - 测试案例数量
   * @returns {Array} 测试案例数组
   */
  extractRandomTestCases(jsonData, count) {
    return this.extractRandomTestCasesFromArray(jsonData, count);
  }
  
  /**
   * 从新数据集中随机提取测试案例
   * @param {Object} dataset - 新数据集
   * @param {number} count - 测试案例数量
   * @returns {Array} 测试案例数组
   */
  extractRandomTestCasesFromNewDataset(dataset, count) {
    console.log('📖 从新数据集随机提取测试案例...');
    
    if (!dataset || !dataset.combinations || !Array.isArray(dataset.combinations)) {
      console.log('⚠️ 数据集格式不正确，使用模拟数据');
      return this.generateMockTestCases(count);
    }
    
    const combinations = dataset.combinations;
    console.log(`📊 数据集包含 ${combinations.length} 个组合`);
    
    return this.extractRandomTestCasesFromArray(combinations, count);
  }
  
  /**
   * 从记录中提取关系编码
   * @param {Object} record - 数据记录
   * @returns {boolean[]|null} 关系编码
   */
  extractRelationEncoding(record) {
    try {
      // 尝试多种可能的数据结构
      if (record.relationEncoding && Array.isArray(record.relationEncoding)) {
        return record.relationEncoding.map(bit => Boolean(bit));
      }
      
      if (record.encoding && Array.isArray(record.encoding)) {
        return record.encoding.map(bit => Boolean(bit));
      }
      
      if (record.connectionGroups && Array.isArray(record.connectionGroups)) {
        return this.buildEncodingFromGroups(record.connectionGroups);
      }
      
      // 如果有其他字段包含编码信息
      for (const key of Object.keys(record)) {
        const value = record[key];
        if (Array.isArray(value) && value.length === 36) {
          return value.map(bit => Boolean(bit));
        }
      }
      
      // 如果有组ID，尝试从组ID构建编码
      if (record.groups && Array.isArray(record.groups)) {
        return this.buildEncodingFromGroupIds(record.groups);
      }
      
      return null;
    } catch (error) {
      console.warn(`提取关系编码失败:`, error.message);
      return null;
    }
  }

  /**
   * 从连接组构建编码
   * @param {Array} connectionGroups - 连接组数据
   * @returns {boolean[]} 关系编码
   */
  buildEncodingFromGroups(connectionGroups) {
    const encoding = new Array(36).fill(false);
    
    for (let groupIndex = 0; groupIndex < Math.min(4, connectionGroups.length); groupIndex++) {
      const group = connectionGroups[groupIndex];
      const groupStart = groupIndex * 9;
      
      if (group.encoding && Array.isArray(group.encoding)) {
        for (let i = 0; i < Math.min(9, group.encoding.length); i++) {
          encoding[groupStart + i] = Boolean(group.encoding[i]);
        }
      }
    }
    
    return encoding;
  }
  
  /**
   * 从组ID构建编码
   * @param {Array} groupIds - 组ID数组
   * @returns {boolean[]} 关系编码
   */
  buildEncodingFromGroupIds(groupIds) {
    try {
      const encoding = new Array(36).fill(false);
      
      // 尝试加载预计算数据
      const precomputedPath = path.join(process.cwd(), 'src', 'config', 'precomputed-relation-data.json');
      const precomputedData = JSON.parse(fs.readFileSync(precomputedPath, 'utf8'));
      
      if (!precomputedData || !precomputedData.validGroups) {
        return null;
      }
      
      const validGroups = precomputedData.validGroups;
      
      // 映射组ID到编码
      for (let i = 0; i < Math.min(4, groupIds.length); i++) {
        const groupId = groupIds[i];
        const group = validGroups.find(g => g.id === groupId);
        
        if (group && group.encoding) {
          const startBit = i * 9;
          
          // 复制编码
          for (let j = 0; j < 9; j++) {
            encoding[startBit + j] = Boolean(group.encoding[j]);
          }
        }
      }
      
      return encoding;
    } catch (error) {
      console.warn('从组ID构建编码失败:', error.message);
      return null;
    }
  }

  /**
   * 生成模拟测试案例
   * @param {number} count - 案例数量
   * @returns {Array} 模拟测试案例
   */
  generateMockTestCases(count) {
    console.log('🎲 生成模拟测试数据...');
    
    const testCases = [];
    const patterns = [
      this.createHorizontalLinePattern(),
      this.createDiagonalPattern(),
      this.createComplexPattern(),
      this.createIslandPattern(),
      this.createRandomPattern()
    ];

    for (let i = 0; i < count; i++) {
      const patternIndex = i % patterns.length;
      testCases.push({
        index: i,
        relationEncoding: patterns[patternIndex],
        originalData: { type: `mock_pattern_${patternIndex}` }
      });
    }

    return testCases;
  }

  /**
   * 测试单个案例
   * @param {Object} testCase - 测试案例
   * @param {number} index - 案例索引
   * @returns {Object} 测试结果
   */
  testSingleCase(testCase, index) {
    const startTime = Date.now();
    
    try {
      // 执行增强的连续检测算法
      const result = EnhancedConsecutiveDetector.detectConsecutive(testCase.relationEncoding);
      const endTime = Date.now();
      const duration = endTime - startTime;

      // 打印结果
      console.log(`数据索引: ${testCase.index}`);
      
      // 如果是新数据集格式，显示组ID
      if (testCase.originalData && testCase.originalData.groups) {
        console.log(`组ID: [${testCase.originalData.groups.join(', ')}]`);
      }
      
      // 按9位一组显示关系编码
      const encodingStr = testCase.relationEncoding.map(b => b ? '1' : '0');
      const groupedEncoding = [];
      for (let i = 0; i < 4; i++) {
        const group = encodingStr.slice(i * 9, (i + 1) * 9).join('');
        groupedEncoding.push(group);
      }
      console.log(`关系编码: [${groupedEncoding.join('|')}]`);
      console.log(`          L1:${groupedEncoding[0]} L2:${groupedEncoding[1]} L3:${groupedEncoding[2]} L4:${groupedEncoding[3]}`);
      console.log(`执行时间: ${duration}ms`);
      console.log(`有效性: ${result.valid ? '✅ 有效' : '❌ 无效'}`);
      
      if (result.valid) {
        const stats = result.statistics;
        console.log(`连通域数: ${result.components.length}`);
        console.log(`连续组数: ${stats.totalGroups}`);
        console.log(`最大连续长度: ${stats.maxLength}`);
        console.log(`平均连续长度: ${stats.avgLength}`);
        
        // 显示连线分布
        console.log('\n连线分布:');
        for (const [lineId, count] of Object.entries(stats.lineDistribution)) {
          console.log(`  连线 ${lineId}: ${count} 个连续组`);
        }
        
        // 显示可视化结果
        console.log('\n可视化:');
        console.log(EnhancedConsecutiveDetector.visualizeConsecutiveResult(result));
      } else {
        console.log(`错误: ${result.error}`);
      }

      return {
        index: testCase.index,
        valid: result.valid,
        duration,
        statistics: result.statistics,
        error: result.error,
        consecutiveGroups: result.valid ? result.consecutiveGroups : []
      };

    } catch (error) {
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      console.log(`❌ 测试失败: ${error.message}`);
      console.log(`执行时间: ${duration}ms`);
      
      return {
        index: testCase.index,
        valid: false,
        duration,
        statistics: null,
        error: error.message,
        consecutiveGroups: []
      };
    }
  }

  /**
   * 汇总测试结果
   * @param {Array} results - 测试结果数组
   */
  summarizeResults(results) {
    console.log('📊 测试结果汇总:');
    console.log('=' .repeat(50));
    
    const validCount = results.filter(r => r.valid).length;
    const totalCount = results.length;
    const validRate = (validCount / totalCount * 100).toFixed(1);
    
    console.log(`总测试数: ${totalCount}`);
    console.log(`有效案例: ${validCount} (${validRate}%)`);
    console.log(`无效案例: ${totalCount - validCount} (${(100 - validRate)}%)`);
    
    if (validCount > 0) {
      const validResults = results.filter(r => r.valid);
      const avgDuration = validResults.reduce((sum, r) => sum + r.duration, 0) / validCount;
      
      // 连续组统计
      const totalGroups = validResults.reduce((sum, r) => sum + (r.statistics?.totalGroups || 0), 0);
      const avgGroups = totalGroups / validCount;
      const maxGroups = Math.max(...validResults.map(r => r.statistics?.totalGroups || 0));
      
      // 连续长度统计
      const maxLength = Math.max(...validResults.map(r => r.statistics?.maxLength || 0));
      const avgMaxLength = validResults.reduce((sum, r) => sum + (r.statistics?.maxLength || 0), 0) / validCount;
      
      console.log(`\n⏱️  性能统计:`);
      console.log(`平均执行时间: ${avgDuration.toFixed(2)}ms`);
      console.log(`\n📈 连续组统计:`);
      console.log(`总连续组数: ${totalGroups}`);
      console.log(`平均每案例连续组数: ${avgGroups.toFixed(2)}`);
      console.log(`最大连续组数: ${maxGroups}`);
      console.log(`最大连续长度: ${maxLength}`);
      console.log(`平均最大连续长度: ${avgMaxLength.toFixed(2)}`);
      
      // 连线分布统计
      const lineDistribution = {};
      for (const result of validResults) {
        if (result.statistics && result.statistics.lineDistribution) {
          for (const [lineId, count] of Object.entries(result.statistics.lineDistribution)) {
            lineDistribution[lineId] = (lineDistribution[lineId] || 0) + count;
          }
        }
      }
      
      if (Object.keys(lineDistribution).length > 0) {
        console.log(`\n📊 连线分布统计:`);
        for (const [lineId, count] of Object.entries(lineDistribution)) {
          console.log(`  连线 ${lineId}: ${count} 个连续组 (${(count / totalGroups * 100).toFixed(1)}%)`);
        }
      }
    }
    
    // 显示错误统计
    const errors = results.filter(r => !r.valid && r.error);
    if (errors.length > 0) {
      console.log(`\n❌ 错误统计:`);
      const errorCounts = {};
      for (const error of errors) {
        errorCounts[error.error] = (errorCounts[error.error] || 0) + 1;
      }
      
      for (const [errorMsg, count] of Object.entries(errorCounts)) {
        console.log(`  ${errorMsg}: ${count}次`);
      }
    }
  }

  // ========== 模拟数据生成方法 ==========

  createHorizontalLinePattern() {
    const encoding = new Array(36).fill(false);
    // 中间行的水平直线
    encoding[4] = true;   // L1: (1,0) → (1,1)
    encoding[13] = true;  // L2: (1,1) → (1,2)
    encoding[22] = true;  // L3: (1,2) → (1,3)
    encoding[31] = true;  // L4: (1,3) → (1,4)
    return encoding;
  }

  createDiagonalPattern() {
    const encoding = new Array(36).fill(false);
    // 对角线连接
    encoding[1] = true;   // L1: (0,0) → (1,1)
    encoding[14] = true;  // L2: (1,1) → (2,2)
    encoding[21] = true;  // L3: (2,2) → (1,3)
    encoding[29] = true;  // L4: (1,3) → (0,4)
    return encoding;
  }

  createComplexPattern() {
    const encoding = new Array(36).fill(false);
    // 复杂的连通模式
    encoding[0] = true;   // (0,0) → (0,1)
    encoding[1] = true;   // (0,0) → (1,1)
    encoding[4] = true;   // (1,0) → (1,1)
    encoding[9] = true;   // (0,1) → (0,2)
    encoding[13] = true;  // (1,1) → (1,2)
    encoding[16] = true;  // (2,1) → (0,2)
    return encoding;
  }

  createIslandPattern() {
    const encoding = new Array(36).fill(false);
    // 分离的岛屿
    encoding[0] = true;   // (0,0) → (0,1)
    encoding[26] = true;  // (2,2) → (2,3)
    encoding[35] = true;  // (2,3) → (2,4)
    return encoding;
  }

  createRandomPattern() {
    const encoding = new Array(36).fill(false);
    // 随机生成一些连接
    const connectionCount = Math.floor(Math.random() * 8) + 3; // 3-10个连接
    const usedIndices = new Set();
    
    for (let i = 0; i < connectionCount; i++) {
      let index;
      do {
        index = Math.floor(Math.random() * 36);
      } while (usedIndices.has(index));
      
      usedIndices.add(index);
      encoding[index] = true;
    }
    
    return encoding;
  }
}

// 如果直接运行此文件，执行测试
if (import.meta.url === `file://${process.argv[1]}`) {
  const test = new EnhancedConsecutiveTest();
  
  // 直接指定测试数量，不需要用户输入
  const testCount = 10;
  
  test.runTest(testCount)
    .then(() => {
      console.log('\n🎉 测试完成！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 测试失败:', error.message);
      process.exit(1);
    });
}

export default EnhancedConsecutiveTest;