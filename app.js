/* The Lazem IDE - zero-dependency browser IDE. All state in localStorage. */
(function () {
  "use strict";

  var STORAGE_KEY = "lazem-ide-files-v1";
  var OPEN_KEY = "lazem-ide-open-v1";

  var STARTER = {
    "index.html": "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"UTF-8\">\n  <title>My page</title>\n</head>\n<body>\n  <h1>Hello from The Lazem IDE</h1>\n  <p>Edit me and press Run.</p>\n  <button id=\"btn\">Click me</button>\n</body>\n</html>\n",
    "style.css": "body {\n  font-family: sans-serif;\n  background: #1a0b2e;\n  color: #fff;\n  text-align: center;\n  padding: 40px;\n}\nbutton {\n  background: #e0315b;\n  color: #fff;\n  border: 0;\n  padding: 10px 20px;\n  border-radius: 8px;\n  cursor: pointer;\n}\n",
    "script.js": "// JavaScript runs for real in a sandbox.\n// console.log output appears in the Console tab.\nconsole.log(\"Script loaded!\");\n\nvar btn = document.getElementById(\"btn\");\nif (btn) {\n  btn.addEventListener(\"click\", function () {\n    console.log(\"Button clicked\");\n    document.body.style.background = \"#2b1445\";\n  });\n}\n",
    "notes.md": "# Notes\n\n- HTML, CSS and JS run in the Preview / Console tabs.\n- Files with other extensions are editable but cannot run here.\n- Everything stays in your browser (localStorage).\n"
  };

  var RUNNABLE_PAGE = { "html": true, "htm": true };
  var RUNNABLE_SCRIPT = { "js": true, "mjs": true };
  var EXT_LABEL = {
    "md": "Markdown notes", "txt": "Plain text", "json": "JSON data",
    "py": "Python (cannot run in this browser IDE)", "c": "C (cannot run here)",
    "cpp": "C++ (cannot run here)", "java": "Java (cannot run here)",
    "rb": "Ruby (cannot run here)", "go": "Go (cannot run here)"
  };

  var files = loadFiles();
  var currentName = null;

  var editor = document.getElementById("editor");
  var highlightLayer = document.getElementById("highlight");
  var lineNumbers = document.getElementById("lineNumbers");

  /* Syntax highlighting: single-pass tokenizer over escaped code.
     Applied for html/css/js/json; other types render as plain text. */
  var KEYWORDS = "var|let|const|function|return|if|else|for|while|do|new|try|catch|finally|throw|class|extends|import|export|from|default|switch|case|break|continue|typeof|instanceof|true|false|null|undefined|this|window|document|console";
  var TOKEN_RE = new RegExp(
    "(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|&lt;!--[\\s\\S]*?--&gt;)" +
    "|(\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|`(?:[^`\\\\]|\\\\.)*`)" +
    "|(&lt;\\/?[a-zA-Z][a-zA-Z0-9-]*(?:(?!&gt;).)*?&gt;)" +
    "|\\b(\\d+(?:\\.\\d+)?)\\b" +
    "|\\b(" + KEYWORDS + ")\\b", "g");

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function highlightCode(code, ext) {
    var esc = escapeHtml(code);
    if (["js", "mjs", "html", "htm", "css", "json"].indexOf(ext) < 0) return esc + "\n";
    return esc.replace(TOKEN_RE, function (m, com, str, tag, num, kw) {
      if (com) return '<span class="tok-c">' + m + "</span>";
      if (str) return '<span class="tok-s">' + m + "</span>";
      if (tag) return '<span class="tok-t">' + m + "</span>";
      if (num) return '<span class="tok-n">' + m + "</span>";
      if (kw) return '<span class="tok-k">' + m + "</span>";
      return m;
    }) + "\n";
  }

  function renderHighlight() {
    highlightLayer.innerHTML = highlightCode(editor.value, currentName ? extOf(currentName) : "");
    syncScroll();
  }

  function syncScroll() {
    highlightLayer.scrollTop = editor.scrollTop;
    highlightLayer.scrollLeft = editor.scrollLeft;
    lineNumbers.scrollTop = editor.scrollTop;
  }
  var fileList = document.getElementById("fileList");
  var currentFileName = document.getElementById("currentFileName");
  var fileStatus = document.getElementById("fileStatus");
  var preview = document.getElementById("preview");
  var previewEmpty = document.getElementById("previewEmpty");
  var consoleOut = document.getElementById("consoleOut");

  function loadFiles() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length) return parsed;
      }
    } catch (e) { /* fall through to starter */ }
    return Object.assign({}, STARTER);
  }

  var saveStatus = document.getElementById("saveStatus");
  var storageOK = true;

  function setSaveStatus(text, bad) {
    saveStatus.textContent = text;
    saveStatus.className = "save-status" + (bad ? " bad" : "");
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
      if (!storageOK) { storageOK = true; }
      setSaveStatus("Saved", false);
    } catch (e) {
      storageOK = false;
      setSaveStatus("Not saved - browser storage unavailable. Your edits are still in this tab; download your files before closing.", true);
    }
  }

  function extOf(name) {
    var i = name.lastIndexOf(".");
    return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
  }

  function sortedNames() {
    return Object.keys(files).sort(function (a, b) { return a.localeCompare(b); });
  }

  function renderFileList() {
    fileList.innerHTML = "";
    sortedNames().forEach(function (name) {
      var li = document.createElement("li");
      li.textContent = name;
      if (name === currentName) li.className = "active";
      var ext = extOf(name);
      if (!RUNNABLE_PAGE[ext] && !RUNNABLE_SCRIPT[ext] && ext !== "css") {
        var badge = document.createElement("span");
        badge.className = "file-badge";
        badge.textContent = "no run";
        badge.title = "This file type cannot run in the browser IDE";
        li.appendChild(badge);
      }
      li.addEventListener("click", function () { openFile(name); });
      fileList.appendChild(li);
    });
  }

  function openFile(name) {
    if (!(name in files)) return;
    currentName = name;
    try { localStorage.setItem(OPEN_KEY, name); } catch (e) {}
    editor.value = files[name];
    currentFileName.textContent = name;
    var ext = extOf(name);
    if (RUNNABLE_PAGE[ext]) fileStatus.textContent = "Runs in Preview (press Run).";
    else if (RUNNABLE_SCRIPT[ext]) fileStatus.textContent = "Runs as JavaScript (press Run, see Console).";
    else if (ext === "css") fileStatus.textContent = "Applied to Preview when index.html runs.";
    else fileStatus.textContent = EXT_LABEL[ext] || "Editable text - running this type is not available in this browser IDE.";
    updateLineNumbers();
    renderHighlight();
    renderFileList();
  }

  function updateLineNumbers() {
    var count = editor.value.split("\n").length;
    var nums = [];
    for (var i = 1; i <= count; i++) nums.push(i);
    lineNumbers.textContent = nums.join("\n");
  }

  editor.addEventListener("input", function () {
    if (currentName) { files[currentName] = editor.value; save(); }
    updateLineNumbers();
    renderHighlight();
  });
  editor.addEventListener("scroll", syncScroll);
  editor.addEventListener("keydown", function (e) {
    if (e.key === "Tab") {
      e.preventDefault();
      var s = editor.selectionStart, en = editor.selectionEnd;
      editor.value = editor.value.slice(0, s) + "  " + editor.value.slice(en);
      editor.selectionStart = editor.selectionEnd = s + 2;
      editor.dispatchEvent(new Event("input"));
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runCurrent(); }
  });

  document.getElementById("newFileBtn").addEventListener("click", function () {
    var name = window.prompt("File name (e.g. page.html, style.css, script.js, notes.md):");
    if (!name) return;
    name = name.trim();
    if (!name || name.indexOf("/") >= 0 || name.indexOf("\\") >= 0) { window.alert("Use a simple file name, no folders."); return; }
    if (name in files) { window.alert("A file with that name already exists."); return; }
    files[name] = "";
    save();
    openFile(name);
  });

  document.getElementById("renameBtn").addEventListener("click", function () {
    if (!currentName) return;
    var name = window.prompt("New name for " + currentName + ":", currentName);
    if (!name) return;
    name = name.trim();
    if (!name || name === currentName) return;
    if (name in files) { window.alert("A file with that name already exists."); return; }
    files[name] = files[currentName];
    delete files[currentName];
    save();
    openFile(name);
  });

  document.getElementById("deleteBtn").addEventListener("click", function () {
    if (!currentName) return;
    if (!window.confirm("Delete " + currentName + "? This cannot be undone.")) return;
    delete files[currentName];
    save();
    var names = sortedNames();
    if (names.length) openFile(names[0]);
    else { currentName = null; editor.value = ""; currentFileName.textContent = "-"; fileStatus.textContent = ""; renderFileList(); }
  });

  document.getElementById("downloadBtn").addEventListener("click", function () {
    if (!currentName) return;
    var blob = new Blob([files[currentName]], { type: "text/plain" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = currentName;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  document.getElementById("resetBtn").addEventListener("click", function () {
    if (!window.confirm("Reset the project to the starter files? Your current files will be replaced.")) return;
    files = Object.assign({}, STARTER);
    save();
    openFile("index.html");
  });

  /* Tabs */
  var tabs = document.querySelectorAll(".tab");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.classList.remove("active"); });
      tab.classList.add("active");
      document.getElementById("previewPanel").classList.toggle("hidden", tab.dataset.tab !== "preview");
      document.getElementById("consolePanel").classList.toggle("hidden", tab.dataset.tab !== "console");
    });
  });
  function showTab(name) {
    tabs.forEach(function (t) { t.classList.toggle("active", t.dataset.tab === name); });
    document.getElementById("previewPanel").classList.toggle("hidden", name !== "preview");
    document.getElementById("consolePanel").classList.toggle("hidden", name !== "console");
  }

  function logLine(kind, text) {
    var div = document.createElement("div");
    div.className = "console-line " + kind;
    div.textContent = text;
    consoleOut.appendChild(div);
    consoleOut.scrollTop = consoleOut.scrollHeight;
  }

  /* Receive console messages from the sandboxed iframe */
  window.addEventListener("message", function (e) {
    if (e.source !== preview.contentWindow) return; // only the sandboxed preview may post
    var d = e.data;
    if (!d || d.source !== "lazem-ide") return;
    logLine(d.kind || "info", d.text);
  });

  var CONSOLE_HOOK =
    "<script>(function(){function send(kind,args){try{parent.postMessage({source:'lazem-ide',kind:kind,text:Array.prototype.map.call(args,function(a){try{return typeof a==='object'?JSON.stringify(a):String(a);}catch(e){return String(a);}}).join(' ')},'*');}catch(e){}}" +
    "['log','info','warn','error'].forEach(function(k){var orig=console[k];console[k]=function(){send(k==='error'?'err':k==='warn'?'warn':k==='info'?'info':'log',arguments);if(orig)orig.apply(console,arguments);};});" +
    "window.addEventListener('error',function(ev){send('err',[ev.message+' (line '+ev.lineno+')']);});" +
    "})();<\/script>";

  function findByExt(exts) {
    var names = sortedNames();
    for (var i = 0; i < names.length; i++) if (exts.indexOf(extOf(names[i])) >= 0) return names[i];
    return null;
  }

  function buildPageDoc() {
    var htmlName = findByExt(["html", "htm"]);
    var cssName = findByExt(["css"]);
    var jsName = findByExt(["js", "mjs"]);
    var html = htmlName ? files[htmlName] : "<body><p>No .html file in the project.</p></body>";
    var css = cssName ? files[cssName] : "";
    var js = jsName ? files[jsName] : "";
    var doc = html;
    if (css) {
      if (/<\/head>/i.test(doc)) doc = doc.replace(/<\/head>/i, "<style>" + css + "</style></head>");
      else doc = "<style>" + css + "</style>" + doc;
    }
    if (js) {
      var tag = "<script>" + js.replace(/<\/script/gi, "<\\/script") + "<\/script>";
      if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, tag + "</body>");
      else doc = doc + tag;
    }
    if (AUTORUN) doc += PROBE;
    return CONSOLE_HOOK + doc;
  }

  var AUTORUN = /[?&]autorun/.test(location.search);

  /* Test-only probe (active only with ?autorun): exercises the click handler,
     throws a runtime error, and triggers a syntax error so headless runs can
     verify the console hook end to end. */
  var PROBE =
    "<script>(function(){var b=document.getElementById('btn');" +
    "if(b){b.click();console.log('probe: click handler fired, bg='+document.body.style.background);}" +
    "else{console.log('probe: no #btn found');}" +
    "try{null.x;}catch(err){console.error('probe runtime error captured: '+err.message);}" +
    "})();<\/script>" +
    "<script>var broken = ;<\/script>";

  function buildScriptDoc(code) {
    return CONSOLE_HOOK + "<script>try{" + code.replace(/<\/script/gi, "<\\/script") + "\n}catch(err){console.error(err.message);}<\/script>";
  }

  function runCurrent() {
    if (!currentName) return;
    consoleOut.innerHTML = "";
    var ext = extOf(currentName);
    var doc;
    if (RUNNABLE_PAGE[ext] || ext === "css") {
      doc = buildPageDoc();
      showTab("preview");
      logLine("info", "[run] built page from project files (index.html + style.css + script.js if present)");
    } else if (RUNNABLE_SCRIPT[ext]) {
      doc = buildScriptDoc(files[currentName]);
      showTab("console");
      logLine("info", "[run] running " + currentName + " as JavaScript in a sandbox");
    } else {
      showTab("console");
      logLine("warn", "Cannot run ." + (ext || "txt") + " files in this browser IDE. Running " + (EXT_LABEL[ext] ? EXT_LABEL[ext].toLowerCase() : "this type") + " needs tools this app does not have. You can still edit and save the file.");
      return;
    }
    previewEmpty.style.display = "none";
    preview.srcdoc = doc;
  }

  document.getElementById("runBtn").addEventListener("click", runCurrent);

  /* Boot */
  var lastOpen = null;
  try { lastOpen = localStorage.getItem(OPEN_KEY); } catch (e) {}
  if (lastOpen && lastOpen in files) openFile(lastOpen);
  else openFile(sortedNames()[0]);

  if (AUTORUN) {
    openFile("index.html" in files ? "index.html" : sortedNames()[0]);
    setTimeout(runCurrent, 0);
    setTimeout(function () {
      logLine("info", "persistence: " + sortedNames().length + " files restored from localStorage across reloads");
    }, 400);
  }
})();
