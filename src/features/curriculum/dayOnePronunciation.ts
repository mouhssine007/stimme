import type { Lesson } from '@/schemas/lesson';
import type { Question } from '@/schemas/learning';

export type Drill = { question: Question; letter?: string; diagram?: string };
type Pair = { en: string; ar: string };
const t = (en: string, ar: string): Pair => ({ en, ar });

// A lesson export may omit individual word clips. Keep the task answerable offline.
const written: Record<string, Pair> = {
  later:t('Complete the farewell meaning “See you later”.','أكمل عبارة الوداع التي تعني «أراك لاحقًا».'),
  bye:t('Which farewell contains a short ü?', 'أيّ عبارة وداع تحتوي على ü قصيرة؟'),
  initial:t('Which letter starts the verb in this sentence?', 'بأيّ حرف يبدأ الفعل في هذه الجملة؟'),
  mine:t('Complete the word meaning “my”.', 'أكمل الكلمة التي تدلّ على الملكية بمعنى «لي».'),
  how:t('Write the first word of the question “How are you?”', 'اكتب الكلمة الأولى في سؤال «كيف حالك؟».'),
  ich:t('Complete the German word for “I”.','أكمل الضمير الألماني الذي يعني «أنا».'),
  nicht:t('Which word ends in cht?', 'أيّ كلمة تنتهي بالحروف cht؟'),
  today:t('Which word has the same vowel sound as Deutsch?', 'أيّ كلمة لها صوت العلّة نفسه كما في Deutsch؟'),
  recall:t('Write the German word for “today”.','اكتب كلمة «اليوم» بالألمانية.'),
};
const gaps: Record<string,string> = {initial:'Ich _ohne in Berlin.',mine:'m__n',ich:'i__',how:'___ geht’s?'};

