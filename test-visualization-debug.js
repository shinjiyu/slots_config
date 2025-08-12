const MultiplierSearchEngine = require("./multiplier-search-engine.js");

async function testVisualization() {
  try {
    console.log("🚀 开始测试可视化数据生成...");

    const searchEngine = new MultiplierSearchEngine();
    await searchEngine.initialize();

    console.log("✅ 搜索引擎初始化完成");

    // 测试一个简单的编码ID
    const testEncodingId = 1;
    const testPayout = 3;

    console.log(`🎯 测试编码ID: ${testEncodingId}, 目标赔率: ${testPayout}`);

    const result = await searchEngine.getSymbolAllocationForPayout(
      testEncodingId,
      testPayout
    );

    console.log("\n📊 完整结果对象:");
    console.log(JSON.stringify(result, null, 2));

    console.log("\n🔍 关键字段检查:");
    console.log("visualization:", result.visualization);
    console.log("visualization.success:", result.visualization?.success);
    console.log("visualization.data:", result.visualization?.data);

    if (result.visualization && result.visualization.data) {
      console.log("\n🎨 可视化数据结构:");
      console.log("grid:", result.visualization.data.grid);
      console.log(
        "connectedComponents:",
        result.visualization.data.connectedComponents
      );

      if (result.visualization.data.connectedComponents) {
        console.log(
          "positionToComponent keys:",
          Object.keys(
            result.visualization.data.connectedComponents.positionToComponent
          )
        );
        console.log(
          "componentColors:",
          result.visualization.data.connectedComponents.componentColors
        );
      }
    }

    console.log("\n✅ 测试完成");
  } catch (error) {
    console.error("❌ 测试失败:", error);
  }
}

testVisualization();
