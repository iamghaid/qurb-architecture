// Everything the scene shows: layers, nodes, links, tour stages, scenarios.
// Text is bilingual: { en, ar }.

export const LAYERS = [
  {
    id: 'input', y: 13, kind: 'disc', size: [8.5],
    color: 0xc9b28f,
    title: { en: 'Input · People', ar: 'المدخلات · الناس' },
    sub: { en: '6 roles, web or Android', ar: '6 أدوار، ويب أو أندرويد' },
  },
  {
    id: 'app', y: 6.5, kind: 'slab', size: [20, 10],
    color: 0x8ba689,
    title: { en: 'App · Flutter', ar: 'التطبيق · Flutter' },
    sub: { en: 'One Dart codebase → web + Android', ar: 'كود Dart واحد ← ويب وأندرويد' },
  },
  {
    id: 'edge', y: 1, kind: 'slab', size: [13, 6],
    color: 0xd9a45b,
    title: { en: 'Edge · Vercel', ar: 'الحافة · Vercel' },
    sub: { en: 'Serves the app, forwards /api', ar: 'يقدّم التطبيق ويمرّر ‎/api‎' },
  },
  {
    id: 'server', y: -5, kind: 'slab', size: [21, 10],
    color: 0xc9b28f,
    title: { en: 'Server · FastAPI on Render', ar: 'الخادم · FastAPI على Render' },
    sub: { en: 'Python · 25 routers · ~155 endpoints', ar: 'Python · ‏25 ملف روابط · قرابة 155 رابطًا' },
  },
  {
    id: 'data', y: -11.5, kind: 'slab', size: [21, 9],
    color: 0x6b4f3a,
    title: { en: 'Data · Supabase', ar: 'البيانات · Supabase' },
    sub: { en: 'PostgreSQL + PostGIS · 34 migrations', ar: 'PostgreSQL + PostGIS · ‏34 تعديلًا' },
  },
];

