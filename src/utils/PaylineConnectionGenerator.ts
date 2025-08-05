import { DEFAULT_PAYLINES } from '../config/default';
import { Payline, Position } from '../types';

/**
 * 连线连接组描述
 */
export interface PaylineConnectionGroup {
  lineId: number;
  lineName: string;
  positions: Position[];
  
  // 相邻列连接组 (4个组: L1, L2, L3, L4)
  connectionGroups: {
    groupIndex: number;          // 0=L1, 1=L2, 2=L3, 3=L4
    fromCol: number;            // 起始列
    toCol: number;              // 目标列
    encoding: boolean[9];       // 9位连接编码
    entryCode: number;          // 入口状态 (0-7)
    exitCode: number;           // 出口状态 (0-7)
    entryPattern: number;       // 入口相等模式 (0-4)
    exitPattern: number;        // 出口相等模式 (0-4)
  }[];
  
  // 连线的总体统计
  totalConnections: number;
  isValid: boolean;             // 是否所有连接组都有效
  compatibilityChain: boolean; // 连接组间是否兼容
}

/**
 * 40条连线的连接组生成器
 */
export class PaylineConnectionGenerator {
  private validConnectionGroups: Map<string, any> = new Map();
  
  constructor(validGroups: any[]) {
    // 从预计算数据中建立索引
    for (const group of validGroups) {
      const key = `${group.entryCode}-${group.exitCode}-${group.entryPattern}-${group.exitPattern}`;
      if (!this.validConnectionGroups.has(key)) {
        this.validConnectionGroups.set(key, []);
      }
      this.validConnectionGroups.get(key)!.push(group);
    }
  }

  /**
   * 为所有40条连线生成连接组描述
   */
  public generateAllPaylineConnections(): PaylineConnectionGroup[] {
    const results: PaylineConnectionGroup[] = [];
    
    console.log('开始生成40条连线的连接组描述...');
    
    for (const payline of DEFAULT_PAYLINES) {
      const connectionGroup = this.generatePaylineConnections(payline);
      results.push(connectionGroup);
      
      if (connectionGroup.isValid) {
        console.log(`✅ 连线 ${payline.id}: 有效 (${connectionGroup.totalConnections}个连接)`);
      } else {
        console.log(`❌ 连线 ${payline.id}: 无效 - ${this.getInvalidReason(connectionGroup)}`);
      }
    }
    
    const validCount = results.filter(r => r.isValid).length;
    console.log(`\n生成完成: ${validCount}/${results.length} 条连线有效`);
    
    return results;
  }

  /**
   * 为单条连线生成连接组描述
   */
  private generatePaylineConnections(payline: Payline): PaylineConnectionGroup {
    const connectionGroups = [];
    let totalConnections = 0;
    let isValid = true;
    let compatibilityChain = true;

    // 生成4个相邻列连接组 (L1, L2, L3, L4)
    for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
      const fromCol = groupIndex;
      const toCol = groupIndex + 1;
      
      // 获取这条连线在这两列的位置
      const fromPos = payline.positions[fromCol];
      const toPos = payline.positions[toCol];
      
      // 生成9位连接编码
      const encoding = this.generateConnectionEncoding(fromPos, toPos);
      
      // 计算接口状态
      const { entryCode, exitCode, entryPattern, exitPattern } = 
        this.calculateInterfaceStates(encoding, fromPos, toPos);
      
      // 检查这个连接组是否在有效列表中
      // 注意：预计算数据可能没有pattern字段，所以我们要灵活匹配
      const found = Array.from(this.validConnectionGroups.values()).flat().find((group: any) => 
        group.entryCode === entryCode && 
        group.exitCode === exitCode &&
        (group.entryPattern === undefined || group.entryPattern === entryPattern) &&
        (group.exitPattern === undefined || group.exitPattern === exitPattern)
      );
      const isGroupValid = !!found;
      
      if (!isGroupValid) {
        isValid = false;
      }
      
      connectionGroups.push({
        groupIndex,
        fromCol,
        toCol,
        encoding,
        entryCode,
        exitCode,
        entryPattern,
        exitPattern
      });
      
      totalConnections++;
    }

    // 检查连接组间的兼容性
    compatibilityChain = this.checkCompatibilityChain(connectionGroups);
    if (!compatibilityChain) {
      isValid = false;
    }

