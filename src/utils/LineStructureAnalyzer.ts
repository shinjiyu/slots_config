import { Payline, Position } from '../types';

export interface BaseStructure {
  positions: Position[];      // 需要相同的位置
  nextPosition?: Position;    // 需要不同的位置（波形约束）
  length: number;            // 连线长度 (3,4,5)
  lineId: number;            // 来自哪条线
}

export interface MergedStructure {
  positions: Position[];           // 需要相同的位置
  nextPositions: Position[];      // 这些位置都需要不同于positions
  length: number;
  lineIds: number[];             // 涉及的所有线
}

export class LineStructureAnalyzer {
  private baseStructures: BaseStructure[] = [];
  private mergedStructures: MergedStructure[] = [];

  constructor(paylines: Payline[]) {
    // 1. 生成基础结构
    this.generateBaseStructures(paylines);
    // 2. 合并相似结构
    this.mergeStructures();
  }

  private generateBaseStructures(paylines: Payline[]) {
    for (const line of paylines) {
      // 生成3连结构
      if (line.positions.length >= 4) {
        this.baseStructures.push({
          positions: line.positions.slice(0, 3),
          nextPosition: line.positions[3],
          length: 3,
          lineId: line.id
        });
      }

      // 生成4连结构
      if (line.positions.length >= 5) {
        this.baseStructures.push({
          positions: line.positions.slice(0, 4),
          nextPosition: line.positions[4],
          length: 4,
          lineId: line.id
        });
      }

      // 生成5连结构
      if (line.positions.length >= 5) {
        this.baseStructures.push({
          positions: line.positions.slice(0, 5),
          length: 5,
          lineId: line.id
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

  private mergeStructures() {
    const processed = new Set<number>();

    for (let i = 0; i < this.baseStructures.length; i++) {
      if (processed.has(i)) continue;

      const current = this.baseStructures[i];
      const merged: MergedStructure = {
        positions: current.positions,
        nextPositions: current.nextPosition ? [current.nextPosition] : [],
        length: current.length,
        lineIds: [current.lineId]
      };

      // 查找可以合并的其他结构
      for (let j = i + 1; j < this.baseStructures.length; j++) {
        if (processed.has(j)) continue;

        const other = this.baseStructures[j];
        if (other.length === current.length && 
            this.positionsEqual(other.positions, current.positions)) {
          // 可以合并
          if (other.nextPosition) {
            merged.nextPositions.push(other.nextPosition);
          }
          merged.lineIds.push(other.lineId);
          processed.add(j);
        }
      }

      processed.add(i);
      this.mergedStructures.push(merged);
    }
  }

  public getAnalysisResult(): {
    baseStructures: BaseStructure[];
    mergedStructures: MergedStructure[];
  } {
    return {
      baseStructures: this.baseStructures,
      mergedStructures: this.mergedStructures
    };
  }

  public getStatistics(): {
    totalBaseStructures: number;
    totalMergedStructures: number;
    structuresByLength: { [key: number]: number };
    mergedByLength: { [key: number]: number };
  } {
    const stats = {
      totalBaseStructures: this.baseStructures.length,
      totalMergedStructures: this.mergedStructures.length,
      structuresByLength: {} as { [key: number]: number },
      mergedByLength: {} as { [key: number]: number }
    };

    // 统计基础结构
    for (const struct of this.baseStructures) {
      stats.structuresByLength[struct.length] = 
        (stats.structuresByLength[struct.length] || 0) + 1;
    }

    // 统计合并结构
    for (const struct of this.mergedStructures) {
      stats.mergedByLength[struct.length] = 
        (stats.mergedByLength[struct.length] || 0) + 1;
    }

    return stats;
  }
}