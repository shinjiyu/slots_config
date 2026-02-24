import { Position } from '../types';

// Helper functions (standalone) used by generator
function numberToBits(num: number, length: number): boolean[] {
  const bits: boolean[] = [];
  for (let i = 0; i < length; i++) {
    bits.push((num & (1 << i)) !== 0);
  }
  return bits;
}

function bitsToNumber(bits: boolean[]): number {
  let num = 0;
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) {
      num |= (1 << i);
    }
  }
  return num;
}

export enum EqualityPattern {
  ALL_DIFFERENT = 0,
  ALL_SAME = 1,
  FIRST_TWO = 2,
  LAST_TWO = 3,
  FIRST_LAST = 4
}

export interface ConnectionGroupInterface {
  id: number;
  encoding: boolean[];
  entryCode: number;
  exitCode: number;
  entryBits: boolean[];
  exitBits: boolean[];
  entryPattern: EqualityPattern;
  exitPattern: EqualityPattern;
}

class UnionFind {
  private parent: number[];
  private rank: number[];
  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array(size).fill(0);
  }
  find(x: number): number {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]);
    }
    return this.parent[x];
  }
  union(x: number, y: number): void {
    const rx = this.find(x), ry = this.find(y);
    if (rx !== ry) {
      if (this.rank[rx] < this.rank[ry]) this.parent[rx] = ry;
      else if (this.rank[rx] > this.rank[ry]) this.parent[ry] = rx;
      else { this.parent[ry] = rx; this.rank[rx]++; }
    }
  }
  isConnected(x: number, y: number): boolean { return this.find(x) === this.find(y); }
}

export class RelationEncodingGenerator {
  private validConnectionGroups: ConnectionGroupInterface[] = [];
  private compatibilityTable: boolean[][][][] = [];
  private groupsByExitCode: Map<number, ConnectionGroupInterface[]> = new Map();
  private groupsByEntryCode: Map<number, ConnectionGroupInterface[]> = new Map();
  private groupsByExitPattern: Map<string, ConnectionGroupInterface[]> = new Map();

  constructor() {
    this.precompute();
  }

  private precompute(): void {
    this.generateValidConnectionGroups();
    this.buildCompatibilityTable();
    this.buildIndices();
  }

  private generateValidConnectionGroups(): void {
    let groupId = 0;
    for (let encoding = 1; encoding < (1 << 9); encoding++) {
      const bits = numberToBits(encoding, 9);
      if (this.isValidConnectionEncoding(bits)) {
        const { entryBits, exitBits } = this.computeInterfaceStates(bits);
        const entryCode = bitsToNumber(entryBits);
        const exitCode = bitsToNumber(exitBits);
        const { entryPattern, exitPattern } = this.computeEqualityPattern(bits);
        this.validConnectionGroups.push({
          id: groupId++,
          encoding: bits,
          entryCode,
          exitCode,
          entryBits,
          exitBits,
          entryPattern,
          exitPattern
        });
      }
    }
  }

