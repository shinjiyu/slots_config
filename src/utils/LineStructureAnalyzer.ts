import { Payline, Position } from '../types';

export interface BaseStructure {
  id: number;
  positions: Position[];
  nextPosition?: Position;
  length: number;
  lineId: number;
  payout: number;
}

export interface MergedStructure {
  id: number;
  positions: Position[];
  nextPositions: Position[];
  length: number;
  lineIds: number[];
  payout: number;
  baseStructures: BaseStructure[];
}

export interface PayoutPattern {
  five: number;    // 5连数量
  four: number;    // 4连数量  
  three: number;   // 3连数量
  two: number;     // 2连数量
  totalPayout: number;  // 总赔率
}

export interface PatternInstance {
  pattern: PayoutPattern;
  selectedStructures: MergedStructure[];
  isValid: boolean;
  conflictDetails?: string[];
}

export interface PatternGenerationResult {
  success: boolean;
  patterns?: PayoutPattern[];
  selectedInstance?: PatternInstance;
}

export interface InitialConstraints {
  fixedValues: Map<string, {
    position: Position;
    symbol: number;
    fromStructure: MergedStructure;
  }>;
  inequalities: Map<string, {
    position: Position;
    forbiddenSymbols: Set<number>;
    reasons: Map<number, string>;
  }>;
  symbolsUsed: Set<number>;
  totalPayout: number;
  usedPattern?: PayoutPattern;  // 新增：使用的赔率模式
}

export class LineStructureAnalyzer {
  private baseStructures: BaseStructure[] = [];
  private mergedStructures: MergedStructure[] = [];
  private nextStructureId = 1;
  private nextSymbolId = 0;

  constructor(
    paylines: Payline[],
    symbolPayouts: { [key: string]: { two: number; three: number; four: number; five: number } }
  ) {
    this.generateBaseStructures(paylines, symbolPayouts);
    this.mergeStructures();
  }

  private generateBaseStructures(
    paylines: Payline[],
    symbolPayouts: { [key: string]: { two: number; three: number; four: number; five: number } }
  ): void {
    const firstSymbol = Object.values(symbolPayouts)[0];

    for (const line of paylines) {
      // 生成2连结构
      if (line.positions.length >= 3) {
        this.baseStructures.push({
          id: this.nextStructureId++,
          positions: line.positions.slice(0, 2),
          nextPosition: line.positions[2],
          length: 2,
          lineId: line.id,
          payout: firstSymbol.two
        });
      }

      // 生成3连结构
      if (line.positions.length >= 4) {
        this.baseStructures.push({
          id: this.nextStructureId++,
          positions: line.positions.slice(0, 3),
          nextPosition: line.positions[3],
          length: 3,
          lineId: line.id,
          payout: firstSymbol.three
        });
      }

      // 生成4连和5连结构
      if (line.positions.length >= 5) {
        this.baseStructures.push({
          id: this.nextStructureId++,
          positions: line.positions.slice(0, 4),
          nextPosition: line.positions[4],
          length: 4,
          lineId: line.id,
          payout: firstSymbol.four
        });

        this.baseStructures.push({
          id: this.nextStructureId++,
          positions: line.positions.slice(0, 5),
          length: 5,
          lineId: line.id,
          payout: firstSymbol.five
        });
      }
    }
  }

  private positionsEqual(pos1: Position[], pos2: Position[]): boolean {
    if (pos1.length !== pos2.length) return false;
    return pos1.every((p1, i) => {
      const p2 = pos2[i];
      return p1.row === p2.row && p1.col === p2.col;
    });
  }

  private calculateMergedPayout(structures: BaseStructure[]): number {
    const byLength = new Map<number, BaseStructure[]>();
    for (const struct of structures) {
      const arr = byLength.get(struct.length) || [];
      arr.push(struct);
      byLength.set(struct.length, arr);
    }

    let totalPayout = 0;
    for (const [length, structs] of byLength.entries()) {
      const lengthPayout = structs.reduce((sum, s) => sum + s.payout, 0);
      totalPayout = Math.max(totalPayout, lengthPayout);
    }

    return totalPayout;
  }

  private mergeStructures(): void {
    const processed = new Set<number>();

    for (let i = 0; i < this.baseStructures.length; i++) {
      if (processed.has(i)) continue;

      const current = this.baseStructures[i];
      const mergeGroup: BaseStructure[] = [current];

      for (let j = i + 1; j < this.baseStructures.length; j++) {
        if (processed.has(j)) continue;

        const other = this.baseStructures[j];
        if (other.length === current.length && 
            this.positionsEqual(other.positions, current.positions)) {
          mergeGroup.push(other);
          processed.add(j);
        }
      }

      processed.add(i);

      const merged: MergedStructure = {
        id: this.nextStructureId++,
        positions: current.positions,
        nextPositions: mergeGroup
          .map(s => s.nextPosition)
          .filter((p): p is Position => p !== undefined),
        length: current.length,
        lineIds: mergeGroup.map(s => s.lineId),
        payout: this.calculateMergedPayout(mergeGroup),
        baseStructures: mergeGroup
      };

      this.mergedStructures.push(merged);
    }
  }