// kind: pawn (person) | box (module) | db (table group) | star (external service)
export const NODES = [
  // ── Input: the six roles ──
  { id: 'visitor', layer: 'input', kind: 'pawn', ang: 200, color: 0xa7a097, label: { en: 'Visitor', ar: 'زائر' } },
  { id: 'student', layer: 'input', kind: 'pawn', ang: 260, color: 0x8ba689, label: { en: 'Student', ar: 'طالب' } },
  { id: 'teacher', layer: 'input', kind: 'pawn', ang: 320, color: 0xc9b28f, label: { en: 'Teacher', ar: 'معلم' } },
  { id: 'volunteer', layer: 'input', kind: 'pawn', ang: 20, color: 0xd9a45b, label: { en: 'Volunteer', ar: 'متطوع' } },
  { id: 'msup', layer: 'input', kind: 'pawn', ang: 80, color: 0xa1544a, label: { en: 'Mosque supervisor', ar: 'مشرف مسجد' } },
  { id: 'assoc', layer: 'input', kind: 'pawn', ang: 140, color: 0x8a6a52, label: { en: 'Association', ar: 'مشرف الجمعية' } },

  // ── App ──
  { id: 'screens', layer: 'app', kind: 'box', pos: [-6.8, -2.3], label: { en: 'Screens', ar: 'الشاشات' }, note: { en: '37 files · tabs per role', ar: '37 ملفًا · تبويبات لكل دور' }, code: 'lib/screens/' },
  { id: 'widgets', layer: 'app', kind: 'box', pos: [-6.8, 2.3], label: { en: 'Widgets', ar: 'القطع' }, note: { en: 'QurbCard · Pill · Map', ar: 'QurbCard · Pill · Map' }, code: 'lib/widgets/' },
  { id: 'session', layer: 'app', kind: 'box', pos: [-2.2, -2.3], label: { en: 'Session', ar: 'Session' }, note: { en: 'Who is signed in', ar: 'من المستخدم؟' }, code: 'services/session.dart' },
  { id: 'livesync', layer: 'app', kind: 'box', pos: [-2.2, 2.3], label: { en: 'LiveSync', ar: 'LiveSync' }, note: { en: 'Asks /pulse every 3s', ar: 'يسأل ‎/pulse‎ كل 3 ثوانٍ' }, code: 'services/live_sync.dart' },
  { id: 'api', layer: 'app', kind: 'box', pos: [2.4, 0], big: true, label: { en: 'ApiClient', ar: 'ApiClient' }, note: { en: 'The only door to the server', ar: 'البوابة الوحيدة للخادم' }, code: 'services/api_client.dart' },
  { id: 'notify', layer: 'app', kind: 'box', pos: [7, -2.3], label: { en: 'Notifications', ar: 'الإشعارات' }, note: { en: 'Bell · push', ar: 'الجرس · إشعارات الجوال' }, code: 'services/notification_center.dart' },
  { id: 'models', layer: 'app', kind: 'box', pos: [7, 2.3], label: { en: 'Models', ar: 'النماذج' }, note: { en: 'JSON → Dart objects', ar: 'JSON ← كائنات Dart' }, code: 'lib/models/' },

  // ── Edge ──
  { id: 'cdn', layer: 'edge', kind: 'box', pos: [-3.6, 0], label: { en: 'Static app', ar: 'ملفات التطبيق' }, note: { en: 'qurb-halaqat.vercel.app', ar: 'qurb-halaqat.vercel.app' }, code: 'app/vercel.json' },
  { id: 'proxy', layer: 'edge', kind: 'box', pos: [2, 0], label: { en: '/api proxy', ar: 'وسيط ‎/api‎' }, note: { en: 'Forwards to Render', ar: 'يمرّر إلى Render' }, code: 'vercel.json rewrites' },

  // ── Server ──
  { id: 'mw', layer: 'server', kind: 'box', pos: [-7.2, -2.3], label: { en: 'Middleware', ar: 'Middleware' }, note: { en: 'CORS · GZip · Pulse', ar: 'CORS · GZip · النبض' }, code: 'app/main.py' },
  { id: 'routers', layer: 'server', kind: 'box', pos: [-2.4, -2.3], big: true, label: { en: 'Routers', ar: 'الروابط' }, note: { en: '25 files, one per area', ar: '25 ملفًا، ملف لكل قسم' }, code: 'app/routers/' },
  { id: 'guards', layer: 'server', kind: 'box', pos: [2.4, -2.3], label: { en: 'Guards', ar: 'الحراس' }, note: { en: 'Who are you? May you?', ar: 'من أنت؟ هل يحق لك؟' }, code: 'deps.py · scope.py' },
  { id: 'logic', layer: 'server', kind: 'box', pos: [7.2, -2.3], label: { en: 'Domain logic', ar: 'منطق قُرب' }, note: { en: 'Revision · absence · queue', ar: 'المراجعة · الغياب · الطابور' }, code: 'revision.py · absence.py' },
  { id: 'pulse', layer: 'server', kind: 'box', pos: [-7.2, 2.3], label: { en: 'Pulse', ar: 'النبض' }, note: { en: 'A number that changes on every write', ar: 'رقم يتغيّر مع كل كتابة' }, code: 'app/pulse.py' },
  { id: 'schemas', layer: 'server', kind: 'box', pos: [-2.4, 2.3], label: { en: 'Schemas', ar: 'Schemas' }, note: { en: 'Pydantic: validate in/out', ar: 'Pydantic: تحقق المدخل والمخرج' }, code: 'app/schemas.py' },
  { id: 'security', layer: 'server', kind: 'box', pos: [2.4, 2.3], label: { en: 'Security', ar: 'الأمان' }, note: { en: 'JWT · bcrypt', ar: 'JWT · bcrypt' }, code: 'app/security.py' },
  { id: 'services', layer: 'server', kind: 'box', pos: [7.2, 2.3], label: { en: 'Mail · Push · AI', ar: 'إيميل · إشعار · ذكاء' }, note: { en: 'Talks to outside services', ar: 'يكلّم الخدمات الخارجية' }, code: 'mailer.py · push.py · ai.py' },

  // ── Data ──
  { id: 'users', layer: 'data', kind: 'db', pos: [-7, -2], label: { en: 'users + profiles', ar: 'الحسابات والملفات' }, note: { en: 'one account, one role profile', ar: 'حساب واحد وملف لدوره' } },
  { id: 'places', layer: 'data', kind: 'db', pos: [-2.3, -2], label: { en: 'mosques · halaqat', ar: 'المساجد والحلقات' }, note: { en: 'PostGIS location', ar: 'موقع PostGIS' } },
  { id: 'teaching', layer: 'data', kind: 'db', pos: [2.3, -2], label: { en: 'sessions · errors', ar: 'الجلسات والأخطاء' }, note: { en: 'attendance · error_logs', ar: 'الحضور وأخطاء التسميع' } },
  { id: 'absence', layer: 'data', kind: 'db', pos: [7, -2], label: { en: 'absence · assignments', ar: 'الغياب والتكليف' }, note: { en: 'volunteer cover', ar: 'تغطية المتطوع' } },
  { id: 'enroll', layer: 'data', kind: 'db', pos: [-4.6, 2.4], label: { en: 'enrollments', ar: 'طلبات الانضمام' }, note: { en: 'pending → approved', ar: 'ينتظر ← مقبول' } },
  { id: 'plans', layer: 'data', kind: 'db', pos: [0, 2.4], label: { en: 'revision plans', ar: 'خطط المراجعة' }, note: { en: 'review rotation', ar: 'المراجعة الدورية' } },
  { id: 'comms', layer: 'data', kind: 'db', pos: [4.6, 2.4], label: { en: 'chat · notifications', ar: 'المحادثات والتنبيهات' }, note: { en: 'messages · alerts', ar: 'رسائل وتنبيهات' } },

  // ── External services ──
  { id: 'google', kind: 'star', at: [-15, 8, -1], color: 0x8ba689, label: { en: 'Google Sign-in', ar: 'دخول Google' } },
  { id: 'quran', kind: 'star', at: [15, 9, -1.5], color: 0x8ba689, label: { en: 'quran.com + QCF fonts', ar: 'quran.com وخطوط المجمع' } },
  { id: 'osm', kind: 'star', at: [15, 4.5, 2], color: 0xc9b28f, label: { en: 'OpenStreetMap', ar: 'OpenStreetMap' } },
  { id: 'gemini', kind: 'star', at: [15, -3, -1.5], color: 0xd9a45b, label: { en: 'Gemini AI', ar: 'Gemini' } },
  { id: 'gmail', kind: 'star', at: [-15, -3, -1.5], color: 0xa1544a, label: { en: 'Gmail via Apps Script', ar: 'Gmail عبر Apps Script' } },
  { id: 'fcm', kind: 'star', at: [15, -8, 2], color: 0xd9a45b, label: { en: 'FCM · Web Push', ar: 'FCM · Web Push' } },
  { id: 'github', kind: 'star', at: [-15, -9.5, 2], color: 0xa7a097, label: { en: 'GitHub Actions', ar: 'GitHub Actions' } },
];

