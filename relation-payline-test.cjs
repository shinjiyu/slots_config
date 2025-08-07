/**
 * Relation Encoding to Payline Detection Test
 * 
 * This script demonstrates the complete pipeline from relation encoding
 * to payline detection and payout calculation.
 */

const fs = require('fs');
const { EncodedPaylineAnalyzer } = require('./payline-encoding-integration.cjs');

class RelationPaylineTest {
    constructor() {
        this.analyzer = new EncodedPaylineAnalyzer();
        this.relationData = this.loadRelationData();
        this.testCombinations = this.loadTestCombinations();
    }

    loadRelationData() {
        try {
            return JSON.parse(fs.readFileSync('src/config/precomputed-relation-data.json', 'utf8'));
        } catch (error) {
            console.error('Failed to load relation data:', error.message);
            return null;
        }
    }

    loadTestCombinations() {
        try {
            // Load a small sample from the generated combinations
            const data = JSON.parse(fs.readFileSync('src/config/slot-combinations.json', 'utf8'));
            // Take first 100 combinations for testing
            return data.combinations.slice(0, 100);
        } catch (error) {
            console.warn('Could not load combinations file, using generated samples');
            return this.generateTestCombinations();
        }
    }

    generateTestCombinations() {
        const combinations = [];
        const validGroups = this.relationData.validGroups;
        
        // Generate 20 test combinations
        for (let i = 0; i < 20; i++) {
            const groups = [];
            const encoding = [];
            
            // Select 4 random valid groups
            for (let j = 0; j < 4; j++) {
                const randomGroup = validGroups[Math.floor(Math.random() * validGroups.length)];
                groups.push(randomGroup.id);
                encoding.push(...randomGroup.encoding);
            }
            
            combinations.push({
                id: i + 1,
                groups,
                encoding: encoding.map(b => b ? '1' : '0').join(''),
                relationBits: encoding
            });
        }
        
        return combinations;
    }

    /**
     * Test relation encoding to payline detection pipeline
     */
    testRelationToPayline() {
        console.log('🔗 RELATION ENCODING → PAYLINE DETECTION TEST');
        console.log('=============================================\n');

        const results = [];
        let totalPayout = 0;
        let winningCombinations = 0;

        console.log(`Testing ${this.testCombinations.length} combinations...\n`);

        this.testCombinations.forEach((combination, index) => {
            // Convert string encoding back to boolean array
            const relationBits = combination.encoding.split('').map(bit => bit === '1');
            
            // Analyze this relation encoding
            const analysis = this.analyzer.analyzeRelationEncoding(relationBits);
            
            const result = {
                combinationId: combination.id,
                groups: combination.groups,
                analysis,
                hasWins: analysis.paylineResults.wins.length > 0 || analysis.paylineResults.scatterWin !== null
            };

            results.push(result);

            if (result.hasWins) {
                winningCombinations++;
                totalPayout += analysis.paylineResults.totalPayout;

                console.log(`✅ Combination ${combination.id} (Groups: [${combination.groups.join(', ')}])`);
                console.log(`   Grid: ${this.formatGridInline(analysis.grid)}`);
                console.log(`   Wins: ${analysis.paylineResults.wins.length}, Payout: ${analysis.paylineResults.totalPayout}`);
                
                if (analysis.paylineResults.wins.length > 0) {
                    analysis.paylineResults.wins.forEach(win => {
                        console.log(`   - Payline ${win.paylineIndex}: ${win.matchCount}x ${win.baseSymbol} = ${win.payout}`);
                    });
                }
                
                if (analysis.paylineResults.scatterWin) {
                    console.log(`   - Scatter: ${analysis.paylineResults.scatterWin.count} = ${analysis.paylineResults.scatterWin.payout}`);
                }
                console.log('');
            }
        });

        // Summary statistics
        console.log('📊 SUMMARY STATISTICS');
        console.log('====================');
        console.log(`Total Combinations Tested: ${this.testCombinations.length}`);
        console.log(`Winning Combinations: ${winningCombinations} (${(winningCombinations/this.testCombinations.length*100).toFixed(1)}%)`);
        console.log(`Total Payout: ${totalPayout}`);
        console.log(`Average Payout per Winning Combination: ${winningCombinations > 0 ? (totalPayout/winningCombinations).toFixed(1) : 0}`);
        console.log(`Average Payout per All Combinations: ${(totalPayout/this.testCombinations.length).toFixed(1)}`);

        return results;
    }

