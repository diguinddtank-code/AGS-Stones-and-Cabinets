// Tells Bing (which ChatGPT search and Copilot use) that pages changed.
// Run once after each deploy: node scripts/indexnow.mjs
const host = 'www.agsstonefabricators.com', key = '120ffd60cf37b2c23dfebf17402dd509';
const proof = await fetch(`https://${host}/${key}.txt`);
if (!proof.ok) throw new Error('Deploy first: the key file is not live yet.');
const xml = await (await fetch(`https://${host}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }) });
console.log(r.status, r.statusText, urlList.length, 'URLs');
