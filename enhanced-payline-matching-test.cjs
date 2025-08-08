/**
 * 增强的连线匹配测试
 * 结合连通域染色算法和连线检测
 * 实现文档中描述的增强连续检测算法
 */

const fs = require("fs");
const path = require("path");

// ================== 通用工具函数 ==================

/**
 * 通用的关系编码构建函数
 * 从连接组ID数组构建36位关系编码
 * @param {Array} groupIds - 4个连接组ID
 * @param {Array} connectionGroups - 连接组定义
 * @returns {boolean[]} 36位关系编码
 */
function buildRelationEncoding(groupIds, connectionGroups) {
  const encoding = new Array(36).fill(false);

  for (let i = 0; i < 4; i++) {
    const groupId = groupIds[i];
    const group = connectionGroups.find((g) => g && g.id === groupId);

    if (!group || groupId === -1) {
      // 0连接组，跳过
      continue;
    }

    const startBit = i * 9;
    if (group.encoding) {
      if (Array.isArray(group.encoding)) {
        for (let bit = 0; bit < 9; bit++) {
          encoding[startBit + bit] = Boolean(group.encoding[bit]);
        }
      } else if (typeof group.encoding === "number") {
        for (let bit = 0; bit < 9; bit++) {
          encoding[startBit + bit] = (group.encoding & (1 << bit)) !== 0;
        }
      }
    }
  }

  return encoding;
}

/**
 * 连通域染色算法
 * @param {boolean[]} relationEncoding - 36位关系编码
 * @returns {Object} 连通域分析结果
 */
function performConnectedComponentAnalysis(relationEncoding) {
  const visited = Array(3)
    .fill(null)
    .map(() => Array(5).fill(false));
  const components = [];
  let componentId = 0;

  // 检查两个位置是否连通
  function checkConnection(fromRow, fromCol, toRow, toCol) {
    if (Math.abs(fromCol - toCol) !== 1) return false;

    const groupIndex = Math.min(fromCol, toCol);
    const bitIndex = fromRow * 3 + toRow;
    const globalBitIndex = groupIndex * 9 + bitIndex;

    return relationEncoding[globalBitIndex];
  }

  // DFS探索连通域
  function exploreComponent(startRow, startCol, componentId) {
    const positions = [];
    const stack = [{ row: startRow, col: startCol }];

    while (stack.length > 0) {
      const current = stack.pop();
      const { row, col } = current;

      if (visited[row][col]) continue;
      visited[row][col] = true;
      positions.push({ row, col });

      // 检查左邻居
      if (col > 0 && !visited[row][col - 1]) {
        if (checkConnection(row, col - 1, row, col)) {
          stack.push({ row, col: col - 1 });
        }
      }

      // 检查右邻居
      if (col < 4 && !visited[row][col + 1]) {
        if (checkConnection(row, col, row, col + 1)) {
          stack.push({ row, col: col + 1 });
        }
      }
    }

    return {
      id: componentId,
      positions,
      size: positions.length,
    };
  }

  // 遍历所有格子
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      if (!visited[row][col]) {
        const component = exploreComponent(row, col, componentId++);
        components.push(component);
      }
    }
  }

  return {
    components,
    totalComponents: components.length,
    componentGrid: createComponentGrid(components),
  };
}

/**
 * 创建连通域网格表示
 * @param {Array} components - 连通域列表
 * @returns {Array} 3x5的连通域ID网格
 */
function createComponentGrid(components) {
  const grid = Array(3)
    .fill(null)
    .map(() => Array(5).fill(-1));

  for (const component of components) {
    for (const pos of component.positions) {
      grid[pos.row][pos.col] = component.id;
    }
  }

  return grid;
}

/**
 * 生成连线的36位位模式
 * @param {Object} payline - 连线定义
 * @returns {boolean[]} 36位位模式
 */
function generatePaylineBitPattern(payline) {
  const bitPattern = new Array(36).fill(false);

  for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
    const fromPos = payline.positions[groupIndex];
    const toPos = payline.positions[groupIndex + 1];

    const bitIndex = fromPos.row * 3 + toPos.row;
    const globalBitIndex = groupIndex * 9 + bitIndex;

    bitPattern[globalBitIndex] = true;
  }

  return bitPattern;
}

