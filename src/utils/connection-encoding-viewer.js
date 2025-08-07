/**
 * 连接编码查看器启动脚本
 * 用于在浏览器中打开连接编码查看器
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import open from 'open';

// 获取当前文件目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 配置
const PORT = 3001;
const HOST = 'localhost';

// 创建HTTP服务器
const server = http.createServer((req, res) => {
  // 解析请求URL
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname === '/' ? '/connection-encoding-viewer.html' : url.pathname;
  
  // 确定文件路径
  let filePath;
  if (pathname.startsWith('/src/')) {
    // 访问项目根目录下的文件
    filePath = path.join(process.cwd(), pathname);
  } else {
    // 访问当前目录下的文件
    filePath = path.join(__dirname, pathname);
  }
  
  // 获取文件扩展名
  const extname = path.extname(filePath);
  
  // 设置内容类型
  const contentTypeMap = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml'
  };
  
  const contentType = contentTypeMap[extname] || 'text/plain';
  
  // 读取文件
  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        // 文件不存在
        res.writeHead(404);
        res.end(`文件不存在: ${pathname}`);
      } else {
        // 服务器错误
        res.writeHead(500);
        res.end(`服务器错误: ${error.code}`);
      }
    } else {
      // 成功响应
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

// 启动服务器
server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}`;
  console.log(`连接编码查看器已启动: ${url}`);
  
  // 自动打开浏览器
  open(url).catch(() => {
    console.log(`请手动在浏览器中打开: ${url}`);
  });
  
  console.log('按 Ctrl+C 停止服务器');
});

// 处理服务器关闭
process.on('SIGINT', () => {
  console.log('\n正在关闭服务器...');
  server.close(() => {
    console.log('服务器已关闭');
    process.exit(0);
  });
});