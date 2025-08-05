#!/usr/bin/env node

/**
 * 修复接口状态计算逻辑
 */

function main(): void {
  console.log('🔧 修复接口状态计算逻辑...\n');

  // 重新理解接口状态的含义
  console.log('=== 接口状态的正确含义 ===');
  console.log('出口状态：该连接组在"出口列"的哪些行是活跃的');
  console.log('入口状态：该连接组在"入口列"的哪些行是活跃的');
  console.log('');
  
  // 以连线4为例重新计算
  const line4Positions = [
    { row: 0, col: 0 },
    { row: 1, col: 1 },
    { row: 2, col: 2 },
    { row: 1, col: 3 },
    { row: 0, col: 4 }
  ];
  
  console.log('连线4位置:', line4Positions.map(p => `(${p.row},${p.col})`));
  console.log('');
  
  for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
    const fromPos = line4Positions[groupIndex];
    const toPos = line4Positions[groupIndex + 1];
    
    console.log(`--- L${groupIndex + 1}: 第${fromPos.col}列 → 第${toPos.col}列 ---`);
    
    // 正确的逻辑：
    // 出口状态 = toPos所在的行（因为连线在"出口列"即toPos.col列的活跃行）
    // 入口状态 = fromPos所在的行（因为连线在"入口列"即fromPos.col列的活跃行）
    // 
    // 等等，这还是不对...
    
    console.log('重新思考：');
    console.log(`这个连接组处理从第${fromPos.col}列到第${toPos.col}列的连接`);
    console.log(`在第${fromPos.col}列，连线位于第${fromPos.row}行`);
    console.log(`在第${toPos.col}列，连线位于第${toPos.row}行`);
    console.log('');
    
    // 更正确的理解：
    // 对于连接组Li:
    // - 入口状态：描述Li在其"入口列"(第i列)的活跃行  
    // - 出口状态：描述Li在其"出口列"(第i+1列)的活跃行
    
    const correctEntryBits = [false, false, false];
    const correctExitBits = [false, false, false];
    
    correctEntryBits[fromPos.row] = true; // 入口列的活跃行
    correctExitBits[toPos.row] = true;    // 出口列的活跃行
    
    const correctEntryCode = bitsToNumber(correctEntryBits);
    const correctExitCode = bitsToNumber(correctExitBits);
    
    console.log(`正确的入口状态: ${correctEntryCode} (${toBinary(correctEntryCode, 3)}) - 第${fromPos.col}列第${fromPos.row}行`);
    console.log(`正确的出口状态: ${correctExitCode} (${toBinary(correctExitCode, 3)}) - 第${toPos.col}列第${toPos.row}行`);
    console.log('');
  }
  
  console.log('=== 相邻连接组兼容性验证 ===');
  
  for (let i = 0; i < 3; i++) {
    const currentFromPos = line4Positions[i];
    const currentToPos = line4Positions[i + 1];
    const nextFromPos = line4Positions[i + 1];
    const nextToPos = line4Positions[i + 2];
    
    console.log(`L${i + 1} 与 L${i + 2} 的兼容性:`);
    
    // L(i+1)的出口状态：在第(i+1)列的活跃行
    const currentExitBits = [false, false, false];
    currentExitBits[currentToPos.row] = true;
    const currentExitCode = bitsToNumber(currentExitBits);
    
    // L(i+2)的入口状态：在第(i+1)列的活跃行  
    const nextEntryBits = [false, false, false];
    nextEntryBits[nextFromPos.row] = true;
    const nextEntryCode = bitsToNumber(nextEntryBits);
    
    console.log(`  L${i + 1}出口状态: ${currentExitCode} (第${currentToPos.col}列第${currentToPos.row}行)`);
    console.log(`  L${i + 2}入口状态: ${nextEntryCode} (第${nextFromPos.col}列第${nextFromPos.row}行)`);
    
    // 关键检查：由于currentToPos.col === nextFromPos.col && currentToPos.row === nextFromPos.row
    // 所以currentExitCode应该等于nextEntryCode
    const shouldEqual = (currentToPos.col === nextFromPos.col) && (currentToPos.row === nextFromPos.row);
    const actualEqual = currentExitCode === nextEntryCode;
    
    console.log(`  应该相等: ${shouldEqual}`);
    console.log(`  实际相等: ${actualEqual}`);
    console.log(`  兼容性: ${actualEqual ? '✅' : '❌'}`);
    console.log('');
  }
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

function toBinary(num: number, length: number): string {
  return num.toString(2).padStart(length, '0');
}

main();