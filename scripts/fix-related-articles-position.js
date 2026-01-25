/**
 * Fix Related Articles Position
 * Moves <section class="related-articles"> from inside <footer> to before <footer>
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

// Directories to scan
const directories = [
    rootDir,
    path.join(rootDir, 'odoo'),
    path.join(rootDir, 'odoo-19'),
    path.join(rootDir, 'odoo-hosting')
];

let fixedCount = 0;
let totalFiles = 0;

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;

    // Pattern: related-articles section inside footer (after copyright div)
    // We need to move it from inside footer to before footer

    // Check if related-articles exists inside footer
    const footerMatch = content.match(/<footer[\s\S]*?<\/footer>/i);
    if (!footerMatch) {
        return false;
    }

    const footerContent = footerMatch[0];

    // Check if related-articles is inside the footer
    const relatedMatch = footerContent.match(/<section class="related-articles">[\s\S]*?<\/section>/i);
    if (!relatedMatch) {
        return false;
    }

    const relatedSection = relatedMatch[0];

    // Remove related-articles from footer
    const newFooterContent = footerContent.replace(relatedSection, '');

    // Clean up any extra whitespace in footer
    const cleanedFooter = newFooterContent.replace(/\n\s*\n\s*\n/g, '\n\n');

    // Replace old footer with cleaned footer
    content = content.replace(footerContent, cleanedFooter);

    // Insert related-articles section before footer
    content = content.replace(/<footer/i, relatedSection + '\n\n    <footer');

    if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
        return true;
    }

    return false;
}

for (const dir of directories) {
    if (!fs.existsSync(dir)) {
        continue;
    }

    const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

    for (const fileName of files) {
        const filePath = path.join(dir, fileName);
        totalFiles++;

        try {
            if (processFile(filePath)) {
                console.log(`Fixed: ${path.relative(rootDir, filePath)}`);
                fixedCount++;
            }
        } catch (err) {
            console.error(`Error processing ${fileName}: ${err.message}`);
        }
    }
}

console.log(`\nTotal files scanned: ${totalFiles}`);
console.log(`Files fixed: ${fixedCount}`);
