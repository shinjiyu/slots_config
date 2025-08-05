import { RelationEncodingGenerator, ConnectionGroupInterface, EqualityPattern } from './RelationEncoding';
import { DEFAULT_PAYLINES, DEFAULT_SYMBOLS } from '../config/default';
import { Payline, Position } from '../types';

/**
 * payline模式接口
 */
interface PaylinePattern {
  lineId: number;
  twoConnectPattern: bigint;
  threeConnectPattern: bigint;
  fourConnectPattern: bigint;
  fiveConnectPattern: bigint;
}

/**
 * 关系编码测试器
 */
export class RelationEncodingTester {
  private generator: RelationEncodingGenerator;
  private paylinePatterns: PaylinePattern[] = [];

  constructor() {
    this.generator = new RelationEncodingGenerator();
    this.computePaylinePatterns();
  }

  /**
   * 预计算payline模式的位掩码
   */
  private computePaylinePatterns(): void {
    for (const line of DEFAULT_PAYLINES) {
      const patterns = this.computeLinePatterns(line);
      this.paylinePatterns.push(patterns);
    }
    
    console.log(`预计算了 ${this.paylinePatterns.length} 条payline的位模式`);
  }

  /**
   * 计算单条payline的位模式
   */
  private computeLinePatterns(line: Payline): PaylinePattern {
    const positions = line.positions;
    
    // 2连模式：位置0和位置1相同
    const twoPattern = this.getConnectionBit(positions[0], positions[1]);
    
    // 3连模式：2连 + 位置1-2相同
    const threePattern = twoPattern | this.getConnectionBit(positions[1], positions[2]);
    
    // 4连模式：3连 + 位置2-3相同
    const fourPattern = threePattern | this.getConnectionBit(positions[2], positions[3]);
    
    // 5连模式：4连 + 位置3-4相同
    const fivePattern = fourPattern | this.getConnectionBit(positions[3], positions[4]);

    return {
      lineId: line.id,
      twoConnectPattern: twoPattern,
      threeConnectPattern: threePattern,
      fourConnectPattern: fourPattern,
      fiveConnectPattern: fivePattern
    };
  }

  /**
   * 获取两个位置间连接对应的位编号
   */
  private getConnectionBit(pos1: Position, pos2: Position): bigint {
    if (Math.abs(pos1.col - pos2.col) !== 1) {
      throw new Error('只能计算相邻列之间的连接');
    }

    const fromCol = Math.min(pos1.col, pos2.col);
    const fromRow = pos1.col < pos2.col ? pos1.row : pos2.row;
    const toRow = pos1.col < pos2.col ? pos2.row : pos1.row;

    // 连接位编号 = 列组编号*9 + 行组编号
    const bitIndex = fromCol * 9 + fromRow * 3 + toRow;

    return 1n << BigInt(bitIndex);
  }

  /**
   * 从36位编码计算payline倍率
   */
  private calculateTotalPayout(encoding: boolean[]): number {
    let totalPayout = 0;
    const encodingBigInt = this.boolArrayToBigInt(encoding);

    for (const pattern of this.paylinePatterns) {
      // 从5连开始向下检查
      if ((encodingBigInt & pattern.fiveConnectPattern) === pattern.fiveConnectPattern) {
        totalPayout += DEFAULT_SYMBOLS[0].payouts.five; // 5连倍率
      } else if ((encodingBigInt & pattern.fourConnectPattern) === pattern.fourConnectPattern) {
        totalPayout += DEFAULT_SYMBOLS[0].payouts.four; // 4连倍率
      } else if ((encodingBigInt & pattern.threeConnectPattern) === pattern.threeConnectPattern) {
        totalPayout += DEFAULT_SYMBOLS[0].payouts.three; // 3连倍率
      } else if ((encodingBigInt & pattern.twoConnectPattern) === pattern.twoConnectPattern) {
        totalPayout += DEFAULT_SYMBOLS[0].payouts.two; // 2连倍率
      }
    }

    return totalPayout;
  }

