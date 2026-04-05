# Migration: React Admin → TanStack + Tailwind

This document describes the complete UI stack migration of Ketesa from React Admin / MUI / Emotion to TanStack Router / TanStack Query / Tailwind CSS / shadcn-compatible components.

## Why

React Admin is an opinionated framework that bundles routing, data fetching, forms, i18n, and UI components into a single package. As Ketesa grew beyond standard CRUD (custom pages, MAS support, etke.cc integrations, complex user edit with 13 tabs), React Admin became a constraint rather than an accelerator. The `sx` prop from MUI was used in virtually every component, making it impossible to swap the UI layer without also removing the framework.

The new stack gives us explicit control over every layer while keeping the bundle significantly smaller.

## Stack changes

| Layer | Before | After |
|-------|--------|-------|
| UI framework | `react-admin` 5.14 | Removed entirely |
| Components | `@mui/material` 7.3 | Tailwind CSS 4 + custom components |
| Icons | `@mui/icons-material` 7.3 | `lucide-react` 1.7 |
| CSS | `@emotion/react` + `@emotion/styled` (CSS-in-JS via `sx` prop) | Tailwind CSS 4 utility classes + CSS custom properties |
| Routing | `react-router-dom` 7.13 (via react-admin) | `@tanstack/react-router` 1.x |
| Data fetching | `react-admin` DataProvider + `@tanstack/react-query` | `@tanstack/react-query` 5.95 (direct) |
| Forms | `react-hook-form` 7.72 (via react-admin `SimpleForm`) | `react-hook-form` 7.72 (direct) + `zod` 4.3 |
| i18n | `ra-i18n-polyglot` + `ra-language-*` packages | `node-polyglot` (standalone) |
| Notifications | `react-admin` `useNotify` | `sonner` 2.0 |
| State | `react-admin` `useStore` (localStorage with `RaStore.*` prefix) | Custom store with `useSyncExternalStore` |
| Rich text | `@tiptap/react` 3.21 | `@tiptap/react` 3.21 (unchanged) |
| Auth | `oidc-client-ts` 3.5 | `oidc-client-ts` 3.5 (unchanged) |
| Build | Vite 8 | Vite 8 (unchanged, added `@tailwindcss/vite` plugin) |

### Packages removed (12)

```
react-admin  ra-core  ra-i18n-polyglot  ra-language-english  ra-language-french
@mui/material  @mui/icons-material  @mui/utils
@emotion/react  @emotion/styled
react-router  react-router-dom
```

### Packages added (12)

```
@tanstack/react-router  @tanstack/router-devtools
tailwindcss  @tailwindcss/vite  clsx  tailwind-merge
lucide-react  sonner  zod  node-polyglot
@tiptap/core  @tiptap/pm  @tiptap/extensions  (peer deps)
```

## Architecture changes

### Data layer — preserved, decoupled

The entire data layer (`src/providers/`) was kept intact. The only change was replacing 3 react-admin runtime dependencies with local equivalents:

| react-admin import | Replacement | File |
|--------------------|-------------|------|
| `fetchUtils.fetchJson()` | `src/providers/fetchJson.ts` (~50 LOC) | Thin wrapper around `fetch()` that returns `{ json, status, headers }` and throws `HttpError` on non-2xx |
| `HttpError` class | `src/providers/HttpError.ts` (~15 LOC) | `class HttpError extends Error { status, body }` |
| `withLifecycleCallbacks()` | `src/providers/withLifecycleCallbacks.ts` (~60 LOC) | Wraps DataProvider with before/after hooks per resource |

Type-only imports (`DataProvider`, `RaRecord`, `Identifier`, `DeleteParams`, etc.) were moved to `src/providers/types/ra-compat.ts`.

**Files modified:** `http.ts`, `matrix.ts`, `auth/index.ts`, `data/index.ts`, `data/synapse.ts`, `data/mas.ts`, `types/common.ts`, `types/mas.ts`

**Files unchanged:** `data/etke.ts`, `serverVersion.ts`, all utility files, `Context.tsx`, `resourceMap.ts`

### Routing — react-admin → TanStack Router

React Admin managed routing implicitly through `<Resource>` components and hash-based URLs (`#/users`). TanStack Router uses an explicit code-based route tree in `src/routerSetup.tsx` with:

- Type-safe route parameters and search params
- Auth guard in the root route (redirects to `/login` if no `access_token`)
- `AppShell` layout rendered in the root route wrapping all authenticated pages
- Path-based URLs (`/users`, `/rooms/!abc:example.com`) instead of hash-based

### i18n — ra-i18n-polyglot → node-polyglot standalone

The translation system was decoupled from react-admin:

