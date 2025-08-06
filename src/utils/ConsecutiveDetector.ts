/**
 * 连续符号检测器
 * 用于在关系编码中检测2连、3连、4连、5连
 */

import { Payline, Position, Symbol } from '../types';
import { ConnectedComponentAnalyzer, ConnectedComponent, ComponentPattern, EnhancedConsecutiveMatch as ImportedEnhancedConsecutiveMatch } from './ConnectedComponentAnalyzer';

export interface ConsecutiveMatch {
  paylineId: number;
  symbolId: string;      // 符号标识 i
  length: number;        // 连续长度 j (2, 3, 4, 或 5)
  startPosition: number; // 连续开始的位置索引
  positions: Position[]; // 连续位置的具体坐标
  payout: number;        // P_ij - 该符号该长度的倍率
}

export interface EnhancedConsecutiveMatch extends ConsecutiveMatch {
  componentId: number;   // 连通域ID - 新增！
}

export interface NormalizedPatternAnalysis {
  pattern: ComponentPattern;           // 标准化模式
  matches: EnhancedConsecutiveMatch[]; // 增强匹配结果
  components: ConnectedComponent[];    // 连通域信息
  payoutMatrix: EnhancedPayoutMatrix; // 倍率矩阵
}

export interface PayoutMatrix {
  // 二维系数矩阵 f_ij
  coefficients: boolean[][]; // [symbolIndex][lengthIndex-2]
  // 倍率配置矩阵 P_ij
  payoutTable: number[][];   // [symbolIndex][lengthIndex-2]
  // 总倍率
  totalPayout: number;
}

export interface EnhancedPayoutMatrix {
  resolvedMatches: EnhancedConsecutiveMatch[];
  totalPayout: number;
  componentAnalysis: {
    componentId: number;
    possibleMatches: EnhancedConsecutiveMatch[];
    selectedMatch: EnhancedConsecutiveMatch;
  }[];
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
            symbolId: firstSymbol,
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
   * 增强的连续检测 - 包含连通域分析
   */
  public static detectConsecutiveWithComponents(
    relationEncoding: boolean[],
    paylines: Payline[],
    symbols: Symbol[]
  ): {
    matches: EnhancedConsecutiveMatch[];
    components: ConnectedComponent[];
    payoutMatrix: EnhancedPayoutMatrix;
  } {
    // 1. 执行连通域分析
    const components = ConnectedComponentAnalyzer.performConnectedComponentAnalysis(relationEncoding);
    
    // 2. 为每条连线检测连续并关联连通域
    const matches: EnhancedConsecutiveMatch[] = [];
    
    for (const payline of paylines) {
      const paylineBitPattern = this.generatePaylineBitPattern(payline);
      
      if (this.matchesRelationEncoding(relationEncoding, paylineBitPattern)) {
        const length = this.analyzeConsecutiveLengthFromEncoding(
          relationEncoding, payline
        );
        
        // 找到该连续序列对应的连通域
        const consecutivePositions = payline.positions.slice(0, length);
        const componentId = ConnectedComponentAnalyzer.findComponentForPositions(
          consecutivePositions, components
        );
        
        // 为每种可能的符号创建匹配记录
        for (const symbol of symbols) {
          const payout = this.getPayoutForLength(symbol, length);
          if (payout > 0) {
            matches.push({
              paylineId: payline.id,
              symbolId: symbol.id,
              length,
              startPosition: 0,
              positions: consecutivePositions,
              payout,
              componentId // 关键：连通域标识
            });
          }
        }
      }
    }
    
    // 3. 计算增强的二维倍率矩阵
    const payoutMatrix = this.calculateEnhancedPayoutMatrix(matches, symbols);
    
    return { matches, components, payoutMatrix };
  }

  /**
   * 标准化连续检测 - 解决连通域ID等价性问题
   * Case A(两个2号域3连) 和 Case B(两个1号域3连) 被识别为相同模式
   */
  public static detectConsecutiveWithNormalizedPattern(
    relationEncoding: boolean[],
    paylines: Payline[],
    symbols: Symbol[]
  ): NormalizedPatternAnalysis {
    // 1. 执行标准的增强连续检测
    const enhancedResult = this.detectConsecutiveWithComponents(
      relationEncoding, paylines, symbols
    );

    // 2. 标准化连通域模式
    const pattern = ConnectedComponentAnalyzer.normalizeComponentPattern(
      enhancedResult.matches
    );

    return {
      pattern,
      matches: enhancedResult.matches,
      components: enhancedResult.components,
      payoutMatrix: enhancedResult.payoutMatrix
    };
  }

