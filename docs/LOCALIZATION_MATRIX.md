# LOCALIZATION_MATRIX

| Content | English | Arabic | German |
|---|---|---|---|
| Interface strings | `src/localization/en/common.json` | `src/localization/ar/common.json` | — |
| Lesson explanations, meanings, feedback, questions | from lesson JSON `en` | from lesson JSON `ar` | — |
| Learning content (words, sentences, dialogues, transcripts) | — | — | JSON `de`, always LTR |
| Audio | — | — | Always German |

Rules: default English; one i18next instance; language persisted; changing language keeps progress; LTR↔RTL change restarts after confirmation; never show English as if it were Arabic (missing Arabic = visible gap, tracked here). French/Spanish prepared by adding a resource folder, not exposed until complete.

| Namespace | en keys | ar keys | Status |
|---|---|---|---|
| common | 29 | 29 | Complete (Phase 1) |
| Day 1 lesson JSON | complete | complete | Validated by schema (both required) |
