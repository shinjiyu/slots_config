import { Symbol, Position, Payline } from '../types';
import { GRID_CONFIG } from '../config/default';

interface Cell {
  possibilities: Set<string>;  // 可能的符号集合
  entropy: number;            // 熵值（可能性数量）
  impactScore: number;       // 影响分数（影响的连线数量）
}

interface PayoutRange {
  min: number;
  max: number;
}

export class WaveFunctionCollapse {
  private grid: Cell[][];
  private symbols: Symbol[];
  private paylines: Payline[];
  private targetPayout: number;
  private errorMargin: number;
  private positionImpacts: number[][];  // 每个位置影响的连线数量

  constructor(
    symbols: Symbol[],
    paylines: Payline[],
    targetPayout: number,
    errorMargin: number
  ) {
    this.symbols = symbols;
    this.paylines = paylines;
    this.targetPayout = targetPayout;
    this.errorMargin = errorMargin;
    this.positionImpacts = this.calculatePositionImpacts();
    this.grid = this.initializeGrid();
  }

  // 计算每个位置影响的连线数量
  private calculatePositionImpacts(): number[][] {
    const impacts = Array(GRID_CONFIG.rows).fill(0)
      .map(() => Array(GRID_CONFIG.cols).fill(0));

    this.paylines.forEach(line => {
      line.positions.forEach(pos => {
        impacts[pos.row][pos.col]++;
      });
    });

    return impacts;
  }

  // 初始化网格，每个格子包含所有可能的符号
  private initializeGrid(): Cell[][] {
    return Array(GRID_CONFIG.rows).fill(null).map((_, row) =>
      Array(GRID_CONFIG.cols).fill(null).map((_, col) => ({
        possibilities: new Set(this.symbols.map(s => s.name)),
        entropy: this.symbols.length,
        impactScore: this.positionImpacts[row][col]
      }))
    );
  }

