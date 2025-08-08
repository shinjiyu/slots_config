/**
 * 运行增强的连续检测测试
 */

import EnhancedConsecutiveTest from './enhanced-consecutive-test.js';

// 创建测试实例
const test = new EnhancedConsecutiveTest();

// 指定测试数量
const testCount = process.argv[2] ? parseInt(process.argv[2]) : 10;

// 运行测试
console.log(`🚀 开始运行增强的连续检测测试，测试数量: ${testCount}`);

test.runTest(testCount)
  .then(() => {
    console.log('\n🎉 测试完成！');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 测试失败:', error.message);
    process.exit(1);
  });