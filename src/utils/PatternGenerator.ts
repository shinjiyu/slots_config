import { LineStructureAnalyzer, InitialConstraints } from './LineStructureAnalyzer';
import { WaveFunctionCollapse } from './WaveFunctionCollapse';
import { DEFAULT_PAYLINES, DEFAULT_SYMBOLS, GRID_CONFIG } from '../config/default';
import { Symbol, Payline } from '../types';

export interface GenerationResult {
  pattern: number[][];
  payout: number;
  winningLines: {
    lineId: number;
    length: number;
    payout: number;
  }[];
  symbolPattern?: string[][];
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

  private getInputValues(): { targetPayout: number; combinationsCount: number; errorMargin: number } {
    const targetPayoutInput = document.querySelector<HTMLInputElement>('#targetPayout');
    const combinationsCountInput = document.querySelector<HTMLInputElement>('#combinationsCount');
    const errorMarginInput = document.querySelector<HTMLInputElement>('#errorMargin');

    return {
      targetPayout: targetPayoutInput ? parseInt(targetPayoutInput.value) || 40 : 40,
      combinationsCount: combinationsCountInput ? parseInt(combinationsCountInput.value) || 10 : 10,
      errorMargin: errorMarginInput ? parseInt(errorMarginInput.value) || 5 : 5
    };
  }

  private calculateWinningLines(pattern: string[][], paylines: Payline[]): {
    lineId: number;
    length: number;
    payout: number;
  }[] {
    const winningLines: { lineId: number; length: number; payout: number; }[] = [];

    for (const payline of paylines) {
      const symbols = payline.positions.map(pos => pattern[pos.row][pos.col]);
      
      // Check for consecutive matching symbols from the start
      let consecutiveLength = 1;
      const firstSymbol = symbols[0];
      
      for (let i = 1; i < symbols.length; i++) {
        if (symbols[i] === firstSymbol) {
          consecutiveLength++;
        } else {
          break;
        }
      }

      // Calculate payout if we have at least 3 consecutive symbols
      if (consecutiveLength >= 3) {
        const symbolConfig = DEFAULT_SYMBOLS.find(s => s.name === firstSymbol);
        if (symbolConfig) {
          let payout = 0;
          switch (consecutiveLength) {
            case 3: payout = symbolConfig.payouts.three; break;
            case 4: payout = symbolConfig.payouts.four; break;
            case 5: payout = symbolConfig.payouts.five; break;
          }
          
          if (payout > 0) {
            winningLines.push({
              lineId: payline.id,
              length: consecutiveLength,
              payout
            });
          }
        }
      }
    }

    return winningLines;
  }

  private convertSymbolPatternToNumbers(symbolPattern: string[][]): number[][] {
    const symbolToNumber = new Map<string, number>();
    let nextNumber = 0;

    return symbolPattern.map(row =>
      row.map(symbol => {
        if (!symbolToNumber.has(symbol)) {
          symbolToNumber.set(symbol, nextNumber++);
        }
        return symbolToNumber.get(symbol)!;
      })
    );
  }

  public async generatePatterns(): Promise<{
    results: GenerationResult[];
    stats: GenerationStats;
    constraints: InitialConstraints | null;
  }> {
    const startTime = performance.now();
    console.log('开始生成图案...');

    const { targetPayout, combinationsCount, errorMargin } = this.getInputValues();
    console.log('生成参数:', { targetPayout, combinationsCount, errorMargin });

    // 1. Generate initial constraints
    const constraintResult = this.analyzer.generateInitialConstraints(targetPayout);
    
    if (!constraintResult.success) {
      console.log('生成约束失败');
      throw new Error('无法生成满足要求的约束系统');
    }

    this.currentConstraints = constraintResult.constraints!;
    console.log('生成约束成功:', this.currentConstraints);

    // 2. Generate patterns using Wave Function Collapse
    const results: GenerationResult[] = [];
    const payouts: number[] = [];
    let totalGenerated = 0;
    let totalValid = 0;

    for (let i = 0; i < combinationsCount; i++) {
      totalGenerated++;
      
      try {
        // Create WFC instance with current constraints
        const wfc = new WaveFunctionCollapse(
          DEFAULT_SYMBOLS,
          DEFAULT_PAYLINES,
          targetPayout,
          errorMargin
        );

        // Apply initial constraints to WFC
        this.applyConstraintsToWFC(wfc, this.currentConstraints);

        // Generate pattern
        const symbolPattern = wfc.generate();
        
        if (symbolPattern) {
          // Convert to number pattern
          const numberPattern = this.convertSymbolPatternToNumbers(symbolPattern);
          
          // Calculate winning lines and payout
          const winningLines = this.calculateWinningLines(symbolPattern, DEFAULT_PAYLINES);
          const actualPayout = winningLines.reduce((sum, line) => sum + line.payout, 0);
          
          // Check if payout is within acceptable range
          const minAcceptable = targetPayout * (1 - errorMargin / 100);
          const maxAcceptable = targetPayout * (1 + errorMargin / 100);
          
          if (actualPayout >= minAcceptable && actualPayout <= maxAcceptable) {
            totalValid++;
            payouts.push(actualPayout);
            
            results.push({
              pattern: numberPattern,
              payout: actualPayout,
              winningLines,
              symbolPattern
            });
            
            console.log(`生成成功 ${i + 1}/${combinationsCount}: 赔率=${actualPayout}, 获胜线=${winningLines.length}`);
          } else {
            console.log(`生成失败 ${i + 1}/${combinationsCount}: 赔率=${actualPayout} 超出范围 [${minAcceptable}, ${maxAcceptable}]`);
          }
        } else {
          console.log(`生成失败 ${i + 1}/${combinationsCount}: WFC无法找到解`);
        }
      } catch (error) {
        console.log(`生成失败 ${i + 1}/${combinationsCount}: ${error}`);
      }
    }

    const endTime = performance.now();
    const timeSpent = endTime - startTime;

    // Calculate statistics
    const stats: GenerationStats = {
      totalGenerated,
      totalValid,
      averagePayout: payouts.length > 0 ? payouts.reduce((a, b) => a + b, 0) / payouts.length : 0,
      minPayout: payouts.length > 0 ? Math.min(...payouts) : 0,
      maxPayout: payouts.length > 0 ? Math.max(...payouts) : 0,
      timeSpent
    };

    console.log('生成完成:', stats);

    return {
      results,
      stats,
      constraints: this.currentConstraints
    };
  }

  private applyConstraintsToWFC(wfc: WaveFunctionCollapse, constraints: InitialConstraints): void {
    // This method would apply the initial constraints to the WFC grid
    // For now, we'll let WFC handle the generation independently
    // In a more advanced implementation, we would:
    // 1. Set fixed values in the WFC grid based on constraints.fixedValues
    // 2. Remove forbidden symbols based on constraints.inequalities
    // 3. Ensure the WFC respects the constraint system
    
    console.log('应用约束到WFC (当前为简化实现)');
  }

  public getCurrentConstraints(): InitialConstraints | null {
    return this.currentConstraints;
  }
}