  // 找到熵最小（可能性最少）且影响最大的位置
  private findMinEntropyPosition(): Position | null {
    let minEntropy = Infinity;
    let maxImpact = -1;
    let candidates: Position[] = [];

    for (let row = 0; row < GRID_CONFIG.rows; row++) {
      for (let col = 0; col < GRID_CONFIG.cols; col++) {
        const cell = this.grid[row][col];
        if (cell.entropy > 1) {  // 只考虑未完全塌缩的格子
          if (cell.entropy < minEntropy) {
            minEntropy = cell.entropy;
            maxImpact = cell.impactScore;
            candidates = [{row, col}];
          } else if (cell.entropy === minEntropy) {
            if (cell.impactScore > maxImpact) {
              maxImpact = cell.impactScore;
              candidates = [{row, col}];
            } else if (cell.impactScore === maxImpact) {
              candidates.push({row, col});
            }
          }
        }
      }
    }

    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // 获取受指定位置影响的所有连线
  private getAffectedLines(position: Position): Payline[] {
    return this.paylines.filter(line =>
      line.positions.some(pos => pos.row === position.row && pos.col === position.col)
    );
  }

  // 计算一条线的可能赔付范围
  private calculatePayoutRange(line: Payline): PayoutRange {
    let minPayout = 0;
    let maxPayout = 0;
    
    const symbolPossibilities = line.positions.map(pos => 
      Array.from(this.grid[pos.row][pos.col].possibilities)
    );

    // 检查前三个位置是否有共同的符号（可能形成获胜）
    const commonSymbols = symbolPossibilities[0].filter(symbol =>
      symbolPossibilities[1].includes(symbol) &&
      symbolPossibilities[2].includes(symbol)
    );

    if (commonSymbols.length > 0) {
      commonSymbols.forEach(symbol => {
        const symbolConfig = this.symbols.find(s => s.name === symbol);
        if (symbolConfig) {
          // 最小情况：只有3连
          const min3 = symbolConfig.payouts.three;
          minPayout = Math.min(minPayout || min3, min3);

          // 最大情况：可能有5连
          const max5 = symbolConfig.payouts.five;
          maxPayout = Math.max(maxPayout, max5);
        }
      });
    }

    return { min: minPayout, max: maxPayout };
  }

  // 塌缩一个位置到确定状态
  private collapse(position: Position): string {
    const cell = this.grid[position.row][position.col];
    const possibilities = Array.from(cell.possibilities);
    
    // 计算每个可能符号的权重
    const weights = possibilities.map(symbol => {
      const symbolConfig = this.symbols.find(s => s.name === symbol);
      if (!symbolConfig) return 0;

      let weight = symbolConfig.weight || 100;
      const affectedLines = this.getAffectedLines(position);
      
      // 根据赔率影响调整权重
      affectedLines.forEach(line => {
        const payoutRange = this.calculatePayoutRange(line);
        if (payoutRange.max > this.targetPayout * (1 + this.errorMargin / 100)) {
          weight *= 0.5;  // 降低可能导致赔率过高的符号权重
        }
      });

      return weight;
    });

    // 根据权重随机选择
    const totalWeight = weights.reduce((a, b) => (a || 0) + (b || 0), 0);
    let random = Math.random() * totalWeight;
    let chosenIndex = 0;

    for (let i = 0; i < weights.length; i++) {
      const weight = weights[i] || 0;
      random -= weight;
      if (random <= 0) {
        chosenIndex = i;
        break;
      }
    }

    const chosenSymbol = possibilities[chosenIndex];
    cell.possibilities = new Set([chosenSymbol]);
    cell.entropy = 1;

    return chosenSymbol;
  }

  // 传播约束
  private propagateConstraints(position: Position): boolean {
    const stack = [position];  // 用于传播的位置栈

    while (stack.length > 0) {
      const currentPos = stack.pop()!;
      const lines = this.getAffectedLines(currentPos);

      for (const line of lines) {
        // 检查这条线上的已确定符号
        const fixedSymbols = line.positions
          .map(pos => ({
            pos,
            cell: this.grid[pos.row][pos.col]
          }))
          .filter(({cell}) => cell.possibilities.size === 1);

        if (fixedSymbols.length > 0) {
          const dominantSymbol = Array.from(fixedSymbols[0].cell.possibilities)[0];
          
          // 更新这条线上其他位置的可能性
          for (const pos of line.positions) {
            const cell = this.grid[pos.row][pos.col];
            if (cell.possibilities.size > 1) {
              const oldSize = cell.possibilities.size;
              this.updateCellPossibilities(pos, dominantSymbol, line);
              
              if (cell.possibilities.size !== oldSize) {
                stack.push(pos);
              }

              if (cell.possibilities.size === 0) {
                return false;  // 发生矛盾
              }
            }
          }
        }
      }
    }

    return true;  // 传播成功
  }

  // 更新单个格子的可能性
  private updateCellPossibilities(position: Position, dominantSymbol: string, currentLine: Payline): void {
    const cell = this.grid[position.row][position.col];
    const posIndex = currentLine.positions.findIndex(pos => 
      pos.row === position.row && pos.col === position.col
    );

    // 根据位置和已确定的符号更新可能性
    if (posIndex <= 2) {  // 前三个位置可能影响获胜
      const validSymbols = new Set(this.symbols
        .filter(s => s.name === dominantSymbol || (s.weight || 0) >= 50)
        .map(s => s.name)
      );
      
      cell.possibilities = new Set(
        Array.from(cell.possibilities).filter(s => validSymbols.has(s))
      );
    }

    cell.entropy = cell.possibilities.size;
  }

  // 计算当前状态的总赔率
  private calculateCurrentPayout(): number {
    let totalPayout = 0;
    
    for (const line of this.paylines) {
      const symbols = line.positions.map(pos => 
        Array.from(this.grid[pos.row][pos.col].possibilities)[0]
      );
      
      let count = 1;
      const firstSymbol = symbols[0];
      
      for (let i = 1; i < symbols.length; i++) {
        if (symbols[i] === firstSymbol) {
          count++;
        } else {
          break;
        }
      }

      if (count >= 3) {
        const symbol = this.symbols.find(s => s.name === firstSymbol);
        if (symbol) {
          totalPayout += symbol.payouts[
            count === 3 ? 'three' :
            count === 4 ? 'four' : 'five'
          ];
        }
      }
    }
    
    return totalPayout;
  }

  // 检查赔率是否在目标范围内
  private isValidPayout(payout: number): boolean {
    const minPayout = this.targetPayout * (1 - this.errorMargin / 100);
    const maxPayout = this.targetPayout * (1 + this.errorMargin / 100);
    return payout >= minPayout && payout <= maxPayout;
  }

  // 生成一个满足条件的图案
  public generate(): string[][] | null {
    let attempts = 0;
    const maxAttempts = 100;

    while (attempts < maxAttempts) {
      this.grid = this.initializeGrid();
      
      try {
        while (true) {
          const minEntropyPos = this.findMinEntropyPosition();
          if (!minEntropyPos) break;  // 所有格子都已塌缩
          
          this.collapse(minEntropyPos);
          if (!this.propagateConstraints(minEntropyPos)) {
            throw new Error("Constraint propagation failed");
          }
        }

        // 检查赔付是否在目标范围内
        const currentPayout = this.calculateCurrentPayout();
        if (this.isValidPayout(currentPayout)) {
          // 返回最终结果
          return this.grid.map(row =>
            row.map(cell => Array.from(cell.possibilities)[0])
          );
        }
      } catch (e) {
        // 继续尝试
      }

      attempts++;
    }

    // 如果无法找到完美解，返回一个简化的随机解
    return this.generateFallbackPattern();
  }

  // 生成一个简化的随机图案作为后备方案
  private generateFallbackPattern(): string[][] {
    const pattern: string[][] = [];
    
    for (let row = 0; row < GRID_CONFIG.rows; row++) {
      pattern[row] = [];
      for (let col = 0; col < GRID_CONFIG.cols; col++) {
        // 随机选择一个符号
        const randomSymbol = this.symbols[Math.floor(Math.random() * this.symbols.length)];
        pattern[row][col] = randomSymbol.name;
      }
    }
    
    return pattern;
  }
}