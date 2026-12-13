/** Approved 70-day A1 Heidelberg framework (spec §16). Structure only, not lesson content. */
export const A1_TOTAL_DAYS = 70;
export const DAYS_PER_WEEK = 7;

export const units = [
  { de: 'Erste Kontakte', en: 'Foundations', ar: 'التعارف والأساسيات', description: { en: 'Greetings, names and first conversations', ar: 'التحيات والأسماء والمحادثات الأولى' }, art: 'foundations' },
  { de: 'Meine Familie', en: 'My family', ar: 'عائلتي', description: { en: 'Relatives, relationships and possession', ar: 'الأقارب والعلاقات والملكية' }, art: 'family' },
  { de: 'Mein Alltag', en: 'Daily life', ar: 'حياتي اليومية', description: { en: 'Routines, time and activities', ar: 'الروتين والوقت والأنشطة' }, art: 'daily-life' },
  { de: 'Essen und Trinken', en: 'Food and drinks', ar: 'الطعام والشراب', description: { en: 'Meals, menus and preferences', ar: 'الوجبات والقوائم والتفضيلات' }, art: 'food' },
  { de: 'Wohnen und Leben', en: 'Home and living', ar: 'السكن والحياة', description: { en: 'Rooms, furniture and surroundings', ar: 'الغرف والأثاث والمحيط' }, art: 'home' },
  { de: 'Unterwegs', en: 'Getting around', ar: 'التنقل والمواصلات', description: { en: 'Transport, tickets and directions', ar: 'النقل والتذاكر والاتجاهات' }, art: 'transport' },
  { de: 'Arbeit und Freizeit', en: 'Work and leisure', ar: 'العمل ووقت الفراغ', description: { en: 'Jobs, study and hobbies', ar: 'المهن والدراسة والهوايات' }, art: 'work-leisure' },
  { de: 'Gesundheit und Körper', en: 'Health and body', ar: 'الصحة والجسم', description: { en: 'Symptoms, appointments and advice', ar: 'الأعراض والمواعيد والنصائح' }, art: 'health' },
  { de: 'Einkaufen und Reisen', en: 'Shopping and travel', ar: 'التسوق والسفر', description: { en: 'Prices, money and travel plans', ar: 'الأسعار والنقود وخطط السفر' }, art: 'shopping-travel' },
  { de: 'Prüfungsvorbereitung', en: 'Exam preparation', ar: 'التحضير للامتحان', description: { en: 'Revision, practice and exam skills', ar: 'المراجعة والتدريب ومهارات الامتحان' }, art: 'exam' },
] as const;

export const weekOfDay = (day: number) => Math.ceil(day / DAYS_PER_WEEK);
/** Every seventh learning day is an assessment. */
export const isAssessmentDay = (day: number) => day % DAYS_PER_WEEK === 0;