  /**
   * 从关系编码中推断可能的连续匹配 - 使用二维倍率矩阵 (原版本)
   * 这是关系编码算法的核心部分
   */
  public static detectConsecutiveFromRelationEncoding(
    relationEncoding: boolean[], // 4个9位连接组的完整编码
    paylines: Payline[],
    symbols: Symbol[]
  ): PatternConsecutiveAnalysis {
    const matches: ConsecutiveMatch[] = [];
    const paylineResults = new Map<number, ConsecutiveMatch[]>();
    
    // 计算二维倍率矩阵
    const payoutMatrix = this.calculatePayoutMatrix(relationEncoding, paylines, symbols);
    
    // 为每条连线生成位模式
    for (const payline of paylines) {
      const paylineBitPattern = this.generatePaylineBitPattern(payline);
      
      // 检查该连线是否与关系编码匹配
      if (this.matchesRelationEncoding(relationEncoding, paylineBitPattern)) {
        // 如果匹配，检测可能的连续长度
        const consecutiveMatches = this.detectConsecutiveFromPaylineMatrix(
          relationEncoding, 
          payline, 
          symbols,
          payoutMatrix
        );
        
        if (consecutiveMatches.length > 0) {
          matches.push(...consecutiveMatches);
          paylineResults.set(payline.id, consecutiveMatches);
        }
      }
    }
    
    const totalPayout = payoutMatrix.totalPayout;
    const maxConsecutive = matches.length > 0 ? Math.max(...matches.map(m => m.length)) : 0;
    
    return {
      matches,
      totalPayout,
      maxConsecutive,
      paylineResults
    };
  }

  /**
   * 计算二维倍率矩阵 - Σ(i=1 to 8) Σ(j=2 to 5) f_ij × P_ij
   */
  private static calculatePayoutMatrix(
    relationEncoding: boolean[],
    paylines: Payline[],
    symbols: Symbol[]
  ): PayoutMatrix {
    // 初始化二维系数矩阵 f_ij
    const coefficients: boolean[][] = Array(symbols.length).fill(null)
      .map(() => Array(4).fill(false)); // j=2,3,4,5 对应索引0,1,2,3
    
    // 初始化倍率配置矩阵 P_ij
    const payoutTable: number[][] = Array(symbols.length).fill(null)
      .map((_, symbolIdx) => [
        symbols[symbolIdx].payouts.two,   // P_i2
        symbols[symbolIdx].payouts.three, // P_i3
        symbols[symbolIdx].payouts.four,  // P_i4
        symbols[symbolIdx].payouts.five   // P_i5
      ]);
    
    // 遍历所有连线，检测连续符号
    for (const payline of paylines) {
      const paylineBitPattern = this.generatePaylineBitPattern(payline);
      
      if (this.matchesRelationEncoding(relationEncoding, paylineBitPattern)) {
        // 分析该连线的最大连续长度
        const maxLength = this.analyzeConsecutiveLengthFromEncoding(
          relationEncoding, payline
        );
        
        // 为每种可能的符号和长度组合设置系数
        for (let symbolIdx = 0; symbolIdx < symbols.length; symbolIdx++) {
          for (let length = 2; length <= Math.min(maxLength, 5); length++) {
            const lengthIdx = length - 2; // 转换为数组索引
            coefficients[symbolIdx][lengthIdx] = true; // f_ij = 1
          }
        }
      }
    }
    
    // 计算总倍率：Σ(i=1 to 8) Σ(j=2 to 5) f_ij × P_ij
    let totalPayout = 0;
    for (let i = 0; i < symbols.length; i++) {
      for (let j = 0; j < 4; j++) {
        if (coefficients[i][j]) { // f_ij = 1
          totalPayout += payoutTable[i][j]; // f_ij × P_ij
        }
      }
    }
    
    return {
      coefficients,
      payoutTable,
      totalPayout
    };
  }

