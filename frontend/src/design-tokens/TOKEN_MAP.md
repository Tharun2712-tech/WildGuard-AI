# WildGuard AI × Corbel — Design Token Map
## Phase 1 Reference Document

---

## 1. Complete `--cb-*` Variable Catalogue

All 51 variables extracted from Corbel's `STYLE` template literal.
Values shown are the **default palette (pastel/ocean)** light theme baseline.

### 1a. Backgrounds & Surfaces

| Variable | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--cb-bg` | `#e6ecef` | `#0c1216` | Page / app background |
| `--cb-float` | `#fbfcfd` | `#1a242b` | Elevated panels (cards, sheets, modals) |
| `--cb-surface` | `#fbfcfd` | `#172129` | Secondary surface (nested panels, table rows) |
| `--cb-surface-2` | `rgba(255,255,255,.55)` | `rgba(255,255,255,.06)` | Hover row tints, row overlays |
| `--cb-glass` | `rgba(255,255,255,.5)` | `rgba(255,255,255,.05)` | Frosted glass panels (`.cb-pane`) |
| `--cb-glass-2` | `rgba(255,255,255,.66)` | `rgba(255,255,255,.085)` | Buttons, input backgrounds |
| `--cb-glass-3` | `rgba(255,255,255,.86)` | `#1d272e` | Segmented control active pill |
| `--cb-well` | `rgba(20,32,42,.06)` | `rgba(255,255,255,.065)` | Inset wells, segmented background |

### 1b. Borders & Rims

| Variable | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--cb-line` | `rgba(20,32,42,.09)` | `rgba(255,255,255,.085)` | Primary borders (cards, inputs) |
| `--cb-line-2` | `rgba(20,32,42,.16)` | `rgba(255,255,255,.16)` | Stronger dividers, dashed lines |
| `--cb-rim` | `rgba(255,255,255,.82)` | `rgba(255,255,255,.075)` | Inner highlight rim on glass panels |

### 1c. Shadows

| Variable | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--cb-shadow` | `0 1px 0 rgba(255,255,255,.7) inset, 0 24px 48px -30px rgba(28,60,82,.3)` | Dark equivalent | Glass panel shadow |
| `--cb-shadow-lift` | `0 1px 2px rgba(20,32,42,.05), 0 14px 30px -16px rgba(28,60,82,.3)` | Dark equivalent | Hover / lifted element shadow |
| `--cb-shadow-pop` | `0 24px 60px -18px rgba(20,40,56,.34), 0 2px 6px rgba(20,40,56,.08)` | Dark equivalent | Tooltips, toast notifications, overlays |

### 1d. Text

| Variable | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--cb-text` | `#14202a` | `#e8eef1` | Primary text |
| `--cb-muted` | `#4c5a65` | `#a7b3bb` | Secondary / supporting text |
| `--cb-faint` | `#5f6d78` | `#8d9aa3` | Tertiary / placeholder text |

### 1e. Brand / Primary Accent

| Variable | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--cb-primary` | `#2a6f9a` | `#79b6e3` | Main interactive accent (links, active states) |
| `--cb-primary-2` | `#8ec3ea` | `#a9d2f1` | Lighter accent, chart fills |
| `--cb-primary-ink` | `#1d5578` | `#a9d2f1` | Text on primary backgrounds |
| `--cb-primary-soft` | `#d6e8f5` | `rgba(121,182,227,.15)` | Tinted background for accent areas |

### 1f. Navigation Chrome

| Variable | Light Value | Dark Value | Purpose |
|---|---|---|---|
| `--cb-pill` | `#14202a` | `#e8eef1` | Pill/badge background (ink buttons, toasts) |
| `--cb-on-pill` | `#f3f7f8` | `#0f171c` | Text on pill backgrounds |
| `--cb-dock` | `#14202a` | `rgba(255,255,255,.08)` | Left nav dock background |
| `--cb-on-dock` | `#f3f7f8` | `#e8eef1` | Icon/text colour on dock |

### 1g. Semantic State Colours

