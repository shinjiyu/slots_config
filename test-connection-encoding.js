/**
 * 测试连接编码查询功能
 */

// 测试连接编码API
async function testConnectionEncodingAPI() {
  const testSignature = "[[0,0,4],[0,0,0],[0,0,0],[0,0,1]]";

  try {
    console.log("测试连接编码查询API...");
    console.log("测试signature:", testSignature);

    const response = await fetch(
      "http://localhost:3000/api/connection-encoding",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ signature: testSignature }),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    console.log("API响应:");
    console.log("- 成功:", data.success);
    console.log("- 找到:", data.found);
    console.log("- 消息:", data.message);

    if (data.found) {
      console.log("- 编码数量:", data.count);
      console.log("- 前10个编码:", data.encodings.slice(0, 10));

      if (data.statistics) {
        console.log("- 统计信息:");
        console.log("  - 最小编码:", data.statistics.min);
        console.log("  - 最大编码:", data.statistics.max);
        console.log("  - 编码范围:", data.statistics.range);
      }
    }

    console.log("✅ 连接编码查询测试通过!");
  } catch (error) {
    console.error("❌ 连接编码查询测试失败:", error.message);

    // 尝试检查服务器是否在运行
    try {
      const healthResponse = await fetch("http://localhost:3000/api/health");
      if (healthResponse.ok) {
        console.log("服务器正在运行，但连接编码API有问题");
      }
    } catch (healthError) {
      console.log("服务器可能没有启动，请先运行: npm run multiplier-server");
    }
  }
}

// 运行测试
testConnectionEncodingAPI();
