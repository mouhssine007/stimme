const fs=require('node:fs'), path=require('node:path');
const root=__dirname;
const source=fs.readFileSync(process.argv[2],'utf8').replace(/\r/g,'');
const vocabulary=require('./vocabulary-inventory.json');
const days=source.split(/^# DAY (\d+) .+$/m);
const art=n=>'art/a1/week02/v1/'+n+'.webp';
const id=n=>'a1-day-'+String(n).padStart(3,'0');
const loc=(en,ar)=>({en,ar});
const tri=(de,en,ar)=>({de,en,ar});
const items=[
['Meine Familie','My Family','عائلتي','Use mein for masculine and neuter nouns, and meine for feminine and plural nouns. Use ist for one person and sind for several.','تأتي mein مع المذكر والمحايد، وmeine مع المؤنث والجمع. استخدم ist لشخص واحد وsind لأكثر من شخص.','Das ist mein Vater.|This is my father.|هذا أبي.','Das ist meine Mutter.|This is my mother.|هذه أمي.','Das ist mein Kind.|This is my child.|هذا طفلي.','Das sind meine Eltern.|These are my parents.|هذان والداي.'],
['Wer ist das?','Who Is That?','من هذا؟','Use er or sie with ist, heißt, wohnt, kommt and arbeitet. In a W-question put the finite verb after the question word. Use professions without an article after sein in these examples.','استخدم er أو sie مع ist وheißt وwohnt وkommt وarbeitet. في السؤال الاستفهامي يأتي الفعل المصرف بعد أداة الاستفهام. ترد المهنة هنا بعد sein بلا أداة.','Er heißt Paul.|His name is Paul.|اسمه باول.','Sie wohnt in Berlin.|She lives in Berlin.|تسكن في برلين.','Er ist Lehrer.|He is a teacher.|هو معلّم.','Woher kommt sie?|Where does she come from?|من أين أتت؟'],
['Ich habe Geschwister','I Have Siblings','لدي إخوة وأخوات','Use habe with ich, hast with du, and hat with er or sie. After haben, masculine ein becomes einen and kein becomes keinen. Feminine and neuter forms stay unchanged here. Start yes/no questions with the verb.','مع ich نستخدم habe، ومع du نستخدم hast، ومع er أو sie نستخدم hat. بعد haben يتحول ein للمذكر إلى einen وkein إلى keinen، وتظل صيغتا المؤنث والمحايد هنا كما هما. يبدأ سؤال نعم أو لا بالفعل.','Ich habe einen Bruder.|I have a brother.|لدي أخ.','Ich habe eine Schwester.|I have a sister.|لدي أخت.','Ich habe kein Haustier.|I have no pet.|ليس لدي حيوان أليف.','Hast du Geschwister?|Do you have siblings?|هل لديك إخوة أو أخوات؟'],
['Deine Familie und meine Familie','Your Family and My Family','عائلتك وعائلتي','Mein and dein identify the owner. Add -e before a feminine or plural noun in these examples. With haben, add -en before a masculine object.','تدل mein على المتكلم وdein على المخاطب. أضف ‎-e قبل الاسم المؤنث أو الجمع في هذه الأمثلة، و‎-en قبل المفعول به المذكر مع haben.','Das ist dein Vater.|This is your father.|هذا أبوك.','Ist das deine Mutter?|Is this your mother?|أهذه أمك؟','Das sind meine Geschwister.|These are my siblings.|هؤلاء إخوتي وأخواتي.','Ich sehe deinen Bruder.|I see your brother.|أرى أخاك.'],
['Menschen beschreiben','Describing People','وصف الأشخاص','An adjective after sein does not take an ending. Use Jahre alt for age and add neutral, observable details when describing an illustration.','الصفة التي تأتي بعد sein لا تتغير نهايتها. استخدم Jahre alt للتعبير عن العمر، واعتمد على تفاصيل مرئية ومحايدة في وصف الرسم.','Er ist groß.|He is tall.|هو طويل القامة.','Sie ist freundlich.|She is friendly.|هي ودودة.','Er ist zehn Jahre alt.|He is ten years old.|عمره عشر سنوات.','Sie hat braune Augen.|She has brown eyes.|عيناها بنيتان.'],
['Über meine Familie sprechen','Talking About My Family','الحديث عن عائلتي','Use und to add a detail, aber to contrast and oder to offer a choice. In a statement that starts with Am Wochenende, put the verb before the subject.','تضيف und معلومة، وتدل aber على المقابلة، وتعرض oder خيارًا. عندما تبدأ الجملة الخبرية بـ Am Wochenende، قدّم الفعل على الفاعل.','Am Wochenende besuche ich meine Eltern.|At the weekend I visit my parents.|أزور والديّ في عطلة نهاية الأسبوع.','Wir essen zusammen und sprechen viel.|We eat together and talk a lot.|نأكل معًا ونتحدث كثيرًا.','Hast du ein Haustier?|Do you have a pet?|هل لديك حيوان أليف؟','Ich habe einen Bruder, aber keine Schwester.|I have a brother but no sister.|لدي أخ وليس لدي أخت.'],
['Wochenprüfung 2','Week 2 Assessment','تقييم الأسبوع الثاني']
];
const parse=line=>tri(...line.split('|'));
function section(body,regex){
 const match=body.match(new RegExp('^## '+regex+'[^\\n]*\\n([\\s\\S]*?)(?=^## |^# |$(?![\\s\\S]))','m'));
 return match?.[1].trim()||'';
}
function translated(body){
 const match=body.match(/([\s\S]*?)\nEnglish:\s*\n([\s\S]*?)\nArabic:\s*\n([\s\S]*)/);
 if(!match)throw Error('Missing source translations');
 const de=match[1].trim().replace(/^### .*\n+/,'');
 const en=match[2].trim();
 const ar=match[3].trim().split(/\n\n(?=[A-Za-z])/)[0];
 return tri(de,en,ar);
}
const speech=(name,text)=>{const m=text.match(/^([^:\n]{1,25}):\s*(.+)$/);return {speaker:m?.[1]??name,de:m?.[2]??text};};
const listeningTitle=loc('Family listening','الاستماع عن العائلة');
const listenInstructions=loc('Listen first without reading, then answer and check the transcript.','استمع أولًا دون قراءة، ثم أجب وراجع النص.');
const practiceInstructions=loc('Take turns, then repeat from memory.','تبادلا الأدوار، ثم كرّر من الذاكرة.');
const choice=(id,prompt,de,options,answer,explanation,skill='language')=>({id,type:'single',prompt,de,options,accepted:[[answer]],explanation,skill});
const blank=(id,prompt,de,answer,explanation)=>({id,type:'blank',prompt,de,accepted:[[answer]],explanation});
const recognition=(word,options,i)=>choice('vocab-'+i,loc(word.en,word.ar),undefined,options,word.de,loc(word.de+' means '+word.en+'.',word.de+' تعني '+word.ar+'.'));
const gap=loc('Complete the sentence.','أكمل الجملة.');
const publicArt=n=>art(n);
const roster=[
  [['Wie heißt die Mutter?','Julia','Sandra','Emma','Anna'],['Wie heißt der Bruder?','Paul','Thomas','Felix','Michael'],['Wie heißt der Vater?','Thomas','Paul','Daniel','Lukas'],['Wie heißt die Schwester?','Emma','Julia','Laura','Anna'],['Wer spricht?','Anna','Emma','Julia','Laura']],
  [['Wie heißt der Bruder?','Daniel','Lukas','Paul','Max'],['Wo wohnt er?','München','Berlin','Wien','Graz'],['Was ist er von Beruf?','Lehrer','Arzt','Student','Nachbar'],['Wer fragt?','Anna','Lea','Emma','Julia'],['Wer ist Daniel?','der Bruder','der Vater','der Freund','der Onkel']],
  [['Wie heißt Pauls Bruder?','Max','Paul','Daniel','Tim'],['Wie heißt Pauls Schwester?','Lisa','Mimi','Emma','Anna'],['Was für ein Haustier hat Paul?','einen Hund','eine Katze','einen Vogel','ein Kaninchen'],['Wie heißt Emmas Katze?','Mimi','Lisa','Emma','Max'],['Wie viele Geschwister hat Paul?','zwei','eins','drei','vier']]
];
const grammarExercises=[
 ['Das ___ mein Vater.:ist','Das ___ meine Eltern.:sind','Das ist ___ Mutter.:meine','Das ist ___ Kind.:mein','Das ist ___ Bruder.:mein','Das sind ___ Großeltern.:meine','Das ___ mein Kind.:ist','Das ___ meine Geschwister.:sind','Das ist ___ Schwester.:meine','Das ist ___ Onkel.:mein'],
 ['Er ___ Paul. (heißen):heißt','Sie ___ in Berlin. (wohnen):wohnt','Er ___ aus Deutschland. (kommen):kommt','Sie ___ in Köln. (arbeiten):arbeitet','Er ___ Lehrer. (sein):ist','Wo ___ er? (wohnen):wohnt','Woher ___ sie? (kommen):kommt','Wie ___ sie? (heißen):heißt','Wer ___ das? (sein):ist','Was ___ er beruflich? (machen):macht'],
 ['Ich ___ einen Bruder. (haben):habe','Du ___ eine Katze. (haben):hast','Sie ___ einen Hund. (haben):hat','Wir ___ zwei Kinder. (haben):haben','Ihr ___ ein Haus. (haben):habt','Ich habe ___ Hund. (+):einen','Ich habe ___ Katze. (+):eine','Ich habe ___ Kaninchen. (+):ein','Ich habe ___ Bruder. (−):keinen','Ich habe ___ Geschwister. (−):keine'],
 ['Ist das ___ Vater? (du):dein','Ist das ___ Mutter? (du):deine','Sind das ___ Eltern? (du):deine','Das ist ___ Schwester. (ich):meine','Das ist ___ Kind. (ich):mein','Das ist ___ Bruder. (ich):mein','Ich besuche ___ Bruder. (du):deinen','Das ist ___ Oma. (du):deine','Das sind ___ Fotos. (ich):meine','Ist das ___ Foto? (du):dein'],
 ['Ich ___ müde. (sein):bin','Du ___ nett. (sein):bist','Sie ___ freundlich. (sein):ist','Wir ___ sportlich. (sein):sind','Sie hat ___ Augen. (brown):braune','Er ist zehn ___ alt.:Jahre','Ihr ___ jung. (sein):seid','Meine Schwester ___ alt. (sein):ist','Die Kinder ___ lustig. (sein):sind','Das Kind ___ müde. (sein):ist'],
 ['Ich ___ meine Familie. (besuchen):besuche','Er ___ in Köln. (wohnen):wohnt','Wir ___ zwei Kinder. (haben):haben','Meine Schwester ___ Studentin. (sein):ist','Ich besuche ___ Eltern. (ich):meine','Hast du ___ Hund? (+):einen','Ich habe ___ Katze. (−):keine','Am Wochenende ___ ich meine Eltern. (besuchen):besuche','___ alt bist du?:Wie','___ wohnst du?:Wo']
];
function grammarQuestion(entry,i,prefix='grammar'){
 const split=entry.lastIndexOf(':');
 const stem=entry.slice(0,split), answer=entry.slice(split+1);
 return blank(prefix+'-'+i,gap,stem,answer,loc('Model: '+stem.replace('___',answer).replace(/ \([^()]*\)(?=\.?$)/,''),'النموذج: '+stem.replace('___',answer).replace(/ \([^()]*\)(?=\.?$)/,'')));
}
function order(example,i){
 const tokens=example.de.split(/\s+/);
 const shuffled=[...tokens.slice(1),tokens[0]];
 return {id:'reorder-'+i,type:'sentenceOrder',prompt:loc('Put the words in order.','رتّب الكلمات لتكوين جملة.'),options:shuffled,accepted:[[example.de]],explanation:loc(example.en,example.ar)};
}
function qFrom(rows,prefix='listen'){
 return rows.map(([question,answer,...alternatives],index)=>{
  const opts=[...alternatives];opts.splice(index%4,0,answer);
  return choice(prefix+'-'+index,loc('Choose the correct answer.','اختر الإجابة الصحيحة.'),question,opts,answer,loc('Correct answer: '+answer,'الإجابة الصحيحة: '+answer),prefix.startsWith('listen')?'listening':'reading');
 });
}
function cleanLines(text){
 return text.split(/\n+/).map(l=>l.trim()).filter(Boolean);
}
function lesson(day,learning){
 const row=items[day-8];
 const schedule=(day===14?[['recall',10],['mastery',105],['orientation',5]]:[['recall',15],['vocabulary',20],['grammar',20],['pronunciation',10],['listening',10],['reading',10],['speaking',10],['writing',10],['exercises',10],['mastery',5]]).map(([section,minutes])=>({section,minutes}));
 return {schemaVersion:'1.1.0',id:id(day),level:'A1',week:2,day,durationMinutes:120,targetLanguage:'de',supportLanguages:['en','ar'],title:tri(...row.slice(0,3)),objectives:loc('Practise '+row[1].toLowerCase()+' in everyday German.','تدرّب على موضوع «'+row[2]+'» بالألمانية اليومية.'),illustration:art('day'+String(day).padStart(3,'0')),prerequisites:[id(day-1)],schedule,learning,localization:{default:'en',directions:{en:'ltr',ar:'rtl',de:'ltr'},audioLanguage:'de-DE'}};
}
const listeningLater=[
 [['Wie heißt Annas Vater?','Martin','Lukas','Peter','David'],['Wie heißt ihre Mutter?','Claudia','Anna','Maria','Sophie'],['Wo wohnen ihre Eltern?','Bonn','Köln','Berlin','Bremen'],['Wer studiert?','ihr Bruder','ihr Vater','ihre Mutter','ihre Schwester'],['Wo studiert er?','Köln','Bonn','Bremen','Wien']],
 [['Wie heißt der Bruder?','Jonas','Paul','Tim','Thomas'],['Wie alt ist er?','24','19','21','29'],['Welche Augenfarbe hat er?','braun','blau','grün','grau'],['Wie heißt die Schwester?','Mia','Lea','Sara','Anna'],['Wie ist Mia?','freundlich und lustig','ruhig und traurig','müde und ernst','groß und sportlich']],
 [['Wie groß ist Lukas’ Familie?','klein','groß','riesig','sehr groß'],['Wie heißt seine Schwester?','Laura','Anna','Lisa','Emma'],['Wie alt ist sie?','22','24','25','21'],['Wo wohnt sie?','Hamburg','Bremen','Köln','Bonn'],['Wo wohnen seine Eltern?','Bremen','Hamburg','Köln','Bonn']]
];
const readingRows=[
 [['Wo wohnt Lukas?','Berlin','Hamburg','Wien','Köln'],['Wie heißt sein Vater?','Michael','Felix','Lukas','Thomas'],['Wie heißt seine Mutter?','Sandra','Laura','Julia','Lisa'],['Wie heißt seine Schwester?','Laura','Sandra','Emma','Anna'],['Wo wohnen seine Großeltern?','Hamburg','Berlin','Köln','Bonn']],
 [['Wie heißt die Freundin?','Lea','Lina','Anna','Emma'],['Woher kommt sie?','Österreich','Deutschland','Marokko','Schweiz'],['Wo wohnt sie?','Wien','Graz','Bonn','Berlin'],['Wer ist Max?','ihr Bruder','ihr Vater','ihr Onkel','ihr Nachbar'],['Was ist er von Beruf?','Arzt','Lehrer','Student','Verkäufer']],
 [['Wo wohnt die Familie?','Hamburg','Berlin','Bonn','Köln'],['Wie viele Brüder hat die Person?','zwei','eins','drei','vier'],['Wo wohnt die Schwester?','Berlin','Hamburg','Bonn','Bremen'],['Wie heißt der Hund?','Bruno','Mimi','Max','Paul'],['Welches Haustier haben die Eltern auch?','eine Katze','einen Vogel','ein Kaninchen','ein Pferd']],
 [['Wie heißt der Vater?','Peter','David','Emil','Martin'],['Wie heißt die Mutter?','Maria','Sophie','Claudia','Anna'],['Wie heißt die Schwester?','Sophie','Maria','Anna','Lena'],['Wie heißt ihr Mann?','David','Peter','Emil','Paul'],['Wie heißt das Kind?','Emil','David','Peter','Max']],
 [['Wie heißt die Großmutter?','Helga','Mia','Maria','Sandra'],['Wie alt ist sie?','68','58','78','64'],['Wo wohnt sie?','Bremen','Berlin','Bonn','Hamburg'],['Was trägt sie?','eine Brille','einen Hut','eine Mütze','einen Schal'],['Welches Haustier hat sie?','einen Hund','eine Katze','einen Vogel','ein Kaninchen']],
 [['Wie alt ist Nina?','25','21','22','30'],['Wo wohnt sie?','Köln','Bonn','Hamburg','Bremen'],['Wo wohnen ihre Eltern?','Bonn','Köln','Berlin','Bremen'],['Was macht Tim?','Er studiert.','Er ist Arzt.','Er ist Lehrer.','Er arbeitet im Hotel.'],['Was macht die Familie zusammen?','Sie isst und spricht.','Sie arbeitet im Hotel.','Sie fährt nach Berlin.','Sie liest in der Schule.']]
];
const writePrompts=[
 ['Introduce a real or fictional family in five to seven sentences.','عرّف بعائلة حقيقية أو خيالية في خمس إلى سبع جمل.'],
 ['Introduce a real or fictional person in six sentences. Include name, origin, home and profession.','عرّف بشخص حقيقي أو خيالي في ست جمل، واذكر الاسم والأصل ومكان السكن والمهنة.'],
 ['Write about siblings and pets, including something you do not have.','اكتب عن الإخوة والأخوات والحيوانات الأليفة، واذكر شيئًا ليس لديك.'],
 ['Describe a family photo from your perspective and ask two questions about the other person’s family.','صِف صورة عائلية من وجهة نظرك، واطرح سؤالين عن عائلة مخاطبك.'],
 ['Describe two people using age, appearance and personality.','صِف شخصين واذكر العمر والمظهر والطباع.'],
 ['Write 40–60 words about a real or fictional family.','اكتب ٤٠ إلى ٦٠ كلمة عن عائلة حقيقية أو خيالية.']
];
const models=[
 'Ich heiße Sara. Das ist meine Familie. Mein Vater heißt Karim. Meine Mutter heißt Nadia. Mein Bruder heißt Adam. Meine Familie ist klein.|My name is Sara. This is my family. My father is Karim. My mother is Nadia. My brother is Adam. My family is small.|اسمي سارة. هذه عائلتي. اسم أبي كريم. اسم أمي نادية. اسم أخي آدم. عائلتي صغيرة.',
 'Das ist meine Freundin. Sie heißt Lina. Sie kommt aus Marokko. Sie wohnt in Köln. Sie ist Studentin. Sie ist sehr nett.|This is my friend. Her name is Lina. She is from Morocco. She lives in Cologne. She is a student. She is very nice.|هذه صديقتي. اسمها لينا. هي من المغرب. تسكن في كولونيا. وهي طالبة ولطيفة جدًا.',
 'Ich habe einen Bruder und eine Schwester. Wir haben eine Katze. Ich habe keinen Hund.|I have a brother and a sister. We have a cat. I do not have a dog.|لدي أخ وأخت. عندنا قطة. ليس لدي كلب.',
 'Das ist meine Mutter und das ist mein Vater. Sind das deine Eltern? Ist das dein Bruder?|This is my mother and this is my father. Are these your parents? Is this your brother?|هذه أمي وهذا أبي. أهما والداك؟ أهذا أخوك؟',
 'Das ist Paul. Er ist zwölf Jahre alt und sportlich. Das ist Sara. Sie ist zehn Jahre alt und freundlich.|This is Paul. He is twelve years old and athletic. This is Sara. She is ten years old and friendly.|هذا باول. عمره اثنتا عشرة سنة وهو رياضي. هذه سارة. عمرها عشر سنوات وهي ودودة.',
 'Ich heiße Karim und bin 30 Jahre alt. Ich wohne in Köln. Meine Eltern wohnen in Casablanca. Ich habe einen Bruder und eine Schwester. Mein Bruder ist Lehrer. Meine Schwester ist Studentin. Meine Familie ist sehr nett. Ich telefoniere oft mit meinen Eltern.|My name is Karim and I am 30. I live in Cologne. My parents live in Casablanca. I have a brother and a sister. My brother is a teacher. My sister is a university student. My family is very nice. I often call my parents.|اسمي كريم وعمري ثلاثون سنة. أسكن في كولونيا. يسكن والداي في الدار البيضاء. لدي أخ وأخت. أخي معلّم وأختي طالبة جامعية. عائلتي لطيفة جدًا. أتصل بوالديّ كثيرًا.'
];
const writingRubric=[loc('Include all requested information.','اذكر المعلومات المطلوبة كلها.'),loc('Check verb placement and article endings.','راجع موضع الفعل ونهايات أدوات الأسماء.'),loc('Check capitalization and punctuation.','راجع كتابة الأسماء بحرف كبير وعلامات الترقيم.')];
const grammarTables=[
 [['der Vater','mein Vater'],['die Mutter','meine Mutter'],['das Kind','mein Kind'],['die Eltern','meine Eltern']],
 [['Verb','ich','du','er / sie'],['sein','bin','bist','ist'],['heißen','heiße','heißt','heißt'],['wohnen','wohne','wohnst','wohnt'],['kommen','komme','kommst','kommt'],['arbeiten','arbeite','arbeitest','arbeitet']],
 [['ich','habe'],['du','hast'],['er / sie / es','hat'],['wir','haben'],['ihr','habt'],['sie / Sie','haben']],
 [['Nomen','ich','du'],['der Vater','mein Vater','dein Vater'],['die Mutter','meine Mutter','deine Mutter'],['das Kind','mein Kind','dein Kind'],['die Eltern','meine Eltern','deine Eltern']],
 [['ich','bin','müde'],['du','bist','nett'],['er','ist','groß'],['sie','ist','freundlich']],
 [['und','Wir essen und sprechen.'],['aber','Ich habe einen Bruder, aber keine Schwester.'],['oder','Hast du einen Hund oder eine Katze?']]
];
const speakingPractice=[
 ['Das ist meine Familie.|This is my family.|هذه عائلتي.','Mein Bruder heißt Paul.|My brother’s name is Paul.|اسم أخي باول.','Meine Schwester heißt Emma.|My sister’s name is Emma.|اسم أختي إيما.','Das sind meine Großeltern.|These are my grandparents.|هذان جدي وجدتي.','Meine Familie ist groß.|My family is large.|عائلتي كبيرة.','Meine Familie ist klein.|My family is small.|عائلتي صغيرة.'],
 ['Wer ist das?|Who is that?|من هذا؟','Das ist mein Freund.|This is my friend.|هذا صديقي.','Wie heißt er?|What is his name?|ما اسمه؟','Er heißt Daniel.|His name is Daniel.|اسمه دانيال.','Wo wohnt er?|Where does he live?|أين يسكن؟','Er wohnt in München.|He lives in Munich.|يسكن في ميونخ.','Was macht er beruflich?|What is his job?|ما مهنته؟','Er ist Lehrer.|He is a teacher.|هو معلّم.'],
 ['Hast du Geschwister?|Do you have siblings?|هل لديك إخوة أو أخوات؟','Ja, ich habe einen Bruder.|Yes, I have a brother.|نعم، لدي أخ.','Hast du eine Schwester?|Do you have a sister?|هل لديك أخت؟','Nein, ich habe keine Schwester.|No, I do not have a sister.|لا، ليست لدي أخت.','Hast du ein Haustier?|Do you have a pet?|هل لديك حيوان أليف؟','Ja, ich habe einen Hund.|Yes, I have a dog.|نعم، لدي كلب.','Wie heißt dein Haustier?|What is your pet’s name?|ما اسم حيوانك الأليف؟','Er heißt Bruno.|His name is Bruno.|اسمه برونو.'],
 ['Ist das dein Vater?|Is this your father?|أهذا أبوك؟','Ja, das ist mein Vater.|Yes, this is my father.|نعم، هذا أبي.','Wie heißt deine Mutter?|What is your mother’s name?|ما اسم أمك؟','Meine Mutter heißt Salma.|My mother’s name is Salma.|اسم أمي سلمى.','Wo wohnen deine Eltern?|Where do your parents live?|أين يسكن والداك؟','Meine Eltern wohnen in Rabat.|My parents live in Rabat.|يسكن والداي في الرباط.','Wie alt ist dein Bruder?|How old is your brother?|كم عمر أخيك؟','Mein Bruder ist zwölf Jahre alt.|My brother is twelve.|عمر أخي اثنتا عشرة سنة.','Ist deine Schwester verheiratet?|Is your sister married?|هل أختك متزوجة؟','Nein, sie ist nicht verheiratet.|No, she is not married.|لا، هي غير متزوجة.'],
 ['Er heißt Adam.|His name is Adam.|اسمه آدم.','Er ist 26 Jahre alt.|He is 26 years old.|عمره ست وعشرون سنة.','Er ist groß und sportlich.|He is tall and athletic.|هو طويل القامة ورياضي.','Er hat braune Augen und schwarze Haare.|He has brown eyes and black hair.|عيناه بنيتان وشعره أسود.','Er ist freundlich und hilfsbereit.|He is friendly and helpful.|هو ودود ومتعاون.'],
 ['Wie heißt du?|What is your name?|ما اسمك؟','Ich heiße Nina.|My name is Nina.|اسمي نينا.','Wie alt bist du?|How old are you?|كم عمرك؟','Ich bin 25 Jahre alt.|I am 25 years old.|عمري خمس وعشرون سنة.','Wo wohnst du?|Where do you live?|أين تسكن؟','Ich wohne in Köln.|I live in Cologne.|أسكن في كولونيا.','Hast du Geschwister?|Do you have siblings?|هل لديك إخوة أو أخوات؟','Ja, ich habe einen Bruder.|Yes, I have a brother.|نعم، لدي أخ.','Wie heißt dein Bruder oder deine Schwester?|What is your brother’s or sister’s name?|ما اسم أخيك أو أختك؟','Mein Bruder heißt Tim.|My brother’s name is Tim.|اسم أخي تيم.','Wo wohnen deine Eltern?|Where do your parents live?|أين يسكن والداك؟','Meine Eltern wohnen in Bonn.|My parents live in Bonn.|يسكن والداي في بون.','Was machen deine Eltern beruflich?|What do your parents do for a living?|ما مهنتا والديك؟','Meine Mutter ist Lehrerin und mein Vater ist Arzt.|My mother is a teacher and my father is a doctor.|أمي معلّمة وأبي طبيب.','Hast du ein Haustier?|Do you have a pet?|هل لديك حيوان أليف؟','Nein, ich habe kein Haustier.|No, I do not have a pet.|لا، ليس لدي حيوان أليف.','Ist deine Familie groß oder klein?|Is your family large or small?|هل عائلتك كبيرة أم صغيرة؟','Meine Familie ist klein.|My family is small.|عائلتي صغيرة.','Besuchst du deine Familie oft?|Do you visit your family often?|هل تزور عائلتك كثيرًا؟','Ja, ich besuche meine Familie oft.|Yes, I visit my family often.|نعم، أزور عائلتي كثيرًا.']
];
const sounds=[
 [['v','/f/','Vater'],['sch','/ʃ/','Schwester'],['u','/uː/','Bruder'],['u','/ʊ/','Mutter'],['ch','/x/','Tochter'],['ö','/øː/','Söhne'],['ß','/s/','Großmutter']],
 [['wer','/veːɐ̯/','wer'],['wie','/viː/','wie'],['wo','/voː/','wo'],['z','/ts/','Arzt'],['ä','/ɛː/','Ärztin'],['ei','/aɪ̯/','arbeiten'],['ß','/s/','heißen']],
 [['a','/aː/','haben'],['d','/t/','Hund'],['tz','/ts/','Katze'],['v','/f/','Vogel'],['äu','/ɔʏ̯/','Häuser'],['ch','/ç/','Bücher'],['d','/t/','Fahrrad']],
 [['ei','/aɪ̯/','mein'],['ei','/aɪ̯/','dein'],['e','/ə/','meine'],['e','/ə/','deine']],
 [['ß','/s/','groß'],['au','/aʊ̯/','braun'],['ü','/yː/','müde'],['ö','/øː/','schön'],['ch','/ç/','freundlich']],
 [['ch','/x/','Woche'],['ch','/ç/','sprechen'],['ie','/iː/','viel'],['eu','/ɔʏ̯/','heute']]
];
const extra={
 Söhne:loc('sons','الأبناء'),Häuser:loc('houses','المنازل'),Bücher:loc('books','الكتب'),
 mein:loc('my','لي'),dein:loc('your','لك'),meine:loc('my','لي'),deine:loc('your','لك'),
 Woche:loc('week','الأسبوع'),viel:loc('a lot','كثيرًا'),wer:loc('who','مَن'),wie:loc('how','كيف'),wo:loc('where','أين')
};
function makeLearning(n,body){
 const i=n-8, ex=items[i].slice(5).map(parse);
 const words=vocabulary[n].map((w,index)=>{
   const m=w.de.match(/^(der|die|das) (.+)$/);
   return {id:'word-'+index, ...tri(m?.[2]??w.de,w.en,w.ar),...(m?{article:m[1]}:{}),...(w.plural?.startsWith('die ')?{plural:w.plural}: {})};
 });
 const byWord=new Map(words.map(w=>[w.de.toLocaleLowerCase('de'),w]));
 const script=translated(section(body,'Listening'));
 const readingSource=translated(section(body,'Reading'));
 const deLines=cleanLines(script.de).map(s=>speech('Narrator',s));
 const enLines=cleanLines(script.en),arLines=cleanLines(script.ar);
 const listeningRows=roster[i]??listeningLater[i-3];
 const questions=qFrom(listeningRows);
 const task={id:'speak',instructions:practiceInstructions,lines:speakingPractice[i].map((line,j)=>({...parse(line),speaker:[1,2,3,5].includes(i)?(j%2?'B':'A'):'A'}))};
 const practice=grammarExercises[i].map((x,j)=>grammarQuestion(x,j));
 words.slice(0,5).forEach((w,j)=>practice.push(recognition(w,words.slice(0,5).map(e=>e.de),j)));
 ex.forEach((line,j)=>practice.push(order(line,j)));
 practice.push({...choice('hear-and-select',loc('Listen and choose the sentence.','استمع واختر الجملة.'),undefined,ex.map(line=>line.de),ex[0].de,loc(ex[0].en,ex[0].ar),'listening'),type:'listening',tts:ex[0].de});
 const mastery=words.slice(10,15).map((w,j)=>({...recognition(w,words.slice(10,15).map(e=>e.de),j),id:'mastery-vocab-'+j}));
 ex.forEach((line,j)=>mastery.push(blank('translate-'+j,loc(line.en,line.ar),undefined,line.de,loc(line.en,line.ar))));
 mastery.push(grammarQuestion(grammarExercises[i][8],0,'exit'));
 const learning={
  words,
  blocks:[{type:'rule',title:loc('Grammar in context','القواعد في السياق'),body:loc(items[i][3],items[i][4]),examples:ex},
   {type:'table',title:loc('Forms at a glance','الصيغ في لمحة'),rows:grammarTables[i]}],
  sounds:sounds[i].map(([target,ipa,de],j)=>({id:'sound-'+j,target,ipa,instructions:loc('Listen for '+ipa+', then say the word aloud.','انتبه إلى الصوت '+ipa+'، ثم انطق الكلمة بصوت مسموع.'),words:[{de,...(byWord.get(de.toLocaleLowerCase('de')) ? loc(byWord.get(de.toLocaleLowerCase('de')).en,byWord.get(de.toLocaleLowerCase('de')).ar) : extra[de]??loc(de,de))}]})),
  tracks:[{id:'listen',title:listeningTitle,instructions:listenInstructions,speakers:[...new Set(deLines.map(s=>s.speaker))],transcript:script,questions,sourceLines:deLines}],
  passages:[{id:'reading',title:tri(items[i][0],items[i][1],items[i][2]),paragraphs:[readingSource]}],
  speaking:task,
  writing:{id:'write',instructions:loc(...writePrompts[i]),rubric:writingRubric,model:[parse(models[i])]},
  practice,mastery:{instructions:loc('Answer from memory.','أجب من الذاكرة.'),questions:mastery,minimumPercent:80},
  reviews:[...words.slice(0,8).map(w=>({...tri([w.article,w.de].filter(Boolean).join(' '),w.en,w.ar),id:'recall-'+w.id,kind:'vocabulary'})),...ex.map((line,j)=>({...line,id:'recall-rule-'+j,kind:'grammar'}))]
 };
 if(n===8){
  const spots=[['Großvater',.368,.167],['Großmutter',.637,.167],['Vater',.333,.486],['Mutter',.668,.486],['Bruder',.211,.824],['Sohn',.504,.825],['Tochter',.79,.826]];
  learning.vocabularyImage={illustration:publicArt('day008-family-tree'),width:1120,height:747,instructions:loc('Tap a family member to reveal the German word and hear it.','اضغط على أحد أفراد العائلة لتظهر الكلمة الألمانية وتسمع نطقها.'),hotspots:spots.map(([word,x,y])=>({wordId:byWord.get(word.toLocaleLowerCase('de')).id,x,y}))};
 }
 if(n===11) learning.practice[0]={...choice('album-photo',loc('You are a child in the photo. Which caption introduces your mother?','تخيّل أنك أحد الأطفال في الصورة. أي عبارة تعرّف بأمك؟'),undefined,['Das ist mein Vater.','Das ist meine Mutter.','Das sind deine Eltern.'],'Das ist meine Mutter.',loc('Mutter is feminine, so use meine.','كلمة Mutter مؤنثة، لذا نستخدم meine.')),illustration:art('day011-family-album')};
 if(n===12) learning.practice[0]={...choice('person-photo',loc('Choose the person matching the German description.','اختر الشخص المطابق للوصف الألماني.'),'Er ist jung und trägt eine gelbe Jacke.',['A','B','C','D'],'D',loc('The boy at the far right is wearing a yellow jacket.','يرتدي الصبي في أقصى اليمين سترة صفراء.')),optionImages:['a','b','c','d'].map(letter=>art('day012-person-'+letter))};
 learning.practice.push(...qFrom(readingRows[i],'read'));
 return learning;
}
const docs=[];
for(let n=8;n<=13;n++){const body=days[days.indexOf(String(n))+1];docs.push(lesson(n,makeLearning(n,body)));}
const examRead=[
 parse('Hallo! Ich heiße Marie und bin 23 Jahre alt. Ich wohne in Frankfurt. Meine Eltern wohnen in Mainz. Ich habe zwei Brüder. Mein Bruder Leon ist 20 Jahre alt. Mein Bruder Ben ist 17 Jahre alt. Wir haben einen Hund. Er heißt Rocky.|Hello! My name is Marie and I am 23. I live in Frankfurt. My parents live in Mainz. I have two brothers. Leon is 20 and Ben is 17. We have a dog named Rocky.|مرحبًا! اسمي ماري وعمري ٢٣ عامًا. أسكن في فرانكفورت. يسكن والداي في ماينتس. لدي أخوان، ليون عمره ٢٠ عامًا وبن عمره ١٧ عامًا. عندنا كلب اسمه روكي.'),
 parse('Das ist meine Freundin Sara. Sie kommt aus Österreich und wohnt in München. Sie ist 26 Jahre alt. Sie ist Lehrerin. Ihre Schwester heißt Lena. Lena wohnt in Wien. Sara ist freundlich und sportlich.|This is my friend Sara. She is from Austria and lives in Munich. She is 26 and is a teacher. Her sister is Lena. Lena lives in Vienna. Sara is friendly and athletic.|هذه صديقتي سارة. هي من النمسا وتسكن في ميونخ. عمرها ٢٦ عامًا وهي معلّمة. اسم أختها لينا وهي تسكن في فيينا. سارة ودودة ورياضية.')
];
const examAudio=[
 parse('Guten Tag! Mein Name ist Daniel. Ich bin 28 Jahre alt. Ich wohne in Berlin. Meine Familie wohnt in Dresden. Ich habe eine Schwester. Sie heißt Laura. Sie ist 24 Jahre alt und arbeitet in Dresden.|Hello! My name is Daniel. I am 28 and live in Berlin. My family lives in Dresden. I have a sister named Laura. She is 24 and works in Dresden.|مرحبًا! اسمي دانيال. عمري ٢٨ عامًا وأسكن في برلين. عائلتي تسكن في دريسدن. لدي أخت اسمها لاورا. عمرها ٢٤ عامًا وتعمل في دريسدن.'),
 tri('Emma: Hallo, Paul! Ist das deine Familie?\nPaul: Ja. Das ist mein Vater und das ist meine Mutter.\nEmma: Hast du Geschwister?\nPaul: Ja, ich habe zwei Brüder.\nEmma: Wohnen deine Brüder auch in Hamburg?\nPaul: Nein. Ein Bruder wohnt in Berlin und ein Bruder wohnt in Köln.','Emma: Hi, Paul. Is that your family?\nPaul: Yes. This is my father and this is my mother.\nEmma: Do you have siblings?\nPaul: Yes, I have two brothers.\nEmma: Do your brothers live in Hamburg too?\nPaul: No. One lives in Berlin and one lives in Cologne.','إيما: مرحبًا يا باول، أهذه عائلتك؟\nباول: نعم. هذا أبي وهذه أمي.\nإيما: هل لديك إخوة أو أخوات؟\nباول: نعم، لدي أخوان.\nإيما: هل يسكن أخواك أيضًا في هامبورغ؟\nباول: لا. أحدهما يسكن في برلين والآخر في كولونيا.')
];
const examReadRows=[
 [['Wie alt ist Marie?','23','20','17','26'],['Wo wohnt Marie?','Frankfurt','Mainz','Berlin','Wien'],['Wo wohnen ihre Eltern?','Mainz','Frankfurt','München','Graz'],['Wie alt ist Ben?','17','20','23','26'],['Wie heißt der Hund?','Rocky','Leon','Ben','Sara']],
 [['Woher kommt Sara?','Österreich','Deutschland','Schweiz','Marokko'],['Wo wohnt Sara?','München','Wien','Berlin','Frankfurt'],['Was ist Sara von Beruf?','Lehrerin','Ärztin','Studentin','Verkäuferin'],['Wie heißt Saras Schwester?','Lena','Marie','Anna','Emma'],['Wie ist Sara?','freundlich und sportlich','müde und traurig','ruhig und klein','alt und müde']]
];
const examListenRows=[
 [['Wie heißt der Sprecher?','Daniel','Paul','Tim','Leon'],['Wie alt ist er?','28','24','26','20'],['Wo wohnt er?','Berlin','Dresden','Köln','Hamburg'],['Wie heißt seine Schwester?','Laura','Lena','Lisa','Sara'],['Wo arbeitet sie?','Dresden','Berlin','Köln','Mainz']],
 [['Wer spricht mit Paul?','Emma','Lisa','Anna','Sara'],['Wen zeigt Paul?','seine Eltern','seine Freunde','seine Nachbarn','seine Lehrer'],['Wie viele Brüder hat Paul?','zwei','einen','drei','vier'],['Wo wohnt ein Bruder?','Berlin','Dresden','Mainz','Wien'],['Wo wohnt der andere Bruder?','Köln','Hamburg','Wien','Frankfurt']]
];
const examQuestions=docs.slice(0,5).flatMap((doc,i)=>[...doc.learning.practice.filter(q=>q.type==='blank').slice(4,9)].map((q,j)=>({...q,id:'knowledge-'+i+'-'+j})));
examRead.forEach((reading,i)=>examQuestions.push(...qFrom(examReadRows[i],'reading-'+i).map(q=>({...q,de:reading.de+'\n\n'+q.de}))));
examAudio.forEach((script,i)=>examQuestions.push(...qFrom(examListenRows[i],'listening-'+i).map(q=>({...q,type:'listening',sourceLines:cleanLines(script.de).map(line=>speech('Narrator',line))}))));
const exam=lesson(14,{reviews:docs[0].learning.reviews,mastery:{instructions:loc('Complete the vocabulary, reading and listening questions. Then write and record your answers.','أجب عن أسئلة المفردات والقراءة والاستماع، ثم اكتب إجاباتك وسجّلها.'),durationSeconds:6300,questions:examQuestions,retry:true,minimumPercent:80,writing:{id:'exam-writing',instructions:loc('Write 40–60 words introducing yourself and a real or fictional family.','اكتب ٤٠ إلى ٦٠ كلمة تعرّف فيها بنفسك وبعائلة حقيقية أو خيالية.'),rubric:writingRubric},speaking:{id:'exam-speaking',instructions:loc('Introduce yourself, answer three family questions, ask two questions, and describe one person.','عرّف بنفسك، وأجب عن ثلاثة أسئلة عن عائلتك، واطرح سؤالين، ثم صِف شخصًا.'),rubric:[loc('Self-check task completion, intelligibility and sentence structure.','راجع إنجاز المطلوب ووضوح النطق وبنية الجمل.')],starters:['Wie heißt du?','Hast du Geschwister?','Wie ist deine Familie?']}}});
exam.assessment={maximumScore:100,components:{language:25,reading:20,listening:20,writing:15,speaking:20},thresholds:[{min:0,max:59,label:loc('Keep practising','واصل التدريب')},{min:60,max:79,label:loc('Developing','في طور التقدّم')},{min:80,max:100,label:loc('Week 2 mastered','إتقان الأسبوع الثاني')}],officialGoetheScore:false};
docs.push(exam);
const authoring=path.join(root,'authoring');
fs.mkdirSync(authoring,{recursive:true});
for(const doc of docs)fs.writeFileSync(path.join(authoring,doc.id+'.json'),JSON.stringify(doc,null,2)+'\n');
fs.writeFileSync(path.join(root,'assessment-review.json'),JSON.stringify({reading:examRead,listening:examAudio,answers:examQuestions.map(q=>({id:q.id,answer:q.accepted,points:q.skill==='listening'||q.skill==='reading'?2:1})),productiveScoring:exam.assessment.components},null,2)+'\n');

