// The Lik online editor: CodeMirror on the left, the program's screen and its
// JavaScript on the right. Everything runs in the browser; no server.

import { closeBrackets, closeBracketsKeymap, completionKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { bracketMatching, syntaxHighlighting } from "@codemirror/language";
import { type Diagnostic, linter, lintGutter } from "@codemirror/lint";
import { EditorState } from "@codemirror/state";
import {
  drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, placeholder,
} from "@codemirror/view";
import { compile } from "../../src/index.ts";
import { Runner, type RunEnd } from "./icraci.ts";
import { LETTERS, lik, likHighlight, likKeys } from "./lik-dil.ts";
import { decodeProgram, encodeProgram } from "./paylas.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const STORAGE_KEY = "lik:kod";
const MAX_LINES = 5000;

// ---------- cross-origin isolation (needed by «soruş») ----------

// GitHub Pages cannot send COOP/COEP headers, so a tiny service worker adds them.
// The first visit reloads once, after the service worker takes control.
async function ensureIsolation() {
  if (crossOriginIsolated || !import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register("./coi-sw.js");
    if (!navigator.serviceWorker.controller && !sessionStorage.getItem("lik:coi-reload")) {
      sessionStorage.setItem("lik:coi-reload", "1");
      await (reg.active ? Promise.resolve() : new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true })));
      location.reload();
    }
  } catch {
    // «soruş» will explain itself (X410); everything else still works.
  }
}
void ensureIsolation();

// ---------- examples ----------

const exampleFiles = import.meta.glob("../../numuneler/*.lik", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const examples = Object.entries(exampleFiles)
  .map(([path, source]) => {
    const file = path.split("/").pop()!;
    const title = /^#\s*(.+)$/m.exec(source)?.[1] ?? file;
    return { file, title: `${parseInt(file, 10)}. ${title.replace(/[.:].*$/, "")}`, source };
  })
  .sort((a, b) => a.file.localeCompare(b.file));

const select = $<HTMLSelectElement>("numuneler");
for (const ex of examples) select.add(new Option(ex.title, ex.file));

let fileName = "proqram.lik";

// ---------- status line and JavaScript view ----------

const status = $<HTMLDivElement>("veziyyet");
let errorPos: number | null = null;

const jsView = new EditorView({
  parent: $("js"),
  state: EditorState.create({
    doc: "",
    extensions: [
      EditorState.readOnly.of(true), EditorView.editable.of(false), lineNumbers(),
      javascript(), syntaxHighlighting(likHighlight), EditorView.lineWrapping,
    ],
  }),
});

let lastJs = "";
function showJs(js: string) {
  if (js === lastJs) return;
  lastJs = js;
  jsView.dispatch({ changes: { from: 0, to: jsView.state.doc.length, insert: js } });
}

// Compiles on every pause in typing: feeds the red underlines, the status line and the JS panel.
const likLinter = linter((view): Diagnostic[] => {
  const source = view.state.doc.toString();
  const r = compile(source, { fileName });
  if (r.ok) {
    errorPos = null;
    status.className = "status ok";
    status.textContent = "✓ Xəta yoxdur";
    showJs(r.js);
    return [];
  }
  const { code, span, message, hint } = r.error;
  const doc = view.state.doc;
  const line = doc.line(Math.min(Math.max(span?.line ?? 1, 1), doc.lines));
  const from = Math.min(line.from + Math.max((span?.col ?? 1) - 1, 0), line.to);
  const to = span && span.len > 0 ? Math.min(from + span.len, line.to) : line.to;
  errorPos = from;
  status.className = "status err";
  status.textContent = "";
  const head = document.createElement("b");
  head.textContent = `${code} · sətir ${line.number}`;
  status.append(head, " ", message.split("\n")[0]);
  showJs(`// Proqramda xəta var (${code}, sətir ${line.number}).\n// Xətanı düzəlt, JavaScript qarşılığı burada görünəcək.\n`);
  return [{
    from, to: Math.max(to, from), severity: "error", source: code,
    message: hint ? `${message}\n\nMəsləhət: ${hint}` : message,
  }];
}, { delay: 350 });

status.addEventListener("click", () => {
  if (errorPos === null) return;
  editor.dispatch({ selection: { anchor: errorPos }, scrollIntoView: true });
  editor.focus();
});

// ---------- the editor ----------

let saveTimer = 0;
let replacing = false; // true while the editor's text is set by code, not typed
const autosave = EditorView.updateListener.of((u) => {
  if (!u.docChanged) return;
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try { localStorage.setItem(STORAGE_KEY, editor.state.doc.toString()); } catch { /* private mode */ }
  }, 300);
  // The link opened this program; after an edit, reloading should keep the edit.
  if (location.hash && !replacing) window.history.replaceState(null, "", location.pathname + location.search);
});

const editor = new EditorView({
  parent: $("redaktor"),
  state: EditorState.create({
    doc: "",
    extensions: [
      lineNumbers(), highlightActiveLineGutter(), highlightActiveLine(), drawSelection(), history(),
      bracketMatching(), closeBrackets(), lintGutter(), likLinter, lik(), autosave,
      placeholder('yaz "Salam, dünya!"'),
      EditorView.contentAttributes.of({ spellcheck: "false", autocapitalize: "off", autocorrect: "off", "aria-label": "Lik kodu" }),
      keymap.of([
        { key: "Mod-Enter", run: () => { run(); return true; } },
        ...likKeys, ...closeBracketsKeymap, ...completionKeymap, ...historyKeymap, ...defaultKeymap,
      ]),
    ],
  }),
});

// Handy for checking the editor from the browser console during development.
if (import.meta.env.DEV) (window as unknown as { likEditor: EditorView }).likEditor = editor;

