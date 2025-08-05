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
  payouts: {
    two: number;
    three: number;
    four: number;
    five: number;
  };
}