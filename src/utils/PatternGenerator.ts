import { GenerationConfig, GenerationResult, GenerationStats, Position, Payline } from '../types';

export class PatternGenerator {
  private config: GenerationConfig;
  private startTime: number = 0;

  constructor(config: GenerationConfig) {
    this.config = config;
  }

  // 测试用的简单版本，只生成一个目标赔率的组合
  public async generatePatterns(): Promise<{
    results: GenerationResult[];
    stats: GenerationStats;
  }> {
    console.log('开始生成模式集合');
    this.startTime = Date.now();
    const results: GenerationResult[] = [];
    let attempts = 0;

    while (results.length < this.config.combinationsCount && attempts < this.config.maxAttempts) {
      attempts++;
      console.log(`尝试 ${attempts}/${this.config.maxAttempts}, 已成功: ${results.length}/${this.config.combinationsCount}`);

      // 1. 选择一个目标赔率的组合方案
      const targetPlan = this.selectPayoutPlan();
      console.log('选择的赔率方案:', targetPlan);
      
      if (!targetPlan) {
        console.log('无法找到合适的赔率方案');
        continue;
      }

      // 2. 尝试生成一个符合方案的图案
      const result = await this.generateOnePattern(targetPlan);
      if (result) {
        console.log('生成成功:', result);
        results.push(result);
      }
    }

    const stats = {
      totalAttempts: attempts,
      successfulPatterns: results.length,
      averagePayout: results.reduce((sum, r) => sum + r.payout, 0) / (results.length || 1),
      timeElapsed: Date.now() - this.startTime
    };

    return { results, stats };
  }

  private selectPayoutPlan(): PayoutPlan | null {
    // 简单起见，先实现一个基本方案：
    // 尝试用一个5连和一个3连组成目标赔率
    const targetPayout = this.config.targetPayout;
    const errorMargin = this.config.errorMargin / 100;
    
    for (const symbol1 of this.config.symbols) {
      for (const symbol2 of this.config.symbols) {
        const payout = symbol1.payouts.five + symbol2.payouts.three;
        if (Math.abs(payout - targetPayout) / targetPayout <= errorMargin) {
          return {
            combinations: [
              { symbolId: symbol1.id, count: 5, payout: symbol1.payouts.five },
              { symbolId: symbol2.id, count: 3, payout: symbol2.payouts.three }
            ],
            totalPayout: payout
          };
        }
      }
    }
    return null;
  }

  private async generateOnePattern(plan: PayoutPlan): Promise<GenerationResult | null> {
    // 创建空网格
    const grid: string[][] = Array(3).fill(0).map(() => Array(5).fill(''));
    
    // 记录已使用的连线和位置
    const usedPaylines = new Set<number>();
    const usedPositions = new Set<string>();

    // 为每个计划的组合找到合适的连线
    for (const combination of plan.combinations) {
      const success = this.placeWinningCombination(
        grid,
        combination,
        usedPaylines,
        usedPositions
      );
      
      if (!success) {
        console.log('无法放置组合:', combination);
        return null;
      }
    }

    // 填充剩余位置
    if (!await this.fillRemainingPositions(grid, usedPaylines)) {
      console.log('无法填充剩余位置');
      return null;
    }

    // 验证最终结果
    const { payout, winningLines } = this.calculatePayout(grid);
    console.log('最终赔率:', payout, '目标赔率:', this.config.targetPayout);

    const minPayout = this.config.targetPayout * (1 - this.config.errorMargin / 100);
    const maxPayout = this.config.targetPayout * (1 + this.config.errorMargin / 100);

    if (payout >= minPayout && payout <= maxPayout) {
      return { grid, payout, winningLines };
    }

    return null;
  }