/** Planned labels are never used as proof of publication. Indexed by day - 1. */
export const dayPlan = [
  // Week 1
  { en: "Greetings and introductions", ar: 'التحيات والتعارف', category: 'greetings' },
  { en: "Alphabet and spelling", ar: 'الأبجدية والتهجئة', category: 'alphabet' },
  { en: "Countries and origins", ar: 'البلدان والأصول', category: 'countries' },
  { en: "Numbers and personal information", ar: 'الأرقام والمعلومات الشخصية', category: 'numbers' },
  { en: "Languages and professions", ar: 'اللغات والمهن', category: 'languages' },
  { en: "Classroom objects and articles", ar: 'أدوات الفصل وأدوات التعريف', category: 'classroom' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 2
  { en: "Family members", ar: 'أفراد العائلة', category: 'family' },
  { en: "Introducing other people", ar: 'تقديم الآخرين', category: 'people' },
  { en: "Possessions and haben", ar: 'الملكية وفعل haben', category: 'grammar' },
  { en: "Possessive articles", ar: 'أدوات الملكية', category: 'grammar' },
  { en: "Describing people", ar: 'وصف الأشخاص', category: 'people' },
  { en: "Talking about my family", ar: 'الحديث عن عائلتي', category: 'family' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 3
  { en: "Daily activities", ar: 'الأنشطة اليومية', category: 'clock' },
  { en: "Telling the time", ar: 'قراءة الساعة', category: 'clock' },
  { en: "Days and schedules", ar: 'الأيام والجداول', category: 'calendar' },
  { en: "Separable verbs", ar: 'الأفعال المنفصلة', category: 'grammar' },
  { en: "Sentence structure and time expressions", ar: 'تركيب الجملة والتعبير عن الوقت', category: 'grammar' },
  { en: "Describing my daily routine", ar: 'وصف روتيني اليومي', category: 'clock' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 4
  { en: "Food and meals", ar: 'الطعام والوجبات', category: 'food' },
  { en: "Drinks and preferences", ar: 'المشروبات والتفضيلات', category: 'drinks' },
  { en: "Accusative articles", ar: 'أدوات النصب', category: 'grammar' },
  { en: "Shopping for groceries", ar: 'شراء المواد الغذائية', category: 'shopping' },
  { en: "Ordering at a restaurant", ar: 'الطلب في المطعم', category: 'restaurant' },
  { en: "Negation and food preferences", ar: 'النفي والتفضيلات الغذائية', category: 'food' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 5
  { en: "Houses and apartments", ar: 'المنازل والشقق', category: 'home' },
  { en: "Rooms and furniture", ar: 'الغرف والأثاث', category: 'furniture' },
  { en: "Describing my home", ar: 'وصف منزلي', category: 'home' },
  { en: "Location and basic dative", ar: 'المكان وأساسيات الداتيف', category: 'grammar' },
  { en: "Addresses and neighbourhoods", ar: 'العناوين والأحياء', category: 'directions' },
  { en: "Finding accommodation", ar: 'البحث عن سكن', category: 'home' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 6
  { en: "Transportation", ar: 'وسائل النقل', category: 'transport' },
  { en: "Places in the city", ar: 'أماكن في المدينة', category: 'directions' },
  { en: "Asking for directions", ar: 'السؤال عن الاتجاهات', category: 'directions' },
  { en: "Modal verbs k\u00f6nnen and m\u00fcssen", ar: 'الفعلان المساعدان können وmüssen', category: 'grammar' },
  { en: "Tickets and timetables", ar: 'التذاكر والمواعيد', category: 'transport' },
  { en: "Giving simple directions", ar: 'إعطاء اتجاهات بسيطة', category: 'directions' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 7
  { en: "Jobs and workplaces", ar: 'المهن وأماكن العمل', category: 'work' },
  { en: "Working hours", ar: 'ساعات العمل', category: 'clock' },
  { en: "Hobbies and interests", ar: 'الهوايات والاهتمامات', category: 'hobbies' },
  { en: "Invitations and appointments", ar: 'الدعوات والمواعيد', category: 'calendar' },
  { en: "Modal verbs wollen and d\u00fcrfen", ar: 'الفعلان المساعدان wollen وdürfen', category: 'grammar' },
  { en: "Connecting simple sentences", ar: 'ربط الجمل البسيطة', category: 'grammar' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 8
  { en: "Parts of the body", ar: 'أجزاء الجسم', category: 'health' },
  { en: "Symptoms and illnesses", ar: 'الأعراض والأمراض', category: 'health' },
  { en: "Making a doctor's appointment", ar: 'حجز موعد مع الطبيب', category: 'calendar' },
  { en: "Giving simple advice", ar: 'تقديم نصائح بسيطة', category: 'health' },
  { en: "At the pharmacy", ar: 'في الصيدلية', category: 'health' },
  { en: "Health conversations and revision", ar: 'حوارات صحية ومراجعة', category: 'revision' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 9
  { en: "Clothes and colours", ar: 'الملابس والألوان', category: 'shopping' },
  { en: "Prices and shopping", ar: 'الأسعار والتسوق', category: 'shopping' },
  { en: "Weather and seasons", ar: 'الطقس والفصول', category: 'weather' },
  { en: "Travel and accommodation", ar: 'السفر والإقامة', category: 'travel' },
  { en: "Introduction to Perfekt with haben", ar: 'مقدمة في الماضي التام مع haben', category: 'grammar' },
  { en: "Perfekt with sein and travel experiences", ar: 'الماضي التام مع sein وتجارب السفر', category: 'travel' },
  { en: "Weekly assessment", ar: 'التقييم الأسبوعي', category: 'assessment' },
  // Week 10
  { en: "Vocabulary and grammar revision", ar: 'مراجعة المفردات والقواعد', category: 'revision' },
  { en: "Goethe A1 Lesen preparation", ar: 'التحضير لقراءة Goethe A1', category: 'reading' },
  { en: "Goethe A1 H\u00f6ren preparation", ar: 'التحضير لاستماع Goethe A1', category: 'listening' },
  { en: "Goethe A1 Schreiben preparation", ar: 'التحضير لكتابة Goethe A1', category: 'writing' },
  { en: "Goethe A1 Sprechen preparation", ar: 'التحضير لمحادثة Goethe A1', category: 'speaking' },
  { en: "Complete A1 mock examination", ar: 'امتحان تجريبي شامل للمستوى A1', category: 'revision' },
  { en: "Final assessment and targeted revision", ar: 'التقييم النهائي والمراجعة الموجّهة', category: 'assessment' },
] as const;