/**
 * 检查连线是否匹配关系编码
 * @param {boolean[]} relationEncoding - 36位关系编码
 * @param {boolean[]} paylineBitPattern - 36位连线模式
 * @returns {boolean} 是否匹配
 */
function matchesRelationEncoding(relationEncoding, paylineBitPattern) {
  for (let i = 0; i < 36; i++) {
    if (paylineBitPattern[i] && !relationEncoding[i]) {
      return false;
    }
  }
  return true;
}

/**
 * 检测连线的连续长度（使用模板截断方法）
 * @param {boolean[]} relationEncoding - 36位关系编码
 * @param {boolean[]} paylineBitPattern - 36位连线模式
 * @returns {number} 连续长度（2-5）或0
 */
function detectConsecutiveLength(relationEncoding, paylineBitPattern) {
  // 从5连开始向下检测
  for (let length = 5; length >= 2; length--) {
    const template = generateLengthTemplate(relationEncoding, length);

    if (matchesRelationEncoding(template, paylineBitPattern)) {
      return length;
    }
  }

  return 0;
}

/**
 * 生成指定长度的模板
 * @param {boolean[]} relationEncoding - 36位关系编码
 * @param {number} length - 连续长度
 * @returns {boolean[]} 截断后的模板
 */
function generateLengthTemplate(relationEncoding, length) {
  const template = new Array(36).fill(false);
  const activeBits = (length - 1) * 9;

  for (let i = 0; i < activeBits; i++) {
    template[i] = relationEncoding[i];
  }

  return template;
}

/**
 * 找到连线经过的位置对应的连通域
 * @param {Array} positions - 连线位置
 * @param {Array} components - 连通域列表
 * @returns {number} 连通域ID
 */
function findComponentForPositions(positions, components) {
  for (const component of components) {
    const allInComponent = positions.every((pos) =>
      component.positions.some(
        (cPos) => cPos.row === pos.row && cPos.col === pos.col
      )
    );

    if (allInComponent) {
      return component.id;
    }
  }
  return -1;
}

// ================== 增强的连线匹配 ==================

/**
 * 增强的连线匹配（结合连通域染色）
 * @param {boolean[]} relationEncoding - 36位关系编码
 * @param {Array} paylines - 连线定义数组
 * @returns {Object} 增强的匹配结果
 */
function performEnhancedPaylineMatching(relationEncoding, paylines) {
  // 1. 执行连通域分析
  const coloringResult = performConnectedComponentAnalysis(relationEncoding);
  const { components, componentGrid } = coloringResult;

  // 2. 检测所有连线匹配
  const matches = [];

  for (const payline of paylines) {
    const paylineBitPattern = generatePaylineBitPattern(payline);

    if (matchesRelationEncoding(relationEncoding, paylineBitPattern)) {
      const length = detectConsecutiveLength(
        relationEncoding,
        paylineBitPattern
      );

      if (length >= 2) {
        // 获取连续部分的位置
        const consecutivePositions = payline.positions.slice(0, length);

        // 找到对应的连通域
        const componentId = findComponentForPositions(
          consecutivePositions,
          components
        );

        matches.push({
          paylineId: payline.lineId,
          lineName: payline.lineName,
          length,
          positions: consecutivePositions,
          componentId,
          componentSize:
            componentId >= 0
              ? components.find((c) => c.id === componentId).size
              : 0,
        });
      }
    }
  }

  // 3. 按连通域分组匹配结果
  const componentMatches = new Map();
  for (const match of matches) {
    if (!componentMatches.has(match.componentId)) {
      componentMatches.set(match.componentId, []);
    }
    componentMatches.get(match.componentId).push(match);
  }

  // 4. 标准化连通域模式
  const pattern = normalizeComponentPattern(matches);

  return {
    matches,
    components: coloringResult.components,
    componentGrid,
    componentMatches: Array.from(componentMatches.entries()).map(
      ([id, matches]) => ({
        componentId: id,
        matches,
        maxLength: Math.max(...matches.map((m) => m.length)),
      })
    ),
    pattern,
    stats: {
      totalMatches: matches.length,
      totalComponents: components.length,
      uniqueComponentsMatched: componentMatches.size,
    },
  };
}

/**
 * 标准化连通域模式
 * @param {Array} matches - 匹配结果数组
 * @returns {Object} 标准化模式
 */
