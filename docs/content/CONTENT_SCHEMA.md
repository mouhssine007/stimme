# STIMME A1 • authoring contract

Use [the structural template](DAY_001_TEMPLATE.json) only in staging. See [validation and import](CONTENT_VALIDATION.md) and [audio delivery](AUDIO_REQUIREMENTS.md). The source of truth is `src/schemas/{lesson,learning,manifest}.ts`. This export describes the installed code. It registers no content.

## Day 1 schedule

|Bundled schedule key|Minutes|Recommended template key|Minutes|
|---|---:|---|---:|
|orientation|10|pronunciation|10|
|pronunciation|25|vocabulary|20|
|vocabulary|15|grammar|20|
|grammar|20|listening|15|
|reading|10|reading|15|
|listeningSpeaking|15|speaking|10|
|exercises|15|writing|10|
|recall|10|exercises|10|
|—|—|recall|5|
|—|—|mastery|5|
|Total|120|Total|120|

`schedule` is ordered and lesson-specific. The app imposes no beginner default. `engine.modules` keeps first occurrences, expands listeningSpeaking into listening and speaking without assigning individual times, inserts untimed writing before exercises unless scheduled explicitly and appends untimed mastery when supported by questions or a mastery block. The overview displays orientation separately. `lessonMinutes` sums scheduled minutes. Keep `durationMinutes` equal to that sum. Assessment timers are independent.

## Type notation and input rules

`?` means optional, including fields with defaults. All other members are required when their parent exists. `S` means trimmed nonempty string, `str` any string, `I` integer, `P` positive integer, `N` nonnegative integer, `num` finite number. `X[]` allows empty arrays, `X[+]` requires at least one. `Id` is S matching `^[\w.-]+$` (ASCII). `DayId` matches `^a1-day-\d{3}$`. `L={en:S,ar:S}`, `T={de:S,en:S,ar:S}`, `M={audio?:S,illustration?:S}`. A plus joins object fields. No nulls. Unknown object keys are normally stripped. Do not rely on them.

TypeScript exports are `Lesson`, `Localized`, `Trilingual`, `Learning`, `Question`, `Task`, `ModuleType`, `CurriculumManifest`, `ManifestLesson`. These describe parsed outputs, including defaults. For authoring use `z.input<typeof LessonSchema>`. Other reusable validators include `AudioSource`, `ScheduleSection`, `wordSchema`, `soundSchema`, `passageSchema`, `trackSchema`, `taskSchema`, `questionSchema` and `assessmentSchema`.

### Lesson root

```text
schemaVersion: string matching ^1\.\d+\.\d+$
id: DayId, level: "A1", week: I 1..10, day: I 1..70
durationMinutes: P, targetLanguage: "de", supportLanguages: ("en"|"ar")[+]
title: T, objectives: L, schedule: {section:ScheduleSection, minutes:P}[+]
category?: S, illustration?: S, prerequisites?: DayId[] = []
learning?: Learning, reviewOffsetsDays?: P[+] = [1,3,7,14,30]
audioStatus?: str, integrationStatus?: str, platforms?: str[]
localization?: {default:"en"|"ar", directions:Record<string,"ltr"|"rtl">, audioLanguage:S}
assessment?: {maximumScore:P, components:Record<string,N>,
  thresholds:{min:I,max:I,label:L}[], officialGoetheScore:false}
```

ScheduleSection accepts exactly the twelve distinct keys in the schedule table. ModuleType excludes listeningSpeaking. Use A1, week 1, day 1 for the absolute beginner template. No learner-level, sublevel or difficulty field exists. The legacy assessment describes a score scale. The interactive test reads `learning.mastery` instead. Status metadata does not publish content.

### Learning object

All ten properties are optional. Supply nonempty material for each scheduled screen. The following uses compact TypeScript notation.

