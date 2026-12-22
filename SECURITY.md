# Security Policy

## Supported versions

@noerd/react is in its `0.x` series. Security fixes are made on the latest minor release only;
update to it before reporting.

| Version | Supported |
|---------|-----------|
| latest `0.x` | yes |
| older | no |

## Reporting a vulnerability

Please do **not** open a public issue for a security problem. Report it privately through
GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. The report
stays visible to the maintainers only.

Include what you can of:

- the affected version (the `version` of `@noerd/react` in your `package-lock.json`),
- the page, field or component it concerns and the steps to reproduce it,
- what an attacker gains (script in another person's session, data of another tenant, …).

You get an answer within a week. Once a fix is released, the advisory is published with credit
to the reporter, unless you ask not to be named.

## Scope

In scope: this package — the pages, lists, forms, fields, modals and the runtime that talks to the
backend. Authorization and the data a page receives belong to `noerd/framework`; when you are
unsure, report it here.
