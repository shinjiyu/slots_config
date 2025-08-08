/**
 * 增强的连续检测算法
 * 基于连通域分析和预定义连线的连续符号检测
 */

import { performColoring, visualizeComponents } from './coloring-algorithm.js';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

/**
 * 增强的连续检测器
 */
export class EnhancedConsecutiveDetector {
  /**
   * 检测连续符号
   * @param {boolean[]} relationEncoding - 36位关系编码数组
   * @returns {ConsecutiveDetectionResult} 连续检测结果
   */
  static detectConsecutive(relationEncoding) {
    try {
      // 首先执行连通域染色
      const coloringResult = performColoring(relationEncoding);
      
      if (!coloringResult.valid) {
        return {
          valid: false,
          error: coloringResult.error,
          components: [],
          consecutiveGroups: [],
          statistics: null
        };
      }
      
      // 加载预定义连线
      const paylines = this.loadPaylines();
      
      // 分析连通域中的连续符号
      const consecutiveGroups = this.analyzeConsecutiveGroups(coloringResult.components, paylines);
      
      // 计算连续检测统计信息
      const statistics = this.calculateConsecutiveStatistics(consecutiveGroups);
      
      return {
        valid: true,
        error: null,
        components: coloringResult.components,
        consecutiveGroups,
        statistics,
        paylines
      };
    } catch (error) {
      return {
        valid: false,
        error: `连续检测失败: ${error.message}`,
        components: [],
        consecutiveGroups: [],
        statistics: null
      };
    }
  }
  
  /**
   * 加载预定义连线
   * @returns {Array} 连线数组
   */
  static loadPaylines() {
    try {
      // Fix the path issue by using process.cwd() instead of import.meta.url
      const paylinePath = path.join(process.cwd(), 'src/config/payline-connections.json');
      const data = fs.readFileSync(paylinePath, 'utf8');
      const paylineData = JSON.parse(data);
      
      if (paylineData && paylineData.paylineConnections && Array.isArray(paylineData.paylineConnections)) {
        return paylineData.paylineConnections;
      }
      
      throw new Error('连线数据格式不正确');
    } catch (error) {
      console.error('加载连线失败:', error.message);
      // 返回一个简单的默认连线
      return this.getDefaultPaylines();
    }
  }
  