function normalizeComponentPattern(matches) {
  // 按连通域分组
  const componentGroups = new Map();
  for (const match of matches) {
    if (!componentGroups.has(match.componentId)) {
      componentGroups.set(match.componentId, []);
    }
    componentGroups.get(match.componentId).push(match);
  }

  // 创建特征描述
  const features = [];
  for (const [componentId, groupMatches] of componentGroups) {
    const bestMatch = groupMatches.reduce((best, current) =>
      current.length > best.length ? current : best
    );

    features.push({
      length: bestMatch.length,
      paylineCount: groupMatches.length,
      componentId,
    });
  }

  // 标准化排序
  features.sort((a, b) => {
    if (a.length !== b.length) return b.length - a.length;
    return b.paylineCount - a.paylineCount;
  });

  // 生成模式ID
  const patternId = features
    .map((f) => `${f.length}c${f.paylineCount}l`)
    .join("_");

  return {
    patternId,
    features,
    isEquivalent: (otherPattern) => patternId === otherPattern.patternId,
  };
}

// ================== 测试类 ==================

class EnhancedPaylineMatchingTest {
  constructor() {
    // 加载数据
    this.loader = require("./src/config/load-combinations.cjs");
    this.paylineData = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "src/config/payline-connections.json"),
        "utf8"
      )
    );

    this.paylines = this.paylineData.paylineConnections;
    console.log(`加载了 ${this.paylines.length} 条连线定义`);
  }

  /**
   * 随机选择测试用例
   * @param {number} count - 选择数量
   * @returns {Array} 测试用例数组
   */
  selectRandomTestCases(count = 10) {
    // 加载元数据和索引
    const metadata = this.loader.loadMetadata();
    const index = this.loader.loadIndex();
    const connectionGroups = this.loader.connectionGroups;

    console.log(`总组合数: ${index.totalCombinations}`);

    const testCases = [];
    const usedIds = new Set();

    while (testCases.length < count) {
      // 随机选择一个ID
      const randomId = Math.floor(Math.random() * index.totalCombinations) + 1;

      if (usedIds.has(randomId)) continue;
      usedIds.add(randomId);

      // 获取组合
      const combination = this.loader.getCombinationById(randomId);
      if (!combination) continue;

      // 构建关系编码
      const relationEncoding = buildRelationEncoding(
        combination.groups,
        connectionGroups
      );

      testCases.push({
        id: combination.id,
        groups: combination.groups,
        relationEncoding,
        zeroCount: combination.zeroCount,
      });
    }

    return testCases;
  }

  /**
   * 运行测试
   * @param {number} testCount - 测试数量
   */
  async runTest(testCount = 10) {
    console.log("\n========== 增强的连线匹配测试 ==========\n");
    console.log(`测试说明：结合连通域染色算法进行连线匹配`);
    console.log(`测试数量：${testCount} 个随机组合\n`);

    // 选择测试用例
    const testCases = this.selectRandomTestCases(testCount);
    console.log(`已选择 ${testCases.length} 个测试用例\n`);

    const results = [];

    // 测试每个用例
    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      console.log(`\n--- 测试 ${i + 1}/${testCases.length} ---`);
      console.log(`组合ID: ${testCase.id}`);
      console.log(`连接组: [${testCase.groups.join(", ")}]`);
      console.log(`包含0连接组: ${testCase.zeroCount > 0 ? "是" : "否"}`);

      // 执行增强的连线匹配
      const startTime = Date.now();
      const matchResult = performEnhancedPaylineMatching(
        testCase.relationEncoding,
        this.paylines
      );
      const timeSpent = Date.now() - startTime;

      // 显示结果
      console.log(`\n连通域分析:`);
      console.log(`  - 连通域数量: ${matchResult.components.length}`);
      console.log(`  - 连通域分布:`);
      this.displayComponentGrid(matchResult.componentGrid);

      console.log(`\n连线匹配结果:`);
      console.log(`  - 匹配连线数: ${matchResult.matches.length}`);
      console.log(
        `  - 涉及连通域: ${matchResult.stats.uniqueComponentsMatched}`
      );

      if (matchResult.matches.length > 0) {
        console.log(`  - 标准化模式: ${matchResult.pattern.patternId}`);
        console.log(`  - 匹配详情:`);

        // 显示前5个匹配
        const displayMatches = matchResult.matches.slice(0, 5);
        for (const match of displayMatches) {
          console.log(
            `    * ${match.lineName}: ${match.length}连 (连通域${match.componentId})`
          );
        }

        if (matchResult.matches.length > 5) {
          console.log(`    ... 还有 ${matchResult.matches.length - 5} 个匹配`);
        }
      }

      console.log(`\n处理时间: ${timeSpent}ms`);

      // 保存结果
      results.push({
        testCase,
        matchResult,
        timeSpent,
      });
    }

    // 汇总统计
    this.displaySummary(results);

    return results;
  }

  /**
   * 显示连通域网格
   * @param {Array} grid - 3x5连通域ID网格
   */
  displayComponentGrid(grid) {
    for (let row = 0; row < 3; row++) {
      const rowStr = grid[row]
        .map((id) => (id === -1 ? "." : id.toString()))
        .join(" ");
      console.log(`    [${rowStr}]`);
    }
  }

  /**
   * 显示汇总统计
   * @param {Array} results - 测试结果数组
   */
  displaySummary(results) {
    console.log("\n========== 测试汇总 ==========\n");

    const stats = {
      totalTests: results.length,
      testsWithMatches: results.filter((r) => r.matchResult.matches.length > 0)
        .length,
      avgMatches:
        results.reduce((sum, r) => sum + r.matchResult.matches.length, 0) /
        results.length,
      avgComponents:
        results.reduce((sum, r) => sum + r.matchResult.components.length, 0) /
        results.length,
      avgTime:
        results.reduce((sum, r) => sum + r.timeSpent, 0) / results.length,
      patternDistribution: new Map(),
    };

    // 统计模式分布
    for (const result of results) {
      const patternId = result.matchResult.pattern.patternId;
      if (patternId) {
        stats.patternDistribution.set(
          patternId,
          (stats.patternDistribution.get(patternId) || 0) + 1
        );
      }
    }

    console.log(`测试数量: ${stats.totalTests}`);
    console.log(
      `有匹配的测试: ${stats.testsWithMatches} (${(
        (stats.testsWithMatches / stats.totalTests) *
        100
      ).toFixed(1)}%)`
    );
    console.log(`平均匹配数: ${stats.avgMatches.toFixed(2)}`);
    console.log(`平均连通域数: ${stats.avgComponents.toFixed(2)}`);
    console.log(`平均处理时间: ${stats.avgTime.toFixed(2)}ms`);

    if (stats.patternDistribution.size > 0) {
      console.log(`\n模式分布 (前5个):`);
      const sortedPatterns = Array.from(stats.patternDistribution.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      for (const [pattern, count] of sortedPatterns) {
        console.log(`  ${pattern}: ${count}次`);
      }
    }

    // 找出最有趣的案例
    const mostMatches = results.reduce((best, current) =>
      current.matchResult.matches.length > best.matchResult.matches.length
        ? current
        : best
    );

    console.log(`\n最多匹配的组合:`);
    console.log(`  组合ID: ${mostMatches.testCase.id}`);
    console.log(`  连接组: [${mostMatches.testCase.groups.join(", ")}]`);
    console.log(`  匹配数: ${mostMatches.matchResult.matches.length}`);
    console.log(`  模式: ${mostMatches.matchResult.pattern.patternId}`);
  }
}

// ================== 执行测试 ==================

async function main() {
  try {
    const tester = new EnhancedPaylineMatchingTest();
    const results = await tester.runTest(10);

    console.log("\n✅ 测试完成！");

    // 可选：保存结果到文件
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const outputPath = `enhanced-payline-test-results-${timestamp}.json`;

    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log(`\n结果已保存到: ${outputPath}`);
  } catch (error) {
    console.error("❌ 测试失败:", error);
    console.error(error.stack);
  }
}

// 运行测试
if (require.main === module) {
  main();
}

// 导出供其他模块使用
module.exports = {
  // 通用函数
  buildRelationEncoding,
  performConnectedComponentAnalysis,
  generatePaylineBitPattern,
  matchesRelationEncoding,
  detectConsecutiveLength,
  findComponentForPositions,
  normalizeComponentPattern,

  // 增强匹配函数
  performEnhancedPaylineMatching,

  // 测试类
  EnhancedPaylineMatchingTest,
};
