import fs from "fs";
import { createRequire } from "module";
import path from "path";
const require = createRequire(import.meta.url);
const combinationsLoader = require("../config/load-combinations.cjs");

// 日志模式开关
const VERBOSE_LOGGING = false; // 设置为true开启详细日志，false为简化日志

function analysis() {
  combinationsLoader.loadMetadata();
  const combinations = combinationsLoader.getAllCombinations();

  const symbolDatas = combinationsLoader.symbolDatas;
  let symbolMatrix = Array(8)
    .fill(null)
    .map(() => Array(4).fill(0));

  symbolDatas.forEach((symbolData, index) => {
    const payouts = symbolData.payouts;
    symbolMatrix[index][0] = payouts.two;
    symbolMatrix[index][1] = payouts.three;
    symbolMatrix[index][2] = payouts.four;
    symbolMatrix[index][3] = payouts.five;
  });

  const combinationsSignatures = combinationsLoader.combinationsSignatures;

  // 从8行中选出3行的所有排列 (只计算一次)
  const combinations3from8 = generatePermutations();
  console.log(`总共有 ${combinations3from8.length} 种取3行的组合`);

  // 结果汇总
  const allResults = {};

  let finalSum = {};

  // 倍率与combination ID的映射表
  const multiplierToCombinationMap = {};

  const signatures = Object.keys(combinationsSignatures);
  signatures.forEach((signature, index) => {
    // 限制进度输出频率 - 每10个或最后一个才输出
    if ((index + 1) % 100 === 0 || index === signatures.length - 1) {
      console.log(
        `[进度: ${index + 1}/${signatures.length}] 已处理 ${
          index + 1
        } 个 Signature`
      );
    }

    if (VERBOSE_LOGGING) {
      console.log(`\n===== 分析 Signature: ${signature} =====`);
    }
    const matrix = paserSignature(signature);

    if (VERBOSE_LOGGING) {
      console.log("Matrix:");
      console.log(matrix);
    }

    const results = calculateMatrixStatistics(
      matrix,
      symbolMatrix,
      combinations3from8
    );
    allResults[signature] = results;

    const solution = results.find((result) => result.result === 184);

    if (solution) {
      console.log(`find 184 solution: ${signature}`);
    }

    return;

    // 统计不同的sum有几个
    const sumCounts = {};
    results.forEach((result, resultIndex) => {
      const sum = result.result;
      const combinationId = `${result.symbolRows.join("-")}`;

      if (sumCounts[sum]) {
        sumCounts[sum]++;
      } else {
        sumCounts[sum] = 1;
      }

      // 记录倍率与combination ID的映射
      if (!multiplierToCombinationMap[sum]) {
        multiplierToCombinationMap[sum] = [];
      }

      // 避免重复添加相同的combination
      const existingEntry = multiplierToCombinationMap[sum].find(
        (entry) =>
          entry.combinationId === combinationId && entry.signature === signature
      );

      if (!existingEntry) {
        multiplierToCombinationMap[sum].push({
          combinationId: combinationId,
          signature: signature,
          symbolRows: result.symbolRows,
          combination: result.combination,
        });
      }
    });

    Object.keys(sumCounts).forEach((count) => {
      const sum = Number(count);

      if (finalSum[sum]) {
        finalSum[sum] += sumCounts[sum];
      } else {
        finalSum[sum] = sumCounts[sum];
      }
    });

    if (VERBOSE_LOGGING) {
      console.log(`\n不同sum值的统计:`);
      const uniqueSums = Object.keys(sumCounts)
        .map(Number)
        .sort((a, b) => a - b);
      console.log(`共有 ${uniqueSums.length} 个不同的sum值`);

      uniqueSums.forEach((sum) => {
        console.log(`sum = ${sum}: 出现 ${sumCounts[sum]} 次`);
      });

      console.log(`计算完成，共得到 ${results.length} 个结果`);
    }
  });

  // 对 allResults 进行统计输出
  console.log("\n===== allResults 统计汇总 =====");
  console.log(`总共分析了 ${Object.keys(allResults).length} 个 Signature`);

  // 统计每个signature的基本信息
  const signatureStats = {};
  Object.keys(allResults).forEach((signature) => {
    const results = allResults[signature];
    const sumCounts = {};

    // 计算sum值分布
    results.forEach((result) => {
      const sum = result.result;
      sumCounts[sum] = (sumCounts[sum] || 0) + 1;
    });

    const uniqueSums = Object.keys(sumCounts)
      .map(Number)
      .sort((a, b) => a - b);
    const minSum = Math.min(...uniqueSums);
    const maxSum = Math.max(...uniqueSums);

    signatureStats[signature] = {
      totalResults: results.length,
      uniqueSumCount: uniqueSums.length,
      minSum: minSum,
      maxSum: maxSum,
      sumRange: maxSum - minSum,
      sumCounts: sumCounts,
    };

    if (VERBOSE_LOGGING) {
      console.log(`\nSignature: ${signature}`);
      console.log(`  结果数量: ${results.length}`);
      console.log(`  不同sum值数量: ${uniqueSums.length}`);
      console.log(
        `  sum值范围: ${minSum} ~ ${maxSum} (范围: ${maxSum - minSum})`
      );
      console.log(
        `  最常见的sum值: ${uniqueSums.reduce((a, b) =>
          sumCounts[a] > sumCounts[b] ? a : b
        )} (出现 ${Math.max(...Object.values(sumCounts))} 次)`
      );
    }
  });

  // 跨signature的比较统计
  console.log("\n===== 跨Signature比较统计 =====");
  const allUniqueCountsArray = Object.values(signatureStats).map(
    (stat) => stat.uniqueSumCount
  );
  const allRangesArray = Object.values(signatureStats).map(
    (stat) => stat.sumRange
  );

  console.log(`不同sum值数量统计:`);
  console.log(`  最小: ${Math.min(...allUniqueCountsArray)}`);
  console.log(`  最大: ${Math.max(...allUniqueCountsArray)}`);
  console.log(
    `  平均: ${(
      allUniqueCountsArray.reduce((a, b) => a + b, 0) /
      allUniqueCountsArray.length
    ).toFixed(2)}`
  );

  console.log(`sum值范围统计:`);
  console.log(`  最小范围: ${Math.min(...allRangesArray)}`);
  console.log(`  最大范围: ${Math.max(...allRangesArray)}`);
  console.log(
    `  平均范围: ${(
      allRangesArray.reduce((a, b) => a + b, 0) / allRangesArray.length
    ).toFixed(2)}`
  );

  // 统计整体的不同倍率数量
  console.log("\n===== 整体不同倍率统计 =====");
  const allMultipliers = new Set();

  // 收集所有signature中的所有倍率值
  Object.keys(allResults).forEach((signature) => {
    const results = allResults[signature];
    results.forEach((result) => {
      allMultipliers.add(result.result);
    });
  });

  const sortedMultipliers = Array.from(allMultipliers).sort((a, b) => a - b);

  console.log(
    `所有Signature中总共出现了 ${sortedMultipliers.length} 种不同的倍率值`
  );
  console.log(
    `倍率值范围: ${sortedMultipliers[0]} ~ ${
      sortedMultipliers[sortedMultipliers.length - 1]
    }`
  );
  console.log(
    `倍率值总范围: ${
      sortedMultipliers[sortedMultipliers.length - 1] - sortedMultipliers[0]
    }`
  );

  // 保存文件到 output 目录
  const outputDir = "output";
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // 保存 JSON 文件
  const outputFile = path.join(outputDir, "payout_data.json");
  fs.writeFileSync(outputFile, JSON.stringify(finalSum, null, 2));
  console.log(`JSON 数据已保存到: ${outputFile}`);

  // 转换为 CSV 格式并保存
  const csvOutputFile = path.join(outputDir, "payout_data.csv");
  const csvContent = convertToCSV(finalSum);
  fs.writeFileSync(csvOutputFile, csvContent, "utf8");
  console.log(`CSV 数据已保存到: ${csvOutputFile}`);

  // 保存详细统计的 CSV
  const detailedCsvFile = path.join(outputDir, "payout_statistics.csv");
  const detailedCsvContent = convertStatisticsToCSV(
    finalSum,
    sortedMultipliers
  );
  fs.writeFileSync(detailedCsvFile, detailedCsvContent, "utf8");
  console.log(`详细统计 CSV 已保存到: ${detailedCsvFile}`);

  // 保存倍率与combination ID映射表
  const mappingJsonFile = path.join(
    outputDir,
    "multiplier_combination_mapping.json"
  );
  fs.writeFileSync(
    mappingJsonFile,
    JSON.stringify(multiplierToCombinationMap, null, 2)
  );
  console.log(`倍率与组合映射 JSON 已保存到: ${mappingJsonFile}`);

  // 保存倍率与combination ID映射表的 CSV
  const mappingCsvFile = path.join(
    outputDir,
    "multiplier_combination_mapping.csv"
  );
  const mappingCsvContent = convertMappingToCSV(multiplierToCombinationMap);
  fs.writeFileSync(mappingCsvFile, mappingCsvContent, "utf8");
  console.log(`倍率与组合映射 CSV 已保存到: ${mappingCsvFile}`);

  return allResults;
}

