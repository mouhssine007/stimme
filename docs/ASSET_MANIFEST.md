# ASSET_MANIFEST

Status of every production asset STIMME V1 needs. **No production asset may be cropped from the composite design boards** in `docs/design-references/`; they are direction only.

Legend: ❌ missing · 🟡 temporary placeholder in repo · ✅ delivered

Conventions
- Display sizes are in dp. Deliver raster art at **3×** the largest display size (1 dp = 3 px on xxhdpi phones).
- Illustrations: deliver a lossless master (PNG or PSD) plus an optimized **WebP** (quality 80–85, alpha kept where noted). The app ships WebP.
- Transparent characters: **WebP with alpha** (PNG master).
- Color profile sRGB. Max shipped file size per illustration ≈ 250 KB unless noted.
- Folder = target path in the repo (`assets/…`) for bundled art, or R2 key (`stimme/german/illustrations/…`) for remote art.

## 1. Branding and store

| ID | Asset | Size (px) | Format | Placement | Folder | Status |
|---|---|---|---|---|---|---|
| BR-01 | STIMME wordmark + castle mark | vector; 1200×360 raster export | SVG + PNG (alpha) | Splash, onboarding screen 1, Home header | `assets/branding/logo-stimme.svg` + `.png` | ✅ delivered 2026-12-12 (splash/onboarding use pending) |
| BR-02 | App icon (iOS / generic) | 1024×1024, no alpha, no rounded corners | PNG | Launcher, `expo.icon` | `assets/branding/icon.png` | 🟡 Expo template |
| BR-03 | Android adaptive icon foreground | 1024×1024, content inside central 66 % safe zone | PNG (alpha) | Android launcher | `assets/branding/android-icon-foreground.png` | 🟡 Expo template |
| BR-04 | Android adaptive icon background | 1024×1024 | PNG | Android launcher (currently flat `#F5F0E4`) | `assets/branding/android-icon-background.png` | 🟡 Expo template |
| BR-05 | Android monochrome (themed) icon | 1024×1024, single color on transparent | PNG (alpha) | Android 13+ themed icons | `assets/branding/android-icon-monochrome.png` | 🟡 Expo template |
| BR-06 | Splash mark | 1024×1024, transparent, shown at 200 dp wide on `#F5F0E4` | PNG (alpha) | Native splash screen | `assets/branding/splash-icon.png` | 🟡 Expo template |
| BR-07 | Google Play icon | 512×512, 32-bit | PNG | Play Console listing | store only | ❌ |
| BR-08 | Play feature graphic | 1024×500 | PNG or JPEG | Play Console listing | store only | ❌ |
| BR-09 | Store screenshots (EN + AR) | 1080×1920 or 1080×2400, 4–8 per language | PNG | Play Console listing (Phase 7) | store only | ❌ |

## 2. Fritz — learning companion (6 V1 states)

One character sheet, same proportions, palette and watercolor style in every state (spec §14): reddish-orange fur, cream chest, dark expressive eyes, forest-green knitted scarf (`#244638` family).

All states: **1080×1080 px master**, delivered as WebP with alpha, character centered with ≈ 8 % padding, shown at up to 240 dp (Fritz welcome modal) and 64–96 dp (inline). Bundled in the app (needed offline and on first launch).

| ID | State | Placements | Folder | Status |
|---|---|---|---|---|
| FR-01 | Welcome (waving) | First welcome after onboarding (240 dp), onboarding screen 1 accent | `assets/illustrations/fritz/fritz-welcome.webp` | ❌ |
| FR-02 | Studying (backpack, scarf, book) | **Home hero, start side, 148 dp, feet hidden behind the journey card**; lesson orientation; Learn tab header | `assets/illustrations/fritz/fritz-studying.webp` | ✅ 1080×1080 WebP alpha (2026-12-12) |
| FR-03 | Listening (headphones) | Listen tab header (96 dp), listening exercise intro | `assets/illustrations/fritz/fritz-listening.webp` | ❌ |
| FR-04 | Speaking (speech bubble) | Speak tab header (96 dp), shadowing intro | `assets/illustrations/fritz/fritz-speaking.webp` | ❌ |
| FR-05 | Celebrating | Lesson complete, assessment result, unit complete (160 dp) | `assets/illustrations/fritz/fritz-celebrating.webp` | ❌ |
| FR-06 | Encouraging | Daily welcome, "need review" feedback, empty and error states (120 dp) | `assets/illustrations/fritz/fritz-encouraging.webp` | ❌ |

Boards also show Reading, Sleeping, Exam Prep and Career Prep states: **not V1**, do not commission now.

## 3. Watercolor scenes (Heidelberg / Black Forest)

