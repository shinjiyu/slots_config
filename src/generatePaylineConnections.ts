#!/usr/bin/env node

/**
 * 生成40条连线的连接组描述
 */

import { PaylineConnectionGenerator } from './utils/PaylineConnectionGenerator';
import { writeFileSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function main(): void {
  console.log('🚀 开始生成40条连线的连接组描述...\n');

  try {
    // 读取预计算的有效连接组数据
    const precomputedDataPath = join(__dirname, 'config', 'relation-data-light.json');
    const precomputedData = JSON.parse(readFileSync(precomputedDataPath, 'utf8'));
    
    console.log(`读取到 ${precomputedData.validGroups.length} 个有效连接组`);

    // 创建连线连接组生成器
    const generator = new PaylineConnectionGenerator(precomputedData.validGroups);
    
    // 生成连线连接组数据
    const paylineData = generator.exportPaylineConnections();
    
    // 保存数据到文件
    const outputPath = join(__dirname, 'config', 'payline-connections.json');
    writeFileSync(outputPath, JSON.stringify(paylineData, null, 2));
    console.log(`\n✅ 连线连接组数据已保存到: ${outputPath}`);

    // 生成简化版数据
    const lightData = {
      paylineConnections: paylineData.paylineConnections.map((p: any) => ({
        lineId: p.lineId,
        positions: p.positions,
        connectionGroups: p.connectionGroups.map((g: any) => ({
          groupIndex: g.groupIndex,
          entryCode: g.entryCode,
          exitCode: g.exitCode,
          entryPattern: g.entryPattern,
          exitPattern: g.exitPattern
        })),
        isValid: p.isValid
      })),
      statistics: paylineData.statistics,
      timestamp: paylineData.timestamp
    };

    const lightOutputPath = join(__dirname, 'config', 'payline-connections-light.json');
    writeFileSync(lightOutputPath, JSON.stringify(lightData, null, 2));
    console.log(`✅ 轻量版数据已保存到: ${lightOutputPath}`);

    console.log('\n🎉 连线连接组生成完成!');

  } catch (error) {
    console.error('❌ 生成失败:', error);
    process.exit(1);
  }
}

// 直接运行
main();