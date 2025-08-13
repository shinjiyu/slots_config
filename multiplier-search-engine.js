/**
 * 倍率搜索引擎 - 集成真实数据的版本
 * 基于calcPropertySymbols.js的计算逻辑
 */

import fs from "fs";
import { createRequire } from "module";
import path from "path";
import ColoringTest from "./src/utils/coloring-test.js";

const require = createRequire(import.meta.url);

export class MultiplierSearchEngine {
  constructor() {
    this.symbolMatrix = null;
    this.combinations3from8 = null;
    this.combinationsSignatures = null;
    this.symbolDatas = null;
    this.combinationsLoader = null;
    this.matrixSignatures = null;
    this.coloringTest = null;
    this.symbolsConfig = null;
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      // 加载组合加载器
      this.combinationsLoader = require("./src/config/load-combinations.cjs");

      // 加载元数据
      this.combinationsLoader.loadMetadata();

      // 获取symbol数据
      this.symbolDatas = this.combinationsLoader.symbolDatas;

      // 构建symbol矩阵
      this.buildSymbolMatrix();

      // 获取组合signatures
      this.combinationsSignatures =
        this.combinationsLoader.combinationsSignatures;

      // 生成3from8排列
      this.generatePermutations();

      // 加载matrix signatures数据
      this.loadMatrixSignatures();

      // 加载连接数据
      this.loadConnectionData();

      // 初始化连线检测工具
      this.coloringTest = new ColoringTest();

      // 加载符号配置
      this.loadSymbolsConfig();

      // 预处理所有编码的赔率数据
      await this.precomputeAllPayouts();

      this.isInitialized = true;
      console.log("MultiplierSearchEngine initialized successfully");
    } catch (error) {
      throw new Error("数据初始化失败: " + error.message);
    }
  }

  buildSymbolMatrix() {
    this.symbolMatrix = Array(8)
      .fill(null)
      .map(() => Array(4).fill(0));

    this.symbolDatas.forEach((symbolData, index) => {
      const payouts = symbolData.payouts;
      this.symbolMatrix[index][0] = payouts.two;
      this.symbolMatrix[index][1] = payouts.three;
      this.symbolMatrix[index][2] = payouts.four;
      this.symbolMatrix[index][3] = payouts.five;
    });
  }

  generatePermutations() {
    this.combinations3from8 = [];
    // 生成从8行中选3行的所有排列
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        if (j === i) continue;
        for (let k = 0; k < 8; k++) {
          if (k === i || k === j) continue;
          this.combinations3from8.push([i, j, k]);
        }
      }
    }
  }

  parseSignature(signature) {
    try {
      return JSON.parse(signature);
    } catch (error) {
      throw new Error("Invalid signature format: " + signature);
    }
  }

  calculateMatrixStatistics(matrix, symbolMatrix, combinations3from8) {
    const results = [];

    combinations3from8.forEach((combination) => {
      const [row1, row2, row3] = combination;

      // 构建3x4的子矩阵
      const subMatrix = [
        symbolMatrix[row1],
        symbolMatrix[row2],
        symbolMatrix[row3],
      ];

      let totalSum = 0;
      for (let j = 0; j < 3; j++) {
        let sum = 0;
        for (let i = 0; i < 4; i++) {
          sum += subMatrix[j][i] * matrix[i][j];
        }
        totalSum += sum;
      }

      results.push({
        combination: combination,
        symbolRows: [row1, row2, row3],
        subMatrix: subMatrix,
        result: totalSum,
      });
    });

    return results;
  }

  async searchByMultiplier(targetMultiplier, progressCallback = null) {
    await this.initialize();

    const matchingSignatures = [];
    const signatures = Object.keys(this.combinationsSignatures);
    const totalSignatures = signatures.length;

    console.log(
      `开始搜索倍率 ${targetMultiplier}，总共 ${totalSignatures} 个signatures`
    );

    for (let index = 0; index < signatures.length; index++) {
      const signature = signatures[index];

      // 报告进度
      if (progressCallback && (index + 1) % 10 === 0) {
        progressCallback({
          current: index + 1,
          total: totalSignatures,
          percentage: Math.round(((index + 1) / totalSignatures) * 100),
        });
      }

      try {
        const matrix = this.parseSignature(signature);
        const results = this.calculateMatrixStatistics(
          matrix,
          this.symbolMatrix,
          this.combinations3from8
        );

        // 查找匹配的结果
        const solutions = results.filter(
          (result) => result.result === targetMultiplier
        );

        if (solutions.length > 0) {
          matchingSignatures.push({
            signature,
            matrix,
            solutions,
            solutionCount: solutions.length,
            // 添加额外的统计信息
            allResults: results.length,
            minResult: Math.min(...results.map((r) => r.result)),
            maxResult: Math.max(...results.map((r) => r.result)),
            avgResult:
              results.reduce((sum, r) => sum + r.result, 0) / results.length,
          });

          console.log(`找到匹配: ${signature} (${solutions.length} 个解)`);
        }
      } catch (error) {
        console.warn("处理signature时出错:", signature, error.message);
      }
    }

    console.log(
      `搜索完成，找到 ${matchingSignatures.length} 个匹配的signatures`
    );
    return matchingSignatures;
  }

  // 批量搜索多个倍率
  async batchSearchByMultipliers(multipliers, progressCallback = null) {
    await this.initialize();

    const allResults = {};
    const totalWork =
      multipliers.length * Object.keys(this.combinationsSignatures).length;
    let currentWork = 0;

    for (const multiplier of multipliers) {
      const results = await this.searchByMultiplier(multiplier, (progress) => {
        currentWork =
          multipliers.indexOf(multiplier) *
            Object.keys(this.combinationsSignatures).length +
          progress.current;
        if (progressCallback) {
          progressCallback({
            current: currentWork,
            total: totalWork,
            percentage: Math.round((currentWork / totalWork) * 100),
            currentMultiplier: multiplier,
          });
        }
      });

      allResults[multiplier] = results;
    }

    return allResults;
  }

  // 获取所有可能的倍率值范围
  async getMultiplierRange() {
    await this.initialize();

    const allMultipliers = new Set();
    const signatures = Object.keys(this.combinationsSignatures);

    // 采样一小部分signature来估算范围
    const sampleSize = Math.min(50, signatures.length);
    const sampleSignatures = signatures.slice(0, sampleSize);

    for (const signature of sampleSignatures) {
      try {
        const matrix = this.parseSignature(signature);
        const results = this.calculateMatrixStatistics(
          matrix,
          this.symbolMatrix,
          this.combinations3from8
        );

        results.forEach((result) => {
          allMultipliers.add(result.result);
        });
      } catch (error) {
        console.warn("处理signature时出错:", signature, error.message);
      }
    }

    const sortedMultipliers = Array.from(allMultipliers).sort((a, b) => a - b);

    return {
      min: sortedMultipliers[0],
      max: sortedMultipliers[sortedMultipliers.length - 1],
      count: sortedMultipliers.length,
      sample: sortedMultipliers.slice(0, 20), // 返回前20个作为示例
      estimated: true, // 标记这是基于采样的估算
    };
  }

  // 加载matrix signatures数据
  loadMatrixSignatures() {
    try {
      const signaturesPath = path.join("output", "matrix-signatures.json");
      if (fs.existsSync(signaturesPath)) {
        const data = fs.readFileSync(signaturesPath, "utf8");
        this.matrixSignatures = JSON.parse(data);
        console.log(
          `已加载 ${this.matrixSignatures.signatureCount} 个matrix signatures`
        );
      } else {
        console.warn("matrix-signatures.json 文件不存在");
        this.matrixSignatures = { signatures: {} };
      }
    } catch (error) {
      console.error("加载matrix signatures失败:", error);
      this.matrixSignatures = { signatures: {} };
    }
  }

  // 通过连接编码序号查询signature
  searchSignatureByEncodingId(encodingId) {
    try {
      // 连接编码序号 - 1 = 数组索引
      const arrayIndex = encodingId - 1;

      if (!this.matrixSignatures || !this.matrixSignatures.signatures) {
        return {
          success: false,
          error: `matrix signatures数据未加载`,
          encodingId: encodingId,
          signature: null,
        };
      }

      // 遍历所有signature，找到包含该索引的signature
      for (const [signatureStr, indices] of Object.entries(
        this.matrixSignatures.signatures
      )) {
        if (indices.includes(arrayIndex)) {
          const signature = JSON.parse(signatureStr);
          return {
            success: true,
            encodingId: encodingId,
            arrayIndex: arrayIndex,
            signature: signature,
            signatureString: signatureStr,
            allEncodingIds: indices.map((idx) => idx + 1),
            totalCount: indices.length,
          };
        }
      }

      return {
        success: false,
        error: `未找到连接编码序号 ${encodingId} 对应的signature`,
        encodingId: encodingId,
        arrayIndex: arrayIndex,
        signature: null,
      };
    } catch (error) {
      return {
        success: false,
        error: `查询失败: ${error.message}`,
        encodingId: encodingId,
        signature: null,
      };
    }
  }

  // 加载组合数据和连接线数据
  loadConnectionData() {
    try {
      // 加载payline连接数据
      const paylineConnectionsPath = path.join(
        "src",
        "config",
        "payline-connections.json"
      );
      if (fs.existsSync(paylineConnectionsPath)) {
        const data = fs.readFileSync(paylineConnectionsPath, "utf8");
        this.paylineConnections = JSON.parse(data);
        console.log(
          `已加载 ${this.paylineConnections.paylineConnections.length} 条payline连接`
        );
      } else {
        console.warn("payline-connections.json 文件不存在");
        this.paylineConnections = { paylineConnections: [] };
      }

      // 加载组合chunks数据（按需加载）
      this.slotCombinationsPath = path.join(
        "src",
        "config",
        "slot-combinations-chunks"
      );
    } catch (error) {
      console.error("加载连接数据失败:", error);
      this.paylineConnections.paylineConnections = { paylineConnections: [] };
    }
  }

  // 查询连接编码序号
  async getConnectionEncoding(signature) {
    if (!this.matrixSignatures || !this.matrixSignatures.signatures) {
      throw new Error("Matrix signatures数据未加载");
    }

    // 查找匹配的signature
    const encodings = this.matrixSignatures.signatures[signature];

    if (!encodings) {
      return {
        found: false,
        message: "未找到匹配的连接编码",
        signature,
        encodings: [],
        count: 0,
      };
    }

    return {
      found: true,
      signature,
      encodings: Array.isArray(encodings) ? encodings : [],
      count: Array.isArray(encodings) ? encodings.length : 0,
      message: `找到 ${
        Array.isArray(encodings) ? encodings.length : 0
      } 个连接编码`,
      // 提供一些统计信息
      statistics: this.calculateEncodingStatistics(encodings),
    };
  }

  // 计算编码统计信息
  calculateEncodingStatistics(encodings) {
    if (!Array.isArray(encodings) || encodings.length === 0) {
      return null;
    }

    const sorted = [...encodings].sort((a, b) => a - b);
    return {
      min: sorted[0],
      max: sorted[sorted.length - 1],
      count: sorted.length,
      range: sorted[sorted.length - 1] - sorted[0],
      // 提供一些示例编码（前10个和后10个）
      sampleFirst: sorted.slice(0, Math.min(10, sorted.length)),
      sampleLast:
        sorted.length > 10
          ? sorted.slice(-10)
          : sorted.slice(0, Math.min(10, sorted.length)),
    };
  }

  // 根据连接编码序号查找组合数据
  async findCombinationById(encodingId) {
    try {
      // 确定应该在哪个chunk文件中查找
      const chunkFiles = [
        "combinations-chunk-1.json",
        "combinations-chunk-2.json",
        "combinations-chunk-3.json",
        "combinations-chunk-4.json",
        "combinations-chunk-5.json",
        "combinations-chunk-6.json",
      ];

      for (const chunkFile of chunkFiles) {
        const chunkPath = path.join(this.slotCombinationsPath, chunkFile);
        if (fs.existsSync(chunkPath)) {
          const data = fs.readFileSync(chunkPath, "utf8");
          const combinations = JSON.parse(data);

          // 在这个chunk中查找
          const found = combinations.find((item) => item.id === encodingId);
          if (found) {
            return found;
          }
        }
      }

      return null;
    } catch (error) {
      console.error("查找组合数据失败:", error);
      return null;
    }
  }

  // 根据连接编码序号生成可视化数据
  async generateEncodingVisualization(encodingId) {
    try {
      // 查找组合数据
      const combination = await this.findCombinationById(encodingId);
      if (!combination) {
        return {
          success: false,
          error: "未找到对应的连接编码数据",
          encodingId,
        };
      }

      // 查找对应的signature
      const signatureResult = this.searchSignatureByEncodingId(encodingId);
      let signatureInfo = null;
      if (signatureResult.success) {
        signatureInfo = {
          signature: signatureResult.signature,
          signatureString: signatureResult.signatureString,
          allEncodingIds: signatureResult.allEncodingIds,
          totalCount: signatureResult.totalCount,
          arrayIndex: signatureResult.arrayIndex,
        };
      }

      // 解析编码字符串
      const encoding = combination.encoding;
      const groups = combination.groups;

      // 创建3x5的网格来表示连接状态（3行5列）
      const gridWidth = 5;
      const gridHeight = 3;
      const grid = Array(gridHeight)
        .fill(null)
        .map(() => Array(gridWidth).fill(false));

      // 根据编码字符串填充网格
      // 编码代表4个连接组之间的关系，需要正确解析为3x5网格的连接状态
      this.parseEncodingToGrid(encoding, grid, groups);

      // 生成连接路径
      const connections = this.generateConnectionPaths(grid, groups);

      // 计算连接统计信息
      const connectionCount = grid.connections ? grid.connections.length : 0;
      const paylineCount = connections.length;
      const activePositions = grid
        .flat()
        .filter((cell) => cell === true).length;
      const componentCount = grid.connectedComponents
        ? grid.connectedComponents.componentCount
        : 0;

      return {
        success: true,
        encodingId,
        combination,
        signatureInfo, // 添加signature信息
        visualization: {
          grid,
          gridWidth,
          gridHeight,
          connections: grid.connections || [], // 使用parseEncodingToGrid生成的连接
          paylines: connections, // 使用generateConnectionPaths生成的payline
          connectedComponents: grid.connectedComponents || null, // 连通域信息
          connectionCount,
          paylineCount,
          activePositions,
          componentCount,
          encoding,
          groups,
          // 添加一些元数据
          metadata: {
            hasZeroGroups: combination.hasZeroGroups,
            zeroCount: combination.zeroCount,
            encodingLength: encoding.length,
            activeBits: encoding.split("1").length - 1,
          },
        },
      };
    } catch (error) {
      console.error("生成编码可视化失败:", error);
      return {
        success: false,
        error: error.message,
        encodingId,
      };
    }
  }

  // 生成连接路径
  generateConnectionPaths(grid, groups) {
    const connections = [];
    const gridHeight = grid.length;
    const gridWidth = grid[0].length;

    // 基于payline连接数据生成路径
    if (
      this.paylineConnections.paylineConnections &&
      this.paylineConnections.paylineConnections.paylineConnections
    ) {
      // 选择前几条连接线来可视化
      const maxLines = Math.min(
        5,
        this.paylineConnections.paylineConnections.paylineConnections.length
      );

      for (let i = 0; i < maxLines; i++) {
        const payline =
          this.paylineConnections.paylineConnections.paylineConnections[i];
        const path = [];

        // 根据payline的positions生成路径
        if (payline.positions) {
          for (const pos of payline.positions) {
            if (pos.row < gridHeight && pos.col < gridWidth) {
              path.push({
                row: pos.row,
                col: pos.col,
                active: grid[pos.row][pos.col],
              });
            }
          }
        }

        if (path.length > 0) {
          connections.push({
            lineId: payline.lineId,
            lineName: payline.lineName || `Line ${payline.lineId}`,
            path,
            color: this.getLineColor(i),
            active: path.some((p) => p.active),
          });
        }
      }
    }

    return connections;
  }

  // 获取连接线颜色
  getLineColor(index) {
    const colors = [
      "#FF6B6B", // 红色
      "#4ECDC4", // 青色
      "#45B7D1", // 蓝色
      "#96CEB4", // 绿色
      "#FFEAA7", // 黄色
      "#DDA0DD", // 紫色
      "#98D8C8", // 薄荷绿
      "#F7DC6F", // 浅黄
      "#BB8FCE", // 淡紫
      "#85C1E9", // 浅蓝
    ];
    return colors[index % colors.length];
  }

  // 解析36位编码字符串到3x5网格
  parseEncodingToGrid(encoding, grid, groups) {
    // 根据关系编码算法文档，36位编码表示4个连接组（L1-L4）
    // 每组9位，表示相邻列之间的连接关系
    // bit=1表示符号相同（有连接），bit=0表示符号不同（无连接）

    const gridHeight = 3;
    const gridWidth = 5;

    // 初始化所有位置为false（无连接）
    for (let row = 0; row < gridHeight; row++) {
      for (let col = 0; col < gridWidth; col++) {
        grid[row][col] = false;
      }
    }

    // 如果编码不足36位，补充为36位
    const fullEncoding = encoding.padEnd(36, "0");

    // 存储连接信息，用于可视化连接线
    const connections = [];

    // 解析4个连接组（每组9位）
    for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
      const groupStart = groupIndex * 9;
      const leftCol = groupIndex;
      const rightCol = groupIndex + 1;

      // 检查列边界
      if (rightCol >= gridWidth) break;

      // 解析该组的9个连接位
      for (let bitIndex = 0; bitIndex < 9; bitIndex++) {
        const globalBitIndex = groupStart + bitIndex;
        if (globalBitIndex >= fullEncoding.length) break;

        const hasConnection = fullEncoding[globalBitIndex] === "1";

        if (hasConnection) {
          // 计算连接的源行和目标行
          const fromRow = Math.floor(bitIndex / 3);
          const toRow = bitIndex % 3;

          // 记录连接关系
          connections.push({
            from: { row: fromRow, col: leftCol },
            to: { row: toRow, col: rightCol },
            groupIndex: groupIndex,
            bitIndex: bitIndex,
          });

          // 在网格中标记有连接的位置
          if (fromRow < gridHeight && toRow < gridHeight) {
            grid[fromRow][leftCol] = true;
            grid[toRow][rightCol] = true;
          }
        }
      }
    }

    // 将连接信息添加到grid对象中，供前端使用
    grid.connections = connections;
    grid.encoding = fullEncoding;

    // 分析连通域并为每个位置分配颜色
    grid.connectedComponents = this.analyzeConnectedComponents(
      grid,
      connections
    );
  }

  // 分析连通域并为每个位置分配颜色
  analyzeConnectedComponents(grid, connections) {
    const gridHeight = grid.length;
    const gridWidth = grid[0].length;

    // 创建位置到组件ID的映射
    const positionToComponent = {};
    const componentColors = {};

    // 使用Union-Find算法来找连通域
    const parent = {};

    function find(pos) {
      if (parent[pos] !== pos) {
        parent[pos] = find(parent[pos]);
      }
      return parent[pos];
    }

    function union(pos1, pos2) {
      const root1 = find(pos1);
      const root2 = find(pos2);
      if (root1 !== root2) {
        parent[root2] = root1;
      }
    }

    // 初始化所有激活位置
    for (let row = 0; row < gridHeight; row++) {
      for (let col = 0; col < gridWidth; col++) {
        if (grid[row][col]) {
          const pos = `${row},${col}`;
          parent[pos] = pos;
        }
      }
    }

    // 根据连接信息合并连通域
    connections.forEach((conn) => {
      const pos1 = `${conn.from.row},${conn.from.col}`;
      const pos2 = `${conn.to.row},${conn.to.col}`;
      if (parent[pos1] && parent[pos2]) {
        union(pos1, pos2);
      }
    });

    // 为每个连通域分配颜色和数字ID
    const componentRoots = new Set();
    Object.keys(parent).forEach((pos) => {
      componentRoots.add(find(pos));
    });

    // 将 componentRoots 转换为数组并排序，确保顺序一致
    const sortedComponentRoots = Array.from(componentRoots).sort();

    // 创建位置字符串到数字ID的映射，使用与 coloring-test.js 一致的顺序
    const rootToNumericId = {};
    sortedComponentRoots.forEach((root, index) => {
      rootToNumericId[root] = index; // 使用数组索引，从0开始
    });

    const colors = [
      "#FF6B6B", // 红色
      "#4ECDC4", // 青色
      "#45B7D1", // 蓝色
      "#96CEB4", // 绿色
      "#FFEAA7", // 黄色
      "#DDA0DD", // 紫色
      "#FF8C69", // 橙色
      "#98D8C8", // 薄荷绿
      "#F7DC6F", // 浅黄
      "#BB8FCE", // 淡紫
      "#85C1E9", // 浅蓝
      "#F8BBD9", // 粉色
    ];

    // 为每个位置分配颜色和数字ID
    for (let row = 0; row < gridHeight; row++) {
      for (let col = 0; col < gridWidth; col++) {
        if (grid[row][col]) {
          const pos = `${row},${col}`;
          const root = find(pos);
          const numericId = rootToNumericId[root];
          positionToComponent[pos] = {
            componentId: numericId, // 使用与 coloring-test.js 一致的ID
            color: colors[numericId % colors.length],
          };
        }
      }
    }

    // 构建 componentColors 映射
    sortedComponentRoots.forEach((root, index) => {
      componentColors[index] = colors[index % colors.length];
    });

    return {
      positionToComponent,
      componentColors,
      componentCount: sortedComponentRoots.length,
      componentRoots: sortedComponentRoots,
    };
  }

  // 根据payline连接增强网格显示
  enhanceGridWithPaylineConnections(grid, groups) {
    // 如果有payline连接数据，使用它来优化网格显示
    if (
      this.paylineConnections.paylineConnections &&
      this.paylineConnections.paylineConnections.paylineConnections
    ) {
      const paylines =
        this.paylineConnections.paylineConnections.paylineConnections.slice(
          0,
          5
        );

      for (const payline of paylines) {
        if (payline.positions && payline.positions.length >= 2) {
          // 标记payline路径上的所有位置
          for (const pos of payline.positions) {
            if (pos.row < grid.length && pos.col < grid[0].length) {
              grid[pos.row][pos.col] = true;
            }
          }
        }
      }
    }
  }

  // 加载符号配置
  loadSymbolsConfig() {
    try {
      const configPath = path.join(
        process.cwd(),
        "src",
        "config",
        "symbols_config.json"
      );
      const configData = fs.readFileSync(configPath, "utf8");
      this.symbolsConfig = JSON.parse(configData);
      console.log(
        `已加载符号配置: ${Object.keys(this.symbolsConfig).length} 种符号`
      );
    } catch (error) {
      console.warn("加载符号配置失败:", error.message);
      this.symbolsConfig = {};
    }
  }

  // 计算signature的所有可能赔率
  async calculateSignaturePayouts(signature) {
    if (!this.matrixSignatures || !signature) {
      throw new Error("Signature数据未加载或signature为空");
    }

    // 从matrix signatures中找到对应的连接编码ID列表
    const signatureData = this.matrixSignatures.signatures[signature];
    if (!signatureData || !Array.isArray(signatureData)) {
      throw new Error(`未找到signature对应的数据: ${signature}`);
    }

    console.log(`计算signature ${signature} 的所有可能赔率...`);
    console.log(`涉及 ${signatureData.length} 个连接编码ID`);

    const allPayouts = new Set();
    const payoutDetails = [];

    // 遍历每个连接编码ID
    for (let i = 0; i < Math.min(signatureData.length, 50); i++) {
      // 限制数量以避免过长计算
      const encodingId = signatureData[i] + 1; // 数组索引转换为编码ID

      try {
        // 构建测试案例
        const testCase = await this.buildTestCaseFromEncodingId(encodingId);
        if (!testCase) continue;

        // 运行连线检测
        const detectionResult = this.coloringTest.testSingleCase(
          testCase,
          this.paylineConnections.paylineConnections,
          0,
          false
        );

        if (!detectionResult.valid || !detectionResult.matchResult) continue;

        // 计算所有可能的符号分配和对应赔率
        const symbolAllocations = this.generateAllSymbolAllocations(
          detectionResult.matchResult
        );

        for (const allocation of symbolAllocations) {
          allPayouts.add(allocation.totalPayout);
          payoutDetails.push({
            encodingId,
            allocation: allocation.symbols,
            totalPayout: allocation.totalPayout,
            componentDetails: allocation.details,
          });
        }
      } catch (error) {
        console.warn(`处理编码ID ${encodingId} 时出错:`, error.message);
      }
    }

    const sortedPayouts = Array.from(allPayouts).sort((a, b) => a - b);

    return {
      signature,
      possiblePayouts: sortedPayouts,
      payoutCount: sortedPayouts.length,
      minPayout: sortedPayouts[0] || 0,
      maxPayout: sortedPayouts[sortedPayouts.length - 1] || 0,
      sampleDetails: payoutDetails.slice(0, 10), // 返回前10个详细示例
    };
  }

  // 基于连线检测结果生成所有可能的符号分配
  generateAllSymbolAllocations(matchResult) {
    // 如果传入的是 ColoringTest 的完整结果，提取实际的匹配数据
    const actualMatchResult = matchResult.matchResult || matchResult;

    const symbolTypes = this.symbolsConfig.map((symbol) => symbol.id);
    const componentIds = Object.keys(actualMatchResult);
    const allocations = [];

    // 生成所有可能的符号组合
    const generateCombinations = (index, currentAllocation) => {
      if (index >= componentIds.length) {
        // 计算当前分配的总赔率
        const totalPayout = this.calculateAllocationPayout(
          actualMatchResult,
          currentAllocation
        );
        const details = this.getComponentDetails(
          actualMatchResult,
          currentAllocation
        );

        allocations.push({
          symbols: { ...currentAllocation },
          totalPayout,
          details,
        });
        return;
      }

      const componentId = componentIds[index];
      for (const symbolType of symbolTypes) {
        currentAllocation[componentId] = symbolType;
        generateCombinations(index + 1, currentAllocation);
      }
    };

    generateCombinations(0, {});

    // 去重相同赔率的分配
    const uniquePayouts = {};
    for (const allocation of allocations) {
      const key = allocation.totalPayout;
      if (!uniquePayouts[key] || Math.random() < 0.5) {
        // 随机保留一个代表
        uniquePayouts[key] = allocation;
      }
    }

    return Object.values(uniquePayouts);
  }

  // 计算分配方案的总赔率
  calculateAllocationPayout(matchResult, allocation) {
    let totalPayout = 0;

    for (const [componentId, matches] of Object.entries(matchResult)) {
      const symbolType = allocation[componentId];
      const symbolConfig = this.symbolsConfig.find(
        (symbol) => symbol.id === symbolType
      );

      if (!symbolConfig) continue;

      for (const match of matches) {
        const lengthKey = this.getLengthKey(match.matchLength);
        const payout = symbolConfig?.payouts?.[lengthKey] || 0;
        totalPayout += payout;
      }
    }

    return totalPayout;
  }

  // 获取组件详细信息
  getComponentDetails(matchResult, allocation) {
    const details = [];

    for (const [componentId, matches] of Object.entries(matchResult)) {
      const symbolType = allocation[componentId];
      const symbolConfig = this.symbolsConfig.find(
        (symbol) => symbol.id === symbolType
      );

      let componentPayout = 0;
      const matchDetails = [];

      for (const match of matches) {
        const lengthKey = this.getLengthKey(match.matchLength);
        const payout = symbolConfig?.payouts?.[lengthKey] || 0;
        componentPayout += payout;

        matchDetails.push({
          lineId: match.lineId,
          length: match.matchLength,
          payout,
        });
      }

      details.push({
        componentId,
        symbol: symbolType,
        matches: matchDetails,
        totalPayout: componentPayout,
      });
    }

    return details;
  }

  // 根据目标赔率获取符号分配方案
  async getSymbolAllocationForPayout(encodingId, targetPayout) {
    try {
      console.log(`🎯 getSymbolAllocationForPayout 开始执行`);
      console.log(`📊 编码ID: ${encodingId}, 目标赔率: ${targetPayout}`);

      // 构建测试案例
      const testCase = await this.buildTestCaseFromEncodingId(encodingId);
      if (!testCase) {
        throw new Error(`无法构建编码ID ${encodingId} 的测试案例`);
      }
      console.log(`✅ 测试案例构建成功:`, testCase);

      // 运行连线检测
      const detectionResult = this.coloringTest.testSingleCase(
        testCase,
        this.paylineConnections.paylineConnections,
        0,
        false
      );
      console.log(`🔍 连线检测结果:`, detectionResult);

      if (!detectionResult.valid || !detectionResult.matchResult) {
        throw new Error(`编码ID ${encodingId} 的连线检测失败`);
      }

      // 生成所有可能的符号分配
      const allocations = this.generateAllSymbolAllocations(
        detectionResult.matchResult
      );
      console.log(`🎲 生成的符号分配:`, allocations);

      // 找到最接近目标赔率的分配
      let bestAllocation = null;
      let minDiff = Infinity;

      for (const allocation of allocations) {
        const diff = Math.abs(allocation.totalPayout - targetPayout);
        if (diff < minDiff) {
          minDiff = diff;
          bestAllocation = allocation;
        }
      }

      if (!bestAllocation) {
        throw new Error(`未找到赔率 ${targetPayout} 的符号分配方案`);
      }

      console.log(`🎯 最佳分配方案:`, bestAllocation);
      console.log(`🎨 符号分配:`, bestAllocation.symbols);

      // 生成可视化数据
      const visualization = await this.generateEncodingVisualization(
        encodingId
      );
      console.log(`🔍 可视化数据:`, visualization);

      const result = {
        encodingId,
        targetPayout,
        actualPayout: bestAllocation.totalPayout,
        symbolAllocation: bestAllocation.symbols,
        componentDetails: bestAllocation.details,
        deviation: minDiff,
        visualization: visualization.success
          ? visualization.visualization
          : null,
      };

      console.log(`📤 返回结果:`, result);
      return result;
    } catch (error) {
      console.error(`❌ getSymbolAllocationForPayout 失败:`, error);
      throw new Error(`获取符号分配失败: ${error.message}`);
    }
  }

  // 构建编码ID对应的测试案例
  async buildTestCaseFromEncodingId(encodingId) {
    try {
      const encoding = await this.getEncodingByIndexId(encodingId - 1); // 编码ID转数组索引
      if (!encoding) {
        return null;
      }

      return {
        index: encodingId,
        relationEncoding: encoding.map((bit) => Boolean(bit)),
      };
    } catch (error) {
      console.warn(`构建测试案例失败 (ID: ${encodingId}):`, error.message);
      return null;
    }
  }

  // 根据数组索引获取编码数据
  async getEncodingByIndexId(arrayIndex) {
    try {
      // 读取index文件确定数据在哪个chunk中
      const indexPath = path.join(
        "src",
        "config",
        "slot-combinations-index.json"
      );
      const indexData = JSON.parse(fs.readFileSync(indexPath, "utf8"));

      // 查找包含这个索引的chunk (注意：arrayIndex是从0开始，但chunks的startId/endId是从1开始)
      let targetChunk = null;
      const encodingId = arrayIndex + 1; // 转换为从1开始的ID
      for (const chunk of indexData.chunkFiles) {
        if (encodingId >= chunk.startId && encodingId <= chunk.endId) {
          targetChunk = chunk;
          break;
        }
      }

      if (!targetChunk) {
        console.warn(`索引 ${arrayIndex} 未找到对应的chunk`);
        return null;
      }

      // 读取对应的chunk文件
      const chunkPath = path.join(
        "src",
        "config",
        "slot-combinations-chunks",
        targetChunk.fileName
      );
      const chunkData = JSON.parse(fs.readFileSync(chunkPath, "utf8"));

      // 计算在chunk中的相对索引
      const relativeIndex = encodingId - targetChunk.startId;

      if (relativeIndex >= 0 && relativeIndex < chunkData.length) {
        const combination = chunkData[relativeIndex];

        // 从组合数据中提取编码
        if (combination.encoding && Array.isArray(combination.encoding)) {
          return combination.encoding;
        }

        // 如果没有直接的编码，尝试从groups构建
        if (combination.groups && Array.isArray(combination.groups)) {
          return this.buildEncodingFromGroups(combination.groups);
        }
      }

      console.warn(`索引 ${arrayIndex} 在chunk中未找到有效数据`);
      return null;
    } catch (error) {
      console.warn(`获取编码数据失败 (索引: ${arrayIndex}):`, error.message);
      return null;
    }
  }

  // 从组ID构建编码
  buildEncodingFromGroups(groups) {
    try {
      // 读取relation data来映射组ID到编码
      const relationDataPath = path.join(
        "src",
        "config",
        "precomputed-relation-data.json"
      );
      const relationData = JSON.parse(
        fs.readFileSync(relationDataPath, "utf8")
      );

      const encoding = new Array(36).fill(false);

      // 映射组ID到编码
      for (let i = 0; i < Math.min(4, groups.length); i++) {
        const groupId = groups[i];
        const group = relationData.validGroups.find((g) => g.id === groupId);

        if (group && group.encoding) {
          const startBit = i * 9;
          for (let j = 0; j < 9; j++) {
            encoding[startBit + j] = Boolean(group.encoding[j]);
          }
        }
      }

      return encoding;
    } catch (error) {
      console.warn("从组ID构建编码失败:", error.message);
      return null;
    }
  }

  // 获取长度对应的键名
  getLengthKey(length) {
    const lengthKeys = {
      2: "two",
      3: "three",
      4: "four",
      5: "five",
    };
    return lengthKeys[length] || null;
  }

  // 初始化演示数据
  initializeDemoData() {
    // 创建一些模拟的赔率到编码ID的映射
    const demoPayouts = [
      { payout: 9, encodingIds: [1, 3, 5] },
      { payout: 18, encodingIds: [1, 7, 11] },
      { payout: 50, encodingIds: [15, 23, 31] },
      { payout: 100, encodingIds: [45, 67, 89] },
      { payout: 150, encodingIds: [101, 203, 305] },
      { payout: 200, encodingIds: [407, 509, 611] },
      { payout: 300, encodingIds: [713, 815, 917] },
      { payout: 500, encodingIds: [1001, 1203, 1405] },
      { payout: 1000, encodingIds: [2001, 2003, 2005] },
    ];

    // 填充赔率到编码ID的映射
    for (const { payout, encodingIds } of demoPayouts) {
      this.payoutToEncodingIds.set(payout, encodingIds);

      // 同时填充编码ID到赔率的映射
      for (const encodingId of encodingIds) {
        if (!this.encodingIdToPayouts.has(encodingId)) {
          this.encodingIdToPayouts.set(encodingId, []);
        }
        this.encodingIdToPayouts.get(encodingId).push(payout);
      }
    }

    console.log(
      `初始化了 ${this.payoutToEncodingIds.size} 种演示赔率，覆盖 ${this.encodingIdToPayouts.size} 个编码`
    );
  }

  // 预处理所有编码的赔率数据
  async precomputeAllPayouts() {
    console.log("开始预处理所有编码的赔率数据...");
    const startTime = Date.now();

    // 初始化赔率映射表
    this.payoutToEncodingIds = new Map(); // 赔率 -> [编码ID列表]
    this.encodingIdToPayouts = new Map(); // 编码ID -> [赔率列表]

    try {
      // 读取索引文件
      const indexPath = path.join(
        "src",
        "config",
        "slot-combinations-index.json"
      );
      const indexData = JSON.parse(fs.readFileSync(indexPath, "utf8"));

      let processedCount = 0;
      const totalCount = indexData.totalCombinations;

      // 添加详细的失败统计
      const processingStats = {
        success: 0,
        skipped: {
          noEncoding: 0,
          invalidTestCase: 0,
          coloringFailed: 0,
          noMatches: 0,
          noPayouts: 0,
        },
      };

      // 遍历所有chunk文件
      const chunksToProcess = indexData.chunkFiles; // 处理所有chunk
      for (const chunkInfo of chunksToProcess) {
        console.log(
          `处理chunk: ${chunkInfo.fileName} (${chunkInfo.startId}-${chunkInfo.endId})`
        );

        const chunkPath = path.join(
          "src",
          "config",
          "slot-combinations-chunks",
          chunkInfo.fileName
        );
        const chunkData = JSON.parse(fs.readFileSync(chunkPath, "utf8"));

        // 处理每个编码
        for (let i = 0; i < chunkData.length; i++) {
          const encodingId = chunkInfo.startId + i;
          const combination = chunkData[i];

          if (combination && combination.encoding) {
            try {
              // 构建测试案例
              const testCase = this.buildTestCaseFromEncodingArray(
                combination.encoding
              );

              if (testCase && testCase.length === 36) {
                // 构建 testCase 对象格式
                const testCaseObj = {
                  relationEncoding: testCase,
                  index: encodingId,
                  groups: combination.groups,
                  hasZeroGroups: combination.hasZeroGroups,
                };

                // 运行连线检测
                const matchResult = this.coloringTest.testSingleCase(
                  testCaseObj,
                  this.paylineConnections.paylineConnections,
                  encodingId,
                  false // 禁用详细输出以避免日志过多
                );

                // 检查ColoringTest是否成功
                if (
                  matchResult &&
                  typeof matchResult === "object" &&
                  matchResult.valid === true &&
                  matchResult.matchResult &&
                  Object.keys(matchResult.matchResult).length > 0
                ) {
                  // 生成所有可能的符号分配
                  const allocations =
                    this.generateAllSymbolAllocations(matchResult);

                  if (allocations && allocations.length > 0) {
                    const payouts = allocations
                      .map((allocation) => allocation.totalPayout)
                      .filter((p) => p > 0);
                    const uniquePayouts = [...new Set(payouts)].sort(
                      (a, b) => a - b
                    );

                    // 存储编码ID到赔率的映射
                    this.encodingIdToPayouts.set(encodingId, uniquePayouts);

                    // 存储赔率到编码ID的映射
                    for (const payout of uniquePayouts) {
                      if (!this.payoutToEncodingIds.has(payout)) {
                        this.payoutToEncodingIds.set(payout, []);
                      }
                      this.payoutToEncodingIds.get(payout).push(encodingId);
                    }

                    processingStats.success++;
                  } else {
                    processingStats.skipped.noPayouts++;
                  }
                } else {
                  processingStats.skipped.noMatches++;
                }
              } else {
                processingStats.skipped.invalidTestCase++;
              }
            } catch (error) {
              processingStats.skipped.coloringFailed++;
            }
          } else {
            processingStats.skipped.noEncoding++;
          }

          processedCount++;

          // 每处理1000个显示进度
          if (processedCount % 1000 === 0) {
            const progress = ((processedCount / totalCount) * 100).toFixed(1);
            console.log(
              `预处理进度: ${processedCount}/${totalCount} (${progress}%)`
            );
          }
        }
      }

      const endTime = Date.now();
      const duration = ((endTime - startTime) / 1000).toFixed(1);

      console.log(`预处理完成! 用时: ${duration}秒`);
      console.log(`处理了 ${processedCount} 个编码`);
      console.log(`\n📊 处理结果统计:`);
      console.log(
        `✅ 成功处理: ${processingStats.success} (${(
          (processingStats.success / processedCount) *
          100
        ).toFixed(1)}%)`
      );
      console.log(`❌ 跳过原因:`);
      console.log(`   缺少编码数据: ${processingStats.skipped.noEncoding}`);
      console.log(
        `   测试案例无效: ${processingStats.skipped.invalidTestCase}`
      );
      console.log(`   连线检测失败: ${processingStats.skipped.coloringFailed}`);
      console.log(`   无匹配结果: ${processingStats.skipped.noMatches}`);
      console.log(`   无有效赔率: ${processingStats.skipped.noPayouts}`);
      console.log(`发现 ${this.payoutToEncodingIds.size} 种不同的赔率`);
      console.log(`有效编码 ${this.encodingIdToPayouts.size} 个`);

      // 保存预处理结果到文件 (可选)
      await this.savePrecomputedData();
    } catch (error) {
      console.error("预处理失败:", error);
      throw error;
    }
  }

  // 保存预处理数据到文件
  async savePrecomputedData() {
    try {
      const outputPath = path.join("output", "precomputed-payouts.json");

      const data = {
        timestamp: new Date().toISOString(),
        payoutToEncodingIds: Object.fromEntries(this.payoutToEncodingIds),
        encodingIdToPayouts: Object.fromEntries(this.encodingIdToPayouts),
        statistics: {
          totalPayouts: this.payoutToEncodingIds.size,
          totalValidEncodings: this.encodingIdToPayouts.size,
          payoutRange: {
            min: Math.min(...this.payoutToEncodingIds.keys()),
            max: Math.max(...this.payoutToEncodingIds.keys()),
          },
        },
      };

      fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), "utf8");
      console.log(`预处理数据已保存到: ${outputPath}`);
    } catch (error) {
      console.warn("保存预处理数据失败:", error);
    }
  }

  // 从编码数组构建测试案例
  buildTestCaseFromEncodingArray(encodingData) {
    let encodingArray;

    // 处理字符串格式的编码
    if (typeof encodingData === "string" && encodingData.length === 36) {
      encodingArray = encodingData.split("").map((bit) => bit === "1");
    }
    // 处理数组格式的编码
    else if (Array.isArray(encodingData) && encodingData.length === 36) {
      encodingArray = encodingData.map(
        (bit) => bit === "1" || bit === 1 || bit === true
      );
    } else {
      return null;
    }

    return encodingArray;
  }

  // 根据目标赔率查找最接近的编码ID列表
  findEncodingIdsByPayout(targetPayout, tolerance = 0.1) {
    if (!this.payoutToEncodingIds || this.payoutToEncodingIds.size === 0) {
      return { exactMatches: [], nearMatches: [] };
    }

    const exactMatches = this.payoutToEncodingIds.get(targetPayout) || [];
    const nearMatches = [];

    if (exactMatches.length === 0) {
      // 如果没有精确匹配，查找相近的赔率
      const allPayouts = Array.from(this.payoutToEncodingIds.keys()).sort(
        (a, b) => a - b
      );
      const toleranceValue = targetPayout * tolerance;

      for (const payout of allPayouts) {
        if (
          Math.abs(payout - targetPayout) <= toleranceValue &&
          payout !== targetPayout
        ) {
          const encodingIds = this.payoutToEncodingIds.get(payout) || [];
          nearMatches.push({
            payout: payout,
            encodingIds: encodingIds,
            deviation: Math.abs(payout - targetPayout),
          });
        }
      }

      // 按接近程度排序
      nearMatches.sort((a, b) => a.deviation - b.deviation);
    }

    return {
      targetPayout,
      exactMatches,
      nearMatches: nearMatches.slice(0, 10), // 最多返回10个最接近的
      tolerance,
    };
  }

  // 获取所有可用的赔率列表
  getAllAvailablePayouts() {
    if (!this.payoutToEncodingIds) {
      return [];
    }

    return Array.from(this.payoutToEncodingIds.keys()).sort((a, b) => a - b);
  }

  // 获取赔率统计信息
  getPayoutStatistics() {
    if (!this.payoutToEncodingIds || !this.encodingIdToPayouts) {
      return null;
    }

    const allPayouts = Array.from(this.payoutToEncodingIds.keys());

    return {
      totalUniquePayouts: allPayouts.length,
      totalValidEncodings: this.encodingIdToPayouts.size,
      payoutRange: {
        min: Math.min(...allPayouts),
        max: Math.max(...allPayouts),
      },
      averageEncodingsPerPayout:
        this.encodingIdToPayouts.size / allPayouts.length,
    };
  }

  // 导出搜索结果
  exportResults(results, filename = null) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const outputFile =
      filename || `multiplier-search-results-${timestamp}.json`;

    const outputDir = "output";
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const filePath = path.join(outputDir, outputFile);
    fs.writeFileSync(filePath, JSON.stringify(results, null, 2));

    console.log(`搜索结果已保存到: ${filePath}`);
    return filePath;
  }
}

// 创建默认实例
export const defaultSearchEngine = new MultiplierSearchEngine();

// 便捷的搜索函数
export async function searchMultiplier(
  targetMultiplier,
  progressCallback = null
) {
  return await defaultSearchEngine.searchByMultiplier(
    targetMultiplier,
    progressCallback
  );
}

export async function getMultiplierRange() {
  return await defaultSearchEngine.getMultiplierRange();
}
