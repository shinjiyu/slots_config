/**
 * 老虎机数据处理器
 * 用于处理大型的 slot-combinations.json 文件
 * 实现流式读取和染色分析
 */

import fs from 'fs';
import path from 'path';
import RelationEncodingCore from './relation-encoding-core.js';

class SlotDataProcessor {
  constructor() {
    this.core = new RelationEncodingCore();
    this.dataPath = path.join(path.dirname(new URL(import.meta.url).pathname), '../config/slot-combinations.json');
  }

  /**
   * 流式读取并处理 slot-combinations.json
   * @param {number} limit - 处理的最大记录数
   * @param {Function} progressCallback - 进度回调函数
   * @returns {Promise<ProcessingResult>} 处理结果
   */
  async processSlotCombinations(limit = 1000, progressCallback = null) {
    console.log('🔄 开始处理 slot-combinations.json...');
    console.log(`📁 文件路径: ${this.dataPath}`);
    
    const results = {
      totalProcessed: 0,
      validEncodings: 0,
      invalidEncodings: 0,
      coloringResults: [],
      componentStatistics: {
        totalComponents: [],
        singleCellComponents: [],
        multiCellComponents: [],
        largestComponentSizes: [],
        averageComponentSizes: []
      }
    };

    try {
      // 检查文件是否存在
      if (!fs.existsSync(this.dataPath)) {
        throw new Error(`文件不存在: ${this.dataPath}`);
      }

      // 获取文件大小
      const stats = fs.statSync(this.dataPath);
      console.log(`📊 文件大小: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);

      // 流式读取JSON文件
      const data = await this.readJSONFile();
      
      if (!Array.isArray(data)) {
        throw new Error('JSON文件格式错误：期望数组格式');
      }

      console.log(`📈 总记录数: ${data.length}`);
      console.log(`🎯 处理限制: ${Math.min(limit, data.length)} 条记录\n`);

      const processLimit = Math.min(limit, data.length);
      
      for (let i = 0; i < processLimit; i++) {
        const combination = data[i];
        
        // 进度回调
        if (progressCallback && i % 100 === 0) {
          progressCallback(i, processLimit);
        }

        // 处理单个组合
        const processingResult = await this.processSingleCombination(combination, i);
        
        if (processingResult.valid) {
          results.validEncodings++;
          results.coloringResults.push(processingResult);
          
          // 收集统计数据
          const stats = processingResult.componentStats;
          results.componentStatistics.totalComponents.push(stats.totalComponents);
          results.componentStatistics.singleCellComponents.push(stats.singleCellComponents);
          results.componentStatistics.multiCellComponents.push(stats.multiCellComponents);
          results.componentStatistics.largestComponentSizes.push(stats.largestComponentSize);
          results.componentStatistics.averageComponentSizes.push(stats.averageComponentSize);
        } else {
          results.invalidEncodings++;
        }
        
        results.totalProcessed++;
      }

      // 计算汇总统计
      this.calculateSummaryStatistics(results);
      
      console.log('\n✅ 处理完成！');
      this.printProcessingResults(results);
      
      return results;

    } catch (error) {
      console.error('❌ 处理过程中发生错误:', error.message);
      throw error;
    }
  }

  /**
   * 读取JSON文件
   * @returns {Promise<any>} JSON数据
   */
  async readJSONFile() {
    return new Promise((resolve, reject) => {
      console.log('📖 正在读取JSON文件...');
      
      fs.readFile(this.dataPath, 'utf8', (err, data) => {
        if (err) {
          reject(new Error(`读取文件失败: ${err.message}`));
          return;
        }
        
        try {
          console.log('🔄 正在解析JSON数据...');
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (parseError) {
          reject(new Error(`JSON解析失败: ${parseError.message}`));
        }
      });
    });
  }

  /**
   * 处理单个组合记录
   * @param {Object} combination - 组合数据
   * @param {number} index - 记录索引
   * @returns {Promise<SingleProcessingResult>} 处理结果
   */
  async processSingleCombination(combination, index) {
    try {
      // 从组合数据中提取关系编码
      const relationEncoding = this.extractRelationEncoding(combination);
      
      if (!relationEncoding) {
        return {
          index,
          valid: false,
          error: '无法提取关系编码'
        };
      }

      // 验证传递性
      const isValid = this.core.validateTransitivity(relationEncoding);
      
      if (!isValid) {
        return {
          index,
          valid: false,
          error: '违反传递性约束'
        };
      }

      // 执行连通域分析
      const components = this.core.performConnectedComponentAnalysis(relationEncoding);
      const componentStats = this.core.analyzeComponentStatistics(components);

      return {
        index,
        valid: true,
        relationEncoding,
        components,
        componentStats,
        originalData: combination
      };

    } catch (error) {
      return {
        index,
        valid: false,
        error: error.message
      };
    }
  }

  /**
   * 从组合数据中提取关系编码
   * @param {Object} combination - 组合数据
   * @returns {boolean[]|null} 36位关系编码
   */
  extractRelationEncoding(combination) {
    try {
      // 根据实际的数据结构调整这个方法
      // 假设数据结构包含 relationEncoding 字段
      if (combination.relationEncoding && Array.isArray(combination.relationEncoding)) {
        return combination.relationEncoding;
      }
      
      // 如果数据结构不同，可能需要从其他字段构造
      if (combination.encoding) {
        return this.convertToRelationEncoding(combination.encoding);
      }
      
      // 如果有连接组数据
      if (combination.connectionGroups) {
        return this.buildRelationEncodingFromGroups(combination.connectionGroups);
      }
      
      return null;
    } catch (error) {
      console.warn(`提取关系编码失败 (记录 ${combination.id || 'unknown'}):`, error.message);
      return null;
    }
  }

  /**
   * 转换编码格式
   * @param {any} encoding - 原始编码
   * @returns {boolean[]} 关系编码
   */
  convertToRelationEncoding(encoding) {
    // 根据实际数据格式实现转换逻辑
    if (Array.isArray(encoding) && encoding.length === 36) {
      return encoding.map(bit => Boolean(bit));
    }
    
    // 如果是字符串格式
    if (typeof encoding === 'string' && encoding.length === 36) {
      return encoding.split('').map(char => char === '1');
    }
    
    throw new Error('不支持的编码格式');
  }

  /**
   * 从连接组构建关系编码
   * @param {Array} connectionGroups - 连接组数据
   * @returns {boolean[]} 关系编码
   */
  buildRelationEncodingFromGroups(connectionGroups) {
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
   * 计算汇总统计
   * @param {ProcessingResult} results - 处理结果
   */
  calculateSummaryStatistics(results) {
    const stats = results.componentStatistics;
    
    // 计算平均值
    stats.avgTotalComponents = this.calculateAverage(stats.totalComponents);
    stats.avgSingleCellComponents = this.calculateAverage(stats.singleCellComponents);
    stats.avgMultiCellComponents = this.calculateAverage(stats.multiCellComponents);
    stats.avgLargestComponentSize = this.calculateAverage(stats.largestComponentSizes);
    stats.avgAverageComponentSize = this.calculateAverage(stats.averageComponentSizes);
    
    // 计算分布
    stats.componentDistribution = this.calculateDistribution(stats.totalComponents);
    stats.largestSizeDistribution = this.calculateDistribution(stats.largestComponentSizes);
  }

  /**
   * 计算平均值
   * @param {number[]} values - 数值数组
   * @returns {number} 平均值
   */
  calculateAverage(values) {
    if (values.length === 0) return 0;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  /**
   * 计算分布
   * @param {number[]} values - 数值数组
   * @returns {Object} 分布统计
   */
  calculateDistribution(values) {
    const distribution = {};
    
    for (const value of values) {
      distribution[value] = (distribution[value] || 0) + 1;
    }
    
    return distribution;
  }

  /**
   * 打印处理结果
   * @param {ProcessingResult} results - 处理结果
   */
  printProcessingResults(results) {
    console.log('\n📊 处理结果汇总:');
    console.log('=' .repeat(50));
    console.log(`总处理记录: ${results.totalProcessed}`);
    console.log(`有效编码: ${results.validEncodings} (${(results.validEncodings/results.totalProcessed*100).toFixed(1)}%)`);
    console.log(`无效编码: ${results.invalidEncodings} (${(results.invalidEncodings/results.totalProcessed*100).toFixed(1)}%)`);
    
    if (results.validEncodings > 0) {
      const stats = results.componentStatistics;
      console.log('\n🎨 连通域统计:');
      console.log(`平均连通域数: ${stats.avgTotalComponents.toFixed(2)}`);
      console.log(`平均单格域数: ${stats.avgSingleCellComponents.toFixed(2)}`);
      console.log(`平均多格域数: ${stats.avgMultiCellComponents.toFixed(2)}`);
      console.log(`平均最大域大小: ${stats.avgLargestComponentSize.toFixed(2)}格`);
      
      console.log('\n📈 连通域数量分布:');
      const sortedDistribution = Object.entries(stats.componentDistribution)
        .sort(([a], [b]) => parseInt(a) - parseInt(b));
      
      for (const [count, frequency] of sortedDistribution.slice(0, 10)) {
        const percentage = (frequency / results.validEncodings * 100).toFixed(1);
        console.log(`  ${count}个域: ${frequency}次 (${percentage}%)`);
      }
    }
  }

  /**
   * 导出染色结果
   * @param {ProcessingResult} results - 处理结果
   * @param {string} outputPath - 输出文件路径
   */
  async exportColoringResults(results, outputPath) {
    const exportData = {
      metadata: {
        totalProcessed: results.totalProcessed,
        validEncodings: results.validEncodings,
        invalidEncodings: results.invalidEncodings,
        processedAt: new Date().toISOString()
      },
      statistics: results.componentStatistics,
      coloringResults: results.coloringResults.map(result => ({
        index: result.index,
        componentCount: result.componentStats.totalComponents,
        largestComponent: result.componentStats.largestComponentSize,
        components: result.components.map(comp => ({
          id: comp.id,
          size: comp.size,
          positions: comp.positions
        }))
      }))
    };

    try {
      await fs.promises.writeFile(outputPath, JSON.stringify(exportData, null, 2));
      console.log(`✅ 染色结果已导出到: ${outputPath}`);
    } catch (error) {
      console.error(`❌ 导出失败: ${error.message}`);
      throw error;
    }
  }
}

// 类型定义
/**
 * @typedef {Object} ProcessingResult
 * @property {number} totalProcessed - 总处理数
 * @property {number} validEncodings - 有效编码数
 * @property {number} invalidEncodings - 无效编码数
 * @property {SingleProcessingResult[]} coloringResults - 染色结果
 * @property {Object} componentStatistics - 组件统计
 */

/**
 * @typedef {Object} SingleProcessingResult
 * @property {number} index - 记录索引
 * @property {boolean} valid - 是否有效
 * @property {boolean[]} relationEncoding - 关系编码
 * @property {ConnectedComponent[]} components - 连通域
 * @property {ComponentStatistics} componentStats - 统计信息
 * @property {string} error - 错误信息
 */

export default SlotDataProcessor;
