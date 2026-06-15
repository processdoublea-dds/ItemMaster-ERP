const fs = require('fs');
const csvPath = 'SubGroup_Database.csv';
const content = fs.readFileSync(csvPath, 'utf8');
const lines = content.split('\n');

// Keywords (case-insensitive) in Sub-Group name → Inventory
// These indicate the item is a packaging/consume/WIP/RM support item
const inventoryKeywords = [
    'package', 'packaging',  // covers (Package-...) and (Packaging)
    'consume',               // covers (Consume-...)
    'wip',                   // covers WIP items
    '(rm',                   // covers (RM-...)
    'rm-',                   // covers RM- prefix
];

function parseFirstCols(line, n) {
    const result = [];
    let i = 0;
    while (result.length < n && i < line.length) {
        if (line[i] === '"') {
            let j = i + 1;
            while (j < line.length && line[j] !== '"') j++;
            result.push(line.substring(i + 1, j));
            i = j + 2;
        } else {
            let j = line.indexOf(',', i);
            if (j === -1) { result.push(line.substring(i)); break; }
            result.push(line.substring(i, j));
            i = j + 1;
        }
    }
    return result;
}

const headerLine = lines[0];
const headerCols = parseFirstCols(headerLine, 30);
const subGroupIdx = headerCols.indexOf('Item Sub-Group');
const itemTypeIdx = headerCols.indexOf('Item Type');

console.log('Sub-Group idx:', subGroupIdx, '| Item Type idx:', itemTypeIdx);

// First, strip any existing Item Type column from all rows (to re-classify cleanly)
// Header already has it — just overwrite rows
const newLines = lines.map((line, idx) => {
    if (!line.trim()) return line;
    if (idx === 0) return line; // keep header

    const currentCols = line.split(',');
    
    // Get sub-group name
    const cols = parseFirstCols(line, subGroupIdx + 1);
    const subGroupName = (cols[subGroupIdx] || '').toLowerCase();

    const isInventory = inventoryKeywords.some(kw => subGroupName.includes(kw));
    const itemType = isInventory ? 'Inventory' : 'Assembly';

    // Set or replace Item Type at correct index
    while (currentCols.length <= itemTypeIdx) currentCols.push('');
    currentCols[itemTypeIdx] = itemType;
    return currentCols.join(',');
});

fs.writeFileSync(csvPath, newLines.join('\n'), 'utf8');

const assemblyCount = newLines.slice(1).filter(l => { const c = l.split(','); return c[itemTypeIdx] === 'Assembly'; }).length;
const inventoryCount = newLines.slice(1).filter(l => { const c = l.split(','); return c[itemTypeIdx] === 'Inventory'; }).length;
console.log('Done! Assembly:', assemblyCount, '| Inventory:', inventoryCount);

console.log('\n--- ASSEMBLY sample (first 15) ---');
newLines.slice(1).filter(l => l.split(',')[itemTypeIdx] === 'Assembly').slice(0,15).forEach(l => {
    const cols = parseFirstCols(l, subGroupIdx+1);
    console.log(' A:', cols[subGroupIdx]);
});
console.log('\n--- INVENTORY sample (first 15) ---');
newLines.slice(1).filter(l => l.split(',')[itemTypeIdx] === 'Inventory').slice(0,15).forEach(l => {
    const cols = parseFirstCols(l, subGroupIdx+1);
    console.log(' I:', cols[subGroupIdx]);
});
