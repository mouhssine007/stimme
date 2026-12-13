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

The current A1 inventory and production requirements are in section 11. Earlier category names and counts above describe the legacy pack.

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

### Voice lines ✅ delivered (verified 2026-12-13)

All 12 are in R2 bucket `voce-media` under `audio/fritz/`, WAV mono 24 kHz, named by their German text (e.g. `Willkommen zurück!.wav`, `Glückwunsch! Du hast die Woche geschafft..wav`), served from the bucket's public r2.dev URL set as `EXPO_PUBLIC_CONTENT_BASE_URL` in the local `.env`. The id → file mapping is in `src/features/fritz/voiceLines.ts`; the app URL-encodes names and caches each file once as `audio/fritz/<id>.wav`.

Lesson-specific audio keeps the paths declared in each lesson JSON (`AudioSource`) and plays through the same VoiceManager channel. The lines are listed in `src/features/fritz/voiceLines.ts`; change the wording there if the recordings differ.

## 11. A1 course and journey production inventory

This section supersedes the legacy Learn tables. The supplied week and lesson artwork exists as reusable windows in two sheets. The separate production files below are missing. Use the existing art wherever indicated instead of commissioning duplicate paintings. Do not ship the full sheets as screen backgrounds. The renderer selects illustration regions only.

**Art direction** — Use transparent layered watercolor pigments, fine sepia ink, warm ivory highlights, muted forest green shadows and restrained antique gold. Keep silhouettes clear at 48 dp. No lettering, numbers, flags with words, overlays, app controls, labels, grades or official exam branding. Square vignettes have a 7% transparent margin with natural, lightly feathered edges. Scenery is edge-to-edge, has a pale quiet middle for native cards and aligns with the next segment at both edges. Never draw paths, badges, timeline dots or text into the scenery.

### Existing sources

| Exact repository path | Status | Actual pixels | Background | Current bytes / maximum | Contents and usage |
|---|---|---|---|---|---|
| `assets/illustrations/course-art.png` | Existing | 841 × 1870 | opaque | 2,606,499 / 2546 KiB | Supplied A1 board. Artwork selects ten watercolor subjects, castle, forest, river and graduation cap for A1CourseOverview and week lessons. |
| `assets/illustrations/week-art.png` | Existing | 841 × 1870 | opaque | 2,400,270 / 2345 KiB | Supplied weekly board. WeekJourneyScreen selects castle, book, mountains, revision books and trophy. |
| `assets/illustrations/heidelberg/journey.png` | Existing | 724 × 2172 | opaque | 3,826,647 / 3737 KiB | Continuous Heidelberg river and winding trail painting. Optional course map behind the interactive trail. |
| `assets/backgrounds/bg-parchment.webp` | Existing | 1080 × 1920 | opaque | 5,354 / 6 KiB | Ivory paper texture. Map base. |
| `assets/decor/leaves-top.png` | Existing | 1080 × 300 | transparent | 24,327 / 24 KiB | Olive foliage. Map header. |
| `assets/illustrations/fritz/fritz-welcome.webp` | Existing | 1080 × 1080 | transparent | 285,836 / 280 KiB | Waving fox with green scarf. WeekGuide on the course map. |

### Production queue — 47 exact missing destinations

The filename is the last component of each path. Limits are per file. Week artwork is used by WeekCard and the weekly subject fallback. Lesson icons are used in the day timeline and assessment card. Map panels are optional upgrades to the continuous course map. Category keys are lowercase icon filenames without the prefix and extension. Until separate exports arrive, the app uses the matching subject or the week illustration, and a trophy for assessments.