| Variable | Light Value | Dark Value | WildGuard Meaning |
|---|---|---|---|
| `--cb-up` | `#22735c` | `#6fd3b0` | ✅ **LOW risk / safe / success / online** |
| `--cb-up-soft` | `#d5eee4` | `rgba(111,211,176,.13)` | LOW risk badge background |
| `--cb-down` | `#b1412a` | `#f2937c` | 🚨 **HIGH risk / danger / error** |
| `--cb-down-soft` | `#f8e1da` | `rgba(242,147,124,.13)` | HIGH risk badge background |
| `--cb-warn` | `#85580a` | `#e8bd62` | ⚠️ **MEDIUM risk / warning** |
| `--cb-warn-soft` | `#f5ead2` | `rgba(232,189,98,.13)` | MEDIUM risk badge background |
| `--cb-sea` | `#1b6e78` | `#6ccbd3` | Info / neutral secondary status |
| `--cb-sea-soft` | `#d3ecee` | `rgba(108,203,211,.13)` | Info badge background |

### 1h. Chart Colour Palette (5 stops)

| Variable | Light Value | Dark Value | Usage |
|---|---|---|---|
| `--cb-c1` | `#2a6f9a` | `#79b6e3` | Primary chart series (Detections) |
| `--cb-c2` | `#8ec3ea` | `#b8daf3` | Secondary chart series (Alerts) |
| `--cb-c3` | `#2f9a7e` | `#5fcaa8` | Tertiary series (Species A) |
| `--cb-c4` | `#df7659` | `#f09a82` | Quaternary series (Species B) |
| `--cb-c5` | `#cf9426` | `#e7b552` | Quinary series (Species C) |

### 1i. Heatmap Gradient (5 stops)

| Variable | Light Value | Dark Value | Usage |
|---|---|---|---|
| `--cb-heat-0` | `#e3ebef` | `#172128` | No activity |
| `--cb-heat-1` | `#cbe1f0` | `#1d3a50` | Low activity |
| `--cb-heat-2` | `#98c5e5` | `#27597b` | Medium activity |
| `--cb-heat-3` | `#5a9bc8` | `#3e83b4` | High activity |
| `--cb-heat-4` | `#2a6f9a` | `#8ec3ea` | Peak activity |

### 1j. Accent Swatches (tile backgrounds, palette tints)

| Variable | Light Value | Dark Value | Usage |
|---|---|---|---|
| `--cb-sky` | `#a9d2f1` | *(palette-only)* | KPI tile A background |
| `--cb-mint` | `#a7e1ca` | *(palette-only)* | KPI tile B background, dock active dot |
| `--cb-lemon` | `#f1e08f` | *(palette-only)* | KPI tile C background |
| `--cb-coral` | `#f6b4a3` | *(palette-only)* | KPI tile D background, order count badge |

### 1k. Mesh Gradient Blobs

| Variable | Light Value | Dark Value | Usage |
|---|---|---|---|
| `--cb-mesh-a` | `#bcd9f2` | `rgba(70,140,200,.32)` | Animated background blob A |
| `--cb-mesh-b` | `#bfe6d6` | `rgba(46,160,128,.24)` | Animated background blob B |
| `--cb-mesh-c` | `#f6cfc7` | `rgba(230,120,95,.15)` | Animated background blob C |

### 1l. Ocean Panel & Hatch Pattern

| Variable | Light Value | Dark Value | Usage |
|---|---|---|---|
| `--cb-ocean` | `#1f4d6a` | `#24597a` | Dark feature panel background |
| `--cb-oc-1` | `#a9d2f1` | *(same)* | Chart colour on ocean background |
| `--cb-oc-2` | `#a7e1ca` | *(same)* | Chart colour on ocean background |
| `--cb-oc-3` | `#f1e08f` | *(same)* | Chart colour on ocean background |
| `--cb-sat` | `1` | *(same)* | Saturation multiplier for avatar colours |
| `--cb-hatch` | `rgba(42,111,154,.22)` | `rgba(140,195,235,.26)` | Diagonal hatch stripe colour |
| `--cb-hatch-bg` | `rgba(42,111,154,.05)` | `rgba(140,195,235,.06)` | Hatch background fill |

---

## 2. WildGuard Semantic Colour Mapping

This table is the authoritative bridge. When Phase 2+ components reference WildGuard
concepts, they use `--wg-*` aliases which point to the correct `--cb-*` token.

### 2a. Risk Level → Corbel Semantic

| WildGuard Concept | Corbel Token (foreground) | Corbel Token (background) | Rational |
|---|---|---|---|
| **HIGH risk / danger / critical** | `--cb-down` | `--cb-down-soft` | Corbel `down` = negative/bad = HIGH threat |
| **MEDIUM risk / warning** | `--cb-warn` | `--cb-warn-soft` | Corbel `warn` = caution = MEDIUM threat |
| **LOW risk / safe / success** | `--cb-up` | `--cb-up-soft` | Corbel `up` = positive/good = LOW threat / system online |
| **Info / neutral** | `--cb-sea` | `--cb-sea-soft` | Corbel `sea` = secondary status = informational |

