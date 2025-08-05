import { LineStructureAnalyzer, MergedStructure, InitialConstraints } from '../utils/LineStructureAnalyzer';
import { DEFAULT_PAYLINES, DEFAULT_SYMBOLS } from '../config/default';

export class StructureAnalysisDisplay {
  private container: HTMLElement;
  private analyzer: LineStructureAnalyzer;
  private static instance: StructureAnalysisDisplay;
  private currentConstraints: InitialConstraints | null = null;

  private constructor(container: HTMLElement) {
    this.container = container;
    const symbolPayouts = Object.fromEntries(
      DEFAULT_SYMBOLS.map(s => [
        s.id,
        { two: s.payouts.two, three: s.payouts.three, four: s.payouts.four, five: s.payouts.five }
      ])
    );
    this.analyzer = new LineStructureAnalyzer(DEFAULT_PAYLINES, symbolPayouts);
    this.initialize();
  }

  public static initialize(containerId: string): StructureAnalysisDisplay {
    const container = document.getElementById(containerId);
    if (!container) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }
    
    if (!StructureAnalysisDisplay.instance) {
      StructureAnalysisDisplay.instance = new StructureAnalysisDisplay(container);
    }
    return StructureAnalysisDisplay.instance;
  }

  private initialize() {
    this.addStyles();
    this.render();
    this.addGenerateButton();
  }

  private addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .structure-analysis {
        padding: 20px;
        background: #f5f5f5;
        border-radius: 8px;
        margin-top: 20px;
      }

      .stats-section {
        margin-bottom: 20px;
        padding: 15px;
        background: white;
        border-radius: 4px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }

      .structure-grid {
        display: grid;
        grid-template-columns: repeat(5, 30px);
        gap: 2px;
        margin: 10px 0;
      }

      .structure-cell {
        width: 30px;
        height: 30px;
        border: 1px solid #ccc;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
      }

      .cell-match {
        background: #4CAF50;
        color: white;
      }

      .cell-different {
        background: #f44336;
        color: white;
      }

      .structure-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 20px;
        margin-top: 20px;
      }

      .structure-item {
        background: white;
        padding: 10px;
        border-radius: 4px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }

      .structure-info {
        font-size: 12px;
        margin-top: 5px;
        color: #666;
      }

      .constraint-grid {
        display: grid;
        grid-template-columns: repeat(5, 80px);
        gap: 4px;
        margin: 20px 0;
      }

      .constraint-cell {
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
        margin-top: 20px;
        color: #666;
      }

      .generate-button {
        margin: 20px 0;
        padding: 10px 20px;
        background: #2196f3;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
      }

      .generate-button:hover {
        background: #1976d2;
      }

      .target-payout {
        margin-right: 10px;
        padding: 5px;
        border: 1px solid #ccc;
        border-radius: 4px;
      }
    `;
    document.head.appendChild(style);
  }

  private addGenerateButton() {
    const controlDiv = document.createElement('div');
    controlDiv.innerHTML = `
      <div class="control-panel">
        <input type="number" class="target-payout" value="40" min="1" step="1">
        <button class="generate-button">生成约束</button>
      </div>
    `;

    const button = controlDiv.querySelector('.generate-button');
    const input = controlDiv.querySelector('.target-payout') as HTMLInputElement;

    button?.addEventListener('click', () => {
      const targetPayout = parseInt(input.value);
      const result = this.analyzer.generateInitialConstraints(targetPayout);
      
      if (result.success && result.constraints) {
        this.currentConstraints = result.constraints;
        this.render();
      } else {
        alert('无法生成满足要求的约束系统');
      }
    });

    this.container.appendChild(controlDiv);
  }

  private render() {
    const { mergedStructures } = this.analyzer.getAnalysisResult();

    let html = '<div class="structure-analysis">';

    // 1. 显示结构列表
    html += `
      <h3>得分结构 (${mergedStructures.length}个)</h3>
      <div class="structure-list">
        ${mergedStructures.map(struct => this.renderStructure(struct)).join('')}
      </div>
    `;

    // 2. 如果有约束系统，显示约束网格
    if (this.currentConstraints) {
      html += `
        <h3>约束系统 (总赔率: ${this.currentConstraints.totalPayout})</h3>
        <div class="constraint-grid">
          ${this.renderConstraintGrid()}
        </div>
      `;
    }

    html += '</div>';
    this.container.innerHTML = html;
  }

  private renderStructure(structure: MergedStructure): string {
    return `
      <div class="structure-item">
        <div class="structure-grid">
          ${this.renderGrid(structure)}
        </div>
        <div class="structure-info">
          <p>ID: ${structure.id}</p>
          <p>长度: ${structure.length}</p>
          <p>赔率: ${structure.payout}</p>
          <p>涉及线路: ${structure.lineIds.join(', ')}</p>
          <p>约束点数: ${structure.nextPositions.length}</p>
        </div>
      </div>
    `;
  }

  private renderGrid(structure: MergedStructure): string {
    const grid = Array(3).fill(0).map(() => Array(5).fill(''));
    
    // 标记需要相同的位置
    for (const pos of structure.positions) {
      grid[pos.row][pos.col] = 'match';
    }

    // 标记需要不同的位置
    for (const pos of structure.nextPositions) {
      grid[pos.row][pos.col] = 'diff';
    }

    return grid.map(row => 
      row.map(cell => `
        <div class="structure-cell ${
          cell === 'match' ? 'cell-match' : 
          cell === 'diff' ? 'cell-different' : ''
        }">
          ${cell === 'match' ? '=' : cell === 'diff' ? '≠' : ''}
        </div>
      `).join('')
    ).join('');
  }

  private renderConstraintGrid(): string {
    if (!this.currentConstraints) return '';

    let html = '';
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const info = this.analyzer.getConstraintsAt(this.currentConstraints, row, col);
        
        html += `
          <div class="constraint-cell ${info.isFixed ? 'fixed-value' : ''} ${info.forbiddenSymbols.size > 0 ? 'has-constraints' : ''}">
            ${info.isFixed ? `
              <div class="symbol-indicator">S${info.fixedSymbol}</div>
              <div class="structure-info">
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

  public getAnalyzer(): LineStructureAnalyzer {
    return this.analyzer;
  }
}