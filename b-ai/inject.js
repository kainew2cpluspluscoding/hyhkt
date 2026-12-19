// Run: node b-ai/inject.js
// Puts b-ai/ai-region.js into index.html, inside B's own region only.
//  - First run: replaces A's "@owner B: ai (placeholder ...)" comment block.
//  - Later runs: replaces everything between "/* @owner B: ai */" and "/* @end owner B: ai */".
// Keeps the file's BOM and line endings. Touches nothing outside B's region.
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8'); // a BOM, if any, stays as the first character
const eol = html.includes('\r\n') ? '\r\n' : '\n';

let region = fs.readFileSync(path.join(__dirname, 'ai-region.js'), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
if (/<\/script/i.test(region)) throw new Error('ai-region.js must not contain "</script"');
if (!region.startsWith('/* @owner B: ai */') || !region.endsWith('/* @end owner B: ai */')) {
  throw new Error('ai-region.js must start with "/* @owner B: ai */" and end with "/* @end owner B: ai */"');
}
const indent = '    ';
const block = region.split('\n').map(l => (l ? indent + l : l)).join(eol);

const existing = /[ \t]*\/\* @owner B: ai \*\/[\s\S]*?\/\* @end owner B: ai \*\//;
const placeholder = /[ \t]*\/\* =+\s*\r?\n[ \t]*@owner B: ai[^\r\n]*placeholder[^\r\n]*\r?\n[ \t]*=+ \*\//;

let out, how;
if (existing.test(html)) { out = html.replace(existing, () => block); how = 'refreshed existing B region'; }
else if (placeholder.test(html)) { out = html.replace(placeholder, () => block); how = 'replaced A\'s placeholder'; }
else throw new Error('Could not find B\'s region or placeholder in index.html');

fs.writeFileSync(htmlPath, out, 'utf8');
console.log('OK: ' + how + ' (' + region.split('\n').length + ' lines, EOL ' + (eol === '\r\n' ? 'CRLF' : 'LF') + ')');
