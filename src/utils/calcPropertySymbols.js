import { createRequire } from "module";
const require = createRequire(import.meta.url);
const combinationsLoader = require("../config/load-combinations.cjs");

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

  //随便取一个
  const signature = Object.keys(combinationsSignatures)[0];
  const matrix = paserSignature(signature);

  // 从8行中选出3行的所有排列
  const combinations3from8 = [];

  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      for (let k = 0; k < 8; k++) {
        if (i !== j && j !== k && i !== k) {
          combinations3from8.push([i, j, k]);
        }
      }
    }
  }

  console.log(`总共有 ${combinations3from8.length} 种取3行的组合`);

  console.log("Matrix:");
  console.log(matrix);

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
    if (index < 5) {
      console.log(`\n组合 ${index + 1}: 取第 ${row1}, ${row2}, ${row3} 行`);
      console.log("子矩阵:", subMatrix);
      console.log("点积结果:", totalSum);
    }
  });

  // 统计不同的sum有几个
  const sumCounts = {};
  results.forEach((result) => {
    const sum = result.result;
    if (sumCounts[sum]) {
      sumCounts[sum]++;
    } else {
      sumCounts[sum] = 1;
    }
  });

  console.log(`\n不同sum值的统计:`);
  const uniqueSums = Object.keys(sumCounts)
    .map(Number)
    .sort((a, b) => a - b);
  console.log(`共有 ${uniqueSums.length} 个不同的sum值`);

  uniqueSums.forEach((sum) => {
    console.log(`sum = ${sum}: 出现 ${sumCounts[sum]} 次`);
  });

  console.log(`\n计算完成，共得到 ${results.length} 个结果`);
  return results;
}

function paserSignature(signature) {
  const matrix = JSON.parse(signature);
  return matrix;
}

analysis();
