# STIMME V1 — A1 EDITION
## Production-Ready Mobile Application — Master Implementation Specification

### 1. YOUR ROLE

Act as a senior React Native and Expo architect, premium mobile product designer, UX engineer, backend engineer and educational application specialist.

Build:

**STIMME — Learn & Speak German**

Tagline: Learn German. Build your future.

Release: V1.0 — A1 Edition.

The immediate objective is to build a stable, functional, premium German learning application suitable for Google Play Closed Testing and subsequent production release.

Do not attempt to implement the entire long-term ecosystem in V1.

Build a scalable foundation that allows future features to be introduced without redesigning or rewriting the application.

---

### 2. DEVELOPMENT STRATEGY

We previously developed Voce — Learn & Speak Italian using React Native, Expo and Supabase.

We experienced unnecessary token consumption, repeated redesigns, duplicated components and functionality regressions.

Do not repeat these mistakes.

For STIMME:

- Establish architecture before implementation.
- Establish the design system before building screens.
- Reuse shared components.
- Preserve approved visual references.
- Inspect existing code before modifying it.
- Never rewrite unrelated working functionality.
- Never delete existing files or content without explicit approval.
- Never introduce unnecessary dependencies.
- Avoid premature abstraction.
- Batch related changes.
- Maintain concise implementation reports.
- Use Git checkpoints between implementation phases.

The developer works on Windows and uses Expo EAS for Android and future iOS builds.

---

### 3. APPROVED TECHNOLOGY STACK

#### Mobile frontend

- React Native.
- Expo managed workflow.
- TypeScript with strict mode.
- Expo Router.
- Zustand for shared client state.
- TanStack Query where remote data fetching and caching justify it.
- React Native Reanimated for lightweight animations.
- React Native Gesture Handler.
- React Native Safe Area Context.

Use mutually compatible stable package versions.

Install Expo-compatible native packages using the appropriate Expo installation commands.

Do not blindly install the latest versions of every dependency.

#### Backend

Use **Appwrite Cloud**, not Supabase.

Appwrite responsibilities:

- Optional user authentication.
- User profiles.
- User preferences.
- Cloud progress synchronization.
- Saved vocabulary.
- Flashcard review history.
- Assessment results.
- Secure account deletion.
- Future server-side functions.

Start with the Appwrite Free plan.

Prepare for a future paid-plan upgrade without requiring application architecture changes.

Do not require paid infrastructure for initial development.

Verify the official Appwrite React Native SDK compatibility with the selected Expo SDK before implementation.

#### Content and media storage

Use **Cloudflare R2**.

R2 responsibilities:

- Curriculum manifests.
- Versioned lesson JSON.
- German narration MP3 files.
- Listening audio.
- Conversation audio.
- Learning illustrations.
- Fritz illustrations where remote delivery is appropriate.
- Future story covers and audio.

The educational content must be reusable by:

- STIMME Android.
- STIMME iOS.
- Linguvera Web.

Do not duplicate the entire educational database across Appwrite and R2.

Appwrite stores user-specific data.

R2 stores shared educational content and media.

#### Local storage

Use:

- Expo SQLite for structured local learning data.
- Expo FileSystem for downloaded content and audio.
- Expo SecureStore for sensitive application-owned credentials where appropriate.

Support guest learning without requiring an Appwrite session.

Use the official Appwrite SDK session mechanism and verify its persistence behavior.

Never store passwords in SQLite, Zustand persistence or plain-text files.

#### Audio

Use Expo Audio for:

- Playback.
- Seeking.
- Playback speed.
- Recording.
- Shadowing.
- Original versus recorded audio comparison.

Do not use deprecated audio packages for new functionality.

#### Localization

Use:

- i18next.
- react-i18next.
- Expo Localization.
- Centralized language and layout-direction management.

#### Validation

Use Zod for runtime validation of educational JSON and relevant external data.

#### Monetization

Use:

- Google AdMob.
- Google UMP consent.
- An Expo-compatible Google Mobile Ads integration.

Use development builds when native modules are required.

Do not assume that all native integrations work in Expo Go.

#### Build and release

Use:

- EAS Build.
- Expo Doctor.
- Android App Bundle for Google Play.
- Android development and preview builds.
- Production build configuration.
- Future iOS compatibility.

Do not automatically publish the application.

---

### 4. INFRASTRUCTURE ARCHITECTURE

Use an offline-first learning architecture.

