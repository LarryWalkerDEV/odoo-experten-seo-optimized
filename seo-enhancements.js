const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

// Configuration
const DOMAIN = 'https://odoo-experten-deutschland.de';

// FAQ content for different page types
const FAQ_CONTENT = {
  'odoo-hosting': [
    {
      question: 'Was kostet Odoo Hosting in Deutschland?',
      answer: 'Odoo Hosting kostet zwischen 20-500€ pro Monat, abhängig von Nutzerzahl, benötigtem Speicherplatz und gewähltem Hosting-Provider. Cloud-Hosting startet bei etwa 20€/Monat für kleine Teams.'
    },
    {
      question: 'Welcher ist der beste Odoo Hosting Provider?',
      answer: 'Die besten Odoo Hosting Provider in Deutschland sind Odoo.sh (offiziell), plusserver, IONOS und Hetzner. Die Wahl hängt von Ihren spezifischen Anforderungen an Performance, Support und DSGVO-Compliance ab.'
    },
    {
      question: 'Kann ich Odoo selbst hosten?',
      answer: 'Ja, Odoo kann auf eigenen Servern gehostet werden. Sie benötigen einen Linux-Server mit mindestens 2GB RAM, PostgreSQL-Datenbank und Python 3.8+. Für Produktivumgebungen empfehlen wir mindestens 4GB RAM.'
    }
  ],
  'odoo-19': [
    {
      question: 'Wann kommt Odoo 19?',
      answer: 'Odoo 19 wurde im Oktober 2024 veröffentlicht. Die neue Version bringt KI-Integration, verbesserte Performance und über 5000 neue Features für alle Geschäftsbereiche.'
    },
    {
      question: 'Was sind die wichtigsten Neuerungen in Odoo 19?',
      answer: 'Odoo 19 bietet KI-gestützte Textgenerierung, 40% schnellere Performance, neue Automatisierungen, verbesserte Mobile Apps und erweiterte Branchenvorlagen speziell für deutsche Unternehmen.'
    },
    {
      question: 'Lohnt sich das Upgrade auf Odoo 19?',
      answer: 'Das Upgrade auf Odoo 19 lohnt sich besonders für Unternehmen, die KI-Features nutzen möchten, Performance-Probleme haben oder die neuen Automatisierungen benötigen. Die Zeitersparnis beträgt durchschnittlich 30%.'
    }
  ],
  'odoo': [
    {
      question: 'Was ist Odoo?',
      answer: 'Odoo ist eine All-in-One Business Software Suite mit über 40 integrierten Anwendungen für CRM, E-Commerce, Buchhaltung, Lagerverwaltung, Projektmanagement und mehr. Über 7 Millionen Nutzer weltweit verwenden Odoo.'
    },
    {
      question: 'Was kostet Odoo?',
      answer: 'Odoo Community ist kostenlos und Open Source. Odoo Enterprise kostet 24€ pro Nutzer/Monat mit allen Apps. Für die erste App zahlen Sie 7,25€ pro Nutzer/Monat.'
    },
    {
      question: 'Für wen eignet sich Odoo?',
      answer: 'Odoo eignet sich für Unternehmen jeder Größe - vom Einzelunternehmer bis zum Konzern. Besonders KMUs profitieren von der integrierten Suite, die teure Einzellösungen ersetzt.'
    }
  ]
};

// Related articles for internal linking
const RELATED_ARTICLES = {
  'odoo-hosting': [
    { title: 'Odoo Cloud vs On-Premise Vergleich', url: '/odoo-hosting/odoo-cloud-vs-on-premise' },
    { title: 'Odoo Hosting Kosten Rechner', url: '/odoo-hosting-rechner' },
    { title: 'DSGVO-konformes Odoo Hosting', url: '/odoo-hosting/hosting-odoo-hosting-deutschland-dsgvo' },
    { title: 'Odoo Backup Strategien', url: '/odoo-hosting/odoo-backup-strategien' }
  ],
  'odoo-19': [
    { title: 'Odoo 19 vs 18 Vergleich', url: '/odoo-19/19-odoo-19-vs-18-vergleich' },
    { title: 'Odoo 19 Migration Guide', url: '/odoo-19/19-odoo-19-upgrade-migration-guide' },
    { title: 'Odoo 19 KI Features', url: '/odoo-19/19-odoo-19-ki-features-business' },
    { title: 'Odoo 19 Kosten & ROI', url: '/odoo-19/19-odoo-19-business-benefits-roi' }
  ],
  'odoo': [
    { title: 'Odoo Implementierung Best Practices', url: '/odoo/odoo-implementation-best-practices' },
    { title: 'Odoo vs SAP Vergleich', url: '/odoo/odoo-vs-sap-vergleich' },
    { title: 'Odoo Module Übersicht', url: '/odoo/odoo-module-uebersicht' },
    { title: 'Odoo Kosten Kalkulator', url: '/odoo/odoo-kosten' }
  ]
};

