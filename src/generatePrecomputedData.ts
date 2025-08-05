#!/usr/bin/env node

/**
 * 预计算数据生成脚本
 * 运行: npm run generate-data
 */

import { RelationEncodingTester } from './utils/RelationEncodingTester';
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function main(): void {
  console.log('🚀 开始生成关系编码预计算数据...\n');

  try {
    // 创建测试器并运行完整测试
    const tester = new RelationEncodingTester();
    
    // 运行完整测试
    tester.runFullTest();

    // 保存数据到文件
    const data = tester.savePrecomputedData();
    const outputPath = join(__dirname, 'config', 'precomputed-relation-data.json');
    
    writeFileSync(outputPath, JSON.stringify(data, null, 2));
    console.log(`\n✅ 预计算数据已保存到: ${outputPath}`);

    // 生成简化版数据（只包含必要信息）
    const lightData = {
      validGroups: data.validGroups.map(g => ({
        id: g.id,
        entryCode: g.entryCode,
        exitCode: g.exitCode,
        encoding: g.encoding
      })),
      compatibilityTable: data.compatibilityTable,
      statistics: data.statistics,
      timestamp: data.timestamp
    };

    const lightOutputPath = join(__dirname, 'config', 'relation-data-light.json');
    writeFileSync(lightOutputPath, JSON.stringify(lightData, null, 2));
    console.log(`✅ 轻量版数据已保存到: ${lightOutputPath}`);

    console.log('\n🎉 所有预计算完成!');

  } catch (error) {
    console.error('❌ 生成失败:', error);
    process.exit(1);
  }
}

// 直接运行
main();