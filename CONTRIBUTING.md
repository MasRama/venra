# Contributing

Open an issue first for new commands, changes to the framework's public API and breaking changes. Small fixes can go straight to a pull request. Report vulnerabilities as [SECURITY.md](./SECURITY.md) describes, not in an issue.

## Setup

You need Linux, [Blood](https://github.com/anomalyco/blood) 0.0.23, Clang 16 or newer and lld. The tests also need Node 22 and Chrome.

```sh
git config core.hooksPath .githooks
scripts/verify
```

`scripts/verify` checks the code, runs the tests, uses the example application in headless Chrome (`tests/browser.sh`), then makes and starts a new application with the `venra` command on your latest commit. The hook runs it before each push.

`tests/parity.sh <folder>` compares the example application with [Nara](https://github.com/MasRama/nara), which must be installed and built in that folder (`npm ci && npm run build`). CI runs this on every pull request.

The VS Code extension is in `editors/vscode`. Test it there with `npm ci && npm test`.

## Pull requests

- One pull request solves one whole problem, with its tests and documentation.
- Branch from `main`: `feat/...`, `fix/...`, `docs/...`.
- The title is a [Conventional Commit](https://www.conventionalcommits.org/). It becomes the commit on `main` and, for `feat:` and `fix:`, a line in the changelog.
- Commits are signed. `main` takes squash merges with green CI only.

[AGENTS.md](./AGENTS.md) lists the design rules the checks cannot test.

## Releases

release-please keeps a release pull request open with the next version and changelog. Merging it tags the release and attaches the `venra` command. Do not edit versions or the changelog by hand.

Contributions are licensed under the [MIT License](./LICENSE).