// Permanent wires (ambient packets travel on these)
export const LINKS = [
  ['visitor', 'screens'], ['student', 'screens'], ['teacher', 'screens'],
  ['volunteer', 'screens'], ['msup', 'screens'], ['assoc', 'screens'],
  ['screens', 'session'], ['screens', 'widgets'], ['session', 'api'], ['livesync', 'api'],
  ['notify', 'api'], ['api', 'models'], ['screens', 'api'],
  ['api', 'proxy'], ['cdn', 'screens'], ['proxy', 'mw'],
  ['mw', 'routers'], ['pulse', 'mw'], ['routers', 'guards'], ['routers', 'schemas'],
  ['guards', 'logic'], ['routers', 'security'], ['logic', 'services'],
  ['routers', 'users'], ['routers', 'places'], ['guards', 'teaching'],
  ['logic', 'absence'], ['routers', 'enroll'], ['logic', 'plans'], ['routers', 'comms'],
  ['session', 'google'], ['screens', 'quran'], ['screens', 'osm'],
  ['services', 'gemini'], ['services', 'gmail'], ['services', 'fcm'], ['github', 'mw'],
];

// Guided tour: one stage per layer, input → output
export const TOUR = [
  {
    focus: null, cam: [30, 16, 34], target: [0, 0, 0],
    kicker: { en: 'Overview', ar: 'نظرة عامة' },
    title: { en: 'Five layers, one rule', ar: 'خمس طبقات وقاعدة واحدة' },
    body: {
      en: 'A request starts with a person, passes through the app, the edge and the server, and only the server touches the data. Answers flow back up the same way.',
      ar: 'الطلب يبدأ من شخص، يمرّ بالتطبيق ثم الحافة ثم الخادم، والخادم وحده يلمس البيانات. والجواب يرجع من نفس الطريق.',
    },
    points: {
      en: ['The app never touches the database', 'Permissions live in one place on the server', 'Every screen updates live within seconds'],
      ar: ['التطبيق لا يلمس قاعدة البيانات أبدًا', 'الصلاحيات مكتوبة في مكان واحد على الخادم', 'كل شاشة تتحدّث لحظيًا خلال ثوانٍ'],
    },
  },
  {
    focus: 'input', cam: [0, 20, 17], target: [0, 13, 0],
    kicker: { en: 'Stage 1 · Input', ar: 'المرحلة 1 · المدخلات' },
    title: { en: 'Six people, six views', ar: 'ستة أشخاص وستة واجهات' },
    body: {
      en: 'Each role signs in to the same app but sees different tabs. Visitors browse without an account; students and volunteers register themselves; supervisors create the other accounts.',
      ar: 'كل دور يدخل نفس التطبيق لكن يرى تبويبات مختلفة. الزائر يتصفّح بدون حساب، والطالب والمتطوع يسجّلان بنفسيهما، والمشرف ينشئ باقي الحسابات.',
    },
    points: {
      en: ['Student: circle, wird, mistakes, revision plan', 'Teacher: sessions, attendance, recitation queue', 'Supervisors: requests, circles, reports'],
      ar: ['الطالب: حلقته، ورده، أخطاؤه، خطة مراجعته', 'المعلم: الجلسات، الحضور، طابور التسميع', 'المشرفون: الطلبات، الحلقات، التقارير'],
    },
  },
  {
    focus: 'app', cam: [0, 14.5, 17], target: [0, 6.5, 0],
    kicker: { en: 'Stage 2 · App', ar: 'المرحلة 2 · التطبيق' },
    title: { en: 'Screens ask, services carry', ar: 'الشاشات تطلب والخدمات تنقل' },
    body: {
      en: 'QurbApp creates the shared objects once — ApiClient, Session, LiveSync, NotificationCenter — and hands them to every screen. _Shell picks what to show: login, the email gate, or the role tabs.',
      ar: 'QurbApp ينشئ الكائنات المشتركة مرة واحدة: ApiClient وSession وLiveSync وNotificationCenter، ويعطيها لكل شاشة. و_Shell يقرّر ماذا يظهر: الدخول، أو تأكيد البريد، أو تبويبات الدور.',
    },
    points: {
      en: ['ApiClient adds the token, caches reads, turns errors into Arabic', 'Session saves the sign-in on the device', 'Models turn JSON into Dart objects'],
      ar: ['ApiClient يرفق الرمز ويخزّن القراءات ويترجم الأخطاء للعربي', 'Session يحفظ الدخول على الجهاز', 'النماذج تحوّل JSON إلى كائنات Dart'],
    },
  },
  {
    focus: 'edge', cam: [0, 7, 13], target: [0, 1, 0],
    kicker: { en: 'Stage 3 · Edge', ar: 'المرحلة 3 · الحافة' },
    title: { en: 'Vercel serves and forwards', ar: 'Vercel يقدّم ويمرّر' },
    body: {
      en: 'Vercel serves the built web app worldwide and forwards /api calls to the server. At start-up the app tries the server directly too; if it answers within 4 seconds it switches to the faster route.',
      ar: 'Vercel يقدّم نسخة الويب ويمرّر طلبات ‎/api‎ إلى الخادم. وعند الإقلاع يجرّب التطبيق الخادم مباشرة، فإن ردّ خلال 4 ثوانٍ انتقل للطريق الأسرع.',
    },
    points: {
      en: ['Every merge to master redeploys automatically', 'HTTPS everywhere', 'Android talks to the server directly'],
      ar: ['كل دمج في master يُنشر تلقائيًا', 'HTTPS في كل مكان', 'نسخة أندرويد تكلّم الخادم مباشرة'],
    },
  },
  {
    focus: 'server', cam: [0, 3.5, 19], target: [0, -5, 0],
    kicker: { en: 'Stage 4 · Server', ar: 'المرحلة 4 · الخادم' },
    title: { en: 'Check, decide, write', ar: 'يتحقق ثم يقرّر ثم يكتب' },
    body: {
      en: 'Each request passes the middleware, reaches its router, and meets the guards: get_current_user reads the JWT, require_roles checks the role, scope.py checks this exact circle or student. Only then does the logic run.',
      ar: 'كل طلب يمرّ بالـ middleware ثم يصل لملف روابطه ويقابل الحراس: get_current_user يقرأ رمز JWT، وrequire_roles يتحقق من الدور، وscope.py من هذه الحلقة أو هذا الطالب تحديدًا. بعدها فقط يعمل المنطق.',
    },
    points: {
      en: ['Pydantic validates every input and output', 'Passwords: bcrypt · Tokens: JWT, 7 days', 'Every successful write bumps the pulse'],
      ar: ['Pydantic يتحقق من كل مدخل ومخرج', 'كلمات المرور bcrypt · الرمز JWT صالح أسبوعًا', 'كل كتابة ناجحة ترفع النبض'],
    },
  },
  {
    focus: 'data', cam: [0, -3.5, 18], target: [0, -11.5, 0],
    kicker: { en: 'Stage 5 · Data', ar: 'المرحلة 5 · البيانات' },
    title: { en: 'One truth, with a map', ar: 'مصدر واحد للحقيقة ومعه خريطة' },
    body: {
      en: 'PostgreSQL on Supabase holds everything. SQLAlchemy maps tables to Python classes, Alembic keeps 34 ordered changes, and PostGIS measures real distances for “nearest circle” and “nearest volunteer”.',
      ar: 'PostgreSQL على Supabase تحفظ كل شيء. SQLAlchemy يحوّل الجداول إلى classes، وAlembic يحفظ 34 تعديلًا بالترتيب، وPostGIS تحسب المسافات الحقيقية لأقرب حلقة وأقرب متطوع.',
    },
    points: {
      en: ['A user row + a profile per role', 'Every mistake saved on its exact word (surah:ayah:word)', 'ST_Distance runs inside the database'],
      ar: ['صف للحساب وملف لكل دور', 'كل خطأ محفوظ على كلمته (سورة:آية:كلمة)', 'ST_Distance تعمل داخل القاعدة نفسها'],
    },
  },
  {
    focus: 'external', cam: [0, 2, 40], target: [0, 0, 0],
    kicker: { en: 'Stage 6 · Integrations', ar: 'المرحلة 6 · التكاملات' },
    title: { en: 'Seven trusted helpers', ar: 'سبع خدمات مساندة' },
    body: {
      en: 'Google confirms identity, quran.com and the King Fahd Complex fonts draw the printed mushaf, OpenStreetMap draws the map, Gmail delivers codes, Gemini writes revision advice, FCM and Web Push deliver alerts, and GitHub Actions builds and keeps things awake.',
      ar: 'Google تؤكّد الهوية، quran.com وخطوط المجمع ترسم المصحف كالمطبوع، OpenStreetMap ترسم الخريطة، Gmail يوصل الرموز، Gemini يكتب نصيحة المراجعة، FCM وWeb Push توصل التنبيهات، وGitHub Actions يبني ويبقي الخادم صاحيًا.',
    },
    points: {
      en: ['Each one is optional: Qurb degrades gracefully', 'Secrets live in environment variables', 'No password ever leaves the server'],
      ar: ['كل واحدة اختيارية: قُرب يكمل بدونها', 'الأسرار في متغيّرات البيئة', 'لا تخرج كلمة مرور من الخادم أبدًا'],
    },
  },
  {
    focus: 'output', cam: [24, 22, 26], target: [0, 4, 0],
    kicker: { en: 'Stage 7 · Output', ar: 'المرحلة 7 · المخرجات' },
    title: { en: 'What people get back', ar: 'ماذا يرجع للناس' },
    body: {
      en: 'The answer climbs back up: JSON → models → screens. The pulse tells every open screen that something changed, so everyone sees it within seconds without pulling to refresh.',
      ar: 'الجواب يصعد من نفس الطريق: JSON ← النماذج ← الشاشات. والنبض يخبر كل شاشة مفتوحة أن شيئًا تغيّر، فيراه الجميع خلال ثوانٍ بلا سحب للتحديث.',
    },
    points: {
      en: ['A nearby circle and a seat in it', 'Mistakes marked on the mushaf + a weekly revision plan', 'A volunteer covering an absent teacher', 'Live dashboards and reports for supervisors'],
      ar: ['حلقة قريبة ومقعد فيها', 'أخطاء معلّمة على المصحف وخطة مراجعة أسبوعية', 'متطوع يغطّي غياب المعلم', 'لوحات وتقارير لحظية للمشرفين'],
    },
  },
];

