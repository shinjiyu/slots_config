import { LineStructureAnalyzer, InitialConstraints } from './LineStructureAnalyzer';
import { DEFAULT_PAYLINES, DEFAULT_SYMBOLS } from '../config/default';

export interface GenerationResult {
  pattern: number[][];
  payout: number;
  winningLines: {
    lineId: number;
    length: number;
    payout: number;
  }[];
}

export interface GenerationStats {
  totalGenerated: number;
  totalValid: number;
  averagePayout: number;
  minPayout: number;
  maxPayout: number;
  timeSpent: number;
}

export class PatternGenerator {
  private analyzer: LineStructureAnalyzer;
  private currentConstraints: InitialConstraints | null = null;

  constructor() {
    const symbolPayouts = Object.fromEntries(
      DEFAULT_SYMBOLS.map(s => [
        s.id,
        { two: s.payouts.two, three: s.payouts.three, four: s.payouts.four, five: s.payouts.five }
      ])
    );
    this.analyzer = new LineStructureAnalyzer(DEFAULT_PAYLINES, symbolPayouts);
  }

  public async generatePatterns(): Promise<{
    results: GenerationResult[];
    stats: GenerationStats;
    constraints: InitialConstraints | null;
  }> {
    console.log('开始生成图案...');

    // 1. 首先生成初始约束
    const targetPayout = 40; // 这里应该从配置获取
    const constraintResult = this.analyzer.generateInitialConstraints(targetPayout);
    
    if (!constraintResult.success) {
      console.log('生成约束失败');
      throw new Error('无法生成满足要求的约束系统');
    }

    this.currentConstraints = constraintResult.constraints!;
    console.log('生成约束成功:', this.currentConstraints);

    // TODO: 2. 使用波函数塌缩填充剩余位置
    // 临时返回一个示例结果
    return {
      results: [{
        pattern: Array(3).fill(0).map(() => Array(5).fill(0)),
        payout: this.currentConstraints.totalPayout,
        winningLines: []
      }],
      stats: {
        totalGenerated: 1,
        totalValid: 1,
        averagePayout: this.currentConstraints.totalPayout,
        minPayout: this.currentConstraints.totalPayout,
        maxPayout: this.currentConstraints.totalPayout,
        timeSpent: 0
      },
      constraints: this.currentConstraints
    };
  }

  public getCurrentConstraints(): InitialConstraints | null {
    return this.currentConstraints;
  }
}