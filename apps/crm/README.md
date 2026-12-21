# CRM client (legacy Angular 6)

This app lives in the monorepo but is **not managed by Nx** (it is listed in the root `.nxignore`).
It has its own `package.json` and `package-lock.json` and must be installed and run from this folder.

## Requirements

- **Node.js 10** (see `.nvmrc`) with npm 6. Newer Node versions fail:
  `node-sass` 4.9 has no binaries for Node 11+, and the dev server needs the removed `http_parser` module.
- On Apple Silicon, Node 10 runs only as x64 under Rosetta 2.

## Run

```sh
arch -x86_64 zsh          # Apple Silicon only
cd apps/crm
nvm use                   # picks Node 10 from .nvmrc
npm install
npm start                 # http://localhost:4200, /api is proxied to the PHP API
```

Start the API first (from the repo root, with Node 20+): `npx nx serve api`.

## Build

```sh
npm run build             # output in apps/crm/dist/crm-lang-school
```

The API contract the client expects is described in `docs/api-spec.md`.