### 2b. UI Surface → Corbel Surface

| WildGuard Concept | Old Variable | Corbel Token | Notes |
|---|---|---|---|
| Page background | `--bg-primary` | `--cb-bg` | Direct replacement |
| Card / panel | `--bg-card` | `--cb-float` | Elevated surface |
| Nested surface | `--bg-surface` | `--cb-surface` | Inner panel |
| Input background | `--bg-input` | `--cb-glass-2` | Form controls |
| Modal overlay bg | `--bg-modal` | — | Keep old value; not in Corbel scope |
| Card hover | `--bg-card-hover` | `--cb-surface-2` | Row hover, card hover |

### 2c. Text → Corbel Text

| WildGuard Concept | Old Variable | Corbel Token |
|---|---|---|
| Primary text | `--text-primary` | `--cb-text` |
| Secondary text | `--text-secondary` | `--cb-muted` |
| Muted / placeholder | `--text-muted` | `--cb-faint` |

### 2d. Borders → Corbel Lines

| WildGuard Concept | Old Variable | Corbel Token |
|---|---|---|
| Subtle border | `--border-subtle` | `--cb-line` |
| Stronger border | `--border-mid` | `--cb-line-2` |

### 2e. Primary Accent → Corbel Primary

WildGuard's primary interactive accent was green (`--green-500`). In the Corbel design
system the primary accent is `--cb-primary` (blue in the default pastel palette).

For WildGuard, we use the **sage palette** (`--cb-primary: #2f6b4f`) as the starting
palette — forest green aligns with wildlife monitoring identity.
The danger colour (`--cb-down`) remains red in all palettes.

### 2f. Shadows → Corbel Shadows

| WildGuard Concept | Old Variable | Corbel Token |
|---|---|---|
| Small shadow | `--shadow-sm` | Inline `--cb-shadow-lift` |
| Medium shadow | `--shadow-md` | `--cb-shadow` |
| Large / pop shadow | `--shadow-lg` | `--cb-shadow-pop` |

---

## 3. Conflict Analysis — `index.css` vs Corbel STYLE

### Variable Namespace: NO CONFLICT
- WildGuard uses: `--bg-*`, `--text-*`, `--border-*`, `--green-*`, `--red-*`, `--amber-*`, `--risk-*`, `--shadow-*`
- Corbel uses: `--cb-*` exclusively (all 51 variables are prefixed)
- **Zero namespace collision.** Both sets can coexist permanently.

### Selector Scope: NO CONFLICT
- Corbel's STYLE is injected as a `<style>` tag and scoped to `.cb { ... }`.
  Every Corbel rule is inside `.cb` or `.cb[data-theme="dark"]`.
- WildGuard's index.css targets `:root`, `body`, and BEM-style classes (`.card`, `.btn`, etc.)
- The only global rules Corbel adds are `::view-transition-old(root)` and `::view-transition-new(root)` — these are purely cosmetic animation rules that set `animation: none` and `mix-blend-mode: normal`. They affect Chrome's view transition API; they do not interfere with WildGuard's existing pages.

### Class Name Collisions: ONE MINOR OVERLAP
- Corbel defines `.cb-btn`, `.cb-input`, `.cb-scroll` etc. — all prefixed.
- WildGuard defines `.btn`, `.btn-primary`, `.btn-secondary` — no prefix.
- **No collision** because Corbel's classes require the `.cb` ancestor.
- Exception: Corbel sets `color-scheme: light` on `.cb` and `color-scheme: dark`
  on `.cb[data-theme="dark"]`. WildGuard sets no `color-scheme`. **No conflict.**

### Font Conflict: ADDITIVE, NOT CONFLICTING
- WildGuard loads: `Chakra Petch`, `Inter`, `JetBrains Mono` via Google Fonts import
- Corbel sets font-family to: `'Urbanist', 'Avenir Next', ... ui-sans-serif` on `.cb` only
- These are scoped to `.cb` elements. WildGuard pages outside `.cb` keep their fonts.
- **Action required in Phase 2:** Add `Urbanist` to the Google Fonts import in `index.css`
  for use inside future `.cb`-wrapped components. **Not needed yet in Phase 1.**

