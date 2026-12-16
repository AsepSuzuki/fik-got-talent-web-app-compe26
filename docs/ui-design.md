# UI design system — "cyberlearn" TUI

Extracted from the Figma file **TUI Design System — Platform Belajar Cyber Security (Copy)**
(`NmLow9rn0zxTADZDbiYc13`), read via the Figma MCP on 16 Dec 2026.
Source of truth is the Figma file; this doc is the implementation contract.

Values below are **measured**, not eyeballed: fills, font sizes, and geometry come from
`get_design_context`. Everything marked *decide* is an open item (§13).

Frames: `01 Foundations` (3:2) · `02 Components` (3:79) · `03 Screen Onboarding` (3:160) ·
`04 Screen Soal Harian` (3:204) · `05 Screen Detail Soal Terminal` (3:237) ·
`06 Screen AI Helper Selesai` (3:269) · `07 Screen Login` (6:2) · `08 Screen Daftar` (11:37).

---

## 1. The idea in one paragraph

The whole product pretends to be one terminal window: a 56 px top bar with a `_ cyberlearn`
wordmark, a 36 px bottom status bar reading `INSERT onboarding` / `NORMAL soal harian`, and
content made of bordered panels whose title bars are drawn in ASCII (`┌─ JUDUL ────┐`).
Mono type everywhere except headings, which switch to Gabarito. No shadows, no gradients,
no rounded cards over 4 px. The terminal itself is just the same panel primitive with a
`#101416` well instead of a `#151C1F` surface.

## 2. Canvas and shell

| Item | Value |
|---|---|
| Screen frame | 1280 × 800 |
| Header | 56 px, `#1C2326` |
| Footer / status bar | 36 px, `#1C2326` |
| Content top | y = 92 (56 header + 36) |
| Content bottom | y = 764 (footer starts) |
| Content height | 708 px |
| Gutter | **64 px** on onboarding/soal-harian/helper/login/daftar, **48 px** on the detail screen — *decide: pick one, see §13* |
| Typical panel gap | 24 px vertical, 24–32 px horizontal |

**Header** (all screens): `_ cyberlearn` (18 px mono bold, `#6CBFBF`) at x 28 · screen label
(14 px mono medium, `#DADADA`, authored uppercase, e.g. `SOAL HARI INI`) at x 260 ·
right-aligned context line (12 px mono regular, `#B3B9B8`) ending 28 px from the right edge.

**Status bar**: left = mode + screen (`INSERT onboarding`, `NORMAL soal harian`,
`TERMINAL v86 xterm.js`, `AI HELPER`, `INSERT login`) in 12 px mono `#B3B9B8` at x 28;
right = key hints (`[Enter] lanjut  [Tab] pindah pilihan`) in 12 px mono `#7D8A89`,
right-aligned to x 1252.

## 3. Color tokens

| Token | Hex | Use |
|---|---|---|
| canvas / `bg` | `#141B1E` | page background |
| panel | `#151C1F` | panel body, card body |
| surface | `#232A2D` | panel title bars, selected option card |
| chip | `#1C2326` | header, footer, unselected chips, secondary buttons, hint card |
| well | `#101416` | inputs, terminal body |
| border | `#2D3437` | all 1 px borders |
| text | `#DADADA` | headings, primary values, terminal body is green instead |
| secondary | `#B3B9B8` | body copy, labels, placeholders |
| dim | `#7D8A89` | meta, hints, panel-title right text, disabled |
| accent | `#6CBFBF` | primary action, active border, `[x]`, prompt brand, ASCII bar |
| success | `#8CCF7E` | terminal output, `[OK]`, solved |
| danger | `#E57474` | validation errors, `[!]` |
| warn | `#E5C76B` | reserved (supporting accent) |
| info | `#67B0E8` | reserved (supporting accent) |
| magenta | `#C47FD5` | reserved (supporting accent) |

Supporting accents (`warn`/`info`/`magenta`) exist in Foundations but are unused in the
screens; don't invent uses for them without a reason.

**Measured contrast (WCAG AA needs 4.5:1 for normal text):**

