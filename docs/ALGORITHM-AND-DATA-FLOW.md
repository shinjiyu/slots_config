# 算法流程与数据流

本文档描述关系编码老虎机算法的**完整流程**及**输入/输出数据**，便于理解与复现实验。

---

## 一、算法流程概览

```
步骤1 预计算有效连接组     → 步骤2 兼容性表 + 索引
         ↓
步骤3 生成连线连接组描述  （依赖步骤1）
         ↓
步骤4 生成所有有效4组序列  （依赖步骤1+2）→ 组合分块
         ↓
步骤5 预计算连通域/连线统计 （依赖步骤4 + 步骤3）
         ↓
步骤6 倍率/签名/查询       （依赖步骤4、5及符号配置）
```

---

## 二、各步骤与对应实现

### 步骤1：预计算有效连接组

- **作用**：从 2^9=512 种 9 位编码中，用并查集做传递性检查，得到约 127 个有效连接组，并计算每组的 entryCode/exitCode、entryPattern/exitPattern。
- **实现**：`src/utils/RelationEncoding.ts`（`RelationEncodingGenerator.precompute()` → `generateValidConnectionGroups()`）。
- **入口脚本**：`npm run generate-data` → `src/generatePrecomputedData.ts`（内部用 `RelationEncodingTester`，会调用生成器并写文件）。
- **输出**：
  - `src/config/precomputed-relation-data.json`（完整）
  - `src/config/relation-data-light.json`（轻量，供后续步骤读）

### 步骤2：兼容性表与索引

- **作用**：建 4 维兼容性表 `[exitCode][entryCode][exitPattern][entryPattern]` 及按 exit/entry/pattern 的索引。
- **实现**：同上，`RelationEncodingGenerator.buildCompatibilityTable()`、`buildIndices()`，在 `precompute()` 中一次完成。
- **入口**：与步骤1 同一次 `npm run generate-data`，无单独脚本。
- **输出**：已包含在步骤1 的 JSON 中（compatibilityTable 等）。

### 步骤3：生成 40 条连线的连接组描述

- **作用**：为每条预定义连线的 5 个位置生成 4 个相邻列连接组，并校验有效性与兼容性链。
- **实现**：`src/utils/PaylineConnectionGenerator.ts`。
- **入口脚本**：`npm run generate-paylines` → `src/generatePaylineConnections.ts`。
- **依赖**：`src/config/relation-data-light.json`（步骤1 产出）。
- **输出**：
  - `src/config/payline-connections.json`
  - `src/config/payline-connections-light.json`

### 步骤4：生成所有有效 4 组序列（组合）并分块

- **作用**：用兼容性表回溯生成所有合法 4 组序列，转成 36 位编码，并分块写入磁盘。
- **实现**：`generate-combinations-json.cjs`（使用与 TS 一致的兼容性逻辑，读 relation-data）。
- **入口脚本**：`npm run generate-combinations`（见下方 package.json 新增）。
- **依赖**：`src/config/precomputed-relation-data.json` 或 `relation-data-light.json`。
- **输出**：
  - `src/config/slot-combinations-metadata.json`
  - `src/config/slot-combinations-index.json`
  - `src/config/slot-combinations-chunks/combinations-chunk-1.json` …（按块）

### 步骤5：预计算连通域与连线统计

- **作用**：对每个组合做连通域分析及连线连续长度统计，写成分块结果。
- **实现**：`scripts/precompute-connected-and-payline.cjs`。
- **入口脚本**：`npm run precompute-connected`（见下方新增）。
- **依赖**：
  - `src/config/slot-combinations-chunks/*.json`（步骤4）
  - `src/config/payline-connections.json`（步骤3）
  - `src/utils/relation-encoding-core.js`、`relation-encoding-utils.cjs`
- **输出**：`src/output/connected-stats/connected-stats-chunk-*.json`

### 步骤6：倍率/签名/查询（可选）

- **作用**：基于组合与符号配置计算倍率、生成 matrix-signatures、或提供倍率搜索服务。
- **实现**：
  - `src/utils/calcPropertySymbols.js`（倍率/符号组合计算）
  - `src/utils/coloring-test.js`（连通域染色，可写 matrix-signatures 到 `output/`）
  - `multiplier-search-engine.js`（读 `output/matrix-signatures.json`、`output/precomputed-payouts.json` 等）
  - `src/config/load-combinations.cjs`（读 `src/config` 下 slot-combinations 与 matrix-signatures）
- **说明**：当前存在两套路径——部分写/读 `output/`，部分读 `src/config/`；复现时以 `docs/EXPERIMENTS-REPRODUCE.md` 为准。

---

## 三、数据依赖关系（仅列关键文件）

```
relation-data-light.json / precomputed-relation-data.json
    ├── generatePaylineConnections.ts  → payline-connections.json, payline-connections-light.json
    └── generate-combinations-json.cjs → slot-combinations-metadata, slot-combinations-index, slot-combinations-chunks/*

payline-connections.json + slot-combinations-chunks/*
    └── precompute-connected-and-payline.cjs → connected-stats/connected-stats-chunk-*

slot-combinations-* + payline-connections + symbols_config (+ matrix-signatures 视脚本而定)
    └── calcPropertySymbols.js / multiplier-search-engine.js / coloring-test.js
```

---

## 四、分析/验证脚本（不产出主数据）

- `npm run analyze-connections` → `src/analyzeConnections.ts`：分析 512 个编码的过滤过程与传递性冲突。
- `npm run validate-examples` → `src/validateExamples.ts`：验证若干 9 位编码例子的接口与传递性。
- `npm run analyze-compatibility` → `src/analyzeCompatibility.ts`：分析兼容性表/连线兼容性。

以上均为**只读**分析，不改变预计算数据；可在任意时刻运行以理解算法。
