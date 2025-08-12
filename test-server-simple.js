/**
 * 简化的服务器用于测试新功能
 */

import express from "express";
import { MultiplierSearchEngine } from "./multiplier-search-engine.js";

const app = express();
app.use(express.json());

// 创建搜索引擎实例
const searchEngine = new MultiplierSearchEngine();
let isInitialized = false;

// 初始化
async function initialize() {
  try {
    console.log("正在初始化搜索引擎...");
    await searchEngine.initialize();
    isInitialized = true;
    console.log("搜索引擎初始化完成");
  } catch (error) {
    console.error("初始化失败:", error);
    throw error;
  }
}

// 健康检查
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    initialized: isInitialized,
    timestamp: new Date().toISOString(),
  });
});

// 测试signature赔率计算
app.post("/api/signature-payouts", async (req, res) => {
  if (!isInitialized) {
    return res.status(503).json({
      error: "搜索引擎尚未准备就绪",
    });
  }

  const { signature } = req.body;

  if (!signature) {
    return res.status(400).json({
      error: "缺少signature参数",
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

// 启动服务器
const PORT = 3001; // 使用不同的端口避免冲突

async function startServer() {
  try {
    await initialize();

    app.listen(PORT, () => {
      console.log(`测试服务器运行在 http://localhost:${PORT}`);
      console.log(`健康检查: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("服务器启动失败:", error);
    process.exit(1);
  }
}

startServer();
