/**
 * 连通域染色测试运行器
 * 直接指定测试文件和测试数量，无需用户输入
 */

import ColoringTest from './coloring-test.js';

// 配置参数
const CONFIG = {
  // 测试数据文件路径（相对于当前文件）
  dataFile: '../config/slot-combinations.json',
  
  // 测试案例数量
  testCount: 8,
  
  // 是否显示详细输出
  verbose: true
};

async function runColoringTest() {
  console.log('🚀 启动连通域染色算法测试');
  console.log('=' .repeat(60));
  console.log(`📁 数据文件: ${CONFIG.dataFile}`);
  console.log(`🔢 测试数量: ${CONFIG.testCount}`);
  console.log(`📝 详细模式: ${CONFIG.verbose ? '开启' : '关闭'}`);
  console.log();

  try {
    // 创建测试实例
    const test = new ColoringTest();
    
    // 执行测试
    await test.runTest(CONFIG.testCount);
    
    console.log('\n✅ 测试执行成功！');
    
  } catch (error) {
    console.error('\n❌ 测试执行失败:', error.message);
    if (CONFIG.verbose) {
      console.error('错误详情:', error.stack);
    }
    throw error;
  }
}

// 直接执行测试
runColoringTest()
  .then(() => {
    console.log('\n🎉 所有测试完成！');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 程序异常退出');
    process.exit(1);
  });