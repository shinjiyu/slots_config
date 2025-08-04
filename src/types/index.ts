// 位置接口
export interface Position {
  row: number;
  col: number;
}

// 连线接口
export interface Payline {
  id: number;
  positions: Position[];
}

// 赔率接口
export interface Payouts {
  three: number;
  four: number;
  five: number;
}

// 符号接口
export interface Symbol {
  id: string;
  name: string;
  payouts: Payouts;
}

// 获胜线接口
export interface WinningLine {
  lineId: number;
  count: number;
  payout: number;
}

// 生成结果接口
export interface GenerationResult {
  grid: string[][];
  payout: number;
  winningLines: WinningLine[];
}

// 生成统计接口
export interface GenerationStats {
  totalAttempts: number;
  successfulPatterns: number;
  averagePayout: number;
  timeElapsed: number;
}

// 生成配置接口
export interface GenerationConfig {
  symbols: Symbol[];
  paylines: Payline[];
  targetPayout: number;
  errorMargin: number;
  maxAttempts: number;
  combinationsCount: number;
}