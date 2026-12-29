# Feast

When I first started programming in 2015, I'd frequently work with my friend Tim in his kitchen and sometimes we'd cook dinner with friends at the end of the day. This spawned the idea for this project, an app to coordinate cooking and sharing meals with friends. I started working on it using Django and React but didn't make much progress and got busy with freelance work.

Now that I have some experience under my belt I decided to hack together this idea. The idea is to continue development and flesh it out as I use it to coordinate and cook meals with friends.

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## How it works

There is no server. The app is a static React bundle in an S3 bucket behind
CloudFront, and the entire shared state is one JSON document — `meals/meal.json`
— in that same bucket. Browsers sign their own reads and writes with
unauthenticated credentials from a Cognito identity pool.

The code is arranged around that:

| Path | Responsibility |
| --- | --- |
| `src/domain/menu.ts` | What a menu is and how it changes. Pure, immutable, unit tested. |
| `src/services/config.ts` | Build-time environment variables, read in one place. |
| `src/services/menu-store.ts` | Reading and writing `meal.json`. Returns failures as values. |
| `src/hooks/use-menu.ts` | Loading, retrying and saving. Adopts an edit only once it is persisted. |
| `src/components/*` | Rendering. No knowledge of S3. |

Two consequences of this shape are worth knowing before building on it:

- **Last write wins.** S3 gives no compare-and-swap here, so if two people save
  at the same moment one of the two edits is lost. Fine for a dinner party;
  not fine if this ever grows past one.
- **The menu document is world-writable.** The identity pool is unauthenticated
  by design, so anyone who can load the page can rewrite `meal.json`. Nothing
  read back from it is trusted: `parseMenu` re-validates the whole document and
  drops anything malformed.

## Setup

```
yarn install
cp .env.example .env   # then fill in REACT_APP_IDENTITY_POOL_ID
```

See `.env.example` for what each variable does. They are inlined at build time,
so changing one requires a rebuild.

The toolchain is pinned to Create React App 4, whose webpack 4 does not run on
Node 17 or newer. Use Node 16 (see `.nvmrc`), as CI does.

## Available Scripts

Run these from the repo root; each delegates to the `feast-frontend` workspace.

### `yarn start`

Runs the app in development mode on [http://localhost:3000](http://localhost:3000),
reloading on edits and reporting lint errors in the console.

### `yarn test`

Runs the unit tests (Jest) for the domain and service layers. Fast, no browser.

### `yarn test:e2e`

Runs the Cypress component tests, which drive the real UI against a stubbed
S3. Specs are `*.cy.tsx`; unit tests are `*.test.ts`, so the two runners never
pick up each other's files.

### `yarn lint` / `yarn tsc`

ESLint and TypeScript. `yarn verify` runs lint, types and unit tests together —
the same checks CI runs.

### `yarn build`

Builds to `packages/frontend/build`, minified and content-hashed.

### `yarn deploy`

Syncs the build output to the S3 bucket named by `REACT_APP_FEAST_DOMAIN`.
Note that the sync must not use `--delete`: the menu document lives under
`meals/` in the same bucket.

## Infrastructure

This project is set up to deploy to AWS using terraform to manage required infrastucture. It is deployed to a S3 bucket as a static site behind CloudFront. It utilizes a Cognito Identity Pool to allow the application to post files back to the S3 bucket

When initilizing terraform the following values must be set
```
terraform init \
    -backend-config="bucket=$FEAST_TF_STATE_BUCKET" \
    -backend-config="key=$FEAST_TF_STATE_KEY" \
    -backend-config="profile=$FEAST_PROFILE"
```
