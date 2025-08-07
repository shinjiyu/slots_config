import { exit } from 'process';
import { Position, Payline } from '../types';

/**
 * 位置相等模式枚举
 */
export enum EqualityPattern {
  ALL_DIFFERENT = 0,  // 全不同: 0≠1≠2≠0
  ALL_SAME = 1,       // 全相同: 0=1=2
  FIRST_TWO = 2,      // 12相同: 0=1≠2
  LAST_TWO = 3,       // 23相同: 0≠1=2
  FIRST_LAST = 4      // 13相同: 0=2≠1
}

/**
 * 连接组接口状态
 */
export interface ConnectionGroupInterface {
  id: number;                   // 连接组唯一ID
  encoding: boolean[];         // 9位内部连接编码
  entryCode: number;           // 入口状态编码 (0-7)
  exitCode: number;            // 出口状态编码 (0-7)
  entryBits: boolean[];       // 入口状态位数组
  exitBits: boolean[];        // 出口状态位数组
  entryPattern: EqualityPattern; // 入口相等模式
  exitPattern: EqualityPattern;  // 出口相等模式
}

/**
 * 并查集工具类 - 用于检测传递性约束
 */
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
    const rootX = this.find(x);
    const rootY = this.find(y);

    if (rootX !== rootY) {
      if (this.rank[rootX] < this.rank[rootY]) {
        this.parent[rootX] = rootY;
      } else if (this.rank[rootX] > this.rank[rootY]) {
        this.parent[rootY] = rootX;
      } else {
        this.parent[rootY] = rootX;
        this.rank[rootX]++;
      }
    }
  }

  isConnected(x: number, y: number): boolean {
    return this.find(x) === this.find(y);
  }
}

/**
 * 关系编码生成器
 */
export class RelationEncodingGenerator {
  private validConnectionGroups: ConnectionGroupInterface[] = [];
  private compatibilityTable: boolean[][][][] = []; // [exitCode][entryCode][exitPattern][entryPattern]
  private groupsByExitCode: Map<number, ConnectionGroupInterface[]> = new Map();
  private groupsByEntryCode: Map<number, ConnectionGroupInterface[]> = new Map();
  private groupsByExitPattern: Map<string, ConnectionGroupInterface[]> = new Map();

  constructor() {
    console.log('开始预计算关系编码数据...');
    this.precompute();
  }

  /**
   * 预计算所有数据
   */
  private precompute(): void {
    console.log('步骤1: 生成有效连接组...');
    this.generateValidConnectionGroups();
    
    console.log('步骤2: 建立兼容性表...');
    this.buildCompatibilityTable();
    
    console.log('步骤3: 建立索引...');
    this.buildIndices();
    
    console.log('预计算完成!');
    this.printStatistics();
  }

  /**
   * 生成所有有效的连接组
   */
  private generateValidConnectionGroups(): void {
    let groupId = 0;
    let totalChecked = 0;

    // 遍历所有可能的9位编码
    for (let encoding = 0; encoding < (1 << 9); encoding++) {
      totalChecked++;
      const bits = this.numberToBits(encoding, 9);

      // 检查传递性约束
      if (this.isValidConnectionEncoding(bits)) {
        const { entryBits, exitBits,entryCode, exitCode } = this.computeInterfaceStates(bits);

        // 过滤掉空接口（至少要有一个连接）
        if (entryCode > 0 && exitCode > 0) {
          // 计算相等模式
          const entryPattern = this.computeEqualityPattern(entryBits, bits, false);
          const exitPattern = this.computeEqualityPattern(exitBits, bits, true);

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

    console.log(`检查了 ${totalChecked} 个编码, 找到 ${this.validConnectionGroups.length} 个有效连接组`);
  }

  /**
   * 检查9位连接编码是否满足传递性约束
   */
  private isValidConnectionEncoding(encoding: boolean[]): boolean {
    // 使用并查集检查等价关系的一致性
    // 6个位置：左列3个(0,1,2) + 右列3个(3,4,5)
    const unionFind = new UnionFind(6);

    // 根据连接编码建立等价关系
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        if (encoding[bitIndex]) {
          unionFind.union(fromRow, toRow + 3); // 左列位置 连接 右列位置
        }
      }
    }

    // 验证编码是否与并查集结果一致
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        const shouldBeConnected = unionFind.isConnected(fromRow, toRow + 3);
        const actuallyConnected = encoding[bitIndex];

        if (shouldBeConnected !== actuallyConnected) {
          return false; // 发现传递性矛盾
        }
      }
    }

