# The Lazem IDE

A zero-dependency IDE that runs entirely in your browser. HTML, CSS and JavaScript run for real in a sandboxed preview; other file types stay editable with an honest note that running them is not available here. Built by Hazem with help from Instinct.

## Run it
Open index.html in a browser. No build step, no server needed.

## Features
- File list with new / rename / delete / download, auto-saved to localStorage (this device only)
- Editor with syntax highlighting (keywords, strings, comments, numbers, HTML tags) for HTML/CSS/JS/JSON, line numbers and Tab-key indenting
- Run (Ctrl+Enter): builds index.html + style.css + script.js into a live sandboxed preview; a lone .js file runs as a script with console output captured in the Console tab
- Console captures log/warn/error and runtime errors from your code
- Honest run labels: file types the browser cannot execute say so instead of pretending
- Saved / Not saved indicator: if browser storage is unavailable your edits stay in the tab and the app tells you to download your files before closing

## Tests
`node run-tests.mjs` - integrity and syntax checks.