// 生成从8行中选3行的所有组合 (优化算法，避免重复计算)
function generatePermutations() {
  const permutations3from8 = [];
  // 生成从8行中选3行的所有排列
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      if (j === i) continue;
      for (let k = 0; k < 8; k++) {
        if (k === i || k === j) continue;
        permutations3from8.push([i, j, k]);
      }
    }
  }
  return permutations3from8;
}

// 计算矩阵统计数据
function calculateMatrixStatistics(matrix, symbolMatrix, combinations3from8) {
  // 遍历所有组合，计算点积
  const results = [];
  combinations3from8.forEach((combination, index) => {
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

    // 打印前几个结果作为示例
    if (VERBOSE_LOGGING && index < 5) {
      console.log(`\n组合 ${index + 1}: 取第 ${row1}, ${row2}, ${row3} 行`);
      console.log("子矩阵:", subMatrix);
      console.log("点积结果:", totalSum);
    }
  });

  return results;
}

function paserSignature(signature) {
  const matrix = JSON.parse(signature);
  return matrix;
}

// 将 finalSum 数据转换为 CSV 格式
function convertToCSV(finalSum) {
  const sortedKeys = Object.keys(finalSum)
    .map(Number)
    .sort((a, b) => a - b);

  let csvContent = "Multiplier,Count\n";

  sortedKeys.forEach((multiplier) => {
    csvContent += `${multiplier},${finalSum[multiplier]}\n`;
  });

  return csvContent;
}

