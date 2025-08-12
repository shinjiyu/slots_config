/**
 * 测试简化API
 */

const BASE_URL = "http://localhost:3001";

async function testSimpleAPI() {
  try {
    console.log("🧪 测试signature赔率计算API");

    const testSignature = "[[0,0,4],[0,0,0],[0,0,0],[0,0,1]]";
    console.log(`测试signature: ${testSignature}`);

    const response = await fetch(`${BASE_URL}/api/signature-payouts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ signature: testSignature }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      console.log("✅ 赔率计算成功!");
      console.log(`📈 Signature: ${data.data.signature}`);
      console.log(`🎯 可能赔率数量: ${data.data.payoutCount}`);
      console.log(
        `📊 赔率范围: ${data.data.minPayout} - ${data.data.maxPayout}`
      );
      console.log(
        `🎲 前10个可能赔率: ${data.data.possiblePayouts
          .slice(0, 10)
          .join(", ")}`
      );

      if (data.data.sampleDetails && data.data.sampleDetails.length > 0) {
        console.log(
          `📋 示例详情 (编码ID ${data.data.sampleDetails[0].encodingId}):`
        );
        console.log(`   赔率: ${data.data.sampleDetails[0].totalPayout}`);
        console.log(
          `   符号分配: ${JSON.stringify(
            data.data.sampleDetails[0].allocation
          )}`
        );
      }

      console.log("🎉 测试成功!");
    } else {
      console.log("❌ 赔率计算失败:", data.error);
    }
  } catch (error) {
    console.error("❌ 测试失败:", error.message);
  }
}

testSimpleAPI();