  private placeWinningCombination(
    grid: string[][],
    combination: { symbolId: string; count: number; payout: number },
    usedPaylines: Set<number>,
    usedPositions: Set<string>
  ): boolean {
    // 找到一条合适的连线
    for (const payline of this.config.paylines) {
      if (usedPaylines.has(payline.id)) continue;

      // 检查连线是否与已使用的位置冲突
      const conflict = payline.positions.some(pos => 
        usedPositions.has(`${pos.row},${pos.col}`)
      );
      
      if (conflict) continue;

      // 使用这条连线
      for (let i = 0; i < combination.count; i++) {
        const pos = payline.positions[i];
        grid[pos.row][pos.col] = combination.symbolId;
        usedPositions.add(`${pos.row},${pos.col}`);
      }
      
      usedPaylines.add(payline.id);
      return true;
    }

    return false;
  }

  private async fillRemainingPositions(
    grid: string[][],
    usedPaylines: Set<number>
  ): Promise<boolean> {
    // 获取所有空位置
    const emptyPositions: Position[] = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        if (!grid[row][col]) {
          emptyPositions.push({ row, col });
        }
      }
    }

    // 随机填充，但要确保不会形成新的得分线
    for (const pos of emptyPositions) {
      const safeSymbols = this.getSafeSymbols(grid, pos, usedPaylines);
      if (safeSymbols.length === 0) return false;

      // 随机选择一个安全的符号
      const symbolId = safeSymbols[Math.floor(Math.random() * safeSymbols.length)];
      grid[pos.row][pos.col] = symbolId;
    }

    return true;
  }

  private getSafeSymbols(
    grid: string[][],
    pos: Position,
    usedPaylines: Set<number>
  ): string[] {
    return this.config.symbols
      .map(s => s.id)
      .filter(symbolId => !this.wouldCreateNewWinningLine(grid, pos, symbolId, usedPaylines));
  }

  private wouldCreateNewWinningLine(
    grid: string[][],
    pos: Position,
    symbolId: string,
    usedPaylines: Set<number>
  ): boolean {
    // 创建临时网格
    const tempGrid = grid.map(row => [...row]);
    tempGrid[pos.row][pos.col] = symbolId;

    // 检查所有未使用的连线
    for (const payline of this.config.paylines) {
      if (usedPaylines.has(payline.id)) continue;

      // 获取这条线上的符号
      const symbols = payline.positions.map(p => tempGrid[p.row][p.col]);
      
      // 如果有空位，跳过
      if (symbols.includes('')) continue;

      // 检查是否形成连线
      const firstSymbol = symbols[0];
      let count = 1;
      for (let i = 1; i < symbols.length; i++) {
        if (symbols[i] === firstSymbol) {
          count++;
        } else {
          break;
        }
      }

      // 如果形成3连或以上，返回true
      if (count >= 3) return true;
    }

    return false;
  }

  private calculatePayout(grid: string[][]): { payout: number; winningLines: any[] } {
    let totalPayout = 0;
    const winningLines = [];

    for (const payline of this.config.paylines) {
      const symbols = payline.positions.map(pos => grid[pos.row][pos.col]);
      const firstSymbol = symbols[0];
      let count = 1;

      for (let i = 1; i < symbols.length; i++) {
        if (symbols[i] === firstSymbol) {
          count++;
        } else {
          break;
        }
      }

      if (count >= 3) {
        const symbol = this.config.symbols.find(s => s.id === firstSymbol);
        if (symbol) {
          let payout = 0;
          if (count === 3) payout = symbol.payouts.three;
          else if (count === 4) payout = symbol.payouts.four;
          else if (count === 5) payout = symbol.payouts.five;

          if (payout > 0) {
            totalPayout += payout;
            winningLines.push({
              paylineId: payline.id,
              symbolId: firstSymbol,
              count,
              payout
            });
          }
        }
      }
    }

    return { payout: totalPayout, winningLines };
  }
}

interface PayoutPlan {
  combinations: {
    symbolId: string;
    count: number;
    payout: number;
  }[];
  totalPayout: number;
}