| ID | Asset | Size (px) | Format | Placement | Folder | Status |
|---|---|---|---|---|---|---|
| WC-01 | Willkommen hero: Heidelberg castle and old town | 1080×1350 (4:5), top-weighted, calm lower 30 % for text overlap | WebP | Onboarding screen 1 | `assets/illustrations/onboarding/willkommen.webp` | ❌ |
| WC-02 | "Your German journey" hero: river path toward the castle | 1080×1350 (4:5) | WebP | Onboarding screen 2 | `assets/illustrations/onboarding/journey.webp` | ❌ |
| WC-03 | "Your learning goal" hero: Black Forest morning | 1080×810 (4:3) | WebP | Onboarding screen 3 header | `assets/illustrations/onboarding/goal.webp` | ❌ |
| WC-04 | Home landscape hero: castle, old town, Neckar, Old Bridge | 1080×608 (16:9), full bleed behind status bar and header, cover-cropped with focal point center-right; no Fritz in the scene (FR-02 is layered on top); bottom fades to parchment in code | WebP ≤ 250 KB | Home hero (full width, ≈ 260 dp + status bar) | `assets/illustrations/heidelberg/home-hero.webp` | ✅ 1080×608 (2026-12-12) |
| WC-05-01…10 | A1 Heidelberg learning map | 10 vertical segments, each 1080×1760, seamless top/bottom edges; scenery on the left and right edges, calm light centre (cards cover 12–95 % of the width). **No path, nodes or text baked in**: the dotted path, week badge, 7 checkpoints and labels are drawn in code over the art (S-curve through the centre, alternating side per week) | WebP | Learn tab map (one segment per week) | `assets/illustrations/heidelberg/map/map-week-01.webp` … `-10` (bundled; may move to R2 later) | ❌ |
| WC-06 | Learn tab header strip (must differ from the Home hero) | 1080×432 (5:2) | WebP | Learn tab top | `assets/illustrations/heidelberg/learn-header.webp` | ❌ |

## 4. Reusable category artwork (one per curriculum theme, spec §30)

Reused for unit cards, listening and speaking cards, and the Home *Continue learning* thumbnail (104×84 dp, cover crop, so keep the subject centered). **480×480 px** (shown ≤ 160 dp), square, soft vignette on parchment `#F5F0E4` (no alpha needed), WebP ≤ 80 KB each. Week 1 bundled, others on R2 `stimme/german/illustrations/categories/`.

| ID | Theme (A1 weeks) | File | Status |
|---|---|---|---|
| CA-01 | Foundations, greetings (days 1–7) | `cat-foundations.webp` | ✅ 480×480, bundled in `assets/illustrations/categories/` (2026-12-12) |
| CA-02 | Nouns and articles (8–14) | `cat-nouns.webp` | ❌ |
| CA-03 | Pronouns and basic verbs (15–21) | `cat-verbs.webp` | ❌ |
| CA-04 | Family and personal information (22–28) | `cat-family.webp` | ❌ |
| CA-05 | Daily routines and time (29–35) | `cat-routines.webp` | ❌ |
| CA-06 | Food and shopping (36–42) | `cat-food.webp` | ❌ |
| CA-07 | Home and directions (43–49) | `cat-home.webp` | ❌ |
| CA-08 | Transport and practical requests (50–56) | `cat-transport.webp` | ❌ |
| CA-09 | Health, weather and leisure (57–63) | `cat-health.webp` | ❌ |
| CA-10 | A1 consolidation and assessment (64–70) | `cat-assessment.webp` | ❌ |

No per-word photographs (spec §19).

## 5. Icons

| ID | Asset | Spec | Placement | Status |
|---|---|---|---|---|
| IC-01 | Tab icons: Home, Learn, Speak, Listen, Library, Profile | 24 dp, 1.75 px stroke, outline + filled-active pair, SVG | Bottom navigation | ❌ (decision D-09) |
| IC-02 | UI icon set (play, pause, record, stop, speed, back, chevron, star/save, share, check, lock, search, settings, close) | 20/24 dp, same stroke family as IC-01, SVG | Throughout | ❌ (decision D-09) |
| IC-03 | Learning-map node states: available, in progress, completed, locked, not yet available, assessment | 48 dp, SVG, must be distinguishable without color | Heidelberg map | ❌ (can be drawn in code from tokens) |

## 6. Audio (R2, lazily downloaded)

Day 1 JSON states: *"German TTS scripts only; no recorded audio assets."* Until recordings exist, listening items are shown as **script-only** (no fake play button or duration, spec §21).

| ID | Asset | Format | Folder | Status |
|---|---|---|---|---|
| AU-01 | Vocabulary and phrase narration (per vocabulary ID) | MP3, mono, 44.1 kHz, 64–96 kbps, loudness ≈ −16 LUFS, 150 ms lead/trail silence | `stimme/german/audio/a1/day-001/vocab-<vocabularyId>.mp3` | ❌ |
| AU-02 | Dialogue lines (per line, for shadowing) | same | `…/day-001/dialogue-<nn>.mp3` | ❌ |
| AU-03 | Listening exercises `l1`, `l2` | same, 96 kbps | `…/day-001/listening-l1.mp3` | ❌ |
| AU-04 | Speaking model sentences | same | `…/day-001/speaking-<nn>.mp3` | ❌ |

## 7. Fonts (resolved)

Cormorant Garamond, Inter, Noto Sans Arabic via `@expo-google-fonts/*` (SIL OFL 1.1). ✅ Bundled. Rendering on a real Android device still to be verified in Phase 2.

