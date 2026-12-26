# Venra

- `pkg/venra` is the framework, `app` the example application, `cli` the `venra` command.
- Something one application needs goes in that application. The framework only gets what every application needs.
- A route must name its access. Refusals are `venra.Refusal`; faults are `venra.Trouble` and are logged, never shown in production.
- Never edit a released migration; add a new one.
- `cli/src/view_scan.blood` decides how a value in a view is made safe. A place it does not know must refuse the value.
- When the framework's public API changes, change `cli/src/*_template.blood` with it.
- After edits: `blood check`, `blood test`. After changes to requests or answers also `tests/parity.sh`.
- `blood guide` explains the language, `blood guide list` its topics.
