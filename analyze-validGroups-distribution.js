/**
 * Script to analyze the distribution of entryCode, exitCode, entryPattern, and exitPattern
 * in the validGroups from precomputed-relation-data.json
 */

import fs from 'fs';
import path from 'path';

// Read the precomputed relation data
const relationDataPath = path.join(process.cwd(), 'src', 'config', 'precomputed-relation-data.json');
const relationData = JSON.parse(fs.readFileSync(relationDataPath, 'utf8'));
const { validGroups } = relationData;

console.log(`Total validGroups: ${validGroups.length}`);

// Pattern name mapping for better readability
const patternNames = {
    0: 'ALL_DIFFERENT',
    1: 'ALL_SAME',
    2: 'FIRST_TWO',
    3: 'LAST_TWO',
    4: 'FIRST_LAST'
};

// Function to count occurrences
function countDistribution(array, property) {
    return array.reduce((acc, item) => {
        const value = item[property];
        acc[value] = (acc[value] || 0) + 1;
        return acc;
    }, {});
}

// Function to convert a number to binary representation
function toBinary(num, padLength = 3) {
    return num.toString(2).padStart(padLength, '0');
}

// Analyze entryCode distribution
const entryCodeDist = countDistribution(validGroups, 'entryCode');
console.log('\n=== EntryCode Distribution ===');
console.log('| EntryCode | Binary | Count | Percentage |');
console.log('|-----------|--------|-------|------------|');
Object.entries(entryCodeDist)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .forEach(([code, count]) => {
        const percentage = (count / validGroups.length * 100).toFixed(2);
        console.log(`| ${code} | ${toBinary(Number(code))} | ${count} | ${percentage}% |`);
    });

// Analyze exitCode distribution
const exitCodeDist = countDistribution(validGroups, 'exitCode');
console.log('\n=== ExitCode Distribution ===');
console.log('| ExitCode | Binary | Count | Percentage |');
console.log('|----------|--------|-------|------------|');
Object.entries(exitCodeDist)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .forEach(([code, count]) => {
        const percentage = (count / validGroups.length * 100).toFixed(2);
        console.log(`| ${code} | ${toBinary(Number(code))} | ${count} | ${percentage}% |`);
    });

// Analyze entryPattern distribution
const entryPatternDist = countDistribution(validGroups, 'entryPattern');
console.log('\n=== EntryPattern Distribution ===');
console.log('| EntryPattern | Name | Count | Percentage |');
console.log('|-------------|------|-------|------------|');
Object.entries(entryPatternDist)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .forEach(([pattern, count]) => {
        const percentage = (count / validGroups.length * 100).toFixed(2);
        console.log(`| ${pattern} | ${patternNames[pattern]} | ${count} | ${percentage}% |`);
    });

// Analyze exitPattern distribution
const exitPatternDist = countDistribution(validGroups, 'exitPattern');
console.log('\n=== ExitPattern Distribution ===');
console.log('| ExitPattern | Name | Count | Percentage |');
console.log('|------------|------|-------|------------|');
Object.entries(exitPatternDist)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .forEach(([pattern, count]) => {
        const percentage = (count / validGroups.length * 100).toFixed(2);
        console.log(`| ${pattern} | ${patternNames[pattern]} | ${count} | ${percentage}% |`);
    });

// Analyze combined entryCode and exitCode distribution
console.log('\n=== Combined EntryCode and ExitCode Distribution ===');
const combinedCodeDist = validGroups.reduce((acc, group) => {
    const key = `${group.entryCode}-${group.exitCode}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
}, {});

// Sort by count (descending)
const sortedCombinedCodeDist = Object.entries(combinedCodeDist)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20); // Top 20

console.log('Top 20 EntryCode-ExitCode Combinations:');
console.log('| EntryCode | ExitCode | Count | Percentage |');
console.log('|-----------|----------|-------|------------|');
sortedCombinedCodeDist.forEach(([key, count]) => {
    const [entryCode, exitCode] = key.split('-');
    const percentage = (count / validGroups.length * 100).toFixed(2);
    console.log(`| ${entryCode} (${toBinary(Number(entryCode))}) | ${exitCode} (${toBinary(Number(exitCode))}) | ${count} | ${percentage}% |`);
});

// Analyze combined entryPattern and exitPattern distribution
console.log('\n=== Combined EntryPattern and ExitPattern Distribution ===');
const combinedPatternDist = validGroups.reduce((acc, group) => {
    const key = `${group.entryPattern}-${group.exitPattern}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
}, {});

// Sort by count (descending)
const sortedCombinedPatternDist = Object.entries(combinedPatternDist)
    .sort((a, b) => b[1] - a[1]);

console.log('EntryPattern-ExitPattern Combinations:');
console.log('| EntryPattern | ExitPattern | Count | Percentage |');
console.log('|-------------|------------|-------|------------|');
sortedCombinedPatternDist.forEach(([key, count]) => {
    const [entryPattern, exitPattern] = key.split('-');
    const percentage = (count / validGroups.length * 100).toFixed(2);
    console.log(`| ${entryPattern} (${patternNames[entryPattern]}) | ${exitPattern} (${patternNames[exitPattern]}) | ${count} | ${percentage}% |`);
});

// Generate a summary report
console.log('\n=== Summary ===');
console.log(`1. Total validGroups: ${validGroups.length}`);
console.log('2. Most common entryCode:', Object.entries(entryCodeDist).sort((a, b) => b[1] - a[1])[0][0]);
console.log('3. Most common exitCode:', Object.entries(exitCodeDist).sort((a, b) => b[1] - a[1])[0][0]);
console.log('4. Most common entryPattern:', Object.entries(entryPatternDist).sort((a, b) => b[1] - a[1])[0][0], 
    `(${patternNames[Object.entries(entryPatternDist).sort((a, b) => b[1] - a[1])[0][0]]})`);
console.log('5. Most common exitPattern:', Object.entries(exitPatternDist).sort((a, b) => b[1] - a[1])[0][0],
    `(${patternNames[Object.entries(exitPatternDist).sort((a, b) => b[1] - a[1])[0][0]]})`);
console.log('6. Most common entryCode-exitCode combination:', sortedCombinedCodeDist[0][0]);
console.log('7. Most common entryPattern-exitPattern combination:', sortedCombinedPatternDist[0][0]);