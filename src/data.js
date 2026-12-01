// Six stations, one path: a request goes in, travels through Qurb, and comes out as a result.

export const STATIONS = [
  {
    id: 'people', obj: 'people', color: 0xc9b28f,
    name: { en: 'People', ar: 'الناس' },
    tech: ['6 roles', 'Web', 'Android'],
    title: { en: 'Six roles, one app', ar: 'ستة أدوار وتطبيق واحد' },
    body: {
      en: 'Every request starts with a person. Each role opens the same app and sees only what belongs to them.',
      ar: 'كل طلب يبدأ من شخص. كل دور يفتح نفس التطبيق ويرى ما يخصّه فقط.',
    },
    points: {
      en: ['Student · Teacher · Volunteer', 'Mosque supervisor · Association', 'Visitors browse without an account'],
      ar: ['طالب · معلم · متطوع', 'مشرف مسجد · مشرف الجمعية', 'الزائر يتصفّح بدون حساب'],
    },
  },
  {
    id: 'app', obj: 'phone', color: 0x8ba689,
    name: { en: 'The app', ar: 'التطبيق' },
    tech: ['Flutter', 'Dart'],
    title: { en: 'Screens ask, the app carries', ar: 'الشاشة تطلب والتطبيق ينقل' },
    body: {
      en: 'One Flutter codebase runs on the web and Android. A single object, ApiClient, sends every request and attaches the sign-in token.',
      ar: 'كود Flutter واحد يعمل على الويب وأندرويد. كائن واحد اسمه ApiClient يرسل كل الطلبات ويرفق رمز الدخول.',
    },
    points: {
      en: ['Session remembers who is signed in', 'LiveSync checks for changes every 3 seconds', 'The app never touches the database'],
      ar: ['Session يتذكّر من سجّل الدخول', 'LiveSync يسأل عن التغييرات كل 3 ثوانٍ', 'التطبيق لا يلمس قاعدة البيانات أبدًا'],
    },
    helpers: [
      { en: 'quran.com', ar: 'quran.com' },
      { en: 'Maps', ar: 'الخريطة' },
      { en: 'Google sign-in', ar: 'دخول Google' },
    ],
  },
  {
    id: 'edge', obj: 'globe', color: 0xd9a45b,
    name: { en: 'The internet', ar: 'الإنترنت' },
    tech: ['Vercel', 'HTTPS'],
    title: { en: 'A secure trip', ar: 'رحلة آمنة' },
    body: {
      en: 'The request travels encrypted over HTTPS. Vercel hosts the web app and forwards requests to the server.',
      ar: 'الطلب ينتقل مشفّرًا عبر HTTPS. منصة Vercel تستضيف التطبيق وتمرّر الطلبات إلى الخادم.',
    },
    points: {
      en: ['Encrypted end to end', 'Each request carries a signed token (JWT)', 'New versions go live automatically'],
      ar: ['مشفّر من البداية للنهاية', 'كل طلب يحمل رمزًا موقّعًا (JWT)', 'كل نسخة جديدة تُنشر تلقائيًا'],
    },
  },
  {
    id: 'server', obj: 'server', color: 0xc9b28f,
    name: { en: 'The server', ar: 'الخادم' },
    tech: ['Python', 'FastAPI', 'Render'],
    title: { en: 'Check first, then act', ar: 'يتحقق أولًا ثم ينفّذ' },
    body: {
      en: 'The server checks who you are and whether you may do this, for this exact circle or student. Only then does it run Qurb\'s logic.',
      ar: 'الخادم يتحقق من هويتك، وهل يحق لك هذا الطلب، لهذه الحلقة أو هذا الطالب تحديدًا. بعدها فقط ينفّذ.',
    },
    points: {
      en: ['Passwords are stored encrypted (bcrypt)', 'Permissions live in one place', 'Builds revision plans, finds substitutes'],
      ar: ['كلمات المرور محفوظة مشفّرة (bcrypt)', 'الصلاحيات مكتوبة في مكان واحد', 'يبني خطط المراجعة ويجد البديل'],
    },
    helpers: [
      { en: 'Gmail', ar: 'Gmail' },
      { en: 'Gemini AI', ar: 'Gemini' },
      { en: 'Push alerts', ar: 'الإشعارات' },
    ],
  },
  {
    id: 'data', obj: 'database', color: 0x6b4f3a,
    name: { en: 'The data', ar: 'البيانات' },
    tech: ['PostgreSQL', 'PostGIS', 'Supabase'],
    title: { en: 'One source of truth', ar: 'مصدر واحد للحقيقة' },
    body: {
      en: 'Everything lives in one PostgreSQL database. PostGIS measures real distances on the map: nearest circle, nearest volunteer.',
      ar: 'كل البيانات في قاعدة PostgreSQL واحدة. وإضافة PostGIS تحسب المسافات الحقيقية: أقرب حلقة، وأقرب متطوع.',
    },
    points: {
      en: ['Accounts, mosques, circles, sessions', 'Every mistake saved on its exact word', 'Only the server can reach it'],
      ar: ['الحسابات والمساجد والحلقات والجلسات', 'كل خطأ محفوظ على كلمته بالضبط', 'لا يصل إليها إلا الخادم'],
    },
  },
  {
    id: 'output', obj: 'mushaf', color: 0x8ba689,
    name: { en: 'The result', ar: 'النتيجة' },
    tech: ['Live', 'Push'],
    title: { en: 'Back to the person, live', ar: 'ترجع للشخص لحظيًا' },
    body: {
      en: 'The answer travels back the same way. Every open screen updates within seconds, no refresh needed.',
      ar: 'الجواب يرجع من نفس الطريق، وكل شاشة مفتوحة تتحدّث خلال ثوانٍ بدون تحديث يدوي.',
    },
    points: {
      en: ['Mistakes marked on the student\'s mushaf', 'A weekly revision plan', 'A volunteer covering an absent teacher'],
      ar: ['الأخطاء معلّمة على مصحف الطالب', 'خطة مراجعة أسبوعية', 'متطوع يغطّي غياب المعلم'],
    },
  },
];