function setCode(source: string, name: string) {
  fileName = name;
  replacing = true;
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: source }, selection: { anchor: 0 } });
  replacing = false;
}

// ---------- letters bar ----------

const letters = document.querySelector<HTMLDivElement>(".letters")!;
const lettersHint = letters.querySelector(".letters-hint");
for (const [small, big] of LETTERS) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "letter";
  b.textContent = small;
  b.title = `${small} (Shift ilə: ${big})`;
  b.addEventListener("mousedown", (e) => e.preventDefault()); // keep the cursor in the editor
  b.addEventListener("click", (e) => {
    editor.dispatch(editor.state.replaceSelection(e.shiftKey ? big : small));
    editor.focus();
  });
  letters.insertBefore(b, lettersHint);
}

// ---------- tabs ----------

const tabs = { ekran: $("tab-ekran"), js: $("tab-js") };
function showTab(which: "ekran" | "js") {
  for (const [name, tab] of Object.entries(tabs)) {
    const on = name === which;
    tab.setAttribute("aria-selected", String(on));
    $(name).hidden = !on;
  }
  if (which === "js") jsView.requestMeasure();
}
tabs.ekran.addEventListener("click", () => showTab("ekran"));
tabs.js.addEventListener("click", () => showTab("js"));

// ---------- the program's screen ----------

const screen = $<HTMLDivElement>("ekran");
let lineCount = 0;

function scrollDown() {
  screen.scrollTop = screen.scrollHeight;
}

function note(text: string, cls = "console-note") {
  const p = document.createElement("p");
  p.className = cls;
  p.textContent = text;
  screen.append(p);
  scrollDown();
}

function output(lines: string[]) {
  const frag = document.createDocumentFragment();
  for (const text of lines) {
    const div = document.createElement("div");
    div.className = "out";
    div.textContent = text === "" ? " " : text;
    frag.append(div);
  }
  screen.append(frag);
  lineCount += lines.length;
  if (lineCount > MAX_LINES) {
    let extra = lineCount - MAX_LINES;
    for (const el of [...screen.querySelectorAll(".out")]) {
      if (extra-- <= 0) break;
      el.remove();
    }
    lineCount = MAX_LINES;
    if (!screen.querySelector(".trimmed")) {
      const p = document.createElement("p");
      p.className = "console-note trimmed";
      p.textContent = `Yalnız son ${MAX_LINES} sətir göstərilir.`;
      screen.prepend(p);
    }
  }
  scrollDown();
}

function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    const form = document.createElement("form");
    form.className = "ask";
    const q = document.createElement("label");
    q.className = "ask-q";
    q.textContent = question;
    const input = document.createElement("input");
    input.className = "ask-input";
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.enterKeyHint = "send";
    input.ariaLabel = question;
    const send = document.createElement("button");
    send.className = "btn small run";
    send.type = "submit";
    send.textContent = "Göndər";
    form.append(q, input, send);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const answer = document.createElement("span");
      answer.className = "ask-answer";
      answer.textContent = input.value;
      input.replaceWith(answer);
      send.remove();
      resolve(input.value);
    });
    screen.append(form);
    showTab("ekran");
    scrollDown();
    input.focus();
  });
}

// ---------- running ----------

const runner = new Runner();
const runBtn = $<HTMLButtonElement>("islet");
const stopBtn = $<HTMLButtonElement>("dayandir");

function setRunning(on: boolean) {
  runBtn.hidden = on;
  stopBtn.hidden = !on;
  document.body.classList.toggle("running", on);
}

function end(result: RunEnd) {
  setRunning(false);
  screen.querySelector(".ask .ask-input")?.closest("form")?.classList.add("cancelled");
  if (result.kind === "ok") note("— Proqram bitdi —", "console-note done");
  else if (result.kind === "stopped") note("— Proqram dayandırıldı —", "console-note done");
  else {
    const pre = document.createElement("pre");
    pre.className = "console-error";
    pre.textContent = result.text;
    screen.append(pre);
    scrollDown();
  }
}

function run() {
  screen.replaceChildren();
  lineCount = 0;
  showTab("ekran");
  setRunning(true);
  runner.run(editor.state.doc.toString(), fileName, { output, ask, end });
}

runBtn.addEventListener("click", run);
stopBtn.addEventListener("click", () => runner.stop());
$("temizle").addEventListener("click", () => {
  screen.replaceChildren();
  lineCount = 0;
});

// ---------- examples menu, sharing, toast ----------

const toast = $<HTMLDivElement>("bildiris");
let toastTimer = 0;
function showToast(text: string) {
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.hidden = true), 2600);
}

select.addEventListener("change", () => {
  const ex = examples.find((e) => e.file === select.value);
  select.value = "";
  if (!ex) return;
  runner.stop();
  setCode(ex.source, ex.file);
  editor.focus();
  showToast("Nümunə açıldı. Əvvəlki koda qayıtmaq üçün: Ctrl + Z");
});

$("paylas").addEventListener("click", async () => {
  const url = `${location.origin}${location.pathname}#${await encodeProgram(editor.state.doc.toString())}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast("Link köçürüldü. İstədiyin yerə yapışdır.");
  } catch {
    window.history.replaceState(null, "", url);
    showToast("Link ünvan sətrindədir, oradan köçür.");
  }
});

// ---------- start ----------

async function start() {
  const shared = await decodeProgram(location.hash);
  let saved: string | null = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* private mode */ }
  if (shared !== null) setCode(shared, "proqram.lik");
  else if (saved) setCode(saved, "proqram.lik");
  else setCode(examples[0]?.source ?? "", examples[0]?.file ?? "proqram.lik");
  editor.focus();
}
void start();
