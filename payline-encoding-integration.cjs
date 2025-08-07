/**
 * Payline Matching with Relation Encoding Integration
 * 
 * This script demonstrates how to integrate payline matching
 * with the relation encoding system for slot combinations.
 */

const fs = require('fs');
const { PaylineMatchingEngine, SYMBOLS } = require('./payline-matching-demo.cjs');

class EncodedPaylineAnalyzer {
    constructor() {
        this.paylineEngine = new PaylineMatchingEngine();
        this.relationData = this.loadRelationData();
        this.paylinePatterns = this.loadPaylinePatterns();
    }

    /**
     * Load precomputed relation data
     */
    loadRelationData() {
        try {
            return JSON.parse(fs.readFileSync('src/config/precomputed-relation-data.json', 'utf8'));
        } catch (error) {
            console.error('Failed to load relation data:', error.message);
            return null;
        }
    }

    /**
     * Load payline patterns from relation data
     */
    loadPaylinePatterns() {
        if (!this.relationData || !this.relationData.paylinePatterns) {
            console.warn('No payline patterns found in relation data');
            return [];
        }
        return this.relationData.paylinePatterns;
    }

    /**
     * Convert relation encoding (36-bit) to slot grid representation
     * This is a demo conversion - in practice you'd need the actual symbol assignment
     */
    convertEncodingToGrid(relationEncoding, symbolAssignment = null) {
        // For demo purposes, generate a sample grid that matches the encoding pattern
        // In real implementation, this would use the actual symbol assignment logic
        
        const grid = new Array(15);
        
        // Use default symbol assignment if none provided
        if (!symbolAssignment) {
            symbolAssignment = this.generateSampleSymbolAssignment(relationEncoding);
        }
        
        // Fill grid with symbols based on assignment
        for (let i = 0; i < 15; i++) {
            grid[i] = symbolAssignment[i] || 'L'; // Default to LEMON
        }
        
        return grid;
    }

    /**
     * Generate a sample symbol assignment that respects the relation encoding
     */
    generateSampleSymbolAssignment(relationEncoding) {
        const symbols = Object.values(SYMBOLS).map(s => s.id);
        const assignment = new Array(15);
        
        // Start with random symbols
        for (let i = 0; i < 15; i++) {
            assignment[i] = symbols[Math.floor(Math.random() * symbols.length)];
        }
        
        // Adjust symbols to match relation encoding connections
        this.enforceRelationConnections(assignment, relationEncoding);
        
        return assignment;
    }

    /**
     * Enforce relation encoding connections in symbol assignment
     */
    enforceRelationConnections(assignment, relationEncoding) {
        // Process each connection group (4 groups of 9 bits each)
        for (let groupIndex = 0; groupIndex < 4; groupIndex++) {
            const startBit = groupIndex * 9;
            const groupBits = relationEncoding.slice(startBit, startBit + 9);
            
            // For each connection in this group
            for (let bitIndex = 0; bitIndex < 9; bitIndex++) {
                if (groupBits[bitIndex]) {
                    // This connection exists, ensure symbols match
                    const fromRow = Math.floor(bitIndex / 3);
                    const toRow = bitIndex % 3;
                    const fromPos = fromRow * 5 + groupIndex;
                    const toPos = toRow * 5 + (groupIndex + 1);
                    
                    // Make symbols match for this connection
                    if (fromPos < 15 && toPos < 15) {
                        assignment[toPos] = assignment[fromPos];
                    }
                }
            }
        }
    }

    /**
     * Analyze a relation encoding for payline matches
     */
    analyzeRelationEncoding(relationEncoding, symbolAssignment = null) {
        // Convert encoding to grid representation
        const grid = this.convertEncodingToGrid(relationEncoding, symbolAssignment);
        
        // Use standard payline engine to analyze
        const paylineResults = this.paylineEngine.analyzeGrid(grid);
        
        // Add relation encoding specific analysis
        const encodingAnalysis = this.analyzeEncodingPattern(relationEncoding);
        
        return {
            grid,
            relationEncoding,
            paylineResults,
            encodingAnalysis,
            summary: {
                totalPayout: paylineResults.totalPayout,
                winCount: paylineResults.wins.length,
                encodingComplexity: encodingAnalysis.complexity,
                connectionCount: encodingAnalysis.connectionCount
            }
        };
    }

