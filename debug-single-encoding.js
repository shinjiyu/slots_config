/**
 * 调试单个编码ID的处理过程
 */

import { MultiplierSearchEngine } from "./multiplier-search-engine.js";

async function debugSingleEncoding() {
  const engine = new MultiplierSearchEngine();
  await engine.initialize();

  const testEncodingId = 1; // 使用编码ID 1

  console.log(`🔍 调试编码ID: ${testEncodingId}`);

  try {
    // 1. 构建测试案例
    console.log("1. 构建测试案例...");
    const testCase = await engine.buildTestCaseFromEncodingId(testEncodingId);
    console.log("测试案例:", testCase ? "✅ 成功" : "❌ 失败");

    if (!testCase) {
      console.log("❌ 无法构建测试案例");
      return;
    }

    // 2. 运行连线检测
    console.log("2. 运行连线检测...");
    const detectionResult = engine.coloringTest.testSingleCase(
      testCase,
      engine.paylineConnections.paylineConnections, // 使用正确的数组
      0,
      true // 详细输出
    );

    console.log("连线检测结果:");
    console.log("- 有效性:", detectionResult.valid ? "✅ 有效" : "❌ 无效");
    console.log("- 匹配结果:", detectionResult.matchResult);

    if (!detectionResult.valid || !detectionResult.matchResult) {
      console.log("❌ 连线检测失败");
      return;
    }

    // 3. 生成符号分配
    console.log("3. 生成符号分配...");
    const symbolAllocations = engine.generateAllSymbolAllocations(
      detectionResult.matchResult
    );
    console.log(`生成了 ${symbolAllocations.length} 种符号分配`);

    if (symbolAllocations.length > 0) {
      console.log("前3种分配:");
      symbolAllocations.slice(0, 3).forEach((allocation, idx) => {
        console.log(
          `  分配${idx + 1}: 赔率=${
            allocation.totalPayout
          }, 符号=${JSON.stringify(allocation.symbols)}`
        );
      });
    }
  } catch (error) {
    console.error("❌ 调试过程中出错:", error);
  }
}

debugSingleEncoding();
