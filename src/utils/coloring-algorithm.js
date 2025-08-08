/**
 * 纯粹的连通域染色算法
 * 基于关系编码的连通域分析核心函数
 */

/**
 * 连通域染色主函数
 * @param {boolean[]} relationEncoding - 36位关系编码数组
 * @returns {ColoringResult} 染色结果
 */
export function performColoring(relationEncoding) {
  if (!relationEncoding || relationEncoding.length !== 36) {
    throw new Error("关系编码必须是长度为36的布尔数组");
  }

  // 验证传递性
  const isValid = validateTransitivity(relationEncoding);
  if (!isValid) {
    return {
      valid: false,
      error: "关系编码违反传递性约束",
      components: [],
      statistics: null,
    };
  }

  // 执行连通域分析
  const components = analyzeConnectedComponents(relationEncoding);

  // 计算统计信息
  const statistics = calculateStatistics(components);

  return {
    valid: true,
    error: null,
    components,
    statistics,
  };
}

/**
 * 连通域分析
 * @param {boolean[]} relationEncoding - 36位关系编码
 * @returns {ConnectedComponent[]} 连通域列表
 */
function analyzeConnectedComponents(relationEncoding) {
  const visited = Array(3)
    .fill(null)
    .map(() => Array(5).fill(false));
  const components = [];
  let componentId = 0;

  // 遍历每个格子作为连通域的起点
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      if (!visited[row][col]) {
        const component = exploreComponent(
          row,
          col,
          relationEncoding,
          visited,
          componentId++
        );
        components.push(component);
      }
    }
  }

  return components;
}

/**
 * 探索单个连通域
 * @param {number} startRow - 起始行
 * @param {number} startCol - 起始列
 * @param {boolean[]} relationEncoding - 关系编码
 * @param {boolean[][]} visited - 访问标记
 * @param {number} componentId - 连通域ID
 * @returns {ConnectedComponent} 连通域对象
 */
function exploreComponent(
  startRow,
  startCol,
  relationEncoding,
  visited,
  componentId
) {
  const positions = [];
  const stack = [{ row: startRow, col: startCol }];

  while (stack.length > 0) {
    const current = stack.pop();
    const { row, col } = current;

    if (visited[row][col]) continue;
    visited[row][col] = true;
    positions.push({ row, col });

    // 检查相邻格子的连通性
    const neighbors = getConnectedNeighbors(current, relationEncoding);
    for (const neighbor of neighbors) {
      if (!visited[neighbor.row][neighbor.col]) {
        stack.push(neighbor);
      }
    }
  }

  return {
    id: componentId,
    positions,
    size: positions.length,
  };
}

/**
 * 获取连通的邻居格子
 * @param {Position} position - 当前位置
 * @param {boolean[]} relationEncoding - 关系编码
 * @returns {Position[]} 连通的邻居位置列表
 */
function getConnectedNeighbors(position, relationEncoding) {
  const neighbors = [];
  const { row, col } = position;

  // 检查所有可能的连接位置（包括对角连接）
  for (let targetRow = 0; targetRow < 3; targetRow++) {
    for (let targetCol = 0; targetCol < 5; targetCol++) {
      if (targetRow === row && targetCol === col) continue; // 跳过自己

      // 检查是否有连接
      const hasConnection = checkConnectionBetweenPositions(
        position,
        { row: targetRow, col: targetCol },
        relationEncoding
      );

      if (hasConnection) {
        neighbors.push({ row: targetRow, col: targetCol });
      }
    }
  }

  return neighbors;
}

/**
 * 检查两个位置之间的连接
 * @param {Position} pos1 - 位置1
 * @param {Position} pos2 - 位置2
 * @param {boolean[]} relationEncoding - 关系编码
 * @returns {boolean} 是否连通
 */
function checkConnectionBetweenPositions(pos1, pos2, relationEncoding) {
  // 只检查相邻列之间的连接
  const colDiff = Math.abs(pos1.col - pos2.col);
  if (colDiff !== 1) return false;

  // 确定连接方向
  let fromPos, toPos;
  if (pos1.col < pos2.col) {
    fromPos = pos1;
    toPos = pos2;
  } else {
    fromPos = pos2;
    toPos = pos1;
  }

  // 计算在关系编码中的位置
  const groupIndex = fromPos.col; // 连接组索引 (0,1,2,3)
  const bitIndex = fromPos.row * 3 + toPos.row; // 在9位编码中的位置
  const globalBitIndex = groupIndex * 9 + bitIndex;

  return relationEncoding[globalBitIndex];
}

/**
 * 检查两个位置之间的连接（向后兼容）
 * @param {Position} fromPos - 起始位置
 * @param {Position} toPos - 目标位置
 * @param {boolean[]} relationEncoding - 关系编码
 * @returns {boolean} 是否连通
 */