// Each request: one caption per station it visits, in order.
export const REQUESTS = [
  {
    id: 'mistake', color: 0xa1544a,
    name: { en: 'A recitation mistake', ar: 'خطأ في التسميع' },
    steps: [
      { at: 'people', en: 'During class, the teacher hears a mistake.', ar: 'أثناء الحلقة، يسمع المعلم خطأً.' },
      { at: 'app', en: 'He taps the word on the mushaf and picks the type: forgetting, tajweed or wrong word.', ar: 'يضغط على الكلمة في المصحف ويختار النوع: نسيان، أو تجويد، أو كلمة خاطئة.' },
      { at: 'edge', en: 'The mistake travels encrypted, with his sign-in token.', ar: 'الخطأ ينتقل مشفّرًا ومعه رمز دخوله.' },
      { at: 'server', en: 'The server confirms he teaches this session.', ar: 'الخادم يتأكد أنه معلم هذه الجلسة.' },
      { at: 'data', en: 'Saved on the exact word: surah · ayah · word.', ar: 'يُحفظ على الكلمة نفسها: سورة · آية · كلمة.' },
      { at: 'server', en: 'Repeated mistakes from the last 7 days become a revision plan.', ar: 'الأخطاء المتكررة في آخر 7 أيام تتحوّل لخطة مراجعة.' },
      { at: 'output', en: 'The student sees the word marked on their mushaf, and this week\'s plan.', ar: 'الطالب يرى الكلمة معلّمة على مصحفه، وخطة مراجعة الأسبوع.', out: true },
    ],
  },
  {
    id: 'join', color: 0xc9b28f,
    name: { en: 'Joining a circle', ar: 'الانضمام لحلقة' },
    steps: [
      { at: 'people', en: 'A student looks for a circle near home.', ar: 'طالب يبحث عن حلقة قريبة من بيته.' },
      { at: 'app', en: 'The map opens around their location.', ar: 'الخريطة تفتح حول موقعه.' },
      { at: 'edge', en: 'The request travels securely.', ar: 'الطلب ينتقل بأمان.' },
      { at: 'server', en: 'The server asks for the nearest open circles.', ar: 'الخادم يطلب أقرب الحلقات المتاحة.' },
      { at: 'data', en: 'PostGIS sorts circles by real distance.', ar: 'PostGIS ترتّب الحلقات بالمسافة الحقيقية.' },
      { at: 'server', en: 'The student requests to join; the mosque supervisor approves.', ar: 'الطالب يطلب الانضمام، ومشرف المسجد يوافق.' },
      { at: 'output', en: 'The student\'s home updates live: their circle and teacher appear.', ar: 'رئيسية الطالب تتحدّث لحظيًا: تظهر حلقته ومعلمه.', out: true },
    ],
  },
  {
    id: 'absence', color: 0xd9a45b,
    name: { en: 'A teacher is absent', ar: 'غياب المعلم' },
    steps: [
      { at: 'people', en: 'A teacher can\'t come next week.', ar: 'معلم لن يحضر الأسبوع القادم.' },
      { at: 'app', en: 'He files an absence with the dates.', ar: 'يرفع طلب غياب بالتاريخ.' },
      { at: 'edge', en: 'The request travels securely.', ar: 'الطلب ينتقل بأمان.' },
      { at: 'server', en: 'The mosque supervisor decides a substitute is needed.', ar: 'مشرف المسجد يقرّر أن الحلقة تحتاج بديلًا.' },
      { at: 'data', en: 'Approved volunteers are ranked: interested first, then nearest.', ar: 'المتطوعون المعتمدون يُرتّبون: المهتمون أولًا ثم الأقرب.' },
      { at: 'server', en: 'One volunteer gets the assignment and a push alert.', ar: 'متطوع واحد يصله التكليف وإشعار على جواله.' },
      { at: 'output', en: 'They accept and teach the circle for those days only — then access ends by itself.', ar: 'يقبل ويدرّس الحلقة في تلك الأيام فقط، ثم ينتهي وصوله تلقائيًا.', out: true },
    ],
  },
];

export const UI = {
  brand: { en: 'Qurb', ar: 'قُرب' },
  tagline: { en: 'How it works', ar: 'كيف يعمل' },
  heroTitle: { en: 'How does Qurb work?', ar: 'كيف يعمل قُرب؟' },
  heroBody: {
    en: 'Six stations, one path. Follow a request from a person\'s tap to the database — and back as a result.',
    ar: 'ست محطات وطريق واحد. تابع الطلب من لمسة الشخص حتى قاعدة البيانات، ثم رجوعه نتيجة.',
  },
  start: { en: 'Start', ar: 'ابدأ' },
  watch: { en: 'Watch a request', ar: 'شاهد طلبًا يمشي' },
  stations: { en: 'Stations', ar: 'المحطات' },
  requests: { en: 'Requests', ar: 'الطلبات' },
  next: { en: 'Next', ar: 'التالي' },
  back: { en: 'Back', ar: 'السابق' },
  result: { en: 'Result', ar: 'النتيجة' },
  replay: { en: 'Replay', ar: 'إعادة' },
};
