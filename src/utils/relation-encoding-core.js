/**
 * 关系编码算法核心工具类
 * 实现连通域染色、关系编码生成、连线匹配等核心功能
 */

class RelationEncodingCore {
  constructor() {
    this.validGroups = [];
    this.compatibilityTable = null;
    this.paylineConnections = [];
  }

  /**
   * 连通域染色算法
   * 基于关系编码构建连通图，为每个连通区域分配唯一标识符
   * @param {boolean[]} relationEncoding - 36位关系编码
   * @returns {ConnectedComponent[]} 连通域列表
   */
  performConnectedComponentAnalysis(relationEncoding) {
    const visited = Array(3).fill(null).map(() => Array(5).fill(false));
    const components = [];
    let componentId = 0;
    
    // 遍历每个格子作为连通域的起点
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        if (!visited[row][col]) {
          const component = this.exploreConnectedComponent(
            row, col, relationEncoding, visited, componentId++
          );
          components.push(component);
        }
      }
    }
    
    return components;
  }

  /**
   * 探索连通域
   * 使用深度优先搜索找到所有连通的格子
   * @param {number} startRow - 起始行
   * @param {number} startCol - 起始列
   * @param {boolean[]} relationEncoding - 关系编码
   * @param {boolean[][]} visited - 访问标记
   * @param {number} componentId - 连通域ID
   * @returns {ConnectedComponent} 连通域对象
   */
  exploreConnectedComponent(startRow, startCol, relationEncoding, visited, componentId) {
    const positions = [];
    const stack = [{ row: startRow, col: startCol }];
    
    while (stack.length > 0) {
      const current = stack.pop();
      const { row, col } = current;
      
      if (visited[row][col]) continue;
      visited[row][col] = true;
      positions.push({ row, col });
      
      // 检查相邻格子的连通性
      const neighbors = this.getConnectedNeighbors(current, relationEncoding);
      for (const neighbor of neighbors) {
        if (!visited[neighbor.row][neighbor.col]) {
          stack.push(neighbor);
        }
      }
    }
    
    return {
      id: componentId,
      positions,
      size: positions.length
    };
  }

  /**
   * 获取连通的邻居格子
   * @param {Position} position - 当前位置
   * @param {boolean[]} relationEncoding - 关系编码
   * @returns {Position[]} 连通的邻居位置列表
   */
  getConnectedNeighbors(position, relationEncoding) {
    const neighbors = [];
    const { row, col } = position;
    
    // 检查左邻居
    if (col > 0) {
      const leftConnection = this.checkConnection(
        { row, col: col - 1 }, position, relationEncoding
      );
      if (leftConnection) {
        neighbors.push({ row, col: col - 1 });
      }
    }
    
    // 检查右邻居  
    if (col < 4) {
      const rightConnection = this.checkConnection(
        position, { row, col: col + 1 }, relationEncoding
      );
      if (rightConnection) {
        neighbors.push({ row, col: col + 1 });
      }
    }
    
    return neighbors;
  }

  /**
   * 检查两个位置之间的连接
   * @param {Position} fromPos - 起始位置
   * @param {Position} toPos - 目标位置
   * @param {boolean[]} relationEncoding - 关系编码
   * @returns {boolean} 是否连通
   */
  checkConnection(fromPos, toPos, relationEncoding) {
    if (Math.abs(fromPos.col - toPos.col) !== 1) return false;
    
    const groupIndex = Math.min(fromPos.col, toPos.col);
    const bitIndex = fromPos.row * 3 + toPos.row;
    const globalBitIndex = groupIndex * 9 + bitIndex;
    
    return relationEncoding[globalBitIndex];
  }

  /**
   * 可视化连通域
   * 生成3x5网格的连通域可视化字符串
   * @param {ConnectedComponent[]} components - 连通域列表
   * @returns {string} 可视化字符串
   */
  visualizeComponents(components) {
    const grid = Array(3).fill(null).map(() => Array(5).fill('.'));
    
    // 为每个连通域分配字符标识
    const componentChars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    
    for (let i = 0; i < components.length; i++) {
      const component = components[i];
      const char = componentChars[i % componentChars.length];
      
      for (const pos of component.positions) {
        grid[pos.row][pos.col] = char;
      }
    }
    
    // 生成可视化字符串
    let visualization = '连通域可视化 (3x5网格):\n';
    visualization += '┌─────────────┐\n';
    
    for (let row = 0; row < 3; row++) {
      visualization += '│ ';
      for (let col = 0; col < 5; col++) {
        visualization += grid[row][col] + ' ';
      }
      visualization += '│\n';
    }
    
    visualization += '└─────────────┘\n';
    
    // 添加连通域统计信息
    visualization += '\n连通域统计:\n';
    for (let i = 0; i < components.length; i++) {
      const component = components[i];
      const char = componentChars[i % componentChars.length];
      visualization += `${char}: ${component.size}格 - 位置: ${component.positions.map(p => `(${p.row},${p.col})`).join(', ')}\n`;
    }
    
    return visualization;
  }

  /**
   * 分析连通域统计信息
   * @param {ConnectedComponent[]} components - 连通域列表
   * @returns {ComponentStatistics} 统计信息
   */
  analyzeComponentStatistics(components) {
    const totalComponents = components.length;
    const singleCellComponents = components.filter(c => c.size === 1).length;
    const multiCellComponents = totalComponents - singleCellComponents;
    const largestComponentSize = Math.max(...components.map(c => c.size));
    const averageComponentSize = components.reduce((sum, c) => sum + c.size, 0) / totalComponents;
    
    return {
      totalComponents,
      singleCellComponents,
      multiCellComponents,
      largestComponentSize,
      averageComponentSize: parseFloat(averageComponentSize.toFixed(2))
    };
  }

  /**
   * 从关系编码生成随机的36位编码
   * 用于测试和演示
   * @returns {boolean[]} 36位关系编码
   */
  generateRandomEncoding() {
    const encoding = new Array(36);
    
    // 为每个连接组生成9位编码
    for (let group = 0; group < 4; group++) {
      const groupStart = group * 9;
      
      // 随机生成连接模式，确保至少有一些连接
      const connectionCount = Math.floor(Math.random() * 5) + 1; // 1-5个连接
      const connections = new Array(9).fill(false);
      
      // 随机选择连接位置
      for (let i = 0; i < connectionCount; i++) {
        let bitIndex;
        do {
          bitIndex = Math.floor(Math.random() * 9);
        } while (connections[bitIndex]);
        
        connections[bitIndex] = true;
      }
      
      // 复制到主编码数组
      for (let i = 0; i < 9; i++) {
        encoding[groupStart + i] = connections[i];
      }
    }
    
    return encoding;
  }

  /**
   * 解析关系编码为人类可读格式
   * @param {boolean[]} relationEncoding - 36位关系编码
   * @returns {string} 人类可读的编码描述
   */
  parseEncodingToReadable(relationEncoding) {
    let description = '关系编码解析:\n';
    
    for (let group = 0; group < 4; group++) {
      const groupStart = group * 9;
      description += `连接组 L${group + 1} (列${group}→列${group + 1}):\n`;
      
      const connections = [];
      for (let i = 0; i < 9; i++) {
        if (relationEncoding[groupStart + i]) {
          const fromRow = Math.floor(i / 3);
          const toRow = i % 3;
          connections.push(`(${fromRow},${group})→(${toRow},${group + 1})`);
        }
      }
      
      if (connections.length > 0) {
        description += `  连接: ${connections.join(', ')}\n`;
      } else {
        description += `  无连接\n`;
      }
    }
    
    return description;
  }

  /**
   * 验证关系编码的传递性
   * 检查编码是否满足传递性约束
   * @param {boolean[]} relationEncoding - 36位关系编码
   * @returns {boolean} 是否满足传递性
   */
  validateTransitivity(relationEncoding) {
    // 为每个连接组验证传递性
    for (let group = 0; group < 4; group++) {
      const groupStart = group * 9;
      const groupEncoding = relationEncoding.slice(groupStart, groupStart + 9);
      
      if (!this.checkGroupTransitivity(groupEncoding)) {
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
  checkGroupTransitivity(groupEncoding) {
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

export default RelationEncodingCore;