```text
sounds?: (M + {id:Id,target:S,ipa?:S,syllables?:S[],stress?:N,instructions:L,
  contrast?:S,contrastAudio?:S,words?:(T + {ipa?:S,audio?:S})[]})[]
words?: (M + T + {id:Id,article?:"der"|"die"|"das",plural?:S,part?:L,ipa?:S,examples?:T[]})[]
blocks?: {type:"rule"|"tip"|"mistake"|"table"|"diagram"|"exception"|"guidance"|"example",
  title:L,body?:L,rows?:S[+][],parts?:S[],examples?:T[],incorrect?:S}[]
tracks?: (M + {id:Id,title:L,instructions:L,speakers?:S[],
  cues?:{start:num>=0,end:num>0,de:S,speaker?:S}[],transcript?:T,questions?:Question[]})[]
passages?: (M + {id:Id,category?:L,title:T,paragraphs:T[+]})[]
speaking?: Task
writing?: Task
practice?: Question[]
reviews?: (T + M + {id:Id,kind:"grammar"|"vocabulary"})[]
mastery?: {instructions:L,durationSeconds?:P,questions?:Question[]=[],writing?:Task,
  speaking?:Task,retry?:boolean=true,minimumPercent?:num 0..100,requireHumanReview?:boolean=false}

Task = M + {id:Id,instructions:L,objectives?:L,rubric?:L[],starters?:S[],hints?:T[],
  fields?:L[],model?:T[],correction?:L,lines?:(T + {speaker:S,audio?:S})[]}
Question = M + {id:Id,type:ExerciseType,prompt:L,instructions?:L,de?:S,options?:S[],
  prompts?:S[],images?:S[],accepted:S[+][+],caseSensitive?:boolean=true,
  ignorePunctuation?:boolean=true,explanation:L,
  skill?:"listening"|"reading"|"speaking"|"writing"|"language"="language"}
```

### Mapping to the ten screens

Source directory is `src/components/journey/`. `ModuleBody` dispatches by schedule key. `moduleAvailable` checks the presence of some content, not its instructional completeness.

|Screen and component|Authoring rules|
|---|---|
|Pronunciation • Study|Stress indexes syllables from zero. Pair contrast text with its own clip. Include German practice words and translations. Alphabet is legacy.|
|Vocabulary • Study|Use bare German singular in de when article is separate. Gender derives from der, die, das for nominative singular. Supply display-ready plural and example triples. No independent gender, declension or plural rule field.|
|Grammar • Grammar|Use body for the localized rule, rows for ordered German table cells, parts for diagrams, incorrect plus corrected examples for mistakes. Cells have no translation object. Practice draws article, plural, conjugation, correction and blank items from practice.|
|Listening • Skills / ListeningRoom|Attach comprehension questions directly to tracks. Use a single-choice question with listening skill for a question about the parent recording. Type listening requires its own audio field.|
|Reading • Study|Paragraphs remain in array order. The questions tab draws practice with skill reading. No question-to-passage ID link or per-passage vocabulary list. Give unambiguous context in the prompt.|
|Speaking • Skills / Speaking|Use instructions, role lines, speaker names, starters, model and rubric. Shadowing uses manual listening, repetition and recording. No shadowing timeline, speech recognition or automated pronunciation score.|
|Writing • Skills / Notebook|Use localized fields, objectives, hints, starters, model, correction and rubric. Omit fields for one free response. Avoid an empty fields array. Drafts use lesson and task ID. No automatic free-writing grade.|
|Interactive exercises • ExerciseSession / QuestionCard|Use practice. First attempts persist by question ID under exercises plus lesson ID. Retries are practice. Legacy translation is self-check.|
|Spaced repetition • ReviewDeck|Use reviews with explicit kind. Omit reviews to fall back to flashcards. An explicit empty array hides that fallback.|
|Mastery assessment • Assessment|Use mastery with at least one question or writing or speaking task. No required distribution by skill. See completion below.|

### ExerciseType and grading

|Types|Input|
|---|---|
|single, article, boolean|Require options. Boolean requires exactly two. Article choices are strings. Supply one accepted group.|
|multiple|Require options. One group per required selection. Keep alternatives disjoint. Order is irrelevant, duplicates fail and selection count must match.|
|sentenceOrder, wordOrder|Require options as tokens. Repeated tokens allowed. Use one accepted group with complete space-joined strings.|
|matching, imageMatching|Require options. One prompt or image respectively per accepted slot.|
|blanks, form|One prompt per slot.|
|listening, dictation|Require audio.|
|blank, plural, conjugation, translation, reading, shortAnswer, correction|Use de for German context. Supply accepted alternatives per answer.|

Options switch the card from typed entry to selection. Omit unused arrays. Except for ordering, options must be unique and contain every accepted option exactly. Prompts and images are plain strings. All accepted groups must be nonempty. Answer order matters outside multiple. The engine uses NFC, normalizes spaces and trims. Typed answers (no options, blank, blanks or ordering) can discard quotation marks and replace punctuation with spaces. See `normalize` in `src/features/curriculum/engine.ts` for the exact characters. Case matters unless disabled, when German lowercasing applies. A capitalization-only mismatch is incorrect. No partial credit, fuzzy matching or automatic synonym expansion.