  // 获取指定长度的标准赔率
  private getPayoutByLength(length: number): number {
    const sampleStructure = this.mergedStructures.find(s => s.length === length);
    return sampleStructure?.payout || 0;
  }

  // 枚举所有可能的赔率组合模式
  private enumeratePayoutPatterns(targetPayout: number): PayoutPattern[] {
    const patterns: PayoutPattern[] = [];
    const payout5 = this.getPayoutByLength(5);
    const payout4 = this.getPayoutByLength(4);
    const payout3 = this.getPayoutByLength(3);
    const payout2 = this.getPayoutByLength(2);
    
    if (payout5 === 0 || payout4 === 0 || payout3 === 0 || payout2 === 0) {
      console.warn('无法获取所有长度的赔率信息');
      return patterns;
    }

    const maxFive = Math.floor(targetPayout / payout5);
    const maxFour = Math.floor(targetPayout / payout4);
    const maxThree = Math.floor(targetPayout / payout3);
    const maxTwo = Math.floor(targetPayout / payout2);
    
    // 四重循环枚举所有组合
    for (let five = 0; five <= maxFive; five++) {
      for (let four = 0; four <= maxFour; four++) {
        for (let three = 0; three <= maxThree; three++) {
          for (let two = 0; two <= maxTwo; two++) {
            const totalPayout = 
              five * payout5 + 
              four * payout4 + 
              three * payout3 + 
              two * payout2;
            
            if (totalPayout === targetPayout) {
              patterns.push({ five, four, three, two, totalPayout });
            }
          }
        }
      }
    }
    
    return patterns;
  }

  // 检查结构间位置冲突
  private hasPositionConflict(structure: MergedStructure, others: MergedStructure[]): boolean {
    for (const other of others) {
      for (const pos1 of structure.positions) {
        for (const pos2 of other.positions) {
          if (pos1.row === pos2.row && pos1.col === pos2.col) {
            return true;
          }
        }
      }
    }
    return false;
  }

  // 随机选择无冲突的结构
  private randomSelectNonConflicting(
    candidates: MergedStructure[], 
    count: number, 
    alreadySelected: MergedStructure[]
  ): MergedStructure[] {
    const shuffled = [...candidates].sort(() => Math.random() - 0.5);
    const result: MergedStructure[] = [];
    
    for (const candidate of shuffled) {
      if (result.length >= count) break;
      
      if (!this.hasPositionConflict(candidate, [...alreadySelected, ...result])) {
        result.push(candidate);
      }
    }
    
    return result;
  }

  // 为指定模式随机选择具体结构
  private selectStructuresForPattern(pattern: PayoutPattern): PatternInstance {
    const selectedStructures: MergedStructure[] = [];
    const conflicts: string[] = [];
    
    // 选择指定数量的每种长度结构
    const lengthCounts = [
      [5, pattern.five],
      [4, pattern.four],
      [3, pattern.three],
      [2, pattern.two]
    ];

    for (const [length, count] of lengthCounts) {
      if (count > 0) {
        const candidates = this.mergedStructures.filter(s => s.length === length);
        const selected = this.randomSelectNonConflicting(candidates, count, selectedStructures);
        
        if (selected.length < count) {
          conflicts.push(`无法为${length}连选择${count}个无冲突结构，只找到${selected.length}个`);
        }
        
        selectedStructures.push(...selected);
      }
    }
    
    return {
      pattern,
      selectedStructures,
      isValid: conflicts.length === 0,
      conflictDetails: conflicts.length > 0 ? conflicts : undefined
    };
  }

