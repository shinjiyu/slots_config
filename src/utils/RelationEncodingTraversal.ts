/**
 * 关系编码遍历算法
 * 遍历所有390,625个有效的4连接组组合，并对每个组合执行连线检测
 */

import { ConnectionGroupInterface, RelationEncodingGenerator } from './RelationEncoding';
import { ConsecutiveDetector, PatternConsecutiveAnalysis } from './ConsecutiveDetector';
import { Payline, Symbol } from '../types';

export interface TraversalResult {
  sequence: ConnectionGroupInterface[];
  encoding: boolean[];
  consecutiveAnalysis: PatternConsecutiveAnalysis;
  totalPayout: number;
  matchingPaylines: number[];
}

export interface TraversalConfig {
  targetPayout?: number;
  minPayout?: number;
  maxPayout?: number;
  maxResults?: number;
  payoutTolerance?: number;
  requireMinConsecutive?: number;
  onProgress?: (current: number, total: number, found: number) => void;
}

export interface TraversalStatistics {
  totalCombinations: number;
  processedCombinations: number;
  validResults: number;
  averagePayout: number;
  minPayout: number;
  maxPayout: number;
  timeSpent: number;
  payoutDistribution: Map<number, number>;
}

/**
 * 关系编码遍历器
 */
export class RelationEncodingTraversal {
  private generator: RelationEncodingGenerator;
  private validGroups: ConnectionGroupInterface[];
  private allGroups: ConnectionGroupInterface[]; // 包含0连接组的完整组列表
  private compatibilityTable: boolean[][][][];
  private zeroGroup: ConnectionGroupInterface; // 0连接组

  constructor() {
    console.log('初始化关系编码遍历器...');
    this.generator = new RelationEncodingGenerator();
    this.validGroups = this.generator.getValidConnectionGroups();
    this.compatibilityTable = this.generator.getCompatibilityTable();
    
    // 创建0连接组（不含任何连接）
    this.zeroGroup = {
      id: 0,
      encoding: 0, // 9位全为0
      entryCode: 0,
      exitCode: 0,
      entryPattern: 0,
      exitPattern: 0,
      connections: [] // 空连接数组
    };
    
    // 创建包含0连接组的完整组列表
    this.allGroups = [this.zeroGroup, ...this.validGroups];
    
    console.log(`加载了 ${this.validGroups.length} 个有效连接组 + 1个0连接组`);
    console.log(`总共 ${this.allGroups.length} 个连接组可用于遍历`);
  }

