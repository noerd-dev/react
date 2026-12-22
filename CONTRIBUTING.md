# Contributing to @noerd/react

Thank you for helping. The rules of the code base stand in [`AGENTS.md`](AGENTS.md); this page is
the short way in.

## Set up

```bash
git clone https://github.com/noerd-dev/react.git
cd react
npm ci
```

To try a change in an application, use the package from a host project that runs
`noerd/framework` (as a git submodule or with `npm link`).

## Tests and types

```bash
npm test               # vitest run
npm run test:compiled  # the same tests, compiled by the React Compiler
npm run typecheck      # tsc, the sources once more with stricter options
npm run lint
npm run format:check
npm run check:package  # a host built against the packed files, with a size budget
```

All must be clean. Every change comes with a test; `tests/contract.test.tsx` renders
every fixture of `testing/contract`.

## Pull requests

- Never push to `main`. Create a feature branch, push it and open a pull request against `main`;
  it is squash-merged once the checks are green.
- A commit message is one concise sentence describing the change.
- Do not add or change dependencies in `package.json` without agreeing on it first in an issue.
- The file paths of `pages/` and `fields/` are a contract with the backend — never rename, merge or
  split one without the backend.
- A change users notice is listed in [`CHANGELOG.md`](CHANGELOG.md) under "Unreleased".

## Documentation

`README.md` describes the current state only: no upgrade guides, no version history. A changed
feature changes it in the same pull request.

## Security

Never report a vulnerability in a public issue. Follow [`SECURITY.md`](SECURITY.md).
