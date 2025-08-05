import { Payline } from '../types';

export class ExportUtils {
  // 导出为TypeScript配置文件
  static exportAsTypeScript(paylines: Payline[]): string {
    return `import { Payline } from '../types';

export const PRESET_PAYLINES: Payline[] = ${JSON.stringify(paylines, null, 2)};`;
  }

  // 导出为JSON
  static exportAsJSON(paylines: Payline[]): string {
    return JSON.stringify(paylines, null, 2);
  }

  // 导出为CSV
  static exportAsCSV(paylines: Payline[]): string {
    const headers = ['ID', 'Col1_Row', 'Col2_Row', 'Col3_Row', 'Col4_Row', 'Col5_Row'];
    const rows = paylines.map(payline => {
      const positions = new Array(5).fill('').map((_, col) => {
        const pos = payline.positions.find(p => p.col === col);
        return pos ? pos.row : '';
      });
      return [payline.id, ...positions].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  }

  // 导出为可视化文本
  static exportAsText(paylines: Payline[]): string {
    return paylines.map(payline => {
      const grid = Array(3).fill(0).map(() => Array(5).fill('.'));
      payline.positions.forEach(pos => {
        grid[pos.row][pos.col] = 'X';
      });
      return `连线 ${payline.id}:\n${grid.map(row => row.join(' ')).join('\n')}\n`;
    }).join('\n');
  }

  // 下载文件
  static downloadFile(content: string, filename: string, type: string): void {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // 保存到localStorage
  static saveToLocalStorage(paylines: Payline[]): void {
    localStorage.setItem('paylines', JSON.stringify(paylines));
    localStorage.setItem('lastSaved', new Date().toISOString());
  }

  // 从localStorage加载
  static loadFromLocalStorage(): Payline[] | null {
    const saved = localStorage.getItem('paylines');
    return saved ? JSON.parse(saved) : null;
  }

  // 获取最后保存时间
  static getLastSavedTime(): string | null {
    return localStorage.getItem('lastSaved');
  }

  // 导出连线配置
  static exportPaylines(paylines: Payline[]): void {
    const dataStr = JSON.stringify(paylines, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `paylines_config_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  }
}