Application:

React Native + Expo + TypeScript

Local layer:

SQLite + FileSystem + secure session handling

Remote user layer:

Appwrite Cloud

Shared content layer:

Cloudflare R2

Educational content must remain independent of the UI implementation.

Create clear interfaces for:

- AuthRepository.
- ProfileRepository.
- ProgressRepository.
- CurriculumRepository.
- LessonRepository.
- VocabularyRepository.
- AssessmentRepository.
- AudioRepository.
- ContentCache.
- SyncService.

Use local repositories for guest users.

Use remote synchronization for authenticated users.

The app must remain usable when Appwrite is temporarily unavailable, provided the required educational content is locally available.

Never block the Home screen while waiting for nonessential backend requests.

---

### 5. ENVIRONMENT CONFIGURATION

Prepare an environment configuration example containing public configuration only.

Suggested variables:

- EXPO_PUBLIC_APPWRITE_ENDPOINT
- EXPO_PUBLIC_APPWRITE_PROJECT_ID
- EXPO_PUBLIC_APPWRITE_DATABASE_ID
- EXPO_PUBLIC_CONTENT_BASE_URL
- EXPO_PUBLIC_CONTENT_MANIFEST_URL
- EXPO_PUBLIC_ADMOB_ANDROID_APP_ID
- EXPO_PUBLIC_ADMOB_IOS_APP_ID

Use separate development and production configurations.

Never expose:

- Appwrite administrative API keys.
- Cloudflare R2 secret access keys.
- Cloudflare administrative API tokens.
- Audio generation API keys.
- Service account credentials.
- Private signing credentials.

Variables prefixed with EXPO_PUBLIC are not secrets.

Administrative operations must run in secure server-side functions or developer-side scripts.

Do not commit real secrets to Git.

Create `.env.example` and appropriate `.gitignore` rules.

---

### 6. V1 FEATURE SCOPE

Implement only the following functional modules:

1. Splash screen.
2. Three-screen onboarding.
3. English and Arabic localization.
4. Guest mode.
5. Optional authentication.
6. Fritz learning companion.
7. Premium Home screen.
8. A1 Heidelberg learning map.
9. Structured A1 lessons.
10. Grammar library.
11. Vocabulary library.
12. Dictionary bottom sheet.
13. Saved vocabulary.
14. Flashcards.
15. Spaced repetition.
16. Listening library.
17. Listening exercises.
18. Speaking and conversations.
19. Shadowing with recording.
20. Reading and writing exercises.
21. Weekly assessments.
22. Learning progress.
23. Profile and settings.
24. AdMob and UMP.
25. Offline content and progress.
26. Account deletion for registered users.
27. Loading, empty and error states.

#### Explicitly excluded from V1

Do not implement:

- A2 curriculum.
- B1 curriculum.
- B2 curriculum.
- Full Goethe B2 examination preparation.
- Stories library.
- Ausbildung library.
- Career and interview modules.
- Top-Thema library.
- AI chatbot.
- Social features.
- Leaderboards.
- Subscriptions.
- Complex gamification.
- Push notification infrastructure unless separately approved.

Prepare the architecture for these features.

Do not create visible nonfunctional tabs, fake content or placeholder buttons.

Future features must remain disabled until functional.

---

### 7. VISUAL IDENTITY

Design philosophy:

**Germanic Editorial Luxury 2027**

Use the supplied STIMME visual references as the primary visual direction.

Do not redesign the approved identity.

Combine:

- Premium German travel magazines.
- Elegant illustrated language textbooks.
- German and Swiss editorial design.
- Romantic European landscapes.
- Heidelberg architecture.
- German castles.
- Black Forest illustrations.
- Warm watercolor artwork.
- Premium mobile usability.

Avoid:

- Generic SaaS dashboards.
- Duolingo clones.
- Neon gradients.
- Glassmorphism.
- Excessive shadows.
- Childish interfaces.
- Oversized cards.
- Excessive empty space.
- Generic AI-generated design patterns.

The application must feel like a professionally designed German language school.

---

### 8. GLOBAL DESIGN SYSTEM

Use the following approved palette:

| Token | Color |
|---|---|
| background | #F5F0E4 |
| surface | #FFFCF5 |
| primary | #244638 |
| navy | #192C3D |
| accentGold | #B49353 |
| burgundy | #793D45 |
| sage | #E5EBDD |
| border | #DDD3BE |
| textPrimary | #24352F |
| textSecondary | #666A62 |