| Destination | Status | Pixels | Background | Maximum | Component | Subject and production notes |
|---|---|---|---|---|---|---|
| `assets/illustrations/weeks/week-01-foundations.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Brandenburg Gate framed by two trees in morning sun, symmetrical sandstone columns. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-02-family.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Three family members walking together under soft foliage, rear view. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-03-daily-life.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Sage green twin-bell alarm clock with brass feet and soft shadow. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-04-food.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Bavarian pretzel, sandwich and a glass of apple juice on linen. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-05-home.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Cream half-timbered house, russet roof, small garden and ivy. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-06-transport.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Red regional train on a curved track with a village platform. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-07-work-leisure.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Open laptop, stacked novels and headphones on a writing table. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-08-health.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Vintage red medical bag with a plain white cross and stethoscope. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-09-shopping-travel.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Wicker shopping basket with apples beside a leather suitcase. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/weeks/week-10-exam.webp` | Missing | 720 × 576 | transparent | 140 KiB | WeekCard / WeekJourneyScreen | Unlettered practice booklet with gold ribbon and small laurel branches. Export from the matching course sheet subject or use that composition at higher resolution. |
| `assets/illustrations/lesson-icons/icon-greetings.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Two neighbors raising a hand in greeting near a garden arch. |
| `assets/illustrations/lesson-icons/icon-alphabet.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Wooden alphabet blocks with abstract strokes beside a fountain pen. |
| `assets/illustrations/lesson-icons/icon-countries.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Small tabletop globe with brass axis, no borders or words. |
| `assets/illustrations/lesson-icons/icon-numbers.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Abacus with alternating green and ochre beads. |
| `assets/illustrations/lesson-icons/icon-languages.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Overlapping speech bubbles with small colored brush marks. |
| `assets/illustrations/lesson-icons/icon-classroom.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Chalkboard, chalk and a worn wooden school desk. |
| `assets/illustrations/lesson-icons/icon-family.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Three family members walking together under soft foliage, rear view. |
| `assets/illustrations/lesson-icons/icon-people.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Two friends in conversation with contrasting coats. |
| `assets/illustrations/lesson-icons/icon-calendar.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Ring-bound desk calendar with blank date squares. |
| `assets/illustrations/lesson-icons/icon-clock.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Sage green twin-bell alarm clock with brass feet and soft shadow. |
| `assets/illustrations/lesson-icons/icon-food.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Warm pretzel beside a sliced bread roll. |
| `assets/illustrations/lesson-icons/icon-drinks.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Glass of juice and ceramic coffee cup with light steam. |
| `assets/illustrations/lesson-icons/icon-restaurant.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Cafe table with checked napkin, plate and cutlery. |
| `assets/illustrations/lesson-icons/icon-home.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Cream half-timbered house, russet roof, small garden and ivy. |
| `assets/illustrations/lesson-icons/icon-furniture.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Upholstered forest-green chair beside a floor lamp. |
| `assets/illustrations/lesson-icons/icon-transport.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Red regional train on a curved track with a village platform. |
| `assets/illustrations/lesson-icons/icon-directions.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Forked wooden signpost with empty arrows and compass. |
| `assets/illustrations/lesson-icons/icon-work.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Open satchel, notebook and pencil. |
| `assets/illustrations/lesson-icons/icon-hobbies.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Violin and folded sheet music with abstract marks. |
| `assets/illustrations/lesson-icons/icon-health.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Vintage red medical bag with a plain white cross and stethoscope. |
| `assets/illustrations/lesson-icons/icon-shopping.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Basket of fruit and small coin purse. |
| `assets/illustrations/lesson-icons/icon-travel.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Suitcase with brass clasps and a folded map. |
| `assets/illustrations/lesson-icons/icon-weather.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Sun emerging from pale rain clouds above fir trees. |
| `assets/illustrations/lesson-icons/icon-grammar.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Three stacked grammar books with bookmark tabs. |
| `assets/illustrations/lesson-icons/icon-revision.webp` | Missing | 480 × 480 | transparent | 80 KiB | LessonCard | Open reference book with a curved ribbon. |
| `assets/illustrations/lesson-icons/icon-assessment.webp` | Missing | 480 × 480 | transparent | 80 KiB | AssessmentCard | Gold trophy framed by two restrained laurel sprigs, reuse weekly sheet trophy. |
| `assets/illustrations/lesson-icons/icon-certificate.webp` | Missing | 480 × 480 | transparent | 80 KiB | A1 milestone | Graduation cap framed by laurel sprigs, reuse milestone artwork without official seals. |
| `assets/illustrations/heidelberg/map/map-week-01.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Heidelberg castle on a wooded hill at sunrise. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-02.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Two family houses with a garden gate and climbing roses. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-03.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Old clock tower above a morning village market. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-04.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Bakery and cafe terraces by the river. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-05.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Half-timbered homes and gardens in an old quarter. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-06.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Stone bridge beside a riverside rail station. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-07.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | University library and park benches in late afternoon. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-08.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Spa gardens with a distant alpine clinic. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-09.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Market stalls and sailboats by a railway viaduct. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |
| `assets/illustrations/heidelberg/map/map-week-10.webp` | Missing | 1080 × 1760 | opaque | 350 KiB | Learn map | Amber university courtyard opening onto a mountain vista. Frame both edges with trees, keep central paper clear and blend the upper and lower washes. |

## 12. Lesson overview module artwork

**Registry (2026-12-13):** `src/assets/moduleIllustrations.ts` holds IDs MOD-01 … MOD-10 in the order of the table below (vocabulary, grammar, pronunciation, listening, reading, speaking, writing, exercises, revision, mastery). `ModuleArt` shows a delivered file first; until then it falls back to the interim window of `module-art.png`. To wire a delivered file, add `source: require('../../assets/illustrations/modules/<file>.webp')` to its entry. No other code change is needed.

Note: the interim fallback is a crop of the supplied reference sheet. It should be replaced by the ten standalone files before release.

The supplied 841 x 1870 opaque reference is stored at `assets/illustrations/module-art.png`. ModuleArt selects only artwork windows. All UI text, progress, controls and duration values are native. No standalone exports are required to preview the UI. These are optional replacement exports for higher resolution. Use the same art direction as section 11.

| Destination | Status | Dimensions | Alpha | Limit | Used by | Description |
|---|---|---|---|---|---|---|
| `assets/illustrations/modules/module-vocabulary.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / vocabulary | Open illustrated vocabulary cards with a brass clip and green ribbon, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-grammar.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / grammar | Burgundy grammar book beside a slim fountain pen, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-pronunciation.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / pronunciation | Forest green and brass vintage headphones, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-listening.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / listening | Wooden tube radio with bronze tuning dial, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-reading.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / reading | Open paper book with a simple green bookmark, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-speaking.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / speaking | Brass condenser microphone on a small stand, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-writing.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / writing | Cream notebook with a fountain pen, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-exercises.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / exercises | Wooden checklist with green ticks, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-revision.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / revision | Flashcards against a desk calendar without digits, warm watercolor with fine sepia edges, no letters or UI. |
| `assets/illustrations/modules/module-mastery.webp` | Missing standalone | 480 x 480 | Transparent | 80 KiB | LessonOverviewScreen / mastery | Golden trophy with two laurel branches, warm watercolor with fine sepia edges, no letters or UI. |
