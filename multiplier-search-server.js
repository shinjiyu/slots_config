/**
 * 倍率搜索服务器
 * 为H5页面提供API服务
 */

import cors from "cors";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { MultiplierSearchEngine } from "./multiplier-search-engine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());

// 设置正确的 MIME 类型
app.use(
  express.static(__dirname, {
    setHeaders: (res, filePath) => {
      console.log("静态文件请求:", filePath); // 调试日志
      if (filePath.endsWith(".js")) {
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      } else if (filePath.endsWith(".html")) {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
      } else if (filePath.endsWith(".css")) {
        res.setHeader("Content-Type", "text/css; charset=utf-8");
      } else if (filePath.endsWith(".ico")) {
        res.setHeader("Content-Type", "image/x-icon");
      }
    },
  })
);

// 创建搜索引擎实例
const searchEngine = new MultiplierSearchEngine();

// 初始化状态
let isInitialized = false;
let initializationError = null;

// 初始化搜索引擎
async function initializeEngine() {
  if (isInitialized) return;

  try {
    console.log("正在初始化搜索引擎...");
    await searchEngine.initialize();
    isInitialized = true;
    console.log("搜索引擎初始化完成");
  } catch (error) {
    initializationError = error;
    console.error("搜索引擎初始化失败:", error);
  }
}

// 在服务器启动时初始化
initializeEngine();

// API路由

// 健康检查
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    initialized: isInitialized,
    error: initializationError ? initializationError.message : null,
    timestamp: new Date().toISOString(),
  });
});

