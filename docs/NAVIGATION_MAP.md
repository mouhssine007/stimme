# NAVIGATION_MAP

Planned (Phase 2). Currently only `app/index.tsx` (dev foundation check) exists.

```
app/
  _layout.tsx                 Root providers (fonts, i18n, SQLite, gestures, safe area)
  index.tsx                   Entry redirect: onboarding (first run) or (tabs)/home
  (onboarding)/willkommen     1. Willkommen: branding, EN/AR, optional name
  (onboarding)/journey        2. Your German journey: Absolute beginner / A1
  (onboarding)/goal           3. Your learning goal: minutes + motivation
  (auth)/sign-in, sign-up     Optional, from Profile only (Phase 5)
  (tabs)/home                 Home
  (tabs)/learn                A1 Heidelberg map, units, daily lessons, review, weekly assessments
  (tabs)/speak                Conversations, shadowing, record & compare
  (tabs)/listen               Listening library and exercises
  (tabs)/library              Grammar, vocabulary, saved words, flashcards
  (tabs)/profile              Progress, settings, account
  lesson/[lessonId]           Lesson renderer (no ads)
  grammar/[topicId]           Grammar detail
  assessment/[assessmentId]   Weekly assessment (no ads)
  settings/…                  Settings sub-pages
```
Dictionary is a bottom sheet, not a route. No Stories/Career routes in V1. Tabs mirror in Arabic.
