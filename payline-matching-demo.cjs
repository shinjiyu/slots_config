/**
 * Payline Matching Demo Algorithm
 * 
 * This demo implements payline detection for slot machine combinations
 * using the relation encoding system. It identifies winning patterns
 * across predefined paylines.
 */

const fs = require('fs');
const path = require('path');

// Load precomputed relation data
const relationData = JSON.parse(fs.readFileSync('src/config/precomputed-relation-data.json', 'utf8'));

// Define standard 5x3 slot machine paylines (15 positions)
// Each payline is an array of position indices (0-14)
const PAYLINES = [
    // Horizontal lines
    [0, 1, 2, 3, 4],     // Top row
    [5, 6, 7, 8, 9],     // Middle row  
    [10, 11, 12, 13, 14], // Bottom row
    
    // Diagonal lines
    [0, 6, 12, 8, 4],     // Top-left to bottom-right zigzag
    [10, 6, 2, 8, 14],    // Bottom-left to top-right zigzag
    
    // V-shaped lines
    [0, 6, 7, 8, 4],      // V-shape from top
    [10, 6, 7, 8, 14],    // V-shape from bottom
    
    // Additional complex patterns
    [0, 1, 7, 13, 14],    // Complex pattern 1
    [10, 11, 7, 3, 4],    // Complex pattern 2
];

// Define symbol types and their values
const SYMBOLS = {
    WILD: { id: 'W', value: 0, multiplier: 2 },
    SCATTER: { id: 'S', value: 0, special: 'scatter' },
    CHERRY: { id: 'C', value: 10 },
    LEMON: { id: 'L', value: 15 },
    ORANGE: { id: 'O', value: 20 },
    PLUM: { id: 'P', value: 25 },
    BELL: { id: 'B', value: 50 },
    BAR: { id: 'R', value: 100 },
    SEVEN: { id: '7', value: 200 }
};

// Sample slot grid (5x3 = 15 positions)
// This represents the symbols currently displayed on the reels
const SAMPLE_GRIDS = [
    // Grid 1: Simple horizontal win
    [
        'C', 'C', 'C', 'L', 'O',  // Top row: 3 cherries
        'L', 'O', 'P', 'B', 'R',  // Middle row
        'O', 'P', 'B', 'R', '7'   // Bottom row
    ],
    
    // Grid 2: Diagonal win with wild
    [
        'B', 'L', 'O', 'P', 'R',  // Top row
        'O', 'B', 'P', 'R', '7',  // Middle row: Bell at position 6
        'P', 'R', 'B', '7', 'C'   // Bottom row: Bell at position 12
    ],
    
    // Grid 3: Multiple wins
    [
        '7', '7', '7', 'L', 'O',  // Top row: 3 sevens
        'W', 'B', 'B', 'B', 'R',  // Middle row: 3 bells with wild
        'O', 'P', 'B', 'R', '7'   // Bottom row
    ],
    
    // Grid 4: Scatter win
    [
        'S', 'L', 'O', 'P', 'S',  // Top row: 2 scatters
        'L', 'O', 'P', 'B', 'R',  // Middle row
        'O', 'S', 'B', 'R', '7'   // Bottom row: 1 scatter (total 3)
    ]
];

class PaylineMatchingEngine {
    constructor() {
        this.paylines = PAYLINES;
        this.symbols = SYMBOLS;
    }

    /**
     * Analyze a slot grid for winning combinations
     * @param {Array} grid - 15-element array representing the 5x3 slot grid
     * @returns {Object} Analysis results with wins, total payout, etc.
     */
    analyzeGrid(grid) {
        const results = {
            grid: grid,
            wins: [],
            scatterWin: null,
            totalPayout: 0,
            winningPaylines: []
        };

        // Check each payline for wins
        this.paylines.forEach((payline, index) => {
            const win = this.checkPaylineWin(grid, payline, index);
            if (win) {
                results.wins.push(win);
                results.winningPaylines.push(index);
                results.totalPayout += win.payout;
            }
        });

        // Check for scatter wins (independent of paylines)
        const scatterWin = this.checkScatterWin(grid);
        if (scatterWin) {
            results.scatterWin = scatterWin;
            results.totalPayout += scatterWin.payout;
        }

        return results;
    }

    /**
     * Check if a specific payline has a winning combination
     * @param {Array} grid - The slot grid
     * @param {Array} payline - Array of position indices
     * @param {number} paylineIndex - Index of the payline
     * @returns {Object|null} Win object or null if no win
     */
    checkPaylineWin(grid, payline, paylineIndex) {
        const symbols = payline.map(pos => grid[pos]);
        
        // Count consecutive matching symbols from left to right
        let matchCount = 1;
        let baseSymbol = symbols[0];
        let wildCount = 0;

        // Handle wild symbols
        if (baseSymbol === 'W') {
            wildCount++;
            // Find first non-wild symbol as base
            for (let i = 1; i < symbols.length; i++) {
                if (symbols[i] !== 'W') {
                    baseSymbol = symbols[i];
                    break;
                }
            }
        }

        // Count consecutive matches (including wilds)
        for (let i = 1; i < symbols.length; i++) {
            const currentSymbol = symbols[i];
            
            if (currentSymbol === baseSymbol || currentSymbol === 'W') {
                matchCount++;
                if (currentSymbol === 'W') wildCount++;
            } else {
                break;
            }
        }

        // Minimum 3 symbols required for a win
        if (matchCount >= 3) {
            const symbolData = this.symbols[Object.keys(this.symbols).find(key => 
                this.symbols[key].id === baseSymbol
            )];
            
            if (symbolData) {
                const basePayout = symbolData.value * matchCount;
                const wildMultiplier = wildCount > 0 ? Math.pow(2, wildCount) : 1;
                const payout = basePayout * wildMultiplier;

                return {
                    paylineIndex,
                    payline,
                    symbols: symbols.slice(0, matchCount),
                    matchCount,
                    baseSymbol,
                    wildCount,
                    payout,
                    positions: payline.slice(0, matchCount)
                };
            }
        }

        return null;
    }

