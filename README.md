# SnipSound Conversation Picker

Reads your interview questions and answers aloud on [SnipSound](https://snipsound.com/tools/text-to-speech/?lang=ja#v=st3_ja_M1), with one voice for questions and another for answers.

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

### Files

| File | Purpose |
|---|---|
| `Japanese_Interview_Kaiwa_Dataset.json` / `.csv` | Your questions and answers. Both hold the same data; use either. |
| `kaiwa-picker.js` | The source code of the picker. |
| `build.mjs` | Turns the source into the bookmarklet. |
| `install.html` | Generated install page. Don't edit it by hand. |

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
node -e 'const s=require("./kaiwa-picker.js").parseDataset(require("fs").readFileSync(process.argv[1],"utf8"));console.log(s.length+" sets, "+s.reduce((n,x)=>n+x.followUps.length,0)+" follow-ups")' "Japanese_Interview_Kaiwa_Dataset.csv"
```

It prints the number of sets and follow-ups, or an error if the file can't be loaded. If there are fewer follow-ups than you expect, check their `parent_id`.

## Technical details

### Flow

```
 dataset file (.json / .csv)
        │  parseDataset()   same structure from either format
        ▼
 24 sets: main question + follow-ups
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
