#!/usr/bin/env node
/**
 * Precompute connected components and payline consecutive stats for existing combinations
 * Input:  src/config/slot-combinations-chunks/combinations-chunk-*.json
 * Output: src/output/connected-stats/connected-stats-chunk-*.json
 */

const fs = require('fs');
const path = require('path');

// Utilities: reuse existing JS utils to avoid TS runtime deps
const coreUtilsPath = path.join(process.cwd(), 'src', 'utils', 'relation-encoding-core.js');
const encodingUtilsPath = path.join(process.cwd(), 'src', 'utils', 'relation-encoding-utils.cjs');

if (!fs.existsSync(coreUtilsPath)) {
  console.error(`Missing dependency: ${coreUtilsPath}`);
  process.exit(1);
}
if (!fs.existsSync(encodingUtilsPath)) {
  console.error(`Missing dependency: ${encodingUtilsPath}`);
  process.exit(1);
}

const coreModule = require(coreUtilsPath);
const RelationEncodingCore = coreModule.default || coreModule;
const core = new RelationEncodingCore();
const encodingUtils = require(encodingUtilsPath);

// Load paylines (precomputed connection definitions)
const paylineConfigPath = path.join(process.cwd(), 'src', 'config', 'payline-connections.json');
if (!fs.existsSync(paylineConfigPath)) {
  console.error(`Missing payline data: ${paylineConfigPath}. Please generate it first.`);
  process.exit(1);
}
const paylineData = JSON.parse(fs.readFileSync(paylineConfigPath, 'utf8'));
const paylines = (paylineData && paylineData.paylineConnections) || [];

// Input/output directories
const inputDir = path.join(process.cwd(), 'src', 'config', 'slot-combinations-chunks');
const outputDir = path.join(process.cwd(), 'src', 'output', 'connected-stats');
fs.mkdirSync(outputDir, { recursive: true });

function parseEncodingStringToBoolArray(str) {
  // encoding string is like "100100..." length 36
  const arr = new Array(str.length);
  for (let i = 0; i < str.length; i++) arr[i] = str[i] === '1';
  return arr;
}

// ==== Connected Component Analyzer (local JS port of TS implementation) ====
function checkConnectionLocal(fromPos, toPos, relationEncoding) {
  if (Math.abs(fromPos.col - toPos.col) !== 1) return false;
  const groupIndex = Math.min(fromPos.col, toPos.col);
  const bitIndex = fromPos.row * 3 + toPos.row;
  const globalBitIndex = groupIndex * 9 + bitIndex;
  return !!relationEncoding[globalBitIndex];
}

function getConnectedNeighborsLocal(position, relationEncoding) {
  const neighbors = [];
  const { row, col } = position;
  // left neighbor
  if (col > 0) {
    if (checkConnectionLocal({ row, col: col - 1 }, position, relationEncoding)) {
      neighbors.push({ row, col: col - 1 });
    }
  }
  // right neighbor
  if (col < 4) {
    if (checkConnectionLocal(position, { row, col: col + 1 }, relationEncoding)) {
      neighbors.push({ row, col: col + 1 });
    }
  }
  return neighbors;
}

function exploreConnectedComponentLocal(startRow, startCol, relationEncoding, visited, componentId) {
  const positions = [];
  const stack = [{ row: startRow, col: startCol }];
  while (stack.length > 0) {
    const current = stack.pop();
    const { row, col } = current;
    if (visited[row][col]) continue;
    visited[row][col] = true;
    positions.push({ row, col });
    const neighbors = getConnectedNeighborsLocal(current, relationEncoding);
    for (const neighbor of neighbors) {
      if (!visited[neighbor.row][neighbor.col]) {
        stack.push(neighbor);
      }
    }
  }
  // sort for stable output
  positions.sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));
  return { id: componentId, positions, size: positions.length };
}

function performConnectedComponentAnalysisLocal(relationEncoding) {
  const visited = Array(3).fill(null).map(() => Array(5).fill(false));
  const components = [];
  let componentId = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      if (!visited[row][col]) {
        const comp = exploreConnectedComponentLocal(row, col, relationEncoding, visited, componentId++);
        components.push(comp);
      }
    }
  }
  return components;
}

function computePaylineConsecutiveStats(relationEncodingBool) {
  // 使用项目既定算法：基于模板截断 + payline位模式匹配
  const counts = { two: 0, three: 0, four: 0, five: 0 };
  let maxConsecutive = 0;
  for (const line of paylines) {
    const bitPattern = encodingUtils.generatePaylineBitPattern(line);
    const length = encodingUtils.detectConsecutiveLength(relationEncodingBool, bitPattern);
    if (length >= 2) {
      if (length === 2) counts.two++;
      else if (length === 3) counts.three++;
      else if (length === 4) counts.four++;
      else if (length === 5) counts.five++;
      if (length > maxConsecutive) maxConsecutive = length;
    }
  }
  return { counts, maxConsecutive };
}

