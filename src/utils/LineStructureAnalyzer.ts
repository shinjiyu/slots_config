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
}

export class LineStructureAnalyzer {
  private baseStructures: BaseStructure[] = [];
  private mergedStructures: MergedStructure[] = [];
  private nextStructureId = 1;
  private nextSymbolId = 0;

  constructor(
    paylines: Payline[],
    symbolPayouts: { [key: string]: { three: number; four: number; five: number } }
  ) {
    this.generateBaseStructures(paylines, symbolPayouts);
    this.mergeStructures();
  }

  private generateBaseStructures(
    paylines: Payline[],
    symbolPayouts: { [key: string]: { three: number; four: number; five: number } }
  ): void {
    const firstSymbol = Object.values(symbolPayouts)[0];

    for (const line of paylines) {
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

  public selectStructuresForPayout(targetPayout: number): {
    success: boolean;
    structures?: MergedStructure[];
    actualPayout?: number;
  } {
    const MAX_COMBINATIONS = 10;
    const allPossibleCombinations: MergedStructure[][] = [];

    const structuresByLength = new Map<number, MergedStructure[]>();
    for (const struct of this.mergedStructures) {
      const arr = structuresByLength.get(struct.length) || [];
      arr.push(struct);
      structuresByLength.set(struct.length, arr);
    }

    const tryAddStructures = (
      remaining: number,
      selected: MergedStructure[],
      startLength: number
    ): boolean => {
      if (allPossibleCombinations.length >= MAX_COMBINATIONS) {
        return false;
      }

      if (remaining === 0) {
        allPossibleCombinations.push([...selected]);
        return true;
      }
      if (remaining < 0) {
        return true;
      }

      for (let len = startLength; len >= 3; len--) {
        const candidates = structuresByLength.get(len) || [];
        const shuffledCandidates = [...candidates]
          .sort(() => Math.random() - 0.5);

        for (const struct of shuffledCandidates) {
          if (struct.payout <= remaining && !selected.includes(struct)) {
            selected.push(struct);
            if (!tryAddStructures(remaining - struct.payout, selected, len)) {
              return false;
            }
            selected.pop();
          }
        }
      }

      return true;
    };

    const startLengths = [5, 4, 3];
    for (const startLen of startLengths) {
      if (!tryAddStructures(targetPayout, [], startLen)) {
        break;
      }
    }

    console.log(`找到 ${allPossibleCombinations.length} 种可能的组合`);
    
    if (allPossibleCombinations.length > 0) {
      const randomIndex = Math.floor(Math.random() * allPossibleCombinations.length);
      const selectedCombination = allPossibleCombinations[randomIndex];
      const actualPayout = selectedCombination.reduce((sum, s) => sum + s.payout, 0);

      console.log('选择的组合:', {
        structures: selectedCombination.map(s => ({
          id: s.id,
          length: s.length,
          payout: s.payout
        })),
        actualPayout
      });

      return {
        success: true,
        structures: selectedCombination,
        actualPayout
      };
    }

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
      totalPayout: selection.actualPayout || 0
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