  /**
   * 计算增强的二维倍率矩阵 - 基于连通域分析
   */
  private static calculateEnhancedPayoutMatrix(
    matches: EnhancedConsecutiveMatch[],
    symbols: Symbol[]
  ): EnhancedPayoutMatrix {
    // 按连通域分组匹配
    const componentMatches = new Map<number, EnhancedConsecutiveMatch[]>();
    
    for (const match of matches) {
      if (!componentMatches.has(match.componentId)) {
        componentMatches.set(match.componentId, []);
      }
      componentMatches.get(match.componentId)!.push(match);
    }
    
    // 为每个连通域选择最优符号配置
    const resolvedMatches: EnhancedConsecutiveMatch[] = [];
    let totalPayout = 0;
    
    for (const [componentId, compMatches] of componentMatches) {
      // 对每个连通域，选择倍率最高的符号配置
      const bestMatch = compMatches.reduce((best, current) => 
        current.payout > best.payout ? current : best
      );
      
      resolvedMatches.push(bestMatch);
      totalPayout += bestMatch.payout;
    }
    
    return {
      resolvedMatches,
      totalPayout,
      componentAnalysis: Array.from(componentMatches.entries()).map(([id, matches]) => ({
        componentId: id,
        possibleMatches: matches,
        selectedMatch: matches.reduce((best, current) => 
          current.payout > best.payout ? current : best
        )
      }))
    };
  }
  
  /**
   * 为连线生成36位的位模式
   */
  private static generatePaylineBitPattern(payline: Payline): boolean[] {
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
    relationEncoding: boolean[],
    paylineBitPattern: boolean[]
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
   * 从匹配的连线中检测连续符号 - 使用二维倍率矩阵
   */
  private static detectConsecutiveFromPaylineMatrix(
    relationEncoding: boolean[],
    payline: Payline,
    symbols: Symbol[],
    payoutMatrix: PayoutMatrix
  ): ConsecutiveMatch[] {
    const matches: ConsecutiveMatch[] = [];
    
    // 分析连接组的连续性
    const consecutiveLength = this.analyzeConsecutiveLengthFromEncoding(
      relationEncoding, 
      payline
    );
    
    // 为每种符号检查其在系数矩阵中的活跃状态
    for (let symbolIdx = 0; symbolIdx < symbols.length; symbolIdx++) {
      const symbol = symbols[symbolIdx];
      
      for (let length = 2; length <= Math.min(consecutiveLength, 5); length++) {
        const lengthIdx = length - 2;
        
        // 检查该符号该长度的系数是否为1 (f_ij = 1)
        if (payoutMatrix.coefficients[symbolIdx][lengthIdx]) {
          const payout = payoutMatrix.payoutTable[symbolIdx][lengthIdx]; // P_ij
          
          if (payout > 0) {
            matches.push({
              paylineId: payline.id,
              symbolId: symbol.id,
              length,
              startPosition: 0,
              positions: payline.positions.slice(0, length),
              payout
            });
          }
        }
      }
    }
    
    return matches;
  }

  /**
   * 从匹配的连线中检测连续符号 - 旧版本(向后兼容)
   */
  private static detectConsecutiveFromPayline(
    relationEncoding: boolean[],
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
            symbolId: symbol.id, // 修正：使用symbolId而不是symbol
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
   * 从关系编码中分析连续长度 - 使用模板截断方法
   * 36位关系编码本身就是五连模板，通过逐步截断检测更短连续
   */
  private static analyzeConsecutiveLengthFromEncoding(
    relationEncoding: boolean[],
    payline: Payline
  ): number {
    // 为该连线生成位模式
    const paylineBitPattern = this.generatePaylineBitPattern(payline);
    
    // 从五连开始向下检测，一旦匹配就停止
    for (let length = 5; length >= 2; length--) {
      // 生成对应长度的模板
      const template = this.generateLengthTemplate(relationEncoding, length);
      
      // 检查该长度模板是否与连线匹配
      if (this.matchesRelationEncoding(template, paylineBitPattern)) {
        return length;
      }
    }
    
    return 0; // 无匹配
  }
  
  /**
   * 生成指定长度的关系编码模板
   * length=5: 完整36位
   * length=4: 前27位，后9位置0
   * length=3: 前18位，后18位置0  
   * length=2: 前9位，后27位置0
   */
  private static generateLengthTemplate(
    relationEncoding: boolean[],
    length: number
  ): boolean[] {
    const template = new Array(36).fill(false);
    const activeBits = (length - 1) * 9; // 连续长度-1 = 连接组数 = 活跃位数
    
    // 复制前activeBits位，其余位保持false(置0)
    for (let i = 0; i < activeBits && i < 36; i++) {
      template[i] = relationEncoding[i];
    }
    
    return template;
  }
  
  /**
   * 计算关系编码的理论最大倍率
   */
  public static calculateMaxTheoreticalPayout(
    relationEncoding: boolean[],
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