Typography direction:

- Elegant serif headings.
- Editorial typography for German learning content.
- Readable sans-serif interface text.
- High-quality Arabic-compatible typography.

Suggested font families:

- Cormorant Garamond or another appropriate licensed editorial serif.
- Inter for interface text.
- Noto Sans Arabic for Arabic content.

Verify font licensing and rendering before adoption.

Define reusable tokens for:

- Colors.
- Typography.
- Font sizes.
- Line heights.
- Spacing.
- Radii.
- Borders.
- Shadows.
- Icon sizes.
- Touch targets.
- Animation durations.

Use a consistent spacing scale:

4, 8, 12, 16, 24 and 32dp.

Respect accessibility contrast and font scaling.

Use minimum practical touch targets of approximately 48dp on Android.

---

### 9. V1 NAVIGATION

Use six primary tabs:

1. Home.
2. Learn.
3. Speak.
4. Listen.
5. Library.
6. Profile.

Library contains:

- Grammar.
- Vocabulary.
- Saved words.
- Flashcards.

Learn contains:

- A1 Heidelberg map.
- Units.
- Daily lessons.
- Review.
- Weekly assessments.

Speak contains:

- Conversations.
- Shadowing.
- Recording and comparison.

Listen contains:

- Listening exercises.
- Level-appropriate audio.
- Comprehension practice.

Keep bottom navigation compact and readable.

Use consistent icons and labels.

Verify Arabic navigation layout.

Future Stories and Career modules can be introduced through an approved navigation expansion.

Do not implement duplicate routes.

---

### 10. SUGGESTED PROJECT STRUCTURE

Use the existing repository structure if one already exists.

Otherwise, use a feature-oriented architecture similar to:

```text
app/
  _layout.tsx
  index.tsx
  (onboarding)/
  (auth)/
  (tabs)/
    home/
    learn/
    speak/
    listen/
    library/
    profile/
  lesson/
  grammar/
  vocabulary/
  assessment/
  settings/

src/
  components/
    ui/
    learning/
    audio/
    navigation/
    feedback/
    ads/
    companion/
  features/
    onboarding/
    home/
    curriculum/
    lessons/
    grammar/
    vocabulary/
    listening/
    speaking/
    assessments/
    profile/
    auth/
    progress/
  services/
    appwrite/
    content/
    audio/
    sync/
    ads/
  repositories/
  database/
    migrations/
  schemas/
  stores/
  hooks/
  localization/
    en/
    ar/
  theme/
  types/
  utils/
  config/

assets/
  fonts/
  illustrations/
    fritz/
    heidelberg/
    onboarding/
    categories/
  icons/
  branding/

content/
  bootstrap/
  schemas/
  fixtures/

scripts/
  validate-content/
  import-content/
  upload-content/

docs/
```

This is a proposed structure, not permission to reorganize an existing working project unnecessarily.

---

### 11. SHARED COMPONENT SYSTEM

Create reusable components before building individual screens.

Required components:

- PremiumScreen.
- EditorialHeader.
- IllustratedHero.
- PrimaryButton.
- SecondaryButton.
- IconButton.
- PremiumCard.
- SectionHeader.
- LanguageSelector.
- ProgressBar.
- LearningMapNode.
- LessonCard.
- VocabularyCard.
- DictionaryBottomSheet.
- GrammarTable.
- ExerciseCard.
- MultipleChoiceQuestion.
- SentenceOrderingExercise.
- AudioPlayer.
- NarrationCard.
- RecordingCard.
- ComparisonCard.
- Flashcard.
- AssessmentCard.
- FritzMascot.
- WelcomeModal.
- AdaptiveAdContainer.
- LoadingSkeleton.
- EmptyState.
- ErrorState.
- OfflineNotice.

All components must support:

- English.
- Arabic RTL.
- German LTR content.
- Small phones.
- Large phones.
- Accessibility font scaling.
- Consistent spacing.

Do not create separate duplicate component implementations for Arabic.

---

### 12. LOCALIZATION

Default interface language: English.

Supported interface languages:

- English.
- Modern Standard Arabic.

Target learning language: German.

Prepare future French and Spanish support without exposing incomplete translations.

When Arabic is selected:

- Interface becomes RTL.
- Navigation is appropriately mirrored.
- Educational explanations become Arabic.
- Vocabulary meanings become Arabic.
- Grammar explanations become Arabic.
- Conversation translations become Arabic.
- Listening instructions become Arabic.
- Exercise feedback becomes Arabic.