// Get all HTML files
function getAllHtmlFiles(dir) {
  let results = [];
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory() && !file.startsWith('.') && !['node_modules', 'images', 'css', 'js', 'components', 'templates'].includes(file)) {
      results = results.concat(getAllHtmlFiles(filePath));
    } else if (file.endsWith('.html') && !['404.html', 'rss.html'].includes(file)) {
      results.push(filePath);
    }
  }
  
  return results;
}

// Get breadcrumb path for a file
function getBreadcrumbPath(filePath) {
  const relativePath = path.relative('.', filePath).replace(/\\/g, '/');
  const parts = relativePath.split('/');
  const fileName = parts[parts.length - 1].replace('.html', '');
  
  let breadcrumbs = [{ name: 'Home', url: DOMAIN }];
  
  if (parts.length > 1) {
    const section = parts[0];
    let sectionName = '';
    
    switch(section) {
      case 'odoo':
        sectionName = 'Odoo ERP';
        break;
      case 'odoo-19':
        sectionName = 'Odoo 19';
        break;
      case 'odoo-hosting':
        sectionName = 'Odoo Hosting';
        break;
      default:
        sectionName = section.charAt(0).toUpperCase() + section.slice(1);
    }
    
    if (fileName !== 'index') {
      breadcrumbs.push({ name: sectionName, url: `${DOMAIN}/${section}/` });
    }
  }
  
  if (fileName !== 'index' && !['impressum', 'datenschutz', 'cookie-richtlinien'].includes(fileName)) {
    const pageName = fileName
      .replace(/-/g, ' ')
      .replace(/19 /g, '19: ')
      .replace(/\b\w/g, l => l.toUpperCase());
    breadcrumbs.push({ name: pageName, url: `${DOMAIN}/${relativePath.replace('.html', '')}` });
  }
  
  return breadcrumbs;
}

// Generate breadcrumb schema
function generateBreadcrumbSchema(breadcrumbs) {
  const items = breadcrumbs.map((crumb, index) => ({
    "@type": "ListItem",
    "position": index + 1,
    "name": crumb.name,
    "item": crumb.url
  }));
  
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items
  };
}

// Generate FAQ schema
function generateFAQSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };
}

// Generate Article schema
function generateArticleSchema(title, description, url, dateModified) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": title,
    "description": description,
    "url": url,
    "datePublished": "2024-01-01",
    "dateModified": dateModified,
    "author": {
      "@type": "Organization",
      "name": "Odoo Experten Deutschland"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Odoo Experten Deutschland",
      "logo": {
        "@type": "ImageObject",
        "url": `${DOMAIN}/images/Logo-original.png`
      }
    }
  };
}