// 搜索倍率
app.post("/api/search", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未初始化",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  const { multiplier } = req.body;

  if (typeof multiplier !== "number" || isNaN(multiplier)) {
    return res.status(400).json({
      error: "无效的倍率值",
      details: "倍率必须是一个有效的数字",
    });
  }

  try {
    console.log(`开始搜索倍率: ${multiplier}`);
    const startTime = Date.now();

    const results = await searchEngine.searchByMultiplier(
      multiplier,
      (progress) => {
        // 这里可以通过WebSocket或SSE发送进度更新
        console.log(`搜索进度: ${progress.percentage}%`);
      }
    );

    const endTime = Date.now();
    const duration = endTime - startTime;

    console.log(`搜索完成，耗时: ${duration}ms，找到 ${results.length} 个结果`);

    res.json({
      success: true,
      multiplier,
      results,
      count: results.length,
      duration,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("搜索过程中出错:", error);
    res.status(500).json({
      error: "搜索过程中出现错误",
      details: error.message,
    });
  }
});

// 批量搜索
app.post("/api/batch-search", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未初始化",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  const { multipliers } = req.body;

  if (!Array.isArray(multipliers) || multipliers.length === 0) {
    return res.status(400).json({
      error: "无效的倍率数组",
      details: "必须提供一个非空的倍率数组",
    });
  }

  // 验证所有倍率值
  for (const multiplier of multipliers) {
    if (typeof multiplier !== "number" || isNaN(multiplier)) {
      return res.status(400).json({
        error: "无效的倍率值",
        details: `倍率 ${multiplier} 不是有效的数字`,
      });
    }
  }

  try {
    console.log(`开始批量搜索: ${multipliers.join(", ")}`);
    const startTime = Date.now();

    const results = await searchEngine.batchSearchByMultipliers(
      multipliers,
      (progress) => {
        console.log(
          `批量搜索进度: ${progress.percentage}%，当前倍率: ${progress.currentMultiplier}`
        );
      }
    );

    const endTime = Date.now();
    const duration = endTime - startTime;

    console.log(`批量搜索完成，耗时: ${duration}ms`);

    res.json({
      success: true,
      multipliers,
      results,
      duration,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("批量搜索过程中出错:", error);
    res.status(500).json({
      error: "批量搜索过程中出现错误",
      details: error.message,
    });
  }
});

// 获取倍率范围
app.get("/api/multiplier-range", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未初始化",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  try {
    console.log("获取倍率范围");
    const range = await searchEngine.getMultiplierRange();

    res.json({
      success: true,
      range,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("获取倍率范围时出错:", error);
    res.status(500).json({
      error: "获取倍率范围时出现错误",
      details: error.message,
    });
  }
});

// 导出搜索结果
app.post("/api/export", async (req, res) => {
  const { results, filename } = req.body;

  if (!results) {
    return res.status(400).json({
      error: "缺少结果数据",
      details: "必须提供要导出的结果数据",
    });
  }

  try {
    const filePath = searchEngine.exportResults(results, filename);

    res.json({
      success: true,
      filePath,
      message: "结果导出成功",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("导出结果时出错:", error);
    res.status(500).json({
      error: "导出结果时出现错误",
      details: error.message,
    });
  }
});

// 计算signature的所有可能赔率
app.post("/api/signature-payouts", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未准备就绪",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  const { signature } = req.body;

  if (!signature) {
    return res.status(400).json({
      error: "缺少signature参数",
      details: "必须提供要查询的signature",
    });
  }

  try {
    console.log(`计算signature ${signature} 的所有可能赔率`);
    const payoutData = await searchEngine.calculateSignaturePayouts(signature);

    res.json({
      success: true,
      data: payoutData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("计算signature赔率时出错:", error);
    res.status(500).json({
      error: "计算signature赔率时出现错误",
      details: error.message,
    });
  }
});

// 根据目标赔率获取符号分配方案
app.post("/api/symbol-allocation", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未准备就绪",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  const { encodingId, targetPayout } = req.body;

  if (!encodingId || targetPayout === undefined) {
    return res.status(400).json({
      error: "缺少必要参数",
      details: "必须提供encodingId和targetPayout",
    });
  }

  try {
    console.log(
      `🎯 获取编码ID ${encodingId} 在赔率 ${targetPayout} 下的符号分配`
    );
    const allocationData = await searchEngine.getSymbolAllocationForPayout(
      encodingId,
      targetPayout
    );

    console.log("📊 符号分配数据:", allocationData);
    console.log("🎯 symbolAllocation:", allocationData.symbolAllocation);
    console.log("🔍 visualization:", allocationData.visualization);

    if (
      allocationData.visualization &&
      allocationData.visualization.connectedComponents
    ) {
      console.log(
        "🎨 connectedComponents:",
        allocationData.visualization.connectedComponents
      );
      console.log(
        "📍 positionToComponent:",
        allocationData.visualization.connectedComponents.positionToComponent
      );
      console.log(
        "🎨 componentColors:",
        allocationData.visualization.connectedComponents.componentColors
      );
    }

    res.json({
      success: true,
      data: allocationData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ 获取符号分配时出错:", error);
    res.status(500).json({
      error: "获取符号分配时出现错误",
      details: error.message,
    });
  }
});

// 查询连接编码序号
app.post("/api/connection-encoding", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未初始化",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  const { signature } = req.body;

  if (!signature) {
    return res.status(400).json({
      error: "缺少signature参数",
      details: "必须提供要查询的signature",
    });
  }

  try {
    console.log(`查询连接编码序号: ${signature}`);
    const result = await searchEngine.getConnectionEncoding(signature);

    res.json({
      success: true,
      signature,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("查询连接编码时出错:", error);
    res.status(500).json({
      success: false,
      error: "查询连接编码时出现错误",
      details: error.message,
    });
  }
});

// 生成连接编码可视化
app.post("/api/encoding-visualization", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未初始化",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  const { encodingId } = req.body;

  if (!encodingId || typeof encodingId !== "number") {
    return res.status(400).json({
      error: "缺少或无效的encodingId参数",
      details: "encodingId必须是一个有效的数字",
    });
  }

  try {
    console.log(`生成连接编码可视化: ${encodingId}`);
    const result = await searchEngine.generateEncodingVisualization(encodingId);

    res.json({
      success: true,
      encodingId,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("生成编码可视化时出错:", error);
    res.status(500).json({
      success: false,
      error: "生成编码可视化时出现错误",
      details: error.message,
    });
  }
});

// 静态文件服务 - 主页
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "multiplier-search-simple.html"));
});

// 备用的复杂版本
app.get("/advanced", (req, res) => {
  res.sendFile(path.join(__dirname, "multiplier-search.html"));
});

// 测试页面
app.get("/test", (req, res) => {
  res.sendFile(path.join(__dirname, "test-basic.html"));
});

// 连接编码可视化工具
app.get("/visualizer", (req, res) => {
  res.sendFile(path.join(__dirname, "encoding-visualizer.html"));
});

// signature反查工具
app.get("/signature-search", (req, res) => {
  res.sendFile(path.join(__dirname, "signature-search.html"));
});

app.get("/payout-visualizer", (req, res) => {
  res.sendFile(path.join(__dirname, "payout-visualizer.html"));
});

// 通过连接编码序号查询signature
app.post("/api/signature-search", async (req, res) => {
  const { encodingId } = req.body;

  if (!encodingId || typeof encodingId !== "number" || encodingId < 1) {
    return res.status(400).json({
      error: "无效的连接编码序号",
      details: "连接编码序号必须是大于0的数字",
    });
  }

  try {
    console.log(`通过连接编码序号查询signature: ${encodingId}`);

    const result = searchEngine.searchSignatureByEncodingId(encodingId);

    res.json(result);
  } catch (error) {
    console.error("signature查询失败:", error);
    res.status(500).json({
      error: "signature查询失败",
      details: error.message,
    });
  }
});

// 根据赔率查找编码ID列表
app.post("/api/find-encodings-by-payout", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未准备就绪",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  try {
    const { targetPayout, tolerance = 0.1 } = req.body;

    if (
      !targetPayout ||
      typeof targetPayout !== "number" ||
      targetPayout <= 0
    ) {
      return res.status(400).json({
        error: "请提供有效的目标赔率",
        details: "targetPayout必须是大于0的数字",
      });
    }

    const result = searchEngine.findEncodingIdsByPayout(
      targetPayout,
      tolerance
    );

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("查找编码ID失败:", error);
    res.status(500).json({
      error: "查找编码ID时出现错误",
      details: error.message,
    });
  }
});

// 获取所有可用赔率列表
app.get("/api/available-payouts", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未准备就绪",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  try {
    const payouts = searchEngine.getAllAvailablePayouts();
    const statistics = searchEngine.getPayoutStatistics();

    res.json({
      success: true,
      data: {
        payouts: payouts,
        statistics: statistics,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("获取赔率列表失败:", error);
    res.status(500).json({
      error: "获取赔率列表时出现错误",
      details: error.message,
    });
  }
});

// 获取赔率统计信息
app.get("/api/payout-statistics", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未准备就绪",
      details: initializationError
        ? initializationError.message
        : "正在初始化中...",
    });
  }

  try {
    const statistics = searchEngine.getPayoutStatistics();

    res.json({
      success: true,
      data: statistics,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("获取赔率统计失败:", error);
    res.status(500).json({
      error: "获取赔率统计时出现错误",
      details: error.message,
    });
  }
});

// favicon.ico 处理 - 避免 404 错误
app.get("/favicon.ico", (req, res) => {
  res.status(204).end();
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    error: "页面未找到",
    path: req.path,
  });
});

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error("服务器错误:", error);
  res.status(500).json({
    error: "服务器内部错误",
    details: error.message,
  });
});

// 启动服务器
app.listen(port, () => {
  console.log(`倍率搜索服务器运行在 http://localhost:${port}`);
  console.log(`主页: http://localhost:${port}`);
  console.log(`API健康检查: http://localhost:${port}/api/health`);
});

// 优雅关闭
process.on("SIGTERM", () => {
  console.log("收到SIGTERM信号，正在关闭服务器...");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("收到SIGINT信号，正在关闭服务器...");
  process.exit(0);
});

export default app;
