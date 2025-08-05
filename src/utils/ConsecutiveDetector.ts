/**
 * 连续符号检测器
 * 用于在关系编码中检测2连、3连、4连、5连
 */

import { Payline, Position, Symbol } from '../types';

export interface ConsecutiveMatch {
  paylineId: number;
  symbol: string;
  length: number;        // 2, 3, 4, 或 5
  startPosition: number; // 连续开始的位置索引
  positions: Position[]; // 连续位置的具体坐标
  payout: number;        // 该连续的倍率
}

export interface PatternConsecutiveAnalysis {
  matches: ConsecutiveMatch[];
  totalPayout: number;
  maxConsecutive: number; // 最长连续长度
  paylineResults: Map<number, ConsecutiveMatch[]>; // 按连线分组的结果
}

/**
 * 连续符号检测器
 */
export class ConsecutiveDetector {
  
  /**
   * 从关系编码图案中检测所有连续符号
   */
  public static detectConsecutiveInPattern(
    pattern: string[][], // 3x5的符号图案
    paylines: Payline[],
    symbols: Symbol[]
  ): PatternConsecutiveAnalysis {
    const matches: ConsecutiveMatch[] = [];
    const paylineResults = new Map<number, ConsecutiveMatch[]>();
    
    // 为每条连线检测连续符号
    for (const payline of paylines) {
      const lineMatches = this.detectConsecutiveInPayline(pattern, payline, symbols);
      
      if (lineMatches.length > 0) {
        matches.push(...lineMatches);
        paylineResults.set(payline.id, lineMatches);
      }
    }
    
    // 计算总倍率和最大连续长度
    const totalPayout = matches.reduce((sum, match) => sum + match.payout, 0);
    const maxConsecutive = matches.length > 0 ? Math.max(...matches.map(m => m.length)) : 0;
    
    return {
      matches,
      totalPayout,
      maxConsecutive,
      paylineResults
    };
  }
  
  /**
   * 在单条连线中检测连续符号
   */
  private static detectConsecutiveInPayline(
    pattern: string[][],
    payline: Payline,
    symbols: Symbol[]
  ): ConsecutiveMatch[] {
    const matches: ConsecutiveMatch[] = [];
    
    // 获取连线上的符号序列
    const symbolSequence = payline.positions.map(pos => pattern[pos.row][pos.col]);
    
    // 连续检测必须从第一列开始（这是老虎机的标准规则）
    let consecutiveLength = 1;
    const firstSymbol = symbolSequence[0];
    
    // 从第二个位置开始，检查连续性
    for (let i = 1; i < symbolSequence.length; i++) {
      if (symbolSequence[i] === firstSymbol) {
        consecutiveLength++;
      } else {
        break; // 连续中断
      }
    }
    
    // 如果连续长度 >= 2，则产生匹配
    if (consecutiveLength >= 2) {
      const symbolConfig = symbols.find(s => s.id === firstSymbol || s.name === firstSymbol);
      
      if (symbolConfig) {
        // 根据连续长度计算倍率
        const payout = this.getPayoutForLength(symbolConfig, consecutiveLength);
        
        if (payout > 0) {
          matches.push({
            paylineId: payline.id,
            symbol: firstSymbol,
            length: consecutiveLength,
            startPosition: 0,
            positions: payline.positions.slice(0, consecutiveLength),
            payout
          });
        }
      }
    }
    
    return matches;
  }
  
  /**
   * 根据连续长度获取对应的倍率
   */
  private static getPayoutForLength(symbol: Symbol, length: number): number {
    switch (length) {
      case 2: return symbol.payouts.two;
      case 3: return symbol.payouts.three;
      case 4: return symbol.payouts.four;
      case 5: return symbol.payouts.five;
      default: return 0;
    }
  }
  
  /**
   * 从关系编码中推断可能的连续匹配
   * 这是关系编码算法的核心部分
   */
  public static detectConsecutiveFromRelationEncoding(
    relationEncoding: boolean[36], // 4个9位连接组的完整编码
    paylines: Payline[],
    symbols: Symbol[]
  ): PatternConsecutiveAnalysis {
    const matches: ConsecutiveMatch[] = [];
    const paylineResults = new Map<number, ConsecutiveMatch[]>();
    
    // 为每条连线生成位模式
    for (const payline of paylines) {
      const paylineBitPattern = this.generatePaylineBitPattern(payline);
      
      // 检查该连线是否与关系编码匹配
      if (this.matchesRelationEncoding(relationEncoding, paylineBitPattern)) {
        // 如果匹配，检测可能的连续长度
        const consecutiveMatches = this.detectConsecutiveFromPayline(
          relationEncoding, 
          payline, 
          symbols
        );
        
        if (consecutiveMatches.length > 0) {
          matches.push(...consecutiveMatches);
          paylineResults.set(payline.id, consecutiveMatches);
        }
      }
    }
    
    const totalPayout = matches.reduce((sum, match) => sum + match.payout, 0);
    const maxConsecutive = matches.length > 0 ? Math.max(...matches.map(m => m.length)) : 0;
    
    return {
      matches,
      totalPayout,
      maxConsecutive,
      paylineResults
    };
  }
  
