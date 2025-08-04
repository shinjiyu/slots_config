import { Payline } from '../types';
import { DEFAULT_PAYLINES } from '../config/default';

export class PaylinePreview {
  private container: HTMLElement;
  private currentPaylineId: number = 1;
  private readonly gridSize = { rows: 3, cols: 5 };
  private readonly cellSize = 50;
  private readonly colors = [
    '#FFD700', '#87CEEB', '#FFB6C1', '#FF4500', '#00CED1',
    '#FFA500', '#98FB98', '#40E0D0', '#32CD32', '#90EE90',
    '#FF69B4', '#BA55D3', '#556B2F', '#8B4513', '#2E8B57',
    '#DAA520', '#00BFFF', '#0000FF', '#9370DB', '#FF6347',
    '#008080', '#8B0000', '#4682B4', '#00FF7F', '#9932CC',
    '#F4A460', '#7CFC00', '#B8860B', '#483D8B', '#FF1493',
    '#00FA9A', '#FF00FF', '#8B4513', '#00FFFF', '#9400D3',
    '#FF8C00', '#556B2F', '#7B68EE', '#FFD700', '#32CD32'
  ];

  constructor(containerId: string) {
    const container = document.getElementById(containerId);
    if (!container) throw new Error(`Container with id ${containerId} not found`);
    this.container = container;
    this.initialize();
  }

  private initialize(): void {
    this.createControls();
    this.createPreviewArea();
    this.showPayline(1); // 默认显示第一条连线
  }

  private createControls(): void {
    const controls = document.createElement('div');
    controls.className = 'payline-controls';
    controls.innerHTML = `
      <div class="control-group">
        <label>选择连线:</label>
        <select id="paylineSelect">
          ${DEFAULT_PAYLINES.map(line => 
            `<option value="${line.id}">连线 ${line.id}</option>`
          ).join('')}
        </select>
      </div>
      <div class="navigation-buttons">
        <button id="prevPayline">上一条</button>
        <button id="nextPayline">下一条</button>
        <button id="autoPlay">自动播放</button>
      </div>
    `;

    // 添加事件监听器
    controls.querySelector('#paylineSelect')?.addEventListener('change', (e) => {
      const select = e.target as HTMLSelectElement;
      this.showPayline(parseInt(select.value));
    });

    controls.querySelector('#prevPayline')?.addEventListener('click', () => {
      this.showPreviousPayline();
    });

    controls.querySelector('#nextPayline')?.addEventListener('click', () => {
      this.showNextPayline();
    });

    let autoPlayInterval: number | null = null;
    controls.querySelector('#autoPlay')?.addEventListener('click', (e) => {
      const button = e.target as HTMLButtonElement;
      if (autoPlayInterval) {
        clearInterval(autoPlayInterval);
        autoPlayInterval = null;
        button.textContent = '自动播放';
      } else {
        button.textContent = '停止';
        autoPlayInterval = window.setInterval(() => {
          this.showNextPayline();
        }, 1000);
      }
    });

    this.container.appendChild(controls);
  }

  private createPreviewArea(): void {
    const previewArea = document.createElement('div');
    previewArea.className = 'preview-area';
    
    // 创建网格容器
    const gridContainer = document.createElement('div');
    gridContainer.className = 'grid-container';
    gridContainer.style.cssText = `
      display: grid;
      grid-template-columns: repeat(${this.gridSize.cols}, ${this.cellSize}px);
      gap: 2px;
      padding: 10px;
      background-color: #f0f0f0;
      border-radius: 4px;
    `;

    // 创建网格单元格
    for (let row = 0; row < this.gridSize.rows; row++) {
      for (let col = 0; col < this.gridSize.cols; col++) {
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        cell.dataset.row = row.toString();
        cell.dataset.col = col.toString();
        cell.style.cssText = `
          width: ${this.cellSize}px;
          height: ${this.cellSize}px;
          border: 1px solid #ccc;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          background-color: white;
          transition: background-color 0.3s;
        `;
        gridContainer.appendChild(cell);
      }
    }

    // 创建信息显示区
    const infoArea = document.createElement('div');
    infoArea.className = 'info-area';
    infoArea.innerHTML = `
      <div class="payline-info">
        <h3>连线信息</h3>
        <div id="paylineDetails"></div>
      </div>
    `;

    previewArea.appendChild(gridContainer);
    previewArea.appendChild(infoArea);
    this.container.appendChild(previewArea);
  }

  private showPayline(paylineId: number): void {
    // 清除所有高亮
    const cells = this.container.querySelectorAll('.grid-cell');
    cells.forEach(cell => {
      cell.style.backgroundColor = 'white';
    });

    // 获取连线
    const payline = DEFAULT_PAYLINES.find(line => line.id === paylineId);
    if (!payline) return;

    // 高亮连线格子
    const color = this.colors[paylineId - 1];
    payline.positions.forEach((pos, index) => {
      const cell = this.container.querySelector(
        `[data-row="${pos.row}"][data-col="${pos.col}"]`
      );
      if (cell) {
        cell.style.backgroundColor = color;
        (cell as HTMLElement).innerText = (index + 1).toString();
      }
    });

    // 更新选择器
    const select = this.container.querySelector('#paylineSelect') as HTMLSelectElement;
    if (select) select.value = paylineId.toString();

    // 更新信息显示
    const details = this.container.querySelector('#paylineDetails');
    if (details) {
      details.innerHTML = `
        <p>连线 ${paylineId}</p>
        <p>格子数量: ${payline.positions.length}</p>
        <p>格子位置: ${payline.positions.map(pos => 
          `(${pos.row},${pos.col})`
        ).join(' → ')}</p>
      `;
    }

    this.currentPaylineId = paylineId;
  }

  private showPreviousPayline(): void {
    const prevId = this.currentPaylineId > 1 ? 
      this.currentPaylineId - 1 : DEFAULT_PAYLINES.length;
    this.showPayline(prevId);
  }

  private showNextPayline(): void {
    const nextId = this.currentPaylineId < DEFAULT_PAYLINES.length ? 
      this.currentPaylineId + 1 : 1;
    this.showPayline(nextId);
  }

  // 添加样式到文档
  private static addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .payline-controls {
        margin-bottom: 20px;
      }
      
      .control-group {
        margin-bottom: 10px;
      }
      
      .navigation-buttons {
        display: flex;
        gap: 10px;
      }
      
      button {
        padding: 5px 10px;
        border: none;
        border-radius: 4px;
        background-color: #007bff;
        color: white;
        cursor: pointer;
      }
      
      button:hover {
        background-color: #0056b3;
      }
      
      select {
        padding: 5px;
        border-radius: 4px;
        border: 1px solid #ccc;
      }
      
      .preview-area {
        display: flex;
        gap: 20px;
      }
      
      .info-area {
        padding: 10px;
        background-color: #f8f9fa;
        border-radius: 4px;
        min-width: 200px;
      }
      
      .payline-info h3 {
        margin-top: 0;
      }
    `;
    document.head.appendChild(style);
  }

  // 静态初始化方法
  public static initialize(containerId: string): PaylinePreview {
    PaylinePreview.addStyles();
    return new PaylinePreview(containerId);
  }
}