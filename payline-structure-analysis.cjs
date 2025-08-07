const fs = require('fs');

// 加载支付线配置
const paylineData = JSON.parse(fs.readFileSync('src/config/payline-connections.json', 'utf8'));

// 符号定义
const SYMBOLS = ['7', 'B', 'R', 'P', 'O', 'L', 'C', 'W', 'S'];

/**
 * 支付线结构分析器
 * 只统计中奖结构，不计算赔率
 */
class PaylineStructureAnalyzer {
  constructor() {
    // 从配置中提取支付线位置信息
    this.paylines = paylineData.paylineConnections.map(line => 
      line.positions.map(pos => pos.row * 5 + pos.col)
    );
  }

  /**
   * 分析单个网格的中奖结构
   * @param {Array} grid - 5x3的符号网格
   * @returns {Object} 中奖结构统计
   */
  analyzeGrid(grid) {
    const winStructures = {};
    
    // 初始化符号统计
    SYMBOLS.forEach(symbol => {
      winStructures[symbol] = {
        '2连': 0,
        '3连': 0,
        '4连': 0,
        '5连': 0
      };
    });

    // 分析每条支付线
    this.paylines.forEach((payline, paylineIndex) => {
      const symbols = payline.map(pos => grid[Math.floor(pos / 5)][pos % 5]);
      const winInfo = this.findLongestMatch(symbols);
      
      if (winInfo.length >= 2) { // 至少2连才算中奖
        const symbol = winInfo.symbol;
        const lengthKey = `${winInfo.length}连`;
        
        if (winStructures[symbol]) {
          winStructures[symbol][lengthKey]++;
        }
      }
    });

    return this.normalizeStructures(winStructures);
  }

  /**
   * 找到支付线上最长的匹配
   * @param {Array} symbols - 支付线上的符号序列
   * @returns {Object} 匹配信息
   */
  findLongestMatch(symbols) {
    if (symbols.length === 0) return { symbol: null, length: 0 };

    let baseSymbol = symbols[0];
    let matchLength = 1;

    // 处理Wild符号替换
    if (baseSymbol === 'W') {
      // 如果第一个是Wild，找第一个非Wild符号作为基础
      for (let i = 1; i < symbols.length; i++) {
        if (symbols[i] !== 'W') {
          baseSymbol = symbols[i];
          break;
        }
      }
    }

    // 从左到右计算连续匹配长度
    for (let i = 1; i < symbols.length; i++) {
      if (symbols[i] === baseSymbol || symbols[i] === 'W' || baseSymbol === 'W') {
        matchLength++;
      } else {
        break;
      }
    }

    return {
      symbol: baseSymbol === 'W' ? 'W' : baseSymbol,
      length: matchLength
    };
  }

  /**
   * 归一化中奖结构，只保留有中奖的符号
   * @param {Object} structures - 原始结构统计
   * @returns {Object} 归一化后的结构
   */
  normalizeStructures(structures) {
    const normalized = {};
    
    Object.keys(structures).forEach(symbol => {
      const symbolStats = structures[symbol];
      const hasWins = Object.values(symbolStats).some(count => count > 0);
      
      if (hasWins) {
        normalized[symbol] = {};
        Object.keys(symbolStats).forEach(lengthKey => {
          if (symbolStats[lengthKey] > 0) {
            normalized[symbol][lengthKey] = symbolStats[lengthKey];
          }
        });
      }
    });

    return normalized;
  }

  /**
   * 格式化输出中奖结构描述
   * @param {Object} structures - 中奖结构
   * @returns {String} 格式化的描述
   */
  formatStructures(structures) {
    const descriptions = [];
    
    Object.keys(structures).forEach(symbol => {
      const symbolWins = structures[symbol];
      const winDescriptions = [];
      
      Object.keys(symbolWins).forEach(lengthKey => {
        const count = symbolWins[lengthKey];
        winDescriptions.push(`${count}个${lengthKey}`);
      });
      
      if (winDescriptions.length > 0) {
        descriptions.push(`${symbol}符号有${winDescriptions.join('、')}`);
      }
    });

    return descriptions.length > 0 ? descriptions.join('；') : '无中奖';
  }
}

/**
 * 从36位编码生成符号网格
 */