  /**
   * 遍历所有有效的4连接组组合
   */
  public async traverseAllCombinations(
    paylines: Payline[],
    symbols: Symbol[],
    config: TraversalConfig = {}
  ): Promise<{
    results: TraversalResult[];
    statistics: TraversalStatistics;
  }> {
    const startTime = performance.now();
    const results: TraversalResult[] = [];
    
    // 配置默认值
    const {
      maxResults = 10000,
      minPayout = 0,
      maxPayout = Infinity,
      targetPayout,
      payoutTolerance = 5,
      requireMinConsecutive = 2,
      onProgress
    } = config;

    // 统计信息
    const statistics: TraversalStatistics = {
      totalCombinations: 0,
      processedCombinations: 0,
      validResults: 0,
      averagePayout: 0,
      minPayout: Infinity,
      maxPayout: 0,
      timeSpent: 0,
      payoutDistribution: new Map()
    };

    console.log('开始遍历所有有效组合...');
    
    // 估算总组合数
    const estimatedTotal = this.estimateTotalCombinations();
    statistics.totalCombinations = estimatedTotal;
    console.log(`估算总组合数: ${estimatedTotal.toLocaleString()}`);

    let processedCount = 0;
    let foundCount = 0;

    // 递归遍历所有连接组序列（支持0连接组）
    const traverse = (
      currentSequence: ConnectionGroupInterface[],
      level: number
    ): void => {
      // 如果已找到足够的结果，停止遍历
      if (foundCount >= maxResults) {
        return;
      }

      // 支持1-4个连接组的序列，后面可以用0连接组填充
      if (level >= 1 && level <= 4) {
        // 尝试用0连接组填充到4个位置
        const paddedSequence = [...currentSequence];
        while (paddedSequence.length < 4) {
          paddedSequence.push(this.zeroGroup);
        }

        // 处理这个序列
        processedCount++;
        statistics.processedCombinations = processedCount;

        // 转换为36位编码
        const encoding = this.sequenceToFullEncoding(paddedSequence);
        
        // 执行连线检测
        const consecutiveAnalysis = ConsecutiveDetector.detectConsecutiveFromRelationEncoding(
          encoding,
          paylines,
          symbols
        );

        const totalPayout = consecutiveAnalysis.totalPayout;

        // 检查是否满足条件
        let isValid = true;
        
        // 检查倍率范围
        if (totalPayout < minPayout || totalPayout > maxPayout) {
          isValid = false;
        }

        // 检查目标倍率
        if (targetPayout !== undefined) {
          if (Math.abs(totalPayout - targetPayout) > payoutTolerance) {
            isValid = false;
          }
        }

        // 检查最小连续长度
        if (consecutiveAnalysis.maxConsecutive < requireMinConsecutive) {
          isValid = false;
        }

        if (isValid) {
          // 找到匹配的连线ID
          const matchingPaylines = Array.from(consecutiveAnalysis.paylineResults.keys());

          results.push({
            sequence: paddedSequence,
            encoding,
            consecutiveAnalysis,
            totalPayout,
            matchingPaylines
          });

          foundCount++;
          statistics.validResults = foundCount;

          // 更新统计信息
          statistics.minPayout = Math.min(statistics.minPayout, totalPayout);
          statistics.maxPayout = Math.max(statistics.maxPayout, totalPayout);

          // 更新倍率分布
          const payoutBucket = Math.floor(totalPayout / 10) * 10;
          const currentCount = statistics.payoutDistribution.get(payoutBucket) || 0;
          statistics.payoutDistribution.set(payoutBucket, currentCount + 1);
        }

        // 进度回调
        if (onProgress && processedCount % 10000 === 0) {
          onProgress(processedCount, estimatedTotal, foundCount);
        }
      }

      // 如果还没到最大长度，继续添加连接组
      if (level < 4) {
        // 选择下一个连接组
        const candidateGroups = level === 0 ?
          this.validGroups : // 第一个位置只能选择有效连接组
          this.getEnhancedCompatibleGroups(currentSequence[level - 1]); // 后续位置使用增强兼容性

        for (const group of candidateGroups) {
          if (foundCount >= maxResults) {
            break;
          }

          currentSequence.push(group);
          traverse(currentSequence, level + 1);
          currentSequence.pop();
        }
      }
    };

    // 开始遍历
    traverse([], 0);

    const endTime = performance.now();
    statistics.timeSpent = endTime - startTime;

    // 计算平均倍率
    if (results.length > 0) {
      const totalPayout = results.reduce((sum, r) => sum + r.totalPayout, 0);
      statistics.averagePayout = totalPayout / results.length;
    }

    console.log(`遍历完成! 处理了 ${processedCount.toLocaleString()} 个组合，找到 ${foundCount} 个有效结果`);
    console.log(`耗时: ${(statistics.timeSpent / 1000).toFixed(2)}秒`);

    return { results, statistics };
  }

  /**
   * 快速搜索特定倍率范围的组合
   */
  public async searchByPayoutRange(
    paylines: Payline[],
    symbols: Symbol[],
    minPayout: number,
    maxPayout: number,
    maxResults: number = 1000
  ): Promise<TraversalResult[]> {
    const { results } = await this.traverseAllCombinations(paylines, symbols, {
      minPayout,
      maxPayout,
      maxResults,
      onProgress: (current, total, found) => {
        if (current % 50000 === 0) {
          console.log(`搜索进度: ${(current / total * 100).toFixed(1)}%, 已找到: ${found}`);
        }
      }
    });

    return results;
  }

  /**
   * 搜索目标倍率的组合
   */
  public async searchByTargetPayout(
    paylines: Payline[],
    symbols: Symbol[],
    targetPayout: number,
    tolerance: number = 5,
    maxResults: number = 100
  ): Promise<TraversalResult[]> {
    const { results } = await this.traverseAllCombinations(paylines, symbols, {
      targetPayout,
      payoutTolerance: tolerance,
      maxResults,
      onProgress: (current, total, found) => {
        if (current % 25000 === 0) {
          console.log(`目标搜索进度: ${(current / total * 100).toFixed(1)}%, 已找到: ${found}`);
        }
      }
    });

    return results;
  }

