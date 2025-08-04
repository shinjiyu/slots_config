import { GenerationResult, GenerationStats } from '../types';
import { DEFAULT_SYMBOLS } from '../config/default';

export class ResultDisplay {
  private container: HTMLElement;
  private static instance: ResultDisplay;

  private constructor(containerId: string) {
    this.container = document.getElementById(containerId)!;
    this.addStyles();
  }

  public static initialize(containerId: string): ResultDisplay {
    if (!ResultDisplay.instance) {
      ResultDisplay.instance = new ResultDisplay(containerId);
    }
    return ResultDisplay.instance;
  }

  private addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .results-container {
        margin-top: 20px;
      }
      .grid-display {
        display: inline-block;
        margin: 10px;
        padding: 10px;
        border: 1px solid #ccc;
        border-radius: 4px;
      }
      .grid-row {
        display: flex;
      }
      .grid-cell {
        width: 40px;
        height: 40px;
        border: 1px solid #ddd;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 2px;
      }
      .stats-display {
        margin-top: 20px;
        padding: 10px;
        background-color: #f5f5f5;
        border-radius: 4px;
      }
      .winning-lines {
        margin-top: 10px;
        font-size: 0.9em;
      }
      .export-button {
        margin-top: 10px;
        padding: 5px 10px;
        background-color: #4CAF50;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
      }
      .export-button:hover {
        background-color: #45a049;
      }
    `;
    document.head.appendChild(style);
  }

  public displayResults(results: GenerationResult[], stats: GenerationStats): void {
    console.log('显示结果:', { results, stats });
    
    this.container.innerHTML = '';
    
    // 添加统计信息
    const statsDiv = document.createElement('div');
    statsDiv.className = 'stats-display';
    statsDiv.innerHTML = `
      <h3>生成统计</h3>
      <p>总尝试次数: ${stats.totalAttempts}</p>
      <p>成功生成数量: ${stats.successfulPatterns}</p>
      <p>平均赔率: ${stats.averagePayout.toFixed(2)}</p>
      <p>生成耗时: ${(stats.timeElapsed / 1000).toFixed(2)}秒</p>
    `;
    this.container.appendChild(statsDiv);

    // 创建结果容器
    const resultsContainer = document.createElement('div');
    resultsContainer.className = 'results-container';
    
    // 显示每个生成的图案
    results.forEach((result, index) => {
      const gridDisplay = document.createElement('div');
      gridDisplay.className = 'grid-display';
      
      // 添加标题
      const title = document.createElement('h4');
      title.textContent = `图案 ${index + 1} (赔率: ${result.payout})`;
      gridDisplay.appendChild(title);

      // 显示网格
      result.grid.forEach(row => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'grid-row';
        
        row.forEach(cell => {
          const cellDiv = document.createElement('div');
          cellDiv.className = 'grid-cell';
          const symbol = DEFAULT_SYMBOLS.find(s => s.id === cell);
          cellDiv.textContent = symbol ? symbol.name : cell;
          rowDiv.appendChild(cellDiv);
        });
        
        gridDisplay.appendChild(rowDiv);
      });

      // 显示获胜线
      if (result.winningLines && result.winningLines.length > 0) {
        const winningLinesDiv = document.createElement('div');
        winningLinesDiv.className = 'winning-lines';
        winningLinesDiv.innerHTML = `
          <p>获胜线:</p>
          <ul>
            ${result.winningLines.map(line => `
              <li>线 ${line.paylineId}: ${line.symbolId} x${line.count} = ${line.payout}</li>
            `).join('')}
          </ul>
        `;
        gridDisplay.appendChild(winningLinesDiv);
      }

      resultsContainer.appendChild(gridDisplay);
    });

    this.container.appendChild(resultsContainer);

    // 添加导出按钮
    const exportButton = document.createElement('button');
    exportButton.className = 'export-button';
    exportButton.textContent = '导出结果';
    exportButton.onclick = () => this.exportResults(results, stats);
    this.container.appendChild(exportButton);
  }

  private exportResults(results: GenerationResult[], stats: GenerationStats): void {
    const data = {
      results: results.map(result => ({
        grid: result.grid,
        payout: result.payout,
        winningLines: result.winningLines
      })),
      stats: {
        totalAttempts: stats.totalAttempts,
        successfulPatterns: stats.successfulPatterns,
        averagePayout: stats.averagePayout,
        timeElapsed: stats.timeElapsed
      }
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `slot-patterns-${new Date().toISOString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}