const fs = require('fs');
const cheerio = require('cheerio');

const pages = [
  'menu.html',
  'brunch_sale.html',
  'brunch_sucre.html', 
  'hotdrinks.html',
  'colddrinks.html',
  'mocktail.html',
  'petitdejeuner.html'
];

const db = {};

pages.forEach(file => {
  if (!fs.existsSync(file)) return;
  
  const html = fs.readFileSync(file, 'utf8');
  const $ = cheerio.load(html);
  const items = [];
  const key = file.replace('.html', '');

  // Extract: look for elements containing prices
  $('*').each((_, el) => {
    const text = $(el).text();
    const priceMatch = text.match(/(\d+[.,]\d{2})\s*(€|EUR|\$|USD)/i);
    
    if (priceMatch) {
      const price = priceMatch[0].trim();
      const lines = text.split(/\n+/).map(l => l.trim()).filter(l => l && l.length > 2);
      
      // First non-price line = name, rest = description
      const nameLine = lines.find(l => !l.includes(price) && l.length < 50) || '';
      const desc = lines.filter(l => l !== nameLine && !l.includes(price)).join(' ').slice(0, 100);
      
      if (nameLine && nameLine.length > 2) {
        items.push({
          name: nameLine.replace(/[\n\r\t•\-–—]+/g, '').trim(),
          desc: desc.replace(/[\n\r\t]+/g, ' ').trim(),
          price: price
        });
      }
    }
  });

  // Remove duplicates + clean
  const unique = [...new Map(items.map(i => [i.name + i.price, i])).values()]
    .filter(i => i.name.length > 2 && i.name.length < 60);

  if (unique.length > 0) {
    db[key] = unique;
    console.log(`✅ ${key}: ${unique.length} items`);
  }
});

fs.writeFileSync('database.json', JSON.stringify(db, null, 2), 'utf8');
console.log(`\n🎉 Done! Check: cat database.json`);
