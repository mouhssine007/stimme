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
import { AppText, GermanText } from '@/components/ui';
import { Band, Sheet } from './ModuleKit';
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
    case 'orientation': {
      const ui = engineLabels[language];
      const intro = lesson.orientation.explanation[language].trim();
      const goals = lesson.objectives[language].trim();
      const words = lesson.learning?.words?.filter(w => w[language]?.trim()).slice(0, 3);
      return <>
      <Sheet>
        <Band>{ui.objectives}</Band>
        <GermanText variant="headline">{lesson.title.de}</GermanText>
        {!!goals && <AppText>{goals}</AppText>}
        {!!intro && intro !== goals && <AppText>{intro}</AppText>}
      </Sheet>
      {[...lesson.orientation.cognates, ...lesson.orientation.falseFriends].map((item,i) =>
        <Reveal key={i} item={item} language={language} />)}
      {!intro && !!words?.length && <Sheet>
        <Band>{ui.vocabulary}</Band>
        {words.map(w => <Reveal key={w.id} item={{...w, de:[w.article,w.de].filter(Boolean).join(' ')}} language={language}/>)}
      </Sheet>}
      {!intro && (['speaking','writing'] as const).map(skill => {
        const task = lesson.learning?.[skill]?.instructions[language]?.trim();
        return task ? <Sheet key={skill}><Band>{ui[skill]}</Band><AppText>{task}</AppText></Sheet> : null;
      })}
    </>;
    }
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
