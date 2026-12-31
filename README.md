# SnipSound Conversation Picker

Reads your questions and answers aloud on [SnipSound](https://snipsound.com/tools/text-to-speech/?lang=ja#v=st3_ja_M1), with one voice for questions and another for answers.

> **Note:** This has only been tested with Japanese text and SnipSound's Japanese voices so far. Other languages would need different voice IDs in `kaiwa-picker.js`, and haven't been tried.

## Summary

The picker is a **bookmarklet**: a browser bookmark that runs a small script instead of opening a page. Clicking it on SnipSound adds a panel where you choose a question set from your dataset. The panel then fills in SnipSound's own **Conversation** mode and presses Generate for you.

| Role | Voice ID | Name on SnipSound |
|---|---|---|
| Question | `st3_ja_M1` | Haruto |
| Answer | `st3_ja_M4` | Daiki |

SnipSound generates the speech and joins it into one clip. The picker only prepares the script, assigns the voices and starts the run.

### Using it

1. Open `install.html` in Chrome and drag the **会話 Kaiwa** button to the bookmarks bar (once only).
2. Click the bookmark. If you are not on SnipSound, it takes you there; click it again once the page loads.
3. Press **Open dataset…** and choose the JSON or CSV file. Chrome remembers it, though it may ask you to press **Reopen**.
4. Choose a set, then **Summary answer** or **Detailed answer**. Tick or untick rows as you like.
5. Press **Generate**, then use SnipSound's player and download button.

**Fill in only** prepares the script without starting it. Clicking the bookmark again closes the panel.

The first run downloads SnipSound's voice model, about 105 MB. The browser normally keeps it for later runs.

### On an Android phone

Phones have no bookmarks bar to drag onto, so you paste a one-line script into a bookmark instead. It is a smaller version of the picker with the same dataset format and voices. You don't need `install.html`.

**Install (once)**

1. Copy this whole line. On GitHub, tap the copy button in the corner of the box.

<!-- phone snippet -->
```js
javascript:(()=>{const e={Q:"st3_ja_M1",A:"st3_ja_M4"},t=e=>"true"===String(e).toLowerCase(),n=e=>document.getElementById(e);if("snipsound.com"!==location.hostname||!location.pathname.startsWith("/tools/text-to-speech"))return void(location.href="https://snipsound.com/tools/text-to-speech/?lang=ja");if(n("kaiwa-picker"))return void n("kaiwa-picker").remove();const a=(e,t,...n)=>{const a=Object.assign(document.createElement(e),t);return a.append(...n),a},o=e=>new Promise((t=>setTimeout(t,e)));let i,r=[];const s=a("p",{role:"status",textContent:"Choose your CSV or JSON dataset."}),l=e=>{s.textContent=e},d=e=>async()=>{try{await e()}catch(e){l("\u26a0 "+e.message)}},c=a("div",{className:"l"}),p=()=>{const e=i[h.selectedIndex],n=!!e[0].answer_detailed;u.disabled=!n,r=((e,n)=>e.map(((e,a)=>{const o=!a&&n&&e.answer_detailed||e.answer_summary,i=/\uff3b[^\uff3d]*\uff3d/.test(o)||t(e.is_template)&&/\uff08[^\uff09]*\uff09/.test(o);return{item:e,answer:o,blank:i,on:!(a&&"any"!==e.after_variant&&e.after_variant!==(n?"detailed":"summary")||i)}})))(e,n&&u.selectedIndex),c.replaceChildren(...r.map((e=>a("label",{},a("input",{type:"checkbox",checked:e.on,onchange:t=>{e.on=t.target.checked}}),a("b",{textContent:e.item.question}),a("br",{}),e.answer,a("i",{textContent:(e.blank?" \u270e Has blanks to fill in.":"")+(t(e.item.review_required)&&e.item.notes?" \u26a0 "+e.item.notes:"")})))))},h=a("select",{ariaLabel:"Question set",onchange:p}),u=a("select",{ariaLabel:"Answer length",onchange:p},a("option",{textContent:"Summary answer"}),a("option",{textContent:"Detailed answer"})),f=a("input",{type:"file",accept:".json,.csv",ariaLabel:"Dataset file",onchange:d((async()=>{i=function(e){e=e.replace(/^\uFEFF/,"");const t=/^\s*\[/.test(e)?JSON.parse(e):function(e){const t=[];let n=[],a="",o=!1;for(let i=0;i<e.length;i++){const r=e[i];o?'"'!==r?a+=r:'"'===e[i+1]?(a+='"',i++):o=!1:'"'===r?o=!0:","===r?(n.push(a),a=""):"\n"===r?(n.push(a),t.push(n),n=[],a=""):"\r"!==r&&(a+=r)}(a||n.length)&&(n.push(a),t.push(n));const[i,...r]=t.filter((e=>e.some(Boolean)));return r.map((e=>Object.fromEntries(i.map(((t,n)=>[t,e[n]])))))}(e);if(!t.length||t.some((e=>!e.id||!e.question||!e.answer_summary)))throw Error("Not a valid dataset file.");return t.filter((e=>!e.parent_id)).map((e=>[e,...t.filter((t=>t.parent_id===e.id))]))}(await f.files[0].text()),h.replaceChildren(...i.map((([e])=>a("option",{textContent:e.id+" \xb7 "+e.topic})))),g.hidden=!1,p(),l(i.length+" sets loaded.")}))}),m=a("button",{textContent:"Generate",onclick:d((async()=>{const t=window.__ttsConv,a=n("cvScript"),i=n("go"),s=r.filter((e=>e.on)),d=2*s.length;if(!t?.cast||!a||!i)throw Error("Conversation mode was not found. The site may have changed.");if(t.running)throw Error("SnipSound is still generating.");if(!d)throw Error("Tick at least one question.");t.conv||t.setMode("conv"),a.value=(e=>e.flatMap((e=>["Q: "+e.item.question,"A: "+e.answer])).map((e=>e.replace(/\s*\n\s*/g," ").trim())).join("\n"))(s),a.dispatchEvent(new Event("input",{bubbles:!0})),t.render(),Object.assign(t.cast,e),t.render(),g.hidden=!0;try{for(let e=0;i.disabled&&e<150;e++)await o(100);i.click();for(let e=0;!t.running;await o(50))if(n("dlconf"))e=0,l("Answer the setup prompt on the page.");else if(++e>100)throw Error("Generation did not start.");for(;t.running;await o(300))l("Generating line "+Math.min(t.raws.length+1,d)+" of "+d);if(t.raws.length<d)throw Error("Stopped after "+t.raws.length+" of "+d+" lines.");l("Done, "+d+" lines. Use the player on the page.")}finally{g.hidden=!1}}))}),g=a("div",{hidden:!0},h,u,c,m),w=a("div",{id:"kaiwa-picker",className:"ph-no-capture"});w.attachShadow({mode:"open"}).append(a("style",{textContent:":host{all:initial;position:fixed;inset:8px 8px auto;z-index:2147483000;padding:12px!important;border-radius:14px;background:rgb(20 20 31);color:white;font:14px/1.5 sans-serif;box-shadow:0 8px 40px black;color-scheme:dark}select,button,input[type=file]{display:block;width:calc(100vw - 40px);min-height:44px;margin:0 0 8px;font-size:16px}button{border:0;border-radius:8px;background:rgb(101 88 232);color:white}header{display:flex}header b{flex:1}header button{width:44px;background:none}.l{max-height:40vh;overflow:auto}label{display:block;padding:8px 0}i{color:orange}p{margin:0}[hidden]{display:none}"}),a("header",{},a("b",{textContent:"Conversation picker"}),a("button",{textContent:"\u2715",ariaLabel:"Close",onclick:()=>w.remove()})),f,g,s),document.body.append(w)})()
```

2. In Chrome, open any page and tap **⋮**, then **☆**, to bookmark it.
3. Open that bookmark for editing: **⋮** → **Bookmarks**, find it, then its own **⋮** → **Edit**.
4. Change **Name** to something you'll remember, such as `ConvoPicker`.
5. Clear **URL**, paste the line you copied, and go back to save.

**Use**

1. Copy your CSV or JSON dataset to the phone, for example into Downloads.
2. Open [SnipSound](https://snipsound.com/tools/text-to-speech/?lang=ja#v=st3_ja_M1) in Chrome.
3. Tap the address bar, type the bookmark's name, and tap the suggestion with the **☆** icon. You may need to scroll past search suggestions. Tapping it in the Bookmarks list does nothing.
4. Tap **Choose File** and pick your dataset, then choose a set and an answer length.
5. Tap **Generate** and stay in that tab, because phones pause background tabs. When it's done, close the panel and use SnipSound's player and download button.

The phone version asks for the file each time and has no **Fill in only** button.

> **Note:** Tested on an Android 15 emulator with Chrome 124, not on a real phone. Chrome on iPhone hasn't been tested.

### Files

| File | Purpose |
|---|---|
| `template.json` / `template.csv` | Example dataset with made-up content. Copy either one and replace the text with your own. |
| `kaiwa-picker.js` | The source code of the picker. |
| `build.mjs` | Turns the source into the bookmarklet. |
| `install.html` | Generated install page. Don't edit it by hand. |
| `kaiwa-mobile.js` | The source code of the phone version. |
| `build-mobile.mjs` | Minifies the phone version and updates the line in this README. |

## Dataset format

You can load any `.json` or `.csv` file that follows this format. The file name doesn't matter. The picker remembers one file at a time; press **Change…** to switch.

Each entry is one question with its answer. An entry is either a **main question**, which becomes a set in the menu, or a **follow-up** that belongs to a main question.

### Fields

The names are the same in both formats and must be spelled exactly like this, in lowercase.

| Field | Needed? | What to put in it |
|---|---|---|
| `id` | Required | A unique ID, such as `Q01` or `Q01-F01`. |
| `question` | Required | The question, read by `st3_ja_M1`. |
| `answer_summary` | Required | The short answer, read by `st3_ja_M4`. Follow-ups always use this one. |
| `topic` | Main questions | The name shown in the menu. Without it, the menu shows "undefined". |
| `parent_id` | Follow-ups | The `id` of the main question. Leave it empty for main questions. |
| `after_variant` | Follow-ups | When to tick it automatically: `summary`, `detailed` or `any`. Without it, the follow-up is listed but not ticked. |
| `answer_detailed` | Optional | The long answer for a main question. Without it, **Detailed answer** is disabled. |
| `is_template` | Optional | `true` if the answer still has `（…）` blanks to fill in. Otherwise `false` or empty. |
| `review_required` | Optional | `true` to show the text in `notes` as a ⚠ reminder. |
| `notes` | Optional | A reminder to yourself. It is never read aloud. |

Other fields, such as `question_type` and `source_page`, are ignored. Sets and follow-ups appear in the same order as in the file.

### JSON example

The file must be a list, starting with `[` and ending with `]`. Use `null` for empty values.

```json
[
  {
    "id": "Q01",
    "parent_id": null,
    "topic": "Hobbies",
    "after_variant": null,
    "question": "趣味は何ですか。",
    "answer_summary": "趣味は写真です。",
    "answer_detailed": "趣味は写真です。休みの日に、公園や古い町で写真を撮ります。",
    "is_template": false,
    "review_required": false,
    "notes": null
  },
  {
    "id": "Q01-F01",
    "parent_id": "Q01",
    "topic": "Hobbies",
    "after_variant": "any",
    "question": "いつ始めましたか。",
    "answer_summary": "三年前に始めました。",
    "answer_detailed": null,
    "is_template": false,
    "review_required": true,
    "notes": "Check the year, then practice."
  }
]
```

### CSV example

The first row must contain the field names. Columns can be in any order, and unused optional columns can be left out.

```csv
id,parent_id,topic,after_variant,question,answer_summary,answer_detailed,is_template,review_required,notes
Q01,,Hobbies,,趣味は何ですか。,趣味は写真です。,趣味は写真です。休みの日に、公園や古い町で写真を撮ります。,false,false,
Q01-F01,Q01,Hobbies,any,いつ始めましたか。,三年前に始めました。,,false,true,"Check the year, then practice."
```

- Separate columns with **commas**, not semicolons or tabs. Some regional settings make spreadsheet apps export semicolons.
- Save as **UTF-8**, or the Japanese text will be garbled. In Excel, choose "CSV UTF-8".
- Put double quotes around a cell that contains a comma, a double quote or a line break. Write a double quote inside it as `""`. Japanese commas（、）need no quotes.

### Mistakes that show no error

| Mistake | What happens |
|---|---|
| `parent_id` matches no main question, or points to another follow-up | The follow-up doesn't appear. |
| Two main questions share an `id` | Both appear, each with all the follow-ups. |
| `after_variant` is misspelled or capitalised, such as `Summary` | The follow-up is never ticked automatically. |

### Checking a new file

Run this in the project folder, with your own file name at the end:

```bash
node -e 'const s=require("./kaiwa-picker.js").parseDataset(require("fs").readFileSync(process.argv[1],"utf8"));console.log(s.length+" sets, "+s.reduce((n,x)=>n+x.followUps.length,0)+" follow-ups")' "template.csv"
```

It prints the number of sets and follow-ups, or an error if the file can't be loaded. If there are fewer follow-ups than you expect, check their `parent_id`.

## Technical details

### Flow

```
 dataset file (.json / .csv)
        │  parseDataset()   same structure from either format
        ▼
 sets: main question + follow-ups
        │  rowsFor()        choose answers, set default ticks, flag blanks
        ▼
 ticked rows
        │  toScript()       "Q: …" / "A: …", one line per turn
        ▼
 SnipSound Conversation mode
        │  fill()           write the script, assign Q → M1 and A → M4
        │  generate()       press Generate, follow progress
        ▼
 one joined audio clip in SnipSound's player
```

### 1. Reading the dataset

`parseDataset()` treats the text as JSON if it starts with `[`, and as CSV otherwise. The CSV parser handles quoted cells, commas inside quotes and doubled quotes. Follow-ups are attached to their main question through `parent_id`.

A file is rejected if any row lacks an `id`, `question` or `answer_summary`.

### 2. Choosing rows

`rowsFor()` decides what is ticked when you open a set:

- The main question is ticked, using `answer_summary` or `answer_detailed` as selected. Sets without a detailed answer use the summary.
- A follow-up is ticked if its `after_variant` is `any` or matches the selected answer type. Follow-ups always use `answer_summary`.
- An answer with unfilled blanks is left unticked, because the blanks would be read aloud. Blanks are `［…］` anywhere, or `（…）` in rows where `is_template` is true.

After filling in a template, set `is_template` to `false`. Otherwise ordinary `（…）` brackets in that answer are still flagged as blanks.

Rows with `review_required` show their `notes` as a reminder. This does not affect the audio.

### 3. Building the script

SnipSound expects one `Name: text` line per turn:

```
Q: 簡単に自己紹介をお願いします。
A: …
```

The names are `Q` and `A` because SnipSound only recognises a speaker name that starts with an uppercase letter and is followed by a normal colon. Japanese names such as `面接官：` would not be detected.

### 4. Driving SnipSound

The picker relies on these parts of the page:

| Page element | Used for |
|---|---|
| `window.__ttsConv.setMode('conv')` | Switching to Conversation mode |
| `#cvScript` | The script text box |
| `window.__ttsConv.cast` | Assigning a voice ID to each speaker |
| `window.__ttsConv.render()` | Registering the speakers and showing their voices |
| `#go` | The Generate button |
| `window.__ttsConv.running` and `.raws` | Progress: whether it is running, and the lines finished so far |

SnipSound then works through the script line by line. For each line it selects the speaker's voice, generates the audio and keeps the result. At the end it joins the lines using its **Pause between speakers** setting.

If a run stops early, the panel reports how many lines were finished. If SnipSound asks a first-time setup question, the panel waits for you to answer it.

### 5. Remembering the file

In Chrome, the picker uses the File System Access API. It saves a *reference* to your file in the browser's IndexedDB (database `kaiwa-picker`), not the contents. The file is read again each time the panel opens, so your edits appear without reinstalling anything. If the panel is already open, close and reopen it.

Browsers without this API get a normal file chooser, and the file must be chosen each time. Only Chromium has been tested.

### 6. The panel

The panel sits in a shadow DOM, so its styles and SnipSound's do not affect each other. Dataset text is inserted as plain text, never as HTML.

### 7. Building the bookmarklet

`build.mjs` URL-encodes `kaiwa-picker.js` into a `javascript:` link and writes `install.html`. It has no dependencies beyond Node.js. The dataset is not included in the bookmarklet.

To change the voices, edit this line in `kaiwa-picker.js`:

```js
const VOICES = { Q: 'st3_ja_M1', A: 'st3_ja_M4' };
```

Then rebuild, and replace the old bookmark with the new button from `install.html`:

```bash
node build.mjs
```

### 8. The phone version

Chrome on Android keeps only the first 5,000 characters of an address pasted into a bookmark. The full picker is longer than that even when minified, so `kaiwa-mobile.js` is a separate, smaller script. It leaves out the remembered file, the minimise button and **Fill in only**.

After changing it, run this to rebuild the line in this README. It uses [terser](https://terser.org), which `npx` downloads if needed, and stops if the result is too long:

```bash
node build-mobile.mjs
```

If you change the voices or the dataset rules, change them in both scripts.

### Why a bookmarklet

| Option | Why it was or wasn't chosen |
|---|---|
| **Bookmarklet** (chosen) | Runs in your normal browser, needs no extension, and keeps the downloaded voice model. |
| Playwright or a CLI | Needs a separate browser and its own model download. SnipSound's terms also forbid "automated bulk access beyond ordinary use". |

### Privacy

- SnipSound generates this speech on your device, and the picker itself sends nothing over the network.
- SnipSound records sessions for analytics. When checked on 31 December 2026, the recorder was set to mask all text and inputs. The panel is also marked `ph-no-capture` to keep it out of recordings.
- SnipSound may keep generated clips in its History tab in your browser.

### Limitations

- Conversation mode is in beta, and the picker uses its internal functions. A site update could break it. If the mode cannot be found, the panel says so.
- It handles one set at a time, by design.
- Names and technical terms may be mispronounced. SnipSound's **Fix how a word is said** button can help.
- SnipSound's terms ask you to say the audio is AI-generated if you publish it.

### Troubleshooting

| Message | What to do |
|---|---|
| This file does not look like the interview dataset. | Choose the JSON or CSV dataset, and check that every row has an `id`, `question` and `answer_summary`. |
| SnipSound's Conversation mode was not found. | Reload the page and try again. If it persists, the site has probably changed. |
| SnipSound is still generating. | Wait for it to finish, or press Stop on SnipSound. |
| Generation did not start. | Look for a SnipSound message on the page, then press Generate again. |
| Stopped after *n* of *m* lines. | Check your connection on the first run, then generate again. |
| Nothing ticked | Tick at least one row. Rows with unfilled blanks start unticked. |
| On a phone, SnipSound's page looks dimmed behind the panel | SnipSound is asking about an unfinished voiceover. Close the panel, answer the question, then open the picker again. |
| On a phone, nothing happens | Start it from the address bar, not the Bookmarks list. If it still fails, edit the bookmark and check that the address starts with `javascript:` and ends with `()`. |