function findComponentForPositions(positions, components) {
  // 返回包含这些位置的连通域ID；若未找到返回 -1
  for (const comp of components) {
    const set = new Set(comp.positions.map(p => `${p.row},${p.col}`));
    let ok = true;
    for (const pos of positions) {
      if (!set.has(`${pos.row},${pos.col}`)) {
        ok = false; break;
      }
    }
    if (ok) return comp.id;
  }
  return -1;
}

function computeComponentConsecutiveStats(relationEncodingBool, targetComponentId, components) {
  const counts = { two: 0, three: 0, four: 0, five: 0 };
  let maxConsecutive = 0;
  if (!components || components.length === 0 || targetComponentId == null) {
    return { counts, maxConsecutive, componentId: targetComponentId };
  }
  for (const line of paylines) {
    const bitPattern = encodingUtils.generatePaylineBitPattern(line);
    const length = encodingUtils.detectConsecutiveLength(relationEncodingBool, bitPattern);
    if (length >= 2) {
      const consecutivePositions = line.positions.slice(0, length);
      const compId = findComponentForPositions(consecutivePositions, components);
      if (compId === targetComponentId) {
        if (length === 2) counts.two++;
        else if (length === 3) counts.three++;
        else if (length === 4) counts.four++;
        else if (length === 5) counts.five++;
        if (length > maxConsecutive) maxConsecutive = length;
      }
    }
  }
  return { counts, maxConsecutive, componentId: targetComponentId };
}

function computeConnectedComponentSummary(relationEncodingBool) {
  // 使用本地JS移植的连通域分析实现
  const components = performConnectedComponentAnalysisLocal(relationEncodingBool);

  // 打印全部 components（未过滤），示例/调试模式下启用
  if (String(process.env.SAMPLE || '').toLowerCase() === 'true' || String(process.env.DEBUG_CC || '').toLowerCase() === 'true') {
    console.log(`[CC:ALL] components (total=${components.length}):`);
    for (const comp of components) {
      console.log(`  componentId=${comp.id} size=${comp.size} positions=${comp.positions.map(p => `(${p.row},${p.col})`).join(' ')}`);
    }
  }

  // 仅选择“包含第一列(col=0)”的连通域，按 row=0,1,2 顺序，最多三个；保留 size
  const filtered = [];
  const pickedIds = new Set();
  for (let row = 0; row < 3; row++) {
    const comp = components.find(c => c.positions.some(p => p.col === 0 && p.row === row));
    if (comp && !pickedIds.has(comp.id)) {
      pickedIds.add(comp.id);
      filtered.push({ id: comp.id, positions: comp.positions, size: comp.size });
    }
  }

  return {
    componentCount: components.length,
    componentSizes: components.map(c => c.size),
    components: filtered
  };
}

