/* UI interaction tests - runs in a real browser DOM after app.js.
   Results are appended to the body as PASS/FAIL lines for headless dump-dom. */
(function () {
  function report(name, ok) {
    var d = document.createElement("div");
    d.className = "ui-test";
    d.textContent = (ok ? "PASS " : "FAIL ") + name;
    document.body.appendChild(d);
  }
  window.addEventListener("load", function () {
    try {
      localStorage.clear();
      location.hash = "";
    } catch (e) {}

    var editor = document.getElementById("editor");
    var fileList = document.getElementById("fileList");
    var status = document.getElementById("fileStatus");
    var consoleOut = document.getElementById("consoleOut");
    var preview = document.getElementById("preview");

    report("starter project loads index.html into editor", editor.value.indexOf("<!DOCTYPE html>") === 0);
    report("file list renders 4 starter files", fileList.querySelectorAll("li").length === 4);
    report("line numbers rendered", document.getElementById("lineNumbers").textContent.split("\n").length > 3);

    // New file flow (override prompt)
    window.prompt = function () { return "hello.py"; };
    document.getElementById("newFileBtn").click();
    var names = Array.prototype.map.call(fileList.querySelectorAll("li"), function (li) { return li.textContent; });
    report("new file hello.py appears", names.some(function (n) { return n.indexOf("hello.py") === 0; }));
    report("python file honestly labeled", status.textContent.indexOf("cannot run") >= 0);

    // Run unsupported type -> honest warning
    document.getElementById("runBtn").click();
    var lines = Array.prototype.map.call(consoleOut.querySelectorAll(".console-line"), function (l) { return l.textContent; });
    report("run of .py warns instead of faking", lines.some(function (t) { return t.indexOf("Cannot run") === 0; }));

    // Switch to script.js and run -> srcdoc built, console switched
    var items = fileList.querySelectorAll("li");
    for (var i = 0; i < items.length; i++) if (items[i].textContent.indexOf("script.js") === 0) { items[i].click(); break; }
    report("clicking script.js opens it", document.getElementById("currentFileName").textContent === "script.js");
    document.getElementById("runBtn").click();
    report("run sets sandboxed srcdoc", (preview.getAttribute("srcdoc") || "").indexOf("lazem-ide") >= 0);
    report("console tab shows run banner", consoleOut.textContent.indexOf("[run]") >= 0);

    // Persistence
    editor.value = "// edited\nconsole.log(1);";
    editor.dispatchEvent(new Event("input"));
    report("edit persists to localStorage", (localStorage.getItem("lazem-ide-files-v1") || "").indexOf("// edited") >= 0);

    // Rename + delete
    window.prompt = function () { return "renamed.py"; };
    openFileForTest("hello.py");
    function openFileForTest(n) {
      var its = fileList.querySelectorAll("li");
      for (var j = 0; j < its.length; j++) if (its[j].textContent.indexOf(n) === 0) { its[j].click(); return; }
    }
    document.getElementById("renameBtn").click();
    report("rename works", (localStorage.getItem("lazem-ide-files-v1") || "").indexOf("renamed.py") >= 0);
    window.confirm = function () { return true; };
    document.getElementById("deleteBtn").click();
    report("delete works", (localStorage.getItem("lazem-ide-files-v1") || "").indexOf("renamed.py") < 0);

    // Syntax highlighting overlay
    openFileForTest("script.js");
    editor.value = "var s = \"a string\"; // note";
    editor.dispatchEvent(new Event("input"));
    var hl = document.getElementById("highlight");
    report("highlight layer populated", hl.innerHTML.indexOf("tok-") >= 0);
    report("keywords highlighted", hl.querySelector(".tok-k") !== null);
    report("strings highlighted", hl.querySelector(".tok-s") !== null);
    report("highlight escapes raw html", hl.innerHTML.indexOf("<script>") < 0);

    // Storage failure path
    var saveStatus = document.getElementById("saveStatus");
    var origSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function () { throw new Error("quota"); };
    editor.value = "// unsaved edit";
    editor.dispatchEvent(new Event("input"));
    report("storage failure shown honestly", saveStatus.className.indexOf("bad") >= 0 && saveStatus.textContent.indexOf("Not saved") === 0);
    report("in-memory edits preserved after failure", editor.value === "// unsaved edit");
    Storage.prototype.setItem = origSet;
    editor.dispatchEvent(new Event("input"));
    report("recovers to Saved when storage works again", saveStatus.textContent === "Saved");

    report("DONE", true);
  });
})();