    /**
     * Analyze the relation encoding pattern itself
     */
    analyzeEncodingPattern(relationEncoding) {
        const connectionCount = relationEncoding.filter(bit => bit).length;
        const groupConnections = [];
        
        // Analyze each connection group
        for (let i = 0; i < 4; i++) {
            const groupStart = i * 9;
            const groupBits = relationEncoding.slice(groupStart, groupStart + 9);
            const groupConnectionCount = groupBits.filter(bit => bit).length;
            
            groupConnections.push({
                groupIndex: i,
                connectionCount: groupConnectionCount,
                connections: groupBits.map((bit, index) => ({
                    fromRow: Math.floor(index / 3),
                    toRow: index % 3,
                    connected: bit
                })).filter(conn => conn.connected)
            });
        }
        
        return {
            totalBits: 36,
            connectionCount,
            density: connectionCount / 36,
            complexity: this.calculateComplexity(groupConnections),
            groupConnections
        };
    }

    /**
     * Calculate complexity score for the encoding pattern
     */
    calculateComplexity(groupConnections) {
        let complexity = 0;
        
        groupConnections.forEach(group => {
            // More connections = higher complexity
            complexity += group.connectionCount;
            
            // Cross-row connections add complexity
            const crossRowConnections = group.connections.filter(
                conn => conn.fromRow !== conn.toRow
            ).length;
            complexity += crossRowConnections * 0.5;
        });
        
        return Math.round(complexity * 10) / 10;
    }

    /**
     * Test with sample relation encodings
     */
    runEncodingTests() {
        console.log('🔬 RELATION ENCODING PAYLINE ANALYSIS');
        console.log('=====================================\n');
        
        // Test with different encoding patterns
        const testEncodings = [
            // Simple horizontal pattern
            this.createHorizontalEncoding(),
            // Diagonal pattern  
            this.createDiagonalEncoding(),
            // Complex mixed pattern
            this.createComplexEncoding(),
            // Random pattern
            this.createRandomEncoding()
        ];
        
        testEncodings.forEach((encoding, index) => {
            console.log(`--- TEST ${index + 1}: ${encoding.name} ---`);
            const analysis = this.analyzeRelationEncoding(encoding.bits);
            this.displayEncodingAnalysis(analysis);
            console.log('');
        });
    }

    /**
     * Create test encoding patterns
     */
    createHorizontalEncoding() {
        const bits = new Array(36).fill(false);
        // Set horizontal connections (bit 4 in each group = middle row to middle row)
        bits[4] = true;  // Group 1
        bits[13] = true; // Group 2  
        bits[22] = true; // Group 3
        bits[31] = true; // Group 4
        
        return { name: 'Horizontal Line', bits };
    }

    createDiagonalEncoding() {
        const bits = new Array(36).fill(false);
        // Diagonal pattern: top-left to bottom-right
        bits[0] = true;  // Group 1: (0,0) -> (0,1)
        bits[12] = true; // Group 2: (1,0) -> (1,1) 
        bits[22] = true; // Group 3: (1,0) -> (2,1)
        bits[32] = true; // Group 4: (2,0) -> (2,1)
        
        return { name: 'Diagonal Pattern', bits };
    }

    createComplexEncoding() {
        const bits = new Array(36).fill(false);
        // Multiple connections in each group
        bits[0] = bits[4] = bits[8] = true; // Group 1: multiple connections
        bits[9] = bits[13] = true;          // Group 2: partial connections
        bits[22] = bits[26] = true;         // Group 3: cross connections
        bits[31] = true;                    // Group 4: single connection
        
        return { name: 'Complex Mixed', bits };
    }

