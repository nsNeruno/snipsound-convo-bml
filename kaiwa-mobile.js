// Compact phone version of the picker. It must stay under 5,000 characters once minified, because
// Chrome on Android cuts off longer bookmark addresses. Same dataset rules as kaiwa-picker.js.
// Avoid "%" and "#" in this file: both have a special meaning inside a bookmark address.
(() => {
  const VOICES = { Q: 'st3_ja_M1', A: 'st3_ja_M4' };

  function parseCsv(text) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const [head, ...body] = rows.filter((r) => r.some(Boolean));
    return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
  }
  function parseDataset(text) {
    text = text.replace(/^\uFEFF/, '');
    const items = /^\s*\[/.test(text) ? JSON.parse(text) : parseCsv(text);
    if (!items.length || items.some((i) => !i.id || !i.question || !i.answer_summary)) throw Error('Not a valid dataset file.');
    return items.filter((i) => !i.parent_id).map((main) => [main, ...items.filter((i) => i.parent_id === main.id)]);
  }
  const yes = (v) => String(v).toLowerCase() === 'true';
  // One row per question. Follow-ups use the short answer; answers with unfilled blanks start unticked.
  const rowsFor = (set, long) => set.map((item, n) => {
    const answer = !n && long && item.answer_detailed || item.answer_summary;
    const blank = /\uff3b[^\uff3d]*\uff3d/.test(answer) || yes(item.is_template) && /\uff08[^\uff09]*\uff09/.test(answer);
    const fits = !n || item.after_variant === 'any' || item.after_variant === (long ? 'detailed' : 'summary');
    return { item, answer, blank, on: fits && !blank };
  });
  const toScript = (rows) => rows.flatMap((r) => ['Q: ' + r.item.question, 'A: ' + r.answer])
    .map((line) => line.replace(/\s*\n\s*/g, ' ').trim()).join('\n');

  if (typeof document === 'undefined') {
    module.exports = { parseDataset, rowsFor, toScript };
    return;
  }

  const byId = (id) => document.getElementById(id);
  if (location.hostname !== 'snipsound.com' || !location.pathname.startsWith('/tools/text-to-speech')) {
    location.href = 'https://snipsound.com/tools/text-to-speech/?lang=ja';
    return;
  }
  if (byId('kaiwa-picker')) { byId('kaiwa-picker').remove(); return; }

  const el = (tag, props, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let sets, rows = [];
  const status = el('p', { role: 'status', textContent: 'Choose your CSV or JSON dataset.' });
  const say = (text) => { status.textContent = text; };
  const guard = (fn) => async () => { try { await fn(); } catch (e) { say('\u26a0 ' + e.message); } };

  const list = el('div', { className: 'l' });
  const draw = () => {
    const set = sets[menu.selectedIndex], hasLong = !!set[0].answer_detailed;
    length.disabled = !hasLong;
    rows = rowsFor(set, hasLong && length.selectedIndex);
    list.replaceChildren(...rows.map((r) => el('label', {},
      el('input', { type: 'checkbox', checked: r.on, onchange: (e) => { r.on = e.target.checked; } }),
      el('b', { textContent: r.item.question }), el('br', {}), r.answer,
      el('i', { textContent: (r.blank ? ' \u270e Has blanks to fill in.' : '') + (yes(r.item.review_required) && r.item.notes ? ' \u26a0 ' + r.item.notes : '') }))));
  };
  const menu = el('select', { ariaLabel: 'Question set', onchange: draw });
  const length = el('select', { ariaLabel: 'Answer length', onchange: draw }, el('option', { textContent: 'Summary answer' }), el('option', { textContent: 'Detailed answer' }));
  const file = el('input', { type: 'file', accept: '.json,.csv', ariaLabel: 'Dataset file', onchange: guard(async () => {
    sets = parseDataset(await file.files[0].text());
    menu.replaceChildren(...sets.map(([m]) => el('option', { textContent: m.id + ' \u00b7 ' + m.topic })));
    form.hidden = false;
    draw();
    say(sets.length + ' sets loaded.');
  }) });

  const go = el('button', { textContent: 'Generate', onclick: guard(async () => {
    const conv = window.__ttsConv, box = byId('cvScript'), start = byId('go'), chosen = rows.filter((r) => r.on), total = chosen.length * 2;
    if (!conv?.cast || !box || !start) throw Error('Conversation mode was not found. The site may have changed.');
    if (conv.running) throw Error('SnipSound is still generating.');
    if (!total) throw Error('Tick at least one question.');
    if (!conv.conv) conv.setMode('conv');
    box.value = toScript(chosen);
    box.dispatchEvent(new Event('input', { bubbles: true }));
    conv.render();
    Object.assign(conv.cast, VOICES);
    conv.render();
    form.hidden = true;
    try {
      for (let n = 0; start.disabled && n < 150; n++) await sleep(100);
      start.click();
      for (let n = 0; !conv.running; await sleep(50)) {
        if (byId('dlconf')) { n = 0; say('Answer the setup prompt on the page.'); }
        else if (++n > 100) throw Error('Generation did not start.');
      }
      for (; conv.running; await sleep(300)) say('Generating line ' + Math.min(conv.raws.length + 1, total) + ' of ' + total);
      if (conv.raws.length < total) throw Error('Stopped after ' + conv.raws.length + ' of ' + total + ' lines.');
      say('Done, ' + total + ' lines. Use the player on the page.');
    } finally { form.hidden = false; }
  }) });
  const form = el('div', { hidden: true }, menu, length, list, go);
  const host = el('div', { id: 'kaiwa-picker', className: 'ph-no-capture' });
  host.attachShadow({ mode: 'open' }).append(
    el('style', { textContent: ':host{all:initial;position:fixed;inset:8px 8px auto;z-index:2147483000;padding:12px!important;border-radius:14px;background:rgb(20 20 31);color:white;font:14px/1.5 sans-serif;box-shadow:0 8px 40px black;color-scheme:dark}'
      + 'select,button,input[type=file]{display:block;width:calc(100vw - 40px);min-height:44px;margin:0 0 8px;font-size:16px}button{border:0;border-radius:8px;background:rgb(101 88 232);color:white}'
      + 'header{display:flex}header b{flex:1}header button{width:44px;background:none}.l{max-height:40vh;overflow:auto}label{display:block;padding:8px 0}i{color:orange}p{margin:0}[hidden]{display:none}' }),
    el('header', {}, el('b', { textContent: 'Conversation picker' }), el('button', { textContent: '\u2715', ariaLabel: 'Close', onclick: () => host.remove() })),
    file, form, status);
  document.body.append(host);
})();
