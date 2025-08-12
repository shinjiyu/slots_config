/**
 * 服务器测试脚本
 * 验证所有 API 端点是否正常工作
 */

async function testServer() {
  const baseURL = "http://localhost:3000";

  console.log("🧪 开始测试服务器...\n");

  try {
    // 测试健康检查
    console.log("1. 测试健康检查...");
    const healthResponse = await fetch(`${baseURL}/api/health`);
    const health = await healthResponse.json();
    console.log(
      `   ✅ 健康检查: ${health.status}, 初始化: ${health.initialized}\n`
    );

    if (!health.initialized) {
      console.log("⚠️  服务器尚未初始化完成，等待一段时间...");
      return;
    }

    // 测试倍率范围
    console.log("2. 测试倍率范围...");
    const rangeResponse = await fetch(`${baseURL}/api/multiplier-range`);
    const rangeData = await rangeResponse.json();

    if (rangeData.success) {
      const range = rangeData.range;
      console.log(`   ✅ 倍率范围: ${range.min} ~ ${range.max}`);
      console.log(`   📊 不同值数量: ${range.count}`);
      console.log(`   📋 示例值: ${range.sample.slice(0, 5).join(", ")}...\n`);

      // 测试单倍率搜索
      const testMultiplier = range.sample[0];
      console.log(`3. 测试单倍率搜索 (${testMultiplier})...`);

      const searchResponse = await fetch(`${baseURL}/api/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ multiplier: testMultiplier }),
      });

      const searchData = await searchResponse.json();
      if (searchData.success) {
        console.log(
          `   ✅ 找到 ${searchData.count} 个结果，耗时: ${searchData.duration}ms\n`
        );

        // 测试批量搜索（只测试2个值避免过长时间）
        const testMultipliers = range.sample.slice(0, 2);
        console.log(`4. 测试批量搜索 (${testMultipliers.join(", ")})...`);

        const batchResponse = await fetch(`${baseURL}/api/batch-search`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ multipliers: testMultipliers }),
        });

        const batchData = await batchResponse.json();
        if (batchData.success) {
          let totalResults = 0;
          for (const multiplier of testMultipliers) {
            const count = batchData.results[multiplier]
              ? batchData.results[multiplier].length
              : 0;
            totalResults += count;
          }
          console.log(
            `   ✅ 批量搜索完成，总计 ${totalResults} 个结果，耗时: ${batchData.duration}ms\n`
          );

          // 测试导出功能
          console.log("5. 测试导出功能...");
          const exportResponse = await fetch(`${baseURL}/api/export`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              results: { test: "data" },
              filename: "test-export.json",
            }),
          });

          const exportData = await exportResponse.json();
          if (exportData.success) {
            console.log(`   ✅ 导出成功: ${exportData.filePath}\n`);
          } else {
            console.log(`   ❌ 导出失败: ${exportData.error}\n`);
          }
        } else {
          console.log(`   ❌ 批量搜索失败: ${batchData.error}\n`);
        }
      } else {
        console.log(`   ❌ 单倍率搜索失败: ${searchData.error}\n`);
      }
    } else {
      console.log(`   ❌ 获取倍率范围失败: ${rangeData.error}\n`);
    }

    console.log("🎉 服务器测试完成！");
    console.log("\n📝 现在你可以：");
    console.log("1. 访问 http://localhost:3000 使用网页界面");
    console.log("2. 或直接使用 API 进行搜索");
  } catch (error) {
    console.error("❌ 测试过程中出现错误:", error.message);
    console.log("\n🔧 请检查：");
    console.log("1. 服务器是否正在运行 (npm run multiplier-server)");
    console.log("2. 端口 3000 是否被占用");
    console.log("3. 数据文件是否完整");
  }
}

// 运行测试
testServer();
