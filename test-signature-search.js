/**
 * 测试signature反查功能
 */

const testCases = [
  {
    name: "测试案例1",
    encodingId: 1097,
    description: "经典连接编码序号",
  },
  {
    name: "测试案例2",
    encodingId: 4064,
    description: "另一个连接编码序号",
  },
  {
    name: "测试案例3",
    encodingId: 5870,
    description: "第三个连接编码序号",
  },
  {
    name: "测试案例4",
    encodingId: 515534,
    description: "大编码序号",
  },
  {
    name: "不存在的编码",
    encodingId: 999999999,
    description: "应该返回未找到",
  },
];

async function testSignatureSearch() {
  console.log("🧪 开始测试连接编码查询signature功能\n");

  for (const testCase of testCases) {
    console.log(`📝 ${testCase.name}: ${testCase.description}`);
    console.log(`   连接编码序号: ${testCase.encodingId}`);

    try {
      const response = await fetch(
        "http://localhost:3000/api/signature-search",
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
        console.log(`   ✅ 成功找到signature`);
        console.log(`   📊 Signature: ${JSON.stringify(data.signature)}`);
        console.log(`   🔢 数组索引: ${data.arrayIndex}`);
        console.log(`   🔗 同组编码数量: ${data.totalCount} 个`);
        console.log(
          `   📋 部分同组编码: ${data.allEncodingIds.slice(0, 5).join(", ")}${
            data.allEncodingIds.length > 5 ? "..." : ""
          }`
        );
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
  console.log("🔍 连接编码查询Signature功能测试\n");

  const serverRunning = await checkServer();
  if (serverRunning) {
    await testSignatureSearch();
  }
}

main().catch(console.error);