// Scenarios: each step moves a packet through a path of node ids.
export const SCENARIOS = [
  {
    id: 'login', color: 0x8ba689,
    name: { en: 'Sign in', ar: 'تسجيل الدخول' },
    steps: [
      { path: ['student', 'screens', 'session'], en: 'The student types phone/email + password on LoginScreen; it calls Session.signIn().', ar: 'الطالب يكتب الجوال أو البريد وكلمة المرور في LoginScreen، فتستدعي Session.signIn().', code: 'login_screen.dart → session.dart' },
      { path: ['session', 'api', 'proxy', 'mw'], en: 'ApiClient sends POST /auth/login over HTTPS through the Vercel proxy.', ar: 'ApiClient يرسل POST /auth/login عبر HTTPS من خلال وسيط Vercel.', code: 'api_client.dart → login()' },
      { path: ['mw', 'routers', 'users'], en: 'auth.py looks the account up by phone or verified email.', ar: 'auth.py يبحث عن الحساب بالجوال أو البريد المؤكَّد.', code: 'routers/auth.py → login' },
      { path: ['users', 'security'], en: 'verify_password() checks the bcrypt hash; create_access_token() signs a JWT for 7 days.', ar: 'verify_password() تقارن تشفير bcrypt، وcreate_access_token() توقّع رمز JWT لأسبوع.', code: 'security.py' },
      { path: ['security', 'routers', 'mw', 'proxy', 'api'], en: 'The token returns. ApiClient keeps it and attaches it to every later request.', ar: 'الرمز يرجع. ApiClient يحتفظ به ويرفقه مع كل طلب بعده.', code: 'Authorization: Bearer …' },
      { path: ['api', 'session', 'screens', 'student'], en: 'Session saves it on the device and notifies; _Shell redraws and the student tabs open.', ar: 'Session يحفظه على الجهاز ويُخبر المستمعين، فيعيد _Shell الرسم وتفتح تبويبات الطالب.', code: 'notifyListeners() → _tabsFor(role)', out: true },
    ],
  },
  {
    id: 'join', color: 0xc9b28f,
    name: { en: 'Join a circle', ar: 'الانضمام لحلقة' },
    steps: [
      { path: ['student', 'screens', 'osm'], en: 'The student opens the map; OpenStreetMap draws it around their location.', ar: 'الطالب يفتح الخريطة، وOpenStreetMap ترسمها حول موقعه.', code: 'network_map.dart' },
      { path: ['screens', 'api', 'proxy', 'mw', 'routers', 'places'], en: 'GET /halaqat/nearby → PostGIS sorts circles by real distance.', ar: 'GET /halaqat/nearby ← PostGIS ترتّب الحلقات بالمسافة الحقيقية.', code: 'halaqat.py → nearby_halaqat' },
      { path: ['places', 'routers', 'mw', 'proxy', 'api', 'models', 'screens'], en: 'Circles come back as JSON and become Halaqa objects on screen.', ar: 'الحلقات ترجع JSON وتصير كائنات Halaqa على الشاشة.', code: 'Halaqa.fromJson' },
      { path: ['screens', 'api', 'proxy', 'mw', 'routers', 'guards', 'enroll'], en: 'POST /enrollments: guards check gender fit and seats, then a pending request is saved.', ar: 'POST /enrollments: الحراس يتحققون من مناسبة الحلقة والمقاعد، ثم يُحفظ طلب بحالة «ينتظر».', code: 'enrollments.py → request_enrollment' },
      { path: ['msup', 'screens', 'api', 'proxy', 'mw', 'routers', 'guards', 'enroll'], en: 'The mosque supervisor accepts it on the Requests tab (PATCH /enrollments/{id}).', ar: 'مشرف المسجد يقبله من تبويب الطلبات (PATCH /enrollments/{id}).', code: 'enrollments.py → decide_enrollment' },
      { path: ['mw', 'pulse'], en: 'The write succeeded, so the pulse number changes.', ar: 'الكتابة نجحت، فيتغيّر رقم النبض.', code: 'pulse.bump()' },
      { path: ['pulse', 'mw', 'proxy', 'api', 'livesync', 'screens', 'student'], en: 'The student\'s LiveSync sees the new pulse; home reloads with the circle and teacher.', ar: 'LiveSync عند الطالب يرى النبض الجديد، فتتحدّث رئيسيته وتظهر حلقته ومعلمه.', code: 'LiveRefresh.onLiveChange', out: true },
    ],
  },
  {
    id: 'mistake', color: 0xa1544a,
    name: { en: 'Mistake → revision plan', ar: 'خطأ ← خطة مراجعة' },
    steps: [
      { path: ['teacher', 'screens', 'quran'], en: 'During the session the teacher opens the mushaf: quran.com gives the page, QCF fonts draw it like print.', ar: 'أثناء الجلسة يفتح المعلم المصحف: quran.com تعطي الصفحة وخطوط المجمع ترسمها كالمطبوع.', code: 'mushaf_source.dart · qcf_fonts.dart' },
      { path: ['screens', 'api', 'proxy', 'mw', 'routers'], en: 'He taps the word and picks the type: POST /sessions/{id}/errors with surah:ayah:word.', ar: 'يضغط على الكلمة ويختار النوع: POST /sessions/{id}/errors مع سورة:آية:كلمة.', code: 'sessions.py → log_error' },
      { path: ['routers', 'guards', 'teaching'], en: 'ensure_can_write_session() confirms he runs this session; the ErrorLog is saved.', ar: 'ensure_can_write_session() تتأكد أنه صاحب الجلسة، ثم يُحفظ الخطأ.', code: 'scope.py' },
      { path: ['teaching', 'logic', 'plans'], en: 'revision._build groups the last 7 days by (surah, type), keeps repeats (≥2), merges ayah ranges.', ar: 'revision._build يجمع أخطاء آخر 7 أيام حسب (السورة، النوع)، ويُبقي المتكرر (2 فأكثر)، ويدمج نطاقات الآيات.', code: 'revision.py → _build' },
      { path: ['logic', 'services', 'gemini'], en: 'If a Gemini key is set, it adds written advice. Without it the rule-based plan still works.', ar: 'إن وُجد مفتاح Gemini أضاف نصيحة مكتوبة، وبدونه تعمل الخطة بالقواعد.', code: 'ai.revision_advice' },
      { path: ['plans', 'routers', 'mw', 'proxy', 'api', 'models', 'screens', 'student'], en: 'The student sees the word marked on their own mushaf and this week\'s plan.', ar: 'الطالب يرى الكلمة معلّمة على مصحفه، وخطة مراجعة الأسبوع.', code: 'MushafMark · RevisionPlan', out: true },
    ],
  },
  {
    id: 'absence', color: 0xd9a45b,
    name: { en: 'Teacher absent → volunteer', ar: 'غياب المعلم ← متطوع' },
    steps: [
      { path: ['teacher', 'screens', 'api', 'proxy', 'mw', 'routers', 'absence'], en: 'The teacher files an absence: dates and a reason (POST /absence-requests).', ar: 'المعلم يرفع طلب غياب بالتاريخ والسبب (POST /absence-requests).', code: 'absence.py → create_absence' },
      { path: ['msup', 'screens', 'api', 'proxy', 'mw', 'routers', 'guards', 'absence'], en: 'The mosque supervisor decides: a substitute is needed → the request becomes open.', ar: 'مشرف المسجد يقرّر: نحتاج بديلًا ← يصير الطلب فرصة مفتوحة.', code: 'decide_absence' },
      { path: ['absence', 'logic', 'places'], en: 'Candidates: certified volunteers who fit the circle — interested first, then nearest by ST_Distance.', ar: 'المرشحون: المتطوعون المعتمدون المناسبون للحلقة، المهتمون أولًا ثم الأقرب بـ ST_Distance.', code: 'absence.py → candidates' },
      { path: ['logic', 'services', 'fcm', 'volunteer'], en: 'One assignment at a time: the chosen volunteer gets a push notification.', ar: 'تكليف واحد في كل مرة: المتطوع المختار يصله إشعار.', code: 'assign → push_pending' },
      { path: ['volunteer', 'screens', 'api', 'proxy', 'mw', 'routers', 'absence'], en: 'The volunteer accepts (POST /assignments/{id}/respond).', ar: 'المتطوع يقبل (POST /assignments/{id}/respond).', code: 'respond' },
      { path: ['absence', 'guards', 'routers', 'mw', 'proxy', 'api', 'screens', 'volunteer'], en: 'Guards now give the volunteer teacher rights for this circle, these days only — then access ends by itself.', ar: 'الحراس يعطون المتطوع صلاحيات المعلم في هذه الحلقة وهذه الأيام فقط، ثم ينقطع الوصول تلقائيًا.', code: 'deps.active_assignment_halaqa_ids', out: true },
    ],
  },
  {
    id: 'register', color: 0xc9b28f,
    name: { en: 'Register + verify email', ar: 'حساب جديد وتأكيد البريد' },
    steps: [
      { path: ['visitor', 'screens', 'session', 'api', 'proxy', 'mw', 'routers'], en: 'A visitor fills the two-step form: POST /auth/register (students and volunteers only).', ar: 'الزائر يعبّئ النموذج بخطوتين: POST /auth/register (للطالب والمتطوع فقط).', code: 'auth.py → register' },
      { path: ['routers', 'security', 'users'], en: 'The password is hashed and the account saved. A volunteer starts uncertified.', ar: 'كلمة المرور تُشفّر ويُحفظ الحساب. المتطوع يبدأ غير معتمد.', code: 'hash_password' },
      { path: ['routers', 'services', 'gmail'], en: 'A 6-digit code is issued. Render blocks SMTP, so a Google Apps Script pulls the message and sends it from Gmail.', ar: 'يُصدر رمز من 6 أرقام. Render يحجب SMTP، فيسحب Google Apps Script الرسالة ويرسلها من Gmail.', code: 'mailer.py · /auth/mail-relay/{token}' },
      { path: ['gmail', 'visitor'], en: 'The code reaches the inbox in Qurb\'s branded template.', ar: 'الرمز يصل للبريد بتصميم قُرب.', code: '' },
      { path: ['visitor', 'screens', 'api', 'proxy', 'mw', 'routers', 'users'], en: 'Until verified, EmailGateScreen shows and the server refuses everything outside /auth/.', ar: 'حتى يتأكد البريد تظهر EmailGateScreen، والخادم يرفض أي رابط خارج ‎/auth/‎.', code: 'POST /auth/me/email/verify' },
      { path: ['users', 'routers', 'mw', 'proxy', 'api', 'session', 'screens', 'student'], en: 'Verified: the gate opens and the new student lands on their home.', ar: 'تأكد: البوابة تفتح والطالب الجديد يصل لرئيسيته.', code: '', out: true },
    ],
  },
  {
    id: 'live', color: 0x8ba689,
    name: { en: 'Live updates', ar: 'التحديث اللحظي' },
    steps: [
      { path: ['teacher', 'screens', 'api', 'proxy', 'mw', 'routers', 'teaching'], en: 'The teacher starts a session (POST /sessions/{id}/start).', ar: 'المعلم يبدأ الجلسة (POST /sessions/{id}/start).', code: 'sessions.py → start_session' },
      { path: ['mw', 'pulse'], en: 'A middleware sees a successful write and bumps the pulse — an in-memory number, no database.', ar: 'الـ middleware يرى كتابة ناجحة فيرفع النبض، رقم في الذاكرة بلا قاعدة بيانات.', code: 'main.py → pulse_on_write' },
      { path: ['livesync', 'api', 'proxy', 'mw', 'pulse'], en: 'Every open app asks GET /pulse every 3 seconds — the cheapest call on the server.', ar: 'كل تطبيق مفتوح يسأل GET /pulse كل 3 ثوانٍ، وهو أرخص طلب في الخادم.', code: 'live_sync.dart' },
      { path: ['pulse', 'mw', 'proxy', 'api', 'livesync'], en: 'The number changed → cached answers are dropped and liveRevision ticks.', ar: 'الرقم تغيّر ← تُمسح الردود المخزّنة ويتقدّم liveRevision.', code: 'acceptPulse() · clearCache()' },
      { path: ['livesync', 'screens', 'student'], en: 'Open screens reload (batched 400 ms): the student sees “class started” and joins the queue.', ar: 'الشاشات المفتوحة تتحدّث (تُجمع خلال 400 ملّي ثانية): الطالب يرى «بدأت الحصة» ويدخل الطابور.', code: 'LiveRefresh', out: true },
    ],
  },
];

