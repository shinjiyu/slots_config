/**
 * 连通域染色算法
 * 基于关系编码对3×5格子空间进行连通域分析
 */

import { Position } from '../types';

// 引入增强的连续匹配接口
export interface EnhancedConsecutiveMatch {
  paylineId: number;
  symbolId: string;
  length: number;
  startPosition: number;
  positions: Position[];
  payout: number;
  componentId: number;
}

// 连通域特征描述 (基于连线检测结果，无payout)
export interface ComponentFeature {
  length: number;              // 连续长度
  paylineCount: number;        // 该连通域参与的连线数
  originalComponentId: number; // 原始连通域ID
}

// 标准化的连通域模式 (基于连线检测结果)
export interface ComponentPattern {
  patternId: string;                    // 标准化模式ID (这就是等价类标识符)
  componentFeatures: ComponentFeature[]; // 连通域特征列表
}

export interface ConnectedComponent {
  id: number;                    // 连通域ID
  positions: Position[];         // 该连通域包含的格子位置
  symbolId?: string;             // 该连通域对应的符号(在实际图案中确定)
}

export class ConnectedComponentAnalyzer {
  /**
   * 执行连通域分析
   */
  public static performConnectedComponentAnalysis(
    relationEncoding: boolean[]
  ): ConnectedComponent[] {
    const visited = Array(3).fill(null).map(() => Array(5).fill(false));
    const components: ConnectedComponent[] = [];
    let componentId = 0;
    
    // 遍历每个格子作为连通域的起点
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        if (!visited[row][col]) {
          const component = this.exploreConnectedComponent(
            row, col, relationEncoding, visited, componentId++
          );
          components.push(component);
        }
      }
    }
    
    return components;
  }

  /**
   * 深度优先搜索探索连通域
   */
  private static exploreConnectedComponent(
    startRow: number,
    startCol: number,
    relationEncoding: boolean[],
    visited: boolean[][],
    componentId: number
  ): ConnectedComponent {
    const positions: Position[] = [];
    const stack: Position[] = [{ row: startRow, col: startCol }];
    
    while (stack.length > 0) {
      const current = stack.pop()!;
      const { row, col } = current;
      
      if (visited[row][col]) continue;
      visited[row][col] = true;
      positions.push({ row, col });
      
      // 检查相邻格子的连通性
      const neighbors = this.getConnectedNeighbors(current, relationEncoding);
      for (const neighbor of neighbors) {
        if (!visited[neighbor.row][neighbor.col]) {
          stack.push(neighbor);
        }
      }
    }
    
    return {
      id: componentId,
      positions: positions.sort((a, b) => 
        a.row !== b.row ? a.row - b.row : a.col - b.col
      ) // 排序便于调试和显示
    };
  }

  /**
   * 获取与当前位置连通的相邻格子
   */
  private static getConnectedNeighbors(
    position: Position,
    relationEncoding: boolean[]
  ): Position[] {
    const neighbors: Position[] = [];
    const { row, col } = position;
    
    // 检查左邻居
    if (col > 0) {
      const leftConnection = this.checkConnection(
        { row, col: col - 1 }, position, relationEncoding
      );
      if (leftConnection) {
        neighbors.push({ row, col: col - 1 });
      }
    }
    
    // 检查右邻居  
    if (col < 4) {
      const rightConnection = this.checkConnection(
        position, { row, col: col + 1 }, relationEncoding
      );
      if (rightConnection) {
        neighbors.push({ row, col: col + 1 });
      }
    }
    
    return neighbors;
  }

  /**
   * 检查两个相邻位置之间是否有连接
   */
  private static checkConnection(
    fromPos: Position,
    toPos: Position,
    relationEncoding: boolean[]
  ): boolean {
    if (Math.abs(fromPos.col - toPos.col) !== 1) return false;
    
    const groupIndex = Math.min(fromPos.col, toPos.col);
    const bitIndex = fromPos.row * 3 + toPos.row;
    const globalBitIndex = groupIndex * 9 + bitIndex;
    
    return relationEncoding[globalBitIndex];
  }

  /**
   * 找到包含指定位置序列的连通域
   */
  public static findComponentForPositions(
    positions: Position[],
    components: ConnectedComponent[]
  ): number {
    for (const component of components) {
      // 检查所有位置是否都在同一连通域内
      if (positions.every(pos => 
        component.positions.some(cPos => 
          cPos.row === pos.row && cPos.col === pos.col
        )
      )) {
        return component.id;
      }
    }
    return -1; // 未找到对应连通域
  }

  /**
   * 可视化连通域分析结果
   */
  public static visualizeComponents(
    components: ConnectedComponent[]
  ): string {
    const grid = Array(3).fill(null).map(() => Array(5).fill(-1));
    
    // 填充连通域ID
    for (const component of components) {
      for (const pos of component.positions) {
        grid[pos.row][pos.col] = component.id;
      }
    }
    
    // 生成可视化字符串
    let result = '连通域分析结果:\n';
    for (let row = 0; row < 3; row++) {
      result += grid[row].map(id => `[${id}]`).join(' ') + '\n';
    }
    
    result += '\n连通域详情:\n';
    for (const component of components) {
      result += `域${component.id}: ${component.positions.length}个格子 `;
      result += `${component.positions.map(p => `(${p.row},${p.col})`).join(', ')}\n`;
    }
    
    return result;
  }

  /**
   * 分析连通域的统计信息
   */
  public static analyzeComponentStatistics(
    components: ConnectedComponent[]
  ): {
    totalComponents: number;
    singleCellComponents: number;
    multiCellComponents: number;
    largestComponentSize: number;
    averageComponentSize: number;
  } {
    const singleCellComponents = components.filter(c => c.positions.length === 1).length;
    const multiCellComponents = components.length - singleCellComponents;
    const largestComponentSize = Math.max(...components.map(c => c.positions.length));
    const averageComponentSize = components.reduce((sum, c) => sum + c.positions.length, 0) / components.length;

    return {
      totalComponents: components.length,
      singleCellComponents,
      multiCellComponents,
      largestComponentSize,
      averageComponentSize: Math.round(averageComponentSize * 100) / 100
    };
  }

  /**
   * 标准化连线检测结果 - 将具体连通域ID抽象化为等价类
   * 解决 Case A(两个2号域3连) 和 Case B(两个1号域3连) 应该被视为相同模式的问题
   * 注意：这里标准化的是连线检测结果，不是染色结果本身
   */
  public static normalizeComponentPattern(
    enhancedMatches: EnhancedConsecutiveMatch[]
  ): ComponentPattern {
    // 按连通域分组
    const componentGroups = new Map<number, EnhancedConsecutiveMatch[]>();
    
    for (const match of enhancedMatches) {
      if (!componentGroups.has(match.componentId)) {
        componentGroups.set(match.componentId, []);
      }
      componentGroups.get(match.componentId)!.push(match);
    }

    // 为每个连通域提取特征描述(无payout信息)
    const componentFeatures: ComponentFeature[] = [];
    
    for (const [componentId, matches] of componentGroups) {
      // 选择最长连续作为该连通域的代表
      const bestMatch = matches.reduce((best, current) => 
        current.length > best.length ? current : best
      );
      
      componentFeatures.push({
        length: bestMatch.length,
        paylineCount: matches.length,
        originalComponentId: componentId
      });
    }

    // 按特征排序以确保模式标准化
    componentFeatures.sort((a, b) => {
      if (a.length !== b.length) return b.length - a.length; // 长度降序
      return b.paylineCount - a.paylineCount; // 连线数降序
    });

    // 生成标准化模式ID
    const patternId = this.generatePatternId(componentFeatures);
    
    return {
      patternId,
      componentFeatures
    };
  }

  /**
   * 计算连通域的形状特征
   */
  private static computeComponentShape(component: ConnectedComponent): string {
    const positions = component.positions.sort((a, b) => 
      a.row !== b.row ? a.row - b.row : a.col - b.col
    );
    
    // 相对于第一个位置的偏移量
    const base = positions[0];
    const offsets = positions.map(pos => ({
      dr: pos.row - base.row,
      dc: pos.col - base.col
    }));
    
    // 生成形状描述字符串
    return offsets.map(o => `${o.dr},${o.dc}`).join('|');
  }

  /**
   * 生成标准化的模式ID (基于连线检测结果，无payout)
   * 格式: "长度c连线数l_长度c连线数l_..."
   * 例如: "3c2l_2c1l" 表示一个3连(2条线)和一个2连(1条线)
   */
  private static generatePatternId(features: ComponentFeature[]): string {
    return features
      .map(f => `${f.length}c${f.paylineCount}l`)
      .join('_');
  }

  /**
   * 判断两个模式是否等价
   */
  public static arePatternEquivalent(pattern1: ComponentPattern, pattern2: ComponentPattern): boolean {
    return pattern1.patternId === pattern2.patternId;
  }
}