German learning content always remains LTR.

German audio always remains German.

Use one global localization provider.

Synchronize language selection across:

- Onboarding.
- Home.
- Settings.

Persist language across application restarts.

Changing language must not reset learning progress.

Do not silently display English content as if it were fully translated Arabic content.

---

### 13. ONBOARDING

Create exactly three screens.

#### Screen 1 — Willkommen

- Premium German watercolor architecture.
- STIMME branding.
- English and Arabic language selection.
- Optional learner name.
- Continue button.

#### Screen 2 — Your German journey

- Absolute beginner.
- A1 learner.
- Explain the A1 learning program.
- Show Heidelberg journey artwork.

Do not offer A2, B1 or B2 as selectable learning paths until those levels are available.

#### Screen 3 — Your learning goal

Options:

- 15 minutes.
- 30 minutes.
- 60 minutes.
- 120 minutes.
- Flexible learning.

Motivations:

- Goethe examination.
- Ausbildung.
- Employment.
- Study.
- Integration.
- Personal interest.

Store preferences locally.

No mandatory registration.

No advertisements.

---

### 14. FRITZ — LEARNING COMPANION

Fritz is a friendly red fox inspired by the German Black Forest.

Visual identity:

- Reddish-orange fur.
- Cream chest.
- Expressive dark eyes.
- Forest-green knitted scarf.
- Hand-painted watercolor style.
- Intelligent and encouraging personality.

Required V1 assets:

- Welcome.
- Studying.
- Listening.
- Speaking.
- Celebrating.
- Encouraging.

Use consistent character proportions and artistic style.

Do not generate a different fox for every screen.

First welcome:

- Display once after onboarding.
- Friendly introduction.
- Start my journey button.
- No advertisements.
- No registration requirement.

Daily welcome:

- At most once per local calendar day.
- Actual learning statistics.
- Actual recommended next activity.
- Dismissible.
- Disable option in Settings.

Use deterministic local recommendation logic.

No external AI API is required.

Respect reduced-motion settings.

---

### 15. HOME SCREEN

Follow the approved premium Home visual reference.

Include:

- STIMME branding.
- Language selector.
- Profile shortcut.
- Personalized greeting.
- Heidelberg landscape hero.
- Current A1 progress.
- Continue learning.
- Daily goal and daily word in two columns.
- Quick learning shortcuts.
- Recommended listening.
- Vocabulary review.
- Weekly assessment status.
- One adaptive advertisement at a natural section boundary.

Use real local or synchronized progress.

Do not fabricate:

- Streaks.
- Learned words.
- Completed lessons.
- Listening time.
- Speaking statistics.

For new users, display useful beginner states.

Load locally available information immediately.

Fetch remote updates progressively.

---

### 16. A1 HEIDELBERG LEARNING MAP

A1 is the only active CEFR journey in V1.

Visual theme:

Heidelberg, castle architecture, old town, river and illustrated pathways.

Support the approved 70-day A1 curriculum framework:

- Days 1–7: Foundations.
- Days 8–14: Nouns and articles.
- Days 15–21: Pronouns and basic verbs.
- Days 22–28: Family and personal information.
- Days 29–35: Daily routines and time.
- Days 36–42: Food and shopping.
- Days 43–49: Home and directions.
- Days 50–56: Transport and practical requests.
- Days 57–63: Health, weather and leisure.
- Days 64–70: A1 consolidation and assessment.

Every seventh learning day contains an assessment.

Important:

The complete 70-day content library may be imported progressively.

For Closed Testing, aim for at least one complete seven-day unit containing six substantial lessons and one assessment, together with working listening, speaking and vocabulary practice.

Prefer two complete units if validated content is available.

Do not fabricate missing lessons.

Do not display unavailable lessons as playable.

The curriculum manifest must determine actual available content.

Use distinct node states:

- Available.
- In progress.
- Completed.
- Prerequisite locked.
- Content not yet available.
- Assessment.

---

### 17. DAILY LESSON EXPERIENCE

Use the supplied reference file:

`linguvera-stimme-a1-day-001.json`

Inspect the actual JSON before implementing the content adapter.

The existing file is the initial content contract.

Do not invent an incompatible schema.

If the file is missing, report the blocker and do not claim schema compatibility.

