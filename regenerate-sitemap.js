const fs = require('fs');
const path = require('path');

// Configuration
const DOMAIN = 'https://odoo-experten-deutschland.de';
const EXCLUDE_FILES = ['404.html', 'rss.html', 'css-loading-snippet.html', 'logo-component.html'];
const EXCLUDE_DIRS = ['components', 'templates', 'css', 'js', 'images'];

// Priority mapping for different sections
const PRIORITY_MAP = {
  'index.html': '1.0',
  'odoo-hosting-rechner.html': '0.9',
  'impressum.html': '0.3',
  'datenschutz.html': '0.3',
  'cookie-richtlinien.html': '0.3',
  '/odoo/index.html': '0.9',
  '/odoo-19/index.html': '0.9',
  '/odoo-hosting/index.html': '0.9'
};

// Get all HTML files recursively
function getAllHtmlFiles(dir, baseDir = dir) {
  let results = [];
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      const dirName = path.basename(filePath);
      if (!EXCLUDE_DIRS.includes(dirName)) {
        results = results.concat(getAllHtmlFiles(filePath, baseDir));
      }
    } else if (file.endsWith('.html') && !EXCLUDE_FILES.includes(file)) {
      const relativePath = path.relative(baseDir, filePath).replace(/\\/g, '/');
      results.push(relativePath);
    }
  }
  
  return results;
}

// Get priority for a URL
function getPriority(url) {
  // Check exact matches first
  for (const [pattern, priority] of Object.entries(PRIORITY_MAP)) {
    if (url.endsWith(pattern)) {
      return priority;
    }
  }
  
  // Section-based priorities
  if (url.includes('/odoo-19/')) return '0.8';
  if (url.includes('/odoo-hosting/')) return '0.8';
  if (url.includes('/odoo/')) return '0.8';
  
  return '0.7';
}

// Get change frequency based on content type
function getChangeFreq(url) {
  if (url === '' || url.includes('index.html')) return 'weekly';
  if (url.includes('impressum') || url.includes('datenschutz')) return 'yearly';
  if (url.includes('odoo-19')) return 'monthly';
  return 'monthly';
}

// Generate sitemap
function generateSitemap() {
  console.log('🔍 Scanning for HTML files...');
  const htmlFiles = getAllHtmlFiles('.');
  console.log(`📁 Found ${htmlFiles.length} HTML files`);
  
  // Sort files for consistent output
  htmlFiles.sort();
  
  // Create sitemap XML
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
  xml += '        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n';
  xml += '        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9\n';
  xml += '        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n';
  
  // Fixed date for sitemap (avoid future dates)
  const LASTMOD_DATE = '2025-01-25';

  // Add homepage first
  xml += '  <url>\n';
  xml += `    <loc>${DOMAIN}/</loc>\n`;
  xml += `    <lastmod>${LASTMOD_DATE}</lastmod>\n`;
  xml += '    <changefreq>weekly</changefreq>\n';
  xml += '    <priority>1.0</priority>\n';
  xml += '  </url>\n';
  
  // Add all HTML files
  for (const file of htmlFiles) {
    // Skip index.html in root (already added as /)
    if (file === 'index.html') continue;
    
    // Create clean URL (remove .html for Vercel cleanUrls)
    let url = file.replace(/\.html$/, '');
    
    // Handle index.html files in subdirectories
    if (url.endsWith('/index')) {
      url = url.replace('/index', '/');
    }
    
    xml += '  <url>\n';
    xml += `    <loc>${DOMAIN}/${url}</loc>\n`;
    xml += `    <lastmod>${LASTMOD_DATE}</lastmod>\n`;
    xml += `    <changefreq>${getChangeFreq(file)}</changefreq>\n`;
    xml += `    <priority>${getPriority(file)}</priority>\n`;
    xml += '  </url>\n';
  }
  
  xml += '</urlset>';
  
  // Write sitemap
  fs.writeFileSync('sitemap.xml', xml);
  console.log('✅ Sitemap generated successfully!');
  console.log(`📊 Total URLs in sitemap: ${htmlFiles.length}`);
  
  // Create a summary
  const summary = {
    totalPages: htmlFiles.length,
    sections: {
      'odoo': htmlFiles.filter(f => f.startsWith('odoo/')).length,
      'odoo-19': htmlFiles.filter(f => f.startsWith('odoo-19/')).length,
      'odoo-hosting': htmlFiles.filter(f => f.startsWith('odoo-hosting/')).length,
      'root': htmlFiles.filter(f => !f.includes('/')).length
    },
    generated: new Date().toISOString()
  };
  
  fs.writeFileSync('sitemap-summary.json', JSON.stringify(summary, null, 2));
  console.log('📝 Summary saved to sitemap-summary.json');
  
  return summary;
}

// Run the generator
if (require.main === module) {
  const summary = generateSitemap();
  console.log('\n📊 Summary:');
  console.log(`   Root pages: ${summary.sections.root}`);
  console.log(`   /odoo/ pages: ${summary.sections.odoo}`);
  console.log(`   /odoo-19/ pages: ${summary.sections['odoo-19']}`);
  console.log(`   /odoo-hosting/ pages: ${summary.sections['odoo-hosting']}`);
  console.log(`   Total: ${summary.totalPages} pages`);
}