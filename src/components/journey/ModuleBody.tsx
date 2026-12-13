import { Grammar } from './Grammar';
import { Pronunciation, Reading, Vocabulary } from './Study';
import { ListeningRoom, Notebook, Speaking } from './Skills';
import { ReviewDeck } from './ReviewDeck';
import { ExerciseSession } from './ExerciseSession';
import { engineLabels } from './engineLabels';
import { legacyQuestions } from '@/features/curriculum/engine';
import { useMemo } from 'react';
import { Prompt, Reveal } from './PracticeActivities';
import { Assessment } from './Assessment';
import { AppText } from '@/components/ui';
import type { ModuleType } from '@/schemas/learning';
import type { StudyProps } from './Study';
export function ModuleBody({ lesson, language, section, onResult }: StudyProps & { section: ModuleType; onResult?: (passed: boolean, answers: Record<string, number>) => void }) {
  const props = { lesson, language };
  const e = lesson.exercises;
  const legacy = useMemo(() => legacyQuestions(lesson), [lesson]);
  switch (section) {
    case 'vocabulary': return <Vocabulary {...props} />;
    case 'grammar': return <Grammar {...props} />;
    case 'pronunciation': return <Pronunciation {...props} />;
    case 'reading': return <Reading {...props} />;
    case 'listening': return <ListeningRoom {...props} />;
    case 'speaking': return <Speaking {...props} />;
    case 'writing': return <Notebook {...props} />;
    case 'recall': return <ReviewDeck {...props} />;
    case 'orientation': return <>
      <AppText>{lesson.orientation.explanation[language]}</AppText>
      {[...lesson.orientation.cognates, ...lesson.orientation.falseFriends].map((item,i) =>
        <Reveal key={i} item={item} language={language} />)}
    </>;
    case 'exercises': return <>
      <ExerciseSession id={lesson.id} language={language}
        questions={lesson.learning?.practice?.length ? lesson.learning.practice : legacy} />
      {!lesson.learning?.practice?.length && !!e.translation.length && <>
        <AppText variant="headline">{engineLabels[language].translation}</AppText>
        <AppText>{e.instructions.translation[language]}</AppText>
        <AppText variant="caption">{engineLabels[language].selfOnly}</AppText>
        {e.translation.map((q,i) => <Prompt key={i} prompt={q[language]} answer={q.de} />)}
      </>}
    </>;
    case 'mastery': return <Assessment {...props} onResult={onResult} />;
  }
}