// 将统计数据转换为详细的 CSV 格式
function convertStatisticsToCSV(finalSum, sortedMultipliers) {
  const sortedKeys = Object.keys(finalSum)
    .map(Number)
    .sort((a, b) => a - b);
  const totalCount = Object.values(finalSum).reduce(
    (sum, count) => sum + count,
    0
  );

  let csvContent =
    "Multiplier,Count,Percentage,Cumulative_Count,Cumulative_Percentage\n";

  let cumulativeCount = 0;

  sortedKeys.forEach((multiplier) => {
    const count = finalSum[multiplier];
    const percentage = ((count / totalCount) * 100).toFixed(4);
    cumulativeCount += count;
    const cumulativePercentage = ((cumulativeCount / totalCount) * 100).toFixed(
      4
    );

    csvContent += `${multiplier},${count},${percentage}%,${cumulativeCount},${cumulativePercentage}%\n`;
  });

  return csvContent;
}

// 将倍率与combination ID映射转换为 CSV 格式
function convertMappingToCSV(multiplierToCombinationMap) {
  let csvContent = "Multiplier,Combination_ID,Signature,Symbol_Rows\n";

  const sortedMultipliers = Object.keys(multiplierToCombinationMap)
    .map(Number)
    .sort((a, b) => a - b);

  sortedMultipliers.forEach((multiplier) => {
    const combinations = multiplierToCombinationMap[multiplier];
    combinations.forEach((combo) => {
      csvContent += `${multiplier},"${combo.combinationId}","${
        combo.signature
      }","${combo.symbolRows.join(",")}"\n`;
    });
  });

  return csvContent;
}

analysis();
