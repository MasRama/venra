# Venra for VS Code

Support for `.venra` views, the templates of [Venra](https://github.com/MasRama/venra):

- colours for HTML, directives such as `@for`, and the Blood inside `{{ }}`;
- folding from a directive to its `@end`;
- snippets: type `@view`, `@for`, `@if`, `@match`, `@wrap`, `@slot` or `form`;
- Emmet, and `{{-- --}}` for the comment shortcut.

It works in VS Code and the editors based on it. For `.blood` files, install [Blood's own extension](https://github.com/anomalyco/blood/tree/dev/editors/textmate).

## Install

Download `venra.vsix` from the [latest release](https://github.com/MasRama/venra/releases/latest), then:

```sh
code --install-extension venra.vsix
```

To build it yourself, run `npm ci && npm run package` in this folder.