## 8. Decor and backgrounds (delivered 2026-12-12)

Simplified editorial vectors from the owner (SVG source + 480/1080 px PNG export). PNGs are used in the app; SVGs kept as sources.

| File | Used on |
|---|---|
| `assets/backgrounds/bg-parchment.webp` (1080×1920) | Home page background |
| `assets/decor/daily-goal-illustration.png` | Home, Daily goal tile icon |
| `assets/decor/word-of-the-day.png` | Home, Word of the day tile icon |
| `assets/decor/divider-ornament.png` | Home, closing ornament |
| `assets/decor/leaves-top.png`, `books-stack.png`, `compass.png` | Not on the Home board; kept for later screens |

## 9. Asset audit (2026-12-12, revised)

| File | Used where |
|---|---|
| illustrations/heidelberg/home-hero.webp | Home hero only (no longer reused on Learn, per owner feedback) |
| illustrations/fritz/fritz-studying.webp | Home hero |
| illustrations/categories/cat-foundations.webp | Home continue card; Learn week 1 card |
| backgrounds/bg-parchment.webp | Home and Learn page background |
| decor/daily-goal-illustration.png, word-of-the-day.png, divider-ornament.png | Home tiles and closing ornament |
| decor/leaves-top.png | Learn header corner |
| decor/books-stack.png | Learn week card fallback (weeks 2–10) until category art exists |
| decor/compass.png | Unused (was the Learn title emblem; replaced by the 70-days chip from the board) |
| branding/logo-stimme.png | Reserved for splash and onboarding |
| illustrations/fritz/fritz-studying.png | Unused duplicate of the WebP (kept; delete only with owner approval) |
| *.svg sources | Source files only; the app ships the PNG/WebP exports |

Lock, check, play, clipboard and calendar marks on Learn are Lucide icons drawn in code, not image assets.

### Genuinely missing for Learn (20 files)

| File | Size | Placement |
|---|---|---|
| illustrations/heidelberg/learn-header.webp | 1080×432 | Under the "Learn" title. A different Heidelberg view from the Home hero (e.g. castle panorama). |
| illustrations/heidelberg/map/map-week-01.webp … map-week-10.webp | 1080×1760 each | Behind each week section. Watercolor countryside matching the week's theme; trees, villages, castles, bridges on the left/right edges; light, low-detail centre; seamless top and bottom; no path, nodes or text. |
| illustrations/categories/cat-nouns, cat-verbs, cat-family, cat-routines, cat-food, cat-home, cat-transport, cat-health, cat-assessment .webp | 480×480 each | Round art on the week 2–10 cards (shown in an 80 dp circle; keep the subject centred). |

## 10. Fritz animated companion (2026-12-12)

Animation is code-only (Reanimated transforms on the delivered watercolor art). Poses swap between still frames; a pose whose art is missing is skipped and Fritz moves in his rest pose instead.

### Missing character frames (transparent WebP, 1080×1080, same canvas, scale and ground line as `fritz-studying.webp`, so poses swap without jumping)

| ID | File | Used for |
|---|---|---|
| FR-01 | illustrations/fritz/fritz-welcome.webp | Welcome, idle on welcome cards |
| FR-01B | illustrations/fritz/fritz-welcome-blink.webp | Blink: FR-01 with eyes closed, nothing else changed |
| FR-02B | illustrations/fritz/fritz-studying-blink.webp | Blink: FR-02 with eyes closed, nothing else changed |
| FR-03 | illustrations/fritz/fritz-listening.webp | Listening |
| FR-04 | illustrations/fritz/fritz-speaking.webp | Speaking prompts |
| FR-05 | illustrations/fritz/fritz-celebrating.webp | Correct answer, lesson and weekly assessment completion |
| FR-06 | illustrations/fritz/fritz-encouraging.webp | Encouragement after a wrong answer |

### Missing voice lines (R2 `audio/fritz/`, MP3 mono 44.1 kHz 64 kbps, native German voice, about −16 LUFS, under 3 s, 100 ms silence trimmed)

| File | German line |
|---|---|
| fritz-welcome-first.mp3 | Hallo! Ich bin Fritz. Schön, dass du da bist! |
| fritz-welcome-back.mp3 | Willkommen zurück! |
| fritz-lesson-start.mp3 | Los geht’s! |
| fritz-listen.mp3 | Hör gut zu. |
| fritz-speak.mp3 | Jetzt bist du dran. |
| fritz-correct-1.mp3 / -2 / -3 | Richtig! · Sehr gut! · Genau! |
| fritz-try-again-1.mp3 / -2 | Fast! Versuch es noch einmal. · Kein Problem. Weiter geht’s! |
| fritz-lesson-complete.mp3 | Toll gemacht! Lektion geschafft. |
| fritz-assessment-complete.mp3 | Glückwunsch! Du hast die Woche geschafft. |

Lesson-specific audio keeps the paths declared in each lesson JSON (`AudioSource`) and plays through the same VoiceManager channel. The lines are listed in `src/features/fritz/voiceLines.ts`; change the wording there if the recordings differ.