| Pair | Ratio | Verdict |
|---|---|---|
| `#DADADA` on `#141B1E` | 12.46 | pass |
| `#B3B9B8` on panel | 8.66 | pass |
| `#6CBFBF` on canvas | 8.17 | pass |
| `#8CCF7E` on well | 10.0 | pass |
| `#E57474` on panel | 5.82 | pass |
| `#7D8A89` on canvas | 4.87 | pass |
| `#7D8A89` on panel | 4.82 | pass |
| **`#7D8A89` on surface** (panel title bar) | **4.07** | **fails** — see §13 |

## 4. Typography

Two families only. **Gabarito** for headings, **JetBrains Mono** for literally everything
else, including buttons, labels, body copy and the terminal.

| Role | Family / weight | Size | Line height | Color |
|---|---|---|---|---|
| Screen heading | Gabarito Bold | 32 px | default | `#DADADA` |
| Foundations heading | Gabarito Bold | 34 px | default | `#DADADA` |
| Frame/panel heading | Gabarito Bold | 30 px | default | `#DADADA` |
| Panel inner heading | Gabarito Bold | 26 px | default | `#DADADA` |
| Brand | JetBrains Mono Bold | 18 px | default | `#6CBFBF` |
| Card title | JetBrains Mono Bold | 17 px | default | `#DADADA` |
| Card index (`01`) | JetBrains Mono Bold | 22 px | default | `#6CBFBF` |
| Option title | JetBrains Mono Bold | 16 px | default | `#DADADA` |
| Nav label / chip-adjacent | JetBrains Mono Medium | 14 px | default | `#DADADA` |
| Body | JetBrains Mono Regular | 14–15 px | 22 px | `#B3B9B8` |
| Button label | JetBrains Mono Bold | 14 px | default | `#141B1E` (primary) |
| Panel title | JetBrains Mono Bold | 13 px | default | `#6CBFBF` (active) / `#B3B9B8` |
| Panel title right | JetBrains Mono Regular | 13 px | default | `#7D8A89` |
| Hint body | JetBrains Mono Regular | 13 px | 20 px | `#B3B9B8` |
| Option description | JetBrains Mono Regular | 12 px | 18 px | `#B3B9B8` |
| Label (uppercase) | JetBrains Mono Bold | 12 px | default | `#B3B9B8`, wide tracking |
| Status bar | JetBrains Mono Regular | 12 px | default | `#B3B9B8` / `#7D8A89` |
| Swatch hex | JetBrains Mono Regular | 11 px | default | `#B3B9B8` |
| Swatch CSS var | JetBrains Mono Regular | 10 px | default | `#7D8A89` |