function generateGridFromEncoding(encoding) {
  const grid = Array(3).fill().map(() => Array(5).fill(''));
  
  // 随机填充基础符号
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      grid[row][col] = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
    }
  }
  
  // 根据编码强制连接
  for (let col = 0; col < 4; col++) {
    const groupEncoding = encoding.slice(col * 9, (col + 1) * 9);
    
    // 检查每个连接位
    for (let i = 0; i < 9; i++) {
      if (groupEncoding[i]) {
        const fromRow = Math.floor(i / 3);
        const toRow = i % 3;
        
        // 强制连接：让相邻列的对应位置有相同符号
        if (grid[fromRow][col] !== grid[toRow][col + 1]) {
          grid[toRow][col + 1] = grid[fromRow][col];
        }
      }
    }
  }
  
  return grid;
}

// 测试函数
function testStructureAnalysis() {
  console.log('🎰 支付线结构分析测试');
  console.log('='.repeat(50));
  
  const analyzer = new PaylineStructureAnalyzer();
  
  // 测试用例1：手动构造的网格
  console.log('\n--- 测试用例1：三连获胜 ---');
  const testGrid1 = [
    ['7', '7', '7', 'L', 'O'],
    ['B', 'B', 'P', 'B', 'R'],
    ['O', 'P', 'B', 'R', 'C']
  ];
  
  console.log('网格:');
  testGrid1.forEach(row => console.log(`  [${row.join(' | ')}]`));
  
  const structures1 = analyzer.analyzeGrid(testGrid1);
  console.log('中奖结构:', analyzer.formatStructures(structures1));
  console.log('详细统计:', JSON.stringify(structures1, null, 2));
  
  // 测试用例2：包含二连的网格
  console.log('\n--- 测试用例2：二连获胜 ---');
  const testGrid2 = [
    ['B', 'B', 'L', 'P', 'O'],
    ['R', 'R', 'P', 'B', 'R'],
    ['O', 'P', 'B', 'R', 'C']
  ];
  
  console.log('网格:');
  testGrid2.forEach(row => console.log(`  [${row.join(' | ')}]`));
  
  const structures2 = analyzer.analyzeGrid(testGrid2);
  console.log('中奖结构:', analyzer.formatStructures(structures2));
  console.log('详细统计:', JSON.stringify(structures2, null, 2));
  
  // 测试用例3：Wild符号测试
  console.log('\n--- 测试用例3：Wild符号 ---');
  const testGrid3 = [
    ['W', 'B', 'B', 'L', 'O'],
    ['W', 'W', 'P', 'B', 'R'],
    ['O', 'P', 'B', 'R', 'C']
  ];
  
  console.log('网格:');
  testGrid3.forEach(row => console.log(`  [${row.join(' | ')}]`));
  
  const structures3 = analyzer.analyzeGrid(testGrid3);
  console.log('中奖结构:', analyzer.formatStructures(structures3));
  console.log('详细统计:', JSON.stringify(structures3, null, 2));
  
  // 批量测试随机网格
  console.log('\n--- 批量测试100个随机网格 ---');
  let totalWinningGrids = 0;
  const structureStats = {};
  
  for (let i = 0; i < 100; i++) {
    // 生成随机编码
    const randomEncoding = Array(36).fill().map(() => Math.random() > 0.7);
    const grid = generateGridFromEncoding(randomEncoding);
    const structures = analyzer.analyzeGrid(grid);
    
    if (Object.keys(structures).length > 0) {
      totalWinningGrids++;
      
      // 统计结构类型
      Object.keys(structures).forEach(symbol => {
        Object.keys(structures[symbol]).forEach(lengthKey => {
          const key = `${symbol}-${lengthKey}`;
          structureStats[key] = (structureStats[key] || 0) + structures[symbol][lengthKey];
        });
      });
    }
  }
  
  console.log(`中奖网格数量: ${totalWinningGrids}/100 (${totalWinningGrids}%)`);
  console.log('结构类型统计:');
  Object.keys(structureStats).sort().forEach(key => {
    console.log(`  ${key}: ${structureStats[key]}次`);
  });
  
  // 性能测试
  console.log('\n--- 性能测试 ---');
  const startTime = Date.now();
  for (let i = 0; i < 10000; i++) {
    const randomEncoding = Array(36).fill().map(() => Math.random() > 0.7);
    const grid = generateGridFromEncoding(randomEncoding);
    analyzer.analyzeGrid(grid);
  }
  const endTime = Date.now();
  
  console.log(`分析10000个网格用时: ${endTime - startTime}ms`);
  console.log(`平均每个网格: ${(endTime - startTime) / 10000}ms`);
  console.log(`吞吐量: ${Math.round(10000 / (endTime - startTime) * 1000)}网格/秒`);
}

// 运行测试
if (require.main === module) {
  testStructureAnalysis();
}

module.exports = { PaylineStructureAnalyzer, generateGridFromEncoding };