/**
 * 测试可视化工具中的signature显示功能
 */

const testCases = [
  {
    name: "测试案例1",
    encodingId: 1097,
    description: "经典连接编码序号，验证signature显示",
  },
  {
    name: "测试案例2",
    encodingId: 4064,
    description: "多编码signature组",
  },
  {
    name: "测试案例3",
    encodingId: 5870,
    description: "大型signature组",
  },
];

async function testVisualizerSignature() {
  console.log("🧪 开始测试可视化工具中的signature显示功能\n");

  for (const testCase of testCases) {
    console.log(`📝 ${testCase.name}: ${testCase.description}`);
    console.log(`   连接编码序号: ${testCase.encodingId}`);

    try {
      const response = await fetch(
        "http://localhost:3000/api/encoding-visualization",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ encodingId: testCase.encodingId }),
        }
      );

      const data = await response.json();

      if (data.success) {
        console.log(`   ✅ 成功生成可视化`);

        if (data.signatureInfo) {
          console.log(
            `   📊 Signature: ${JSON.stringify(data.signatureInfo.signature)}`
          );
          console.log(`   🔢 数组索引: ${data.signatureInfo.arrayIndex}`);
          console.log(
            `   🔗 同组编码数量: ${data.signatureInfo.totalCount} 个`
          );
          console.log(
            `   📋 部分同组编码: ${data.signatureInfo.allEncodingIds
              .slice(0, 5)
              .join(", ")}${
              data.signatureInfo.allEncodingIds.length > 5 ? "..." : ""
            }`
          );
        } else {
          console.log(`   ⚠️  未找到signature信息`);
        }

        console.log(`   🎨 连通域数量: ${data.visualization.componentCount}`);
        console.log(`   🔗 连接数量: ${data.visualization.connectionCount}`);
      } else {
        console.log(`   ❌ ${data.error}`);
      }
    } catch (error) {
      console.log(`   🚨 请求失败: ${error.message}`);
    }

    console.log("");
  }

  console.log("🏁 测试完成");
}

// 检查服务器是否运行
async function checkServer() {
  try {
    const response = await fetch("http://localhost:3000/api/health");
    if (response.ok) {
      console.log("✅ 服务器运行正常，开始测试\n");
      return true;
    }
  } catch (error) {
    console.log("❌ 服务器未运行或无法连接");
    console.log("请先运行: npm run multiplier-server\n");
    return false;
  }
}

// 主函数
async function main() {
  console.log("🔍 可视化工具Signature显示功能测试\n");

  const serverRunning = await checkServer();
  if (serverRunning) {
    await testVisualizerSignature();
  }
}

main().catch(console.error);
