# 测试说明

项目当前无单元测试框架，通过**脚本验证**与**管线冒烟测试**保证核心行为正确。

---

## 快速测试

```bash
# 关系编码验证 + 连接分析（约 3 秒）
npm test

# 按目标赔率生成图案冒烟测试（约 3–5 秒）
npm run test:pattern
```

---

## 测试内容

### 1. `npm test`

- **validate-examples**：验证若干 9 位编码的接口状态与传递性（编码 0、1、15、73、511 等）。
- **analyze-connections**：分析 512 个 9 位编码的过滤过程，确认得到 127 个有效连接组、75% 传递性过滤等。

**预期**：全部通过，退出码 0。

### 2. `npm run test:pattern`

- 调用 `generatePatternForPayout(80)`，在默认连线与符号下生成总赔率约 80 的 3×5 图案。
- **预期**：输出至少 1 个图案，并打印 3 行 5 列符号，退出码 0。

### 3. 可选：完整预计算管线

```bash
npm run generate-data
npm run generate-paylines
echo y | npm run generate-combinations
npm run precompute-connected
```

**预期**：无报错，产出 `src/config/*.json` 与 `src/output/connected-stats/*.json`。

---

## 测试结果示例

**validate-examples**：编码 1、73、511 传递性有效；编码 15 按预期判定为无效（传递性冲突）。

**analyze-connections**：总组合 512 → 传递性后 128 → 空接口过滤后 127，过滤率约 75.2%。

**test:pattern**：输出「找到 1 个图案」「总赔率 80」及 3×5 网格。
