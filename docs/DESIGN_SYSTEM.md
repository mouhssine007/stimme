# DESIGN_SYSTEM — Germanic Editorial Luxury 2027

Source of truth in code: `src/theme/tokens.ts`. Palette values are the **exact** spec §8 values (not estimated from boards).

## Palette
| Token | Hex | Use |
|---|---|---|
| background | #F5F0E4 | Parchment page |
| surface | #FFFCF5 | Ivory cards, inputs |
| primary | #244638 | Primary buttons, selected states, progress fill |
| navy | #192C3D | Offline banner, overlays |
| accentGold | #B49353 | Section rules, focus, highlights |
| burgundy | #793D45 | Errors, editorial banners |
| sage | #E5EBDD | Success surfaces, progress track |
| border | #DDD3BE | Hairline borders, disabled |
| textPrimary | #24352F | Body and headings |
| textSecondary | #666A62 | Captions, secondary text |

## Typography
- Typography (2026-12-12, German-Swiss editorial): about 20 % serif, 80 % sans.
- Editorial serif: **Bodoni Moda** 500/600, only for the wordmark, screen headings and selected hero titles (`display`, `headline` variants; `GermanText editorial` for a featured word).
- Interface, lessons, cards, buttons, navigation: **Manrope** 400/500/600 (`title`, `bodyLarge`, `body`, `small`, `caption`, `label`).
- Arabic: **IBM Plex Sans Arabic** 400/500/600, line height × 1.25, no letter spacing. Serif variants use Plex Arabic SemiBold in Arabic.
- Sizes, line heights and letter spacing live in `src/theme/tokens.ts` (`fontSizes`, `lineHeights`, `letterSpacings`); only these weights are bundled (`src/theme/fonts.ts`, per-weight imports).
- Sizes/line heights: caption 12/16, small 14/20, body 16/24, bodyLarge 18/26, title 22/28, headline 28/34, display 34/40. Font scaling allowed up to 1.6×.
- Licenses: all SIL Open Font License 1.1.

## Scales
Spacing 4/8/12/16/24/32 · Radii 8/12/16/pill · Borders 1 / 1.5 · Icons 16/20/24/32 · Touch target ≥ 48 dp · Durations 150/220/350 ms · Shadow: one soft card shadow only.

## Direction rules
- Interface follows the language (Arabic = RTL, mirrored navigation).
- **German content always LTR** via `GermanText` (`direction: 'ltr'`, `writingDirection: 'ltr'`, `accessibilityLanguage="de-DE"`).
- One component implementation for both directions; no Arabic duplicates.

## Avoid
Generic SaaS dashboards, Duolingo look, neon gradients, glassmorphism, heavy shadows, childish UI, oversized cards, excess empty space.
