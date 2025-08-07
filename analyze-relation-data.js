/**
 * Script to analyze the distribution of entryCode, exitCode, entryPattern, and exitPattern
 * in the precomputed-relation-data.json file
 */

const fs = require('fs');
const path = require('path');

// Read the JSON file
const filePath = path.join(__dirname, 'src', 'config', 'precomputed-relation-data.json');
const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

// Extract validGroups
const { validGroups } = data;

console.log(`Total validGroups: ${validGroups.length}`);

// Function to count occurrences
function countOccurrences(array, property) {
    const counts = {};
    array.forEach(item => {
        const value = item[property];
        counts[value] = (counts[value] || 0) + 1;
    });
    return counts;
}

// Function to convert a number to binary representation
function toBinary(num, padLength = 3) {
    return num.toString(2).padStart(padLength, '0');
}

// Analyze entryCode distribution
const entryCodeCounts = countOccurrences(validGroups, 'entryCode');
console.log('\n=== EntryCode Distribution ===');
console.log('| EntryCode | Binary | Count | Percentage |');
console.log('|-----------|--------|-------|------------|');
Object.entries(entryCodeCounts).sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([code, count]) => {
    const percentage = (count / validGroups.length * 100).toFixed(2);
    console.log(`| ${code} | ${toBinary(Number(code))} | ${count} | ${percentage}% |`);
});

// Analyze exitCode distribution
const exitCodeCounts = countOccurrences(validGroups, 'exitCode');
console.log('\n=== ExitCode Distribution ===');
console.log('| ExitCode | Binary | Count | Percentage |');
console.log('|----------|--------|-------|------------|');
Object.entries(exitCodeCounts).sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([code, count]) => {
    const percentage = (count / validGroups.length * 100).toFixed(2);
    console.log(`| ${code} | ${toBinary(Number(code))} | ${count} | ${percentage}% |`);
});

// Analyze entryPattern distribution
const entryPatternCounts = countOccurrences(validGroups, 'entryPattern');
console.log('\n=== EntryPattern Distribution ===');
console.log('| EntryPattern | Count | Percentage |');
console.log('|-------------|-------|------------|');
Object.entries(entryPatternCounts).sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([pattern, count]) => {
    const percentage = (count / validGroups.length * 100).toFixed(2);
    console.log(`| ${pattern} | ${count} | ${percentage}% |`);
});

// Analyze exitPattern distribution
const exitPatternCounts = countOccurrences(validGroups, 'exitPattern');
console.log('\n=== ExitPattern Distribution ===');
console.log('| ExitPattern | Count | Percentage |');
console.log('|------------|-------|------------|');
Object.entries(exitPatternCounts).sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([pattern, count]) => {
    const percentage = (count / validGroups.length * 100).toFixed(2);
    console.log(`| ${pattern} | ${count} | ${percentage}% |`);
});

// Analyze combined distribution (entryCode + exitCode)
console.log('\n=== Combined EntryCode and ExitCode Distribution ===');
console.log('| EntryCode | ExitCode | Count | Percentage |');
console.log('|-----------|----------|-------|------------|');

const combinedCodeCounts = {};
validGroups.forEach(group => {
    const key = `${group.entryCode}-${group.exitCode}`;
    combinedCodeCounts[key] = (combinedCodeCounts[key] || 0) + 1;
});

Object.entries(combinedCodeCounts)
    .sort((a, b) => {
        const [entryA, exitA] = a[0].split('-').map(Number);
        const [entryB, exitB] = b[0].split('-').map(Number);
        return entryA !== entryB ? entryA - entryB : exitA - exitB;
    })
    .forEach(([key, count]) => {
        const [entryCode, exitCode] = key.split('-');
        const percentage = (count / validGroups.length * 100).toFixed(2);
        console.log(`| ${entryCode} (${toBinary(Number(entryCode))}) | ${exitCode} (${toBinary(Number(exitCode))}) | ${count} | ${percentage}% |`);
    });

// Analyze combined distribution (entryPattern + exitPattern)
console.log('\n=== Combined EntryPattern and ExitPattern Distribution ===');
console.log('| EntryPattern | ExitPattern | Count | Percentage |');
console.log('|-------------|------------|-------|------------|');

const combinedPatternCounts = {};
validGroups.forEach(group => {
    const key = `${group.entryPattern}-${group.exitPattern}`;
    combinedPatternCounts[key] = (combinedPatternCounts[key] || 0) + 1;
});

Object.entries(combinedPatternCounts)
    .sort((a, b) => {
        const [entryA, exitA] = a[0].split('-').map(Number);
        const [entryB, exitB] = b[0].split('-').map(Number);
        return entryA !== entryB ? entryA - entryB : exitA - exitB;
    })
    .forEach(([key, count]) => {
        const [entryPattern, exitPattern] = key.split('-');
        const percentage = (count / validGroups.length * 100).toFixed(2);
        console.log(`| ${entryPattern} | ${exitPattern} | ${count} | ${percentage}% |`);
    });

// Analyze full distribution (entryCode + exitCode + entryPattern + exitPattern)
console.log('\n=== Full Distribution (Top 20) ===');
console.log('| EntryCode | ExitCode | EntryPattern | ExitPattern | Count | Percentage |');
console.log('|-----------|----------|-------------|------------|-------|------------|');

const fullCounts = {};
validGroups.forEach(group => {
    const key = `${group.entryCode}-${group.exitCode}-${group.entryPattern}-${group.exitPattern}`;
    fullCounts[key] = (fullCounts[key] || 0) + 1;
});

Object.entries(fullCounts)
    .sort((a, b) => b[1] - a[1]) // Sort by count descending
    .slice(0, 20) // Take top 20
    .forEach(([key, count]) => {
        const [entryCode, exitCode, entryPattern, exitPattern] = key.split('-');
        const percentage = (count / validGroups.length * 100).toFixed(2);
        console.log(`| ${entryCode} | ${exitCode} | ${entryPattern} | ${exitPattern} | ${count} | ${percentage}% |`);
    });

// Map pattern numbers to names for better readability
const patternNames = {
    '0': 'ALL_DIFFERENT',
    '1': 'ALL_SAME',
    '2': 'FIRST_TWO',
    '3': 'LAST_TWO',
    '4': 'FIRST_LAST'
};

// Print pattern name mapping
console.log('\n=== Pattern Name Mapping ===');
console.log('| Pattern ID | Pattern Name |');
console.log('|------------|-------------|');
Object.entries(patternNames).forEach(([id, name]) => {
    console.log(`| ${id} | ${name} |`);
});