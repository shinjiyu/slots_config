import { Payline, Position } from '../types';
import { DEFAULT_PAYLINES } from '../config/default';
import { ExportUtils } from '../utils/ExportUtils';

export class PaylineEditor {
  private container: HTMLElement;
  private currentPaylines: Payline[];
  private currentPaylineIndex: number = 0;
  private static instance: PaylineEditor;

  private constructor(containerId: string) {
    this.container = document.getElementById(containerId)!;
    this.currentPaylines = [...DEFAULT_PAYLINES];
    this.initialize();
    this.addStyles();
  }

  public static initialize(containerId: string): PaylineEditor {
    if (!PaylineEditor.instance) {
      PaylineEditor.instance = new PaylineEditor(containerId);
    }
    return PaylineEditor.instance;
  }

  private addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .payline-editor {
        display: flex;
        flex-direction: column;
        gap: 20px;
        padding: 20px;
        background: #f5f5f5;
        border-radius: 8px;
      }
      .grid-container {
        display: grid;
        grid-template-columns: repeat(5, 40px);
        gap: 4px;
      }
      .grid-cell {
        width: 40px;
        height: 40px;
        border: 1px solid #ccc;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        background: white;
      }
      .grid-cell.selected {
        background: #4CAF50;
        color: white;
      }
      .editor-controls {
        display: flex;
        gap: 10px;
        align-items: center;
      }
      .editor-buttons {
        display: flex;
        gap: 10px;
        margin-top: 10px;
      }
      button {
        padding: 8px 16px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        background: #2196F3;
        color: white;
      }
      button:hover {
        background: #1976D2;
      }
      button:disabled {
        background: #ccc;
        cursor: not-allowed;
      }
      .primary-button {
        background: #4CAF50;
      }
      .primary-button:hover {
        background: #45a049;
      }
      .navigation-buttons {
        display: flex;
        gap: 10px;
        margin-top: 10px;
      }
      .payline-info {
        margin-bottom: 10px;
      }
    `;
    document.head.appendChild(style);
  }

  private initialize(): void {
    this.container.innerHTML = `
      <div class="payline-editor">
        <div class="payline-info">
          连线 ${this.currentPaylineIndex + 1} / ${this.currentPaylines.length}
        </div>
        <div class="grid-container">
          ${Array(3).fill(0).map((_, row) => 
            Array(5).fill(0).map((_, col) => 
              `<div class="grid-cell" data-row="${row}" data-col="${col}"></div>`
            ).join('')
          ).join('')}
        </div>
        <div class="navigation-buttons">
          <button id="prevPayline">上一个</button>
          <button id="nextPayline">下一个</button>
        </div>
        <div class="editor-buttons">
          <button id="savePaylines" class="primary-button">保存配置</button>
          <button id="exportPaylines">导出配置</button>
        </div>
      </div>
    `;

    // 添加事件监听器
    this.container.querySelectorAll('.grid-cell').forEach(cell => {
      cell.addEventListener('click', (e) => this.handleCellClick(e));
    });

    // 导航按钮
    document.getElementById('prevPayline')?.addEventListener('click', () => this.navigatePayline(-1));
    document.getElementById('nextPayline')?.addEventListener('click', () => this.navigatePayline(1));

    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') this.navigatePayline(-1);
      if (e.key === 'ArrowRight') this.navigatePayline(1);
    });

    // 保存和导出按钮
    document.getElementById('savePaylines')?.addEventListener('click', () => this.savePaylines());
    document.getElementById('exportPaylines')?.addEventListener('click', () => this.exportPaylines());

    this.updateDisplay();
  }

  private handleCellClick(e: Event): void {
    const cell = e.target as HTMLElement;
    const row = parseInt(cell.dataset.row || '0');
    const col = parseInt(cell.dataset.col || '0');

    // 检查该列是否已经有点
    const hasPointInColumn = this.currentPaylines[this.currentPaylineIndex].positions
      .some(pos => pos.col === col && pos.row !== row);

    if (hasPointInColumn) {
      // 如果该列已有点，先移除它
      this.currentPaylines[this.currentPaylineIndex].positions = 
        this.currentPaylines[this.currentPaylineIndex].positions.filter(pos => pos.col !== col);
    }

    const position = { row, col };
    const index = this.currentPaylines[this.currentPaylineIndex].positions
      .findIndex(pos => pos.row === row && pos.col === col);

    if (index === -1) {
      // 添加新点
      this.currentPaylines[this.currentPaylineIndex].positions.push(position);
      // 按列排序
      this.currentPaylines[this.currentPaylineIndex].positions.sort((a, b) => a.col - b.col);
    } else {
      // 移除已存在的点
      this.currentPaylines[this.currentPaylineIndex].positions.splice(index, 1);
    }

    this.updateDisplay();
  }

  private updateDisplay(): void {
    // 更新连线信息
    const paylineInfo = this.container.querySelector('.payline-info');
    if (paylineInfo) {
      paylineInfo.textContent = `连线 ${this.currentPaylineIndex + 1} / ${this.currentPaylines.length}`;
    }

    // 清除所有选中状态
    this.container.querySelectorAll('.grid-cell').forEach(cell => {
      cell.classList.remove('selected');
    });

    // 标记当前连线的点
    const currentPayline = this.currentPaylines[this.currentPaylineIndex];
    currentPayline.positions.forEach(pos => {
      const cell = this.container.querySelector(
        `.grid-cell[data-row="${pos.row}"][data-col="${pos.col}"]`
      );
      cell?.classList.add('selected');
    });

    // 更新导航按钮状态
    const prevButton = document.getElementById('prevPayline') as HTMLButtonElement;
    const nextButton = document.getElementById('nextPayline') as HTMLButtonElement;
    
    if (prevButton) prevButton.disabled = this.currentPaylineIndex === 0;
    if (nextButton) nextButton.disabled = this.currentPaylineIndex === this.currentPaylines.length - 1;
  }

  private navigatePayline(delta: number): void {
    const newIndex = this.currentPaylineIndex + delta;
    if (newIndex >= 0 && newIndex < this.currentPaylines.length) {
      this.currentPaylineIndex = newIndex;
      this.updateDisplay();
    }
  }

  private savePaylines(): void {
    // 验证每条线是否都有且只有一个点在每列
    const isValid = this.currentPaylines.every(payline => {
      const colCounts = new Array(5).fill(0);
      payline.positions.forEach(pos => colCounts[pos.col]++);
      return colCounts.every(count => count === 1);
    });

    if (!isValid) {
      alert('每条线的每一列必须有且只有一个点！');
      return;
    }

    localStorage.setItem('paylines', JSON.stringify(this.currentPaylines));
    alert('保存成功！');
  }

  private exportPaylines(): void {
    ExportUtils.exportPaylines(this.currentPaylines);
  }

  public getPaylines(): Payline[] {
    return this.currentPaylines;
  }

  public setPaylines(paylines: Payline[]): void {
    this.currentPaylines = paylines;
    this.currentPaylineIndex = 0;
    this.updateDisplay();
  }
}