- `src/i18n/provider.tsx` — New standalone provider using `node-polyglot` directly, with React context and hooks (`useTranslate`, `useLocale`, `useSetLocale`, `useLocales`)
- `src/i18n/en/base.ts` and `src/i18n/fr/base.ts` — The `ra.*` translation keys (previously imported from `ra-language-english` and `ra-language-french`) were inlined into local files
- All other language `base.ts` files were updated to import `TranslationMessages` from our local `types.d.ts` instead of `ra-core`
- Translation objects and keys are unchanged — all existing translations work as before

### State — useStore → useSyncExternalStore

React Admin's `useStore` hook stored values in localStorage under `RaStore.*` keys. The replacement in `src/store/index.tsx`:

- Uses React's `useSyncExternalStore` for proper reactivity
- Reads from `app.*` keys with fallback to legacy `RaStore.*` keys
- Writes to both key prefixes during transition for backward compatibility

### Notifications — useNotify → sonner

`src/hooks/useNotify.ts` wraps `sonner`'s `toast()` with automatic translation of message keys.

### Styling — MUI sx prop → Tailwind CSS

The MUI theme (`src/assets/theme.ts`, 427 lines) was translated into CSS custom properties in `src/styles/globals.css`:

- Light theme: primary `#1858D5`, background `#F5F5F5`
- Dark theme: primary `#F49300`, background `#0C1318`
- Sidebar colors, fonts (Work Sans headings, Inter body), border radius, etc.

Dark mode is managed by `src/components/layout/ThemeProvider.tsx` which toggles the `dark` class on `<html>` and persists the preference to localStorage.

## File organization

### Before

```
src/
├── App.tsx                    (react-admin <Admin> wrapper)
├── resources/                 (react-admin <Resource> CRUD views)
│   ├── users/                 (List, Edit, Create — 2105 LOC total)
│   ├── rooms/                 (List, Show — 978 LOC)
│   ├── reports/               (List, Show)
│   ├── mas/                   (7 session list views)
│   └── ...
├── components/
│   ├── layout/                (AdminLayout, Footer, LoginFormBox)
│   ├── users/buttons/         (14 action button components)
│   ├── users/fields/          (AvatarField, EditableAvatarField)
│   ├── media/                 (5 media management components)
│   ├── rooms/                 (RoomMessages, RoomHierarchy)
│   ├── etke.cc/               (15+ custom pages and components)
│   └── user-import/           (CSV import flow, 10 files)
├── pages/
│   ├── LoginPage.tsx          (626 LOC)
│   └── MASPolicyDataPage.tsx
└── assets/theme.ts            (MUI theme, 427 LOC)
```

### After

```
src/
├── App.tsx                    (QueryClient + ThemeProvider + TranslationProvider + RouterProvider)
├── routerSetup.tsx            (TanStack Router route tree, all routes defined here)
├── pages/                     (all page components, organized by feature)
│   ├── auth/                  (LoginPage, AuthCallback)
│   ├── users/                 (UserList, UserCreate, UserEdit + tabs/ + buttons/ + fields/)
│   ├── rooms/                 (RoomList, RoomShow + tabs/ + buttons/)
│   ├── reports/               (ReportsList, ReportShow)
│   ├── destinations/          (DestinationsList)
│   ├── registration-tokens/   (TokenList, TokenCreate, TokenEdit)
│   ├── scheduled-tasks/       (ScheduledTasksList)
│   ├── statistics/            (DatabaseRoomStats, UserMediaStats)
│   ├── room-directory/        (RoomDirectoryList)
│   ├── mas/                   (8 MAS pages)
│   ├── etke/                  (ServerStatus, ServerActions, Billing, Support, Notifications, schedules/)
│   ├── import-users/          (UserImport + card components)
│   └── media/                 (DeleteMedia, PurgeRemote, Protect, Quarantine, ViewMedia)
├── components/
│   ├── layout/                (AppShell, Sidebar, Header, ThemeProvider, EtkeAttribution)
│   └── shared/                (DataTable, Pagination, ResourceList, MobileList, ResourceForm,
│                               ConfirmDialog, EmptyState, SearchInput, RichTextEditor)
├── hooks/                     (useResourceList, useResourceOne, useResourceManyRef,
│                               useResourceMutation, useNotify, useDataProvider, useAuth,
│                               useScheduledCommands, useRecurringCommands)
├── store/                     (localStorage-backed reactive store)
├── i18n/
│   ├── provider.tsx           (standalone Polyglot provider + hooks)
│   └── {en,de,fa,fr,...}/     (translation files, unchanged)
├── providers/                 (data layer, unchanged except import swaps)
│   ├── fetchJson.ts           (replaces fetchUtils.fetchJson)
│   ├── HttpError.ts           (replaces react-admin HttpError)
│   ├── withLifecycleCallbacks.ts
│   └── types/ra-compat.ts     (local type definitions)
├── styles/globals.css         (Tailwind + CSS custom properties for theming)
└── lib/utils.ts               (cn() utility for Tailwind class merging)
```

## Custom hooks replacing react-admin

