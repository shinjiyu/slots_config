/**
 * 关系编码通用工具函数库
 * 提供关系编码、染色、连线匹配等核心功能
 */

// ================== 编码构建 ==================

/**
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
      continue; // 0连接组，跳过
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
 * 将36位布尔数组转换为字符串表示
 * @param {boolean[]} encoding - 36位关系编码
 * @returns {string} 二进制字符串
 */
function encodingToString(encoding) {
  return encoding.map((b) => (b ? "1" : "0")).join("");
}

/**
 * 将字符串转换为36位布尔数组
 * @param {string} str - 二进制字符串
 * @returns {boolean[]} 36位关系编码
 */
function stringToEncoding(str) {
  return str.split("").map((c) => c === "1");
}

// ================== 连通域分析 ==================

/**
 * 执行连通域染色分析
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

      // 检查四个方向的邻居（只考虑水平方向的连接）
      if (col > 0 && !visited[row][col - 1]) {
        if (checkConnection(row, col - 1, row, col)) {
          stack.push({ row, col: col - 1 });
        }
      }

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

  // 创建网格表示
  const componentGrid = Array(3)
    .fill(null)
    .map(() => Array(5).fill(-1));
  for (const component of components) {
    for (const pos of component.positions) {
      componentGrid[pos.row][pos.col] = component.id;
    }
  }

  return {
    components,
    totalComponents: components.length,
    componentGrid,
    statistics: calculateComponentStatistics(components),
  };
}

/**
 * 计算连通域统计信息
 * @param {Array} components - 连通域列表
 * @returns {Object} 统计信息
 */
function calculateComponentStatistics(components) {
  const sizes = components.map((c) => c.size);
  return {
    totalComponents: components.length,
    singleCellComponents: components.filter((c) => c.size === 1).length,
    multiCellComponents: components.filter((c) => c.size > 1).length,
    largestComponentSize: Math.max(...sizes),
    averageComponentSize: sizes.reduce((a, b) => a + b, 0) / sizes.length,
    sizeDistribution: sizes.reduce((acc, size) => {
      acc[size] = (acc[size] || 0) + 1;
      return acc;
    }, {}),
  };
}

// ================== 连线匹配 ==================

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
 * 检测连线的连续长度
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

// ================== 模式标准化 ==================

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

// ================== 可视化工具 ==================

/**
 * 可视化连通域网格
 * @param {Array} componentGrid - 3x5连通域ID网格
 * @returns {string} 可视化字符串
 */
function visualizeComponentGrid(componentGrid) {
  const lines = [];

  for (let row = 0; row < 3; row++) {
    const rowStr = componentGrid[row]
      .map((id) => {
        if (id === -1) return ".";
        if (id < 10) return id.toString();
        return String.fromCharCode(65 + id - 10); // A, B, C...
      })
      .join(" ");
    lines.push(`[${rowStr}]`);
  }

  return lines.join("\n");
}

/**
 * 可视化关系编码
 * @param {boolean[]} encoding - 36位关系编码
 * @returns {string} 可视化字符串
 */
function visualizeRelationEncoding(encoding) {
  const groups = [];

  for (let i = 0; i < 4; i++) {
    const groupBits = encoding.slice(i * 9, (i + 1) * 9);
    const groupStr = groupBits.map((b) => (b ? "1" : "0")).join("");
    groups.push(`L${i + 1}: ${groupStr}`);
  }

  return groups.join(" | ");
}

// ================== 批量分析 ==================

/**
 * 批量分析关系编码
 * @param {Array} encodings - 关系编码数组
 * @returns {Object} 分析结果
 */
function batchAnalyzeEncodings(encodings) {
  const results = [];
  const patternCounts = new Map();

  for (const encoding of encodings) {
    const coloringResult = performConnectedComponentAnalysis(encoding);
    results.push(coloringResult);

    // 统计连通域数量分布
    const componentCount = coloringResult.totalComponents;
    patternCounts.set(
      componentCount,
      (patternCounts.get(componentCount) || 0) + 1
    );
  }

  return {
    results,
    statistics: {
      totalAnalyzed: encodings.length,
      avgComponents:
        results.reduce((sum, r) => sum + r.totalComponents, 0) / results.length,
      componentDistribution: Array.from(patternCounts.entries()).sort(
        (a, b) => a[0] - b[0]
      ),
      maxComponents: Math.max(...results.map((r) => r.totalComponents)),
      minComponents: Math.min(...results.map((r) => r.totalComponents)),
    },
  };
}

// ================== 导出 ==================

module.exports = {
  // 编码构建
  buildRelationEncoding,
  encodingToString,
  stringToEncoding,

  // 连通域分析
  performConnectedComponentAnalysis,
  calculateComponentStatistics,

  // 连线匹配
  generatePaylineBitPattern,
  matchesRelationEncoding,
  detectConsecutiveLength,
  generateLengthTemplate,

  // 模式标准化
  findComponentForPositions,
  normalizeComponentPattern,

  // 可视化
  visualizeComponentGrid,
  visualizeRelationEncoding,

  // 批量分析
  batchAnalyzeEncodings,
};
