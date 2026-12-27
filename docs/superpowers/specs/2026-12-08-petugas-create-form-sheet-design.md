# Design: Petugas create via bottom-sheet navigation (USR-1)

Date: 2026-12-08
Figma: "User - Create" (node 38-1564)

## Intent

Admin taps "Tambah Petugas" on the Petugas list screen and the create form
opens as a **native bottom sheet that is part of navigation** (Expo Router
`presentation: 'formSheet'`), matching the Figma frame. After creating an
account, the one-time generated password is shown before leaving the sheet.

## Why

- The previous inline `@expo/ui` `<BottomSheet>` hosted RN children through
  the SwiftUI/Compose bridge; taps inside it did not register (unresolved
  this session) and a successful create never displayed the generated
  password (data loss for the admin).
- Route-based formSheet hosts RN content directly (taps work), is
  deep-linkable, and replaces an orphaned, unreachable screen
  (`src/app/admin/petugas-create.tsx`) that already had the right flow.

## Goals

- Working taps inside the sheet.
- One-time password shown exactly once after create (already implemented in
  the orphaned route — kept).
- Visual match to Figma: sheet title "Tambah Petugas", Nama field,
  Username field, "Peran sebagai ..." dropdown showing "Petugas Parkir",
  red pill "Tambah" button.
- Typecheck and lint pass (current code fails with 3 errors).

## Non-goals / anti-goals

- No real role creation: the app will not create Admin accounts (backend
  `admin-create-user` keeps hardcoding `role: 'penjaga'`).
- No real email login: the synthetic `username@parkir.local` flow stays.
- No backend changes at all.

## Approaches considered

1. **Route-based formSheet (picked)** — `router.push` to a stack screen
   with `presentation: 'formSheet'`. Native sheet, RN-hosted content,
   navigation-integrated. Reuses the orphaned route's create + password
   logic.
2. Inline `@expo/ui` BottomSheet (rejected) — the tap-swallowing bug lives
   here; fix effort unknown, and the password display still needs solving.
3. Plain RN `Modal` styled as a sheet (rejected) — not navigation, no
   detents/deep-linking, reinvents what formSheet gives for free.

## Decisions made with the user

- Synthetic username flow: admin types a username; login email is
  `username@parkir.local`.
- Role dropdown shows only "Petugas Parkir" (decorative but correct-looking;
  real role creation is a non-goal).
- Replace the inline BottomSheet; remove the `GroupButtonInput` usage from
  this flow (that component stays in its own debug state, out of scope).

## Left to the builder

- Dropdown implementation: lightweight custom Pressable-based picker in the
  route screen (single option; expandable later). No new dependency.
- Exact spacing per Figma within the existing design tokens
  (`Brand`, `FontFamily`, `Radius`).
- Verification: repo has no test framework; verify with
  `npx tsc --noEmit`, `npx expo lint`, and a manual run in Expo Go
  (open sheet, create account, see password, dismiss).
