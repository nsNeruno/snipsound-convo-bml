// Kaiwa picker: choose a question/answer set from the interview dataset and load it into
// SnipSound's Conversation mode. Runs as a bookmarklet on snipsound.com/tools/text-to-speech/.
(() => {
  const VOICES = { Q: 'st3_ja_M1', A: 'st3_ja_M4' };
  const PAGE = 'https://snipsound.com/tools/text-to-speech/?lang=ja#v=' + VOICES.Q;
  const HOST_ID = 'kaiwa-picker';

  // ---- dataset -------------------------------------------------------------------------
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
    return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  }

  function parseDataset(text) {
    text = text.replace(/^\uFEFF/, '');
    const raw = /^\s*\[/.test(text) ? JSON.parse(text) : parseCsv(text);
    const items = raw.map((r) => ({
      id: r.id,
      parent: r.parent_id || null,
      topic: r.topic,
      variant: r.after_variant || null,
      question: r.question,
      summary: r.answer_summary || null,
      detailed: r.answer_detailed || null,
      template: String(r.is_template).toLowerCase() === 'true',
      review: String(r.review_required).toLowerCase() === 'true',
      notes: r.notes || null,
    }));
    if (!items.length || items.some((i) => !i.id || !i.question || !i.summary)) {
      throw new Error('This file does not look like the interview dataset.');
    }
    return items.filter((i) => !i.parent)
      .map((main) => ({ main, followUps: items.filter((i) => i.parent === main.id) }));
  }

  // Unfilled blanks such as ［実際の勉強方法］ would be read aloud, so they are flagged.
  const hasBlank = (item, answer) =>
    /［[^］]*］/.test(answer) || (item.template && /（[^）]*）/.test(answer));

  // The rows offered for a set. `on` is the default tick.
  function rowsFor(set, variant) {
    const row = (item, answer, on) => {
      const blank = hasBlank(item, answer);
      return { item, answer, blank, on: on && !blank };
    };
    return [
      row(set.main, set.main[variant] || set.main.summary, true),
      ...set.followUps.map((f) => row(f, f.summary, f.variant === 'any' || f.variant === variant)),
    ];
  }

  // SnipSound's script format: one "Name: text" line per turn, names starting with A-Z.
  const toScript = (rows) => rows
    .flatMap((r) => [['Q', r.item.question], ['A', r.answer]])
    .map(([who, text]) => who + ': ' + text.replace(/\s*\n\s*/g, ' ').trim())
    .join('\n');

  if (typeof document === 'undefined') {
    module.exports = { parseCsv, parseDataset, rowsFor, toScript };
    return;
  }

  // ---- start ---------------------------------------------------------------------------
  if (location.hostname !== 'snipsound.com' || !location.pathname.startsWith('/tools/text-to-speech')) {
    location.href = PAGE;
    return;
  }
  const open = document.getElementById(HOST_ID);
  if (open) { open.remove(); return; }

  // ---- SnipSound -----------------------------------------------------------------------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(test, ms) {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (test()) return true;
    return false;
  }
  function site() {
    const conv = window.__ttsConv, box = document.getElementById('cvScript'), go = document.getElementById('go');
    if (!conv || !conv.cast || !box || !go) {
      throw new Error('SnipSound’s Conversation mode was not found. The site may have changed.');
    }
    if (conv.running) throw new Error('SnipSound is still generating. Wait for it to finish or press Stop.');
    return { conv, box, go };
  }
  function fill(rows) {
    const { conv, box } = site();
    if (!conv.conv) conv.setMode('conv');
    box.value = toScript(rows);
    box.dispatchEvent(new Event('input', { bubbles: true }));
    conv.render();                       // registers the speakers Q and A
    Object.assign(conv.cast, VOICES);
    conv.render();                       // paints their voices
  }
  async function generate(rows, say) {
    fill(rows);
    const { conv, go } = site();
    const total = rows.length * 2;
    if (!await until(() => !go.disabled, 15000)) throw new Error('SnipSound’s Generate button stayed disabled.');
    go.click();
    say('Starting…');
    for (let quiet = 0; !conv.running; await sleep(50)) {
      if (document.getElementById('dlconf')) { quiet = 0; say('Answer SnipSound’s first-time setup prompt to continue.'); }
      else if (++quiet > 100) throw new Error('Generation did not start.');
    }
    while (conv.running) { say('Generating line ' + Math.min(conv.raws.length + 1, total) + ' of ' + total + '…'); await sleep(300); }
    if (conv.raws.length < total) throw new Error('Stopped after ' + conv.raws.length + ' of ' + total + ' lines.');
    say('Done, ' + total + ' lines. Use SnipSound’s player and Download button.');
  }

  // ---- remember the chosen file (the file handle only, never its contents) ---------------
  const db = (mode, run) => new Promise((resolve, reject) => {
    const req = indexedDB.open(HOST_ID, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const op = run(req.result.transaction('kv', mode).objectStore('kv'));
      op.onsuccess = () => { resolve(op.result); req.result.close(); };
      op.onerror = () => { reject(op.error); req.result.close(); };
    };
  });
  const loadHandle = () => db('readonly', (s) => s.get('file')).catch(() => null);
  const saveHandle = (h) => db('readwrite', (s) => s.put(h, 'file')).catch(() => {});

  // ---- panel ---------------------------------------------------------------------------
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids.filter((k) => k != null));
    return n;
  };
  const host = el('div', { id: HOST_ID, className: 'ph-no-capture' });  // keep out of session recordings
  const root = host.attachShadow({ mode: 'open' });
  root.append(el('style', { textContent: `
    :host{all:initial;position:fixed;top:84px;right:16px;z-index:2147483000;width:400px;max-width:calc(100vw - 32px)}
    *{box-sizing:border-box;font-family:Inter,-apple-system,"Hiragino Sans",sans-serif}
    .p{background:#14141f;color:#f0f0f5;border:1px solid #3a3a52;border-radius:14px;box-shadow:0 16px 48px #000a;overflow:hidden;font-size:13px;line-height:1.5}
    header{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#1e1e2e}
    header b{flex:1;font-size:14px}
    button,select{font-size:13px;color:inherit;background:#26263a;border:1px solid #3a3a52;border-radius:8px;padding:7px 10px;cursor:pointer}
    button:hover:not(:disabled){border-color:#7c6fff} button:disabled{opacity:.45;cursor:default}
    :focus-visible{outline:2px solid #9184ff;outline-offset:1px}
    .go{background:#6558e8;border-color:#6558e8;font-weight:600}
    main{padding:12px;display:grid;gap:10px} .r{display:flex;gap:8px;align-items:center} .r>.g{flex:1;min-width:0}
    .seg button[aria-pressed=true]{background:#6558e8;border-color:#6558e8}
    .list{max-height:min(46vh,420px);overflow:auto;display:grid;gap:6px}
    label.i{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;padding:8px;border:1px solid #2c2c40;border-radius:8px;cursor:pointer}
    label.i:has(:checked){border-color:#7c6fff;background:#1b1a30}
    .q{font-weight:600} .a{grid-column:2;color:#b4b4c8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .n{grid-column:2;color:#ffc46b;font-size:12px} .dim{color:#a0a0b8;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    footer{padding:8px 12px;border-top:1px solid #2c2c40;color:#b4b4c8;font-size:12px} footer.e{color:#ff9b9b}
    main,main>div,.list{grid-template-columns:minmax(0,1fr)}
    @media (max-width:600px){
      :host{top:8px;right:8px;width:calc(100vw - 16px);max-width:none}
      button,select{min-height:44px;min-width:44px} select{font-size:16px}
      .list{max-height:max(120px,calc(100dvh - 360px))}
    }
    .min main{display:none} [hidden]{display:none!important}` }));

  const state = { sets: null, index: 0, variant: 'summary', rows: [], handle: null, file: '', busy: false };
  const status = el('footer', { role: 'status' });
  const say = (text, error = false) => { status.textContent = text; status.className = error ? 'e' : ''; };
  const guard = (fn) => async (...a) => {
    try { await fn(...a); } catch (e) { if (e.name !== 'AbortError') say(e.message, true); }
  };

  const minBtn = el('button', { textContent: '–', title: 'Minimise', onclick: () => minimise(!panel.classList.contains('min')) });
  const minimise = (on) => { panel.classList.toggle('min', on); minBtn.textContent = on ? '+' : '–'; minBtn.title = on ? 'Expand' : 'Minimise'; };
  const fileName = el('span', { className: 'dim g', textContent: 'CSV or JSON dataset' });
  const input = el('input', { type: 'file', accept: '.json,.csv', hidden: true,
    onchange: guard(async () => { if (input.files[0]) await useFile(input.files[0]); input.value = ''; }) });
  const openBtn = el('button', { textContent: 'Open dataset…', onclick: guard(pick) });
  const picker = el('select', { className: 'g', ariaLabel: 'Question set', onchange: () => { state.index = picker.selectedIndex; draw(); } });
  const step = (d) => () => { state.index = (state.index + d + state.sets.length) % state.sets.length; draw(); };
  const segBtn = (v, text) => el('button', { textContent: text, onclick: () => { state.variant = v; draw(); } });
  const seg = { summary: segBtn('summary', 'Summary answer'), detailed: segBtn('detailed', 'Detailed answer') };
  const list = el('div', { className: 'list' });
  const fillBtn = el('button', { textContent: 'Fill in only', onclick: guard(() => { fill(chosen()); say('Filled in. Press “Generate the conversation” when ready.'); }) });
  const goBtn = el('button', { className: 'go g', onclick: guard(async () => {
    state.busy = true; buttons(); minimise(true);
    try { await generate(chosen(), say); } finally { state.busy = false; buttons(); }
  }) });
  const body = el('div', { hidden: true, style: 'display:grid;gap:10px' },
    el('div', { className: 'r' }, el('button', { textContent: '‹', title: 'Previous set', onclick: step(-1) }), picker,
      el('button', { textContent: '›', title: 'Next set', onclick: step(1) })),
    el('div', { className: 'r seg' }, seg.summary, seg.detailed), list,
    el('div', { className: 'r' }, fillBtn, goBtn));
  const panel = el('div', { className: 'p', role: 'region', ariaLabel: 'Kaiwa picker' },
    el('header', {}, el('b', { textContent: '会話 Kaiwa picker' }), minBtn,
      el('button', { textContent: '✕', title: 'Close', onclick: () => host.remove() })),
    el('main', {}, el('div', { className: 'r' }, openBtn, fileName, input), body), status);
  root.append(panel);
  document.body.append(host);

  const chosen = () => state.rows.filter((r) => r.on);
  function buttons() {
    const n = chosen().length;
    fillBtn.disabled = goBtn.disabled = !n || state.busy;
    goBtn.textContent = n ? 'Generate ' + n + ' Q&A' : 'Nothing ticked';
  }
  function draw() {
    const set = state.sets[state.index];
    picker.selectedIndex = state.index;
    seg.detailed.disabled = !set.main.detailed;
    const variant = set.main.detailed ? state.variant : 'summary';
    for (const v in seg) seg[v].ariaPressed = String(v === variant);
    state.rows = rowsFor(set, variant);
    list.replaceChildren(...state.rows.map((r) => el('label', { className: 'i' },
      el('input', { type: 'checkbox', checked: r.on, onchange: (e) => { r.on = e.target.checked; buttons(); } }),
      el('span', { className: 'q', lang: 'ja', textContent: r.item.question }),
      el('span', { className: 'a', lang: 'ja', textContent: r.answer }),
      r.blank ? el('span', { className: 'n', textContent: '✎ Has blanks to fill in; they would be read aloud.' })
        : r.item.review && r.item.notes ? el('span', { className: 'n', textContent: '⚠ ' + r.item.notes }) : null)));
    list.scrollTop = 0;
    buttons();
  }
  async function useFile(file) {
    const sets = parseDataset(await file.text());
    Object.assign(state, { sets, file: file.name, index: Math.min(state.index, sets.length - 1) });
    picker.replaceChildren(...sets.map((s) => el('option', { textContent: s.main.id + ' · ' + s.main.topic })));
    fileName.textContent = file.name;
    openBtn.textContent = 'Change…';
    openBtn.onclick = guard(pick);
    body.hidden = false;
    draw();
    const nm = (id) => window.__ttsEdit?.voiceMeta?.(id)?.nm || id;
    say(sets.length + ' sets loaded. Questions: ' + nm(VOICES.Q) + ', answers: ' + nm(VOICES.A) + '.');
  }
  async function pick() {
    if (!window.showOpenFilePicker) { input.click(); return; }
    const [handle] = await showOpenFilePicker({ types: [{ description: 'Dataset', accept: { 'application/json': ['.json'], 'text/csv': ['.csv'] } }] });
    await useFile(await handle.getFile());
    await saveHandle(handle);
  }

  say('Open your dataset to begin.');
  guard(async () => {
    const handle = await loadHandle();
    if (!handle) return;
    const read = async () => useFile(await handle.getFile());
    if (await handle.queryPermission({ mode: 'read' }) === 'granted') { await read(); return; }
    fileName.textContent = handle.name;
    openBtn.textContent = 'Reopen';
    openBtn.onclick = guard(async () => {
      if (await handle.requestPermission({ mode: 'read' }) === 'granted') await read(); else await pick();
    });
    say('Press Reopen to load ' + handle.name + ' again.');
  })();
})();
