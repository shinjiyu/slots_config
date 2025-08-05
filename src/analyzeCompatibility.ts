#!/usr/bin/env node

/**
 * 分析连接组兼容性问题
 */

import { DEFAULT_PAYLINES } from './config/default';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function main(): void {
  console.log('🔍 分析连接组兼容性问题...\n');

  try {
    // 分析一条无效的连线
    const line4 = DEFAULT_PAYLINES[3]; // 连线4 (第一条无效的)
    console.log('=== 分析连线4的兼容性问题 ===');
    console.log('连线4位置:', line4.positions);
    
    const connectionGroups = [];
    
    // 生成4个连接组
    for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
      const fromPos = line4.positions[groupIndex];
      const toPos = line4.positions[groupIndex + 1];
      
      const encoding = generateConnectionEncoding(fromPos, toPos);
      const { entryCode, exitCode } = calculateInterfaceStates(fromPos, toPos);
      
      const group = {
        groupIndex,
        fromPos,
        toPos,
        encoding,
        entryCode,
        exitCode,
        entryPattern: 0, // 单连线都是全不同
        exitPattern: 0
      };
      
      connectionGroups.push(group);
      
      console.log(`\nL${groupIndex + 1}: (${fromPos.row},${fromPos.col}) -> (${toPos.row},${toPos.col})`);
      console.log(`  连接编码: ${encoding.map(b => b ? '1' : '0').join('')}`);
      console.log(`  接口状态: 入口=${entryCode} 出口=${exitCode}`);
    }
    
    // 检查兼容性链
    console.log('\n=== 兼容性链检查 ===');
    for (let i = 0; i < connectionGroups.length - 1; i++) {
      const current = connectionGroups[i];
      const next = connectionGroups[i + 1];
      
      console.log(`\nL${i + 1} -> L${i + 2}:`);
      console.log(`  当前出口: ${current.exitCode} (${toBinary(current.exitCode, 3)})`);
      console.log(`  下一入口: ${next.entryCode} (${toBinary(next.entryCode, 3)})`);
      
      // 交集检查
      const intersection = current.exitCode & next.entryCode;
      const hasIntersection = intersection !== 0;
      console.log(`  交集: ${intersection} (${toBinary(intersection, 3)}) - ${hasIntersection ? '✅' : '❌'}`);
      
      // 模式检查
      const patternMatch = current.exitPattern === next.entryPattern;
      console.log(`  模式匹配: ${current.exitPattern} === ${next.entryPattern} - ${patternMatch ? '✅' : '❌'}`);
      
      const compatible = hasIntersection && patternMatch;
      console.log(`  兼容性: ${compatible ? '✅ 兼容' : '❌ 不兼容'}`);
    }
    
    // 分析有效连线的特征
    console.log('\n=== 有效连线特征分析 ===');
    const validLines = [1, 2, 3, 10, 11, 24, 25]; // 根据之前的结果
    
    for (const lineId of validLines.slice(0, 3)) {
      const line = DEFAULT_PAYLINES[lineId - 1];
      console.log(`\n连线${lineId} (有效):`);
      console.log('位置:', line.positions.map(p => `(${p.row},${p.col})`).join(' -> '));
      
      // 检查是否是直线
      const isHorizontal = line.positions.every(p => p.row === line.positions[0].row);
      console.log(`类型: ${isHorizontal ? '水平直线' : '其他模式'}`);
    }

  } catch (error) {
    console.error('❌ 分析失败:', error);
    process.exit(1);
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