function processChunkFile(inputPath, outputPath) {
  const raw = fs.readFileSync(inputPath, 'utf8');
  let records;
  try {
    records = JSON.parse(raw);
  } catch (e) {
    console.error(`Failed to parse JSON: ${inputPath}`, e);
    return;
  }

  // SAMPLE 模式：随机抽样一条并详细打印，不落盘
  const isSample = String(process.env.SAMPLE || '').toLowerCase() === 'true';
  if (isSample) {
    const sampleIdx = Math.floor(Math.random() * records.length);
    const rec = records[sampleIdx];
    const encodingStr = rec.encoding;
    const relationEncoding = parseEncodingStringToBoolArray(encodingStr);

    console.log(`\n[SAMPLE] source=${path.basename(inputPath)} total=${records.length} pickIndex=${sampleIdx} id=${rec.id}`);
    console.log(`[SAMPLE] groups=${JSON.stringify(rec.groups)} zeroCount=${rec.zeroCount} hasZeroGroups=${rec.hasZeroGroups}`);
    console.log(`[SAMPLE] encodingFirst36=${encodingStr}`);

    const cc = computeConnectedComponentSummary(relationEncoding);

    console.log(`[SAMPLE] connected.components (first-column up to 3):`);
    for (const comp of cc.components) {
      console.log(`  componentId=${comp.id} size=${comp.size} positions=${comp.positions.map(p => `(${p.row},${p.col})`).join(' ')}`);
    }

    console.log(`[SAMPLE] per-payline detection:`);
    for (const line of paylines) {
      const bitPattern = encodingUtils.generatePaylineBitPattern(line);
      const length = encodingUtils.detectConsecutiveLength(relationEncoding, bitPattern);
      const consecutivePositions = length >= 2 ? line.positions.slice(0, length) : [];
      const compId = length >= 2 ? findComponentForPositions(consecutivePositions, cc.components) : -1;
      const posStr = line.positions.map(p => `(${p.row},${p.col})`).join('→');
      const consStr = consecutivePositions.map(p => `(${p.row},${p.col})`).join('→');
      console.log(`  lineId=${line.lineId} name=${line.lineName} positions=${posStr} length=${length} consec=${consStr} componentId=${compId}`);
    }

    const perComp = (cc.components || []).map(c => (
      computeComponentConsecutiveStats(relationEncoding, c.id, cc.components)
    ));
    console.log(`[SAMPLE] componentStats:`);
    for (const s of perComp) {
      console.log(`  componentId=${s.componentId} counts=${JSON.stringify(s.counts)} maxConsecutive=${s.maxConsecutive}`);
    }

    const pl = computePaylineConsecutiveStats(relationEncoding);
    console.log(`[SAMPLE] global paylines counts=${JSON.stringify(pl.counts)} maxConsecutive=${pl.maxConsecutive}`);
    return; // 不写入文件，直接结束
  }

  console.log(`\nProcessing ${path.basename(inputPath)} with ${records.length} records...`);

  const results = [];
  let processed = 0;
  for (const rec of records) {
    const encodingStr = rec.encoding;
    const relationEncoding = parseEncodingStringToBoolArray(encodingStr);

    // Connected components (with positions) + first-component payline stats
    const cc = computeConnectedComponentSummary(relationEncoding);

    // Per-component stats for all components（与查看器一致，消费侧可按第一列筛选）
    const perComp = (cc.components || []).map(c => (
      computeComponentConsecutiveStats(relationEncoding, c.id, cc.components)
    ));

    // Global payline 2/3/4/5 stats（可选）
    const pl = computePaylineConsecutiveStats(relationEncoding);

    results.push({
      id: rec.id,
      groups: rec.groups,
      zeroCount: rec.zeroCount,
      hasZeroGroups: rec.hasZeroGroups,
      encodingFirst36: encodingStr,
      // 对齐查看器：提供布尔数组编码与完整 components
      encoding: relationEncoding,
      connected: {
        components: cc.components
      },
      // 额外统计：按连通域计数（可选消费）
      componentStats: perComp,
      // 全局连线统计
      paylines: pl
    });

    processed++;
    if (processed % 5000 === 0) {
      console.log(`  ... ${processed} / ${records.length}`);
    }
  }

  fs.writeFileSync(outputPath, JSON.stringify({
    source: path.basename(inputPath),
    recordCount: results.length,
    timestamp: new Date().toISOString(),
    data: results
  }));

  console.log(`✅ Wrote ${results.length} summaries to ${outputPath}`);
}

function main() {
  const files = fs.readdirSync(inputDir)
    .filter(f => f.startsWith('combinations-chunk-') && f.endsWith('.json'))
    .sort((a, b) => {
      const na = parseInt(a.replace(/[^0-9]/g, ''), 10);
      const nb = parseInt(b.replace(/[^0-9]/g, ''), 10);
      return na - nb;
    });

  if (files.length === 0) {
    console.error(`No chunk files found in ${inputDir}`);
    process.exit(1);
  }

  console.log(`Found ${files.length} chunk files.`);

  // 可通过环境变量 ONLY_IDX=6 只计算某个分块，或 FORCE=true 强制覆盖；SAMPLE=true 进入抽样打印模式
  const onlyIdx = process.env.ONLY_IDX ? String(process.env.ONLY_IDX) : null;
  const force = String(process.env.FORCE || '').toLowerCase() === 'true';
  const isSample = String(process.env.SAMPLE || '').toLowerCase() === 'true';

  // 选择目标文件
  let targetFile = null;
  if (onlyIdx) {
    targetFile = files.find(f => (f.match(/(\d+)/) ? RegExp.$1 : 'x') === onlyIdx);
    if (!targetFile) {
      console.error(`No chunk file matched ONLY_IDX=${onlyIdx}`);
      process.exit(1);
    }
  } else {
    targetFile = files[0];
  }

  const inputPath = path.join(inputDir, targetFile);
  const idx = targetFile.match(/(\d+)/) ? RegExp.$1 : 'x';
  const outputPath = path.join(outputDir, `connected-stats-chunk-${idx}.json`);

  if (isSample) {
    // 示例模式：只处理一个文件、打印详情、不写入
    processChunkFile(inputPath, outputPath);
    console.log('\n[SAMPLE] done.');
    return;
  }

  // 正常模式：遍历所有（或 ONLY_IDX 指定）
  for (const f of files) {
    const idx2 = f.match(/(\d+)/) ? RegExp.$1 : 'x';
    if (onlyIdx && idx2 !== onlyIdx) continue;
    const inputPath2 = path.join(inputDir, f);
    const outputPath2 = path.join(outputDir, `connected-stats-chunk-${idx2}.json`);
    if (!force && fs.existsSync(outputPath2)) {
      console.log(`Skip existing: ${path.basename(outputPath2)}`);
      continue;
    }
    processChunkFile(inputPath2, outputPath2);
  }

  console.log('\nAll done.');
}

if (require.main === module) {
  main();
}
