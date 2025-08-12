const fs = require('fs');
const path = require('path');

// Configuration
const OLD_LOGO_URL = 'https://tbppogohivsxgiavbnvp.supabase.co/storage/v1/object/public/odoo/Logo.png';
const NEW_LOGO_URL = 'https://odoo-experten-deutschland.de/images/Logo-original.png';

// Get all HTML files recursively
function getAllHtmlFiles(dir) {
  let results = [];
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
      results = results.concat(getAllHtmlFiles(filePath));
    } else if (file.endsWith('.html')) {
      results.push(filePath);
    }
  }
  
  return results;
}

// Fix logo URLs in files
function fixLogoUrls() {
  console.log('🔍 Scanning for HTML files with external logo references...');
  const htmlFiles = getAllHtmlFiles('.');
  
  let filesFixed = 0;
  let totalReplacements = 0;
  
  for (const file of htmlFiles) {
    let content = fs.readFileSync(file, 'utf8');
    let originalContent = content;
    
    // Replace old Supabase logo URL with local logo
    const replacements = (content.match(new RegExp(OLD_LOGO_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
    
    if (replacements > 0) {
      content = content.replace(new RegExp(OLD_LOGO_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), NEW_LOGO_URL);
      
      // Also fix any OG image tags that might point to wrong logo
      content = content.replace(
        /<meta property="og:image" content="\/images\/optimized\/logo-180x180\.png">/g,
        '<meta property="og:image" content="https://odoo-experten-deutschland.de/images/Logo-original.png">'
      );
      
      // Fix Twitter image tags
      content = content.replace(
        /<meta property="twitter:image" content="\/images\/optimized\/logo-180x180\.png">/g,
        '<meta property="twitter:image" content="https://odoo-experten-deutschland.de/images/Logo-original.png">'
      );
      
      fs.writeFileSync(file, content);
      filesFixed++;
      totalReplacements += replacements;
      console.log(`✅ Fixed ${replacements} references in ${path.relative('.', file)}`);
    }
  }
  
  console.log(`\n📊 Summary:`);
  console.log(`   Files scanned: ${htmlFiles.length}`);
  console.log(`   Files fixed: ${filesFixed}`);
  console.log(`   Total replacements: ${totalReplacements}`);
  
  // Create a report
  const report = {
    timestamp: new Date().toISOString(),
    filesScanned: htmlFiles.length,
    filesFixed: filesFixed,
    totalReplacements: totalReplacements,
    oldUrl: OLD_LOGO_URL,
    newUrl: NEW_LOGO_URL
  };
  
  fs.writeFileSync('logo-fix-report.json', JSON.stringify(report, null, 2));
  console.log(`\n📝 Report saved to logo-fix-report.json`);
}

// Run the fix
if (require.main === module) {
  fixLogoUrls();
}