/**
 * 调试连通域和连线检测不一致的问题
 */

const { RelationEncodingPaylineDetector } = require('./relation-encoding-payline-test.cjs');

class ConnectionDebugger extends RelationEncodingPaylineDetector {
    
    /**
     * 调试特定编码的连接问题
     */
    debugConnectionIssue(relationBits, encodingId) {
        console.log(`🔍 调试编码${encodingId}的连接问题`);
        console.log('='.repeat(50));
        
        // 1. 显示原始关系编码
        const encodingStr = relationBits.map(b => b ? '1' : '0').join('');
        console.log(`关系编码: ${encodingStr}`);
        console.log(`前36位详细: ${encodingStr.substring(0, 36)}`);
        
        // 2. 按连接组分析
        console.log('\n📊 按连接组分析:');
        for (let group = 0; group < 4; group++) {
            const start = group * 9;
            const groupBits = relationBits.slice(start, start + 9);
            const groupStr = groupBits.map(b => b ? '1' : '0').join('');
            console.log(`L${group + 1}组 (位${start}-${start + 8}): ${groupStr}`);
            
            // 分析每个连接
            for (let bit = 0; bit < 9; bit++) {
                if (groupBits[bit]) {
                    const fromRow = Math.floor(bit / 3);
                    const toRow = bit % 3;
                    console.log(`  位${start + bit}: (${group},${fromRow}) -> (${group + 1},${toRow})`);
                }
            }
        }
        
        // 3. 连通域分析
        console.log('\n🔗 连通域分析:');
        const components = this.performConnectedComponentAnalysis(relationBits);
        console.log(`连通域数量: ${components.length}`);
        
        for (const comp of components) {
            console.log(`连通域${comp.id}: ${comp.positions.map(p => `(${p.row},${p.col})`).join(', ')}`);
        }
        
        console.log('\n🎨 连通域可视化:');
        console.log(this.visualizeComponents(components));
        
        // 4. 连线检测分析
        console.log('\n🎯 连线检测分析:');
        let totalMatches = 0;
        
        for (const payline of this.paylines.slice(0, 5)) { // 只检查前5条连线
            const paylineBits = this.generatePaylineBitPattern(payline);
            const paylineBitsStr = paylineBits.map(b => b ? '1' : '0').join('');
            
            console.log(`\n连线${payline.id}: 位置 ${payline.positions}`);
            console.log(`连线位模式: ${paylineBitsStr.substring(0, 36)}`);
            
            // 检查每个长度
            for (let length = 5; length >= 2; length--) {
                const template = this.generateLengthTemplate(relationBits, length);
                const templateStr = template.map(b => b ? '1' : '0').join('');
                const matches = this.matchesRelationEncoding(template, paylineBits);
                
                console.log(`  ${length}连模板: ${templateStr.substring(0, (length-1)*9)} | 匹配: ${matches}`);
                
                if (matches) {
                    console.log(`  ✅ 找到${length}连匹配!`);
                    totalMatches++;
                    break;
                }
            }
        }
        
        console.log(`\n总匹配数: ${totalMatches}`);
        
        // 5. 详细位比较
        console.log('\n🔬 详细位比较 (连线1):');
        const payline1 = this.paylines[0];
        const payline1Bits = this.generatePaylineBitPattern(payline1);
        
        console.log('位索引 | 关系编码 | 连线模式 | 匹配');
        console.log('-'.repeat(40));
        for (let i = 0; i < 36; i++) {
            const relationBit = relationBits[i] ? '1' : '0';
            const paylineBit = payline1Bits[i] ? '1' : '0';
            const match = !payline1Bits[i] || relationBits[i] ? '✓' : '✗';
            console.log(`  ${i.toString().padStart(2)}   |    ${relationBit}     |    ${paylineBit}     | ${match}`);
        }
        
        return {
            components,
            totalMatches,
            hasConnections: components.some(c => c.size > 1)
        };
    }
}

// 测试第一个编码
const connectionDebugger = new ConnectionDebugger();

// 模拟第一个编码的数据
const encoding1 = "100000000000000000000000000000000000".split('').map(b => b === '1');

console.log('🚨 调试编码1的连接问题');
const result = connectionDebugger.debugConnectionIssue(encoding1, 1);

console.log('\n📋 总结:');
console.log(`- 有连通域: ${result.hasConnections}`);
console.log(`- 连线匹配: ${result.totalMatches > 0}`);
console.log(`- 问题诊断: ${result.hasConnections && result.totalMatches === 0 ? '连通域和连线检测逻辑不一致!' : '逻辑一致'}`);