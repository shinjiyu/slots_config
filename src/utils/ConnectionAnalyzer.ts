import { RelationEncodingGenerator } from './RelationEncoding';

/**
 * 连接分析器 - 详细分析512个组合的过滤情况
 */
export class ConnectionAnalyzer {
  
  /**
   * 详细分析每个过滤步骤
   */
  public static analyzeFilteringSteps(): void {
    console.log('=== 512个9位编码的详细过滤分析 ===\n');
    
    let step1Valid = 0;  // 通过传递性检查
    let step2Valid = 0;  // 通过空接口过滤  
    let step3Valid = 0;  // 通过相等模式计算
    
    const step1Details: number[] = [];
    const step2Details: number[] = [];
    const step3Details: number[] = [];
    
    // 重新实现核心验证逻辑进行分析
    for (let encoding = 0; encoding < 512; encoding++) {
      const bits = this.numberToBits(encoding, 9);
      
      // 步骤1: 传递性约束检查
      if (this.isValidConnectionEncoding(bits)) {
        step1Valid++;
        step1Details.push(encoding);
        
        // 步骤2: 计算接口状态
        const { entryBits, exitBits } = this.computeInterfaceStates(bits);
        const entryCode = this.bitsToNumber(entryBits);
        const exitCode = this.bitsToNumber(exitBits);
        
        // 步骤2: 空接口过滤
        if (entryCode > 0 && exitCode > 0) {
          step2Valid++;
          step2Details.push(encoding);
          
          // 步骤3: 相等模式计算（简化版，不涉及复杂逻辑）
          try {
            step3Valid++;
            step3Details.push(encoding);
          } catch (error) {
            // 相等模式计算失败
          }
        }
      }
    }
    
    console.log(`步骤0: 总组合数: 512`);
    console.log(`步骤1: 传递性约束过滤后: ${step1Valid} (过滤掉 ${512 - step1Valid} 个, ${((512 - step1Valid) / 512 * 100).toFixed(1)}%)`);
    console.log(`步骤2: 空接口过滤后: ${step2Valid} (过滤掉 ${step1Valid - step2Valid} 个, ${((step1Valid - step2Valid) / step1Valid * 100).toFixed(1)}%)`);
    console.log(`步骤3: 最终有效组合: ${step3Valid} (过滤掉 ${step2Valid - step3Valid} 个, ${((step2Valid - step3Valid) / step2Valid * 100).toFixed(1)}%)`);
    
    console.log(`\n总过滤率: ${((512 - step3Valid) / 512 * 100).toFixed(1)}%`);
    
    // 分析无效编码的模式
    this.analyzeInvalidPatterns();
  }
  
  /**
   * 分析无效编码的具体模式
   */
  private static analyzeInvalidPatterns(): void {
    console.log('\n=== 无效编码模式分析 ===');
    
    const invalidReasons: { [key: string]: number } = {
      '传递性冲突': 0,
      '全零连接': 0,
      '只有入口无出口': 0,
      '只有出口无入口': 0,
      '相等模式异常': 0
    };
    
    for (let encoding = 0; encoding < 512; encoding++) {
      const bits = this.numberToBits(encoding, 9);
      
      // 检查是否全零
      if (bits.every(b => !b)) {
        invalidReasons['全零连接']++;
        continue;
      }
      
      // 检查传递性
      if (!this.isValidConnectionEncoding(bits)) {
        invalidReasons['传递性冲突']++;
        continue;
      }
      
      // 检查接口状态
      const { entryBits, exitBits } = this.computeInterfaceStates(bits);
      const entryCode = this.bitsToNumber(entryBits);
      const exitCode = this.bitsToNumber(exitBits);
      
      if (entryCode === 0 && exitCode > 0) {
        invalidReasons['只有出口无入口']++;
      } else if (entryCode > 0 && exitCode === 0) {
        invalidReasons['只有入口无出口']++;
      } else if (entryCode === 0 && exitCode === 0) {
        invalidReasons['全零连接']++;
      }
    }
    
    console.log('无效原因分布:');
    for (const [reason, count] of Object.entries(invalidReasons)) {
      if (count > 0) {
        console.log(`  ${reason}: ${count} 个 (${(count / 512 * 100).toFixed(1)}%)`);
      }
    }
  }
  
  /**
   * 分析具体的传递性冲突例子
   */
  public static analyzeTransitivityConflicts(): void {
    console.log('\n=== 传递性冲突具体例子 ===');
    
    let conflictCount = 0;
    const examples: string[] = [];
    
    for (let encoding = 0; encoding < 512 && examples.length < 5; encoding++) {
      const bits = this.numberToBits(encoding, 9);
      
      if (!this.isValidConnectionEncoding(bits)) {
        conflictCount++;
        
        // 找出具体的冲突
        const conflict = this.findTransitivityConflict(bits);
        if (conflict && examples.length < 5) {
          examples.push(`编码 ${encoding} (${bits.map(b => b ? '1' : '0').join('')}): ${conflict}`);
        }
      }
    }
    
    console.log(`总传递性冲突数: ${conflictCount}`);
    console.log('\n冲突例子:');
    examples.forEach(example => console.log(`  ${example}`));
  }
  
  /**
   * 查找传递性冲突的具体描述
   */
  private static findTransitivityConflict(encoding: boolean[]): string | null {
    const unionFind = new ConnectionAnalyzer.UnionFind(6);
    
    // 根据连接编码建立等价关系
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        if (encoding[bitIndex]) {
          unionFind.union(fromRow, toRow + 3);
        }
      }
    }
    
    // 检查是否与编码一致
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        const shouldBeConnected = unionFind.isConnected(fromRow, toRow + 3);
        const actuallyConnected = encoding[bitIndex];
        
        if (shouldBeConnected !== actuallyConnected) {
          if (shouldBeConnected && !actuallyConnected) {
            return `应该连接但未连接: 左${fromRow} -> 右${toRow}`;
          } else {
            return `不应连接但已连接: 左${fromRow} -> 右${toRow}`;
          }
        }
      }
    }
    
    return null;
  }
  
  /**
   * 并查集实现（复制）
   */
  private static UnionFind = class {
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
   * 工具方法
   */
  private static numberToBits(num: number, length: number): boolean[] {
    const bits: boolean[] = [];
    for (let i = 0; i < length; i++) {
      bits.push((num & (1 << i)) !== 0);
    }
    return bits;
  }
  
  private static bitsToNumber(bits: boolean[]): number {
    let num = 0;
    for (let i = 0; i < bits.length; i++) {
      if (bits[i]) {
        num |= (1 << i);
      }
    }
    return num;
  }
  
  private static isValidConnectionEncoding(encoding: boolean[]): boolean {
    const unionFind = new ConnectionAnalyzer.UnionFind(6);

    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        if (encoding[bitIndex]) {
          unionFind.union(fromRow, toRow + 3);
        }
      }
    }

    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        const shouldBeConnected = unionFind.isConnected(fromRow, toRow + 3);
        const actuallyConnected = encoding[bitIndex];

        if (shouldBeConnected !== actuallyConnected) {
          return false;
        }
      }
    }

    return true;
  }
  
  private static computeInterfaceStates(encoding: boolean[]): {
    entryBits: boolean[3];
    exitBits: boolean[3];
  } {
    const entryBits = [false, false, false];
    const exitBits = [false, false, false];

    for (let fromRow = 0; fromRow < 3; fromRow++) {
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;

        if (encoding[bitIndex]) {
          exitBits[fromRow] = true;
          entryBits[toRow] = true;
        }
      }
    }

    return { entryBits, exitBits };
  }
}