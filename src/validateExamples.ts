#!/usr/bin/env node

/**
 * 验证几个具体的编码例子
 */

function main(): void {
  console.log('🔍 验证具体编码例子...\n');

  // 验证一些有效和无效的编码
  const examples = [
    { encoding: 0, desc: '全零连接' },
    { encoding: 1, desc: '只有左0->右0' },
    { encoding: 15, desc: '左0连接右0,1,2' },
    { encoding: 73, desc: '左0->右0, 左2->右0' },
    { encoding: 511, desc: '全连接' }
  ];

  for (const example of examples) {
    console.log(`=== 编码 ${example.encoding} (${example.desc}) ===`);
    
    const bits = numberToBits(example.encoding, 9);
    console.log(`9位表示: ${bits.map(b => b ? '1' : '0').join('')}`);
    
    // 显示连接矩阵
    console.log('连接矩阵:');
    console.log('  左\\右  0  1  2');
    for (let fromRow = 0; fromRow < 3; fromRow++) {
      const row = [];
      for (let toRow = 0; toRow < 3; toRow++) {
        const bitIndex = fromRow * 3 + toRow;
        row.push(bits[bitIndex] ? '1' : '0');
      }
      console.log(`    ${fromRow}    ${row.join('  ')}`);
    }
    
    // 计算接口状态
    const { entryBits, exitBits } = computeInterfaceStates(bits);
    console.log(`入口状态: ${entryBits.map(b => b ? '1' : '0').join('')}`);
    console.log(`出口状态: ${exitBits.map(b => b ? '1' : '0').join('')}`);
    
    // 检查传递性
    const isValid = isValidConnectionEncoding(bits);
    console.log(`传递性检查: ${isValid ? '✅ 有效' : '❌ 无效'}`);
    
    if (!isValid) {
      const conflict = findTransitivityConflict(bits);
      if (conflict) {
        console.log(`冲突原因: ${conflict}`);
      }
    }
    
    console.log('');
  }
}

// 工具函数
function numberToBits(num: number, length: number): boolean[] {
  const bits: boolean[] = [];
  for (let i = 0; i < length; i++) {
    bits.push((num & (1 << i)) !== 0);
  }
  return bits;
}

function computeInterfaceStates(encoding: boolean[]): {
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

function isValidConnectionEncoding(encoding: boolean[]): boolean {
  const unionFind = new UnionFind(6);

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

function findTransitivityConflict(encoding: boolean[]): string | null {
  const unionFind = new UnionFind(6);
  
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

main();