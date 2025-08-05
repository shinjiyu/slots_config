#!/usr/bin/env node

/**
 * 连接分析脚本 - 详细分析512个编码的过滤过程
 */

import { ConnectionAnalyzer } from './utils/ConnectionAnalyzer';

function main(): void {
  console.log('🔍 开始详细分析512个9位编码的过滤过程...\n');

  try {
    // 执行详细的过滤步骤分析
    ConnectionAnalyzer.analyzeFilteringSteps();
    
    // 分析传递性冲突的具体例子
    ConnectionAnalyzer.analyzeTransitivityConflicts();
    
    console.log('\n🎉 分析完成!');

  } catch (error) {
    console.error('❌ 分析失败:', error);
    process.exit(1);
  }
}

// 直接运行
main();