  /**
   * 为连线生成36位的位模式
   */
  private static generatePaylineBitPattern(payline: Payline): boolean[36] {
    const bitPattern = new Array(36).fill(false);
    
    // 为4个连接组生成9位编码
    for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
      const fromPos = payline.positions[groupIndex];
      const toPos = payline.positions[groupIndex + 1];
      
      // 计算9位连接编码中的位索引
      const bitIndex = fromPos.row * 3 + toPos.row;
      const globalBitIndex = groupIndex * 9 + bitIndex;
      
      bitPattern[globalBitIndex] = true;
    }
    
    return bitPattern;
  }
  
  /**
   * 检查关系编码是否匹配连线位模式
   */
  private static matchesRelationEncoding(
    relationEncoding: boolean[36],
    paylineBitPattern: boolean[36]
  ): boolean {
    // 检查每个连接组
    for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
      const groupStart = groupIndex * 9;
      const groupEnd = groupStart + 9;
      
      const relationGroup = relationEncoding.slice(groupStart, groupEnd);
      const paylineGroup = paylineBitPattern.slice(groupStart, groupEnd);
      
      // 连线的位必须是关系编码的子集
      if (!this.isSubset(paylineGroup, relationGroup)) {
        return false;
      }
    }
    
    return true;
  }
  
  /**
   * 检查数组A是否是数组B的子集
   */
  private static isSubset(subset: boolean[], superset: boolean[]): boolean {
    for (let i = 0; i < subset.length; i++) {
      if (subset[i] && !superset[i]) {
        return false;
      }
    }
    return true;
  }
  
  /**
   * 从匹配的连线中检测连续符号
   */
  private static detectConsecutiveFromPayline(
    relationEncoding: boolean[36],
    payline: Payline,
    symbols: Symbol[]
  ): ConsecutiveMatch[] {
    const matches: ConsecutiveMatch[] = [];
    
    // 分析连接组的连续性
    const consecutiveLength = this.analyzeConsecutiveLengthFromEncoding(
      relationEncoding, 
      payline
    );
    
    // 为每种可能的符号生成匹配
    for (const symbol of symbols) {
      for (let length = 2; length <= Math.min(consecutiveLength, 5); length++) {
        const payout = this.getPayoutForLength(symbol, length);
        
        if (payout > 0) {
          matches.push({
            paylineId: payline.id,
            symbol: symbol.id,
            length,
            startPosition: 0,
            positions: payline.positions.slice(0, length),
            payout
          });
        }
      }
    }
    
    return matches;
  }
  
  /**
   * 从关系编码中分析连续长度
   */
  private static analyzeConsecutiveLengthFromEncoding(
    relationEncoding: boolean[36],
    payline: Payline
  ): number {
    // 检查连接组的连续性
    let consecutiveGroups = 0;
    
    for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
      const fromPos = payline.positions[groupIndex];
      const toPos = payline.positions[groupIndex + 1];
      
      const bitIndex = fromPos.row * 3 + toPos.row;
      const globalBitIndex = groupIndex * 9 + bitIndex;
      
      if (relationEncoding[globalBitIndex]) {
        consecutiveGroups++;
      } else {
        break; // 连续中断
      }
    }
    
    // 连续组数+1 = 连续符号数
    return consecutiveGroups + 1;
  }
  
  /**
   * 计算关系编码的理论最大倍率
   */
  public static calculateMaxTheoreticalPayout(
    relationEncoding: boolean[36],
    paylines: Payline[],
    symbols: Symbol[]
  ): number {
    let maxPayout = 0;
    
    // 找到最高倍率的符号
    const maxPayoutSymbol = symbols.reduce((max, symbol) => {
      const symbolMax = Math.max(
        symbol.payouts.two,
        symbol.payouts.three,
        symbol.payouts.four,
        symbol.payouts.five
      );
      const currentMax = Math.max(
        max.payouts.two,
        max.payouts.three,
        max.payouts.four,
        max.payouts.five
      );
      return symbolMax > currentMax ? symbol : max;
    });
    
    // 计算每条连线的最大可能倍率
    for (const payline of paylines) {
      const paylineBitPattern = this.generatePaylineBitPattern(payline);
      
      if (this.matchesRelationEncoding(relationEncoding, paylineBitPattern)) {
        const maxLength = this.analyzeConsecutiveLengthFromEncoding(relationEncoding, payline);
        const payout = this.getPayoutForLength(maxPayoutSymbol, Math.min(maxLength, 5));
        maxPayout += payout;
      }
    }
    
    return maxPayout;
  }
}