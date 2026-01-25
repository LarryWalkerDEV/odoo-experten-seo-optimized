/**
 * Update HTML Files to use styles-v2.css
 *
 * This script:
 * 1. Replaces CSS link from styles.css to styles-v2.css
 * 2. Removes inline critical CSS styles
 * 3. Removes animate-* classes from elements
 * 4. Keeps all content intact
 */

const fs = require('fs');
const path = require('path');

// Directories to process
const rootDir = path.resolve(__dirname, '..');
const directories = [
    rootDir,
    path.join(rootDir, 'odoo'),
    path.join(rootDir, 'odoo-19'),
    path.join(rootDir, 'odoo-hosting')
];

// Counter for processed files
let processedCount = 0;
let modifiedCount = 0;
let errors = [];

function processHtmlFile(filePath) {
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        const originalContent = content;

        // 1. Replace inline critical CSS + styles.css link with just styles-v2.css
        // Pattern: <style>...</style> followed by <link rel="stylesheet" href="/css/styles.css">
        content = content.replace(
            /<style>:root\{[^<]*<\/style>\s*<link rel="stylesheet" href="\/css\/styles\.css">/g,
            '<!-- Minimal reliable CSS v2 - no animations, static rendering -->\n    <link rel="stylesheet" href="/css/styles-v2.css">'
        );

        // 2. Also handle cases where there's no inline CSS, just the link
        content = content.replace(
            /<link rel="stylesheet" href="\/css\/styles\.css">/g,
            '<link rel="stylesheet" href="/css/styles-v2.css">'
        );

        // 3. Remove CSS preload patterns (if any)
        content = content.replace(
            /<link rel="preload" href="\/css\/styles\.css" as="style"[^>]*>/g,
            ''
        );
        content = content.replace(
            /<link rel="preload" href="\/css\/critical\.css" as="style"[^>]*>/g,
            ''
        );

        // 4. Remove animate-* classes from elements
        // Matches class="... animate-fade-up ..." or class="animate-fade-up"
        content = content.replace(/\s+class="([^"]*\s)?animate-fade-up(\s[^"]*)?"/g, (match, before, after) => {
            const cleanedBefore = (before || '').trim();
            const cleanedAfter = (after || '').trim();
            const remaining = [cleanedBefore, cleanedAfter].filter(Boolean).join(' ').trim();
            return remaining ? ` class="${remaining}"` : '';
        });

        content = content.replace(/\s+class="([^"]*\s)?animate-fade-in(\s[^"]*)?"/g, (match, before, after) => {
            const cleanedBefore = (before || '').trim();
            const cleanedAfter = (after || '').trim();
            const remaining = [cleanedBefore, cleanedAfter].filter(Boolean).join(' ').trim();
            return remaining ? ` class="${remaining}"` : '';
        });

        content = content.replace(/\s+class="([^"]*\s)?animate-scale-in(\s[^"]*)?"/g, (match, before, after) => {
            const cleanedBefore = (before || '').trim();
            const cleanedAfter = (after || '').trim();
            const remaining = [cleanedBefore, cleanedAfter].filter(Boolean).join(' ').trim();
            return remaining ? ` class="${remaining}"` : '';
        });

        // 5. Simpler approach: just remove animate-* from any class attribute
        content = content.replace(/animate-fade-up/g, '');
        content = content.replace(/animate-fade-in/g, '');
        content = content.replace(/animate-scale-in/g, '');

        // Clean up empty class attributes and double spaces
        content = content.replace(/class="\s+"/g, '');
        content = content.replace(/class=""/g, '');
        content = content.replace(/  +/g, ' ');

        // Check if content was modified
        if (content !== originalContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            modifiedCount++;
            console.log(`Modified: ${path.relative(rootDir, filePath)}`);
        }

        processedCount++;
    } catch (error) {
        errors.push({ file: filePath, error: error.message });
        console.error(`Error processing ${filePath}: ${error.message}`);
    }
}

function processDirectory(dirPath) {
    if (!fs.existsSync(dirPath)) {
        console.log(`Directory does not exist: ${dirPath}`);
        return;
    }

    const files = fs.readdirSync(dirPath);

    for (const file of files) {
        if (file.endsWith('.html')) {
            const filePath = path.join(dirPath, file);
            processHtmlFile(filePath);
        }
    }
}

// Main execution
console.log('='.repeat(60));
console.log('HTML Update Script - Migrating to styles-v2.css');
console.log('='.repeat(60));
console.log('');

for (const dir of directories) {
    console.log(`Processing directory: ${path.relative(rootDir, dir) || '.'}`);
    processDirectory(dir);
}

console.log('');
console.log('='.repeat(60));
console.log('Summary:');
console.log(`  Total files processed: ${processedCount}`);
console.log(`  Files modified: ${modifiedCount}`);
console.log(`  Errors: ${errors.length}`);
console.log('='.repeat(60));

if (errors.length > 0) {
    console.log('\nErrors:');
    errors.forEach(({ file, error }) => {
        console.log(`  ${file}: ${error}`);
    });
}
