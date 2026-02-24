# 项目文件与数据整理说明

本文档说明**实验数据与产出路径**的约定，以及**可归档或废弃的文件**，便于保持工程目录清晰。

---

## 一、推荐的数据/产出路径约定

| 用途 | 推荐路径 | 说明 |
|------|----------|------|
| 预计算关系数据（算法核心） | `src/config/precomputed-relation-data.json`, `relation-data-light.json` | 由 `npm run generate-data` 生成 |
| 连线连接组 | `src/config/payline-connections.json`, `payline-connections-light.json` | 由 `npm run generate-paylines` 生成 |
| 组合元数据与索引 | `src/config/slot-combinations-metadata.json`, `slot-combinations-index.json` | 由 `npm run generate-combinations` 生成 |
| 组合分块 | `src/config/slot-combinations-chunks/*.json` | 同上 |
| 连通域统计分块 | `src/output/connected-stats/*.json` | 由 `npm run precompute-connected` 生成 |
| 倍率/签名等衍生数据 | `output/*.json` | 如 matrix-signatures、precomputed-payouts 等，供 multiplier-search 使用 |

**路径不统一说明**：  
- `load-combinations.cjs`（在 `src/config/`）会读同目录下的 `matrix-signatures.json`；  
- `coloring-test.js` 会把 matrix-signatures 写到项目根下 `output/`；  
- `multiplier-search-engine.js` 从 `output/matrix-signatures.json`、`output/precomputed-payouts.json` 读。  
若需统一，可约定：**所有倍率/签名类产出一律放在 `output/`**，需要时在 `src/config/` 做符号链接或复制，或修改 `load-combinations.cjs` 的读取路径为 `output/`。

---

## 二、核心脚本与入口（保留）

以下为算法与实验管线**必须保留**的入口，不要删除：

- `src/generatePrecomputedData.ts` — 步骤1  
- `src/generatePaylineConnections.ts` — 步骤3  
- `src/analyzeConnections.ts` — 分析  
- `src/validateExamples.ts` — 验证  
- `src/analyzeCompatibility.ts` — 兼容性分析  
- `generate-combinations-json.cjs` — 步骤4  
- `scripts/precompute-connected-and-payline.cjs` — 步骤5  
- `src/utils/RelationEncoding.ts` — 关系编码核心  
- `src/utils/PaylineConnectionGenerator.ts` — 连线连接组  
- `src/utils/ConsecutiveDetector.ts` — 连续检测  
- `src/utils/ConnectedComponentAnalyzer.ts` — 连通域  
- `src/config/load-combinations.js` / `src/config/load-combinations.cjs` — 组合加载（被 calcPropertySymbols、倍率引擎等依赖）  
- `src/utils/relation-encoding-core.js`、`src/utils/relation-encoding-utils.cjs` — 被 precompute-connected 脚本依赖  

---

## 三、可归档或视为过时的文件（建议整理）

以下多为**一次性测试、调试或重复实现**，建议移至 `archive/` 或 `legacy/`，或删除前确认无引用：

### 根目录测试/调试脚本（.js / .cjs）

- `test-encoding-count.js`, `test-encoding-count-real.js`, `test-encoding-count-real.cjs`, `test-encoding-count-fixed.js`, `test-encoding-count-memory-efficient.js` — 组合数量/编码测试，逻辑已由 `generate-combinations-json.cjs` 覆盖。  
- `test-visualization.js`, `test-visualizer.js`, `test-visualizer-signature.js`, `test-visualization-debug.js`, `test-visualization-debug.cjs` — 可视化/调试，可归档。  
- `test-integrated-features.js`, `test-2-consecutive.cjs`, `test-connection-encoding.js`, `test-signature-search.js`, `test-comparison-analysis.cjs`, `test-payout-allocation.js`, `test-simple-api.js`, `test-server.js`, `test-server-simple.js` — 功能/接口测试，可归档。  
- `analyze-relation-data.js`, `analyze-relation-data.cjs`, `analyze-validGroups-distribution.js` — 早期分析，与 `analyzeConnections.ts` 功能重叠，可归档。  
- `debug-connection-issue.cjs`, `debug-single-encoding.js` — 调试用，可归档。  
- `check-progress.js` — 进度检查，可归档。  
- `query-database.js` — 若已不用数据库查询，可归档。  

### 根目录演示/集成脚本（保留但可选）

- `payline-matching-demo.cjs`, `payline-encoding-integration.cjs`, `relation-payline-test.cjs`, `demo-enhanced-matching.cjs`, `enhanced-payline-matching-test.cjs` — 演示/集成测试，若不再跑可移至 `archive/`。  
- `payline-structure-analysis.cjs` — 结构分析，可归档或合并到文档。  

### 重复或旧版实现

- `resource/` 目录 — 与 `src/` 下部分文件重复（如 `resource/src/utils/RelationEncoding.ts`, `RelationEncodingTester.ts`, `config/default.ts`, `generatePrecomputedData.ts`）。建议以 `src/` 为准，`resource/` 可整体归档或删除。  

### 过时/重复数据（谨慎删除）

- 根目录 `enhanced-payline-test-results-*.json`（多个时间戳） — 历史测试结果，可移至 `archive/` 或 `output/archive/`。  
- `output/test-export.json` — 测试导出，可删或归档。  
- 若存在 `src/config/slot-combinations.json`（单文件全集）：当前管线已改为分块 `slot-combinations-chunks/`，单文件版可视为过时，删除前确认无脚本依赖。  

---

## 四、建议的目录结构（整理后）

```
项目根/
├── docs/                    # 文档（算法、复现、整理说明）
│   ├── relation-encoding-algorithm.md
│   ├── ALGORITHM-AND-DATA-FLOW.md
│   ├── EXPERIMENTS-REPRODUCE.md
│   └── FILE-ORGANIZATION.md
├── research/                 # 研究与论文相关
│   ├── algorithm-flow-analysis.md
│   ├── algorithm-research-process.md
│   └── related-work-and-literature.md
├── scripts/                  # 预计算脚本（保留）
│   └── precompute-connected-and-payline.cjs
├── src/
│   ├── config/               # 配置与预计算数据（主数据）
│   ├── output/               # 连通域等分块产出
│   ├── utils/                # 核心算法与工具
│   └── ...
├── output/                   # 倍率/签名等衍生数据（可选）
├── archive/ 或 legacy/       # 归档的测试、旧脚本（可选）
├── generate-combinations-json.cjs
├── multiplier-search-server.js
├── multiplier-search-engine.js
└── package.json
```

---

## 五、已完成的整理（归档）

- **archive/** 已创建，以下内容已移入其中，根目录仅保留实验与核心代码：
  - 根目录 test-*.js / test-*.cjs、debug-*.js / debug-*.cjs
  - analyze-relation-data.*、analyze-validGroups-distribution.js、check-progress.js、query-database.js
  - payline-matching-demo.cjs、payline-encoding-integration.cjs、relation-payline-test.cjs、demo-enhanced-matching.cjs、enhanced-payline-matching-test.cjs、payline-structure-analysis.cjs
  - enhanced-payline-test-results-*.json、output/test-export.json
  - **resource/** 整目录（与 src/ 重复的实现）
- 实验与日常使用仅依赖根目录与 `src/`、`scripts/` 下保留的入口与工具。

## 六、可选后续

1. **统一 matrix-signatures 路径**：`load-combinations.cjs` 可改为读 `output/matrix-signatures.json`，或在文档中明确当前约定。  
2. 若不再需要归档内容，可删除 `archive/` 目录。