export const UI = {
  brand: { en: 'Qurb', ar: 'قُرب' },
  tagline: { en: 'How it works — from input to output', ar: 'كيف يعمل — من المدخل إلى المخرج' },
  heroTitle: { en: 'Inside Qurb', ar: 'داخل قُرب' },
  heroBody: {
    en: 'A Quran-circle platform for six roles. Follow a request from a person\'s tap, through every layer, down to the data — and back out as a result.',
    ar: 'منصة حلقات تحفيظ لستة أدوار. تتبّع الطلب من لمسة الشخص، عبر كل طبقة، حتى البيانات، ثم رجوعه نتيجة.',
  },
  startTour: { en: 'Start the tour', ar: 'ابدأ الجولة' },
  playScenario: { en: 'Watch a scenario', ar: 'شاهد سيناريو' },
  tour: { en: 'Tour', ar: 'الجولة' },
  scenarios: { en: 'Scenarios', ar: 'السيناريوهات' },
  step: { en: 'Step', ar: 'خطوة' },
  output: { en: 'Output', ar: 'المخرج' },
  hint: { en: 'Drag to orbit · scroll or ← → to move · click any block', ar: 'اسحب للتدوير · مرّر أو استخدم الأسهم للتنقّل · اضغط على أي قطعة' },
  stats: [
    { n: '6', en: 'roles', ar: 'أدوار' },
    { n: '5', en: 'layers', ar: 'طبقات' },
    { n: '25', en: 'routers', ar: 'ملف روابط' },
    { n: '7', en: 'services', ar: 'خدمات' },
  ],
  close: { en: 'Close', ar: 'إغلاق' },
  file: { en: 'In code', ar: 'في الكود' },
  layer: { en: 'Layer', ar: 'الطبقة' },
};
