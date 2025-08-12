const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

// Counter for tracking
let filesProcessed = 0;
let filesFixed = 0;

// Function to process HTML files
function processHtmlFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const $ = cheerio.load(content, { decodeEntities: false });
    
    let hasChanges = false;
    
    // Remove duplicate schema scripts
    const schemaScripts = $('script[type="application/ld+json"]');
    const seenSchemas = new Set();
    
    schemaScripts.each((i, elem) => {
        const scriptContent = $(elem).html();
        if (scriptContent) {
            try {
                const parsed = JSON.parse(scriptContent);
                const schemaType = parsed['@type'];
                const schemaKey = `${schemaType}-${JSON.stringify(parsed).substring(0, 100)}`;
                
                if (seenSchemas.has(schemaKey)) {
                    // Remove duplicate
                    $(elem).remove();
                    hasChanges = true;
                    console.log(`  Removed duplicate ${schemaType} schema from ${path.basename(filePath)}`);
                } else {
                    seenSchemas.add(schemaKey);
                }
            } catch (e) {
                console.error(`  Error parsing schema in ${filePath}:`, e.message);
            }
        }
    });
    
    // Remove duplicate breadcrumb navigation
    const breadcrumbs = $('.breadcrumb');
    if (breadcrumbs.length > 1) {
        breadcrumbs.slice(1).remove();
        hasChanges = true;
        console.log(`  Removed duplicate breadcrumb navigation from ${path.basename(filePath)}`);
    }
    
    // Remove duplicate related articles sections
    const relatedSections = $('.related-articles');
    if (relatedSections.length > 1) {
        relatedSections.slice(1).remove();
        hasChanges = true;
        console.log(`  Removed duplicate related articles from ${path.basename(filePath)}`);
    }
    
    // Fix images without lazy loading
    $('img').each((i, elem) => {
        if (!$(elem).attr('loading')) {
            $(elem).attr('loading', 'lazy');
            hasChanges = true;
        }
    });
    
    if (hasChanges) {
        fs.writeFileSync(filePath, $.html());
        filesFixed++;
        console.log(`✓ Fixed ${path.basename(filePath)}`);
    }
    
    filesProcessed++;
}

// Function to walk through directories
function walkDirectory(dir) {
    const files = fs.readdirSync(dir);
    
    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
            walkDirectory(filePath);
        } else if (stat.isFile() && file.endsWith('.html')) {
            processHtmlFile(filePath);
        }
    });
}

console.log('Starting to fix duplicate schemas and clean up HTML files...\n');

// Process root directory HTML files
const rootFiles = fs.readdirSync('.').filter(f => f.endsWith('.html'));
rootFiles.forEach(file => {
    processHtmlFile(path.join('.', file));
});

// Process subdirectories
const directories = ['odoo', 'odoo-19', 'odoo-hosting'];
directories.forEach(dir => {
    if (fs.existsSync(dir)) {
        console.log(`\nProcessing ${dir} directory...`);
        walkDirectory(dir);
    }
});

console.log('\n' + '='.repeat(50));
console.log(`Total files processed: ${filesProcessed}`);
console.log(`Files fixed: ${filesFixed}`);
console.log('='.repeat(50));

// Generate report
const report = {
    timestamp: new Date().toISOString(),
    filesProcessed,
    filesFixed,
    status: 'completed'
};

fs.writeFileSync('cleanup-report.json', JSON.stringify(report, null, 2));
console.log('\nCleanup report saved to cleanup-report.json');