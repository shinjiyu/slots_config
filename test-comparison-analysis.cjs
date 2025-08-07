/**
 * 简化测试：对比连通域分析前后的连线检测结果
 */

const { RelationEncodingPaylineDetector } = require('./relation-encoding-payline-test.cjs');

const detector = new RelationEncodingPaylineDetector();

// 测试单个编码的对比分析
console.log('🧪 连通域分析前后对比测试');
console.log('='.repeat(50));

// 使用第一个编码进行测试
const encoding1 = "100000000000000000000000000000000000".split('').map(b => b === '1');

console.log('测试编码: 100000000000000000000000000000000000');
console.log('');

const analysis = detector.analyzeRelationEncodingWithComponents(encoding1);

console.log('\n📋 最终结果总结:');
console.log(`连通域数量: ${analysis.components.length}`);
console.log(`连通域分析前匹配数: ${Object.values(analysis.beforeAnalysis.consecutiveCounts).reduce((a, b) => a + b, 0)}`);
console.log(`连通域分析后匹配数: ${Object.values(analysis.consecutiveCounts).reduce((a, b) => a + b, 0)}`);
console.log(`结果一致性: ${analysis.comparison.isConsistent ? '✅ 一致' : '❌ 不一致'}`);

if (!analysis.comparison.isConsistent) {
    console.log('\n差异详情:');
    for (const diff of analysis.comparison.differences) {
        console.log(`  ${diff.type}: ${diff.before} -> ${diff.after} (差异: ${diff.difference})`);
    }
}

console.log('\n🎨 连通域可视化:');
console.log(detector.visualizeComponents(analysis.components));