    return {
      lineId: payline.id,
      lineName: `Line ${payline.id}`,
      positions: payline.positions,
      connectionGroups,
      totalConnections,
      isValid,
      compatibilityChain
    };
  }

  /**
   * 生成两个位置间的9位连接编码
   */
  private generateConnectionEncoding(fromPos: Position, toPos: Position): boolean[9] {
    const encoding = new Array(9).fill(false);
    
    // 对于单条连线，只有一个连接：fromPos.row -> toPos.row
    const bitIndex = fromPos.row * 3 + toPos.row;
    encoding[bitIndex] = true;
    
    return encoding;
  }

  /**
   * 计算接口状态和相等模式
   */
  private calculateInterfaceStates(
    encoding: boolean[9], 
    fromPos: Position, 
    toPos: Position
  ): {
    entryCode: number;
    exitCode: number;
    entryPattern: number;
    exitPattern: number;
  } {
    // 计算入口和出口状态
    const entryBits = [false, false, false];
    const exitBits = [false, false, false];
    
    // 修复：正确的接口状态含义
    // 入口状态：该连接组在"入口列"(fromPos.col)的活跃行
    // 出口状态：该连接组在"出口列"(toPos.col)的活跃行
    entryBits[fromPos.row] = true;   // 入口列的活跃行
    exitBits[toPos.row] = true;      // 出口列的活跃行
    
    const entryCode = this.bitsToNumber(entryBits);
    const exitCode = this.bitsToNumber(exitBits);
    
    // 对于单连线，相等模式都是"全不同"(0)，因为只有一个活跃位置
    const entryPattern = 0; // ALL_DIFFERENT
    const exitPattern = 0;  // ALL_DIFFERENT
    
    return { entryCode, exitCode, entryPattern, exitPattern };
  }

  /**
   * 检查连接组间的兼容性链
   */
  private checkCompatibilityChain(connectionGroups: any[]): boolean {
    for (let i = 0; i < connectionGroups.length - 1; i++) {
      const current = connectionGroups[i];
      const next = connectionGroups[i + 1];
      
      // 检查交集兼容性: currentExit & nextEntry !== 0
      const hasIntersection = (current.exitCode & next.entryCode) !== 0;
      
      // 检查模式兼容性: exitPattern === entryPattern
      const patternMatch = current.exitPattern === next.entryPattern;
      
      if (!hasIntersection || !patternMatch) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * 工具方法：位数组转数字
   */
  private bitsToNumber(bits: boolean[]): number {
    let num = 0;
    for (let i = 0; i < bits.length; i++) {
      if (bits[i]) {
        num |= (1 << i);
      }
    }
    return num;
  }

  /**
   * 获取无效原因
   */
  private getInvalidReason(connectionGroup: PaylineConnectionGroup): string {
    if (!connectionGroup.compatibilityChain) {
      return '连接组间不兼容';
    }
    
    const invalidGroups = connectionGroup.connectionGroups.filter(group => {
      const groupKey = `${group.entryCode}-${group.exitCode}-${group.entryPattern}-${group.exitPattern}`;
      return !this.validConnectionGroups.has(groupKey);
    });
    
    if (invalidGroups.length > 0) {
      return `连接组 L${invalidGroups[0].groupIndex + 1} 无效`;
    }
    
    return '未知原因';
  }

  /**
   * 导出连线连接组数据
   */
  public exportPaylineConnections(): any {
    const paylineConnections = this.generateAllPaylineConnections();
    
    // 统计信息
    const validLines = paylineConnections.filter(p => p.isValid);
    const invalidLines = paylineConnections.filter(p => !p.isValid);
    
    const statistics = {
      totalLines: paylineConnections.length,
      validLines: validLines.length,
      invalidLines: invalidLines.length,
      validRatio: validLines.length / paylineConnections.length,
      
      // 按无效原因分类
      invalidReasons: this.categorizeInvalidReasons(invalidLines),
      
      // 连接组分布
      connectionGroupDistribution: this.analyzeConnectionGroupDistribution(validLines)
    };
    
    console.log('\n=== 连线连接组统计 ===');
    console.log(`总连线数: ${statistics.totalLines}`);
    console.log(`有效连线: ${statistics.validLines} (${(statistics.validRatio * 100).toFixed(1)}%)`);
    console.log(`无效连线: ${statistics.invalidLines} (${((1 - statistics.validRatio) * 100).toFixed(1)}%)`);
    
    if (statistics.invalidLines > 0) {
      console.log('\n无效原因分布:');
      for (const [reason, count] of Object.entries(statistics.invalidReasons)) {
        console.log(`  ${reason}: ${count} 条`);
      }
    }
    
    return {
      paylineConnections,
      statistics,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * 分析无效原因分布
   */
  private categorizeInvalidReasons(invalidLines: PaylineConnectionGroup[]): { [key: string]: number } {
    const reasons: { [key: string]: number } = {};
    
    for (const line of invalidLines) {
      const reason = this.getInvalidReason(line);
      reasons[reason] = (reasons[reason] || 0) + 1;
    }
    
    return reasons;
  }

  /**
   * 分析连接组分布
   */
  private analyzeConnectionGroupDistribution(validLines: PaylineConnectionGroup[]): any {
    const entryCodeDist: { [key: number]: number } = {};
    const exitCodeDist: { [key: number]: number } = {};
    
    for (const line of validLines) {
      for (const group of line.connectionGroups) {
        entryCodeDist[group.entryCode] = (entryCodeDist[group.entryCode] || 0) + 1;
        exitCodeDist[group.exitCode] = (exitCodeDist[group.exitCode] || 0) + 1;
      }
    }
    
    return {
      entryCodeDistribution: entryCodeDist,
      exitCodeDistribution: exitCodeDist
    };
  }
}