Create a lesson renderer capable of displaying:

- Learning objectives.
- Lesson orientation.
- Alphabet and pronunciation.
- Vocabulary.
- Grammar.
- Reading.
- Conversations.
- Listening.
- Speaking.
- Writing.
- Exercises.
- Active recall.
- Flashcards.
- Assessment.
- Separate answer explanations.

The standard curriculum supports 120-minute lessons.

Users with shorter daily goals must be able to pause and resume.

Do not force completion of a two-hour lesson in one session.

Save progress at appropriate activity boundaries.

Never mark a lesson completed merely because the learner opened it.

Use meaningful completion criteria.

---

### 18. GRAMMAR LIBRARY

Create a premium digital German grammar textbook.

V1 categories should be driven by available A1 content.

Include where available:

- Articles.
- Gender.
- Plurals.
- Personal pronouns.
- Sein.
- Haben.
- Present tense.
- Sentence structure.
- Questions.
- Negation.
- Modal verbs.
- Separable verbs.
- Accusative foundations.
- Dative foundations.

Grammar detail screens contain:

- Localized explanations.
- German examples.
- Localized translations.
- Conjugation tables.
- Common mistakes.
- Guided practice.
- Answer explanations.

Avoid clipped tables.

Do not introduce B2 grammar into A1 lessons.

Reuse grammar content referenced by the curriculum.

---

### 19. VOCABULARY LIBRARY

Build a compact text-based vocabulary library.

Include:

- Search.
- Dynamic categories.
- Actual vocabulary count.
- German word.
- Article where applicable.
- Localized meaning.
- Pronunciation where available.
- Audio.
- Save action.

Dictionary bottom sheet:

- German word.
- Part of speech.
- Article.
- Gender.
- Plural.
- Example sentence.
- Localized translation.
- Audio playback.
- Save and share.

Do not generate individual photographs for every word.

Use efficient virtualized lists.

Vocabulary records must use stable IDs.

Avoid duplicates across lessons.

---

### 20. FLASHCARDS AND SPACED REPETITION

Generate review cards from available curriculum vocabulary.

Support:

- German front.
- English or Arabic back.
- Tap to reveal.
- Remembered.
- Need review.
- Review history.
- Due review count.

Use initial review offsets:

1, 3, 7, 14 and 30 days.

Adapt intervals using recorded review performance.

Store review history in SQLite.

Synchronize authenticated users' progress through Appwrite.

Do not create duplicate cards for the same vocabulary ID and meaning.

---

### 21. LISTENING EXPERIENCE

Create:

- Listening library.
- Category filters.
- Audio exercise details.
- Contextual illustrations.
- Audio playback.
- Playback speed.
- Repeat.
- Optional transcript.
- Comprehension questions.
- Answer explanations.
- Completion.

Keep transcripts hidden initially where appropriate.

Use actual German audio when available.

If a lesson contains only a TTS-ready script:

- Clearly distinguish script-only content.
- Optionally support device TTS after compatibility testing.
- Do not display fake audio durations.
- Do not display a nonfunctional play button.

---

### 22. SPEAKING AND SHADOWING

Create a consistent three-stage flow:

**Listen → Record → Compare**

Include:

- Original German narration.
- Localized translation.
- Useful vocabulary.
- Playback speed.
- Recording permission.
- Actual recording.
- Actual recording duration.
- Original playback.
- Recorded playback.
- Re-record.
- Completion.

Use Expo Audio.

Release audio resources correctly.

Handle interruptions and background behavior.

Store recordings locally by default.

Do not upload learner recordings without a clear feature requirement and appropriate consent.

Do not invent pronunciation accuracy scores.

---

### 23. WEEKLY ASSESSMENT

Every seventh curriculum day must support a structured assessment.

Include:

- Lesen.
- Hören.
- Schreiben.
- Sprechen.
- Grammar and vocabulary within relevant tasks.

Automatically score objective exercises only.

For open-ended writing and speaking:

- Provide model answers.
- Provide self-assessment rubrics.
- Allow manual review where supported.
- Mark unassessed skills clearly.

Never fabricate AI-based speaking or writing scores.

Do not present original practice materials as official Goethe examination papers.

Assessment results must distinguish completed, scored and unassessed activities.

---

### 24. APPWRITE DATA ARCHITECTURE

Create a documented database schema.

Use the currently supported Appwrite database APIs.

Do not mix incompatible legacy and current API patterns.

