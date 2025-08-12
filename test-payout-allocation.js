/**
 * 测试赔率计算和符号分配功能
 * 验证新增的API端点和完整功能流程
 */

const BASE_URL = "http://localhost:3000";

async function testPayoutAllocation() {
  console.log("🧪 开始测试赔率计算和符号分配功能");
  console.log("=".repeat(60));

  try {
    // 测试1: 测试signature赔率计算
    console.log("\n📊 测试1: 计算signature的所有可能赔率");
    console.log("-".repeat(40));

    const testSignature = "[[0,0,18],[0,0,8],[0,0,2],[0,0,1]]";
    console.log(`测试signature: ${testSignature}`);

    const payoutResponse = await fetch(`${BASE_URL}/api/signature-payouts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ signature: testSignature }),
    });

    const payoutData = await payoutResponse.json();

    if (payoutResponse.ok && payoutData.success) {
      console.log("✅ 赔率计算成功!");
      console.log(`📈 Signature: ${payoutData.data.signature}`);
      console.log(`🎯 可能赔率数量: ${payoutData.data.payoutCount}`);
      console.log(
        `📊 赔率范围: ${payoutData.data.minPayout} - ${payoutData.data.maxPayout}`
      );
      console.log(
        `🎲 前10个可能赔率: ${payoutData.data.possiblePayouts
          .slice(0, 10)
          .join(", ")}`
      );

      if (
        payoutData.data.sampleDetails &&
        payoutData.data.sampleDetails.length > 0
      ) {
        console.log(
          `📋 示例详情 (编码ID ${payoutData.data.sampleDetails[0].encodingId}):`
        );
        console.log(`   赔率: ${payoutData.data.sampleDetails[0].totalPayout}`);
        console.log(
          `   符号分配: ${JSON.stringify(
            payoutData.data.sampleDetails[0].allocation
          )}`
        );
      }
    } else {
      console.log("❌ 赔率计算失败:", payoutData.error);
      return false;
    }

    // 测试2: 测试符号分配
    console.log("\n🎰 测试2: 获取特定赔率的符号分配");
    console.log("-".repeat(40));

    const testEncodingId = 1097; // 使用一个已知的编码ID
    const targetPayout = payoutData.data.possiblePayouts[0]; // 使用第一个可能的赔率

    console.log(`测试编码ID: ${testEncodingId}`);
    console.log(`目标赔率: ${targetPayout}`);

    const allocationResponse = await fetch(
      `${BASE_URL}/api/symbol-allocation`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          encodingId: testEncodingId,
          targetPayout: targetPayout,
        }),
      }
    );

    const allocationData = await allocationResponse.json();

    if (allocationResponse.ok && allocationData.success) {
      console.log("✅ 符号分配成功!");
      console.log(`🎯 编码ID: ${allocationData.data.encodingId}`);
      console.log(`🎪 目标赔率: ${allocationData.data.targetPayout}`);
      console.log(`🎊 实际赔率: ${allocationData.data.actualPayout}`);
      console.log(`📊 偏差: ${allocationData.data.deviation}`);
      console.log(
        `🎰 符号分配: ${JSON.stringify(allocationData.data.symbolAllocation)}`
      );

      console.log(`\n🔍 连通域详情:`);
      allocationData.data.componentDetails.forEach((detail) => {
        console.log(`   连通域 ${detail.componentId}: ${detail.symbol}`);
        console.log(
          `     匹配详情: ${detail.matches
            .map((m) => `线${m.lineId}(${m.length}连,赔率${m.payout})`)
            .join(", ")}`
        );
        console.log(`     赔率贡献: ${detail.totalPayout}`);
      });
    } else {
      console.log("❌ 符号分配失败:", allocationData.error);
      return false;
    }

    // 测试3: 测试完整的可视化流程
    console.log("\n🎨 测试3: 测试完整的可视化API");
    console.log("-".repeat(40));

    const visualResponse = await fetch(
      `${BASE_URL}/api/encoding-visualization`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ encodingId: testEncodingId }),
      }
    );

    const visualData = await visualResponse.json();

    if (visualResponse.ok && visualData.success) {
      console.log("✅ 可视化生成成功!");
      console.log(`🎯 编码ID: ${visualData.encodingId}`);
      console.log(`🎨 网格尺寸: ${visualData.visualization.gridSize}`);
      console.log(`🔗 连接数: ${visualData.visualization.connections.length}`);
      console.log(
        `🌈 连通域数: ${visualData.visualization.connectedComponents.length}`
      );

      if (visualData.signatureInfo) {
        console.log(
          `📝 Signature: ${JSON.stringify(visualData.signatureInfo.signature)}`
        );
        console.log(`🔢 数组索引: ${visualData.signatureInfo.arrayIndex}`);
        console.log(`👥 同组编码数: ${visualData.signatureInfo.totalCount}`);
      }
    } else {
      console.log("❌ 可视化生成失败:", visualData.error);
      return false;
    }

    // 测试4: 测试边界情况
    console.log("\n⚠️  测试4: 测试边界情况");
    console.log("-".repeat(40));

    // 测试无效signature
    const invalidSignatureResponse = await fetch(
      `${BASE_URL}/api/signature-payouts`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ signature: "invalid_signature" }),
      }
    );

    const invalidSignatureData = await invalidSignatureResponse.json();

    if (!invalidSignatureResponse.ok) {
      console.log("✅ 正确处理无效signature:", invalidSignatureData.error);
    } else {
      console.log("⚠️ 应该拒绝无效signature");
    }

    // 测试无效编码ID
    const invalidEncodingResponse = await fetch(
      `${BASE_URL}/api/symbol-allocation`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          encodingId: 999999999,
          targetPayout: 100,
        }),
      }
    );

    const invalidEncodingData = await invalidEncodingResponse.json();

    if (!invalidEncodingResponse.ok) {
      console.log("✅ 正确处理无效编码ID:", invalidEncodingData.error);
    } else {
      console.log("⚠️ 应该拒绝无效编码ID");
    }

    console.log("\n🎉 所有测试完成!");
    console.log("=".repeat(60));
    return true;
  } catch (error) {
    console.error("❌ 测试过程中出现错误:", error.message);
    return false;
  }
}

// 执行测试
testPayoutAllocation()
  .then((success) => {
    if (success) {
      console.log("✅ 所有测试通过!");
      process.exit(0);
    } else {
      console.log("❌ 测试失败!");
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error("❌ 测试执行失败:", error);
    process.exit(1);
  });