// Keep alphabet assets local and resolve word clips against the loaded lesson version.
export function dayOneDrills(lesson: Lesson): Drill[] {
  if (lesson.id !== 'a1-day-001' || !lesson.learning?.sounds?.length) return [];
  const words = [...(lesson.learning?.words ?? []), ...(lesson.learning?.sounds ?? []).flatMap(s => s.words ?? [])];
  const drills: Drill[] = [];
  function add(id: string, prompt: Pair, answer: string | string[], options: string[] | undefined,
    explanation: Pair, source?: { letter?: string; word?: string; de?: string; diagram?: string }) {
    const { letter, word, de } = source ?? {};
    const audio = word && words.find(w => w.de === word && w.audio)?.audio;
    if (letter && !lesson.alphabet.includes(letter)) return;
    const fallback = word && !audio;
    drills.push({ letter, diagram: source?.diagram, question: {
      id: 'd001-pr-' + id, prompt: fallback ? written[id] ?? prompt : prompt,
      explanation, options, de: fallback ? gaps[id] ?? de : de, audio,
      type: Array.isArray(answer) ? 'multiple' : options ? 'single' : audio ? 'dictation' : 'shortAnswer',
      skill: audio || letter ? 'listening' : 'language',
      accepted: (Array.isArray(answer) ? answer : [answer]).map(a => [a]),
      caseSensitive: !!options, ignorePunctuation: true,
    } });
  }
  const hear = t('Which letter do you hear?', 'ما الحرف الذي تسمعه؟');
  add('bee', hear, 'B', ['P','B','D'], t('B starts with a voiced sound followed by a long E. Compare B and P in the alphabet.',
    'يبدأ اسم B بصوت مجهور تليه E طويلة. قارن بين B وP في الأبجدية.'), {letter:'B'});
  add('jot', t('Which letter has this name and starts ja?', 'ما الحرف الذي تسمع اسمه وتبدأ به كلمة ja؟'),
    'J',['J','G','Y'],t('J is called Jott. In ja it sounds like the y in yes.',
    'اسم J هو Jott، وفي ja يُنطق مثل الياء في بداية كلمة يوم.'),{letter:'J'});
  add('zee',t('Listen to the letter name. Which word begins with that letter?', 'استمع إلى اسم الحرف. أي كلمة تبدأ به؟'),
    'Zeit',['Sie','Tag','Zeit'],t('Z is called Zett. In Zeit it starts with the combined sound [ts].',
    'اسم Z هو Zett، وتبدأ Zeit بصوت [ts]، أي ت تليها س مباشرة.'),{letter:'Z'});
  add('ae', hear, 'Ä', ['A','Ä','Ö'],
    t('For Ä, move your tongue forward compared with A. Keep your lips relaxed.',
      'عند نطق Ä، قدّم لسانك قليلًا مقارنةً بنطق A، وأرخِ شفتيك.'), { letter: 'Ä' });
  add('ue', hear, 'Ü', ['Ö','U','Ü'],
    t('Ü has the tongue position of I with rounded lips. For U the tongue is farther back.',
      'لنطق Ü، ضع لسانك كما لو كنت تنطق I ودوّر شفتيك. عند نطق U يتراجع اللسان.'), { letter: 'Ü' });
  add('oe', t('Listen. Which vowel matches the recording?', 'استمع واختر حرف العلة الذي يطابق التسجيل.'),
    'Ö', ['Ö','Ü','O'], t('For Ö, start with a long E and round your lips. Your tongue is lower than for Ü.',
      'ابدأ بصوت E طويل ودوّر شفتيك لنطق Ö. يكون اللسان أخفض منه عند نطق Ü.'), { letter: 'Ö' });
  add('eszett', t('Which symbol has this name?', 'أيّ رمز يحمل هذا الاسم؟'), 'ß', ['S','Z','ß'],
    t('The name is Eszett. In heiße, ß represents a voiceless s sound.',
      'اسم الحرف هو Eszett. وفي كلمة heiße يُنطق ß مثل السين المهموسة.'), { letter: 'ß' });
  add('later', t('Listen and fill in the missing vowel.', 'استمع وأكمل حرف العلة الناقص.'), 'ä', ['e','ä','a'],
    t('In später the long vowel is written ä. Keep both dots.',
      'نكتب حرف العلة الطويل في später على شكل ä بنقطتين.'), { word: 'Bis später', de: 'Bis sp_ter!' });
  add('bye', t('Choose the spelling with the vowel you hear.', 'اختر الكتابة التي تطابق الصوت الذي تسمعه.'),
    'Tschüss', ['Tschuss','Tschöss','Tschüss'], t('Tschüss has a short ü. Round your lips and keep your tongue forward.',
      'صوت ü في Tschüss قصير. دوّر شفتيك وأبقِ لسانك في مقدمة الفم.'), { word: 'Tschüss' });
  add('name', t('Complete the word in standard German spelling as used in Germany.', 'أكمل الكلمة وفق الإملاء المعتمد في ألمانيا.'),
    'ß', ['ß','ss','z'], t('In heiße the sharp s follows the diphthong ei, so Germany uses ß here.',
      'في heiße يأتي صوت السين المهموسة بعد الصوت المركّب ei، لذا يُكتب هنا ß في ألمانيا.'), { word: 'heiße', de: 'Ich hei_e …' });
  add('initial', t('Which letter starts the word you hear?', 'بأي حرف تبدأ الكلمة التي تسمعها؟'), 'w', ['f','w','m'],
    t('In wohne, w is voiced. Feel the vibration as your upper teeth touch your lower lip.',
      'صوت w في wohne مجهور. لاحظ الاهتزاز عندما تلامس أسنانك العليا شفتك السفلى.'), { word: 'wohne' });
  add('mine', t('Which pair of letters represents the changing vowel sound?', 'أي حرفين يمثّلان صوت العلة المركّب؟'),
    'ei', ['ie','eu','ei'], t('In mein the sound glides from a towards i. Write ei, not ie.',
      'في mein ينتقل الصوت من a نحو i. نكتب ei وليس ie.'), { word: 'mein' });
  add('long-i', t('Select both words with a long i sound.', 'اختر الكلمتين اللتين تحتويان على صوت i طويل.'),
    ['Sie','wie'], ['mein','Sie','wie','ich'], t('Sie and wie share the long ie. The i in ich is short and mein has ei.',
      'تشترك Sie وwie في صوت ie الطويل. أما i في ich فقصير، وفي mein نسمع ei.'));
  add('how', t('Write the word you hear. Pay attention to the vowel order.', 'اكتب الكلمة التي تسمعها وانتبه لترتيب حرفي العلة.'),
    'wie', undefined, t('Write w followed by ie for the single long vowel in wie.',
      'نكتب w ثم ie لتمثيل صوت العلة الطويل في wie.'), { word: 'wie' });
  add('ich', t('Which letters make the final sound?', 'أي حرفين يمثّلان الصوت الأخير؟'), 'ch', ['sch','ch','ck'],
    t('In ich, air passes gently between the middle of the tongue and the hard palate.',
      'عند نطق ch في ich يمرّ الهواء برفق بين وسط اللسان والحنك الصلب.'), { word: 'ich' });
  add('nicht', t('Which word adds a t immediately after the sound you hear at the end of ich?',
    'في أي كلمة يأتي حرف t مباشرة بعد الصوت الأخير في ich؟'), 'nicht', ['Deutsch','ich','nicht'],
    t('In nicht, the soft ch is followed by t. Say both without adding a vowel.',
      'في nicht يأتي t بعد صوت ch الرقيق. انطقهما من دون إضافة حركة بينهما.'), { word: 'nicht' });
  add('today', t('Listen and choose the word with the same vowel sound as eu in Deutsch.',
    'استمع واختر الكلمة التي تحتوي على صوت eu نفسه كما في Deutsch.'), 'heute', ['heute','heiße','Sie'],
    t('Deutsch and heute share eu. The vowel in heiße is ei, and Sie has a long ie.',
      'نسمع eu في Deutsch وheute، بينما نسمع ei في heiße وie الطويلة في Sie.'), { word: 'Deutsch' });
  add('recall', t('Listen, repeat once, then type the whole word.', 'استمع وردّد مرة واحدة، ثم اكتب الكلمة كاملة.'),
    'heute', undefined, t('In heute, write eu after h and remember the quiet final e.',
      'في heute اكتب eu بعد h ولا تنسَ حرف e الخفيف في النهاية.'), { word: 'heute' });
  add('shape-open',t('Which long vowel matches this unrounded mouth position?', 'أيّ صوت طويل يطابق وضع الشفتين غير المدوّرتين؟'),
    'Ä',['Ö','Ä','Ü'],t('For Ä the lips stay unrounded. Ö and Ü both need rounded lips.',
    'تبقى الشفتان من دون تدوير عند نطق Ä، بينما يتطلّب نطق Ö وÜ تدويرهما.'),{diagram:'Ä'});
  add('shape-high',t('Which word uses this high tongue position with rounded lips?', 'في أي كلمة يرتفع اللسان هكذا مع تدوير الشفتين؟'),
    'Tür',['Tür','Käse','schön'],t('The long Ü in Tür has a higher tongue position than the long Ö in schön.',
    'يرتفع اللسان عند نطق Ü الطويلة في Tür أكثر منه عند نطق Ö الطويلة في schön.'),{diagram:'Ü'});
  return drills;
}
