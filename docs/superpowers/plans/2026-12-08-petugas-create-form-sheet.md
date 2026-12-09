# Petugas Create via formSheet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** "Tambah Petugas" navigates to the create form as a native bottom sheet (Expo Router `presentation: 'formSheet'`) matching Figma "User - Create", and the one-time password is shown after create.

**Architecture:** A new `src/app/admin/_layout.tsx` wraps the existing `(tabs)` in a native Stack and presents the existing but orphaned `petugas-create` route as a formSheet. The tab screen drops its inline `@expo/ui` BottomSheet (source of the tap-swallowing bug) and pushes the route instead; the list refreshes on focus.

**Tech Stack:** Expo Router (Stack, `useFocusEffect`), React Native, Supabase edge function `admin-create-user` (unchanged).

**Spec:** `docs/superpowers/specs/2026-12-08-petugas-create-form-sheet-design.md`

## Global Constraints

- No backend changes; `admin-create-user` keeps hardcoding `role: 'penjaga'`.
- Synthetic login email `username@parkir.local` built from the username.
- No new dependencies.
- Design tokens only: `Brand`, `FontFamily`, `Radius` from `@/constants/theme`.
- Indonesian UI copy consistent with existing screens.
- Verification is `npx tsc --noEmit` + `npx expo lint` (repo has no test framework — recorded decision in the spec).

## Review Focus

- Double-create: tapping "Tambah" twice while `busy` must not create two accounts — `busy` gate in `handleCreate` (pinned by code review, no automated test infra).
- Back-navigation without create: dismissing the sheet must never show the password view or mutate the list.
- Stale list: after create + "Selesai", the list must include the new account (focus-refresh in Task 3).
- Keyboard: with `sheetAllowedDetents: 'fitToContents'`, the Email/Username input must stay visible when the keyboard opens; if the sheet clips, fall back to `sheetAllowedDetents: [0.6, 1]` (manual Expo Go check, Task 3).
- Type safety: `npx tsc --noEmit` must end with zero errors including `group-button-input.tsx` (currently 3 errors).

---

### Task 1: Admin Stack layout with formSheet presentation

**Files:**
- Create: `src/app/admin/_layout.tsx`

**Interfaces:**
- Consumes: existing routes `src/app/admin/(tabs)/_layout.tsx` (Tabs) and `src/app/admin/petugas-create.tsx`.
- Produces: route `/admin/petugas-create` presented as a bottom sheet; tab screens unchanged visually.

- [ ] **Step 1: Create `src/app/admin/_layout.tsx`**

Use `Stack` from `expo-router` with `headerShown: false` on all screens (each screen renders its own header). Register `(tabs)` plain, and `petugas-create` with:

```tsx
<Stack.Screen
  name="petugas-create"
  options={{
    presentation: 'formSheet',
    sheetAllowedDetents: 'fitToContents',
    headerShown: false,
  }}
/>
```

- [ ] **Step 2: Verify typecheck**