Suggested tables:

#### profiles

- userId
- displayName
- avatarUrl
- createdAt
- updatedAt

#### user_preferences

- userId
- interfaceLanguage
- dailyGoalMinutes
- motivation
- companionEnabled
- notificationsEnabled
- updatedAt

#### lesson_progress

- userId
- lessonId
- contentVersion
- status
- completedActivityIds
- resumePosition
- completedAt
- updatedAt

#### saved_words

- userId
- vocabularyId
- savedAt

#### flashcard_reviews

- userId
- flashcardId
- reviewState
- reviewCount
- nextReviewAt
- lastReviewedAt

#### assessment_results

- userId
- assessmentId
- attemptId
- objectiveScore
- maximumObjectiveScore
- skillResults
- assessmentStatus
- completedAt

#### study_sessions

- userId
- sessionId
- activityType
- durationSeconds
- occurredAt

Define:

- Appropriate field types.
- Required fields.
- Indexes.
- Ownership.
- Permissions.
- Unique identifiers.
- Idempotency strategy.

Users must only access their own private records.

Never grant unrestricted public write permissions.

Public educational content is served separately through the content layer.

Avoid excessive database requests.

Batch synchronization where appropriate.

---

### 25. CLOUDFLARE R2 CONTENT ARCHITECTURE

Use a versioned content structure.

Suggested layout:

```text
stimme/
  german/
    manifest/
      latest.json
    curriculum/
      v1/
        a1/
          week-01/
            linguvera-stimme-a1-day-001.json
            linguvera-stimme-a1-day-002.json
          week-02/
    audio/
      a1/
        day-001/
        day-002/
    illustrations/
      heidelberg/
      fritz/
      categories/
```

Use a dedicated production content domain when ready.

Do not depend on an unrestricted development endpoint for production delivery.

Public educational content may use public read access through the configured delivery domain.

Administrative upload access must remain private.

For future protected content, use appropriate authorization and server-side access controls.

Prepare a developer-side upload script.

Requirements:

- Validate JSON before upload.
- Verify referenced files.
- Detect duplicate content IDs.
- Preserve existing versions.
- Use appropriate MIME types.
- Use cache headers.
- Support immutable versioned content.
- Publish manifest updates only after required files are available.

Do not overwrite validated content silently.

---

### 26. SQLITE OFFLINE ARCHITECTURE

Maintain local tables for:

- Cached curriculum manifests.
- Cached lessons.
- Vocabulary index.
- Lesson progress.
- Saved vocabulary.
- Flashcard review history.
- Assessment attempts.
- Study sessions.
- User preferences.
- Synchronization queue.

Use versioned database migrations.

Preserve existing local data during upgrades.

Implement:

- Local-first writes.
- Pending synchronization.
- Retry with backoff.
- Idempotent remote updates.
- Conflict resolution.
- Duplicate prevention.

Do not synchronize every audio playback second.

Aggregate meaningful study events.

Do not silently discard guest progress when a user creates an account.

Provide a safe guest-to-account progress migration.

Bundle sufficient validated starter content to make the first learning experience usable without waiting for remote downloads.

---

### 27. PROFILE AND SETTINGS

Include:

- Optional learner name.
- Guest or registered account status.
- A1 progress.
- Completed lessons.
- Learned vocabulary.
- Listening time.
- Speaking activities.
- Assessment history.
- Daily goal.
- Interface language.
- Fritz preference.
- Audio preferences.
- Accessibility preferences.
- Privacy policy.
- Terms.
- Support.
- Sign in.
- Sign out.
- Delete account for registered users.

Only display real statistics.

Implement secure account deletion through supported Appwrite server-side operations.

Remove associated personal data according to the documented deletion policy.

Provide an appropriate external account deletion request mechanism where required by Google Play.

Verify current platform requirements before submission.

Do not expose developer diagnostics in production.

---

### 28. ADMOB AND UMP

Use test advertisements during development and testing.

Plan conservative advertisement placement.

Approved candidate placements:

- Home: one adaptive banner.
- Grammar library: optional adaptive banner.
- Vocabulary library: optional adaptive banner.
- Speaking library: optional adaptive banner.
- Listening library: optional adaptive banner.

Do not display advertisements during:

- Splash.
- Onboarding.
- Authentication.
- Fritz welcome.
- Active lessons.
- Active exercises.
- Recording.
- Flashcard review.
- Weekly assessments.
- Dictionary bottom sheets.
- Account deletion.