  /**
   * 工具方法：boolean数组转BigInt
   */
  private boolArrayToBigInt(arr: boolean[]): bigint {
    let result = 0n;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i]) {
        result |= 1n << BigInt(i);
      }
    }
    return result;
  }

  /**
   * 测试生成有效序列并计算倍率分布
   */
  public testSequenceGeneration(maxSequences: number = 1000): void {
    console.log('\n=== 测试序列生成 ===');
    
    const sequences = this.generator.generateAllValidSequences();
    const testSequences = sequences.slice(0, maxSequences);
    
    const payoutDistribution: { [key: number]: number } = {};
    let minPayout = Infinity;
    let maxPayout = 0;
    let totalPayout = 0;

    console.log(`测试前 ${testSequences.length} 个序列的倍率分布...`);

    for (const sequence of testSequences) {
      const fullEncoding = this.generator.sequenceToFullEncoding(sequence);
      const payout = this.calculateTotalPayout(fullEncoding);
      
      payoutDistribution[payout] = (payoutDistribution[payout] || 0) + 1;
      minPayout = Math.min(minPayout, payout);
      maxPayout = Math.max(maxPayout, payout);
      totalPayout += payout;
    }

    const avgPayout = totalPayout / testSequences.length;

    console.log(`\n倍率统计:`);
    console.log(`  最小倍率: ${minPayout}`);
    console.log(`  最大倍率: ${maxPayout}`);
    console.log(`  平均倍率: ${avgPayout.toFixed(2)}`);

    console.log(`\n倍率分布 (前20个):`);
    const sortedPayouts = Object.entries(payoutDistribution)
      .map(([payout, count]) => ({ payout: parseInt(payout), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    for (const { payout, count } of sortedPayouts) {
      const percentage = (count / testSequences.length * 100).toFixed(1);
      console.log(`  倍率 ${payout}: ${count} 次 (${percentage}%)`);
    }
  }

  /**
   * 查找特定倍率的序列
   */
  public findSequencesForPayout(targetPayout: number, tolerance: number = 1): ConnectionGroupInterface[][] {
    console.log(`\n查找倍率为 ${targetPayout}±${tolerance} 的序列...`);
    
    const allSequences = this.generator.generateAllValidSequences();
    const matchingSequences: ConnectionGroupInterface[][] = [];

    for (const sequence of allSequences) {
      const fullEncoding = this.generator.sequenceToFullEncoding(sequence);
      const actualPayout = this.calculateTotalPayout(fullEncoding);

      if (Math.abs(actualPayout - targetPayout) <= tolerance) {
        matchingSequences.push(sequence);
      }
    }

    console.log(`找到 ${matchingSequences.length} 个匹配序列`);
    return matchingSequences;
  }

  /**
   * 保存预计算数据到文件
   */
  public savePrecomputedData(): void {
    const data = this.generator.exportPrecomputedData();
    
    // 保存为JSON格式（实际项目中可以保存到文件）
    const jsonData = {
      ...data,
      paylinePatterns: this.paylinePatterns.map(p => ({
        lineId: p.lineId,
        twoConnectPattern: p.twoConnectPattern.toString(),
        threeConnectPattern: p.threeConnectPattern.toString(),
        fourConnectPattern: p.fourConnectPattern.toString(),
        fiveConnectPattern: p.fiveConnectPattern.toString()
      })),
      timestamp: new Date().toISOString()
    };

    console.log('\n=== 预计算数据导出 ===');
    console.log('数据已准备好导出，包含:');
    console.log(`- ${data.validGroups.length} 个有效连接组`);
    console.log(`- 8×8 兼容性表`);
    console.log(`- ${this.paylinePatterns.length} 个payline位模式`);
    console.log('- 统计信息');

    // 在实际应用中，这里可以写入文件
    // fs.writeFileSync('precomputed-data.json', JSON.stringify(jsonData, null, 2));
    
    return jsonData;
  }

  /**
   * 运行完整测试
   */
  public runFullTest(): void {
    console.log('开始关系编码完整测试...\n');

    // 测试序列生成和倍率分布
    this.testSequenceGeneration(5000);

    // 测试特定倍率查找
    const testPayouts = [40, 80, 120, 160];
    for (const payout of testPayouts) {
      const matches = this.findSequencesForPayout(payout, 5);
      if (matches.length > 0) {
        console.log(`倍率 ${payout} 的第一个序列示例:`);
        const fullEncoding = this.generator.sequenceToFullEncoding(matches[0]);
        const actualPayout = this.calculateTotalPayout(fullEncoding);
        console.log(`  实际倍率: ${actualPayout}`);
        console.log(`  序列组成: [${matches[0].map(g => `${g.entryCode}-${g.exitCode}(${g.entryPattern}-${g.exitPattern})`).join(', ')}]`);
      }
    }

    // 导出数据
    this.savePrecomputedData();

    console.log('\n测试完成!');
  }
}