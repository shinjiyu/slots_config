import { Symbol } from '../types';
import { DEFAULT_SYMBOLS } from '../config/default';

export class SymbolEditor {
  private container: HTMLElement;
  private symbols: Symbol[] = [...DEFAULT_SYMBOLS];
  private onSymbolChange?: (symbols: Symbol[]) => void;

  constructor(containerId: string) {
    const container = document.getElementById(containerId);
    if (!container) throw new Error(`Container with id ${containerId} not found`);
    this.container = container;
    this.initialize();
  }

  private initialize(): void {
    this.container.innerHTML = `
      <div class="symbol-editor">
        <div class="editor-header">
          <h3>符号配置</h3>
          <div class="editor-buttons">
            <button id="addSymbol" class="primary-button">添加符号</button>
            <button id="saveSymbols">保存配置</button>
            <button id="exportSymbols">导出配置</button>
            <button id="importSymbols">导入配置</button>
            <button id="resetSymbols">重置</button>
          </div>
          <input type="file" id="symbolFileInput" accept=".json" style="display: none;">
        </div>
        <div class="symbols-container">
          ${this.renderSymbols()}
        </div>
      </div>
    `;

    this.setupEventListeners();
    SymbolEditor.addStyles();
  }

  private renderSymbols(): string {
    return this.symbols.map((symbol, index) => `
      <div class="symbol-item" data-index="${index}">
        <div class="symbol-header">
          <h4>符号 ${index + 1}</h4>
          <button class="delete-symbol" data-index="${index}">删除</button>
        </div>
        <div class="symbol-fields">
          <div class="input-group">
            <label>ID:</label>
            <input type="text" class="symbol-id" value="${symbol.id}" data-index="${index}">
          </div>
          <div class="input-group">
            <label>名称:</label>
            <input type="text" class="symbol-name" value="${symbol.name}" data-index="${index}">
          </div>
          <div class="payouts-group">
            <h5>赔率配置</h5>
            <div class="payout-inputs">
              <div class="input-group">
                <label>2连:</label>
                <input type="number" class="payout-two" value="${symbol.payouts.two}" data-index="${index}" min="0">
              </div>
              <div class="input-group">
                <label>3连:</label>
                <input type="number" class="payout-three" value="${symbol.payouts.three}" data-index="${index}" min="0">
              </div>
              <div class="input-group">
                <label>4连:</label>
                <input type="number" class="payout-four" value="${symbol.payouts.four}" data-index="${index}" min="0">
              </div>
              <div class="input-group">
                <label>5连:</label>
                <input type="number" class="payout-five" value="${symbol.payouts.five}" data-index="${index}" min="0">
              </div>
            </div>
          </div>
        </div>
      </div>
    `).join('');
  }