    /**
     * Check for scatter symbol wins (appear anywhere on grid)
     * @param {Array} grid - The slot grid
     * @returns {Object|null} Scatter win object or null
     */
    checkScatterWin(grid) {
        const scatterPositions = [];
        
        grid.forEach((symbol, index) => {
            if (symbol === 'S') {
                scatterPositions.push(index);
            }
        });

        // Need at least 3 scatters for a win
        if (scatterPositions.length >= 3) {
            const payout = scatterPositions.length * 50; // 50 per scatter
            
            return {
                type: 'scatter',
                count: scatterPositions.length,
                positions: scatterPositions,
                payout
            };
        }

        return null;
    }

    /**
     * Display analysis results in a readable format
     * @param {Object} results - Analysis results from analyzeGrid
     */
    displayResults(results) {
        console.log('\n=== PAYLINE ANALYSIS RESULTS ===');
        console.log('Grid:', this.formatGrid(results.grid));
        
        if (results.wins.length > 0) {
            console.log(`\n🎉 WINS FOUND: ${results.wins.length}`);
            results.wins.forEach((win, index) => {
                console.log(`\nWin ${index + 1}:`);
                console.log(`  Payline ${win.paylineIndex}: [${win.payline.join(', ')}]`);
                console.log(`  Symbols: [${win.symbols.join(', ')}]`);
                console.log(`  Match Count: ${win.matchCount}`);
                console.log(`  Base Symbol: ${win.baseSymbol}`);
                console.log(`  Wild Count: ${win.wildCount}`);
                console.log(`  Payout: ${win.payout}`);
            });
        }

        if (results.scatterWin) {
            console.log(`\n⭐ SCATTER WIN:`);
            console.log(`  Count: ${results.scatterWin.count}`);
            console.log(`  Positions: [${results.scatterWin.positions.join(', ')}]`);
            console.log(`  Payout: ${results.scatterWin.payout}`);
        }

        console.log(`\n💰 TOTAL PAYOUT: ${results.totalPayout}`);
        console.log('=====================================\n');
    }

    /**
     * Format grid for display (5x3 layout)
     * @param {Array} grid - The slot grid
     * @returns {string} Formatted grid string
     */
    formatGrid(grid) {
        let formatted = '\n';
        for (let row = 0; row < 3; row++) {
            const rowSymbols = [];
            for (let col = 0; col < 5; col++) {
                const index = row * 5 + col;
                rowSymbols.push(grid[index]);
            }
            formatted += `  [${rowSymbols.join(' | ')}]\n`;
        }
        return formatted;
    }
}

// Demo execution
function runPaylineMatchingDemo() {
    console.log('🎰 PAYLINE MATCHING DEMO ALGORITHM 🎰');
    console.log('=====================================');
    
    const engine = new PaylineMatchingEngine();
    
    // Test each sample grid
    SAMPLE_GRIDS.forEach((grid, index) => {
        console.log(`\n--- TESTING GRID ${index + 1} ---`);
        const results = engine.analyzeGrid(grid);
        engine.displayResults(results);
    });

    // Performance test with random grids
    console.log('\n--- PERFORMANCE TEST ---');
    const startTime = Date.now();
    const testCount = 10000;
    
    for (let i = 0; i < testCount; i++) {
        const randomGrid = generateRandomGrid();
        engine.analyzeGrid(randomGrid);
    }
    
    const endTime = Date.now();
    const avgTime = (endTime - startTime) / testCount;
    
    console.log(`Analyzed ${testCount} grids in ${endTime - startTime}ms`);
    console.log(`Average time per grid: ${avgTime.toFixed(3)}ms`);
    console.log(`Throughput: ${Math.round(testCount / ((endTime - startTime) / 1000))} grids/second`);
}

/**
 * Generate a random slot grid for testing
 * @returns {Array} Random 15-element grid
 */
function generateRandomGrid() {
    const symbolIds = Object.values(SYMBOLS).map(s => s.id);
    const grid = [];
    
    for (let i = 0; i < 15; i++) {
        const randomSymbol = symbolIds[Math.floor(Math.random() * symbolIds.length)];
        grid.push(randomSymbol);
    }
    
    return grid;
}

// Export for use in other modules
module.exports = {
    PaylineMatchingEngine,
    PAYLINES,
    SYMBOLS,
    SAMPLE_GRIDS
};

// Run demo if this file is executed directly
if (require.main === module) {
    runPaylineMatchingDemo();
}