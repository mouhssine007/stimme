# VISUAL_AUDIT: Phase 2 build vs. approved boards

Phase 2 was **visually rejected** (2026-12-12). The build was a working prototype but did not match the approved *Germanic Editorial Luxury 2027* direction. This file lists every gap per screen, using the seven boards in `docs/design-references/` plus the two Phase 2 screen sheets the owner supplied (onboarding sheet; Home/Learn/Speak/Listen sheet).

Rule: the architecture stays (Appwrite, SQLite offline-first, R2, routing, six tabs, EN/AR + RTL, schemas, lesson data, progress). Only the presentation changes. Production art is never cropped from boards; missing art renders as a same-size placeholder slot labelled with its ASSET_MANIFEST ID in dev builds.

Status: ✅ corrected · 🟡 corrected layout, art missing · ⏳ waits for Home approval

## Global

| Gap in the rejected build | Board direction | Fix |
|---|---|---|
| Flat ivory page, everything a bordered rectangle | Parchment page, watercolor scenes bleeding into it, few cards | Full-bleed illustrated heroes that fade into parchment; fewer, larger cards |
| White tab bar with sage pill | Deep forest-green bar, rounded top, ivory icons and labels, lighter pill around the active item | ✅ done |
| Fritz shown as a gold "F" monogram | Watercolor fox (scarf, backpack) in every key screen | ✅ monogram removed; FR slots render art or a same-size placeholder 🟡 |
| Generic text lists | Illustrated thumbnails per theme (CA-xx), editorial serif titles | Per screen, after Home approval ⏳ |

## Home (corrected first)

| Element | Rejected build | Board | Now |
|---|---|---|---|
| Hero | Small green text card "Heidelberg" | Full-bleed watercolor of castle + Neckar behind the header, fading into parchment | 🟡 WC-04 slot, full bleed, bottom fade |
| Fritz greeting | 56 dp letter medallion beside text | ~150 dp fox on the start side, greeting beside him over the sky | 🟡 FR-02 slot at 148 dp |
| Header | Wordmark + bordered EN/ع + outline icon | Serif wordmark, EN/ع pills, round ivory profile button | ✅ |
| Journey card | Separate "progress" card + separate "continue" card | One deep-green card overlapping the hero: A1 · HEIDELBERG, "Your German Journey", gold castle, "Day N of 70 ›", gold progress line | ✅ |
| Daily goal / Word of the day | Plain cards | Two tiles with gold icon roundels, big serif values | ✅ (speaker icon omitted: no recorded or TTS audio yet, spec §21) |
| Continue learning | Text card with chevron | Section title + card with theme thumbnail, "Day 1", serif title, round green play button | 🟡 CA-01 thumbnail slot |
| Extra cards (quick access, listening, review, assessment) | Five more stacked cards | Not on the Home board | Removed from Home (tabs already cover them). Review / assessment reminders come back only where the boards show them |

## Remaining screens (after Home approval)

| Screen | Rejected build | Board direction | Art needed |
|---|---|---|---|
| Splash | Native splash only (template icon) | Castle mark, STIMME serif, "Learn & Speak German", German-flag rule, Heidelberg bridge watercolor, laurel tagline | BR-01, BR-06, new splash scene |
| Onboarding 1 | Text hero + language + name | "Willkommen bei STIMME" with Fritz holding a *Deutsch* book over Heidelberg | WC-01, FR-01/FR-02 |
| Onboarding 2 | Two text choices | Heidelberg bridge scene, 4 feature roundels, "A Complete Learning Journey" | WC-02 |
| Onboarding 3 | Chips + checkboxes | Language rows with flags, goal rows with line icons, "Get Started" | WC-03 (leaf corner) |
| Fritz welcome | Modal with monogram | Full-height Fritz in forest, "Hallo!" | FR-01 |
| Learn ✅ structure (art 🟡) | Vertical list of 10 week cards | Watercolor river map, week badges + cards on a dotted path; 70 day checkpoints, assessment every 7th day, states completed/available/locked/not published, Fritz at the current day, day sheet with real lesson data | WC-05-01…10, WC-06, CA-02…10 |
| Speak | One read-only dialogue | Filter chips + illustrated conversation cards with level and duration, detail screen per conversation | CA thumbnails, FR-04 |
| Listen | Script-only list | Header scene, filter chips, editorial list with icon roundels and play button | WC header, FR-03 (no fake audio: play only when audio exists) |
| Library | Plain FlatList | Words library with search, level chips, illustrated category tiles | CA-01…10 |
| Profile | Stats grid + forms | Portrait, level badge, menu rows with icons, settings list with Fritz toggle | none required for V1 (no user photo) |