  private setupEventListeners(): void {
    // 添加符号按钮
    this.container.querySelector('#addSymbol')?.addEventListener('click', () => {
      const newSymbol: Symbol = {
        id: `symbol${this.symbols.length + 1}`,
        name: `Symbol${this.symbols.length + 1}`,
        weight: 100,
        payouts: { two: 1, three: 2, four: 20, five: 40 }
      };
      this.symbols.push(newSymbol);
      this.updateDisplay();
    });

    // 保存按钮
    this.container.querySelector('#saveSymbols')?.addEventListener('click', () => {
      this.saveSymbols();
    });

    // 导出按钮
    this.container.querySelector('#exportSymbols')?.addEventListener('click', () => {
      this.exportSymbols();
    });

    // 导入按钮
    this.container.querySelector('#importSymbols')?.addEventListener('click', () => {
      const fileInput = this.container.querySelector('#symbolFileInput') as HTMLInputElement;
      fileInput.click();
    });

    // 文件选择事件
    this.container.querySelector('#symbolFileInput')?.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files && target.files[0]) {
        this.importSymbols(target.files[0]);
      }
    });

    // 重置按钮
    this.container.querySelector('#resetSymbols')?.addEventListener('click', () => {
      this.symbols = [...DEFAULT_SYMBOLS];
      this.updateDisplay();
    });

    // 删除符号按钮
    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('delete-symbol')) {
        const index = parseInt(target.dataset.index || '0');
        if (this.symbols.length > 1) { // 保持至少一个符号
          this.symbols.splice(index, 1);
          this.updateDisplay();
        } else {
          this.showNotification('至少需要保留一个符号', 'error');
        }
      }
    });

    // 输入字段变更
    this.container.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement;
      const index = parseInt(target.dataset.index || '0');
      
      if (target.classList.contains('symbol-id')) {
        this.symbols[index].id = target.value;
      } else if (target.classList.contains('symbol-name')) {
        this.symbols[index].name = target.value;
      } else if (target.classList.contains('payout-two')) {
        this.symbols[index].payouts.two = parseInt(target.value);
      } else if (target.classList.contains('payout-three')) {
        this.symbols[index].payouts.three = parseInt(target.value);
      } else if (target.classList.contains('payout-four')) {
        this.symbols[index].payouts.four = parseInt(target.value);
      } else if (target.classList.contains('payout-five')) {
        this.symbols[index].payouts.five = parseInt(target.value);
      }
    });
  }

  private updateDisplay(): void {
    const container = this.container.querySelector('.symbols-container');
    if (container) {
      container.innerHTML = this.renderSymbols();
    }
    
    if (this.onSymbolChange) {
      this.onSymbolChange(this.symbols);
    }
  }

  private saveSymbols(): void {
    // 验证符号配置
    const errors = this.validateSymbols();
    if (errors.length > 0) {
      this.showNotification(errors.join('<br>'), 'error');
      return;
    }

    // 保存到localStorage
    localStorage.setItem('symbols', JSON.stringify(this.symbols));
    this.showNotification('符号配置已保存', 'success');
    
    if (this.onSymbolChange) {
      this.onSymbolChange(this.symbols);
    }
  }

  private validateSymbols(): string[] {
    const errors: string[] = [];
    const ids = new Set<string>();

    this.symbols.forEach((symbol, index) => {
      // 检查ID唯一性
      if (ids.has(symbol.id)) {
        errors.push(`符号 ${index + 1}: ID "${symbol.id}" 重复`);
      }
      ids.add(symbol.id);

      // 检查必填字段
      if (!symbol.id.trim()) {
        errors.push(`符号 ${index + 1}: ID 不能为空`);
      }
      if (!symbol.name.trim()) {
        errors.push(`符号 ${index + 1}: 名称不能为空`);
      }

      // 检查赔率有效性
      if (symbol.payouts.two < 0) {
        errors.push(`符号 ${index + 1}: 2连赔率不能小于0`);
      }
      if (symbol.payouts.three < symbol.payouts.two) {
        errors.push(`符号 ${index + 1}: 3连赔率不能小于2连赔率`);
      }
      if (symbol.payouts.four < symbol.payouts.three) {
        errors.push(`符号 ${index + 1}: 4连赔率不能小于3连赔率`);
      }
      if (symbol.payouts.five < symbol.payouts.four) {
        errors.push(`符号 ${index + 1}: 5连赔率不能小于4连赔率`);
      }
    });

    return errors;
  }

  private showNotification(message: string, type: 'success' | 'error'): void {
    const notification = document.createElement('div');
    notification.className = `symbol-notification ${type}`;
    notification.innerHTML = message;
    
    this.container.appendChild(notification);
    
    // 2秒后自动消失
    setTimeout(() => {
      notification.classList.add('fade-out');
      setTimeout(() => {
        this.container.removeChild(notification);
      }, 300);
    }, 2000);
  }

  public getSymbols(): Symbol[] {
    return this.symbols;
  }

  public setOnSymbolChange(callback: (symbols: Symbol[]) => void): void {
    this.onSymbolChange = callback;
  }

  private exportSymbols(): void {
    try {
      // 验证符号配置
      const errors = this.validateSymbols();
      if (errors.length > 0) {
        this.showNotification('导出前请先修复配置错误', 'error');
        return;
      }

      const dataStr = JSON.stringify(this.symbols, null, 2);
      const dataBlob = new Blob([dataStr], {type: 'application/json'});
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(dataBlob);
      link.download = `symbols_config_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      this.showNotification('符号配置已导出', 'success');
    } catch (error) {
      console.error('导出失败:', error);
      this.showNotification('导出失败', 'error');
    }
  }

  private async importSymbols(file: File): Promise<void> {
    try {
      const text = await file.text();
      const importedSymbols = JSON.parse(text) as Symbol[];
      
      // 验证导入的数据结构
      if (!Array.isArray(importedSymbols)) {
        throw new Error('文件格式错误：需要符号数组');
      }
      
      // 验证每个符号的结构
      for (const symbol of importedSymbols) {
        if (!symbol.id || !symbol.name || !symbol.payouts) {
          throw new Error('文件格式错误：符号结构不完整');
        }
        if (typeof symbol.payouts.two !== 'number' || 
            typeof symbol.payouts.three !== 'number' || 
            typeof symbol.payouts.four !== 'number' || 
            typeof symbol.payouts.five !== 'number') {
          throw new Error('文件格式错误：赔率配置不完整');
        }
      }
      
      this.symbols = importedSymbols;
      this.updateDisplay();
      this.showNotification(`成功导入 ${importedSymbols.length} 个符号配置`, 'success');
      
    } catch (error) {
      console.error('导入失败:', error);
      this.showNotification(`导入失败: ${(error as Error).message}`, 'error');
    }
    
    // 清除文件输入框的值，以便可以重复选择同一文件
    const fileInput = this.container.querySelector('#symbolFileInput') as HTMLInputElement;
    fileInput.value = '';
  }

  private static addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .symbol-editor {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .editor-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .editor-buttons {
        display: flex;
        gap: 10px;
      }

      .symbols-container {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
        gap: 20px;
      }

      .symbol-item {
        border: 1px solid #eee;
        border-radius: 8px;
        padding: 15px;
      }

      .symbol-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
      }

      .symbol-fields {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }

      .input-group {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .input-group label {
        min-width: 50px;
        white-space: nowrap;
      }

      .input-group input {
        flex: 1;
        padding: 8px;
        border: 1px solid #ccc;
        border-radius: 4px;
        min-width: 0; /* 防止input溢出 */
      }

      .payouts-group {
        border-top: 1px solid #eee;
        padding-top: 15px;
      }

      .payout-inputs {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 10px;
      }

      .payout-inputs .input-group {
        flex: 1;
        min-width: 100px;
      }

      .delete-symbol {
        padding: 5px 10px;
        background: #ff4444;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
      }

      .delete-symbol:hover {
        background: #cc0000;
      }

      .primary-button {
        background: #4CAF50;
      }

      .primary-button:hover {
        background: #45a049;
      }

      .symbol-notification {
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 10px 20px;
        border-radius: 4px;
        color: white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        animation: slideIn 0.3s ease-out;
        z-index: 1000;
      }

      .symbol-notification.success {
        background: #4CAF50;
      }

      .symbol-notification.error {
        background: #f44336;
      }

      .symbol-notification.fade-out {
        animation: fadeOut 0.3s ease-out;
      }

      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes fadeOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }

      h3, h4, h5 {
        margin: 0;
      }
    `;
    document.head.appendChild(style);
  }

  public static initialize(containerId: string): SymbolEditor {
    return new SymbolEditor(containerId);
  }
}