# The noerd specification

What every noerd backend answers alike, whatever language it is written in: the same YAML, the same
pages, the same REST API and MCP tools. A backend conforms when it passes every case here.

| File | What it holds |
|---|---|
| `record.json` | the made-up record type: its table, the rows it starts with, the people |
| `app-configs/spec/` | its screens: a list, a grouped view of it, a form and a dialog |
| `cases/*.json` | the requests and what they must answer, one file per channel |
| `answers.json` | the two answers of every call: a write `{flash, redirect, close, data?}` and a refusal `{message, conflict, errors?}` |
| `../contract/` | the complete page objects `@noerd/react` renders |

The keys a YAML may hold are the JSON Schema `resources/schema/app-configs.json` of `noerd/framework`.

## A case

- `as`: `member`, `reader` (may only read) or `guest` (nobody is signed in).
- `channel`: `screen`, `api` or `mcp`. The screen request of a `frame` carries `X-Noerd-Frame: {frame}`,
  `Accept: application/json` and `X-Requested-With: XMLHttpRequest`.
- `request`: `method`, `path`, `body`, or `tool` and `arguments` on MCP.
- `expect`: `status`, `component`, `props` (paths in the page props), `json` (paths in the body), `has` and
  `missing` (paths with and without a value), `error` (MCP), `stored` (columns of the record `id`, of the
  newest one without it) and `count` (rows of the tenant afterwards).
- `{1}`, `{2}`, `{3}` are the ids of the seeded rows, `{foreign}` the row of another tenant, `{new}` the
  newest row. Every case starts with the seeded rows.

## The operations

A step is described by its name, its input, whether it reads or writes, the permission it needs and its
channels. Every channel runs the same operation: find the step, check the channel, the tenant, the
permission and the input, run it in one transaction, answer.

| Operation | Permission | Screen | REST | MCP |
|---|---|---|---|---|
| list | read | `GET {uri}` | `GET /api/resources/{plural}` | `list_{plural}` |
| get | read | `GET {uri}/{id}` | `GET /api/resources/{plural}/{id}` | `get_{key}` |
| create | create | `POST {uri}` | `POST /api/resources/{plural}` | `create_{key}` |
| update | write | `PUT {uri}/{id}` | `PATCH /api/resources/{plural}/{id}` | `update_{key}` |
| delete | delete | `DELETE {uri}/{id}` | `DELETE /api/resources/{plural}/{id}` | `delete_{key}` |

REST serves these five operations only: an action, a dialog or a lookup has no address there (404).

REST wraps a record in `data`; MCP answers it plainly. Both answer only what the YAML of the list or the
form shows.

## The frame protocol

A modal is the page of its address, loaded with `X-Noerd-Frame: modal`. A write from a frame answers JSON in the
one form of `answers.json`: `flash`, `redirect` (where it leads, null: stay and read again), `close` and, for a step
or a tool, `data`. A refusal answers its status with `{message, conflict, errors?}` — 422 with `errors` for a value,
422 with `message` for the domain, 409 with `conflict: true` for a record somebody else changed, 403 for a missing
permission, 404 for a record that does not exist — on the screen and over REST alike, and its text as an error on
MCP. An ended session is a 401; never a redirect, so nothing entered is lost.

## Filling in while editing

`POST {uri}/changed` answers what follows from an edited value: `{values, relations?}`. `relations` names the
record behind every relation field among the values, by field name: `{id, title, record}`. A form shows a title
only while it holds the same `id`.

## Saving over a conflict

A `PUT` without `version` is never a conflict and changes only the fields it sends. "Save anyway" of the form
relies on both: it sends the fields the person changed, every other one keeps the stored value.

## The dialog

`finish_spec_tasks` takes a `note`, writes it to every ticked record, sets their `status` to `done` and answers
"The tasks were finished.". A task that is `done` already refuses it with "The task is done already.".

## The browser tests

`../browser/` drives the same application in a browser. A backend that runs them serves the screens above and, for
the tests alone, `GET /_spec/start`: it puts the seeded rows back with the ids 1 to 3 and signs in the member
(user name `member`, password `secret-password`), or nobody with `?as=guest`.

The runner for PHP is `tests/Contract/SpecificationTest.php` of the development host, the browser tests run there
with `npm run test:browser` (`playwright.config.ts`, `tests/Browser/`; once `npx playwright install
chromium-headless-shell`). They use a database file and a server of their own.
