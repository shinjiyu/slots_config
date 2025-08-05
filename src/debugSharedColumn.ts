#!/usr/bin/env node

/**
 * 调试共享列的兼容性问题
 */

import { DEFAULT_PAYLINES } from './config/default';

function main(): void {
  console.log('🔍 调试共享列兼容性问题...\n');

  // 分析连线4 - 一条典型的对角线
  const line4 = DEFAULT_PAYLINES[3]; // 连线4
  console.log('=== 连线4分析 ===');
  console.log('位置序列:', line4.positions.map(p => `(${p.row},${p.col})`));
  
  console.log('\n=== 详细的连接组分析 ===');
  
  for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
    const fromPos = line4.positions[groupIndex];
    const toPos = line4.positions[groupIndex + 1];
    
    console.log(`\n--- L${groupIndex + 1}: 第${fromPos.col}列 → 第${toPos.col}列 ---`);
    console.log(`从位置: (${fromPos.row}, ${fromPos.col})`);
    console.log(`到位置: (${toPos.row}, ${toPos.col})`);
    
    // 我当前的算法
    const encoding = generateConnectionEncoding(fromPos, toPos);
    const { entryCode, exitCode } = calculateInterfaceStates(fromPos, toPos);
    
    console.log(`连接编码: ${encoding.map(b => b ? '1' : '0').join('')}`);
    console.log(`我的算法 - 入口状态: ${entryCode} (${toBinary(entryCode, 3)})`);
    console.log(`我的算法 - 出口状态: ${exitCode} (${toBinary(exitCode, 3)})`);
    
    // 正确的算法应该是什么？
    console.log('\n--- 正确的接口状态应该是 ---');
    
    // 出口状态：这个连接组从哪些行"出去"
    // 应该是：fromPos所在的行 = 这条连线在fromCol列的行位置
    const correctExitBits = [false, false, false];
    correctExitBits[fromPos.row] = true;
    const correctExitCode = bitsToNumber(correctExitBits);
    
    // 入口状态：这个连接组从哪些行"进入"  
    // 应该是：toPos所在的行 = 这条连线在toCol列的行位置
    const correctEntryBits = [false, false, false];
    correctEntryBits[toPos.row] = true;
    const correctEntryCode = bitsToNumber(correctEntryBits);
    
    console.log(`正确的出口状态: ${correctExitCode} (${toBinary(correctExitCode, 3)}) - 第${fromPos.col}列的第${fromPos.row}行`);
    console.log(`正确的入口状态: ${correctEntryCode} (${toBinary(correctEntryCode, 3)}) - 第${toPos.col}列的第${toPos.row}行`);
    
    // 检查我的算法是否正确
    const exitCorrect = exitCode === correctExitCode;
    const entryCorrect = entryCode === correctEntryCode;
    
    console.log(`出口状态正确: ${exitCorrect ? '✅' : '❌'}`);
    console.log(`入口状态正确: ${entryCorrect ? '✅' : '❌'}`);
  }
  
  console.log('\n=== 相邻连接组的共享列检查 ===');
  
  for (let i = 0; i < 3; i++) {
    const current = {
      fromPos: line4.positions[i],
      toPos: line4.positions[i + 1],
      groupIndex: i
    };
    
    const next = {
      fromPos: line4.positions[i + 1], 
      toPos: line4.positions[i + 2],
      groupIndex: i + 1
    };
    
    console.log(`\n--- L${i + 1} 与 L${i + 2} 的共享列 ---`);
    console.log(`共享列: 第${current.toPos.col}列 (= 第${next.fromPos.col}列)`);
    console.log(`L${i + 1}的出口行: ${current.toPos.row}`);
    console.log(`L${i + 2}的入口行: ${next.fromPos.row}`);
    
    // 关键问题：同一列的同一行，为什么会不匹配？
    const { exitCode: currentExit } = calculateInterfaceStates(current.fromPos, current.toPos);
    const { entryCode: nextEntry } = calculateInterfaceStates(next.fromPos, next.toPos);
    
    console.log(`L${i + 1}出口状态: ${currentExit} (${toBinary(currentExit, 3)})`);
    console.log(`L${i + 2}入口状态: ${nextEntry} (${toBinary(nextEntry, 3)})`);
    
    const intersection = currentExit & nextEntry;
    console.log(`交集: ${intersection} (${toBinary(intersection, 3)})`);
    console.log(`兼容: ${intersection !== 0 ? '✅' : '❌'}`);
    
    // 理论上，如果两个连接组共享同一列，且连线在该列的位置相同
    // 那么前一个的出口应该等于后一个的入口
    const shouldMatch = current.toPos.row === next.fromPos.row;
    console.log(`连线位置相同: ${shouldMatch ? '✅' : '❌'} (都在第${current.toPos.row}行)`);
    
    if (shouldMatch && intersection === 0) {
      console.log('🚨 发现逻辑错误：相同位置但兼容性检查失败！');
    }
  }
}

function generateConnectionEncoding(fromPos: any, toPos: any): boolean[] {
  const encoding = new Array(9).fill(false);
  const bitIndex = fromPos.row * 3 + toPos.row;
  encoding[bitIndex] = true;
  return encoding;
}

function calculateInterfaceStates(fromPos: any, toPos: any): {
  entryCode: number;
  exitCode: number;
} {
  const entryBits = [false, false, false];
  const exitBits = [false, false, false];
  
  entryBits[toPos.row] = true;
  exitBits[fromPos.row] = true;
  
  const entryCode = bitsToNumber(entryBits);
  const exitCode = bitsToNumber(exitBits);
  
  return { entryCode, exitCode };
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