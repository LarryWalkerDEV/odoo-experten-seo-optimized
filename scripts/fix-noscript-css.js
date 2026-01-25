/**
 * Fix noscript CSS wrapper issue
 * Removes inline critical CSS and noscript wrapper from stylesheet
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

// Files with noscript CSS issue
const filesToFix = [
    'cookie-richtlinien.html',
    'datenschutz.html',
    'impressum.html',
    'odoo-hosting-rechner.html',
    'css-loading-snippet.html'
];

let fixedCount = 0;

for (const fileName of filesToFix) {
    const filePath = path.join(rootDir, fileName);

    if (!fs.existsSync(filePath)) {
        console.log(`File not found: ${fileName}`);
        continue;
    }

    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;

    // 1. Remove inline critical CSS: <style>:root{...}</style>
    // This is a very long inline style block
    content = content.replace(
        /<style>:root\{[^<]*\}<\/style>\s*/g,
        '<!-- Minimal reliable CSS v2 -->\n'
    );

    // 2. Remove noscript wrapper from stylesheet link
    content = content.replace(
        /<noscript><link rel="stylesheet" href="\/css\/styles-v2\.css"><\/noscript>/g,
        '<link rel="stylesheet" href="/css/styles-v2.css">'
    );

    if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Fixed: ${fileName}`);
        fixedCount++;
    } else {
        console.log(`No changes needed: ${fileName}`);
    }
}

console.log(`\nTotal fixed: ${fixedCount} files`);
