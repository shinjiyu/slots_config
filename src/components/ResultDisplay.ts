import { GenerationResult, GenerationStats } from '../utils/PatternGenerator';
import { InitialConstraints } from '../utils/LineStructureAnalyzer';

export class ResultDisplay {
  private container: HTMLElement;
  private static instance: ResultDisplay;

  private constructor(container: HTMLElement) {
    this.container = container;
    this.initialize();
  }

  public static initialize(containerId: string): ResultDisplay {
    const container = document.getElementById(containerId);
    if (!container) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }
    
    if (!ResultDisplay.instance) {
      ResultDisplay.instance = new ResultDisplay(container);
    }
    return ResultDisplay.instance;
  }

  private initialize() {
    this.addStyles();
  }

  private addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .result-display {
        margin-top: 20px;
      }

      .pattern-grid {
        display: grid;
        grid-template-columns: repeat(5, 40px);
        gap: 2px;
        margin: 10px 0;
      }

      .grid-cell {
        width: 40px;
        height: 40px;
        border: 1px solid #ccc;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .fixed-value {
        background: #e3f2fd;
        border: 2px solid #2196f3;
      }

      .has-constraints {
        background: #fff3e0;
        border: 2px solid #ff9800;
      }

      .stats-section {
        margin: 20px 0;
        padding: 15px;
        background: #f5f5f5;
        border-radius: 4px;
      }

      .constraint-info {
        font-size: 12px;
        color: #666;
        margin-top: 5px;
      }
    `;
    document.head.appendChild(style);
  }

  public displayResults(
    results: GenerationResult[],
    stats: GenerationStats,
    constraints: InitialConstraints | null
  ) {
    let html = '<div class="result-display">';

    // 显示约束信息
    if (constraints) {
      html += `
        <div class="stats-section">
          <h3>初始约束</h3>
          <p>总赔率: ${constraints.totalPayout}</p>
          <p>使用的符号数: ${constraints.symbolsUsed.size}</p>
          <p>确定值数量: ${constraints.fixedValues.size}</p>
          <p>不等约束数量: ${constraints.inequalities.size}</p>
        </div>
      `;
    }

    // 显示生成统计
    html += `
      <div class="stats-section">
        <h3>生成统计</h3>
        <p>总生成数量: ${stats.totalGenerated}</p>
        <p>有效数量: ${stats.totalValid}</p>
        <p>平均赔率: ${stats.averagePayout.toFixed(2)}</p>
        <p>最小赔率: ${stats.minPayout}</p>
        <p>最大赔率: ${stats.maxPayout}</p>
        <p>耗时: ${stats.timeSpent}ms</p>
      </div>
    `;

    // 显示生成的图案
    html += '<h3>生成的图案</h3>';
    for (const result of results) {
      html += `
        <div class="pattern-result">
          <div class="pattern-grid">
            ${result.pattern.map(row => 
              row.map(cell => `
                <div class="grid-cell">S${cell}</div>
              `).join('')
            ).join('')}
          </div>
          <div class="constraint-info">
            <p>赔率: ${result.payout}</p>
            <p>得分线: ${result.winningLines.map(line => 
              `#${line.lineId}(${line.length}连,${line.payout})`
            ).join(', ')}</p>
          </div>
        </div>
      `;
    }

    html += '</div>';
    this.container.innerHTML = html;
  }
}