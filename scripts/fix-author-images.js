/**
 * Fix Author Images - Replace Supabase URLs with local paths
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

// Author name to local image mapping
const authorImageMap = {
    'michael-schneider': '/images/authors/michael-schneider.png',
    'sandra-weber': '/images/authors/sandra-weber.png',
    'klaus-weber': '/images/authors/klaus-weber.png',
    'dr-anna-mueller': '/images/authors/dr-anna-mueller.png',
    'thomas-bergmann': '/images/authors/thomas-bergmann.png',
    'thomas-richter': '/images/authors/thomas-richter.png',
    'stefan-brunner': '/images/authors/stefan-brunner.png',
    'sandra-mueller': '/images/authors/sandra-mueller.png',
    'markus-weber': '/images/authors/markus-weber.png',
    'markus-steiner': '/images/authors/markus-steiner.png',
    'klaus-wagner': '/images/authors/klaus-wagner.png',
    'dr-julia-bergmann': '/images/authors/dr-julia-bergmann.png',
    'stefan-krause': '/images/authors/stefan-krause.png',
    'claudia-hoffmann': '/images/authors/claudia-hoffmann.png',
    'andreas-mueller': '/images/authors/andreas-mueller.png'
};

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

    // Replace Supabase URLs with local paths
    // Pattern: https://tbppogohivsxgiavbnvp.supabase.co/storage/v1/object/public/odoo/NAME.jpg.png
    content = content.replace(
        /https:\/\/tbppogohivsxgiavbnvp\.supabase\.co\/storage\/v1\/object\/public\/odoo\/([a-z-]+)\.jpg\.png/gi,
        (match, name) => {
            const localPath = authorImageMap[name.toLowerCase()];
            if (localPath) {
                console.log(`  Replacing: ${name} -> ${localPath}`);
                return localPath;
            }
            console.log(`  Warning: No mapping for ${name}`);
            return match;
        }
    );

    // Also handle any other Supabase URL patterns
    content = content.replace(
        /https:\/\/tbppogohivsxgiavbnvp\.supabase\.co\/storage\/v1\/object\/public\/odoo\/([a-z-]+)\.(jpg|png|jpeg|webp)/gi,
        (match, name, ext) => {
            const localPath = authorImageMap[name.toLowerCase()];
            if (localPath) {
                console.log(`  Replacing: ${name}.${ext} -> ${localPath}`);
                return localPath;
            }
            console.log(`  Warning: No mapping for ${name}.${ext}`);
            return match;
        }
    );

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