    createRandomEncoding() {
        const bits = new Array(36).fill(false);
        // Random 40% density
        for (let i = 0; i < 36; i++) {
            bits[i] = Math.random() < 0.4;
        }
        
        return { name: 'Random Pattern', bits };
    }

    /**
     * Display encoding analysis results
     */
    displayEncodingAnalysis(analysis) {
        console.log('Grid:', this.paylineEngine.formatGrid(analysis.grid));
        
        console.log('Encoding Analysis:');
        console.log(`  Connections: ${analysis.encodingAnalysis.connectionCount}/36 (${(analysis.encodingAnalysis.density * 100).toFixed(1)}%)`);
        console.log(`  Complexity: ${analysis.encodingAnalysis.complexity}`);
        
        console.log('Payline Results:');
        console.log(`  Wins: ${analysis.paylineResults.wins.length}`);
        console.log(`  Total Payout: ${analysis.paylineResults.totalPayout}`);
        
        if (analysis.paylineResults.wins.length > 0) {
            console.log('  Win Details:');
            analysis.paylineResults.wins.forEach((win, index) => {
                console.log(`    ${index + 1}. Payline ${win.paylineIndex}: ${win.matchCount}x ${win.baseSymbol} = ${win.payout}`);
            });
        }
        
        if (analysis.paylineResults.scatterWin) {
            console.log(`  Scatter: ${analysis.paylineResults.scatterWin.count} scatters = ${analysis.paylineResults.scatterWin.payout}`);
        }
    }

    /**
     * Batch analysis of multiple encodings
     */
    batchAnalysis(encodings) {
        const results = [];
        
        encodings.forEach((encoding, index) => {
            const analysis = this.analyzeRelationEncoding(encoding);
            results.push({
                index,
                encoding,
                analysis,
                score: this.calculateScore(analysis)
            });
        });
        
        // Sort by score (highest first)
        results.sort((a, b) => b.score - a.score);
        
        return results;
    }

    /**
     * Calculate overall score for an encoding
     */
    calculateScore(analysis) {
        const payoutWeight = 1.0;
        const complexityWeight = 0.1;
        const winCountWeight = 5.0;
        
        return (
            analysis.summary.totalPayout * payoutWeight +
            analysis.summary.encodingComplexity * complexityWeight +
            analysis.summary.winCount * winCountWeight
        );
    }
}

// Demo execution
function runIntegrationDemo() {
    console.log('🎰 PAYLINE-ENCODING INTEGRATION DEMO 🎰');
    console.log('=======================================\n');
    
    const analyzer = new EncodedPaylineAnalyzer();
    
    if (!analyzer.relationData) {
        console.error('❌ Failed to load relation data. Please ensure src/config/precomputed-relation-data.json exists.');
        return;
    }
    
    console.log(`✅ Loaded relation data with ${analyzer.relationData.validGroups.length} valid groups`);
    console.log(`✅ Found ${analyzer.paylinePatterns.length} payline patterns\n`);
    
    // Run encoding tests
    analyzer.runEncodingTests();
    
    // Performance test
    console.log('--- PERFORMANCE TEST ---');
    const startTime = Date.now();
    const testCount = 1000;
    
    for (let i = 0; i < testCount; i++) {
        const randomEncoding = analyzer.createRandomEncoding().bits;
        analyzer.analyzeRelationEncoding(randomEncoding);
    }
    
    const endTime = Date.now();
    const avgTime = (endTime - startTime) / testCount;
    
    console.log(`Analyzed ${testCount} encodings in ${endTime - startTime}ms`);
    console.log(`Average time per encoding: ${avgTime.toFixed(3)}ms`);
    console.log(`Throughput: ${Math.round(testCount / ((endTime - startTime) / 1000))} encodings/second`);
}

// Export for use in other modules
module.exports = {
    EncodedPaylineAnalyzer
};

// Run demo if this file is executed directly
if (require.main === module) {
    runIntegrationDemo();
}