V1 does not require rewarded content unlocking because Stories are excluded.

Do not implement App Open advertisements.

Keep interstitial advertisements disabled initially.

Prepare future rewarded and interstitial integrations behind feature flags.

Implement:

- UMP consent flow.
- Consent information updates.
- Privacy options entry where required.
- Ad request eligibility checks.
- No-fill handling.
- Adaptive sizing.
- Proper cleanup.

Do not leave large empty containers when advertisements fail to load.

Verify official Google Mobile Ads and UMP documentation before production.

---

### 29. FEATURE FLAGS

Create centralized feature availability configuration.

Initial configuration:

```typescript
export const FEATURES = {
  a1: true,
  a2: false,
  b1: false,
  b2: false,

  grammar: true,
  vocabulary: true,
  flashcards: true,
  listening: true,
  speaking: true,
  weeklyAssessments: true,

  stories: false,
  career: false,
  ausbildung: false,
  topThema: false,
  goetheB2: false,

  guestMode: true,
  authentication: true,
  cloudSync: true,

  bannerAds: true,
  rewardedAds: false,
  interstitialAds: false,
  appOpenAds: false,
} as const;
```

This is an illustrative configuration.

Only enable features after implementation and verification.

Do not display disabled modules as nonfunctional navigation destinations.

---

### 30. PERFORMANCE REQUIREMENTS

Optimize for budget Android phones.

Requirements:

- Fast startup.
- Immediate local Home rendering.
- Progressive remote loading.
- Efficient SQLite queries.
- Virtualized vocabulary lists.
- Optimized WebP illustrations.
- Appropriate transparent PNG assets.
- Lazy audio downloads.
- Controlled cache size.
- Audio resource cleanup.
- Minimal background activity.
- Lightweight animations.
- No unnecessary API calls.
- No full curriculum download at startup.
- No blocking network requests during navigation.

Use reusable category artwork.

Do not generate hundreds of unnecessary images.

Test memory usage and scrolling behavior where possible.

---

### 31. SECURITY REQUIREMENTS

Implement:

- Least-privilege permissions.
- User-owned Appwrite records.
- Secure session handling.
- Runtime content validation.
- HTTPS-only remote content.
- Safe error handling.
- Private administrative credentials.
- Secure account deletion.
- Input validation.
- Safe synchronization.
- Appropriate privacy disclosures.

Never log:

- Passwords.
- Session secrets.
- Administrative API keys.
- Sensitive user information.

Do not request unnecessary Android permissions.

Request microphone permission only when the user initiates recording.

Inspect the final Android manifest before release.

---

### 32. GOOGLE PLAY CLOSED TESTING STRATEGY

The immediate milestone is a functional A1 Edition release candidate.

Do not wait until all 365 lessons are available.

Before submitting the Closed Testing build, verify:

- Stable startup.
- Working onboarding.
- English and Arabic localization.
- Guest learning.
- Optional authentication if enabled.
- Actual available A1 lessons.
- Working vocabulary and grammar.
- Actual listening and speaking activities.
- Working assessment.
- Progress persistence.
- Offline starter content.
- Privacy policy.
- Data Safety declarations.
- Account deletion where applicable.
- Correct application icon.
- Correct package identifier.
- Correct target SDK requirements.
- Android App Bundle.
- No development-only UI.
- No placeholder navigation.

Verify current Google Play testing requirements for the actual developer account.

Do not assume production access is granted automatically after a fixed testing period.

Collect genuine tester feedback.

During Closed Testing:

- Maintain a stable release branch.
- Fix verified bugs.
- Continue generating validated A1 content.
- Develop future modules separately.
- Avoid introducing major untested changes into the testing build.

Do not publish automatically.

---

### 33. IMPLEMENTATION PHASES

#### Phase 0 — Repository audit

Inspect:

- Existing repository.
- Expo version.
- Package dependencies.
- Navigation.
- Existing screens.
- Existing assets.
- Existing backend integration.
- Available JSON content.
- Existing Git status.

Do not assume the project is empty.

#### Phase 1 — Technical foundation

Implement:

- Expo architecture.
- TypeScript configuration.
- Design tokens.
- Localization.
- SQLite.
- Appwrite integration foundation.
- R2 content repository.
- Environment configuration.
- Shared components.

Perform a small integration test before expanding.

#### Phase 2 — Entry and Home

