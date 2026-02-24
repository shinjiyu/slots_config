#!/usr/bin/env node
/**
 * 实用算法入口：给定目标赔率，输出达到该赔率的 3×5 符号图案
 * 用法: npx tsx src/generatePatternForPayout.ts [目标赔率]
 * 示例: npx tsx src/generatePatternForPayout.ts 100
 */

import { generatePatternsForPayout } from './utils/TargetPayoutPatternGenerator';
import { DEFAULT_PAYLINES, DEFAULT_SYMBOLS } from './config/default';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function main(): void {
  const targetPayout = parseInt(process.argv[2] || '100', 10);
  if (isNaN(targetPayout) || targetPayout < 0) {
    console.log('用法: npx tsx src/generatePatternForPayout.ts <目标赔率>');
    console.log('示例: npx tsx src/generatePatternForPayout.ts 100');
    process.exit(1);
  }

  // 优先使用 default 配置（8 符号、9 条线），保证与 RelationEncoding 测试一致，易命中目标赔率
  let paylines = DEFAULT_PAYLINES;
  let symbols = DEFAULT_SYMBOLS;
  const useCustom = process.env.USE_CONFIG_FILES === '1';
  if (useCustom) {
    try {
      const paylinesPath = join(__dirname, 'config', 'paylines.json');
      const paylinesData = JSON.parse(readFileSync(paylinesPath, 'utf8'));
      if (Array.isArray(paylinesData)) {
        paylines = paylinesData;
      } else if (paylinesData.paylines) {
        paylines = paylinesData.paylines;
      }
    } catch {}
    try {
      const symbolsPath = join(__dirname, 'config', 'symbols_config.json');
      const symbolsData = JSON.parse(readFileSync(symbolsPath, 'utf8'));
      if (Array.isArray(symbolsData)) {
        symbols = symbolsData;
      }
    } catch {}
  }

  console.log(`目标赔率: ${targetPayout}`);
  console.log(`连线数: ${paylines.length}, 符号数: ${symbols.length}`);
  console.log('正在搜索并生成图案…\n');

  generatePatternsForPayout(paylines, symbols, targetPayout, {
    tolerance: 10,
    maxPatterns: 3,
    maxSearch: 5000,
  }).then((results) => {
    if (results.length === 0) {
      console.log('未找到满足目标赔率的图案，可尝试放宽容差或更换目标赔率。');
      process.exit(0);
      return;
    }
    console.log(`找到 ${results.length} 个图案:\n`);
    results.forEach((r, i) => {
      console.log(`--- 图案 ${i + 1} (总赔率 ${r.totalPayout}) ---`);
      r.pattern.forEach((row, rowIdx) => {
        console.log(`  行${rowIdx}: ${row.join(' ')}`);
      });
      console.log('');
    });
  }).catch((err) => {
    console.error('生成失败:', err);
    process.exit(1);
  });
}

main();
