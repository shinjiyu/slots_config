/**
 * 连通域染色测试运行器
 * 支持使用load-combinations.cjs加载器脚本进行测试
 */

import { createRequire } from "module";
import ColoringTest from "./coloring-test.js";
const require = createRequire(import.meta.url);
const combinationsLoader = require("../config/load-combinations.cjs");

// 配置参数
const CONFIG = {
  // 测试案例数量
  testCount: 8,

  // 是否显示详细输出
  verbose: true,

  // 是否使用组合加载器
  useLoader: true,
};

/**
 * 使用组合加载器分析数据集
 * @returns {Object} 数据集分析结果
 */
function analyzeWithLoader() {
  console.log("📊 使用组合加载器分析数据集...");

  try {
    // 加载元数据
    combinationsLoader.loadMetadata();
    const stats = combinationsLoader.getStats();

    console.log(`总组合数: ${stats.totalCombinations}`);
    console.log(
      `非零组合数: ${stats.nonZeroCombinations} (${(
        (stats.nonZeroCombinations / stats.totalCombinations) *
        100
      ).toFixed(2)}%)`
    );
    console.log(
      `零组合数: ${stats.zeroGroupCombinations} (${(
        (stats.zeroGroupCombinations / stats.totalCombinations) *
        100
      ).toFixed(2)}%)`
    );

    // 获取一部分组合用于分析
    const sampleSize = stats.totalCombinations;
    console.log(`\n分析样本: ${sampleSize} 组合`);
    const combinations = combinationsLoader.getCombinationsRange(0, sampleSize);

    // 分析第一组的分布
    const group1Stats = combinations.reduce((acc, c) => {
      if (c.groups && c.groups.length > 0) {
        acc[c.groups[0]] = (acc[c.groups[0]] || 0) + 1;
      }
      return acc;
    }, {});

    console.log("\n第一组分布 (样本):");
    Object.entries(group1Stats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .forEach(([groupId, count]) => {
        console.log(
          `  组 ${groupId}: ${count} 次 (${(
            (count / combinations.length) *
            100
          ).toFixed(2)}%)`
        );
      });

    // 分析组合长度分布
    const lengthStats = combinations.reduce((acc, c) => {
      const len = c.groups ? c.groups.length : 0;
      acc[len] = (acc[len] || 0) + 1;
      return acc;
    }, {});

    console.log("\n组合长度分布 (样本):");
    Object.entries(lengthStats)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .forEach(([length, count]) => {
        console.log(
          `  长度 ${length}: ${count} 次 (${(
            (count / combinations.length) *
            100
          ).toFixed(2)}%)`
        );
      });

    // 返回分析结果和连接组信息
    return {
      stats,
      combinations,
      connectionGroups: combinationsLoader.connectionGroups,
      paylines: combinationsLoader.paylines,
    };
  } catch (error) {
    console.error("❌ 数据集分析失败:", error.message);
    throw error;
  }
}

async function runColoringTest() {
  console.log("🚀 启动连通域染色算法测试");
  console.log("=".repeat(60));
  console.log(`🔢 测试数量: ${CONFIG.testCount}`);
  console.log(`📝 详细模式: ${CONFIG.verbose ? "开启" : "关闭"}`);
  console.log(`🔄 使用组合加载器: ${CONFIG.useLoader ? "是" : "否"}`);
  console.log();

  try {
    // 如果使用组合加载器，先进行分析
    let loaderAnalysis = null;
    if (CONFIG.useLoader) {
      loaderAnalysis = analyzeWithLoader();
      console.log("=".repeat(60));
    }

    // 创建测试实例
    const test = new ColoringTest();

    // 执行测试
    if (CONFIG.useLoader && loaderAnalysis) {
      // 使用组合加载器进行测试
      await test.runTestWithLoader(loaderAnalysis, CONFIG.testCount);
      //await test.runTestWithLoader(loaderAnalysis, 1);
    } else {
      // 使用原有方式进行测试
      //await test.runTest(CONFIG.testCount);
    }

    console.log("\n✅ 测试执行成功！");
  } catch (error) {
    console.error("\n❌ 测试执行失败:", error.message);
    if (CONFIG.verbose) {
      console.error("错误详情:", error.stack);
    }
    throw error;
  }
}

// 直接执行测试
runColoringTest()
  .then(() => {
    console.log("\n🎉 所有测试完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 程序异常退出");
    process.exit(1);
  });
