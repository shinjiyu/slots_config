# 实用算法：给定连线和目标赔率输出图案

## 目标

在**给定连线配置**和**目标赔率**下，输出一个或多个 **3×5 符号图案**，使得按该连线规则计算得到的总赔率等于（或在容差内接近）目标赔率。

## 算法流程

```
输入: paylines, symbols, targetPayout, options (tolerance, maxPatterns, maxSearch)
  ↓
1) 在关系编码空间中搜索「总赔率在 targetPayout ± tolerance 内」的候选编码
   → 使用 RelationEncodingTraversal.searchByTargetPayout()
  ↓
2) 对每个候选编码:
   a) 做连通域分析 → ConsecutiveDetector.detectConsecutiveWithComponents()
   b) 得到每个连通域在「每条线、每种符号」下的赔率贡献
   c) 为每个连通域选一个符号，使各域贡献之和 = targetPayout（回溯枚举）
   d) 若存在精确解则用该分配；否则若「最优分配」总赔率在容差内则用最优分配
  ↓
3) 用「连通域 → 符号」分配填充 3×5 网格 → 输出 pattern[3][5]
  ↓
输出: TargetPayoutPatternResult[]（pattern, encoding, totalPayout, componentAssignment）
```

## 关键点

- **关系编码候选**：沿用现有 516k+ 组合的遍历与过滤，只保留总赔率在目标附近的编码，避免暴力枚举 8^15。
- **连通域 + 符号分配**：同一编码下，不同「每域选哪个符号」会得到不同总赔率；通过回溯在每域可选符号的贡献中选一组，使和等于目标。
- **输出**：直接给出可展示、可存盘的 3×5 符号矩阵（每格为 `symbol.id`），便于前端或测试使用。

## 使用方式

### 编程调用

```ts
import { generatePatternsForPayout } from './utils/TargetPayoutPatternGenerator';
import { DEFAULT_PAYLINES, DEFAULT_SYMBOLS } from './config/default';

const results = await generatePatternsForPayout(
  DEFAULT_PAYLINES,
  DEFAULT_SYMBOLS,
  100,  // 目标赔率
  { tolerance: 5, maxPatterns: 5, maxSearch: 100000 }
);

for (const r of results) {
  console.log('总赔率:', r.totalPayout);
  console.log('图案:', r.pattern);  // 3×5 的 symbol.id 矩阵
}
```

### 命令行

```bash
# 生成总赔率约 100 的图案（默认 3 个）
npx tsx src/generatePatternForPayout.ts 100

# 指定其他目标赔率
npx tsx src/generatePatternForPayout.ts 184
```

或使用 npm 脚本（传入目标赔率）：

```bash
npm run generate-pattern-for-payout -- 80
```

默认使用 `config/default.ts` 的 8 符号与 40 条线；若需使用 `paylines.json` / `symbols_config.json`，可设置环境变量后再运行：

```bash
USE_CONFIG_FILES=1 npx tsx src/generatePatternForPayout.ts 100
```

## 依赖与配置

- 使用项目内已有实现，不新增第三方依赖。
- 连线与符号：优先读 `src/config/paylines.json`、`src/config/symbols_config.json`；若不存在则用 `config/default.ts` 的 `DEFAULT_PAYLINES`、`DEFAULT_SYMBOLS`。
- 关系编码预计算：由 `RelationEncodingTraversal` 在内存中基于有效连接组与兼容性表生成候选，无需预先跑满 516k 组合；搜索量由 `maxSearch` 控制。

## 限制与扩展

- **可解性**：并非任意目标赔率都存在对应图案；若在容差内无解，会返回空数组。
- **多解**：同一目标赔率可有多种图案，通过 `maxPatterns` 控制返回数量，并对图案做简单去重。
- **扩展**：若需从预计算组合表（如 slot-combinations-chunks）按赔率查编码再生成图案，可在本算法前增加「按 payout 查 encodingId」的步骤，再对指定 encoding 做步骤 2–3。
