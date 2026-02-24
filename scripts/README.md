# Scripts

预计算与实验相关脚本。

| 脚本 | 说明 | 命令 |
|------|------|------|
| precompute-connected-and-payline.cjs | 对组合分块做连通域与连线统计，写入 `src/output/connected-stats/` | `npm run precompute-connected` |

依赖：`src/config/slot-combinations-chunks/`、`src/config/payline-connections.json`、`src/utils/relation-encoding-core.js`、`src/utils/relation-encoding-utils.cjs`。
