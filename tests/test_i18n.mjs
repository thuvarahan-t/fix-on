import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync('assets/portal-i18n.js','utf8');
const {translations,displaySeedText,errorKeys,tamilShort}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const langs=['en','ta','si'];
const keys=Object.keys(translations.en).sort();
for(const lang of langs){
  assert.deepEqual(Object.keys(translations[lang]).sort(),keys,`Dictionary mismatch: ${lang}`);
  for(const key of keys)assert.ok(typeof translations[lang][key]==='string'&&translations[lang][key].trim(),`${lang}: ${key}`);
}
const missing=new Set();
for(const file of ['portal-core.js','portal-customer.js','portal-worker.js','portal-admin.js']){
  const code=fs.readFileSync('assets/'+file,'utf8');
  for(const m of code.matchAll(/\bt\("([^"]+)"\)/g))if(!keys.includes(m[1]))missing.add(m[1]);
}
assert.deepEqual([...missing],[],'Missing literal UI labels');
const rates=Object.values(JSON.parse(fs.readFileSync('backend/demo_rates.json','utf8'))).flat();
for(const r of rates)for(const lang of ['ta','si'])assert.notEqual(displaySeedText(r.name,lang),r.name,`Missing ${lang} service price: ${r.name}`);
assert.equal(displaySeedText('Fictional user-entered message','ta'),'Fictional user-entered message');
const catalog=JSON.parse(fs.readFileSync('backend/catalog.json','utf8'));
for(const c of catalog){assert.ok(tamilShort[c.id]||c.ta);assert.ok(c.si);}
const errors=new Set();
for(const path of ['backend/service.py','backend/server.py'])for(const m of fs.readFileSync(path,'utf8').matchAll(/ApiError\(\d+,\s*"([^"]+)"/g))errors.add(m[1]);
for(const e of errors){assert.ok(errorKeys[e],`Unmapped API error: ${e}`);for(const l of langs)assert.ok(translations[l][errorKeys[e]],`Untranslated API error: ${e} / ${l}`);}
console.log(`PASS: ${keys.length} UI keys × 3 languages, ${rates.length} price items, ${catalog.length} service categories and ${errors.size} API error codes`);
