// Builds the two one-line bookmarklets. Writes both into README.md, and the desktop one into install.html.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const path = (f) => new URL(f, import.meta.url);

function bookmarklet(file, limit = Infinity) {
  const source = readFileSync(path(file), 'utf8')
    .replace(/  if \(typeof document === 'undefined'\) \{[\s\S]*?\n  \}\n/, '')   // only used by Node tests
    .replace(/`[^`]*`/g, (css) => css.replace(/\s*\n\s*/g, ''));
  const code = execFileSync('npx', ['--yes', 'terser@5', '--ecma', '2022', '--compress', 'passes=3', '--mangle', '--format', 'ascii_only=true'],
    { input: source, encoding: 'utf8' }).trim().replace(/;$/, '');
  const line = 'javascript:' + code.replace(/%/g, '%25').replace(/#/g, '%23');   // both have a special meaning in an address
  if (line.includes('\n')) throw new Error(`${file} did not minify to one line.`);
  if (line.length >= limit) throw new Error(`${file} is ${line.length} characters; it must stay under ${limit}.`);
  console.log(`${file}: ${line.length} characters`);
  return line;
}
const desktop = bookmarklet('kaiwa-picker.js');
const phone = bookmarklet('kaiwa-mobile.js', 5000);   // Chrome on Android cuts off longer bookmark addresses

let readme = readFileSync(path('README.md'), 'utf8');
for (const [name, line] of [['desktop', desktop], ['phone', phone]]) {
  const block = new RegExp('(<!-- ' + name + ' snippet -->\\n```js\\n).*(\\n```)');
  if (!block.test(readme)) throw new Error(`The ${name} snippet block was not found in README.md.`);
  readme = readme.replace(block, (_, start, end) => start + line + end);
}
writeFileSync(path('README.md'), readme);

const href = desktop.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
writeFileSync(path('install.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Install Kaiwa picker</title>
<style>body{font:16px/1.6 -apple-system,"Hiragino Sans",sans-serif;max-width:620px;margin:8vh auto;padding:0 20px;color:#1c1c28}
a.b{display:inline-block;background:#6558e8;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600;cursor:grab}
kbd{border:1px solid #bbb;border-radius:5px;padding:0 6px;font:inherit;font-size:14px}</style>
<h1>会話 Kaiwa picker</h1>
<ol><li>Show the bookmarks bar: <kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>B</kbd></li>
<li>Drag this button onto it: <a class="b" href="${href}">会話 Kaiwa</a></li>
<li>Open <a href="https://snipsound.com/tools/text-to-speech/?lang=ja#v=st3_ja_M1">SnipSound</a> and click the bookmark.</li>
<li>Choose your dataset (JSON or CSV), pick a set, then press Generate.</li></ol></html>
`);