Implement:

- Splash.
- Onboarding.
- Language selection.
- Fritz.
- Home.
- Primary navigation.

#### Phase 3 — Core A1 learning

Implement:

- Heidelberg map.
- Curriculum manifest.
- Lesson renderer.
- Progress tracking.
- Exercise engine.
- Resume behavior.

#### Phase 4 — Practice modules

Implement:

- Grammar.
- Vocabulary.
- Dictionary.
- Flashcards.
- Listening.
- Speaking.
- Shadowing.

#### Phase 5 — Assessment and account

Implement:

- Weekly assessment.
- Profile.
- Settings.
- Optional authentication.
- Cloud synchronization.
- Account deletion.

#### Phase 6 — Monetization and quality

Implement and verify:

- AdMob.
- UMP.
- Loading states.
- Error states.
- Offline behavior.
- Accessibility.
- Performance.
- Security.

#### Phase 7 — Closed Testing release candidate

Prepare:

- App icon.
- Splash assets.
- Store screenshots.
- Store listing.
- Privacy documentation.
- Android App Bundle.
- Tester checklist.
- Release notes.
- Known limitations.

Do not start all phases simultaneously.

Complete and validate each phase before advancing.

---

### 34. PERSISTENT PROJECT DOCUMENTATION

Create and maintain:

- STIMME_V1_SPEC.md
- DESIGN_SYSTEM.md
- NAVIGATION_MAP.md
- SCREEN_INVENTORY.md
- CONTENT_SCHEMA.md
- APPWRITE_SCHEMA.md
- R2_STORAGE_STRUCTURE.md
- SQLITE_SCHEMA.md
- LOCALIZATION_MATRIX.md
- ASSET_MANIFEST.md
- ADMOB_PLACEMENTS.md
- IMPLEMENTATION_STATUS.md
- DECISIONS.md
- QA_CHECKLIST.md
- RELEASE_CHECKLIST.md

These files are the persistent project source of truth.

Update only relevant sections.

Do not regenerate every document after every change.

Record:

- Completed work.
- Pending work.
- Approved decisions.
- Known issues.
- Technical blockers.
- Required credentials.
- Validation results.
- Next implementation phase.

Another coding agent must be able to continue without repeating the complete repository investigation.

---

### 35. CLAUDE AND CODEX HANDOFF

Claude responsibilities:

- Premium UI implementation.
- Design system.
- Shared visual components.
- Responsive layouts.
- Fritz integration.
- Visual consistency.
- Arabic layout quality.
- Screenshot-based visual review.

Codex responsibilities:

- Appwrite integration.
- SQLite migrations.
- Cloud synchronization.
- R2 content pipeline.
- JSON validation.
- Audio infrastructure.
- Functional testing.
- Security audits.
- Release configuration.

Do not allow both agents to modify the same files simultaneously.

Use Git checkpoints and documented handoffs.

If working alone, preserve the same separation of concerns.

---

### 36. QUALITY ASSURANCE

Run applicable checks:

- TypeScript.
- ESLint.
- Expo Doctor.
- Unit tests.
- Content schema validation.
- Navigation tests.
- Localization coverage checks.
- SQLite migration tests.
- Progress persistence tests.
- Authentication tests.
- Synchronization tests.
- Audio playback tests.
- Recording tests.
- Advertisement consent tests.

Perform device testing where available.

Never claim tests passed unless they were actually executed successfully.

Never claim visual approval without actual visual review.

Report failures and blockers explicitly.

---

### 37. FIRST RESPONSE REQUIRED

Do not immediately generate the entire application.

First:

1. Inspect the existing repository.
2. Inspect the supplied visual references.
3. Inspect the supplied Day 1 JSON.
4. Identify existing completed functionality.
5. Identify missing dependencies.
6. Verify Appwrite and Expo compatibility.
7. Propose the final project architecture.
8. Define the V1 screen inventory.
9. Define the implementation phases.
10. Identify required assets and configuration.
11. Identify genuine blockers.
12. Create or update the persistent project documentation.

Then begin Phase 1.

Use reasonable defaults for reversible technical decisions.

Request approval only for material architecture changes, destructive operations, paid services, secret credentials or significant departures from the approved design.

Do not rush.

Do not expand the V1 scope.

The objective is to deliver a beautiful, functional, stable and educationally serious A1 application suitable for genuine Google Play Closed Testing.

STIMME — Learn German. Build your future.