| react-admin | New hook | Location |
|-------------|----------|----------|
| `<List>` + `useListContext` | `useResourceList` | `src/hooks/useResourceList.ts` |
| `<Show>/<Edit>` auto-fetch | `useResourceOne` | `src/hooks/useResourceOne.ts` |
| `<ReferenceManyField>` | `useResourceManyRef` | `src/hooks/useResourceManyRef.ts` |
| `useCreate` / `useUpdate` / `useDelete` | `useCreateResource` / `useUpdateResource` / `useDeleteResource` | `src/hooks/useResourceMutation.ts` |
| `useDataProvider` | `useDataProvider` | `src/hooks/useDataProvider.ts` |
| `useNotify` | `useNotify` | `src/hooks/useNotify.ts` |
| `useLogin` / `useLogout` | `useLogin` / `useLogout` | `src/hooks/useAuth.ts` |
| `useTranslate` | `useTranslate` | `src/i18n/provider.tsx` |
| `useLocale` / `useLocaleState` | `useLocale` / `useLocaleState` | `src/i18n/provider.tsx` |
| `useStore` | `useAppStore` | `src/store/index.tsx` |
| `useRedirect` | `useNavigate` | `@tanstack/react-router` (direct) |
| `useRecordContext` | Props drilling / direct query | n/a |

## Shared UI components replacing react-admin + MUI

| react-admin / MUI | New component | Location |
|-------------------|---------------|----------|
| `<DatagridConfigurable>` | `<DataTable>` | `src/components/shared/DataTable.tsx` |
| `<SimpleList>` | `<MobileList>` | `src/components/shared/MobileList.tsx` |
| `<List>` (full composition) | `<ResourceList>` | `src/components/shared/ResourceList.tsx` |
| `<SimpleForm>` / `<Edit>` / `<Create>` | `<ResourceForm>` | `src/components/shared/ResourceForm.tsx` |
| `<Pagination>` | `<Pagination>` | `src/components/shared/Pagination.tsx` |
| `<Confirm>` | `<ConfirmDialog>` | `src/components/shared/ConfirmDialog.tsx` |
| `<SearchInput>` | `<SearchInput>` | `src/components/shared/SearchInput.tsx` |
| Empty state from RA | `<EmptyState>` | `src/components/shared/EmptyState.tsx` |
| `<Admin>` + `<Layout>` + `<AppBar>` + `<Menu>` | `<AppShell>` + `<Sidebar>` + `<Header>` | `src/components/layout/` |
| MUI `<Dialog>` | Inline Tailwind modals | Used in ConfirmDialog and action buttons |
| MUI `<Tabs>` | Tailwind tab bar | Inline in each page that needs tabs |
| MUI `sx={{...}}` | Tailwind utility classes | Everywhere |

## User Edit decomposition

The most complex file (`src/resources/users/Edit.tsx`, 1531 LOC) was decomposed into 13 focused components:

```
src/pages/users/UserEdit.tsx           — Tab shell + form wrapper (~150 LOC)
src/pages/users/UserEditToolbar.tsx    — Save + action buttons
src/pages/users/tabs/
  ProfileTab.tsx                       — Display name, avatar, admin, lock, deactivate toggles
  ThreepidsTab.tsx                     — Email/phone third-party IDs
  SSOTab.tsx                           — External auth provider IDs
  MASSessionsTab.tsx                   — 4 sub-tabs for MAS session types
  DevicesTab.tsx                       — User devices list
  ConnectionsTab.tsx                   — IP/user-agent connection history
  MediaTab.tsx                         — User uploaded media
  RoomsTab.tsx                         — Rooms the user has joined
  MembershipsTab.tsx                   — Room membership status
  PushersTab.tsx                       — Push notification endpoints
  FeaturesTab.tsx                      — Experimental feature toggles
  RateLimitsTab.tsx                    — Rate limit overrides
  AccountDataTab.tsx                   — Raw account data JSON viewer
```

## VS Code setup

The project uses Yarn PnP (Plug'n'Play). For VS Code to resolve modules correctly:

1. The Yarn SDK is installed at `.yarn/sdks/` (generated via `yarn dlx @yarnpkg/sdks vscode`)
2. `.vscode/settings.json` points TypeScript to the workspace SDK
3. On first open, VS Code will prompt to use the workspace TypeScript version — select **"Use Workspace Version"**

## Build output

The production build (via `yarn build`) produces:

| Chunk | Size (gzip) | Contents |
|-------|-------------|----------|
| `main` | ~47 KB | Application code |
| `react` | ~60 KB | React + ReactDOM |
| `vendor` | ~265 KB | TanStack Query/Router, node-polyglot, papaparse, etc. |
| Locale chunks (×9) | ~10-16 KB each | Lazy-loaded translation files |

Total: **~370 KB gzipped** (down from ~550 KB+ with react-admin + MUI)
