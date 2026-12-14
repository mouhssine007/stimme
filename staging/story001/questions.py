# Five comprehension questions per chapter. Prompts and explanations are localized; answers stay German.
TF = ['richtig', 'falsch']
def q(i, type, en, ar, answer, why_en, why_ar, de=None, options=None, **extra):
    out = {'id': i, 'type': type, 'prompt': {'en': en, 'ar': ar}, 'accepted': answer if isinstance(answer, list) else [[answer]],
           'explanation': {'en': why_en, 'ar': why_ar}, 'skill': 'reading', **extra}
    if de: out['de'] = de
    if options: out['options'] = options
    return out
def one(i, en, ar, options, answer, why_en, why_ar, de=None): return q(i, 'single', en, ar, answer, why_en, why_ar, de, options)
def tf(i, de, answer, why_en, why_ar): return q(i, 'boolean', 'True or false?', 'صحيح أم خطأ؟', answer, why_en, why_ar, de, TF)
def order(i, words, sentence, why_en, why_ar): return q(i, 'wordOrder', 'Put the words in order.', 'رتّب الكلمات.', sentence, why_en, why_ar, options=words)
def blank(i, de, answer, why_en, why_ar): return q(i, 'blank', 'Fill in the missing word.', 'أكمل الكلمة الناقصة.', answer, why_en, why_ar, de, caseSensitive=False)

QUESTIONS = [
 [one('k1q1', 'Where does Lukas want to go?', 'إلى أين يريد لوكاس السفر؟', ['nach Berlin', 'nach Hamburg', 'nach München'], 'nach Berlin', 'He wants to travel to Berlin.', 'يريد السفر إلى برلين.'),
  tf('k1q2', 'Der Zug ist pünktlich.', 'falsch', 'It is quarter past nine and the train is not there yet.', 'الساعة التاسعة والربع والقطار لم يصل بعد.'),
  one('k1q3', 'What colour is his scarf?', 'ما لون وشاحه؟', ['rot', 'braun', 'schwarz'], 'rot', 'He wears a red scarf and a brown jacket.', 'يرتدي وشاحًا أحمر وسترة بنية.'),
  blank('k1q4', 'Neben seinem Koffer liegt jetzt eine schwarze ___.', 'Tasche', 'The stranger left his black bag.', 'ترك الرجل الغريب حقيبته السوداء.'),
  order('k1q5', ['ich', 'Was', 'jetzt', 'mache'], 'Was mache ich jetzt', 'A question with a question word: the verb comes second.', 'في السؤال بأداة استفهام يأتي الفعل ثانيًا.')],
 [one('k2q1', 'Who helps Lukas at the information desk?', 'من يساعد لوكاس في مكتب الاستعلامات؟', ['Emma', 'Helene', 'die alte Frau'], 'Emma', 'Emma works at the information desk.', 'تعمل إيما في مكتب الاستعلامات.'),
  q('k2q2', 'multiple', 'What is in the bag? Choose all.', 'ماذا يوجد في الحقيبة؟ اختر كل ما ينطبق.', [['ein Foto'], ['ein Schlüssel'], ['ein Brief']], 'The bag holds a photo, a key and a letter.', 'في الحقيبة صورة ومفتاح ورسالة.', options=['ein Foto', 'ein Schlüssel', 'ein Brief', 'ein Schal']),
  tf('k2q3', 'Die alte Frau kennt den Mann.', 'falsch', 'She says: „Nein, leider nicht.“', 'تقول: لا، للأسف.'),
  one('k2q4', 'Which name is on the letter?', 'أي اسم مكتوب على الرسالة؟', ['Friedrich Weber', 'Lukas Weber', 'Friedrich Müller'], 'Friedrich Weber', 'The letter shows the name Friedrich Weber.', 'على الرسالة اسم فريدريش فيبر.'),
  order('k2q5', ['mir', 'Sie', 'helfen', 'Können'], 'Können Sie mir helfen', 'The modal verb comes first, the infinitive at the end.', 'الفعل المساعد في البداية والمصدر في النهاية.')],
 [one('k3q1', 'How old is Herr Weber?', 'كم عمر السيد فيبر؟', ['achtzig', 'achtzehn', 'sechzig'], 'achtzig', 'He is eighty years old.', 'عمره ثمانون عامًا.'),
  blank('k3q2', 'Auf der Rückseite steht eine Adresse: ___ 12.', 'Bahnhofstraße', 'The house is at 12 Bahnhofstraße.', 'المنزل في شارع المحطة رقم 12.'),
  tf('k3q3', 'Emma geht mit Lukas zum Haus.', 'falsch', 'Emma stays at the information desk.', 'تبقى إيما في مكتب الاستعلامات.'),
  one('k3q4', 'What is beside the door?', 'ماذا يوجد بجانب الباب؟', ['ein Fahrrad', 'ein Koffer', 'eine Bank'], 'ein Fahrrad', 'A bicycle stands beside the door.', 'توجد دراجة بجانب الباب.'),
  one('k3q5', 'Who opens the door?', 'من يفتح الباب؟', ['die Frau von Herrn Weber', 'Herr Weber', 'Emma'], 'die Frau von Herrn Weber', '„Friedrich ist mein Mann.“', 'تقول: فريدريش زوجي.')],
 [one('k4q1', 'How old is Friedrich in the photo?', 'كم عمر فريدريش في الصورة؟', ['zehn', 'zwölf', 'zwanzig'], 'zehn', 'He is ten years old in the photo.', 'عمره عشر سنوات في الصورة.'),
  one('k4q2', 'What is the small key for?', 'لأي شيء المفتاح الصغير؟', ['für eine alte Kiste', 'für das Haus', 'für den Koffer'], 'für eine alte Kiste', 'The key opens an old box with photos and letters.', 'المفتاح لصندوق قديم فيه صور ورسائل.'),
  tf('k4q3', 'Friedrich ist glücklich.', 'richtig', 'He calls happily: „Meine Tasche!“', 'يصيح بسعادة: حقيبتي!'),
  order('k4q4', ['am', 'sie', 'habe', 'Ich', 'gefunden', 'Bahnhof'], 'Ich habe sie am Bahnhof gefunden', 'In the Perfekt, the participle goes to the end.', 'في الماضي التام يأتي اسم المفعول في النهاية.'),
  one('k4q5', 'What does Lukas take with him to Berlin?', 'ماذا يحمل لوكاس معه إلى برلين؟', ['eine schöne Erinnerung', 'die schwarze Tasche', 'den kleinen Schlüssel'], 'eine schöne Erinnerung', 'He returns the bag and takes a beautiful memory with him.', 'أعاد الحقيبة وأخذ معه ذكرى جميلة.')],
]
