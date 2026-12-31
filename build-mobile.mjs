// Minifies kaiwa-mobile.js into the one-line phone snippet and writes it into README.md.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const path = (f) => new URL(f, import.meta.url);
const LIMIT = 5000;   // Chrome on Android cuts off longer bookmark addresses
const source = readFileSync(path('kaiwa-mobile.js'), 'utf8')
  .replace(/  if \(typeof document === 'undefined'\) \{[\s\S]*?\n  \}\n/, '');   // only used by Node tests
const code = execFileSync('npx', ['--yes', 'terser@5', '--ecma', '2022', '--compress', 'passes=3', '--mangle', '--format', 'ascii_only=true'],
  { input: source, encoding: 'utf8' }).trim().replace(/;$/, '');
const snippet = 'javascript:' + code;
if (snippet.length >= LIMIT) throw new Error(`The snippet is ${snippet.length} characters; it must stay under ${LIMIT}.`);
if (/[%#\n]/.test(snippet)) throw new Error('The snippet contains %, # or a line break, which a bookmark address would change.');
const block = /(<!-- phone snippet -->\n```js\n).*(\n```)/;
const readme = readFileSync(path('README.md'), 'utf8');
if (!block.test(readme)) throw new Error('The phone snippet block was not found in README.md.');
writeFileSync(path('README.md'), readme.replace(block, (_, start, end) => start + snippet + end));
console.log(`README.md updated, phone snippet is ${snippet.length} of ${LIMIT} characters`);
