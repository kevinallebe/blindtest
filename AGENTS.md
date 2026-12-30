# Golden rules

1. **Always plan before coding.**
2. **Invent nothing.** When something is unclear or not specified, ask clear and concise questions.
3. **One step at a time.** After each implementation step, stop, say what can be tested manually, and wait for validation before committing and moving to the next step.
4. **Keep diffs minimal.** Only modify files directly relevant to the task. Do not refactor unrelated code or reformat entire files without asking first.

# Project overview

Music blindtest run by a host from their PC (projected on a TV), playing Spotify tracks. Players buzz from their phones with a separate Buzzer app. The UI and code comments are in French.

## Stack

React 19 (JavaScript, no TypeScript) + Vite, Bootstrap 5 / Bootstrap Icons plus one CSS file per component, Spotify Web Playback SDK and Web API (hand-written PKCE), socket.io-client, qrcode.react, Vitest + React Testing Library, oxlint. No router, no backend in this repo, persistence in `localStorage`.

## Layout (`app/src/`)

- `App.jsx`: wires the hooks together; `GameScreen` holds the round flow (`idle` → `playing` → `paused` → `revealed`) and keyboard shortcuts.
- `spotifyToken.js`: OAuth PKCE and token refresh.
- `services/`: Spotify API, socket, and `localStorage` access (`storage.js`, `scores.js`, `adminConfig.js`, keys prefixed `cbt_`).
- `hooks/`: state (player, queue, buzz socket, scores, timer, settings, branding, toast). State is passed down as props, there is no React Context.
- `components/`: UI, including `ScoreBoard/` and `SettingsModal/`.
- `utils/`: pure helpers. Tests sit next to the file they cover (`*.test.js(x)`).

## Buzzer server

Separate repo (`/Users/kevinallebe/Documents/Buzzer`, Express + Socket.IO), deployed on `buzzer.servebeer.com`. Changing a socket event means changing and redeploying that server too.

## Commands (run in `app/`)

`npm run dev`, `npm test -- --run`, `npm run lint`, `npm run build`. Configuration is in `app/.env` (see `.env.example`).

**Do not run `npm run format`**: it rewrites the whole project, and there is no Prettier config matching the current style (single quotes, no semicolons).

## Specs and pitfalls

- `docs/SPEC.md` (app) and `docs/SPEC_SCORES.md` (scores and teams) give the intent, but parts are outdated: the code is the reference. For example, reloading playlists no longer resets the party scoreboard.
- The app runs in `StrictMode`: keep state updater functions free of side effects like applying points (this once doubled scores).
- In the play handler, `activateElement()` must be called before any `await`, or the browser blocks audio.