    /**
     * Test specific relation encoding patterns
     */
    testSpecificPatterns() {
        console.log('\n🎯 SPECIFIC PATTERN TESTS');
        console.log('=========================\n');

        const patterns = [
            {
                name: 'All Horizontal Connections',
                encoding: this.createAllHorizontalPattern()
            },
            {
                name: 'Diagonal Pattern',
                encoding: this.createDiagonalPattern()
            },
            {
                name: 'High Density Pattern',
                encoding: this.createHighDensityPattern()
            },
            {
                name: 'Minimal Connections',
                encoding: this.createMinimalPattern()
            }
        ];

        patterns.forEach(pattern => {
            console.log(`--- ${pattern.name} ---`);
            const analysis = this.analyzer.analyzeRelationEncoding(pattern.encoding);
            
            console.log(`Grid: ${this.formatGridInline(analysis.grid)}`);
            console.log(`Connections: ${analysis.encodingAnalysis.connectionCount}/36 (${(analysis.encodingAnalysis.density*100).toFixed(1)}%)`);
            console.log(`Wins: ${analysis.paylineResults.wins.length}, Payout: ${analysis.paylineResults.totalPayout}`);
            
            if (analysis.paylineResults.wins.length > 0) {
                analysis.paylineResults.wins.forEach(win => {
                    console.log(`  - ${win.matchCount}x ${win.baseSymbol} on payline ${win.paylineIndex} = ${win.payout}`);
                });
            }
            console.log('');
        });
    }

    /**
     * Create specific test patterns
     */
    createAllHorizontalPattern() {
        const bits = new Array(36).fill(false);
        // Set all horizontal middle-row connections
        bits[4] = bits[13] = bits[22] = bits[31] = true;
        return bits;
    }

    createDiagonalPattern() {
        const bits = new Array(36).fill(false);
        // Create a diagonal connection pattern
        bits[0] = bits[12] = bits[24] = bits[32] = true; // Top-left to bottom-right
        return bits;
    }

    createHighDensityPattern() {
        const bits = new Array(36).fill(false);
        // Set 60% of bits randomly
        for (let i = 0; i < 36; i++) {
            bits[i] = Math.random() < 0.6;
        }
        return bits;
    }

    createMinimalPattern() {
        const bits = new Array(36).fill(false);
        // Only one connection per group
        bits[4] = bits[13] = bits[22] = bits[31] = true;
        return bits;
    }

    /**
     * Format grid for inline display
     */
    formatGridInline(grid) {
        return `[${grid.slice(0,5).join('')}|${grid.slice(5,10).join('')}|${grid.slice(10,15).join('')}]`;
    }

    /**
     * Performance benchmark
     */
    performanceBenchmark() {
        console.log('\n⚡ PERFORMANCE BENCHMARK');
        console.log('=======================\n');

        const testSizes = [100, 1000, 5000];
        
        testSizes.forEach(size => {
            console.log(`Testing ${size} combinations...`);
            
            const startTime = Date.now();
            
            for (let i = 0; i < size; i++) {
                // Generate random relation encoding
                const relationBits = new Array(36).fill(false).map(() => Math.random() < 0.3);
                this.analyzer.analyzeRelationEncoding(relationBits);
            }
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            const throughput = Math.round(size / (duration / 1000));
            
            console.log(`  Time: ${duration}ms`);
            console.log(`  Throughput: ${throughput} combinations/second`);
            console.log(`  Average: ${(duration/size).toFixed(3)}ms per combination\n`);
        });
    }

    /**
     * Run all tests
     */
    runAllTests() {
        if (!this.relationData) {
            console.error('❌ Cannot run tests without relation data');
            return;
        }

        console.log('🧪 COMPREHENSIVE RELATION-PAYLINE TESTING SUITE');
        console.log('===============================================\n');

        // Test 1: Relation to payline pipeline
        const results = this.testRelationToPayline();

        // Test 2: Specific patterns
        this.testSpecificPatterns();

        // Test 3: Performance benchmark
        this.performanceBenchmark();

        console.log('✅ All tests completed successfully!');
        
        return results;
    }
}

// Run tests if executed directly
if (require.main === module) {
    const tester = new RelationPaylineTest();
    tester.runAllTests();
}

module.exports = { RelationPaylineTest };