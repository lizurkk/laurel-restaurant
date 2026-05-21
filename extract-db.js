const fs = require('fs');
const cheerio = require('cheerio');

const pages = ['petitdejeuner.html','brunch_sale.html','brunch_sucre.html','hotdrinks.html','colddrinks.html','mocktail.html'];
const db = {};

pages.forEach(file => {
  if (!fs.existsSync(file)) return;
  const html = fs.readFileSync(file, 'utf8');
  const $ = cheerio.load(html);
  const items = [];

  // Try common menu selectors first
  const selectors = ['.menu-item','.item','.dish','tr','li[class*="menu"]','div[class*="card"]','ul.menu li'];
  let found = false;

  for (const sel of selectors) {
    const els = $(sel);
    if (els.length > 0) {
      found = true;
      els.each((i, el) => {
        const $el = $(el);
        const name = $el.find('h3,h4,h2,.title,.name,strong').first().text().trim() || $el.text().split('\n')[0].trim();
        const price = $el.text().match(/(\d+[.,]?\d*)\s*(€|\$|USD)/i)?.[0]?.trim() || $el.find('.price,.cost').first().text().trim();
        const desc = $el.find('p,.desc,.description').first().text().trim() || '';
        if (name && name.length > 2) items.push({ name, price: price || '0€', desc });
      });
      break;
    }
  }

  // Fallback: extract text lines + prices
  if (!found) {
    const lines = $('body').text().split('\n').map(l=>l.trim()).filter(l=>l.length>3);
    let cur = '';
    lines.forEach(line => {
      if (/(\d+[.,]?\d*)\s*(€|\$|USD)/i.test(line)) {
        const p = line.match(/(\d+[.,]?\d*)\s*(€|\$|USD)/i)?.[0]?.trim() || 'N/A';
        items.push({ name: cur || line.replace(p,'').trim(), price: p, desc: '' });
        cur = '';
      } else cur = line;
    });
  }

  const key = file.replace('.html','');
  if (items.length > 0) db[key] = items;
});

fs.writeFileSync('database.json', JSON.stringify(db, null, 2));
console.log(`✅ Done! Extracted ${Object.keys(db).length} sections → database.json`);