### Optional legacy root fields

Omitting a legacy block produces empty defaults for the renderer. When present its nested required fields must validate.

```text
Open = {question:L,answer:S}
orientation?: {explanation:L,falseFriends:T[],cognates:T[]}
alphabet?: S[], alphabetNames?: Record<string,str>, alphabetExplanation?: L
pronunciation?: {pattern:S,explanation:L,example:S,examples:S[+]}[], pronunciationNotes?: L
vocabulary?: T[+], vocabularyExplanation?: L
nouns?: {article:"der"|"die"|"das",singular:S,plural:S,meaning:L}[]
grammar?: {explanation:L,sein:Record<string,S>,register:L,examples:T[],pronouns:T[],patternNote:L}
dialogue?: (T + {speaker:S})[+]
reading?: {title:T,instructions:L,questions:Open[]}
listening?: {id:S,transcript:T,answers:S[],questions:Open[+],audio:AudioSource}[]
listeningInstructions?: L, speaking?: T[], speakingInstructions?: L, speakingPrompts?: T[]
exercises?: {
  instructions:{sentenceOrder:L,translation:L,correction:L,multipleChoice:L},
  sentenceOrder:{tokens:S[2 or more],answer:S}[],translation:T[],
  correction:{incorrect:S,answer:S,feedback:L}[],
  multipleChoice:{id:S,question:L,options:S[2 or more],correctIndex:N,feedback:L}[],
  writing:L,writingModel:T[]}
flashcards?: T[], recallInstructions?: L
AudioSource = {type:"tts",locale:S,text:S} | {type:"file",url:S,durationSeconds?:num>0}
```

`correctIndex` is zero-based and must be in range. Keep legacy questions, feedback, scripts and models consistent with learning. `LessonReader` explicitly uses legacy pronunciation, vocabulary, grammar, reading/dialogue, exercises (including writing), recall and combined listeningSpeaking. It delegates separate listening, speaking, writing and mastery to ModuleBody. A learning-only document may parse but leave guided pages empty. The vocabulary index also reads only legacy vocabulary and nouns. Legacy multipleChoice supplies fallback mastery. Do not duplicate unrelated exercises merely to fill the template.

## Identity, review and completion

Keep stable IDs across edits. Avoid reusing an ID for a different item, including across task and exam groups. Grammar blocks, nested pronunciation words, task lines, cues and paragraphs have no ID. Array order matters. `src/utils/ids.ts` lowercases and folds German umlauts and ß for slugs. Vocabulary uses `de:<German slug>`, flashcards use `fc:<German slug>:<English meaning slug>`. Editing English can reset card identity. Distinct authored IDs do not prevent slug collisions. Index inserts ignore existing rows.

`practiceRepository.rateCard` schedules local calendar days from rating time. A new or forgotten card starts before step 0. Again resets to step 0, Hard holds at the current step (minimum 0), Good advances one, Easy two, capped at the last offset. Again is due after the first offset. ReviewDeck snapshots due cards at entry. Remembered at the final step counts as mastered. Use increasing positive offsets.

Every seventh day uses the same lesson shape with manifest kind `assessment`. Schedule mastery explicitly and supply its tasks. Weekly questions are sorted by listening, reading, writing, speaking, language, followed by separate writing and speaking tasks if present. No separate weekly JSON schema. The timer uses seconds. Retry controls the result screen. Only objective questions count, one point each. Display percent rounds, the threshold compares the unrounded ratio. Results are `passed`, `notPassed`, `recorded` without a threshold or `pending` with human review or no objective questions. Open tasks are unassessed. There is no reviewer workflow or official Goethe score.

Progress is separate from scoring. The overview saves explicit section completions and passes an assessment submission callback that ignores the passed flag. Guided exercises require all legacy choices answered, not all correct. `nextPart` checks schedule keys and `saveSection` completes a lesson when no scheduled key remains. An implicit mastery item need not block completion. Never assume a minimumPercent enforces unlocking. `lesson_progress`, `assessment_attempts`, `learning_records` and `flashcard_reviews` hold different aspects of activity. See [validation](CONTENT_VALIDATION.md) for publication and storage.
