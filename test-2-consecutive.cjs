/**
 * 专门测试2连检测逻辑
 */

const { RelationEncodingPaylineDetector } = require('./relation-encoding-payline-test.cjs');

class TwoConsecutiveTest {
    constructor() {
        this.detector = new RelationEncodingPaylineDetector();
    }

    /**
     * 创建一个明确的2连关系编码
     * 2连意味着：第1列=第2列，但第2列≠第3列
     * 所以只在L1组有连接，L2、L3、L4组都没有连接
     */
    create2ConsecutiveEncoding() {
        const encoding = new Array(36).fill(false);
        
        // L1组：第1列到第2列的连接（中间行）
        encoding[4] = true; // bit4 = row1 * 3 + row1 = 1*3+1 = 4
        
        // L2、L3、L4组都保持false，表示后续列不相同
        
        return encoding;
    }

    /**
     * 创建一个明确的3连关系编码
     */
    create3ConsecutiveEncoding() {
        const encoding = new Array(36).fill(false);
        
        // L1组（位0-8）：第1列到第2列
        encoding[4] = true; // 中间行到中间行
        
        // L2组（位9-17）：第2列到第3列  
        encoding[9 + 4] = true; // 中间行到中间行
        
        return encoding;
    }

    /**
     * 测试连线位模式生成
     */
    testPaylineBitPatternGeneration() {
        console.log('🔍 测试连线位模式生成');
        console.log('========================\n');
        
        // 测试第一条连线（通常是中间行直线）
        const firstPayline = this.detector.paylines[0];
        console.log(`连线1位置: [${firstPayline.positions.join(', ')}]`);
        
        // 转换为行列坐标
        const coords = firstPayline.positions.map(pos => ({
            row: Math.floor(pos / 5),
            col: pos % 5,
            pos: pos
        }));
        
        console.log('坐标序列:');
        coords.forEach((coord, i) => {
            console.log(`  位置${i}: (${coord.row}, ${coord.col}) = ${coord.pos}`);
        });
        
        // 生成位模式
        const bitPattern = this.detector.generatePaylineBitPattern(firstPayline);
        
        console.log('\n36位模式:');
        for (let group = 0; group < 4; group++) {
            const groupBits = bitPattern.slice(group * 9, (group + 1) * 9);
            const groupStr = groupBits.map(b => b ? '1' : '0').join('');
            console.log(`  L${group + 1}组 (位${group * 9}-${group * 9 + 8}): ${groupStr}`);
            
            // 分析这个组的连接
            for (let i = 0; i < 9; i++) {
                if (groupBits[i]) {
                    const fromRow = Math.floor(i / 3);
                    const toRow = i % 3;
                    console.log(`    位${group * 9 + i}: 行${fromRow} -> 行${toRow}`);
                }
            }
        }
    }

    /**
     * 测试2连检测
     */
    test2ConsecutiveDetection() {
        console.log('\n🎯 测试2连检测');
        console.log('================\n');
        
        // 创建2连编码
        const encoding2 = this.create2ConsecutiveEncoding();
        console.log('2连编码:', encoding2.map(b => b ? '1' : '0').join(''));
        
        // 分析这个编码
        const result2 = this.detector.analyzeRelationEncoding(encoding2);
        console.log('2连分析结果:', result2);
        
        // 创建3连编码
        const encoding3 = this.create3ConsecutiveEncoding();
        console.log('\n3连编码:', encoding3.map(b => b ? '1' : '0').join(''));
        
        // 分析这个编码
        const result3 = this.detector.analyzeRelationEncoding(encoding3);
        console.log('3连分析结果:', result3);
    }

    /**
     * 详细测试单个连线的检测过程
     */
    testSinglePaylineDetection() {
        console.log('\n🔬 详细测试单个连线检测');
        console.log('==========================\n');
        
        const encoding2 = this.create2ConsecutiveEncoding();
        const firstPayline = this.detector.paylines[0];
        
        console.log(`测试连线: ${firstPayline.id}`);
        console.log(`连线位置: [${firstPayline.positions.join(', ')}]`);
        
        // 生成连线位模式
        const paylineBits = this.detector.generatePaylineBitPattern(firstPayline);
        console.log('连线位模式:', paylineBits.map(b => b ? '1' : '0').join(''));
        
        // 检查是否匹配
        const matches = this.detector.matchesRelationEncoding(encoding2, paylineBits);
        console.log('是否匹配关系编码:', matches);
        
        if (matches) {
            // 检测连续长度
            const length = this.detector.detectConsecutiveLength(encoding2, firstPayline);
            console.log('检测到的连续长度:', length);
            
            // 详细显示模板检测过程
            console.log('\n模板检测过程:');
            for (let len = 5; len >= 2; len--) {
                const template = this.detector.generateLengthTemplate(encoding2, len);
                const templateStr = template.map(b => b ? '1' : '0').join('');
                const templateMatches = this.detector.matchesRelationEncoding(template, paylineBits);
                console.log(`  ${len}连模板: ${templateStr.substring(0, 20)}... 匹配: ${templateMatches}`);
            }
        }
    }

    /**
     * 运行所有测试
     */
    runAllTests() {
        console.log('🧪 2连检测专项测试');
        console.log('==================\n');
        
        this.testPaylineBitPatternGeneration();
        this.test2ConsecutiveDetection();
        this.testSinglePaylineDetection();
    }
}

// 运行测试
if (require.main === module) {
    const tester = new TwoConsecutiveTest();
    tester.runAllTests();
}

module.exports = { TwoConsecutiveTest };