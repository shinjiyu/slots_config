/**
 * 连通域染色算法测试
 * 从真实数据中读取少量案例进行测试
 * 支持使用load-combinations.js加载器
 */

import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { performColoring, visualizeComponents } from './coloring-algorithm.js';

const require = createRequire(import.meta.url);

class ColoringTest {
  constructor() {
    this.dataPath = path.join(path.dirname(new URL(import.meta.url).pathname), '../config/slot-combinations.json');
  }

  /**
   * 运行染色测试
   * @param {number} testCount - 测试案例数量
   */
  async runTest(testCount = 10) {
    console.log('🧪 连通域染色算法测试');
    console.log('=' .repeat(50));
    console.log(`测试数据源: ${this.dataPath}`);
    console.log(`测试案例数: ${testCount}\n`);

    try {
      // 读取真实数据
      const testCases = await this.loadTestCases(testCount);
      
      if (testCases.length === 0) {
        console.log('❌ 未找到有效的测试案例');
        return;
      }

      console.log(`✅ 成功加载 ${testCases.length} 个测试案例\n`);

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
   * 使用新数据集运行染色测试
   * @param {Object} dataset - 新数据集
   * @param {number} testCount - 测试案例数量
   */
  async runTestWithNewDataset(dataset, testCount = 10) {
    console.log('🧪 连通域染色算法测试 (新数据集)');
    console.log('=' .repeat(50));
    console.log(`测试案例数: ${testCount}\n`);

    try {
      // 从新数据集中提取测试案例
      const testCases = this.extractTestCasesFromNewDataset(dataset, testCount);
      
      if (testCases.length === 0) {
        console.log('❌ 未找到有效的测试案例');
        return;
      }

      console.log(`✅ 成功加载 ${testCases.length} 个测试案例\n`);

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
   * 使用组合加载器运行染色测试
   * @param {Object} loaderAnalysis - 加载器分析结果
   * @param {number} testCount - 测试案例数量
   */
  async runTestWithLoader(loaderAnalysis, testCount = 10) {
    console.log('🧪 连通域染色算法测试 (组合加载器)');
    console.log('=' .repeat(50));
    console.log(`测试案例数: ${testCount}\n`);

    try {
      // 从加载器分析结果中提取测试案例
      const testCases = this.extractTestCasesFromLoader(loaderAnalysis, testCount);
      
      if (testCases.length === 0) {
        console.log('❌ 未找到有效的测试案例');
        return;
      }

      console.log(`✅ 成功加载 ${testCases.length} 个测试案例\n`);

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
   * 从加载器分析结果中提取测试案例
   * @param {Object} loaderAnalysis - 加载器分析结果
   * @param {number} count - 测试案例数量
   * @returns {Array} 测试案例数组
   */
  extractTestCasesFromLoader(loaderAnalysis, count) {
    console.log('📖 从组合加载器提取测试案例...');
    
    if (!loaderAnalysis || !loaderAnalysis.combinations || !Array.isArray(loaderAnalysis.combinations)) {
      console.log('⚠️ 加载器分析结果格式不正确，使用模拟数据');
      return this.generateMockTestCases(count);
    }
    
    const combinations = loaderAnalysis.combinations;
    console.log(`📊 加载器提供了 ${combinations.length} 个组合`);
    
    // 提取有效的测试案例
    const testCases = [];
    const step = Math.floor(combinations.length / count);
    
    for (let i = 0; i < count && i * step < combinations.length; i++) {
      const combination = combinations[i * step];
      
      // 从组合中构建关系编码
      const relationEncoding = this.buildEncodingFromCombinationWithLoader(
        combination, 
        loaderAnalysis.connectionGroups
      );
      
      if (relationEncoding) {
        testCases.push({
          index: i * step,
          relationEncoding,
          originalData: combination,
          groups: combination.groups,
          hasZeroGroups: combination.hasZeroGroups
        });
      }
    }
    
    if (testCases.length === 0) {
      console.log('⚠️ 未能从加载器提取有效测试案例，使用模拟数据');
      return this.generateMockTestCases(count);
    }
    
    return testCases;
  }
  
  /**
   * 使用加载器的连接组信息构建关系编码
   * @param {Object} combination - 组合数据
   * @param {Array} connectionGroups - 连接组数据
   * @returns {boolean[]} 关系编码
   */
  buildEncodingFromCombinationWithLoader(combination, connectionGroups) {
    try {
      // 检查是否已有编码
      console.log('检查组合编码:', combination);
      if (combination.encoding && Array.isArray(combination.encoding)) {
        console.log('使用现有编码:', combination.encoding);
        return combination.encoding.map(bit => Boolean(bit));
      }
      // 检查是否有组ID
      if (!combination.groups || !Array.isArray(combination.groups) || combination.groups.length === 0) {
        console.log('组合缺少有效的组ID');
        return null;
      }
      console.log('从组ID构建编码:', combination.groups);
      // 从组ID构建编码
      const encoding = new Array(36).fill(false);
      // 映射组ID到编码
      for (let i = 0; i < Math.min(4, combination.groups.length); i++) {
        const groupId = combination.groups[i];
        const group = connectionGroups.find(g =>g && g.id === groupId);
        if (group && group.encoding) {
          const startBit = i * 9;
          console.log(`处理组 ${groupId}, 起始位: ${startBit}`);
          // 复制编码
          for (let j = 0; j < 9; j++) {
            encoding[startBit + j] = Boolean(group.encoding[j]);
          }
        } else {
          console.log(`找不到组 ${groupId} 或缺少编码`);
        }
      }
      console.log('生成的编码:', encoding);
      return encoding;
    } catch (error) {
      console.warn('构建编码失败:', error.message);
      return null;
    }
  }

  /**
   * 加载测试案例
   * @param {number} count - 案例数量
   * @returns {Promise<Array>} 测试案例数组
   */
  async loadTestCases(count) {
    console.log('📖 正在加载测试数据...');
    
    try {
      const data = await fs.promises.readFile(this.dataPath, 'utf8');
      const jsonData = JSON.parse(data);
      
      // 检查是否为新格式数据
      if (jsonData && jsonData.combinations && Array.isArray(jsonData.combinations)) {
        console.log('📊 检测到新格式数据结构');
        return this.extractTestCasesFromNewDataset(jsonData, count);
      }
      
      // 旧格式数据处理
      if (!Array.isArray(jsonData)) {
        throw new Error('数据格式错误：期望数组格式');
      }

      console.log(`📊 数据文件包含 ${jsonData.length} 条记录`);
      
      // 提取有效的测试案例
      const testCases = [];
      const step = Math.floor(jsonData.length / count);
      
      for (let i = 0; i < count && i * step < jsonData.length; i++) {
        const record = jsonData[i * step];
        const relationEncoding = this.extractRelationEncoding(record);
        
        if (relationEncoding) {
          testCases.push({
            index: i * step,
            relationEncoding,
            originalData: record
          });
        }
      }

      return testCases;

    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('⚠️  数据文件不存在，使用模拟数据进行测试');
        return this.generateMockTestCases(count);
      }
      throw error;
    }
  }
  
  /**
   * 从新数据集中提取测试案例
   * @param {Object} dataset - 新数据集
   * @param {number} count - 测试案例数量
   * @returns {Array} 测试案例数组
   */
  extractTestCasesFromNewDataset(dataset, count) {
    console.log('📖 从新数据集提取测试案例...');
    
    if (!dataset || !dataset.combinations || !Array.isArray(dataset.combinations)) {
      console.log('⚠️ 数据集格式不正确，使用模拟数据');
      return this.generateMockTestCases(count);
    }
    
    const combinations = dataset.combinations;
    console.log(`📊 数据集包含 ${combinations.length} 个组合`);
    
    // 提取有效的测试案例
    const testCases = [];
    const step = Math.floor(combinations.length / count);
    
    for (let i = 0; i < count && i * step < combinations.length; i++) {
      const combination = combinations[i * step];
      
      // 从组合中构建关系编码
      const relationEncoding = this.buildEncodingFromCombination(combination);
      
      if (relationEncoding) {
        testCases.push({
          index: i * step,
          relationEncoding,
          originalData: combination,
          groups: combination.groups,
          hasZeroGroups: combination.hasZeroGroups
        });
      }
    }
    
    if (testCases.length === 0) {
      console.log('⚠️ 未能从数据集提取有效测试案例，使用模拟数据');
      return this.generateMockTestCases(count);
    }
    
    return testCases;
  }
  
  /**
   * 从组合构建关系编码
   * @param {Object} combination - 组合数据
   * @returns {boolean[]} 关系编码
   */
  buildEncodingFromCombination(combination) {
    try {
      // 检查是否已有编码
      if (combination.encoding && Array.isArray(combination.encoding)) {
        return combination.encoding.map(bit => Boolean(bit));
      }
      
      // 检查是否有组ID
      if (!combination.groups || !Array.isArray(combination.groups) || combination.groups.length === 0) {
        return null;
      }
      
      // 从组ID构建编码
      const encoding = new Array(36).fill(false);
      const { validGroups } = JSON.parse(fs.readFileSync(
        path.join(process.cwd(), 'src', 'config', 'precomputed-relation-data.json'), 
        'utf8'
      ));
      
      // 映射组ID到编码
      for (let i = 0; i < Math.min(4, combination.groups.length); i++) {
        const groupId = combination.groups[i];
        const groupIndex = validGroups.findIndex(g => g.id === groupId);
        
        if (groupIndex >= 0) {
          const group = validGroups[groupIndex];
          const startBit = i * 9;
          
          // 复制编码
          if (group.encoding && Array.isArray(group.encoding)) {
            for (let j = 0; j < 9; j++) {
              encoding[startBit + j] = Boolean(group.encoding[j]);
            }
          }
        }
      }
      
      return encoding;
    } catch (error) {
      console.warn('构建编码失败:', error.message);
      return null;
    }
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
      // 执行染色算法
      const result = performColoring(testCase.relationEncoding);
      const endTime = Date.now();
      const duration = endTime - startTime;

      // 打印结果
      console.log(`数据索引: ${testCase.index}`);
      
      // 如果是新数据集格式，显示组ID
      if (testCase.groups) {
        console.log(`组ID: [${testCase.groups.join(', ')}]`);
        console.log(`是否有零组: ${testCase.hasZeroGroups ? '是' : '否'}`);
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
      console.log(`编码摘要: ${this.summarizeEncoding(testCase.relationEncoding)}`);
      console.log(`执行时间: ${duration}ms`);
      console.log(`有效性: ${result.valid ? '✅ 有效' : '❌ 无效'}`);
      
      if (result.valid) {
        const stats = result.statistics;
        console.log(`连通域数: ${stats.totalComponents}`);
        console.log(`最大域大小: ${stats.largestComponentSize}格`);
        console.log(`平均域大小: ${stats.averageComponentSize}格`);
        
        console.log('\n可视化:');
        console.log(visualizeComponents(result.components));
      } else {
        console.log(`错误: ${result.error}`);
      }

      return {
        index: testCase.index,
        valid: result.valid,
        duration,
        statistics: result.statistics,
        error: result.error,
        groups: testCase.groups,
        hasZeroGroups: testCase.hasZeroGroups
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
        groups: testCase.groups,
        hasZeroGroups: testCase.hasZeroGroups
      };
    }
  }

  /**
   * 生成编码摘要
   * @param {boolean[]} encoding - 关系编码
   * @returns {string} 编码摘要
   */
  summarizeEncoding(encoding) {
    const totalBits = encoding.length;
    const activeBits = encoding.filter(b => b).length;
    const groups = [];
    
    // 按连接组分析
    for (let group = 0; group < 4; group++) {
      const groupStart = group * 9;
      const groupBits = encoding.slice(groupStart, groupStart + 9);
      const groupActive = groupBits.filter(b => b).length;
      groups.push(`L${group + 1}:${groupActive}/9`);
    }
    
    return `${activeBits}/${totalBits}位活跃 (${groups.join(', ')})`;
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
      const avgComponents = validResults.reduce((sum, r) => sum + r.statistics.totalComponents, 0) / validCount;
      const avgLargestSize = validResults.reduce((sum, r) => sum + r.statistics.largestComponentSize, 0) / validCount;
      
      console.log(`\n⏱️  性能统计:`);
      console.log(`平均执行时间: ${avgDuration.toFixed(2)}ms`);
      console.log(`平均连通域数: ${avgComponents.toFixed(2)}`);
      console.log(`平均最大域: ${avgLargestSize.toFixed(2)}格`);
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
  const test = new ColoringTest();
  
  // 直接指定测试数量，不需要用户输入
  const testCount = 5;
  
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

export default ColoringTest;
