export interface Position {
  row: number;
  col: number;
}

export interface Payline {
  id: number;
  positions: Position[];
}

export interface Symbol {
  id: string;
  name: string;
  weight?: number;
  payouts: {
    two: number;
    three: number;
    four: number;
    five: number;
  };
}

export interface GenerationConfig {
  symbols: Symbol[];
  paylines: Payline[];
  targetPayout: number;
  combinationsCount: number;
  errorMargin: number;
  maxAttempts: number;
}