  /**
   * 获取兼容的下一个连接组
   */
  private getCompatibleNextGroups(currentGroup: ConnectionGroupInterface): ConnectionGroupInterface[] {
    return this.generator.getCompatibleNextGroups(currentGroup);
  }

  /**
   * 序列转换为36位完整编码
   */
  private sequenceToFullEncoding(sequence: ConnectionGroupInterface[]): boolean[] {
    return this.generator.sequenceToFullEncoding(sequence);
  }

  /**
   * 估算总组合数（支持0连接组的新算法）
   */
  private estimateTotalCombinations(): number {
    // 新的估算方法：考虑1-4个有效连接组的所有可能组合
    let totalCombinations = 0;
    
    // 1个有效连接组 + 3个0连接组
    totalCombinations += this.validGroups.length;
    
    // 2个有效连接组 + 2个0连接组
    for (const firstGroup of this.validGroups) {
      const compatibleSecond = this.getCompatibleNextGroups(firstGroup);
      totalCombinations += compatibleSecond.length;
    }
    
    // 3个有效连接组 + 1个0连接组
    for (const firstGroup of this.validGroups) {
      const compatibleSecond = this.getCompatibleNextGroups(firstGroup);
      for (const secondGroup of compatibleSecond) {
        const compatibleThird = this.getCompatibleNextGroups(secondGroup);
        totalCombinations += compatibleThird.length;
      }
    }
    
    // 4个有效连接组
    for (const firstGroup of this.validGroups) {
      const compatibleSecond = this.getCompatibleNextGroups(firstGroup);
      for (const secondGroup of compatibleSecond) {
        const compatibleThird = this.getCompatibleNextGroups(secondGroup);
        for (const thirdGroup of compatibleThird) {
          const compatibleFourth = this.getCompatibleNextGroups(thirdGroup);
          totalCombinations += compatibleFourth.length;
        }
      }
    }
    
    console.log(`估算组合数详情:`);
    console.log(`- 1个有效组: ${this.validGroups.length}`);
    console.log(`- 总估算: ${totalCombinations.toLocaleString()}`);
    
    return totalCombinations;
  }

  /**
   * 检查0连接组的兼容性（0连接组与任何组都兼容）
   */
  private isZeroGroupCompatible(prevGroup: ConnectionGroupInterface): boolean {
    // 0连接组可以接在任何有效连接组后面
    return prevGroup.id !== 0; // 只要前一个不是0连接组即可
  }

  /**
   * 获取增强的兼容连接组（包括0连接组处理）
   */
  private getEnhancedCompatibleGroups(currentGroup: ConnectionGroupInterface): ConnectionGroupInterface[] {
    if (currentGroup.id === 0) {
      // 0连接组后面只能接0连接组
      return [this.zeroGroup];
    } else {
      // 有效连接组后面可以接兼容的有效连接组或0连接组
      const compatibleValid = this.getCompatibleNextGroups(currentGroup);
      return [...compatibleValid, this.zeroGroup];
    }
  }

