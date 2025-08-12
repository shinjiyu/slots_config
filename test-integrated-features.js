/**
 * 集成功能测试：验证可视化工具中的signature显示和同组编码切换
 */

const testEncodingId = 4064; // 选择一个有多个同组编码的示例

async function testIntegratedFeatures() {
  console.log("🧪 开始测试集成功能\n");

  console.log(`📝 测试编码ID: ${testEncodingId}`);

  try {
    // 第一步：获取可视化数据
    console.log("🔍 步骤1: 获取可视化数据...");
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

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error);
    }

    console.log("✅ 成功获取可视化数据");

    // 验证基本信息
    console.log("\n📊 基本信息:");
    console.log(`   编码序号: ${data.encodingId}`);
    console.log(
      `   网格尺寸: ${data.visualization.gridWidth}×${data.visualization.gridHeight}`
    );
    console.log(`   连接数量: ${data.visualization.connectionCount}`);
    console.log(`   连通域数量: ${data.visualization.componentCount}`);

    // 验证signature信息
    if (data.signatureInfo) {
      console.log("\n🎯 Signature信息:");
      console.log(
        `   Signature: ${JSON.stringify(data.signatureInfo.signature)}`
      );
      console.log(`   数组索引: ${data.signatureInfo.arrayIndex}`);
      console.log(`   同组编码总数: ${data.signatureInfo.totalCount}`);
      console.log(
        `   前5个同组编码: ${data.signatureInfo.allEncodingIds
          .slice(0, 5)
          .join(", ")}`
      );

      // 第二步：测试同组编码查询
      if (data.signatureInfo.allEncodingIds.length > 1) {
        const otherEncodingId = data.signatureInfo.allEncodingIds.find(
          (id) => id !== testEncodingId
        );
        if (otherEncodingId) {
          console.log(`\n🔄 步骤2: 测试同组编码 ${otherEncodingId}...`);

          const otherResponse = await fetch(
            "http://localhost:3000/api/encoding-visualization",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ encodingId: otherEncodingId }),
            }
          );

          const otherData = await otherResponse.json();

          if (otherData.success && otherData.signatureInfo) {
            console.log("✅ 同组编码查询成功");
            console.log(
              `   确认相同的Signature: ${JSON.stringify(
                otherData.signatureInfo.signature
              )}`
            );

            // 验证signature是否相同
            const sameSignature =
              JSON.stringify(data.signatureInfo.signature) ===
              JSON.stringify(otherData.signatureInfo.signature);
            console.log(`   Signature匹配: ${sameSignature ? "✅" : "❌"}`);

            // 验证同组编码列表是否相同
            const sameGroup =
              data.signatureInfo.totalCount ===
              otherData.signatureInfo.totalCount;
            console.log(`   同组数量匹配: ${sameGroup ? "✅" : "❌"}`);
          } else {
            console.log("❌ 同组编码查询失败");
          }
        }
      }

      // 第三步：验证独立signature查询的一致性
      console.log(`\n🔍 步骤3: 验证独立signature查询一致性...`);
      const signatureResponse = await fetch(
        "http://localhost:3000/api/signature-search",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ encodingId: testEncodingId }),
        }
      );

      const signatureData = await signatureResponse.json();

      if (signatureData.success) {
        const consistentSignature =
          JSON.stringify(data.signatureInfo.signature) ===
          JSON.stringify(signatureData.signature);
        const consistentCount =
          data.signatureInfo.totalCount === signatureData.totalCount;

        console.log("✅ 独立signature查询成功");
        console.log(`   Signature一致性: ${consistentSignature ? "✅" : "❌"}`);
        console.log(`   数量一致性: ${consistentCount ? "✅" : "❌"}`);
      } else {
        console.log("❌ 独立signature查询失败");
      }
    } else {
      console.log("⚠️  未找到signature信息");
    }
  } catch (error) {
    console.log(`🚨 测试失败: ${error.message}`);
  }

  console.log("\n🏁 集成功能测试完成");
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
  console.log("🔗 可视化工具集成Signature功能测试\n");

  const serverRunning = await checkServer();
  if (serverRunning) {
    await testIntegratedFeatures();
  }
}

main().catch(console.error);