    return true;
  }

  /**
   * 从9位连接编码计算入口和出口状态
   */
  private computeInterfaceStates(encoding: boolean[]): {
    entryBits: boolean[];
    exitBits: boolean[];
    entryCode: number;  
    exitCode:number;
  } {
    const entryBits = [false, false, false];   // 右列的入口状态
    const exitBits = [false, false, false];    // 左列的出口状态

    // 分析9个连接对接口状态的影响
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;

        if (encoding[bitIndex]) {
          entryBits[fromRow] = true;    // 左列fromRow有连接出去
          exitBits[toRow] = true;     // 右列toRow有连接进来
        }
      }
    }


    // 使用并查集检查等价关系的一致性
    // 6个位置：左列3个(0,1,2) + 右列3个(3,4,5)
    const unionFind = new UnionFind(6);

    // 根据连接编码建立等价关系
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        if (encoding[bitIndex]) {
          unionFind.union(fromRow, toRow + 3); // 左列位置 连接 右列位置
        }
      }
    }

    let entryCode = 0;
    if(unionFind.isConnected(0,2) && unionFind.isConnected(0,1) && unionFind.isConnected(2,1)){ 
      entryCode = 1;
    } 
    else if(unionFind.isConnected(0,1))
    {
      entryCode = 2;
    }else if(unionFind.isConnected(1,2)){
      entryCode = 3;
    }
    else if(unionFind.isConnected(0,2))  {
      entryCode = 4;
    }

    let exitCode = 0;
    if(unionFind.isConnected(3,5) && unionFind.isConnected(3,4) && unionFind.isConnected(5,4)){
      exitCode = 1;
    }
    else if(unionFind.isConnected(3,4)) {
      exitCode = 2;
    }
    else if(unionFind.isConnected(4,5)){
      exitCode = 3;
    }
    else if(unionFind.isConnected(5,3)){ 
      exitCode = 4;
    }


    return { entryBits, exitBits, entryCode,exitCode };
  }

  /**
   * 建立4维兼容性查找表 [exitCode][entryCode][exitPattern][entryPattern]
   */
  private buildCompatibilityTable(): void {
    // 初始化4维数组
    this.compatibilityTable = Array(8).fill(null).map(() =>
      Array(8).fill(null).map(() =>
        Array(5).fill(null).map(() =>
          Array(5).fill(false)
        )
      )
    );

    // 规则：
    // 1. 交集兼容性：(exitCode & entryCode) != 0
    // 2. 模式一致性：exitPattern === entryPattern
    for (let exitCode = 0; exitCode < 8; exitCode++) {
      for (let entryCode = 0; entryCode < 8; entryCode++) {
        const hasIntersection = (exitCode & entryCode) !== 0;
        
        for (let exitPattern = 0; exitPattern < 5; exitPattern++) {
          for (let entryPattern = 0; entryPattern < 5; entryPattern++) {
            const patternMatch = exitPattern === entryPattern;
            
            this.compatibilityTable[exitCode][entryCode][exitPattern][entryPattern] = 
              hasIntersection && patternMatch;
          }
        }
      }
    }
  }

  /**
   * 建立索引以加速查询
   */
  private buildIndices(): void {
    // 按出口状态索引
    this.groupsByExitCode.clear();
    // 按入口状态索引
    this.groupsByEntryCode.clear();
    // 按出口模式索引
    this.groupsByExitPattern.clear();

    for (const group of this.validConnectionGroups) {
      // 出口索引
      if (!this.groupsByExitCode.has(group.exitCode)) {
        this.groupsByExitCode.set(group.exitCode, []);
      }
      this.groupsByExitCode.get(group.exitCode)!.push(group);

      // 入口索引
      if (!this.groupsByEntryCode.has(group.entryCode)) {
        this.groupsByEntryCode.set(group.entryCode, []);
      }
      this.groupsByEntryCode.get(group.entryCode)!.push(group);

      // 出口模式索引
      const exitKey = `${group.exitCode}-${group.exitPattern}`;
      if (!this.groupsByExitPattern.has(exitKey)) {
        this.groupsByExitPattern.set(exitKey, []);
      }
      this.groupsByExitPattern.get(exitKey)!.push(group);
    }
  }

  /**
   * 计算相等模式：从9位连接编码推导位置间的相等关系
   */
  private computeEqualityPattern(interfaceBits: boolean[], encoding: boolean[], isExit: boolean): EqualityPattern {
    // 使用并查集分析等价关系
    const unionFind = new UnionFind(3);
    
    if (isExit) {
      // 出口状态：分析左列3个位置的连接模式
      // 如果两个位置连接到右列的相同位置，它们就等价
      for (let fromRow1 = 0; fromRow1 < 3; fromRow1++) {
        for (let fromRow2 = fromRow1 + 1; fromRow2 < 3; fromRow2++) {
          // 检查fromRow1和fromRow2是否有相同的连接模式
          let hasSamePattern = true;
          for (let toRow = 0; toRow < 3; toRow++) {
            const bit1 = encoding[fromRow1 * 3 + toRow];
            const bit2 = encoding[fromRow2 * 3 + toRow];
            if (bit1 !== bit2) {
              hasSamePattern = false;
              break;
            }
          }
          if (hasSamePattern && interfaceBits[fromRow1] && interfaceBits[fromRow2]) {
            unionFind.union(fromRow1, fromRow2);
          }
        }
      }
    } else {
      // 入口状态：分析右列3个位置的连接模式
      // 如果两个位置接收来自左列的相同位置，它们就等价
      for (let toRow1 = 0; toRow1 < 3; toRow1++) {
        for (let toRow2 = toRow1 + 1; toRow2 < 3; toRow2++) {
          // 检查toRow1和toRow2是否有相同的连接模式
          let hasSamePattern = true;
          for (let fromRow = 0; fromRow < 3; fromRow++) {
            const bit1 = encoding[fromRow * 3 + toRow1];
            const bit2 = encoding[fromRow * 3 + toRow2];
            if (bit1 !== bit2) {
              hasSamePattern = false;
              break;
            }
          }
          if (hasSamePattern && interfaceBits[toRow1] && interfaceBits[toRow2]) {
            unionFind.union(toRow1, toRow2);
          }
        }
      }
    }

    // 分析等价类结构
    const activePositions = interfaceBits
      .map((active, index) => active ? index : -1)
      .filter(index => index >= 0);

    if (activePositions.length === 0) {
      return EqualityPattern.ALL_DIFFERENT;
    }

    if (activePositions.length === 1) {
      return EqualityPattern.ALL_DIFFERENT;
    }

    // 检查等价关系
    const equiv01 = activePositions.includes(0) && activePositions.includes(1) && 
                   unionFind.isConnected(0, 1);
    const equiv12 = activePositions.includes(1) && activePositions.includes(2) && 
                   unionFind.isConnected(1, 2);
    const equiv02 = activePositions.includes(0) && activePositions.includes(2) && 
                   unionFind.isConnected(0, 2);

    // 根据等价关系确定模式
    if (equiv01 && equiv12) {
      return EqualityPattern.ALL_SAME;       // 0=1=2
    } else if (equiv01 && !equiv12) {
      return EqualityPattern.FIRST_TWO;      // 0=1≠2
    } else if (!equiv01 && equiv12) {
      return EqualityPattern.LAST_TWO;       // 0≠1=2
    } else if (!equiv01 && !equiv12 && equiv02) {
      return EqualityPattern.FIRST_LAST;     // 0=2≠1
    } else {
      return EqualityPattern.ALL_DIFFERENT; // 0≠1≠2
    }
  }

  /**
   * 工具方法：数字转位数组
   */
  private numberToBits(num: number, length: number): boolean[] {
    const bits: boolean[] = [];
    for (let i = 0; i < length; i++) {
      bits.push((num & (1 << i)) !== 0);
    }
    return bits;
  }

  /**
   * 工具方法：位数组转数字
   */
  private bitsToNumber(bits: boolean[]): number {
    let num = 0;
    for (let i = 0; i < bits.length; i++) {
      if (bits[i]) {
        num |= (1 << i);
      }
    }
    return num;
  }

  /**
   * 快速查找兼容的下一组
   */
  public getCompatibleNextGroups(currentGroup: ConnectionGroupInterface): ConnectionGroupInterface[] {
    const compatibleGroups: ConnectionGroupInterface[] = [];

    // 遍历所有可能的入口状态和模式
    for (let entryCode = 1; entryCode < 8; entryCode++) {
      for (let entryPattern = 0; entryPattern < 5; entryPattern++) {
        // 4维查表检查兼容性
        if (this.compatibilityTable[currentGroup.exitCode][entryCode][currentGroup.exitPattern][entryPattern]) {
          const groups = this.groupsByEntryCode.get(entryCode) || [];
          
          // 进一步筛选匹配的模式
          const patternMatchedGroups = groups.filter(g => g.entryPattern === entryPattern);
          compatibleGroups.push(...patternMatchedGroups);
        }
      }
    }

    return compatibleGroups;
  }

  /**
   * 生成所有有效的4组序列
   */
  public generateAllValidSequences(): ConnectionGroupInterface[][] {
    const sequences: ConnectionGroupInterface[][] = [];
    const maxSequences = 100000; // 限制序列数量防止内存溢出

    const backtrack = (
      currentSequence: ConnectionGroupInterface[],
      level: number
    ): void => {
      if (sequences.length >= maxSequences) return;

      if (level === 4) {
        sequences.push([...currentSequence]);
        return;
      }

      const candidateGroups = level === 0 ?
        this.validConnectionGroups : // 第一个位置任选
        this.getCompatibleNextGroups(currentSequence[level - 1]); // 后续查表

      for (const group of candidateGroups) {
        if (sequences.length >= maxSequences) break;
        
        currentSequence.push(group);
        backtrack(currentSequence, level + 1);
        currentSequence.pop();
      }
    };

    console.log('开始生成有效序列...');
    backtrack([], 0);
    console.log(`生成了 ${sequences.length} 个有效序列`);

    return sequences;
  }

  /**
   * 序列转换为36位完整编码
   */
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

  /**
   * 打印统计信息
   */
  private printStatistics(): void {
    console.log('\n=== 关系编码统计 ===');
    console.log(`有效连接组数量: ${this.validConnectionGroups.length}`);

    // 统计每种接口状态的分布
    const entryDistribution: { [key: number]: number } = {};
    const exitDistribution: { [key: number]: number } = {};

    for (const group of this.validConnectionGroups) {
      entryDistribution[group.entryCode] = (entryDistribution[group.entryCode] || 0) + 1;
      exitDistribution[group.exitCode] = (exitDistribution[group.exitCode] || 0) + 1;
    }

    console.log('\n入口状态分布:');
    for (let i = 1; i < 8; i++) {
      if (entryDistribution[i] > 0) {
        console.log(`  ${i.toString(2).padStart(3, '0')}: ${entryDistribution[i]} 个组`);
      }
    }

    console.log('\n出口状态分布:');
    for (let i = 1; i < 8; i++) {
      if (exitDistribution[i] > 0) {
        console.log(`  ${i.toString(2).padStart(3, '0')}: ${exitDistribution[i]} 个组`);
      }
    }

    // 模式分布统计
    const patternDistribution: { [key: number]: number } = {};
    for (const group of this.validConnectionGroups) {
      patternDistribution[group.entryPattern] = (patternDistribution[group.entryPattern] || 0) + 1;
    }

    console.log('\n相等模式分布:');
    const patternNames = ['全不同', '全相同', '12相同', '23相同', '13相同'];
    for (let i = 0; i < 5; i++) {
      if (patternDistribution[i] > 0) {
        console.log(`  ${patternNames[i]}: ${patternDistribution[i]} 个组`);
      }
    }

    // 兼容性统计（简化显示）
    console.log('\n兼容性约束统计:');
    let totalCompatibilities = 0;
    let validCompatibilities = 0;

    for (let exitCode = 1; exitCode < 8; exitCode++) {
      for (let entryCode = 1; entryCode < 8; entryCode++) {
        for (let exitPattern = 0; exitPattern < 5; exitPattern++) {
          for (let entryPattern = 0; entryPattern < 5; entryPattern++) {
            totalCompatibilities++;
            if (this.compatibilityTable[exitCode][entryCode][exitPattern][entryPattern]) {
              validCompatibilities++;
            }
          }
        }
      }
    }

    console.log(`总兼容性组合: ${totalCompatibilities}`);
    console.log(`有效兼容性组合: ${validCompatibilities}`);
    console.log(`兼容性比例: ${(validCompatibilities / totalCompatibilities * 100).toFixed(1)}%`);

    // 估算搜索空间
    let totalChoices = 0;
    let validExitStates = 0;

    for (let exitCode = 1; exitCode < 8; exitCode++) {
      const groups = this.groupsByExitCode.get(exitCode) || [];
      if (groups.length > 0) {
        const sampleGroup = groups[0];
        const compatibleCount = this.getCompatibleNextGroups(sampleGroup).length;
        totalChoices += compatibleCount;
        validExitStates++;
      }
    }

    if (validExitStates > 0) {
      const avgChoices = totalChoices / validExitStates;
      const estimatedSpace = Math.pow(avgChoices, 4);
      console.log(`\n平均兼容选择数: ${avgChoices.toFixed(1)}`);
      console.log(`估算搜索空间: ${estimatedSpace.toFixed(0)}`);
      console.log(`压缩比: ${(687_000_000_000 / estimatedSpace).toFixed(0)}:1`);
    }
  }

  /**
   * 导出预计算数据
   */
  public exportPrecomputedData(): {
    validGroups: ConnectionGroupInterface[];
    compatibilityTable: boolean[][][][];
    statistics: any;
  } {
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

  /**
   * 获取有效连接组
   */
  public getValidConnectionGroups(): ConnectionGroupInterface[] {
    return this.validConnectionGroups;
  }

  /**
   * 获取兼容性表
   */
  public getCompatibilityTable(): boolean[][][][] {
    return this.compatibilityTable;
  }
}