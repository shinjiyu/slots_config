import { Payline, Position } from '../types';

export interface LineGroup {
  lines: Payline[];          // 这组连线
  sharedPositions: Position[]; // 共享的位置
  conflicts: Set<number>;    // 与这组连线冲突的其他连线ID
}

export interface LineAnalysis {
  groups: LineGroup[];           // 连线分组
  positionUsage: Map<string, number[]>;  // 每个位置被哪些连线使用
  lineIntersections: Map<number, Set<number>>;  // 连线之间的交叉关系
}

export class LineAnalyzer {
  /**
   * 分析所有连线的关系
   */
  static analyzeLines(paylines: Payline[]): LineAnalysis {
    const positionUsage = new Map<string, number[]>();
    const lineIntersections = new Map<number, Set<number>>();

    // 1. 构建位置使用图
    for (const line of paylines) {
      // 初始化这条线的交叉集合
      lineIntersections.set(line.id, new Set());

      for (const pos of line.positions) {
        const key = `${pos.row},${pos.col}`;
        if (!positionUsage.has(key)) {
          positionUsage.set(key, []);
        }
        positionUsage.get(key)!.push(line.id);
      }
    }

    // 2. 找出连线之间的交叉关系
    for (const [pos, lines] of positionUsage.entries()) {
      // 如果一个位置被多条线使用，这些线之间就有交叉
      if (lines.length > 1) {
        for (let i = 0; i < lines.length; i++) {
          for (let j = i + 1; j < lines.length; j++) {
            lineIntersections.get(lines[i])!.add(lines[j]);
            lineIntersections.get(lines[j])!.add(lines[i]);
          }
        }
      }
    }

    // 3. 根据交叉关系对连线分组
    const groups = LineAnalyzer.groupLines(paylines, lineIntersections);

    return {
      groups,
      positionUsage,
      lineIntersections
    };
  }

  /**
   * 根据交叉关系将连线分组
   * 尽量将不相交的连线放在一组
   */
  private static groupLines(
    paylines: Payline[],
    intersections: Map<number, Set<number>>
  ): LineGroup[] {
    const groups: LineGroup[] = [];
    const usedLines = new Set<number>();

    // 从每条未使用的线开始尝试构建组
    for (const line of paylines) {
      if (usedLines.has(line.id)) continue;

      // 创建新组
      const group: LineGroup = {
        lines: [line],
        sharedPositions: [...line.positions],
        conflicts: new Set([...intersections.get(line.id)!])
      };
      usedLines.add(line.id);

      // 尝试添加其他不冲突的线
      for (const otherLine of paylines) {
        if (usedLines.has(otherLine.id)) continue;
        if (group.conflicts.has(otherLine.id)) continue;

        // 检查是否可以添加到这个组
        const newConflicts = intersections.get(otherLine.id)!;
        let canAdd = true;
        for (const existingLine of group.lines) {
          if (newConflicts.has(existingLine.id)) {
            canAdd = false;
            break;
          }
        }

        if (canAdd) {
          group.lines.push(otherLine);
          group.sharedPositions.push(...otherLine.positions);
          for (const conflictId of newConflicts) {
            group.conflicts.add(conflictId);
          }
          usedLines.add(otherLine.id);
        }
      }

      groups.push(group);
    }

    return groups;
  }

  /**
   * 检查两条线是否有交叉
   */
  static linesIntersect(line1: Payline, line2: Payline): boolean {
    for (const pos1 of line1.positions) {
      for (const pos2 of line2.positions) {
        if (pos1.row === pos2.row && pos1.col === pos2.col) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * 获取连线的特征
   */
  static getLineCharacteristics(line: Payline): {
    isHorizontal: boolean;
    isVertical: boolean;
    isDiagonal: boolean;
    startRow: number;
    endRow: number;
    rowSpan: number;
  } {
    const positions = line.positions;
    const rows = positions.map(p => p.row);
    const startRow = Math.min(...rows);
    const endRow = Math.max(...rows);
    const rowSpan = endRow - startRow;

    return {
      isHorizontal: rowSpan === 0,
      isVertical: false, // 在slots中不存在垂直线
      isDiagonal: rowSpan > 0,
      startRow,
      endRow,
      rowSpan
    };
  }

  /**
   * 找出最适合形成指定长度连线的线路
   */
  static findBestLinesForLength(
    paylines: Payline[],
    targetLength: number,
    excludeLines: Set<number> = new Set()
  ): Payline[] {
    return paylines
      .filter(line => !excludeLines.has(line.id))
      .sort((a, b) => {
        const charA = this.getLineCharacteristics(a);
        const charB = this.getLineCharacteristics(b);

        // 优先选择水平线，因为它们最容易形成连线
        if (charA.isHorizontal && !charB.isHorizontal) return -1;
        if (!charA.isHorizontal && charB.isHorizontal) return 1;

        // 其次是跨度小的对角线
        return charA.rowSpan - charB.rowSpan;
      });
  }
}