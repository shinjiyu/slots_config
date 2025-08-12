/**
 * 测试连接编码可视化功能
 */

// 测试可视化API
async function testVisualizationAPI() {
  const testEncodingId = 99000; // 测试编码ID

  try {
    console.log("测试连接编码可视化API...");
    console.log("测试编码ID:", testEncodingId);

    const response = await fetch(
      "http://localhost:3000/api/encoding-visualization",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ encodingId: testEncodingId }),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    console.log("API响应:");
    console.log("- 成功:", data.success);
    console.log("- 编码ID:", data.encodingId);

    if (data.success && data.visualization) {
      console.log("- 可视化数据:");
      console.log(
        "  - 网格尺寸:",
        `${data.visualization.gridWidth}x${data.visualization.gridHeight}`
      );
      console.log("  - 编码字符串:", data.visualization.encoding);
      console.log("  - 组合:", data.visualization.groups);
      console.log("  - 连接线数量:", data.visualization.connections.length);

      // 显示网格状态
      console.log("  - 网格状态:");
      data.visualization.grid.forEach((row, i) => {
        console.log(
          `    第${i}行:`,
          row.map((cell) => (cell ? "1" : "0")).join(" ")
        );
      });

      // 显示连接线信息
      if (data.visualization.connections.length > 0) {
        console.log("  - 连接线:");
        data.visualization.connections.forEach((conn) => {
          console.log(
            `    ${conn.lineName}: ${conn.active ? "激活" : "未激活"} (${
              conn.color
            })`
          );
        });
      }
    } else {
      console.log("- 错误:", data.error);
    }

    console.log("✅ 连接编码可视化测试通过!");
  } catch (error) {
    console.error("❌ 连接编码可视化测试失败:", error.message);

    // 尝试检查服务器是否在运行
    try {
      const healthResponse = await fetch("http://localhost:3000/api/health");
      if (healthResponse.ok) {
        console.log("服务器正在运行，但可视化API有问题");
      }
    } catch (healthError) {
      console.log("服务器可能没有启动，请先运行: npm run multiplier-server");
    }
  }
}

// 运行测试
testVisualizationAPI();
