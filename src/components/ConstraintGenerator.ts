import { LineStructureAnalyzer, InitialConstraints } from '../utils/LineStructureAnalyzer';

export class ConstraintGenerator {
  private container: HTMLElement;
  private analyzer: LineStructureAnalyzer;
  private static instance: ConstraintGenerator;
  private currentConstraints: InitialConstraints | null = null;

  private constructor(container: HTMLElement, analyzer: LineStructureAnalyzer) {
    this.container = container;
    this.analyzer = analyzer;
    this.initialize();
  }

  public static initialize(containerId: string, analyzer: LineStructureAnalyzer): ConstraintGenerator {
    const container = document.getElementById(containerId);
    if (!container) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }
    
    if (!ConstraintGenerator.instance) {
      ConstraintGenerator.instance = new ConstraintGenerator(container, analyzer);
    }
    return ConstraintGenerator.instance;
  }

  private initialize() {
    this.addStyles();
    this.render();
  }

  private addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .constraint-generator {
        padding: 20px;
        background: #f5f5f5;
        border-radius: 8px;
        margin: 20px 0;
      }

      .control-panel {
        display: flex;
        gap: 20px;
        align-items: center;
        margin-bottom: 20px;
      }

      .input-group {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .input-group label {
        font-weight: bold;
      }

      .input-group input {
        width: 80px;
        padding: 5px;
        border: 1px solid #ccc;
        border-radius: 4px;
      }

      .generate-button {
        padding: 8px 16px;
        background: #2196f3;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
      }

      .generate-button:hover {
        background: #1976d2;
      }

      .generate-button:disabled {
        background: #ccc;
        cursor: not-allowed;
      }

      .constraint-grid {
        display: grid;
        grid-template-columns: repeat(5, 80px);
        gap: 4px;
        margin-top: 20px;
      }

      .grid-cell {
        width: 80px;
        height: 80px;
        border: 1px solid #ccc;
        padding: 5px;
        font-size: 12px;
        position: relative;
        background: white;
      }

      .fixed-value {
        background: #e3f2fd;
        border: 2px solid #2196f3;
      }

      .has-constraints {
        background: #fff3e0;
        border: 2px solid #ff9800;
      }

      .symbol-indicator {
        position: absolute;
        top: 5px;
        left: 5px;
        font-size: 16px;
        font-weight: bold;
      }

      .constraint-info {
        font-size: 10px;
        margin-top: 5px;
        color: #666;
      }

      .results-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 20px;
        margin-top: 20px;
      }

      .result-item {
        background: white;
        padding: 15px;
        border-radius: 4px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }

      .stats-section {
        margin-bottom: 15px;
        padding: 10px;
        background: #f8f9fa;
        border-radius: 4px;
      }
    `;
    document.head.appendChild(style);
  }

  private render() {
    this.container.innerHTML = `
      <div class="constraint-generator">
        <h3>约束生成控制</h3>
        <div class="control-panel">
          <div class="input-group">
            <label>目标赔率:</label>
            <input type="number" id="targetPayout" value="40" min="1">
          </div>
          <div class="input-group">
            <label>生成数量:</label>
            <input type="number" id="constraintCount" value="3" min="1" max="10">
          </div>
          <button id="generateConstraints" class="generate-button">生成约束</button>
        </div>
        <div id="constraintResults"></div>
      </div>
    `;

    // 绑定生成按钮事件
    const generateBtn = this.container.querySelector('#generateConstraints');
    generateBtn?.addEventListener('click', () => this.generateConstraints());
  }

  private async generateConstraints() {
    const targetPayoutInput = this.container.querySelector('#targetPayout') as HTMLInputElement;
    const constraintCountInput = this.container.querySelector('#constraintCount') as HTMLInputElement;
    const generateBtn = this.container.querySelector('#generateConstraints') as HTMLButtonElement;
    const resultsContainer = this.container.querySelector('#constraintResults') as HTMLDivElement;

    const targetPayout = parseInt(targetPayoutInput.value);
    const count = parseInt(constraintCountInput.value);

    try {
      generateBtn.disabled = true;
      generateBtn.textContent = '生成中...';

      const results: InitialConstraints[] = [];
      for (let i = 0; i < count; i++) {
        const result = this.analyzer.generateInitialConstraints(targetPayout);
        if (result.success && result.constraints) {
          results.push(result.constraints);
        }
      }

      this.displayResults(results, resultsContainer);
    } catch (error) {
      console.error('生成约束失败:', error);
      resultsContainer.innerHTML = `<div class="error">生成失败: ${(error as Error).message}</div>`;
    } finally {
      generateBtn.disabled = false;
      generateBtn.textContent = '生成约束';
    }
  }

  private displayResults(results: InitialConstraints[], container: HTMLElement) {
    let html = '<div class="results-list">';
    
    for (let i = 0; i < results.length; i++) {
      const constraints = results[i];
      html += `
        <div class="result-item">
          <h4>约束方案 #${i + 1}</h4>
          <div class="stats-section">
            <p>总赔率: ${constraints.totalPayout}</p>
            ${constraints.usedPattern ? `
              <p>赔率模式: ${constraints.usedPattern.five}×5连 + ${constraints.usedPattern.four}×4连 + ${constraints.usedPattern.three}×3连 + ${constraints.usedPattern.two}×2连</p>
            ` : ''}
            <p>使用符号数: ${constraints.symbolsUsed.size}</p>
            <p>确定值数量: ${constraints.fixedValues.size}</p>
            <p>不等约束数量: ${constraints.inequalities.size}</p>
          </div>
          <div class="constraint-grid">
            ${this.renderConstraintGrid(constraints)}
          </div>
        </div>
      `;
    }

    html += '</div>';
    container.innerHTML = html;
  }

  private renderConstraintGrid(constraints: InitialConstraints): string {
    let html = '';
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const info = this.analyzer.getConstraintsAt(constraints, row, col);
        
        html += `
          <div class="grid-cell ${info.isFixed ? 'fixed-value' : ''} ${info.forbiddenSymbols.size > 0 ? 'has-constraints' : ''}">
            ${info.isFixed ? `
              <div class="symbol-indicator">S${info.fixedSymbol}</div>
              <div class="constraint-info">
                来自: 结构#${info.fromStructure?.id}<br>
                ${info.fromStructure?.length}连 (${info.fromStructure?.payout})
              </div>
            ` : ''}
            ${info.forbiddenSymbols.size > 0 ? `
              <div class="constraint-info">
                禁用符号: ${Array.from(info.forbiddenSymbols).map(s => 'S'+s).join(', ')}
              </div>
            ` : ''}
            <div class="constraint-info">
              允许符号: ${info.allowedSymbols.map(s => 'S'+s).join(', ')}
            </div>
          </div>
        `;
      }
    }
    return html;
  }

  public getCurrentConstraints(): InitialConstraints | null {
    return this.currentConstraints;
  }
}