// Process a single HTML file
function processHtmlFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const $ = cheerio.load(content);
  
  const relativePath = path.relative('.', filePath).replace(/\\/g, '/');
  const section = relativePath.split('/')[0];
  const fileName = path.basename(filePath, '.html');
  const url = `${DOMAIN}/${relativePath.replace('.html', '')}`;
  
  // Get page title and description
  const title = $('title').text() || 'Odoo Experten Deutschland';
  const description = $('meta[name="description"]').attr('content') || '';
  
  // Add hreflang tags if not present
  if (!$('link[rel="alternate"][hreflang="de"]').length) {
    $('head').append(`  <link rel="alternate" hreflang="de" href="${url}">\n`);
    $('head').append(`  <link rel="alternate" hreflang="x-default" href="${url}">\n`);
  }
  
  // Add additional meta tags
  if (!$('meta[name="geo.region"]').length) {
    $('head').append(`  <meta name="geo.region" content="DE">\n`);
    $('head').append(`  <meta name="geo.placename" content="Deutschland">\n`);
    $('head').append(`  <meta name="language" content="German">\n`);
  }
  
  // Generate and add breadcrumb schema
  const breadcrumbs = getBreadcrumbPath(filePath);
  if (breadcrumbs.length > 1) {
    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbs);
    $('head').append(`  <script type="application/ld+json">\n${JSON.stringify(breadcrumbSchema, null, 2)}\n  </script>\n`);
  }
  
  // Add FAQ schema for relevant pages
  let faqs = [];
  if (section === 'odoo-hosting' && FAQ_CONTENT['odoo-hosting']) {
    faqs = FAQ_CONTENT['odoo-hosting'];
  } else if (section === 'odoo-19' && FAQ_CONTENT['odoo-19']) {
    faqs = FAQ_CONTENT['odoo-19'];
  } else if (section === 'odoo' && FAQ_CONTENT['odoo']) {
    faqs = FAQ_CONTENT['odoo'];
  }
  
  if (faqs.length > 0) {
    const faqSchema = generateFAQSchema(faqs);
    $('head').append(`  <script type="application/ld+json">\n${JSON.stringify(faqSchema, null, 2)}\n  </script>\n`);
  }
  
  // Add Article schema
  const articleSchema = generateArticleSchema(title, description, url, new Date().toISOString().split('T')[0]);
  $('head').append(`  <script type="application/ld+json">\n${JSON.stringify(articleSchema, null, 2)}\n  </script>\n`);
  
  // Add breadcrumb HTML navigation
  if (breadcrumbs.length > 1 && !$('.breadcrumb').length) {
    const breadcrumbHtml = `
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <ol class="breadcrumb-list">
      ${breadcrumbs.map((crumb, index) => 
        index < breadcrumbs.length - 1 
          ? `<li class="breadcrumb-item"><a href="${crumb.url}">${crumb.name}</a></li>`
          : `<li class="breadcrumb-item active" aria-current="page">${crumb.name}</li>`
      ).join('\n      ')}
    </ol>
  </nav>`;
    
    // Find the main content area and prepend breadcrumbs
    const mainContent = $('.container').first();
    if (mainContent.length) {
      mainContent.prepend(breadcrumbHtml);
    }
  }
  
  // Add related articles section if not on index pages
  if (fileName !== 'index' && !['impressum', 'datenschutz', 'cookie-richtlinien'].includes(fileName)) {
    let relatedArticles = [];
    if (section === 'odoo-hosting') {
      relatedArticles = RELATED_ARTICLES['odoo-hosting'];
    } else if (section === 'odoo-19') {
      relatedArticles = RELATED_ARTICLES['odoo-19'];
    } else if (section === 'odoo') {
      relatedArticles = RELATED_ARTICLES['odoo'];
    } else {
      relatedArticles = RELATED_ARTICLES['odoo'] || [];
    }
    
    if (relatedArticles && relatedArticles.length > 0 && !$('.related-articles').length) {
      const relatedHtml = `
  <section class="related-articles">
    <h2>Verwandte Artikel</h2>
    <div class="related-articles-grid">
      ${relatedArticles.map(article => 
        `<a href="${article.url}" class="related-article-card">
        <h3>${article.title}</h3>
        <span class="read-more">Weiterlesen →</span>
      </a>`
      ).join('\n      ')}
    </div>
  </section>`;
      
      // Add before footer or at end of main content
      const mainContent = $('.container').last();
      if (mainContent.length) {
        mainContent.append(relatedHtml);
      }
    }
  }
  
  // Add lazy loading to all images
  $('img').each((i, elem) => {
    const $img = $(elem);
    if (!$img.attr('loading')) {
      $img.attr('loading', 'lazy');
    }
  });
  
  // Add width and height to images to prevent layout shift
  $('img').each((i, elem) => {
    const $img = $(elem);
    if (!$img.attr('width') && $img.attr('src')) {
      // Set default dimensions for known images
      if ($img.attr('src').includes('logo') || $img.attr('src').includes('Logo')) {
        $img.attr('width', '40');
        $img.attr('height', '40');
      }
    }
  });
  
  // Save the modified HTML
  fs.writeFileSync(filePath, $.html());
  
  return {
    file: relativePath,
    breadcrumbs: breadcrumbs.length,
    faqSchema: faqs.length > 0,
    articleSchema: true,
    relatedArticles: (relatedArticles && relatedArticles.length) || 0,
    lazyImages: $('img[loading="lazy"]').length
  };
}