Run: `cd scanpark-app && npx tsc --noEmit`
Expected: same 3 pre-existing errors (petugas.tsx:185, group-button-input.tsx:67,92), no new ones.

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/_layout.tsx
git commit -m "feat(admin): present petugas-create as native formSheet"
```

### Task 2: Rewrite petugas-create to match Figma "User - Create"

**Files:**
- Modify: `src/app/admin/petugas-create.tsx` (full rewrite of render + styles; `generatePassword` and `handleCreate` logic kept as-is)

**Interfaces:**
- Consumes: `Button` (`label`, `loading`, `onPress`), `TextInput` (`label`, `placeholder`, `value`, `onChangeText`, `autoCapitalize`, `autoCorrect`) from `@/components/ui/*`; `Brand`, `FontFamily` from `@/constants/theme`; supabase `admin-create-user` invoke.
- Produces: a self-contained create screen; no exports other than the default route component. `useRouter().back()` on finish.

- [ ] **Step 1: Rewrite the form render**

Structure top-to-bottom inside the sheet (no `flex: 1` on the container — `fitToContents` needs intrinsic sizing; use plain `View` with padding):

1. Title `Tambah Petugas` — `FontFamily.bold`, size 24.
2. `TextInput label="Nama"` placeholder "Nama lengkap".
3. `TextInput label="Username"` placeholder "username", `autoCapitalize="none"`, `autoCorrect={false}`.
4. Role field: a bordered field visually matching `TextInput` (height 48, radius from `Radius` token, border `Brand.border`) rendering "Petugas Parkir" with a `Feather`/lucide `ChevronDown` icon at the end. It is a `Pressable` whose only option is the value it shows, so the press is a no-op — placeholder for a real picker later. Label: "Peran sebagai ...".
5. Hint line: `Email login otomatis: {username || 'username'}@parkir.local` (existing copy).
6. `Button label="Tambah" loading={busy} onPress={handleCreate}`.

Keep the existing success view (`Petugas Dibuat` + one-time password + "Selesai" → `router.back()`) unchanged in behavior; since the sheet is `fitToContents`, the success box may drop `SafeAreaView` in favor of plain padding so the sheet hugs content.

- [ ] **Step 2: Type all props**

No `any`. Component props: none (route screen). State: `name: string`, `username: string`, `busy: boolean`, `created: { password: string } | null`.

- [ ] **Step 3: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: 2 remaining pre-existing errors (group-button-input.tsx), no new ones.

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/petugas-create.tsx
git commit -m "feat(admin): match petugas create form to Figma User-Create"
```

### Task 3: Rewire petugas tab screen to push the sheet

**Files:**
- Modify: `src/app/admin/(tabs)/petugas.tsx`

**Interfaces:**
- Consumes: route `/admin/petugas-create` (Task 1), `useFocusEffect` from `expo-router`.
- Produces: list screen with no BottomSheet; its `load()` reused by the focus effect.

- [ ] **Step 1: Replace the BottomSheet with navigation**

- "Tambah Petugas" `Pressable` `onPress` becomes `router.push('/admin/petugas-create')` (`useRouter` from `expo-router`).
- Delete: `BottomSheet` import + JSX, `showForm`, `name`, `username`, `created` states, `handleCreate`, `GroupButtonInput` import + JSX, styles `bottomSheetContent`, `labelAdd`.

- [ ] **Step 2: Refresh the list on focus**

Replace the `useEffect` fetch with `useFocusEffect(useCallback(load, []))` so returning from the sheet shows the new account. Keep `load` exactly as defined.

- [ ] **Step 3: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: 2 remaining errors (group-button-input.tsx only).

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/(tabs)/petugas.tsx
git commit -m "feat(admin): open petugas create via formSheet navigation"
```

### Task 4: Fix group-button-input typing (unblock zero-error typecheck)

**Files:**
- Modify: `src/components/ui/group-button-input.tsx`

**Interfaces:**
- Consumes: `ButtonProps`, `ButtonVariant` from `./button`.
- Produces: typed `GroupButtonInputProps { label: string; options: { label: string; value: string }[]; selected?: string; onSelect?: (value: string) => void; variant?: ButtonVariant }`; unused elsewhere but must compile.

- [ ] **Step 1: Restore the real component**

- Replace the hardcoded "Cok"/"Cik" Pressables and commented code with the `options.map` render (keyed by `option.value`), pressed style `styles.selected` when `selected === option.value`, `onPress={() => onSelect?.(option.value)}`, guarded by `inert` like `button.tsx` does.
- Type the component with the props above (no `any`), `variant` defaults to `'primary'`; `labelStyles[variant]` indexing then typechecks.

- [ ] **Step 2: Verify typecheck + lint**

Run: `npx tsc --noEmit && npx expo lint`
Expected: zero errors, zero warnings in touched files.

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/group-button-input.tsx
git commit -m "fix(ui): restore typed GroupButtonInput options render"
```

### Task 5: Manual verification in Expo Go

**Files:** none.

- [ ] **Step 1: Run and verify the whole flow**

Run: `npx expo start` → open in Expo Go.
Check, in order: list loads; "Tambah Petugas" opens a bottom sheet (not a full modal); form matches Figma order (Nama, Username, Peran, Tambah); keyboard does not clip the inputs; typing a username updates the `@parkir.local` hint; "Tambah" creates the account; password view shows once; "Selesai" returns and the list contains the new account; swiping the sheet down mid-form shows no password and leaves the list untouched.

- [ ] **Step 2: Report result to the user with any Figma deviations**
