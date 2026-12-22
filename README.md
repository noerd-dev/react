# @noerd/react

> **This package is part of [noerd](https://github.com/noerd-dev/noerd-php)** — build business apps
> and admin panels with Laravel ([noerd.dev](https://noerd.dev)).
>
> You do not install it on its own. `php artisan noerd:install` adds it to your project, together
> with everything it needs. Start with the [noerd README](https://github.com/noerd-dev/noerd-php#installation).

`@noerd/react` is the frontend of noerd: the pages, lists, forms, fields, the shell and the modals,
drawn with React 19 on Inertia. The PHP package `noerd/framework` decides what a screen shows, from
your resources and their YAML; this package draws it.

## How it gets into your project

`noerd:install` takes care of it:

- adds `@noerd/react` to your `package.json`, in the release line that matches the installed
  version of `noerd/framework`, next to React, Inertia, Vite and Tailwind,
- writes noerd's own entry `resources/js/noerd/app.tsx` and stylesheet `resources/css/noerd.css`,
  beside your application's frontend, which stays untouched,
- adds noerd to your `vite.config` — or names the lines, when it cannot change the file safely — and
  builds the frontend when you ask it to.

The package ships as source; your project compiles it with its own Vite, React and Tailwind.

## Building with it

Most screens need no frontend code at all: a list, a form, a dialog or a dashboard is drawn from its
YAML. When you need more, the noerd documentation shows how:

- **Change a page:** a file in `resources/js/noerd/pages/` replaces the package page of the same name.
- **A page of your own:** a custom page (`php artisan noerd:make-custom-page`).
- **A field or a cell of your own:** registered in the `resources/js/noerd-module.ts` of your module.
- **A form theme:** `php artisan noerd:make-theme`.

Import from `@noerd/react/runtime` (`__()`, `ask()`, `flash()`), `@noerd/react/hooks` (`useSurface()`,
`useField()`, `useCustomPage()`, …) and the component paths listed under `exports` in
`package.json`. Every other path is internal and does not resolve.

## Contributing

This repository is developed together with `noerd/framework`. The rules for contributors are in
[AGENTS.md](AGENTS.md).

```bash
npm install
npm test              # vitest
npm run test:compiled # the same through the React Compiler
npm run typecheck
npm run lint
npm run check:package # a host built against the packed files
```

## License

See [LICENSE](LICENSE).
