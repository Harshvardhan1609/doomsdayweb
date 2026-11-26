import fs from 'node:fs';
import path from 'node:path';

const messagesDir = path.resolve(process.cwd(), 'messages');
const en = JSON.parse(fs.readFileSync(path.join(messagesDir, 'en.json'), 'utf8'));
const hi = JSON.parse(fs.readFileSync(path.join(messagesDir, 'hi.json'), 'utf8'));

function flatten(obj, prefix = '') {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, flatten(value, nextKey));
    } else {
      out[nextKey] = String(value ?? '');
    }
  }
  return out;
}

const enFlat = flatten(en);
const hiFlat = flatten(hi);

const missingInHi = [];
const emptyInHi = [];
const extraInHi = [];

for (const key of Object.keys(enFlat)) {
  if (!(key in hiFlat)) {
    missingInHi.push(key);
  } else if (!hiFlat[key].trim()) {
    emptyInHi.push(key);
  }
}

for (const key of Object.keys(hiFlat)) {
  if (!(key in enFlat)) {
    extraInHi.push(key);
  }
}

if (missingInHi.length || emptyInHi.length || extraInHi.length) {
  console.error('i18n parity check failed:');
  if (missingInHi.length) console.error('Missing in hi.json:', missingInHi);
  if (emptyInHi.length) console.error('Empty in hi.json:', emptyInHi);
  if (extraInHi.length) console.error('Extra keys in hi.json:', extraInHi);
  process.exit(1);
}

console.log(`i18n parity OK: ${Object.keys(enFlat).length} keys verified across en.json and hi.json.`);
