#!/usr/bin/env node

/**
 * 倍率搜索器演示脚本
 * 快速启动和测试倍率搜索功能
 */

import { MultiplierSearchEngine } from "./multiplier-search-engine.js";

async function runDemo() {
  console.log("🎰 倍率搜索器演示");
  console.log("=".repeat(50));

  const searchEngine = new MultiplierSearchEngine();

  try {
    console.log("\n📊 正在初始化搜索引擎...");
    const startTime = Date.now();

    await searchEngine.initialize();

    const initTime = Date.now() - startTime;
    console.log(`✅ 初始化完成，耗时: ${initTime}ms`);

    // 测试获取倍率范围
    console.log("\n📈 获取倍率范围信息...");
    const range = await searchEngine.getMultiplierRange();
    console.log(`倍率范围: ${range.min} ~ ${range.max}`);
    console.log(`不同值数量: ${range.count}`);
    console.log(`示例值: ${range.sample.slice(0, 5).join(", ")}...`);

    // 测试单倍率搜索 - 使用示例值中的第一个
    const testMultiplier = range.sample[0];
    console.log(`\n🔍 测试搜索倍率: ${testMultiplier}`);

    const searchStart = Date.now();
    const results = await searchEngine.searchByMultiplier(
      testMultiplier,
      (progress) => {
        if (progress.percentage % 25 === 0) {
          console.log(`   搜索进度: ${progress.percentage}%`);
        }
      }
    );

    const searchTime = Date.now() - searchStart;
    console.log(`✅ 搜索完成，耗时: ${searchTime}ms`);
    console.log(`📋 找到 ${results.length} 个匹配的signatures`);

    if (results.length > 0) {
      const firstResult = results[0];
      console.log("\n📄 第一个结果示例:");
      console.log(`   Signature: ${firstResult.signature.substring(0, 50)}...`);
      console.log(`   解决方案数量: ${firstResult.solutionCount}`);
      console.log(
        `   矩阵维度: ${firstResult.matrix.length}x${firstResult.matrix[0].length}`
      );
    }

    // 测试批量搜索 - 使用示例值中的前3个
    const testMultipliers = range.sample.slice(0, 3);
    console.log(`\n📊 测试批量搜索倍率: ${testMultipliers.join(", ")}`);

    const batchStart = Date.now();
    const batchResults = await searchEngine.batchSearchByMultipliers(
      testMultipliers,
      (progress) => {
        if (progress.percentage % 50 === 0) {
          console.log(
            `   批量搜索进度: ${progress.percentage}% (当前: ${progress.currentMultiplier})`
          );
        }
      }
    );

    const batchTime = Date.now() - batchStart;
    console.log(`✅ 批量搜索完成，耗时: ${batchTime}ms`);

    let totalResults = 0;
    for (const multiplier of testMultipliers) {
      const count = batchResults[multiplier]
        ? batchResults[multiplier].length
        : 0;
      console.log(`   倍率 ${multiplier}: ${count} 个结果`);
      totalResults += count;
    }
    console.log(`📋 总计找到 ${totalResults} 个signatures`);

    // 导出测试结果
    console.log("\n💾 导出测试结果...");
    const exportPath = searchEngine.exportResults(
      {
        demo: true,
        timestamp: new Date().toISOString(),
        singleSearch: {
          multiplier: testMultiplier,
          results: results,
          count: results.length,
        },
        batchSearch: {
          multipliers: testMultipliers,
          results: batchResults,
          totalCount: totalResults,
        },
        performance: {
          initTime: initTime,
          singleSearchTime: searchTime,
          batchSearchTime: batchTime,
        },
      },
      "demo-test-results.json"
    );

    console.log(`✅ 结果已导出到: ${exportPath}`);

    console.log("\n🎉 演示完成！");
    console.log("\n📝 使用说明:");
    console.log("1. 启动服务器: npm run multiplier-server");
    console.log("2. 访问网页: http://localhost:3000");
    console.log("3. 输入倍率进行搜索");
  } catch (error) {
    console.error("\n❌ 演示过程中出现错误:", error.message);
    console.error("详细错误:", error);

    console.log("\n🔧 故障排除建议:");
    console.log("1. 确保所有数据文件存在");
    console.log("2. 检查文件路径是否正确");
    console.log("3. 验证数据文件格式是否正确");
    console.log("4. 确保有足够的内存可用");

    process.exit(1);
  }
}

// 如果直接运行此脚本
if (import.meta.url === `file://${process.argv[1]}`) {
  runDemo().catch(console.error);
}

export { runDemo };
