/**
 * 测试连接编码可视化工具
 */

async function testVisualizerTool() {
  const testCases = [
    1097, // 基础测试
    1126, // 另一个测试
    4064, // 复杂编码
    99999, // 可能不存在的编码
    0, // 边界测试
  ];

  console.log("🎯 测试连接编码可视化工具...\n");

  for (const encodingId of testCases) {
    try {
      console.log(`📊 测试编码ID: ${encodingId}`);

      const response = await fetch(
        "http://localhost:3000/api/encoding-visualization",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ encodingId }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        console.log(`✅ 成功生成可视化:`);
        console.log(
          `   - 网格尺寸: ${data.visualization.gridWidth}x${data.visualization.gridHeight}`
        );
        console.log(`   - 连接数量: ${data.visualization.connectionCount}`);
        console.log(`   - 连线数量: ${data.visualization.paylineCount}`);

        if (data.visualization.encoding) {
          const encoding = data.visualization.encoding;
          const activeCount = encoding.split("1").length - 1;
          console.log(`   - 编码长度: ${encoding.length}位`);
          console.log(`   - 激活位数: ${activeCount}个`);
        }

        // 显示前几个连接
        if (
          data.visualization.connections &&
          data.visualization.connections.length > 0
        ) {
          console.log(`   - 连接示例:`);
          data.visualization.connections.slice(0, 3).forEach((conn, idx) => {
            console.log(
              `     ${idx + 1}. (${conn.from.row},${conn.from.col}) → (${
                conn.to.row
              },${conn.to.col})`
            );
          });
        }
      } else {
        console.log(`❌ 生成失败: ${data.error || data.message}`);
      }
    } catch (error) {
      console.log(`❌ 请求失败: ${error.message}`);
    }

    console.log(""); // 空行分隔
  }

  console.log(
    "🎉 测试完成！可在浏览器中访问: http://localhost:3000/visualizer"
  );
}

// 运行测试
testVisualizerTool().catch(console.error);