// Add CSS for breadcrumbs and related articles
function addStylesToCSS() {
  const cssFile = path.join('.', 'css', 'styles.css');
  const additionalCSS = `

/* Breadcrumb Navigation */
.breadcrumb {
  padding: 0.75rem 0;
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
}

.breadcrumb-list {
  display: flex;
  flex-wrap: wrap;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 0.5rem;
}

.breadcrumb-item {
  display: flex;
  align-items: center;
}

.breadcrumb-item:not(:last-child)::after {
  content: '/';
  margin-left: 0.5rem;
  color: var(--color-gray-400);
}

.breadcrumb-item a {
  color: var(--color-violet-600);
  text-decoration: none;
  transition: color 0.2s;
}

.breadcrumb-item a:hover {
  color: var(--color-violet-700);
  text-decoration: underline;
}

.breadcrumb-item.active {
  color: var(--color-gray-600);
}

/* Related Articles Section */
.related-articles {
  margin-top: 4rem;
  padding-top: 3rem;
  border-top: 1px solid var(--color-gray-200);
}

.related-articles h2 {
  font-size: 1.875rem;
  font-weight: 700;
  margin-bottom: 1.5rem;
  color: var(--color-gray-900);
}

.related-articles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.related-article-card {
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  background: white;
  border: 1px solid var(--color-gray-200);
  border-radius: 0.5rem;
  text-decoration: none;
  transition: all 0.2s;
}

.related-article-card:hover {
  border-color: var(--color-violet-300);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.related-article-card h3 {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-gray-900);
  margin: 0 0 0.5rem 0;
}

.related-article-card .read-more {
  color: var(--color-violet-600);
  font-size: 0.875rem;
  font-weight: 500;
  margin-top: auto;
}

/* FAQ Schema Content (hidden, for SEO only) */
.faq-schema-content {
  display: none;
}
`;

  if (fs.existsSync(cssFile)) {
    const currentCSS = fs.readFileSync(cssFile, 'utf8');
    if (!currentCSS.includes('breadcrumb-list')) {
      fs.appendFileSync(cssFile, additionalCSS);
      console.log('✅ Added breadcrumb and related articles CSS');
    }
  }
}

// Main function
async function enhanceAllPages() {
  console.log('🚀 Starting SEO enhancements for all pages...\n');
  
  // First, ensure we have cheerio installed
  try {
    require('cheerio');
  } catch (e) {
    console.log('📦 Installing cheerio...');
    require('child_process').execSync('npm install cheerio', { stdio: 'inherit' });
  }
  
  // Add CSS styles
  addStylesToCSS();
  
  // Get all HTML files
  const htmlFiles = getAllHtmlFiles('.');
  console.log(`📁 Found ${htmlFiles.length} HTML files to process\n`);
  
  const results = [];
  
  // Process each file
  for (const file of htmlFiles) {
    try {
      const result = processHtmlFile(file);
      results.push(result);
      console.log(`✅ Processed: ${result.file}`);
      console.log(`   - Breadcrumbs: ${result.breadcrumbs} levels`);
      console.log(`   - FAQ Schema: ${result.faqSchema ? 'Yes' : 'No'}`);
      console.log(`   - Article Schema: Yes`);
      console.log(`   - Related Articles: ${result.relatedArticles}`);
      console.log(`   - Lazy Images: ${result.lazyImages}`);
    } catch (error) {
      console.error(`❌ Error processing ${file}: ${error.message}`);
    }
  }
  
  // Summary
  console.log('\n📊 Enhancement Summary:');
  console.log(`   Total files processed: ${results.length}`);
  console.log(`   Files with FAQ schema: ${results.filter(r => r.faqSchema).length}`);
  console.log(`   Files with breadcrumbs: ${results.filter(r => r.breadcrumbs > 1).length}`);
  console.log(`   Files with related articles: ${results.filter(r => r.relatedArticles > 0).length}`);
  
  // Save report
  const report = {
    timestamp: new Date().toISOString(),
    filesProcessed: results.length,
    enhancements: {
      breadcrumbs: results.filter(r => r.breadcrumbs > 1).length,
      faqSchema: results.filter(r => r.faqSchema).length,
      articleSchema: results.length,
      relatedArticles: results.filter(r => r.relatedArticles > 0).length,
      lazyLoading: results.reduce((sum, r) => sum + r.lazyImages, 0)
    },
    files: results
  };
  
  fs.writeFileSync('seo-enhancement-report.json', JSON.stringify(report, null, 2));
  console.log('\n📝 Full report saved to seo-enhancement-report.json');
  console.log('\n✅ SEO enhancements complete! Test locally before deploying.');
}

// Run if called directly
if (require.main === module) {
  enhanceAllPages().catch(console.error);
}

module.exports = { enhanceAllPages };