#!/usr/bin/env node
/**
 * 预计算数据生成脚本 (资源项目)
 * 运行: npm run generate-data
 */
import { RelationEncodingTester } from './utils/RelationEncodingTester';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function main(): void {
  console.log('🚀 [resource] 开始生成关系编码预计算数据...\n');
  try {
    const tester = new RelationEncodingTester();
    tester.runFullTest();

    const data: any = tester.savePrecomputedData();
    const configDir = join(__dirname, 'config');
    mkdirSync(configDir, { recursive: true });

    const outputPath = join(configDir, 'precomputed-relation-data.json');
    writeFileSync(outputPath, JSON.stringify(data, null, 2));
    console.log(`\n✅ [resource] 预计算数据已保存到: ${outputPath}`);

    const lightData = {
      validGroups: data.validGroups.map((g: any) => ({
        id: g.id,
        entryCode: g.entryCode,
        exitCode: g.exitCode,
        encoding: g.encoding
      })),
      compatibilityTable: data.compatibilityTable,
      statistics: data.statistics,
      timestamp: data.timestamp
    };
    const lightOutputPath = join(configDir, 'relation-data-light.json');
    writeFileSync(lightOutputPath, JSON.stringify(lightData, null, 2));
    console.log(`✅ [resource] 轻量版数据已保存到: ${lightOutputPath}`);

    console.log('\n🎉 [resource] 所有预计算完成!');
  } catch (error) {
    console.error('❌ [resource] 生成失败:', error);
    process.exit(1);
  }
}

main();
