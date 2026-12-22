# AGENTS.md — contributing to @noerd/react

`@noerd/react` is the frontend of noerd: the pages, list, form, field, shell and modal components,
drawn with React 19 on `@inertiajs/react` 3.

## Structure

- The server names pages and elements by their paths (`pages/noerd/Apps.tsx`,
  `fields/themes/default/checkbox.tsx`) — never rename, merge or split such a file without the backend.
- `core/` holds the behaviour of forms, lists, frames, modals and uploads without a component. It
  imports nothing but its own files (`tests/core/core-boundary.test.ts`); a component only draws it.
- `runtime/` binds `core/` to React and Inertia. Pages and modules import what is called outside of a
  component from `runtime` (`ask()`, `flash()`, `postAction()`, `__()`) and every hook from `hooks`.
- Only `components/ui/` imports `@ui-sdk/*` (read
  `node_modules/@ui-sdk/react/docs/`). Icons come from `lucide-react` (`components/ui/lucide.ts`).
- Markup, `data-*` attributes and ARIA are a contract: tests and the browser suite select by them.
- Texts through `__()` / `transChoice()` of `runtime/i18n`.

## Public surface

- `package.json` `exports` names every path a host or a module may import; anything else does not
  resolve. A new path there is a promise: prefer an export of `@noerd/react/runtime` or
  `@noerd/react/hooks`. Inside the package, files import each other relatively.
- `npm run check:package` builds a host against the packed files and holds the size of `app.js` and
  `app.css` to a budget.

## State

- State of `core/` is created ONCE per component with `useCore(() => createX(...))` from
  `runtime/host`, or with `useCoreView()` when the component reads its properties while it renders.
  A factory taking `Derived<T>` of a prop gets `usePropDerived(props.x)`; a getter of a prop gets
  `() => latest.current` with `const latest = useLatest(props.x)`.
- The React Compiler may compile every component, so what is read while rendering has to change its
  identity. Module-level state of `core/` (`flashMessages`, `question`, `modals`, …) is read through
  `useWatched(() => …)`, never directly. A view is never the dependency of an effect: use
  `useLatest()`. Never write a ref while rendering.
- State a person edits on top of a value of the server is `useDraft(stored)`, the rows of an editable
  table `useRows(rows, write)`. Other local UI state: `useState` / `useMemo` / `useRef`.
- A context (`ModalContext`, `ListContext`, …) is exported with its hook from the same file.

## Looks

- A theme is its `look.tsx` (classes and the row): `runtime/looks.ts` registers an element of
  `components/detail/look.tsx` per name for it, a file beside it replaces one. After a change of a
  `theme.yml` run `node scripts/build-themes.js` and copy `themes.json` to `resources/` of `noerd/framework`.
- No `!` to win against a part: `Button` has the variant `bare` and the size `none`, a `TextInput` or
  `SelectInput` gives up its margin when the class names one.
- A control shown on hover is visible on touch screens and on focus:
  `group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0`.
- A layer of the page (the shell, a modal) carries `LAYER_ATTRIBUTE`, so an open trap makes the others
  `inert`. Every control without a visible text has an `aria-label`.

## Props

- Props are typed on the function component. The content is `children`, a named part a prop
  `foo?: ReactNode`, one that needs data a render prop `foo?: (scope) => ReactNode`.
  `cells?: Record<string, (scope) => ReactNode>` draws the cells of a list by field,
  `panels?: Record<string, (scope) => ReactNode>` the panels of a form.
- A value is `value` + `onChange(value)`, a further one `foo` + `onFooChange`; an event is `onSelect?.(x)`.
- A field element (`fields/**`) gets `FieldProps` and binds through `useField()`.
- `dangerouslySetInnerHTML` only for HTML the server sanitized.

## Pages

- A page is the default export; Inertia hands it the page props. Layouts are set by `createNoerdApp`.
- A custom page: `useCustomPage(custom)` / `usePageResources(custom)` take the prop itself (not a getter).

## Tests

- Vitest + `@testing-library/react` in `tests/*.test.tsx`, the core in `tests/core/`.
  `tests/contract.test.tsx` renders every fixture of `testing/contract`.
- The browser tests of `testing/browser` run in the development host (`npm run test:browser`).
- Run `npm test`, `npm run test:compiled` (the same tests through the React Compiler),
  `npm run typecheck` and `npm run lint` — all must be clean.
