/**
 * 增强连线匹配演示
 * 简洁版本，展示核心功能和结果
 */

const fs = require("fs");
const path = require("path");
const utils = require("./src/utils/relation-encoding-utils.cjs");

// 加载数据
const loader = require("./src/config/load-combinations.cjs");
const paylineData = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "src/config/payline-connections.json"),
    "utf8"
  )
);

/**
 * 执行完整的增强匹配分析
 */
function performFullAnalysis(combinationId) {
  // 1. 获取组合数据
  const combination = loader.getCombinationById(combinationId);
  const connectionGroups = loader.connectionGroups;

  // 2. 构建关系编码
  const relationEncoding = utils.buildRelationEncoding(
    combination.groups,
    connectionGroups
  );

  // 3. 执行连通域分析
  const coloringResult =
    utils.performConnectedComponentAnalysis(relationEncoding);

  // 4. 执行连线匹配
  const paylines = paylineData.paylineConnections;
  const matches = [];

  for (const payline of paylines) {
    const paylineBitPattern = utils.generatePaylineBitPattern(payline);

    if (utils.matchesRelationEncoding(relationEncoding, paylineBitPattern)) {
      const length = utils.detectConsecutiveLength(
        relationEncoding,
        paylineBitPattern
      );

      if (length >= 2) {
        const consecutivePositions = payline.positions.slice(0, length);
        const componentId = utils.findComponentForPositions(
          consecutivePositions,
          coloringResult.components
        );

        matches.push({
          paylineId: payline.lineId,
          lineName: payline.lineName,
          length,
          componentId,
        });
      }
    }
  }

  // 5. 标准化模式
  const pattern = utils.normalizeComponentPattern(matches);

  return {
    combination,
    relationEncoding,
    coloringResult,
    matches,
    pattern,
  };
}

/**
 * 美化显示结果
 */
function displayResult(result, index) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`测试案例 #${index}`);
  console.log(`${"=".repeat(60)}`);

  // 组合信息
  console.log("\n📦 组合信息:");
  console.log(`  ID: ${result.combination.id}`);
  console.log(`  连接组: [${result.combination.groups.join(", ")}]`);
  console.log(
    `  包含0组: ${
      result.combination.zeroCount > 0
        ? `是 (${result.combination.zeroCount}个)`
        : "否"
    }`
  );

  // 关系编码可视化
  console.log("\n🔢 关系编码:");
  console.log(`  ${utils.visualizeRelationEncoding(result.relationEncoding)}`);

  // 连通域分析
  console.log("\n🎨 连通域分析:");
  console.log(`  总连通域: ${result.coloringResult.totalComponents}`);
  console.log("  连通域网格:");
  const gridLines = utils
    .visualizeComponentGrid(result.coloringResult.componentGrid)
    .split("\n");
  gridLines.forEach((line) => console.log(`    ${line}`));

  // 统计信息
  const stats = result.coloringResult.statistics;
  console.log(`  单格域: ${stats.singleCellComponents}`);
  console.log(`  多格域: ${stats.multiCellComponents}`);
  console.log(`  最大域: ${stats.largestComponentSize}格`);

  // 连线匹配结果
  console.log("\n🎯 连线匹配:");
  if (result.matches.length === 0) {
    console.log("  ❌ 无匹配连线");
  } else {
    console.log(`  ✅ 匹配数: ${result.matches.length}`);
    console.log(`  模式ID: ${result.pattern.patternId}`);

    // 按长度分组显示
    const byLength = {};
    for (const match of result.matches) {
      if (!byLength[match.length]) byLength[match.length] = [];
      byLength[match.length].push(match);
    }

    for (const [length, matches] of Object.entries(byLength).sort(
      (a, b) => b[0] - a[0]
    )) {
      console.log(`  ${length}连匹配 (${matches.length}个):`);
      for (const match of matches.slice(0, 3)) {
        console.log(`    - ${match.lineName} (连通域${match.componentId})`);
      }
      if (matches.length > 3) {
        console.log(`    ... 还有${matches.length - 3}个`);
      }
    }
  }
}

/**
 * 主函数
 */
async function main() {
  console.log("=".repeat(60));
  console.log("增强连线匹配演示");
  console.log("结合连通域染色算法的智能连线检测");
  console.log("=".repeat(60));

  // 加载元数据
  const metadata = loader.loadMetadata();
  const index = loader.loadIndex();

  console.log(`\n📊 数据集信息:`);
  console.log(`  总组合数: ${index.totalCombinations.toLocaleString()}`);
  console.log(`  连接组数: ${loader.connectionGroups.length}`);
  console.log(`  连线数: ${paylineData.paylineConnections.length}`);

  // 随机选择测试案例
  const testCount = 5;
  const testCases = [];

  console.log(`\n🎲 随机选择 ${testCount} 个测试案例...`);

  for (let i = 0; i < testCount; i++) {
    const randomId = Math.floor(Math.random() * index.totalCombinations) + 1;
    testCases.push(randomId);
  }

  // 执行分析
  for (let i = 0; i < testCases.length; i++) {
    const result = performFullAnalysis(testCases[i]);
    displayResult(result, i + 1);
  }

  // 统计汇总
  console.log(`\n${"=".repeat(60)}`);
  console.log("测试完成！");
  console.log(`${"=".repeat(60)}`);

  // 展示算法优势
  console.log("\n🚀 算法优势:");
  console.log("  1. 连通域染色识别相同符号区域");
  console.log("  2. 模式标准化解决ID等价性问题");
  console.log("  3. 模板截断实现高效连续检测");
  console.log("  4. 位运算优化提升匹配速度");

  console.log("\n✨ 这个系统实现了文档中描述的:");
  console.log("  - 关系编码 → 连通域染色 → 连线匹配 → 模式标准化");
  console.log("  - 完整的数据处理流程，从390K组合到实时分析");
}

// 运行演示
if (require.main === module) {
  main().catch(console.error);
}