### `data-theme` Attribute: POTENTIAL CONFLICT — MANAGED
- WildGuard's `ThemeContext` sets `data-theme="light"` or `data-theme="dark"` on `<html>`.
- WildGuard's `index.css` reads `[data-theme="light"] { ... }` from `:root`.
- Corbel reads `[data-theme="dark"]` from its `.cb` root element (the component's `div`, not `<html>`).
- **In Phase 1 these do not conflict** because Corbel's `.tsx` is not rendered in the app yet.
- **In Phase 2** the shell will manage this cleanly by reading `ThemeContext` and passing
  it to `CorbelDashboard`'s `data-theme` prop on the `.cb` div. `<html>` remains
  controlled by `ThemeContext`; the `.cb` div follows. No double-application.

---

## 4. `--wg-*` Alias Layer  (defined in `wildguard-tokens.css`)

The bridge file `src/design-tokens/wildguard-tokens.css` defines `--wg-*` aliases.
These aliases point to `--cb-*` tokens and are used by all future WildGuard components.
Existing pages continue using `--bg-*`, `--red-*`, etc. from `index.css` — untouched.

```
WildGuard Component  →  --wg-danger       →  --cb-down
                     →  --wg-danger-soft  →  --cb-down-soft
                     →  --wg-warn         →  --cb-warn
                     →  --wg-warn-soft    →  --cb-warn-soft
                     →  --wg-safe         →  --cb-up
                     →  --wg-safe-soft    →  --cb-up-soft
                     →  --wg-info         →  --cb-sea
                     →  --wg-info-soft    →  --cb-sea-soft
                     →  --wg-accent       →  --cb-primary
                     →  --wg-accent-2     →  --cb-primary-2
                     →  --wg-accent-soft  →  --cb-primary-soft
                     →  --wg-bg           →  --cb-bg
                     →  --wg-card         →  --cb-float
                     →  --wg-surface      →  --cb-surface
                     →  --wg-text         →  --cb-text
                     →  --wg-muted        →  --cb-muted
                     →  --wg-faint        →  --cb-faint
                     →  --wg-line         →  --cb-line
                     →  --wg-line-2       →  --cb-line-2
                     →  --wg-shadow       →  --cb-shadow
                     →  --wg-shadow-pop   →  --cb-shadow-pop
```

---

## 5. Chosen Palette for WildGuard

**Selected: `sage`**

Reasoning:
- `sage` sets `--cb-primary: #2f6b4f` (forest green) — matches WildGuard's wildlife identity
- `--cb-c1: #2f6b4f` (forest green primary chart series)
- `--cb-c3: #5c9a3e` (lighter green)
- `--cb-c4: #d0864f` (amber-orange) — maps naturally to MEDIUM risk
- `--cb-down` stays red in all palettes — HIGH risk remains unambiguous
- In dark mode: `--cb-primary: #8fd1ad` (soft sage green on dark backgrounds)

The shell will start with `palette="sage"` and `theme="dark"` by default (matching
WildGuard's current dark-first aesthetic).

---

## 6. Phase 2 Readiness Checklist

- [x] All 51 `--cb-*` variables documented
- [x] Risk mapping confirmed: HIGH→down, MEDIUM→warn, LOW→up
- [x] Conflict analysis: zero namespace conflicts, one managed `data-theme` concern
- [x] `wildguard-tokens.css` alias layer created
- [x] `Urbanist` font noted for Phase 2 Google Fonts addition
- [x] Sage palette selected
- [x] Build verified clean


## Palette directive addendum (post-Phase 9)

The application now ships Corbel's ORIGINAL palette verbatim — the sage
selection documented above as the Phase-1 mapping choice has been retired.
Every `--wg-*` fallback (dark `:root` and light `html[data-theme="light"]`)
and every legacy `--bg-* / --text-* / --green-* / --red-* / --amber-*`
alias now resolves to the exact Corbel source values tabulated in sections
1a–1c of this document (charcoal #0c1216/#172129/#1a242b/#1d272e hierarchy
in dark mode; off-white #e6ecef/#fbfcfd hierarchy in light mode; ink ramp
#14202a/#4c5a65/#5f6d78 / #e8eef1/#a7b3bb/#8d9aa3; primary ramp
#2a6f9a/#8ec3ea/#1d5578/#d6e8f5 | #79b6e3/#a9d2f1; risk down/warn/up/sea,
chart c1–c5, heat-0–4, sky/mint/lemon/coral, mesh and shadow strings —
all exact, none approximated).
