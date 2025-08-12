# 倍率搜索器 (Multiplier Search Tool)

这是一个基于 `calcPropertySymbols.js` 脚本的 H5 应用程序，用于搜索特定倍率对应的 matrix signatures。

## 功能特性

- 🔍 **单倍率搜索**: 输入一个倍率值，查找所有匹配的 signatures
- 📊 **批量搜索**: 同时搜索多个倍率值
- 📥 **结果导出**: 将搜索结果导出为 JSON 文件
- 📈 **倍率范围查询**: 获取所有可能的倍率值范围信息
- 💎 **现代化 UI**: 响应式设计，支持移动端访问
- ⚡ **实时搜索**: 基于真实的组合数据进行计算

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动服务器

```bash
npm run multiplier-server
```

或者直接运行：

```bash
node multiplier-search-server.js
```

### 3. 访问应用

打开浏览器访问: http://localhost:3000

## 文件结构

```
├── multiplier-search.html          # H5前端页面
├── multiplier-search-engine.js     # 搜索引擎模块
├── multiplier-search-server.js     # Express服务器
├── multiplier-search-README.md     # 本文档
└── src/utils/calcPropertySymbols.js # 原始计算脚本
```

## API 接口

### 健康检查

```
GET /api/health
```

### 单倍率搜索

```
POST /api/search
Content-Type: application/json

{
  "multiplier": 184
}
```

### 批量搜索

```
POST /api/batch-search
Content-Type: application/json

{
  "multipliers": [184, 200, 250, 300]
}
```

### 获取倍率范围

```
GET /api/multiplier-range
```

### 导出结果

```
POST /api/export
Content-Type: application/json

{
  "results": {...},
  "filename": "custom-filename.json"
}
```

## 使用指南

### 单倍率搜索

1. 在输入框中输入目标倍率值（例如：184）
2. 点击"🔍 查找 Signatures"按钮
3. 等待搜索完成，查看结果

### 批量搜索

1. 点击"📊 批量搜索"按钮
2. 在弹窗中输入多个倍率值，用逗号分隔（例如：184, 200, 250, 300）
3. 点击"开始搜索"
4. 等待搜索完成，查看分组结果

### 导出结果

1. 完成搜索后，点击"📥 导出结果"按钮
2. 结果将保存到 `output/` 目录下
3. 文件名格式为：`multiplier-search-results-{timestamp}.json`

### 查看倍率范围

1. 点击"📈 获取范围"按钮
2. 查看当前数据集中的倍率值范围信息
3. 包括最小值、最大值、不同值数量等统计信息

## 技术架构

### 前端 (multiplier-search.html)

- 纯 HTML5 + JavaScript
- 现代化 CSS 样式
- 响应式设计
- 实时 API 调用

### 后端 (multiplier-search-server.js)

- Express.js 服务器
- RESTful API 设计
- CORS 支持
- 错误处理

### 搜索引擎 (multiplier-search-engine.js)

- 基于原始脚本逻辑
- 支持批量搜索
- 内存优化
- 进度回调

## 数据依赖

该工具依赖以下数据文件：

- `src/config/load-combinations.cjs` - 组合数据加载器
- `src/config/symbols_config.json` - 符号配置
- `src/config/matrix-signatures.json` - Matrix signatures
- `src/config/slot-combinations-*` - 组合数据文件

## 性能说明

- 初始化时间：约 10-30 秒（取决于数据量）
- 单次搜索：通常在几秒钟内完成
- 批量搜索：时间与倍率数量成正比
- 内存使用：约 100-500MB（取决于数据集大小）

## 错误处理

常见错误及解决方案：

1. **服务器连接失败**

   - 确保服务器正在运行
   - 检查端口 3000 是否被占用

2. **数据初始化失败**

   - 检查数据文件是否完整
   - 确保文件路径正确

3. **搜索超时**
   - 减少批量搜索的倍率数量
   - 等待服务器初始化完成

## 开发说明

### 修改搜索逻辑

如需修改搜索算法，编辑 `multiplier-search-engine.js` 中的相关方法：

```javascript
calculateMatrixStatistics(matrix, symbolMatrix, combinations3from8);
```

### 添加新的 API 端点

在 `multiplier-search-server.js` 中添加新的路由：

```javascript
app.post("/api/new-endpoint", async (req, res) => {
  // 实现逻辑
});
```

### 自定义 UI 样式

修改 `multiplier-search.html` 中的 CSS 样式部分。

## 许可证

本项目遵循原项目的许可证协议。

## 更新日志

### v1.0.0

- 实现基本的单倍率搜索功能
- 添加批量搜索支持
- 实现结果导出功能
- 添加倍率范围查询
- 创建现代化的 H5 界面
- 集成 Express 服务器

---

如有问题或建议，请提交 Issue 或 Pull Request。
