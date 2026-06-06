# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is this

Red X is a personal habit-streak tracker PWA. The core product is the **visual calendar** — a paper-textured monthly grid where completed days get a hand-drawn red marker cross animated onto them. The visual satisfaction of marking days is the point; stats are secondary.

## Commands

- `npm run dev` — start Vite dev server (http://localhost:5173)
- `npm run build` — type-check with vue-tsc then production build
- `npx vue-tsc --noEmit` — type-check only (no tests exist yet)

## Architecture

**Stack:** Vue 3 + TypeScript, Vite, Dexie (IndexedDB), Supabase, vite-plugin-pwa.

**Data flow is offline-first.** Dexie/IndexedDB is the primary store. Supabase syncs in the background — the app works fully offline. Sync is triggered on load and after every mutation (habit create/edit, entry log). See `src/db/sync.ts`.

**Cross-device linking** uses a `device_id` stored in localStorage (`redx-device-id`). Devices with the same ID share data via Supabase. There is no auth yet.

**Key data relationships:**
- `Habit` has local `id` (Dexie auto-increment) and `remoteId` (Supabase bigint). Both must be maintained.
- `Entry` links to `habitId` (local) for Dexie queries but uses `habit.remoteId` when pushing to Supabase.
- Entries are keyed by `[habitId+date]` compound index locally, and `unique(habit_id, date)` remotely.
- Streaks are computed from entries, never stored.

**Dexie schema versioning** is in `src/db/index.ts`. When adding indexed fields, bump the version number. Non-indexed fields don't need a version bump.

**Supabase schema** lives in `supabase/setup.sql`. Column names use snake_case (e.g. `rule_text`, `threshold_value`); TypeScript types use camelCase. The mapping happens in `src/db/sync.ts` push/pull functions.

**Quick-tap logging:** Habits without a numeric threshold can be marked done with a single tap (no dialog). Habits with a threshold always open the dialog to capture the value. This logic is in `CalendarGrid.vue`'s `onDayClick`.

## Design intent

The visual style is deliberately **bold and tactile** — paper textures, handwritten fonts (Patrick Hand, Caveat), hand-drawn marker crosses with per-cross randomness. Not minimalist. The `MarkerCross.vue` component generates unique SVG paths with randomized bezier curves and animates them with stroke-dasharray. A marker sound (`public/marker-stroke.mp3`) plays on the animation.

The "never miss twice" warning (pulsing today cell + message) only activates when there is at least one prior qualified entry — it doesn't show for brand-new habits with no history.