  /**
   * 分析遍历结果的统计信息
   */
  public analyzeResults(results: TraversalResult[]): {
    payoutDistribution: { range: string; count: number; percentage: number }[];
    consecutiveLengthDistribution: { length: number; count: number; percentage: number }[];
    topPayouts: TraversalResult[];
    paylineUsageStats: { paylineId: number; usageCount: number; percentage: number }[];
  } {
    if (results.length === 0) {
      return {
        payoutDistribution: [],
        consecutiveLengthDistribution: [],
        topPayouts: [],
        paylineUsageStats: []
      };
    }

    // 倍率分布分析
    const payoutBuckets = new Map<string, number>();
    for (const result of results) {
      const bucket = Math.floor(result.totalPayout / 10) * 10;
      const range = `${bucket}-${bucket + 9}`;
      payoutBuckets.set(range, (payoutBuckets.get(range) || 0) + 1);
    }

    const payoutDistribution = Array.from(payoutBuckets.entries())
      .map(([range, count]) => ({
        range,
        count,
        percentage: (count / results.length) * 100
      }))
      .sort((a, b) => parseInt(a.range) - parseInt(b.range));

    // 连续长度分布分析
    const consecutiveLengthCounts = new Map<number, number>();
    for (const result of results) {
      const length = result.consecutiveAnalysis.maxConsecutive;
      consecutiveLengthCounts.set(length, (consecutiveLengthCounts.get(length) || 0) + 1);
    }

    const consecutiveLengthDistribution = Array.from(consecutiveLengthCounts.entries())
      .map(([length, count]) => ({
        length,
        count,
        percentage: (count / results.length) * 100
      }))
      .sort((a, b) => b.length - a.length);

    // 最高倍率结果
    const topPayouts = [...results]
      .sort((a, b) => b.totalPayout - a.totalPayout)
      .slice(0, 10);

    // 连线使用统计
    const paylineUsage = new Map<number, number>();
    for (const result of results) {
      for (const paylineId of result.matchingPaylines) {
        paylineUsage.set(paylineId, (paylineUsage.get(paylineId) || 0) + 1);
      }
    }

    const paylineUsageStats = Array.from(paylineUsage.entries())
      .map(([paylineId, usageCount]) => ({
        paylineId,
        usageCount,
        percentage: (usageCount / results.length) * 100
      }))
      .sort((a, b) => b.usageCount - a.usageCount);

    return {
      payoutDistribution,
      consecutiveLengthDistribution,
      topPayouts,
      paylineUsageStats
    };
  }

  /**
   * 仅计算不同编码结果的数量（用于测试）
   */
  public async countUniqueEncodings(
    onProgress?: (current: number, total: number) => void
  ): Promise<{
    totalSequences: number;
    uniqueEncodings: number;
    timeSpent: number;
  }> {
    const startTime = performance.now();
    const uniqueEncodings = new Set<string>();
    let processedCount = 0;
    
    console.log('开始计算不同编码结果的数量...');
    
    // 估算总组合数
    const estimatedTotal = this.estimateTotalCombinations();
    console.log(`估算总组合数: ${estimatedTotal.toLocaleString()}`);

    // 递归遍历所有连接组序列
    const traverse = (
      currentSequence: ConnectionGroupInterface[],
      level: number
    ): void => {
      // 支持1-4个连接组的序列，后面可以用0连接组填充
      if (level >= 1 && level <= 4) {
        // 用0连接组填充到4个位置
        const paddedSequence = [...currentSequence];
        while (paddedSequence.length < 4) {
          paddedSequence.push(this.zeroGroup);
        }

        // 转换为36位编码并记录
        const encoding = this.sequenceToFullEncoding(paddedSequence);
        const encodingString = encoding.map(b => b ? '1' : '0').join('');
        uniqueEncodings.add(encodingString);
        
        processedCount++;

        // 进度回调
        if (onProgress && processedCount % 10000 === 0) {
          onProgress(processedCount, estimatedTotal);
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

    const endTime = performance.now();
    const timeSpent = endTime - startTime;

    const result = {
      totalSequences: processedCount,
      uniqueEncodings: uniqueEncodings.size,
      timeSpent
    };

    console.log(`计算完成!`);
    console.log(`总序列数: ${result.totalSequences.toLocaleString()}`);
    console.log(`不同编码数: ${result.uniqueEncodings.toLocaleString()}`);
    console.log(`耗时: ${(timeSpent / 1000).toFixed(2)}秒`);

    return result;
  }

  /**
   * 导出遍历结果为JSON
   */
  public exportResults(results: TraversalResult[], filename: string = 'traversal-results.json'): void {
    const exportData = {
      timestamp: new Date().toISOString(),
      totalResults: results.length,
      results: results.map(result => ({
        sequence: result.sequence.map(g => g.id),
        encoding: result.encoding,
        totalPayout: result.totalPayout,
        maxConsecutive: result.consecutiveAnalysis.maxConsecutive,
        matchingPaylines: result.matchingPaylines,
        matches: result.consecutiveAnalysis.matches.map(m => ({
          paylineId: m.paylineId,
          symbolId: m.symbolId,
          length: m.length,
          payout: m.payout
        }))
      }))
    };

    // 在浏览器环境中，可以触发下载
    if (typeof window !== 'undefined') {
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
        type: 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      // Node.js环境
      console.log('导出数据:', JSON.stringify(exportData, null, 2));
    }
  }
}