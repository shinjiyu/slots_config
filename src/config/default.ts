import { Symbol, Payline, GenerationConfig } from '../types';

export const DEFAULT_SYMBOLS: Symbol[] = [
  { id: 'symbol1', name: 'Symbol 1', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
  { id: 'symbol2', name: 'Symbol 2', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
  { id: 'symbol3', name: 'Symbol 3', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
  { id: 'symbol4', name: 'Symbol 4', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
  { id: 'symbol5', name: 'Symbol 5', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
  { id: 'symbol6', name: 'Symbol 6', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
  { id: 'symbol7', name: 'Symbol 7', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
  { id: 'symbol8', name: 'Symbol 8', weight: 100, payouts: { two: 1, three: 2, four: 20, five: 40 } },
];

export const DEFAULT_PAYLINES: Payline[] = [
  {
    "id": 1,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 2,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 3,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 4,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 5,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 6,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 7,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 8,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 9,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 10,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 11,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 12,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 13,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 14,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 15,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 16,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 17,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 18,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 19,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 20,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 21,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 22,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 23,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 24,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 25,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 26,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 27,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 28,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 29,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 30,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 31,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 1, "col": 4 }
    ]
  },
  {
    "id": 32,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 33,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 34,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 35,
    "positions": [
      { "row": 1, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 36,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 0, "col": 2 },
      { "row": 0, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 37,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 2, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 38,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 0, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  },
  {
    "id": 39,
    "positions": [
      { "row": 2, "col": 0 },
      { "row": 2, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 1, "col": 3 },
      { "row": 0, "col": 4 }
    ]
  },
  {
    "id": 40,
    "positions": [
      { "row": 0, "col": 0 },
      { "row": 1, "col": 1 },
      { "row": 1, "col": 2 },
      { "row": 2, "col": 3 },
      { "row": 2, "col": 4 }
    ]
  }
];

export const GRID_CONFIG = {
  rows: 3,
  cols: 5
};

export const DEFAULT_GENERATION_CONFIG: GenerationConfig = {
  symbols: DEFAULT_SYMBOLS,
  paylines: DEFAULT_PAYLINES,
  targetPayout: 100,
  combinationsCount: 10,
  errorMargin: 5,
  maxAttempts: 1000
};