  private isValidConnectionEncoding(encoding: boolean[]): boolean {
    const uf = new UnionFind(6);
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        if (encoding[bitIndex]) uf.union(fromRow, toRow + 3);
      }
    }
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        const shouldBeConnected = uf.isConnected(fromRow, toRow + 3);
        if (shouldBeConnected !== encoding[bitIndex]) return false;
      }
    }
    return true;
  }

  private computeInterfaceStates(encoding: boolean[]): { entryBits: boolean[]; exitBits: boolean[] } {
    const entryBits = [false, false, false];
    const exitBits = [false, false, false];
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        if (encoding[bitIndex]) {
          entryBits[fromRow] = true;
          exitBits[toRow] = true;
        }
      }
    }
    return { entryBits, exitBits };
  }

  private buildCompatibilityTable(): void {
    this.compatibilityTable = Array(8).fill(null).map(() =>
      Array(8).fill(null).map(() =>
        Array(5).fill(null).map(() =>
          Array(5).fill(false)
        )
      )
    );
    for (let exitCode = 0; exitCode < 8; exitCode++) {
      for (let entryCode = 0; entryCode < 8; entryCode++) {
        const hasIntersection = (exitCode & entryCode) !== 0;
        const isSubset = (exitCode | entryCode) === exitCode;
        const isCompatible = hasIntersection && isSubset;
        for (let exitPattern = 0; exitPattern < 5; exitPattern++) {
          for (let entryPattern = 0; entryPattern < 5; entryPattern++) {
            const patternMatch = exitPattern === entryPattern;
            this.compatibilityTable[exitCode][entryCode][exitPattern][entryPattern] = isCompatible && patternMatch;
          }
        }
      }
    }
  }

  private buildIndices(): void {
    this.groupsByExitCode.clear();
    this.groupsByEntryCode.clear();
    this.groupsByExitPattern.clear();
    for (const group of this.validConnectionGroups) {
      if (!this.groupsByExitCode.has(group.exitCode)) this.groupsByExitCode.set(group.exitCode, []);
      this.groupsByExitCode.get(group.exitCode)!.push(group);
      if (!this.groupsByEntryCode.has(group.entryCode)) this.groupsByEntryCode.set(group.entryCode, []);
      this.groupsByEntryCode.get(group.entryCode)!.push(group);
      const exitKey = `${group.exitCode}-${group.exitPattern}`;
      if (!this.groupsByExitPattern.has(exitKey)) this.groupsByExitPattern.set(exitKey, []);
      this.groupsByExitPattern.get(exitKey)!.push(group);
    }
  }

  private computeEqualityPattern(encoding: boolean[]): { entryPattern: EqualityPattern; exitPattern: EqualityPattern } {
    const uf = new UnionFind(6);
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        if (encoding[bitIndex]) uf.union(fromRow, toRow + 3);
      }
    }
    let entryPattern = EqualityPattern.ALL_DIFFERENT;
    if (uf.isConnected(0, 2) && uf.isConnected(0, 1) && uf.isConnected(2, 1)) entryPattern = EqualityPattern.ALL_SAME;
    else if (uf.isConnected(0, 1)) entryPattern = EqualityPattern.FIRST_TWO;
    else if (uf.isConnected(1, 2)) entryPattern = EqualityPattern.LAST_TWO;
    else if (uf.isConnected(0, 2)) entryPattern = EqualityPattern.FIRST_LAST;

    let exitPattern = EqualityPattern.ALL_DIFFERENT;
    if (uf.isConnected(3, 5) && uf.isConnected(3, 4) && uf.isConnected(5, 4)) exitPattern = EqualityPattern.ALL_SAME;
    else if (uf.isConnected(3, 4)) exitPattern = EqualityPattern.FIRST_TWO;
    else if (uf.isConnected(4, 5)) exitPattern = EqualityPattern.LAST_TWO;
    else if (uf.isConnected(5, 3)) exitPattern = EqualityPattern.FIRST_LAST;

    return { entryPattern, exitPattern };
  }

  public getCompatibleNextGroups(currentGroup: ConnectionGroupInterface): ConnectionGroupInterface[] {
    const compatibleGroups: ConnectionGroupInterface[] = [];
    for (let entryCode = 1; entryCode < 8; entryCode++) {
      for (let entryPattern = 0; entryPattern < 5; entryPattern++) {
        if (this.compatibilityTable[currentGroup.exitCode][entryCode][currentGroup.exitPattern][entryPattern]) {
          const groups = this.groupsByEntryCode.get(entryCode) || [];
          const patternMatchedGroups = groups.filter(g => g.entryPattern === entryPattern);
          compatibleGroups.push(...patternMatchedGroups);
        }
      }
    }
    return compatibleGroups;
  }

  public generateAllValidSequences(): ConnectionGroupInterface[][] {
    const sequences: ConnectionGroupInterface[][] = [];
    const maxSequences = 100000;
    const backtrack = (current: ConnectionGroupInterface[], level: number): void => {
      if (sequences.length >= maxSequences) return;
      if (level === 4) { sequences.push([...current]); return; }
      const candidates = level === 0 ? this.validConnectionGroups : this.getCompatibleNextGroups(current[level - 1]);
      for (const group of candidates) {
        if (sequences.length >= maxSequences) break;
        current.push(group);
        backtrack(current, level + 1);
        current.pop();
      }
    };
    backtrack([], 0);
    return sequences;
  }

  public sequenceToFullEncoding(sequence: ConnectionGroupInterface[]): boolean[] {
    const fullEncoding = new Array(36).fill(false);
    for (let i = 0; i < 4; i++) {
      const group = sequence[i];
      const offset = i * 9;
      for (let j = 0; j < 9; j++) {
        fullEncoding[offset + j] = group.encoding[j];
      }
    }
    return fullEncoding;
  }

  public exportPrecomputedData(): { validGroups: ConnectionGroupInterface[]; compatibilityTable: boolean[][][][]; statistics: any } {
    return {
      validGroups: this.validConnectionGroups,
      compatibilityTable: this.compatibilityTable,
      statistics: {
        totalValidGroups: this.validConnectionGroups.length,
        entryCodes: Array.from(this.groupsByEntryCode.keys()),
        exitCodes: Array.from(this.groupsByExitCode.keys())
      }
    };
  }
}