  public selectStructuresForPayout(targetPayout: number): {
    success: boolean;
    structures?: MergedStructure[];
    actualPayout?: number;
    pattern?: PayoutPattern;
  } {
    // 1. 枚举所有可能的赔率模式
    const patterns = this.enumeratePayoutPatterns(targetPayout);
    console.log(`找到 ${patterns.length} 种赔率组合模式:`, patterns);
    
    if (patterns.length === 0) {
      console.log('没有找到满足目标赔率的组合模式');
      return { success: false };
    }
    
    // 2. 随机选择一种模式
    const selectedPattern = patterns[Math.floor(Math.random() * patterns.length)];
    console.log('选择的赔率模式:', selectedPattern);
    
    // 3. 为选中模式尝试选择具体结构（最多重试10次）
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      const instance = this.selectStructuresForPattern(selectedPattern);
      
      if (instance.isValid) {
        console.log('成功为模式选择具体结构:', {
          pattern: selectedPattern,
          structures: instance.selectedStructures.map(s => ({
            id: s.id,
            length: s.length,
            payout: s.payout,
            positions: s.positions
          }))
        });
        
        return {
          success: true,
          structures: instance.selectedStructures,
          actualPayout: selectedPattern.totalPayout,
          pattern: selectedPattern
        };
      }
      
      attempts++;
      console.log(`第${attempts}次尝试失败:`, instance.conflictDetails);
    }
    
    console.log('无法为选定模式找到无冲突的结构组合');
    return { success: false };
  }

  public generateInitialConstraints(targetPayout: number): {
    success: boolean;
    constraints?: InitialConstraints;
    selectedStructures?: MergedStructure[];
  } {
    const selection = this.selectStructuresForPayout(targetPayout);
    if (!selection.success || !selection.structures) {
      return { success: false };
    }

    const constraints: InitialConstraints = {
      fixedValues: new Map(),
      inequalities: new Map(),
      symbolsUsed: new Set(),
      totalPayout: selection.actualPayout || 0,
      usedPattern: selection.pattern
    };

    for (const structure of selection.structures) {
      const symbolId = this.nextSymbolId++;
      
      for (const pos of structure.positions) {
        const key = `${pos.row},${pos.col}`;
        
        if (constraints.fixedValues.has(key)) {
          return { success: false };
        }

        constraints.fixedValues.set(key, {
          position: pos,
          symbol: symbolId,
          fromStructure: structure
        });
      }

      for (const pos of structure.nextPositions) {
        const key = `${pos.row},${pos.col}`;
        
        if (!constraints.inequalities.has(key)) {
          constraints.inequalities.set(key, {
            position: pos,
            forbiddenSymbols: new Set(),
            reasons: new Map()
          });
        }

        const inequality = constraints.inequalities.get(key)!;
        inequality.forbiddenSymbols.add(symbolId);
        inequality.reasons.set(
          symbolId,
          `防止与结构#${structure.id}形成${structure.length}连`
        );
      }

      constraints.symbolsUsed.add(symbolId);
    }

    return {
      success: true,
      constraints,
      selectedStructures: selection.structures
    };
  }

  public getConstraintsAt(
    constraints: InitialConstraints,
    row: number,
    col: number
  ): {
    isFixed: boolean;
    fixedSymbol?: number;
    fromStructure?: MergedStructure;
    forbiddenSymbols: Set<number>;
    allowedSymbols: number[];
    reasons: Map<number, string>;
  } {
    const key = `${row},${col}`;
    const fixedValue = constraints.fixedValues.get(key);
    const inequality = constraints.inequalities.get(key);

    const forbiddenSymbols = inequality?.forbiddenSymbols || new Set();
    const reasons = inequality?.reasons || new Map();

    const allowedSymbols = fixedValue
      ? [fixedValue.symbol]
      : Array.from(constraints.symbolsUsed)
          .filter(s => !forbiddenSymbols.has(s));

    return {
      isFixed: !!fixedValue,
      fixedSymbol: fixedValue?.symbol,
      fromStructure: fixedValue?.fromStructure,
      forbiddenSymbols,
      allowedSymbols,
      reasons
    };
  }

  public getAnalysisResult(): {
    baseStructures: BaseStructure[];
    mergedStructures: MergedStructure[];
    stats: {
      totalBaseStructures: number;
      totalMergedStructures: number;
      byLength: { [key: number]: number };
      mergedByLength: { [key: number]: number };
    };
  } {
    const stats = {
      totalBaseStructures: this.baseStructures.length,
      totalMergedStructures: this.mergedStructures.length,
      byLength: {} as { [key: number]: number },
      mergedByLength: {} as { [key: number]: number }
    };

    for (const struct of this.baseStructures) {
      stats.byLength[struct.length] = (stats.byLength[struct.length] || 0) + 1;
    }

    for (const struct of this.mergedStructures) {
      stats.mergedByLength[struct.length] = (stats.mergedByLength[struct.length] || 0) + 1;
    }

    return {
      baseStructures: this.baseStructures,
      mergedStructures: this.mergedStructures,
      stats
    };
  }

  public getStructuresByLength(length: number): MergedStructure[] {
    return this.mergedStructures.filter(s => s.length === length);
  }
}