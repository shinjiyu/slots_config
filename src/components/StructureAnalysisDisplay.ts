import { LineStructureAnalyzer, BaseStructure, MergedStructure } from '../utils/LineStructureAnalyzer';
import { DEFAULT_PAYLINES } from '../config/default';

export class StructureAnalysisDisplay {
  private container: HTMLElement;
  private analyzer: LineStructureAnalyzer;
  private static instance: StructureAnalysisDisplay;

  private constructor(containerId: string) {
    this.container = document.getElementById(containerId)!;
    this.analyzer = new LineStructureAnalyzer(DEFAULT_PAYLINES);
    this.initialize();
  }

  public static initialize(containerId: string): StructureAnalysisDisplay {
    if (!StructureAnalysisDisplay.instance) {
      StructureAnalysisDisplay.instance = new StructureAnalysisDisplay(containerId);
    }
    return StructureAnalysisDisplay.instance;
  }

  private initialize() {
    this.addStyles();
    this.render();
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
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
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
    `;
    document.head.appendChild(style);
  }

  private render() {
    const { baseStructures, mergedStructures } = this.analyzer.getAnalysisResult();
    const stats = this.analyzer.getStatistics();

    this.container.innerHTML = `
      <div class="structure-analysis">
        <h2>连线结构分析</h2>
        
        <div class="stats-section">
          <h3>统计信息</h3>
          <p>基础结构总数: ${stats.totalBaseStructures}</p>
          <p>合并后结构数: ${stats.totalMergedStructures}</p>
          <h4>按长度统计</h4>
          <p>基础结构: ${JSON.stringify(stats.structuresByLength)}</p>
          <p>合并结构: ${JSON.stringify(stats.mergedByLength)}</p>
        </div>

        <div class="merged-structures">
          <h3>合并后的结构 (${mergedStructures.length})</h3>
          <div class="structure-list">
            ${mergedStructures.map(struct => this.renderMergedStructure(struct)).join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderMergedStructure(structure: MergedStructure): string {
    return `
      <div class="structure-item">
        <div class="structure-grid">
          ${this.renderGrid(structure)}
        </div>
        <div class="structure-info">
          <p>长度: ${structure.length}</p>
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

  public refresh() {
    this.render();
  }
}