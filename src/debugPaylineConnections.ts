#!/usr/bin/env node

/**
 * 调试连线连接组生成问题
 */

import { DEFAULT_PAYLINES } from './config/default';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function main(): void {
  console.log('🔍 调试连线连接组问题...\n');

  try {
    // 读取预计算数据
    const precomputedDataPath = join(__dirname, 'config', 'relation-data-light.json');
    const precomputedData = JSON.parse(readFileSync(precomputedDataPath, 'utf8'));
    
    console.log(`读取到 ${precomputedData.validGroups.length} 个有效连接组`);
    
    // 分析第一条连线 (直线)
    const firstPayline = DEFAULT_PAYLINES[0]; // 连线1: 中间行直线
    console.log('\n=== 分析第一条连线 ===');
    console.log('连线1位置:', firstPayline.positions);
    
    // 手动生成4个连接组
    for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
      const fromCol = groupIndex;
      const toCol = groupIndex + 1;
      const fromPos = firstPayline.positions[fromCol];
      const toPos = firstPayline.positions[toCol];
      
      console.log(`\nL${groupIndex + 1}: (${fromPos.row},${fromPos.col}) -> (${toPos.row},${toPos.col})`);
      
      // 生成连接编码
      const encoding = generateConnectionEncoding(fromPos, toPos);
      console.log(`连接编码: ${encoding.map(b => b ? '1' : '0').join('')}`);
      
      // 计算接口状态
      const { entryCode, exitCode } = calculateInterfaceStates(fromPos, toPos);
      console.log(`接口状态: 入口=${entryCode} 出口=${exitCode}`);
      
      // 检查是否在有效列表中
      const groupKey = `${entryCode}-${exitCode}-0-0`; // 单连线都是全不同模式
      console.log(`查找键: ${groupKey}`);
      
      const found = precomputedData.validGroups.find((g: any) => 
        g.entryCode === entryCode && 
        g.exitCode === exitCode && 
        g.entryPattern === 0 && 
        g.exitPattern === 0
      );
      
      console.log(`在有效列表中: ${found ? '✅' : '❌'}`);
      
      if (found) {
        console.log(`匹配的组: ID=${found.id}, encoding=${found.encoding.map((b: boolean) => b ? '1' : '0').join('')}`);
      }
    }
    
    // 分析有效连接组的特征
    console.log('\n=== 有效连接组特征分析 ===');
    
    const singleBitGroups = precomputedData.validGroups.filter((g: any) => {
      const bitCount = g.encoding.filter((b: boolean) => b).length;
      return bitCount === 1;
    });
    
    console.log(`单位连接组数量: ${singleBitGroups.length}`);
    
    if (singleBitGroups.length > 0) {
      console.log('单位连接组示例:');
      singleBitGroups.slice(0, 5).forEach((g: any, i: number) => {
        const bitIndex = g.encoding.findIndex((b: boolean) => b);
        const fromRow = Math.floor(bitIndex / 3);
        const toRow = bitIndex % 3;
        console.log(`  组${g.id}: ${fromRow}->${toRow}, 入口=${g.entryCode}, 出口=${g.exitCode}, 模式=${g.entryPattern}-${g.exitPattern}`);
      });
    }

  } catch (error) {
    console.error('❌ 调试失败:', error);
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

main();