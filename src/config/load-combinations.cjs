/**
 * 组合数据加载器
 * 用于加载分块保存的组合数据
 */
const fs = require("fs");
const path = require("path");

class CombinationsLoader {
  constructor() {
    this.metadata = null;
    this.connectionGroups = null;
    this.index = null;
    this.loadedChunks = new Map();
  }

  /**
   * 加载元数据和连接组
   */
  loadMetadata() {
    if (this.metadata) return this.metadata;

    const metadataPath = path.join(
      __dirname,
      "slot-combinations-metadata.json"
    );
    const data = JSON.parse(fs.readFileSync(metadataPath, "utf8"));

    this.metadata = data.metadata;
    this.connectionGroups = data.connectionGroups;

    const paylineData = JSON.parse(
      fs.readFileSync(path.join(__dirname, "payline-connections.json"), "utf8")
    );
    this.paylines = paylineData.paylineConnections;

    const symbolData = JSON.parse(
      fs.readFileSync(path.join(__dirname, "symbols_config.json"), "utf8")
    );
    this.symbolDatas = symbolData;

    this.combinationsSignatures = JSON.parse(
      fs.readFileSync(path.join(__dirname, "matrix-signatures.json"), "utf8")
    ).signatures;

    return this.metadata;
  }

  /**
   * 加载索引文件
   */
  loadIndex() {
    if (this.index) return this.index;

    const indexPath = path.join(__dirname, "slot-combinations-index.json");
    this.index = JSON.parse(fs.readFileSync(indexPath, "utf8"));

    return this.index;
  }

  /**
   * 加载指定的分块
   * @param {number} chunkIndex - 分块索引（从0开始）
   */
  loadChunk(chunkIndex) {
    if (this.loadedChunks.has(chunkIndex)) {
      return this.loadedChunks.get(chunkIndex);
    }

    const index = this.loadIndex();
    if (chunkIndex < 0 || chunkIndex >= index.totalChunks) {
      throw new Error(`分块索引超出范围: ${chunkIndex}`);
    }

    const chunkInfo = index.chunkFiles[chunkIndex];
    const chunkPath = path.join(
      __dirname,
      "slot-combinations-chunks",
      chunkInfo.fileName
    );
    const chunk = JSON.parse(fs.readFileSync(chunkPath, "utf8"));

    this.loadedChunks.set(chunkIndex, chunk);
    return chunk;
  }

  /**
   * 根据ID获取组合
   * @param {number} id - 组合ID
   */
  getCombinationById(id) {
    const index = this.loadIndex();

    // 二分查找确定分块
    let left = 0;
    let right = index.chunkFiles.length - 1;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const chunkInfo = index.chunkFiles[mid];

      if (id >= chunkInfo.startId && id <= chunkInfo.endId) {
        // 找到包含该ID的分块
        const chunk = this.loadChunk(mid);
        return chunk.find((c) => c.id === id);
      }

      if (id < chunkInfo.startId) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    }

    return null; // 未找到
  }

  /**
   * 获取指定范围的组合
   * @param {number} start - 起始索引
   * @param {number} count - 获取数量
   */
  getCombinationsRange(start, count) {
    const index = this.loadIndex();
    const result = [];

    let remainingCount = count;
    let currentIndex = start;

    while (remainingCount > 0 && currentIndex < index.totalCombinations) {
      // 确定当前索引所在的分块
      const chunkIndex = Math.floor(currentIndex / index.chunkSize);
      const offsetInChunk = currentIndex % index.chunkSize;

      if (chunkIndex >= index.totalChunks) break;

      // 加载分块
      const chunk = this.loadChunk(chunkIndex);

      // 计算在当前分块中要获取的数量
      const availableInChunk = chunk.length - offsetInChunk;
      const countFromChunk = Math.min(availableInChunk, remainingCount);

      // 添加到结果中
      for (let i = 0; i < countFromChunk; i++) {
        result.push(chunk[offsetInChunk + i]);
      }

      // 更新计数
      remainingCount -= countFromChunk;
      currentIndex += countFromChunk;
    }

    return result;
  }

  /**
   * 获取所有组合（警告：可能非常大）
   */
  getAllCombinations() {
    console.warn("警告：获取所有组合可能会消耗大量内存！");

    const index = this.loadIndex();
    let allCombinations = [];

    for (let i = 0; i < index.totalChunks; i++) {
      const chunk = this.loadChunk(i);
      allCombinations = allCombinations.concat(chunk);
    }

    return allCombinations;
  }

  /**
   * 按条件过滤组合（高效实现）
   * @param {Function} filterFn - 过滤函数
   * @param {number} limit - 最大返回数量
   */
  filterCombinations(filterFn, limit = Infinity) {
    const index = this.loadIndex();
    const result = [];

    for (let i = 0; i < index.totalChunks; i++) {
      if (result.length >= limit) break;

      const chunk = this.loadChunk(i);
      const filteredFromChunk = chunk.filter(filterFn);

      // 添加到结果中，但不超过限制
      const remaining = limit - result.length;
      result.push(...filteredFromChunk.slice(0, remaining));
    }

    return result;
  }

  /**
   * 获取统计信息
   */
  getStats() {
    this.loadMetadata();
    this.loadIndex();

    return {
      ...this.metadata,
      totalCombinations: this.index.totalCombinations,
      totalChunks: this.index.totalChunks,
      chunkSize: this.index.chunkSize,
    };
  }
}

// 导出加载器
module.exports = new CombinationsLoader();
