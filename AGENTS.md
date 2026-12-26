# Venra

- `pkg/venra` is the framework, `pkg/view` the view language (compiler and HTML; it knows nothing of accounts, routes or the database), `app` the example application, `cli` the `venra` command, `editors/vscode` the extension for `.venra` files.
- Something one application needs goes in that application. The framework only gets what every application needs.
- A route must name its access. Refusals are `venra.Refusal`; faults are `venra.Trouble` and are logged, never shown in production.
- Never edit a released migration; add a new one.
- `pkg/view/src/scan.blood` decides how a value in a view is made safe. A place it does not know must refuse the value.
- What a view may do with a state is read in `pkg/view/src/states.blood` and done by `work` and `perform` in `pkg/view/src/browser.blood`. Both sides must give the same answer as Blood.
- When the view language changes, change `editors/vscode/syntaxes/venra.tmLanguage.json` and `docs/views.md` with it.
- When the framework's public API changes, change `cli/src/*_template.blood` with it.
- After edits: `blood check`, `blood test`. After changes to requests or answers also `tests/parity.sh`, and after changes to `/venra.js` or a page `tests/browser.sh`.
- `blood guide` explains the language, `blood guide list` its topics.
