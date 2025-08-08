/**
 * 连通域染色算法测试
 * 从真实数据中读取少量案例进行测试
 * 支持使用load-combinations.js加载器
 */

import fs from "fs";
import { createRequire } from "module";
import path from "path";
import { performColoring, visualizeComponents } from "./coloring-algorithm.js";

const require = createRequire(import.meta.url);

class ColoringTest {
  constructor() {
    this.dataPath = path.join(
      path.dirname(new URL(import.meta.url).pathname),
      "../config/slot-combinations.json"
    );
  }

  /**
   * 使用组合加载器运行染色测试
   * @param {Object} loaderAnalysis - 加载器分析结果
   * @param {number} testCount - 测试案例数量
   */
  async runTestWithLoader(loaderAnalysis, testCount = 10) {
    console.log("🧪 连通域染色算法测试 (组合加载器)");
    console.log("=".repeat(50));
    console.log(`测试案例数: ${testCount}\n`);

    try {
      // 从加载器分析结果中提取测试案例
      const testCases = this.extractTestCasesFromLoader(
        loaderAnalysis,
        loaderAnalysis.combinations.length
      );

      if (testCases.length === 0) {
        console.log("❌ 未找到有效的测试案例");
        return;
      }

      console.log(`✅ 成功加载 ${testCases.length} 个测试案例\n`);

      // 执行测试
      const results = [];
      for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        //console.log(`🔬 测试案例 ${i + 1}:`);
        //console.log("-".repeat(30));

        const result = this.testSingleCase(
          testCase,
          loaderAnalysis.paylines,
          i,
          false
        );
        if(result.valid)
        {
          results.push(result);
        }

      }

      // 汇总结果
      this.summarizeResults(results);

      let signatures = {};

      console.log("🔍 分析测试结果，生成矩阵签名...");
      results.forEach((r, resultIndex) => {
        if (resultIndex % 1000 === 0 || resultIndex === results.length - 1) {
          console.log(
            `   处理进度: ${resultIndex + 1}/${results.length} (${(
              ((resultIndex + 1) / results.length) *
              100
            ).toFixed(1)}%)`
          );
        }

        const matchResult = r.matchResult;
        // 初始化一个4*3矩阵
        const matrix = Array(4)
          .fill(null)
          .map(() => Array(3).fill(0));
        let index = 0;
        Object.entries(matchResult).forEach(([colorId, matches]) => {
          //console.log(`   颜色 ${colorId}: 匹配${JSON.stringify(matches)}`);

          matches.forEach((m) => {
            matrix[m.matchLength - 2][index] += 1;
          });

          if (index >= 3) {
            throw new Error("index >= 3");
          }
          index++;
        });

        // 为矩阵及其列置换结果设计唯一表示法
        const matrixSignature = this.generateMatrixSignature(matrix);
        if (!signatures[matrixSignature]) {
          signatures[matrixSignature] = [r.index];
        } else {
          signatures[matrixSignature].push(r.index);
        }
      });

      console.log(
        `📊 发现 ${Object.keys(signatures).length} 种不同的矩阵签名模式`
      );

      // 保存矩阵签名到本地文件
      console.log("💾 保存矩阵签名到本地文件...");
      const fs = await import("fs");
      const path = await import("path");

      const outputDir = "output";
      const outputFile = path.join(outputDir, "matrix-signatures.json");

      // 确保输出目录存在
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      // 准备保存的数据
      const signatureData = {
        timestamp: new Date().toISOString(),
        testCount: results.length,
        signatureCount: Object.keys(signatures).length,
        signatures: signatures,
      };

      // 写入文件
      fs.writeFileSync(outputFile, JSON.stringify(signatureData, null, 2));
      console.log(`✅ 矩阵签名已保存到: ${outputFile}`);
      console.log(`📈 共保存 ${Object.keys(signatures).length} 种签名模式`);
    } catch (error) {
      console.error("❌ 测试执行失败:", error.message);
      throw error;
    }
  }
  // 为矩阵及其列置换结果设计唯一表示法
  generateMatrixSignature(matrix) {
    const rows = matrix.length;
    const cols = matrix[0].length;

    // 生成所有可能的列排列
    const colPermutations = this.generatePermutations(
      Array.from({ length: cols }, (_, i) => i)
    );

    // 对每个列排列生成标准化表示
    const signatures = colPermutations.map((colPerm) => {
      // 对矩阵进行列置换
      const permutedMatrix = matrix.map((row) =>
        colPerm.map((colIndex) => row[colIndex])
      );

      // 将置换后的矩阵转换为字符串
      const matrixStr = JSON.stringify(permutedMatrix);
      return matrixStr;
    });

    // 返回字典序最小的签名作为唯一标识
    signatures.sort();
    return signatures[0];
  }

  // 生成数组的所有排列
  generatePermutations(arr) {
    if (arr.length <= 1) return [arr];

    const result = [];
    for (let i = 0; i < arr.length; i++) {
      const current = arr[i];
      const remaining = arr.slice(0, i).concat(arr.slice(i + 1));
      const perms = this.generatePermutations(remaining);

      for (const perm of perms) {
        result.push([current, ...perm]);
      }
    }

    return result;
  }
  /**
   * 从加载器分析结果中提取测试案例
   * @param {Object} loaderAnalysis - 加载器分析结果
   * @param {number} count - 测试案例数量
   * @returns {Array} 测试案例数组
   */
  extractTestCasesFromLoader(loaderAnalysis, count) {
    console.log("📖 从组合加载器提取测试案例...");

    if (
      !loaderAnalysis ||
      !loaderAnalysis.combinations ||
      !Array.isArray(loaderAnalysis.combinations)
    ) {
      console.log("⚠️ 加载器分析结果格式不正确，使用模拟数据");
      return this.generateMockTestCases(count);
    }

    const combinations = loaderAnalysis.combinations;
    console.log(`📊 加载器提供了 ${combinations.length} 个组合`);

    // 提取有效的测试案例
    const testCases = [];
    const step = Math.floor(combinations.length / count);

    for (let i = 0; i < count && i * step < combinations.length; i++) {
      const combination = combinations[i * step];

      // 从组合中构建关系编码
      const relationEncoding = this.buildEncodingFromCombinationWithLoader(
        combination,
        loaderAnalysis.connectionGroups
      );

      if (relationEncoding) {
        testCases.push({
          index: i * step,
          relationEncoding,
          originalData: combination,
          groups: combination.groups,
          hasZeroGroups: combination.hasZeroGroups,
        });
      }
    }

    if (testCases.length === 0) {
      console.log("⚠️ 未能从加载器提取有效测试案例，使用模拟数据");
      return this.generateMockTestCases(count);
    }

    return testCases;
  }

  /**
   * 使用加载器的连接组信息构建关系编码
   * @param {Object} combination - 组合数据
   * @param {Array} connectionGroups - 连接组数据
   * @returns {boolean[]} 关系编码
   */
  buildEncodingFromCombinationWithLoader(
    combination,
    connectionGroups,
    verbose = false
  ) {
    try {
      // 检查是否已有编码
      if (verbose) console.log("检查组合编码:", combination);
      if (combination.encoding && Array.isArray(combination.encoding)) {
        if (verbose) console.log("使用现有编码:", combination.encoding);
        return combination.encoding.map((bit) => Boolean(bit));
      }
      // 检查是否有组ID
      if (
        !combination.groups ||
        !Array.isArray(combination.groups) ||
        combination.groups.length === 0
      ) {
        if (verbose) console.log("组合缺少有效的组ID");
        return null;
      }
      if (verbose) console.log("从组ID构建编码:", combination.groups);
      // 从组ID构建编码
      const encoding = new Array(36).fill(false);
      // 映射组ID到编码
      for (let i = 0; i < Math.min(4, combination.groups.length); i++) {
        const groupId = combination.groups[i];
        const group = connectionGroups.find((g) => g && g.id === groupId);
        if (group && group.encoding) {
          const startBit = i * 9;
          if (verbose) console.log(`处理组 ${groupId}, 起始位: ${startBit}`);
          // 复制编码
          for (let j = 0; j < 9; j++) {
            encoding[startBit + j] = Boolean(group.encoding[j]);
          }
        } else {
          if (verbose) console.log(`找不到组 ${groupId} 或缺少编码`);
        }
      }
      if (verbose) console.log("生成的编码:", encoding);
      return encoding;
    } catch (error) {
      console.warn("构建编码失败:", error.message);
      return null;
    }
  }

  /**
   * 加载测试案例
   * @param {number} count - 案例数量
   * @returns {Promise<Array>} 测试案例数组
   */
  async loadTestCases(count) {
    console.log("📖 正在加载测试数据...");

    try {
      const data = await fs.promises.readFile(this.dataPath, "utf8");
      const jsonData = JSON.parse(data);

      // 检查是否为新格式数据
      if (
        jsonData &&
        jsonData.combinations &&
        Array.isArray(jsonData.combinations)
      ) {
        console.log("📊 检测到新格式数据结构");
        return this.extractTestCasesFromNewDataset(jsonData, count);
      }

      // 旧格式数据处理
      if (!Array.isArray(jsonData)) {
        throw new Error("数据格式错误：期望数组格式");
      }

      console.log(`📊 数据文件包含 ${jsonData.length} 条记录`);

      // 提取有效的测试案例
      const testCases = [];
      const step = Math.floor(jsonData.length / count);

      for (let i = 0; i < count && i * step < jsonData.length; i++) {
        const record = jsonData[i * step];
        const relationEncoding = this.extractRelationEncoding(record);

        if (relationEncoding) {
          testCases.push({
            index: i * step,
            relationEncoding,
            originalData: record,
          });
        }
      }

      return testCases;
    } catch (error) {
      if (error.code === "ENOENT") {
        console.log("⚠️  数据文件不存在，使用模拟数据进行测试");
        return this.generateMockTestCases(count);
      }
      throw error;
    }
  }

  /**
   * 从新数据集中提取测试案例
   * @param {Object} dataset - 新数据集
   * @param {number} count - 测试案例数量
   * @returns {Array} 测试案例数组
   */
  extractTestCasesFromNewDataset(dataset, count) {
    console.log("📖 从新数据集提取测试案例...");

    if (
      !dataset ||
      !dataset.combinations ||
      !Array.isArray(dataset.combinations)
    ) {
      console.log("⚠️ 数据集格式不正确，使用模拟数据");
      return this.generateMockTestCases(count);
    }

    const combinations = dataset.combinations;
    console.log(`📊 数据集包含 ${combinations.length} 个组合`);

    // 提取有效的测试案例
    const testCases = [];
    const step = Math.floor(combinations.length / count);

    for (let i = 0; i < count && i * step < combinations.length; i++) {
      const combination = combinations[i * step];

      // 从组合中构建关系编码
      const relationEncoding = this.buildEncodingFromCombination(combination);

      if (relationEncoding) {
        testCases.push({
          index: i * step,
          relationEncoding,
          originalData: combination,
          groups: combination.groups,
          hasZeroGroups: combination.hasZeroGroups,
        });
      }
    }

    if (testCases.length === 0) {
      console.log("⚠️ 未能从数据集提取有效测试案例，使用模拟数据");
      return this.generateMockTestCases(count);
    }

    return testCases;
  }

  /**
   * 从组合构建关系编码
   * @param {Object} combination - 组合数据
   * @returns {boolean[]} 关系编码
   */
  buildEncodingFromCombination(combination) {
    try {
      // 检查是否已有编码
      if (combination.encoding && Array.isArray(combination.encoding)) {
        return combination.encoding.map((bit) => Boolean(bit));
      }

      // 检查是否有组ID
      if (
        !combination.groups ||
        !Array.isArray(combination.groups) ||
        combination.groups.length === 0
      ) {
        return null;
      }

      // 从组ID构建编码
      const encoding = new Array(36).fill(false);
      const { validGroups } = JSON.parse(
        fs.readFileSync(
          path.join(
            process.cwd(),
            "src",
            "config",
            "precomputed-relation-data.json"
          ),
          "utf8"
        )
      );

      // 映射组ID到编码
      for (let i = 0; i < Math.min(4, combination.groups.length); i++) {
        const groupId = combination.groups[i];
        const groupIndex = validGroups.findIndex((g) => g.id === groupId);

        if (groupIndex >= 0) {
          const group = validGroups[groupIndex];
          const startBit = i * 9;

          // 复制编码
          if (group.encoding && Array.isArray(group.encoding)) {
            for (let j = 0; j < 9; j++) {
              encoding[startBit + j] = Boolean(group.encoding[j]);
            }
          }
        }
      }

      return encoding;
    } catch (error) {
      console.warn("构建编码失败:", error.message);
      return null;
    }
  }

  /**
   * 从记录中提取关系编码
   * @param {Object} record - 数据记录
   * @returns {boolean[]|null} 关系编码
   */
  extractRelationEncoding(record) {
    try {
      // 尝试多种可能的数据结构
      if (record.relationEncoding && Array.isArray(record.relationEncoding)) {
        return record.relationEncoding.map((bit) => Boolean(bit));
      }

      if (record.encoding && Array.isArray(record.encoding)) {
        return record.encoding.map((bit) => Boolean(bit));
      }

      if (record.connectionGroups && Array.isArray(record.connectionGroups)) {
        return this.buildEncodingFromGroups(record.connectionGroups);
      }

      // 如果有其他字段包含编码信息
      for (const key of Object.keys(record)) {
        const value = record[key];
        if (Array.isArray(value) && value.length === 36) {
          return value.map((bit) => Boolean(bit));
        }
      }

      return null;
    } catch (error) {
      console.warn(`提取关系编码失败:`, error.message);
      return null;
    }
  }

  /**
   * 从连接组构建编码
   * @param {Array} connectionGroups - 连接组数据
   * @returns {boolean[]} 关系编码
   */
  buildEncodingFromGroups(connectionGroups) {
    const encoding = new Array(36).fill(false);

    for (
      let groupIndex = 0;
      groupIndex < Math.min(4, connectionGroups.length);
      groupIndex++
    ) {
      const group = connectionGroups[groupIndex];
      const groupStart = groupIndex * 9;

      if (group.encoding && Array.isArray(group.encoding)) {
        for (let i = 0; i < Math.min(9, group.encoding.length); i++) {
          encoding[groupStart + i] = Boolean(group.encoding[i]);
        }
      }
    }

    return encoding;
  }

  /**
   * 生成模拟测试案例
   * @param {number} count - 案例数量
   * @returns {Array} 模拟测试案例
   */
  generateMockTestCases(count) {
    console.log("🎲 生成模拟测试数据...");

    const testCases = [];
    const patterns = [
      this.createHorizontalLinePattern(),
      this.createDiagonalPattern(),
      this.createComplexPattern(),
      this.createIslandPattern(),
      this.createRandomPattern(),
    ];

    for (let i = 0; i < count; i++) {
      const patternIndex = i % patterns.length;
      testCases.push({
        index: i,
        relationEncoding: patterns[patternIndex],
        originalData: { type: `mock_pattern_${patternIndex}` },
      });
    }

    return testCases;
  }

  /**
   * 测试单个案例
   * @param {Object} testCase - 测试案例
   * @param {number} index - 案例索引
   * @returns {Object} 测试结果
   */
  testSingleCase(testCase, payLines, index, verbose = true) {
    const startTime = Date.now();

    try {
      // 执行染色算法
      const result = performColoring(testCase.relationEncoding);

      if(result.statistics.largestComponentSize > 8){
        throw new Error(`结果中存在大于8的连通域！`);
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      if (verbose) {
        // 打印结果
        console.log(`数据索引: ${testCase.index}`);

        // 如果是新数据集格式，显示组ID
        if (testCase.groups) {
          console.log(`组ID: [${testCase.groups.join(", ")}]`);
          console.log(`是否有零组: ${testCase.hasZeroGroups ? "是" : "否"}`);
        }

        // 按9位一组显示关系编码
        const encodingStr = testCase.relationEncoding.map((b) =>
          b ? "1" : "0"
        );
        const groupedEncoding = [];
        for (let i = 0; i < 4; i++) {
          const group = encodingStr.slice(i * 9, (i + 1) * 9).join("");
          groupedEncoding.push(group);
        }
        console.log(`关系编码: [${groupedEncoding.join("|")}]`);
        console.log(
          `          L1:${groupedEncoding[0]} L2:${groupedEncoding[1]} L3:${groupedEncoding[2]} L4:${groupedEncoding[3]}`
        );
        console.log(
          `编码摘要: ${this.summarizeEncoding(testCase.relationEncoding)}`
        );
        console.log(`执行时间: ${duration}ms`);
        console.log(`有效性: ${result.valid ? "✅ 有效" : "❌ 无效"}`);

        if (result.valid) {
          const stats = result.statistics;
          console.log(`连通域数: ${stats.totalComponents}`);
          console.log(`最大域大小: ${stats.largestComponentSize}格`);
          console.log(`平均域大小: ${stats.averageComponentSize}格`);

          console.log("\n可视化:");
          console.log(visualizeComponents(result.components));
        } else {
          console.log(`错误: ${result.error}`);
        }
      }

      //
      const grid = Array(3)
        .fill(null)
        .map(() => Array(5).fill(0));

      for (let i = 0; i < result.components.length; i++) {
        const component = result.components[i];

        for (const pos of component.positions) {
          grid[pos.row][pos.col] = i;
        }
      }

      //进行线检查
      let matchResult = {};

      payLines.forEach((line) => {
        let match = 0;
        for (let len = 2; len <= 5; len++) {
          const connectionIndex = len - 2;

          const lineEncoding = line.connectionGroups[connectionIndex].encoding;
          let pass = true;
          for (let i = 0; i < 9; i++) {
            if (
              lineEncoding[i] &&
              !testCase.relationEncoding[9 * connectionIndex + i]
            ) {
              pass = false;
            }
          }
          if (pass) {
            match++;
          } else {
            break;
          }
        }

        if (match > 0) {
          const colorId = grid[line.positions[0].row][line.positions[0].col];
          if (!matchResult[colorId]) {
            matchResult[colorId] = [];
          }
          matchResult[colorId].push({
            lineId: line.lineId,
            matchLength: match + 1,
          });
        }
      });

      if (verbose) {
        // 打印 matchResult 内容
        console.log("🎯 匹配结果:");
        if (Object.keys(matchResult).length === 0) {
          console.log("   无匹配结果");
        } else {
          Object.entries(matchResult).forEach(([colorId, matches]) => {
            console.log(`   颜色 ${colorId}: 匹配${JSON.stringify(matches)}`);
          });
        }
      }

      return {
        index: testCase.index,
        valid: result.valid,
        duration,
        statistics: result.statistics,
        error: result.error,
        groups: testCase.groups,
        hasZeroGroups: testCase.hasZeroGroups,
        matchResult: matchResult,
      };
    } catch (error) {
      const endTime = Date.now();
      const duration = endTime - startTime;

      if (verbose) {
        console.log(`❌ 测试失败: ${error.message}`);
        console.log(`执行时间: ${duration}ms`);
      }

      return {
        index: testCase.index,
        valid: false,
        duration,
        statistics: null,
        error: error.message,
        groups: testCase.groups,
        hasZeroGroups: testCase.hasZeroGroups,
      };
    }
  }

  /**
   * 生成编码摘要
   * @param {boolean[]} encoding - 关系编码
   * @returns {string} 编码摘要
   */
  summarizeEncoding(encoding) {
    const totalBits = encoding.length;
    const activeBits = encoding.filter((b) => b).length;
    const groups = [];

    // 按连接组分析
    for (let group = 0; group < 4; group++) {
      const groupStart = group * 9;
      const groupBits = encoding.slice(groupStart, groupStart + 9);
      const groupActive = groupBits.filter((b) => b).length;
      groups.push(`L${group + 1}:${groupActive}/9`);
    }

    return `${activeBits}/${totalBits}位活跃 (${groups.join(", ")})`;
  }

  /**
   * 汇总测试结果
   * @param {Array} results - 测试结果数组
   */
  summarizeResults(results) {
    console.log("📊 测试结果汇总:");
    console.log("=".repeat(50));

    const validCount = results.filter((r) => r.valid).length;
    const totalCount = results.length;
    const validRate = ((validCount / totalCount) * 100).toFixed(1);

    console.log(`总测试数: ${totalCount}`);
    console.log(`有效案例: ${validCount} (${validRate}%)`);
    console.log(`无效案例: ${totalCount - validCount} (${100 - validRate}%)`);

    if (validCount > 0) {
      const validResults = results.filter((r) => r.valid);
      const avgDuration =
        validResults.reduce((sum, r) => sum + r.duration, 0) / validCount;
      const avgComponents =
        validResults.reduce((sum, r) => sum + r.statistics.totalComponents, 0) /
        validCount;
      const avgLargestSize =
        validResults.reduce(
          (sum, r) => sum + r.statistics.largestComponentSize,
          0
        ) / validCount;

      console.log(`\n⏱️  性能统计:`);
      console.log(`平均执行时间: ${avgDuration.toFixed(2)}ms`);
      console.log(`平均连通域数: ${avgComponents.toFixed(2)}`);
      console.log(`平均最大域: ${avgLargestSize.toFixed(2)}格`);
    }

    // 显示错误统计
    const errors = results.filter((r) => !r.valid && r.error);
    if (errors.length > 0) {
      console.log(`\n❌ 错误统计:`);
      const errorCounts = {};
      for (const error of errors) {
        errorCounts[error.error] = (errorCounts[error.error] || 0) + 1;
      }

      for (const [errorMsg, count] of Object.entries(errorCounts)) {
        console.log(`  ${errorMsg}: ${count}次`);
      }
    }
  }

  // ========== 模拟数据生成方法 ==========

  createHorizontalLinePattern() {
    const encoding = new Array(36).fill(false);
    // 中间行的水平直线
    encoding[4] = true; // L1: (1,0) → (1,1)
    encoding[13] = true; // L2: (1,1) → (1,2)
    encoding[22] = true; // L3: (1,2) → (1,3)
    encoding[31] = true; // L4: (1,3) → (1,4)
    return encoding;
  }

  createDiagonalPattern() {
    const encoding = new Array(36).fill(false);
    // 对角线连接
    encoding[1] = true; // L1: (0,0) → (1,1)
    encoding[14] = true; // L2: (1,1) → (2,2)
    encoding[21] = true; // L3: (2,2) → (1,3)
    encoding[29] = true; // L4: (1,3) → (0,4)
    return encoding;
  }

  createComplexPattern() {
    const encoding = new Array(36).fill(false);
    // 复杂的连通模式
    encoding[0] = true; // (0,0) → (0,1)
    encoding[1] = true; // (0,0) → (1,1)
    encoding[4] = true; // (1,0) → (1,1)
    encoding[9] = true; // (0,1) → (0,2)
    encoding[13] = true; // (1,1) → (1,2)
    encoding[16] = true; // (2,1) → (0,2)
    return encoding;
  }

  createIslandPattern() {
    const encoding = new Array(36).fill(false);
    // 分离的岛屿
    encoding[0] = true; // (0,0) → (0,1)
    encoding[26] = true; // (2,2) → (2,3)
    encoding[35] = true; // (2,3) → (2,4)
    return encoding;
  }

  createRandomPattern() {
    const encoding = new Array(36).fill(false);
    // 随机生成一些连接
    const connectionCount = Math.floor(Math.random() * 8) + 3; // 3-10个连接
    const usedIndices = new Set();

    for (let i = 0; i < connectionCount; i++) {
      let index;
      do {
        index = Math.floor(Math.random() * 36);
      } while (usedIndices.has(index));

      usedIndices.add(index);
      encoding[index] = true;
    }

    return encoding;
  }
}

export default ColoringTest;
