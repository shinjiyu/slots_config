# 实验复现步骤

按下列顺序执行即可从零复现预计算与主要实验。**所有命令均在项目根目录执行**，且均使用仓库内已有实现，不新增脚本逻辑。

---

## 环境要求

- Node.js 18+
- 已执行 `npm install`

---

## 复现顺序

### 1. 生成关系编码预计算数据（有效连接组 + 兼容性表）

```bash
npm run generate-data
```

- **实现**：`src/generatePrecomputedData.ts`（通过 `RelationEncodingTester` 调用 `RelationEncodingGenerator`）。
- **产出**：
  - `src/config/precomputed-relation-data.json`
  - `src/config/relation-data-light.json`
- **预期**：控制台可看到有效连接组数量（约 127）、兼容性表维度等。

---

### 2. 生成 40 条连线的连接组描述

```bash
npm run generate-paylines
```

- **实现**：`src/generatePaylineConnections.ts`。
- **依赖**：上一步生成的 `src/config/relation-data-light.json`。
- **产出**：`src/config/payline-connections.json`、`src/config/payline-connections-light.json`。

---

### 3. 生成所有有效组合并分块保存

```bash
echo y | npm run generate-combinations
```

- **说明**：脚本会先估算序列数并询问是否继续，用 `echo y |` 可非交互确认。
- **实现**：根目录 `generate-combinations-json.cjs`。
- **依赖**：步骤1 的预计算数据（优先读 `precomputed-relation-data.json`，否则 `relation-data-light.json`）。
- **产出**：
  - `src/config/slot-combinations-metadata.json`
  - `src/config/slot-combinations-index.json`
  - `src/config/slot-combinations-chunks/combinations-chunk-1.json` …（约 5–6 个块，视总数而定）
- **预期**：metadata 中可见 `totalCombinations`（约 51 万量级）、`generationTimeSeconds` 等。

---

### 4. 预计算连通域与连线统计（按块）

```bash
npm run precompute-connected
```

- **实现**：`scripts/precompute-connected-and-payline.cjs`。
- **依赖**：步骤2 的 `payline-connections.json`、步骤3 的 `slot-combinations-chunks/*` 及 `src/utils/relation-encoding-core.js`、`relation-encoding-utils.cjs`。
- **产出**：`src/output/connected-stats/connected-stats-chunk-1.json` …（与组合块一一对应）。
- **说明**：若缺少 `relation-encoding-core.js` / `relation-encoding-utils.cjs`，脚本会报错并退出，需保证这两个文件存在。

---

### 5. 分析/验证（可选，任意顺序）

- 分析 512 编码过滤与传递性：
  ```bash
  npm run analyze-connections
  ```
- 验证若干 9 位编码例子：
  ```bash
  npm run validate-examples
  ```
- 分析兼容性：
  ```bash
  npm run analyze-compatibility
  ```

---

### 6. 倍率搜索与相关实验（可选）

- 倍率/符号属性计算（依赖 `src/config` 下的组合与配置）：
  ```bash
  npm run calc-property-symbols
  ```
- 启动倍率搜索服务（会使用 `output/matrix-signatures.json`、`output/precomputed-payouts.json` 等，若不存在需先由对应脚本生成或从已有数据拷贝）：
  ```bash
  npm run multiplier-server
  ```
- 演示倍率搜索：
  ```bash
  npm run demo-multiplier-search
  ```

**注意**：`matrix-signatures.json` 当前可由 `src/utils/coloring-test.js` 在跑完组合与连通域流程后生成并写入 `output/`；若倍率引擎读的是 `src/config/matrix-signatures.json`，需在文档或脚本中统一约定路径（见 `docs/FILE-ORGANIZATION.md`）。

---

## 一键复现（推荐顺序）

若希望一次性跑完核心管线，可依次执行：

```bash
npm run generate-data
npm run generate-paylines
echo y | npm run generate-combinations
npm run precompute-connected
```

然后再按需执行分析脚本与倍率相关实验。

---

## 实验数据存放位置汇总

| 数据 | 路径 |
|------|------|
| 有效连接组（完整/轻量） | `src/config/precomputed-relation-data.json`, `relation-data-light.json` |
| 连线连接组 | `src/config/payline-connections.json`, `payline-connections-light.json` |
| 组合元数据与索引 | `src/config/slot-combinations-metadata.json`, `slot-combinations-index.json` |
| 组合分块 | `src/config/slot-combinations-chunks/combinations-chunk-*.json` |
| 连通域统计分块 | `src/output/connected-stats/connected-stats-chunk-*.json` |
| 矩阵签名/预计算倍率（若使用） | `output/matrix-signatures.json`, `output/precomputed-payouts.json` 等（见 FILE-ORGANIZATION.md） |