  /**
   * 获取默认连线（当无法加载连线文件时使用）
   * @returns {Array} 默认连线数组
   */
  static getDefaultPaylines() {
    return [
      {
        lineId: 1,
        lineName: "默认连线 1",
        positions: [
          { row: 1, col: 0 },
          { row: 1, col: 1 },
          { row: 1, col: 2 },
          { row: 1, col: 3 },
          { row: 1, col: 4 }
        ]
      },
      {
        lineId: 2,
        lineName: "默认连线 2",
        positions: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
          { row: 0, col: 2 },
          { row: 0, col: 3 },
          { row: 0, col: 4 }
        ]
      },
      {
        lineId: 3,
        lineName: "默认连线 3",
        positions: [
          { row: 2, col: 0 },
          { row: 2, col: 1 },
          { row: 2, col: 2 },
          { row: 2, col: 3 },
          { row: 2, col: 4 }
        ]
      }
    ];
  }
  
  /**
   * 分析连通域中的连续符号组
   * @param {ConnectedComponent[]} components - 连通域列表
   * @param {Array} paylines - 预定义连线
   * @returns {ConsecutiveGroup[]} 连续符号组列表
   */
  static analyzeConsecutiveGroups(components, paylines) {
    const consecutiveGroups = [];
    
    // 为每个连线检查连续符号
    for (const payline of paylines) {
      // 获取连线上的位置
      const positions = payline.positions;
      
      // 检查连线上的连续符号
      const consecutiveSegments = this.findConsecutiveSegmentsOnPayline(positions, components);
      
      // 将找到的连续段添加到结果中
      for (const segment of consecutiveSegments) {
        consecutiveGroups.push({
          lineId: payline.lineId,
          lineName: payline.lineName,
          positions: segment.positions,
          length: segment.positions.length,
          startCol: segment.positions[0].col,
          endCol: segment.positions[segment.positions.length - 1].col,
          componentId: segment.componentId
        });
      }
    }
    
    return consecutiveGroups;
  }
  
  /**
   * 在连线上查找连续段
   * @param {Array} paylinePositions - 连线上的位置
   * @param {ConnectedComponent[]} components - 连通域列表
   * @returns {Array} 连续段列表
   */
  static findConsecutiveSegmentsOnPayline(paylinePositions, components) {
    const segments = [];
    let currentSegment = null;
    let currentComponentId = null;
    
    // 遍历连线上的每个位置
    for (let i = 0; i < paylinePositions.length; i++) {
      const position = paylinePositions[i];
      
      // 查找该位置所在的连通域
      const component = this.findComponentForPosition(position, components);
      
      if (component) {
        // 如果找到连通域
        if (currentSegment === null) {
          // 开始一个新的连续段
          currentSegment = {
            positions: [position],
            componentId: component.id
          };
          currentComponentId = component.id;
        } else if (component.id === currentComponentId) {
          // 继续当前连续段
          currentSegment.positions.push(position);
        } else {
          // 遇到新的连通域，结束当前段并开始新段
          if (currentSegment.positions.length >= 3) {
            segments.push(currentSegment);
          }
          
          currentSegment = {
            positions: [position],
            componentId: component.id
          };
          currentComponentId = component.id;
        }
      } else {
        // 如果位置不在任何连通域中，结束当前段
        if (currentSegment !== null && currentSegment.positions.length >= 3) {
          segments.push(currentSegment);
        }
        currentSegment = null;
        currentComponentId = null;
      }
    }
    
    // 处理最后一个段
    if (currentSegment !== null && currentSegment.positions.length >= 3) {
      segments.push(currentSegment);
    }
    
    return segments;
  }
  
  /**
   * 查找位置所在的连通域
   * @param {Object} position - 位置对象
   * @param {ConnectedComponent[]} components - 连通域列表
   * @returns {ConnectedComponent|null} 连通域或null
   */
  static findComponentForPosition(position, components) {
    for (const component of components) {
      for (const pos of component.positions) {
        if (pos.row === position.row && pos.col === position.col) {
          return component;
        }
      }
    }
    return null;
  }
  
  /**
   * 计算连续检测统计信息
   * @param {ConsecutiveGroup[]} consecutiveGroups - 连续组列表
   * @returns {ConsecutiveStatistics} 统计信息
   */
  static calculateConsecutiveStatistics(consecutiveGroups) {
    if (consecutiveGroups.length === 0) {
      return {
        totalGroups: 0,
        maxLength: 0,
        avgLength: 0,
        lineDistribution: {}
      };
    }
    
    const totalGroups = consecutiveGroups.length;
    const maxLength = Math.max(...consecutiveGroups.map(g => g.length));
    const avgLength = consecutiveGroups.reduce((sum, g) => sum + g.length, 0) / totalGroups;
    
    // 连线分布统计
    const lineDistribution = {};
    for (const group of consecutiveGroups) {
      const lineKey = `${group.lineId}`;
      lineDistribution[lineKey] = (lineDistribution[lineKey] || 0) + 1;
    }
    
    return {
      totalGroups,
      maxLength,
      avgLength: parseFloat(avgLength.toFixed(2)),
      lineDistribution
    };
  }
  
  /**
   * 可视化连续检测结果
   * @param {ConsecutiveDetectionResult} result - 连续检测结果
   * @returns {string} 可视化字符串
   */
  static visualizeConsecutiveResult(result) {
    if (!result.valid) {
      return `无效结果: ${result.error}`;
    }
    
    // 创建网格
    const grid = Array(3).fill(null).map(() => Array(5).fill('.'));
    
    // 标记连通域
    for (let i = 0; i < result.components.length; i++) {
      const component = result.components[i];
      const char = String.fromCharCode(65 + i % 26); // A-Z
      
      for (const pos of component.positions) {
        grid[pos.row][pos.col] = char.toLowerCase();
      }
    }
    
    // 标记连续组
    for (let i = 0; i < result.consecutiveGroups.length; i++) {
      const group = result.consecutiveGroups[i];
      const symbol = String(i + 1); // 使用数字标记连续组
      
      for (const pos of group.positions) {
        grid[pos.row][pos.col] = symbol;
      }
    }
    
    // 生成可视化字符串
    let visualization = '连续检测可视化 (3x5网格):\n';
    visualization += '┌─────────────┐\n';
    
    for (let row = 0; row < 3; row++) {
      visualization += '│ ';
      for (let col = 0; col < 5; col++) {
        visualization += grid[row][col] + ' ';
      }
      visualization += '│\n';
    }
    
    visualization += '└─────────────┘\n';
    visualization += `图例: 数字表示连续组编号, 小写字母表示连通域\n`;
    
    // 添加连续组信息
    if (result.consecutiveGroups.length > 0) {
      visualization += '\n连续组详情:\n';
      for (let i = 0; i < result.consecutiveGroups.length; i++) {
        const group = result.consecutiveGroups[i];
        
        visualization += `${i + 1}. 连线${group.lineId} (${group.lineName}) ${group.length}连 `;
        visualization += `(列${group.startCol + 1}-${group.endCol + 1})`;
        visualization += '\n';
      }
    }
    
    return visualization;
  }
}

// 类型定义（用于JSDoc）
/**
 * @typedef {Object} Position
 * @property {number} row - 行索引 (0-2)
 * @property {number} col - 列索引 (0-4)
 */

/**
 * @typedef {Object} ConnectedComponent
 * @property {number} id - 连通域唯一标识
 * @property {Position[]} positions - 连通域包含的位置
 * @property {number} size - 连通域大小
 */

/**
 * @typedef {Object} ConsecutiveGroup
 * @property {number} lineId - 连线ID
 * @property {string} lineName - 连线名称
 * @property {Position[]} positions - 连续组包含的位置
 * @property {number} length - 连续长度
 * @property {number} startCol - 起始列
 * @property {number} endCol - 结束列
 * @property {number} componentId - 连通域ID
 */

/**
 * @typedef {Object} ConsecutiveStatistics
 * @property {number} totalGroups - 总连续组数
 * @property {number} maxLength - 最大连续长度
 * @property {number} avgLength - 平均连续长度
 * @property {Object} lineDistribution - 连线分布
 */

/**
 * @typedef {Object} ConsecutiveDetectionResult
 * @property {boolean} valid - 是否有效
 * @property {string|null} error - 错误信息
 * @property {ConnectedComponent[]} components - 连通域列表
 * @property {ConsecutiveGroup[]} consecutiveGroups - 连续组列表
 * @property {ConsecutiveStatistics|null} statistics - 统计信息
 * @property {Array} paylines - 预定义连线
 */