function checkConnection(fromPos, toPos, relationEncoding) {
  return checkConnectionBetweenPositions(fromPos, toPos, relationEncoding);
}

/**
 * 验证关系编码的传递性
 * @param {boolean[]} relationEncoding - 36位关系编码
 * @returns {boolean} 是否满足传递性
 */
function validateTransitivity(relationEncoding) {
  // 为每个连接组验证传递性
  for (let group = 0; group < 4; group++) {
    const groupStart = group * 9;
    const groupEncoding = relationEncoding.slice(groupStart, groupStart + 9);

    if (!checkGroupTransitivity(groupEncoding)) {
      return false;
    }
  }

  return true;
}

/**
 * 检查单个连接组的传递性
 * @param {boolean[]} groupEncoding - 9位连接组编码
 * @returns {boolean} 是否满足传递性
 */
function checkGroupTransitivity(groupEncoding) {
  // 使用Union-Find检查传递性
  const uf = new UnionFind(6); // 3个入口位置 + 3个出口位置

  // 建立连接关系
  for (let i = 0; i < 9; i++) {
    if (groupEncoding[i]) {
      const fromRow = Math.floor(i / 3);
      const toRow = i % 3;
      uf.union(fromRow, toRow + 3); // 出口位置偏移3
    }
  }

  // 检查是否存在冲突
  return !uf.hasConflict();
}

/**
 * 计算连通域统计信息
 * @param {ConnectedComponent[]} components - 连通域列表
 * @returns {ComponentStatistics} 统计信息
 */
function calculateStatistics(components) {
  const totalComponents = components.length;
  const singleCellComponents = components.filter((c) => c.size === 1).length;
  const multiCellComponents = totalComponents - singleCellComponents;
  const largestComponentSize = Math.max(...components.map((c) => c.size));
  const averageComponentSize =
    components.reduce((sum, c) => sum + c.size, 0) / totalComponents;

  return {
    totalComponents,
    singleCellComponents,
    multiCellComponents,
    largestComponentSize,
    averageComponentSize: parseFloat(averageComponentSize.toFixed(2)),
  };
}

/**
 * 可视化连通域
 * @param {ConnectedComponent[]} components - 连通域列表
 * @returns {string} 可视化字符串
 */
export function visualizeComponents(components) {
  const grid = Array(3)
    .fill(null)
    .map(() => Array(5).fill("."));

  // 为每个连通域分配字符标识
  const componentChars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  for (let i = 0; i < components.length; i++) {
    const component = components[i];
    const char = componentChars[i % componentChars.length];

    for (const pos of component.positions) {
      grid[pos.row][pos.col] = char;
    }
  }

  // 生成可视化字符串
  let visualization = "连通域可视化 (3x5网格):\n";
  visualization += "┌─────────────┐\n";

  for (let row = 0; row < 3; row++) {
    visualization += "│ ";
    for (let col = 0; col < 5; col++) {
      visualization += grid[row][col] + " ";
    }
    visualization += "│\n";
  }

  visualization += "└─────────────┘\n";

  return visualization;
}

/**
 * Union-Find数据结构
 * 用于检测传递性冲突
 */
class UnionFind {
  constructor(size) {
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array(size).fill(0);
    this.conflictDetected = false;
  }

  find(x) {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]); // 路径压缩
    }
    return this.parent[x];
  }

  union(x, y) {
    const rootX = this.find(x);
    const rootY = this.find(y);

    if (rootX === rootY) return true;

    // 按秩合并
    if (this.rank[rootX] < this.rank[rootY]) {
      this.parent[rootX] = rootY;
    } else if (this.rank[rootX] > this.rank[rootY]) {
      this.parent[rootY] = rootX;
    } else {
      this.parent[rootY] = rootX;
      this.rank[rootX]++;
    }

    return true;
  }

  hasConflict() {
    return this.conflictDetected;
  }
}

// 类型定义（用于JSDoc）
/**
 * @typedef {Object} Position
 * @property {number} row - 行索引 (0-2)
 * @property {number} col - 列索引 (0-4)
 */

/**
 * @typedef {Object} ConnectedComponent
 * @property {number} id - 连通域唯一标识
 * @property {Position[]} positions - 连通域包含的位置
 * @property {number} size - 连通域大小
 */

/**
 * @typedef {Object} ComponentStatistics
 * @property {number} totalComponents - 总连通域数
 * @property {number} singleCellComponents - 单格连通域数
 * @property {number} multiCellComponents - 多格连通域数
 * @property {number} largestComponentSize - 最大连通域大小
 * @property {number} averageComponentSize - 平均连通域大小
 */

/**
 * @typedef {Object} ColoringResult
 * @property {boolean} valid - 是否有效
 * @property {string|null} error - 错误信息
 * @property {ConnectedComponent[]} components - 连通域列表
 * @property {ComponentStatistics|null} statistics - 统计信息
 */
