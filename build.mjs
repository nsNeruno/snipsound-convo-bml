// Turns kaiwa-picker.js into an install page with a draggable bookmarklet.
import { readFileSync, writeFileSync } from 'node:fs';
const here = (f) => new URL(f, import.meta.url);
const href = 'javascript:' + encodeURIComponent('void ' + readFileSync(here('kaiwa-picker.js'), 'utf8').replace(/^(\/\/.*\n)+/, ''));
writeFileSync(here('install.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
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
console.log('install.html written, bookmarklet is ' + href.length + ' characters');