**Label style** (`EMAIL`, `KATA SANDI`, panel titles' right text): 12 px bold uppercase with
increased letter-spacing (`0.08em` reads correctly at this size).

**Body copy inside panels** uses `line-height: 26px` (terminal), `24px` (story), `18–20px`
(descriptions). Never below 18 px line-height for 12 px text.

## 5. Spacing, border, radius

- Spacing scale: **4 / 8 / 16 / 24 / 32 / 48**.
- Borders: always **1 px solid**. Panel borders are drawn *inside* the panel bounds (the
  design offsets content by −1 px), which in CSS means `box-sizing: border-box` and no
  overlapping layout math.
- Radius: **4 px** for panels, buttons, inputs, chips, cards. **2 px** for header/footer
  bars on the login/daftar screens.
- Panel inner padding: 20–23 px (`21px 23px` is a good default).
- Title bar height: **34 px** (panels) / **38 px** (terminal window).

## 6. The panel primitive (signature component)

```
┌─ CERITA SOAL ────────────────────────┐   ← 34px bar, #232A2D, 13px bold
│                                      │
│  body, 21px padding                  │   ← #151C1F, 1px #2D3437
│                                      │
└──────────────────────────────────────┘
```

- Title bar: layered behind the panel's top edge, `#232A2D`, 34 px tall, spans the full width.
- Title text: `┌─ TITLE` at x 13, y 8. Optional right-hand meta at the right edge (`─┐`,
  or a label like `? PETUNJUK 1 dari 3`).
- Panel border is `#6CBFBF` when that panel is the active/primary one (story panel on the
  detail screen, step panel on onboarding, terminal, login/daftar form, progress panel),
  otherwise `#2D3437`.
- Build it once as `<TuiPanel title active aside>` — every screen is compositions of it.

## 7. Components

### Button

| Variant | Background | Border | Text | Height |
|---|---|---|---|---|
| Primary | `#6CBFBF` | `#6CBFBF` | `#141B1E` | 44 px (48 px in auth) |
| Secondary | `#1C2326` | `#2D3437` | `#DADADA` | 44 px |
| Disabled | `#2D3437` | `#2D3437` | `#7D8A89` | 44 px |

- 14 px mono bold, radius 4 px, label wrapped in brackets: `[ Kirim flag ]`.
- Widths are content-driven: 160 px (`[ Lewati ]`), 172 px (`[ Web Exploit ]`), 180 px
  (`[ Kirim flag ]`), 320 px (`[ Buat soal hari ini ]`, `[ Mulai soal 1 ]`), 536 px
  (full-width auth CTA).
- Primary CTA always sits bottom-right of the content area (y 659–703 on screens with a
  703 px content bottom), except auth screens where it is full width inside the panel.
- **No hover, focus, or pressed state exists in the file** → *decide (§13)*.

### Input

- Well background `#101416`, border `#2D3437`, radius 4 px, height 44 px (48 px auth).
- Focused/active: border `#6CBFBF` (the design shows the active field with an accent border
  and the next one with a plain border).
- Value text 13–14 px: filled `#DADADA`, placeholder `#B3B9B8`; the flag field's placeholder
  (`> FLAG{...}`) is `#8CCF7E` to read as terminal input.
- Every input is prefixed with `> ` — it echoes the terminal prompt.
- Helper text under the field, 12 px `#7D8A89` (e.g. `flag dicek hash di server, tidak
  disimpan mentah`).

### Chip (single-select)

- 30 px tall, radius 4 px, 12 px mono bold, centered label.
- Selected: bg/border `#6CBFBF`, text `#141B1E`. Unselected: bg `#1C2326`, border
  `#2D3437`, text `#B3B9B8`.
- Labels: `PEMULA`, `CTF AKTIF`, `5 MENIT`, `SELESAI`, `BELUM`, and the unavailable
  `WEB EXPLOIT SEGERA HADIR`.
- Unavailable chip uses the *unselected* styling with no visual disabled cue →
  *decide (§13)*.

### Option card (onboarding level picker)

- 92 px tall, full panel width, radius 4 px.
- Selected: bg `#232A2D`, border `#6CBFBF`, plus a **4 px accent bar** on the left edge,
  marker `[x]` in `#6CBFBF`.
- Unselected: bg `#151C1F`, border `#2D3437`, marker `[ ]` in `#7D8A89`.
- Layout: marker at x 17, title at x 63 (16 px bold), description under it (12 px, lh 18,
  max width 508/688 px). 8 px gap between cards.

### Challenge card

- 118 px tall, full width (`#151C1F`, 1 px border, radius 4).
- Index `01` / `02` at x 19 (22 px bold `#6CBFBF`), title at x 75 (17 px bold `#DADADA`),
  meta line at x 75 y 49 (12 px `#B3B9B8`: `CTF zip bersarang, pemula, ls lalu unzip`),
  footer hint at x 75 y 83 (12 px `#7D8A89`: `buka terminal, cari file, temukan flag`).
- Status chip floats right at 17 px from the top: `BELUM` / `SELESAI`.
- Cards are not buttons themselves; a single primary CTA below the list opens the next
  unsolved challenge (`[ Mulai soal 1 ]`).

### Hint card

- bg `#1C2326`, border `#2D3437`, radius 4, 98 px tall.
- Header `? PETUNJUK 1 dari 3` (12 px bold `#6CBFBF`), body 13 px `#B3B9B8` lh 20.

### Progress (ASCII bar)

- Bar is literal block characters, not a div: `████████░░░░░░░░  50%`.
- Filled `#6CBFBF` (progress panel) / `#8CCF7E` (day complete), empty `#2D3437`-equivalent
  via `░`, percent in 16 px bold next to it.
- Day-progress panel (`PROGRES HARI INI`) is 110 px tall with accent border; first line
  `0 dari 2 soal selesai` (14 px bold `#DADADA`), second line
  `soal dibuat sekali hari ini, refresh tidak membuat ulang` (12 px `#7D8A89`).

### Terminal window

- Container: bg `#101416`, border `#6CBFBF` (740 × 484 on the detail screen), radius 4.
- Title bar 38 px `#232A2D`: `● ● ●   terminal linux v86` (13 px bold `#B3B9B8`).
- Body: 14 px mono, `#8CCF7E`, line height 26 px, padding 21 px.
- Prompt: `pemula@cyberlearn:~$ ` — user is always `pemula`, host always `cyberlearn`.
- Cursor: solid block `█` in accent, blinking.
- Boot line is part of the illusion: `boot ok, snapshot bersih` appears before the prompt.

### Auth tabs

- Two equal tabs, 42 px tall: `[ Masuk ]` / `Daftar baru`. Active = accent fill with
  `#141B1E` text; inactive = chip background with `#B3B9B8` text.
- On the Daftar screen the active tab label becomes `[ Daftar akun baru ]`.

## 8. Screens

### 07 Login (`6:2`) — entry point

Header label `MASUK`, right meta `belajar cyber security 5 menit sehari`.
Two 600 px panels at y 91, gutter 48: welcome terminal (560) + form (592), 32 px gap.
Welcome terminal is static boot text:

```
>_ cyberlearn

Belajar cyber security
untuk pemula, pelan-pelan
lewat terminal asli.

boot ok
soal hari ini siap dibuat
kategori: CTF
level: pemula sampai berpengalaman
waktu: 5, 10, atau 15 menit

pemula@cyberlearn:~$ mulai
memuat onboarding...

Satu soal kecil hari ini
lebih baik daripada
menunggu sempurna.
```

Form panel (`MASUK KE AKUN`, accent border): heading "Selamat datang kembali" (26 px
Gabarito), sub "Masuk untuk melanjutkan soal hari ini." (12–13 px), tabs, `EMAIL`, `KATA
SANDI`, a row with `[x] ingat saya` left and `lupa kata sandi?` right (accent, 12 px),
full-width primary `[ Masuk dan lanjut belajar ]`, then an error example
`[!] contoh error: email atau kata sandi belum tepat` in `#E57474`, then a 20 px-lh
footnote in `#7D8A89`.

### 08 Daftar (`11:37`)

Mirrors Login. Header `DAFTAR`, meta `akun baru, soal pertama hari ini`.
Left terminal (`setelah daftar`) walks through the three onboarding steps as text.
Form panel (`BUAT AKUN BARU`): "Mulai belajar hari ini", sub "Daftar dengan email, lalu
pilih levelmu.", tabs, `NAMA TAMPILAN`, `EMAIL`, `KATA SANDI`, checkbox
`[ ] saya setuju belajar dengan jujur, flag dicari sendiri`, primary
`[ Daftar dan pilih level ]`, error example `[!] contoh error: kata sandi minimal 8 karakter`.

### 03 Onboarding (`3:160`)

Header `ONBOARDING`, right meta `langkah 1 dari 3`. H1 "Halo, kita mulai dari mana?"
(32 px Gabarito). Sub: "Pilih level, kategori, dan waktu belajar. Soal harian dibuat
mengikuti pilihan ini."
At y 205: step panel (`LANGKAH`, 300 × 360, accent) + level panel (`LEVEL KAMU`, 820 × 360).
Step panel is a checklist in mono:
`[x] 1. Level` / `[ ] 2. Kategori` + indented `CTF aktif`, `Web Exploit`, `segera hadir` /
`[ ] 3. Waktu belajar` + `5  10  15 menit`.
Level cards: **Pemula** — "Baru mulai belajar keamanan siber, dipandu perintah dasar";
**Menengah** — "Sudah pernah memakai terminal, soal dua lapis"; **Berpengalaman** —
"Sudah ikut CTF, pengecoh dan lapisan lebih banyak".
At y 595: chips `CTF AKTIF` (selected), `WEB EXPLOIT SEGERA HADIR` (unavailable),
`5 MENIT` (selected), `10 MENIT`, `15 MENIT`.
Primary CTA bottom-right: `[ Buat soal hari ini ]` (320 px).

### 04 Soal Harian (`3:204`)

Header `SOAL HARI INI`, meta `Rabu, target 5 menit`. H1 "Soal hari ini untukmu".
Sub: "Pemula, CTF, 5 menit. Dua soal ringan, kerjakan satu per satu di terminal."
Progress panel (1152 × 110, accent) → two challenge cards (1152 × 118, 24 px apart):
`01 Arsip yang Terkunci Berlapis` / `CTF zip bersarang, pemula, ls lalu unzip` and
`02 Catatan yang Teracak` / `CTF log terenkode, pemula, base64 -d`, both `BELUM`.
Primary CTA bottom-right: `[ Mulai soal 1 ]`.

### 05 Detail Soal Terminal (`3:237`) — the core screen

Header `SOAL 1 DARI 2`, meta `zip bersarang, pemula`. Gutter 48.
Left column 420 px: `CERITA SOAL` (accent, 250 px tall) then `PERINTAH DASAR` (210 px,
24 px gap). Story = title + 3–4 sentence narrative. Command cheat-sheet is green mono
`#8CCF7E`, always the same six lines:

```
ls        lihat isi folder
cd nama   masuk folder
cat file  baca file
unzip f   buka arsip zip
strings f cari teks di berkas
base64 -d terjemahkan base64
```

Right: terminal window 740 × 484 at x 492.
Bottom: `KIRIM FLAG` panel (1184 × 110) containing a 760 px input with `> FLAG{...}`
placeholder, `[ Kirim flag ]` primary (180 px) and `[ Minta petunjuk ]` secondary (162 px).

**This screen fixes product decisions, not just visuals:** flag format is uppercase
`FLAG{...}`; guest prompt is `pemula@cyberlearn`; the builder writes `soal.zip`, `README.txt`
and a `lapis-1/petunjuk.txt` layer; and `ls`, `cat`, `cd`, `unzip`, `strings`, `base64 -d`
must exist in the image.

### 06 AI Helper Selesai (`3:269`)

Header `AI HELPER`, meta `petunjuk bertahap, tanpa flag`. H1 "Belum tepat, tidak apa-apa".
Sub: "Helper membantu dari deskripsi soal dan jawabanmu. Helper tidak menerima flag."
Left `PERCAKAPAN HELPER` (740 × 400, accent) is a plain mono transcript — speaker labels
`kamu` and `helper, petunjuk 1 dari 3` in bold, replies in `#DADADA`/`#B3B9B8`, blank line
between turns. Right `SELESAI HARI INI` (380 × 400): `[OK]` in success green,
`2 dari 2 soal selesai`, full green bar `████████████████ 100%`, "Kerja bagus. Soal baru
muncul besok, tetap 5 menit saja.", then a bracketed text link `[ Kembali besok ]`.
Below: `[ Petunjuk berikutnya ]` (primary, 280 px) and `[ Kembali ke terminal ]`
(secondary, 300 px).

## 9. State matrix

| State | Where | Treatment |
|---|---|---|
| Default | all | as specced above |
| Active/selected | panel, chip, option card, tab | accent border (`#6CBFBF`); chip/tab/option also fill accent or surface |
| Focused input | login, daftar, flag | border `#6CBFBF`, value text `#DADADA` |
| Disabled | `[ Web Exploit ]` button, `WEB EXPLOIT SEGERA HADIR` chip | button: bg `#2D3437`, text `#7D8A89`; chip: no visual cue **yet** |
| Pending challenge | challenge card | chip `BELUM` |
| Solved challenge | challenge card | chip `SELESAI` (accent fill) |
| Error | auth form, flag field | `[!] message` in `#E57474`, 12–13 px |
| Success | helper screen | `[OK] message` in `#8CCF7E` |
| Loading | soal harian | `loading membuat soal harian...` 12 px dim, plus `AI menulis cerita, kode menyiapkan file soal` |
| Day complete | helper screen | full green bar, `[ Kembali besok ]` |

## 10. Motion

Explicitly listed in Foundations, in priority order:

1. Terminal boot appears progressively (line by line), not all at once.
2. Cursor blinks on the command line.
3. AI/helper text appears as if typed.
4. **Animation only after the core flow works.** This is a build-order rule, not a styling note.

Nothing else animates: no panel transitions, no hover lifts, no page fades. Durations are
not specified in the file — keep boot stagger ~60–80 ms/line, typing 15–25 ms/char, and
respect `prefers-reduced-motion` (instant render).

## 11. Accessibility

- Contrast passes AA everywhere except `#7D8A89` on panel title bars (4.07) — see §13.
- Do not use color alone for status: `BELUM`/`SELESAI` carry words, errors carry `[!]`,
  success carries `[OK]`. Keep those prefixes.
- All interactive elements must be real focusable elements with a visible focus ring
  (2 px `#6CBFBF` offset 2 px) — the design has none, but the advertised `[Tab] pindah`
  behaviour requires it.
- The terminal must be a focusable region that captures keys only while focused, so the
  user can still tab to the flag input.
- Decorative ASCII (`┌─`, `● ● ●`) should be `aria-hidden` so screen readers don't read it.

## 12. Tailwind v4 mapping

`app/globals.css` already imports `tailwindcss`; extend it with:

```css
@theme {
  --color-canvas: #141b1e;   /* design calls it "bg"; avoid --color-bg */
  --color-panel: #151c1f;
  --color-surface: #232a2d;
  --color-chip: #1c2326;
  --color-well: #101416;
  --color-line: #2d3437;     /* "border" collides with utilities */
  --color-ink: #dadada;      /* "text" collides with utilities */
  --color-muted: #b3b9b8;
  --color-dim: #7d8a89;
  --color-accent: #6cbfbf;
  --color-success: #8ccf7e;
  --color-danger: #e57474;
  --color-warn: #e5c76b;
  --color-info: #67b0e8;
  --color-magenta: #c47fd5;

  --font-display: var(--font-gabarito), system-ui, sans-serif;
  --font-mono: var(--font-jetbrains-mono), ui-monospace, monospace;

  --radius-tui: 4px;
  --spacing: 4px;            /* 4pt scale: 1,2,4,6,8,12 */
}
```

Suggested component set (one file each, no UI library):

`TuiPanel` · `TuiButton` · `TuiInput` · `TuiChip` · `OptionCard` · `ChallengeCard` ·
`HintCard` · `AsciiProgress` · `TerminalWindow` · `StatusBar` · `ScreenShell`

Fonts: `next/font/google` → `Gabarito` (`display: "swap"`, weights 400/700) and
`JetBrains_Mono` (400/500/700) exposed as CSS variables.

## 13. Gaps — decide before writing components

1. **Gutter inconsistency:** 64 px on five screens, 48 px on the detail screen. The detail
   screen is the one with the most content; I'd standardise on 48 px everywhere.
2. **No interaction states:** hover, focus-visible, active/pressed, and loading buttons are
   undefined. Needed for a demo that gets clicked live.
3. **Disabled chip is invisible:** `WEB EXPLOIT SEGERA HADIR` looks identical to an
   unselected option. It needs `cursor-not-allowed`, reduced opacity, and to be skipped by
   Tab — otherwise users will click it and think the app is broken.
4. **Contrast failure:** `#7D8A89` on `#232A2D` = 4.07 at 13 px (panel title right text).
   Either lighten to ~`#8A9695` or drop that text to `#B3B9B8`.
5. **No responsive or ultrawide rule:** frames are fixed 1280 × 800. Decide: fixed
   `max-width: 1280px` centred, with the shell filling the viewport height — recommended for
   a competition demo, and it matches the fixed-height panel geometry.
6. **Missing screens:** no loading state for challenge generation, no "AI failed, using
   fallback copy" notice, no empty state, no day-already-complete gate on the list screen,
   no wrong-flag inline error *on the detail screen* (only in the helper transcript).
7. **Terminal sizing:** the terminal is a fixed 740 × 484 box. xterm.js needs an explicit
   resize strategy (fit-to-container + `resize` on window change); decide 80 × 24 as the
   canonical character grid.
8. **`INSERT`/`NORMAL` status bar is flavour, not a real modal editor.** Decide whether
   it reflects actual keyboard focus (nice) or is static text per screen (cheap). Cheap is
   fine for the demo, but the labels must then never contradict focus.

## 14. What this automatically answers

| Question from `prd.md` / `data_model.md` | Answer from the design |
|---|---|
| Flag format (was open) | `FLAG{...}`, uppercase, 5 chars + braces minimum shown |
| Guest prompt / host name | `pemula@cyberlearn` |
| Tools the image must ship | `ls`, `cd`, `cat`, `unzip`, `strings`, `base64` |
| Challenge file naming | `soal.zip`, `README.txt`, `lapis-1/petunjuk.txt` |
| Product name (open question #5) | working name `cyberlearn` |
| Level copy | Pemula / Menengah / Berpengalaman with the exact Indonesian descriptions above |
| Onboarding steps | 3 steps: level → kategori → waktu belajar |
