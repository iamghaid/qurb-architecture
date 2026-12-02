// All content lives here. The engine (main.js) never needs to change to add
// a station detail, a table or a scenario. Facts come from Qurb's code and
// production notes — see SPEC.md.

const L = (en, ar) => ({ en, ar });

// Spatial order on the path. "output" sits beside "people": the request goes
// out on the upper lane (people → data) and the answer returns on the lower
// lane (data → output).
export const ORDER = ['output', 'people', 'app', 'edge', 'server', 'data'];
export const LANE_GO = ['people', 'app', 'edge', 'server', 'data'];
export const LANE_BACK = ['data', 'server', 'edge', 'app', 'people', 'output'];

export const STATIONS = [
  {
    id: 'people', obj: 'people', color: 0xc9b28f, plaque: '6 roles',
    name: L('People', 'الناس'),
    title: L('Six roles, one app', 'ستة أدوار وتطبيق واحد'),
    body: L('Every request starts with a person. Each role opens the same app and sees only what belongs to them.',
      'كل طلب يبدأ من شخص. كل دور يفتح نفس التطبيق ويرى ما يخصّه فقط.'),
    points: L(['Student · Teacher · Volunteer', 'Mosque supervisor · Association', 'Visitors browse without an account'],
      ['طالب · معلم · متطوع', 'مشرف مسجد · مشرف الجمعية', 'الزائر يتصفّح بدون حساب']),
    details: [
      [L('Stored as', 'محفوظ في'), 'users.role'],
      [L('Values', 'القيم'), 'student · teacher · volunteer_teacher · mosque_supervisor · association_supervisor'],
      [L('Self sign-up', 'التسجيل الذاتي'), L('Students and volunteers only', 'الطالب والمتطوع فقط')],
      [L('Other accounts', 'باقي الحسابات'), L('Created by the association (POST /users)', 'ينشئها مشرف الجمعية (POST /users)')],
      [L('Visitor', 'الزائر'), L('No account: browse, map, mushaf, assistant', 'بلا حساب: يتصفّح ويرى الخريطة والمصحف ويسأل المساعد')],
    ],
  },
  {
    id: 'app', obj: 'phone', color: 0x8ba689, plaque: 'Flutter',
    name: L('The app', 'التطبيق'),
    title: L('Screens ask, the app carries', 'الشاشة تطلب والتطبيق ينقل'),
    body: L('One Flutter codebase runs on the web and Android. A single object, ApiClient, sends every request and attaches the sign-in token.',
      'كود Flutter واحد يعمل على الويب وأندرويد. كائن واحد اسمه ApiClient يرسل كل الطلبات ويرفق رمز الدخول.'),
    points: L(['Session remembers who is signed in', 'LiveSync checks for changes every 3 seconds', 'The app never touches the database'],
      ['Session يتذكّر من سجّل الدخول', 'LiveSync يسأل عن التغييرات كل 3 ثوانٍ', 'التطبيق لا يلمس قاعدة البيانات أبدًا']),
    details: [
      [L('Framework', 'الإطار'), 'Flutter 3.41.7 · Dart'],
      [L('Web', 'الويب'), 'qurb-halaqat.vercel.app'],
      [L('Android', 'أندرويد'), L('Signed APK built by GitHub Actions', 'APK موقّع يُبنى عبر GitHub Actions')],
      [L('Size', 'الحجم'), L('38 screen files · 15 model files', '38 ملف شاشات · 15 ملف نماذج')],
      ['ApiClient', L('Every request · 75 s timeout · caches reads until the pulse changes', 'كل الطلبات · مهلة 75 ث · يخزّن القراءة حتى يتغيّر النبض')],
      ['Session', L('Token in SharedPreferences: qurb_access_token', 'الرمز في SharedPreferences باسم qurb_access_token')],
      ['LiveSync', L('GET /pulse every 3 s', 'GET /pulse كل 3 ث')],
      ['NotificationCenter', L('Unread count every 45 s', 'عدد غير المقروء كل 45 ث')],
    ],
    helpers: [L('quran.com', 'quran.com'), L('OpenStreetMap', 'OpenStreetMap'), L('Google sign-in', 'دخول Google')],
  },
  {
    id: 'edge', obj: 'globe', color: 0xd9a45b, plaque: 'Vercel · HTTPS',
    name: L('The internet', 'الإنترنت'),
    title: L('A secure trip', 'رحلة آمنة'),
    body: L('The request travels encrypted over HTTPS. Vercel hosts the web app and forwards /api requests to the server on Render.',
      'الطلب ينتقل مشفّرًا عبر HTTPS. منصة Vercel تستضيف التطبيق وتمرّر طلبات ‎/api‎ إلى الخادم على Render.'),
    points: L(['Encrypted end to end', 'Each request carries a signed token (JWT)', 'New versions go live automatically'],
      ['مشفّر من البداية للنهاية', 'كل طلب يحمل رمزًا موقّعًا (JWT)', 'كل نسخة جديدة تُنشر تلقائيًا']),
    details: [
      [L('Protocol', 'البروتوكول'), 'HTTPS'],
      [L('Host', 'الاستضافة'), 'Vercel'],
      [L('Forwarding', 'التمرير'), '/api/*  →  Render'],
      [L('Direct route', 'الطريق المباشر'), L('Tried at start-up; used if it answers within 4 s', 'يُجرَّب عند الإقلاع، ويُستعمل إن ردّ خلال 4 ث')],
      [L('Measured time', 'الزمن المقاس'), L('Direct 110–450 ms · via Vercel 240–580 ms', 'مباشر 110–450 ms · عبر Vercel ‏240–580 ms')],
      [L('Identity', 'الهوية'), 'JWT · HS256 · 7 days · Authorization: Bearer'],
    ],
  },
  {
    id: 'server', obj: 'server', color: 0xc9b28f, plaque: 'Render · Frankfurt',
    name: L('The server', 'الخادم'),
    title: L('Check first, then act', 'يتحقق أولًا ثم ينفّذ'),
    body: L('A FastAPI service on Render. It checks who you are and whether you may do this, for this exact halaqa or student. Only then does it run Qurb\'s logic.',
      'خدمة FastAPI على Render. تتحقق من هويتك، وهل يحق لك هذا الطلب، لهذه الحلقة أو هذا الطالب تحديدًا. بعدها فقط تنفّذ.'),
    points: L(['Passwords are stored encrypted (bcrypt)', 'Permissions live in one place', 'Builds revision plans, finds substitutes'],
      ['كلمات المرور محفوظة مشفّرة (bcrypt)', 'الصلاحيات مكتوبة في مكان واحد', 'يبني خطط المراجعة ويجد البديل']),
    details: [
      [L('Host', 'المستضيف'), L('Render · web service qurb-backend', 'Render · خدمة qurb-backend')],
      [L('Region', 'المنطقة'), 'Frankfurt'],
      [L('Plan', 'الخطة'), L('Free · sleeps after 15 min idle', 'مجانية · تنام بعد 15 دقيقة بلا طلبات')],
      [L('Kept awake', 'إبقاؤها صاحية'), L('GitHub Actions ping every 5 min', 'GitHub Actions يطلبها كل 5 دقائق')],
      [L('Stack', 'التقنية'), 'Python 3.11 · FastAPI · uvicorn · SQLAlchemy'],
      [L('Endpoints', 'الروابط'), L('25 router files · 167 endpoints', '25 ملف روابط · 167 رابطًا')],
      [L('Every request', 'مسار كل طلب'), 'CORS → Pulse → GZip → Router → Guards → Logic → DB'],
      [L('Guards', 'الحراس'), 'get_current_user · require_roles · scope.py'],
      [L('Deploy', 'النشر'), L('Automatic on every merge to master', 'تلقائي مع كل دمج في master')],
    ],
    helpers: [L('Gmail', 'Gmail'), L('Gemini AI', 'Gemini'), L('Push alerts', 'الإشعارات')],
  },
  {
    id: 'data', obj: 'database', color: 0x6b4f3a, plaque: 'Supabase · PostgreSQL',
    name: L('The data', 'البيانات'),
    title: L('One source of truth', 'مصدر واحد للحقيقة'),
    body: L('Everything lives in one PostgreSQL database on Supabase: 33 tables in 8 groups. PostGIS measures real distances on the map.',
      'كل البيانات في قاعدة PostgreSQL واحدة على Supabase: 33 جدولًا في 8 مجموعات. وإضافة PostGIS تحسب المسافات الحقيقية على الخريطة.'),
    points: L(['Accounts, mosques, halaqat, sessions', 'Every mistake saved on its exact word', 'Only the server can reach it'],
      ['الحسابات والمساجد والحلقات والجلسات', 'كل خطأ محفوظ على كلمته بالضبط', 'لا يصل إليها إلا الخادم']),
    details: [
      [L('Host', 'المستضيف'), 'Supabase'],
      [L('Engine', 'المحرك'), 'PostgreSQL 17.6 + PostGIS'],
      [L('Region', 'المنطقة'), 'Frankfurt'],
      [L('Size', 'الحجم'), L('33 tables in 8 groups', '33 جدولًا في 8 مجموعات')],
      [L('Changes', 'التعديلات'), L('37 ordered Alembic migrations', '37 تعديلًا مرتّبًا بـ Alembic')],
      [L('Locations', 'المواقع'), 'geography(Point, 4326)'],
      [L('Files', 'الملفات'), L('Supabase Storage (volunteer certificates)', 'Supabase Storage (شهادات المتطوعين)')],
      [L('Access', 'الوصول'), L('Only the server holds DATABASE_URL', 'الخادم وحده يملك DATABASE_URL')],
    ],
    tables: true,
  },
  {
    id: 'output', obj: 'mushaf', color: 0x8ba689, plaque: 'Live · Push',
    name: L('The result', 'النتيجة'),
    title: L('Back to the person, live', 'ترجع للشخص لحظيًا'),
    body: L('The answer comes back on the lower lane. Every open screen updates within seconds, no refresh needed.',
      'الجواب يرجع على الخط السفلي، وكل شاشة مفتوحة تتحدّث خلال ثوانٍ بدون تحديث يدوي.'),
    points: L(['Mistakes marked on the student\'s mushaf', 'A weekly revision plan', 'A volunteer covering an absent teacher'],
      ['الأخطاء معلّمة على مصحف الطالب', 'خطة مراجعة أسبوعية', 'متطوع يغطّي غياب المعلم']),
    details: [
      [L('Answer', 'الرد'), 'JSON → Model.fromJson → screen'],
      [L('Live update', 'التحديث اللحظي'), L('Pulse changes → open screens reload within 3 s', 'النبض يتغيّر ← الشاشات المفتوحة تتحدّث خلال 3 ث')],
      [L('Alerts', 'التنبيهات'), L('A row in notifications → FCM (Android) / Web Push (browser)', 'صف في notifications ← FCM لأندرويد و Web Push للمتصفح')],
      [L('Bell', 'الجرس'), L('Unread count every 45 s', 'عدد غير المقروء كل 45 ث')],
    ],
  },
];

// ─── The database: 33 tables in 8 groups ───────────────────────────────
// Column markers: "PK", "→ table" (foreign key), "GEO" (PostGIS geography).
export const TABLE_GROUPS = [
  {
    id: 'g-accounts', color: 0xc9b28f, name: L('Accounts & roles', 'الحسابات والأدوار'),
    tables: [
      { name: 'users', desc: L('One row per person who can sign in', 'صف لكل شخص يسجّل الدخول'), cols: ['id PK', 'full_name', 'phone', 'email', 'email_verified', 'password_hash', 'gender', 'role', 'is_active', 'created_at'] },
      { name: 'students', desc: L('Student profile and review quota', 'ملف الطالب ونصاب مراجعته'), cols: ['id PK', 'user_id → users', 'full_name', 'birthdate', 'gender', 'memorization_level', 'review_quota_unit', 'review_quota_amount', 'registration_suspended'] },
      { name: 'teachers', desc: L('Teacher profile', 'ملف المعلم'), cols: ['user_id PK → users', 'association_id → associations', 'ijazah_details', 'is_certified'] },
      { name: 'volunteer_teachers', desc: L('Volunteer profile with location', 'ملف المتطوع وموقعه'), cols: ['user_id PK → users', 'is_certified', 'is_available', 'location GEO', 'national_id', 'memorized_juz'] },
      { name: 'supervisors', desc: L('Supervisor profile and scope', 'ملف المشرف ونطاقه'), cols: ['user_id PK → users', 'association_id → associations', 'mosque_id → mosques', 'qualification', 'office_region'] },
      { name: 'volunteer_certificates', desc: L('Volunteer certificates (files in Storage)', 'شهادات المتطوع (الملفات في Storage)'), cols: ['id PK', 'volunteer_id → volunteer_teachers', 'title', 'issuer', 'year', 'file_path'] },
    ],
  },
  {
    id: 'g-places', color: 0x8ba689, name: L('Mosques & halaqat', 'المساجد والحلقات'),
    tables: [
      { name: 'associations', desc: L('The association', 'الجمعية'), cols: ['id PK', 'name', 'region', 'contact_phone'] },
      { name: 'mosques', desc: L('Mosques with their map location', 'المساجد بموقعها على الخريطة'), cols: ['id PK', 'name', 'office_region', 'location GEO', 'latitude', 'longitude', 'gender', 'neighborhood', 'association_id → associations'], more: 13 },
      { name: 'halaqat', desc: L('Halaqat: schedule, seats, teacher', 'الحلقات: الموعد والمقاعد والمعلم'), cols: ['id PK', 'mosque_id → mosques', 'teacher_id → teachers', 'name', 'location GEO', 'gender', 'capacity', 'schedule_days', 'start_time', 'status'], more: 20 },
      { name: 'mosque_teachers', desc: L('Which teachers serve which mosque', 'أي معلم يخدم أي مسجد'), cols: ['id PK', 'mosque_id → mosques', 'teacher_id → teachers', 'assigned_by → users'] },
    ],
  },
  {
    id: 'g-membership', color: 0xd9a45b, name: L('Membership', 'العضوية'),
    tables: [
      { name: 'enrollments', desc: L('A student\'s request / seat in a halaqa', 'طلب الطالب أو مقعده في حلقة'), cols: ['id PK', 'student_id → students', 'halaqa_id → halaqat', 'status', 'requested_at', 'decided_at', 'decided_by → users', 'daily_memorization'] },
      { name: 'transfer_requests', desc: L('Moving between halaqat', 'النقل بين الحلقات'), cols: ['id PK', 'student_id → students', 'from_halaqa_id → halaqat', 'to_halaqa_id → halaqat', 'status', 'decided_by → users'] },
    ],
  },
  {
    id: 'g-teaching', color: 0xa1544a, name: L('Teaching', 'التعليم'),
    tables: [
      { name: 'sessions', desc: L('One class of a halaqa on a date', 'حصة حلقة في تاريخ'), cols: ['id PK', 'halaqa_id → halaqat', 'teacher_id → teachers', 'substitute_volunteer_id → volunteer_teachers', 'session_date', 'session_type', 'started_at', 'ended_at'] },
      { name: 'attendance', desc: L('Who came to which session', 'من حضر أي حصة'), cols: ['id PK', 'session_id → sessions', 'student_id → students', 'status', 'present', 'absence_reason'] },
      { name: 'error_logs', desc: L('Each recitation mistake, on its word', 'كل خطأ تسميع على كلمته'), cols: ['id PK', 'session_id → sessions', 'student_id → students', 'category', 'surah', 'ayah_range', 'word_key', 'notes', 'corrected_at', 'created_at'] },
      { name: 'recitation_queue', desc: L('Who recites next in class', 'من يسمّع بعد قليل'), cols: ['id PK', 'session_id → sessions', 'student_id → students', 'status', 'position', 'joined_at'] },
      { name: 'reading_sessions', desc: L('Personal reading in the mushaf', 'القراءة الفردية في المصحف'), cols: ['id PK', 'student_id → students', 'page_number', 'started_at', 'completed_at'] },
    ],
  },
  {
    id: 'g-review', color: 0x8ba689, name: L('Memorization & review', 'الحفظ والمراجعة'),
    tables: [
      { name: 'revision_plans', desc: L('Weekly plans built from mistakes', 'الخطط الأسبوعية المبنية من الأخطاء'), cols: ['id PK', 'student_id → students', 'week_start_date', 'plan_details', 'generated_at'] },
      { name: 'memorized_surahs', desc: L('What the student has memorized, in review order', 'ما حفظه الطالب بترتيب مراجعته'), cols: ['id PK', 'student_id → students', 'surah', 'queue_position', 'status', 'last_reviewed_at', 'approved_by → users'] },
      { name: 'review_assignments', desc: L('Review tasks from the teacher', 'مهام المراجعة من المعلم'), cols: ['id PK', 'student_id → students', 'surah', 'note', 'created_by → users', 'completed_at'] },
    ],
  },
  {
    id: 'g-absence', color: 0xd9a45b, name: L('Absence & cover', 'الغياب والاستبدال'),
    tables: [
      { name: 'absence_requests', desc: L('A teacher\'s absence and the decision', 'غياب المعلم وقرار المشرف'), cols: ['id PK', 'teacher_id → teachers', 'halaqa_id → halaqat', 'start_date', 'end_date', 'reason', 'status', 'decided_by → users'] },
      { name: 'volunteer_interests', desc: L('Volunteers who raised a hand', 'المتطوعون المهتمون'), cols: ['id PK', 'absence_request_id → absence_requests', 'volunteer_id → volunteer_teachers', 'created_at'] },
      { name: 'volunteer_assignments', desc: L('Who covers, from when to when', 'من يغطّي ومن متى إلى متى'), cols: ['id PK', 'volunteer_id → volunteer_teachers', 'halaqa_id → halaqat', 'absence_request_id → absence_requests', 'start_at', 'end_at', 'status', 'assigned_by → users'] },
      { name: 'substitution_requests', desc: L('Older automatic queue (read-only now)', 'الطابور الآلي القديم (للقراءة الآن)'), cols: ['id PK', 'session_id → sessions', 'absent_teacher_id → teachers', 'status'] },
      { name: 'substitution_offers', desc: L('Offers in the older queue', 'عروض الطابور القديم'), cols: ['id PK', 'request_id → substitution_requests', 'volunteer_id', 'distance_km', 'status'] },
    ],
  },
  {
    id: 'g-comms', color: 0xc9b28f, name: L('Communication', 'التواصل'),
    tables: [
      { name: 'conversations', desc: L('A private chat between two people', 'محادثة خاصة بين شخصين'), cols: ['id PK', 'user_a_id → users', 'user_b_id → users', 'last_message_at'] },
      { name: 'chat_messages', desc: L('Messages in a conversation', 'رسائل المحادثة'), cols: ['id PK', 'conversation_id → conversations', 'sender_id → users', 'content', 'created_at', 'read_at'] },
      { name: 'notifications', desc: L('Alerts shown on the bell', 'التنبيهات على الجرس'), cols: ['id PK', 'user_id → users', 'type', 'content', 'is_read', 'pushed_at'] },
      { name: 'announcements', desc: L('Mosque or halaqa announcements', 'إعلانات المسجد أو الحلقة'), cols: ['id PK', 'mosque_id → mosques', 'halaqa_id → halaqat', 'author_id → users', 'content', 'audience'] },
      { name: 'device_tokens', desc: L('Android devices for push', 'أجهزة أندرويد للإشعارات'), cols: ['id PK', 'user_id → users', 'token', 'platform', 'last_seen_at'] },
      { name: 'web_push_subscriptions', desc: L('Browsers for push', 'المتصفحات للإشعارات'), cols: ['id PK', 'user_id → users', 'endpoint', 'p256dh', 'auth'] },
    ],
  },
  {
    id: 'g-security', color: 0xa7a097, name: L('Security & audit', 'الأمان والسجل'),
    tables: [
      { name: 'email_codes', desc: L('6-digit email codes (stored hashed)', 'رموز البريد من 6 أرقام (محفوظة مشفّرة)'), cols: ['id PK', 'user_id → users', 'email', 'purpose', 'code_hash', 'attempts', 'expires_at', 'used_at'] },
      { name: 'audit_logs', desc: L('Who changed what, and when', 'من غيّر ماذا ومتى'), cols: ['id PK', 'actor_id → users', 'action', 'entity_type', 'entity_id', 'before', 'after', 'created_at'] },
    ],
  },
];

// ─── Scenarios ───────────────────────────────────────────────────────────
// lane: 'go' = request (upper lane) · 'back' = answer (lower lane)
// data.kind: ui | http | header | check | sql | json | push
// table: shown as a badge above the database while the step plays
// helper: lights up one of the station's outside services
export const REQUESTS = [
  {
    id: 'login', color: 0xc9b28f,
    name: L('Sign in', 'تسجيل الدخول'),
    steps: [
      { at: 'people', lane: 'go', role: 'student', ...L('A student types their phone (or email) and password.', 'الطالب يكتب جواله أو بريده وكلمة المرور.'), data: { kind: 'ui', code: 'LoginScreen → Session.signIn()' } },
      { at: 'app', lane: 'go', ...L('ApiClient sends the sign-in request.', 'ApiClient يرسل طلب الدخول.'), data: { kind: 'http', code: 'POST /auth/login\n{ "phone": "0597740001", "password": "••••••••" }' } },
      { at: 'edge', lane: 'go', ...L('Encrypted over HTTPS, through Vercel to Render.', 'مشفّر عبر HTTPS، من Vercel إلى Render.'), data: { kind: 'header', code: 'https://qurb-halaqat.vercel.app/api/auth/login\n→ qurb-backend (Render · Frankfurt)' } },
      { at: 'server', lane: 'go', ...L('auth.py looks the account up.', 'auth.py يبحث عن الحساب.'), data: { kind: 'check', code: 'routers/auth.py → login()' } },
      { at: 'data', lane: 'go', ...L('One read from users.', 'قراءة واحدة من جدول users.'), table: { name: 'users', op: 'SELECT', cols: ['phone', 'password_hash', 'role', 'is_active'] }, data: { kind: 'sql', code: 'SELECT id, password_hash, role, is_active\nFROM users WHERE phone = \'0597740001\'' } },
      { at: 'server', lane: 'back', ...L('Password checked with bcrypt; a JWT is signed for 7 days.', 'تُقارن كلمة المرور بـ bcrypt، ويُوقَّع رمز JWT لأسبوع.'), data: { kind: 'check', code: 'verify_password(…)  ✓\ncreate_access_token(sub=42, role="student")' } },
      { at: 'app', lane: 'back', ...L('The token arrives and is saved on the device.', 'الرمز يصل ويُحفظ على الجهاز.'), data: { kind: 'json', code: '200 OK\n{ "access_token": "eyJhbGciOiJIUzI1NiJ9…",\n  "token_type": "bearer", "user": { "role": "student" } }' } },
      { at: 'output', lane: 'back', ...L('The student\'s tabs open.', 'تفتح تبويبات الطالب.'), out: true, data: { kind: 'ui', code: '_Shell → _tabsFor()' } },
    ],
  },
  {
    id: 'register', color: 0xa7a097,
    name: L('New account + email', 'حساب جديد وتأكيد البريد'),
    steps: [
      { at: 'people', lane: 'go', role: 'visitor', ...L('A visitor fills the two-step sign-up form.', 'زائر يعبّئ نموذج التسجيل بخطوتين.'), data: { kind: 'ui', code: 'RegisterScreen → Session.register()' } },
      { at: 'app', lane: 'go', ...L('The new account is sent.', 'يُرسل الحساب الجديد.'), data: { kind: 'http', code: 'POST /auth/register\n{ "full_name": "…", "phone": "05…", "email": "…@gmail.com",\n  "password": "••••••••", "gender": "female", "role": "student" }' } },
      { at: 'server', lane: 'go', ...L('Only student or volunteer is accepted; the password is hashed.', 'يُقبل دور الطالب أو المتطوع فقط، وتُشفّر كلمة المرور.'), data: { kind: 'check', code: 'role in SELF_SERVICE_ROLES  ✓\nhash_password() → bcrypt' } },
      { at: 'data', lane: 'go', ...L('Two rows: the account and the student profile.', 'صفّان: الحساب وملف الطالب.'), table: { name: 'users', op: 'INSERT', cols: ['full_name', 'phone', 'email', 'password_hash', 'role'] }, data: { kind: 'sql', code: 'INSERT INTO users (full_name, phone, email, password_hash, role)\nINSERT INTO students (user_id, full_name, gender)' } },
      { at: 'data', lane: 'go', ...L('A 6-digit code is stored — hashed, with an expiry.', 'يُحفظ رمز من 6 أرقام، مشفّرًا وله مهلة.'), table: { name: 'email_codes', op: 'INSERT', cols: ['user_id', 'purpose', 'code_hash', 'expires_at'] }, data: { kind: 'sql', code: 'INSERT INTO email_codes (user_id, purpose, code_hash, expires_at)\nVALUES (57, \'verify\', \'$2b$12…\', now() + …)' } },
      { at: 'server', lane: 'back', helper: 'Gmail', ...L('Render blocks SMTP, so a Google Apps Script picks the message up and sends it from Gmail.', 'Render يحجب SMTP، فيسحب Google Apps Script الرسالة ويرسلها من Gmail.'), data: { kind: 'push', code: 'GET /auth/mail-relay/{token}  ← Apps Script\n→ Gmail → inbox' } },
      { at: 'output', lane: 'back', ...L('Until the code is entered, only the email gate opens. Then the account is verified.', 'حتى يُدخل الرمز لا تفتح إلا شاشة تأكيد البريد، ثم يتأكد الحساب.'), out: true, data: { kind: 'ui', code: 'POST /auth/me/email/verify { "code": "483920" }\nUPDATE users SET email_verified = true' } },
    ],
  },
  {
    id: 'join', color: 0x8ba689,
    name: L('Join a halaqa', 'الانضمام لحلقة'),
    steps: [
      { at: 'people', lane: 'go', role: 'student', ...L('A student opens the map near home.', 'طالب يفتح الخريطة قرب بيته.'), data: { kind: 'ui', code: 'HalaqatScreen · LocationService' } },
      { at: 'app', lane: 'go', helper: 'OpenStreetMap', ...L('The app asks for halaqat near this point.', 'التطبيق يطلب الحلقات القريبة من هذه النقطة.'), data: { kind: 'http', code: 'GET /halaqat/nearby?lat=21.54&lng=39.17&radius_km=3' } },
      { at: 'server', lane: 'go', ...L('No paid map service: the distance is computed inside the database.', 'بلا خدمة خرائط مدفوعة: المسافة تُحسب داخل القاعدة.'), data: { kind: 'check', code: 'routers/halaqat.py → nearby_halaqat()' } },
      { at: 'data', lane: 'go', ...L('PostGIS keeps halaqat within 3 km and sorts them by real distance.', 'PostGIS تُبقي الحلقات ضمن 3 كم وترتّبها بالمسافة الحقيقية.'), table: { name: 'halaqat', op: 'SELECT', cols: ['name', 'location', 'gender', 'capacity', 'schedule_days'] }, data: { kind: 'sql', code: 'SELECT … FROM halaqat\nWHERE ST_DWithin(location, POINT(39.17 21.54), 3000)\nORDER BY ST_Distance(location, POINT(39.17 21.54))' } },
      { at: 'app', lane: 'back', ...L('Halaqat return as JSON and become pins on the map.', 'الحلقات ترجع JSON وتصير دبابيس على الخريطة.'), data: { kind: 'json', code: '200 OK\n[ { "id": 7, "name": "حلقة النور", "distance_km": 1.2, … }, … ]' } },
      { at: 'app', lane: 'go', ...L('The student taps «Request to join».', 'الطالب يضغط «طلب الانضمام».'), data: { kind: 'http', code: 'POST /enrollments\n{ "student_id": 18, "halaqa_id": 7 }' } },
      { at: 'data', lane: 'go', ...L('Guards check gender fit and seats, then a pending request is saved.', 'الحراس يتحققون من المناسبة والمقاعد، ثم يُحفظ طلب «ينتظر».'), table: { name: 'enrollments', op: 'INSERT', cols: ['student_id', 'halaqa_id', 'status'] }, data: { kind: 'sql', code: 'INSERT INTO enrollments (student_id, halaqa_id, status)\nVALUES (18, 7, \'pending\')' } },
      { at: 'data', lane: 'go', ...L('The mosque supervisor approves it.', 'مشرف المسجد يوافق عليه.'), table: { name: 'enrollments', op: 'UPDATE', cols: ['status', 'decided_by', 'decided_at'] }, data: { kind: 'sql', code: 'PATCH /enrollments/53 { "status": "approved" }\nUPDATE enrollments SET status = \'approved\', decided_by = 9' } },
      { at: 'output', lane: 'back', ...L('The pulse changes; the student\'s home shows the halaqa and teacher within seconds.', 'النبض يتغيّر، ورئيسية الطالب تُظهر الحلقة والمعلم خلال ثوانٍ.'), out: true, data: { kind: 'json', code: 'GET /pulse → { "v": 1764585012345 }\nGET /me/home → { "halaqa": "حلقة النور", … }' } },
    ],
  },
  {
    id: 'session', color: 0xd9a45b,
    name: L('Start class + attendance', 'بدء الجلسة والحضور'),
    steps: [
      { at: 'people', lane: 'go', role: 'teacher', ...L('The teacher chooses «new memorization» and starts.', 'المعلم يختار «حفظ جديد» ويبدأ.'), data: { kind: 'ui', code: 'TeacherHomeScreen → «ابدأ الجلسة»' } },
      { at: 'app', lane: 'go', ...L('Two calls: create today\'s session, then start it.', 'طلبان: إنشاء جلسة اليوم ثم بدؤها.'), data: { kind: 'http', code: 'POST /sessions\n{ "halaqa_id": 7, "session_date": "2026-12-01", "session_type": "new_memorization" }\nPOST /sessions/91/start' } },
      { at: 'server', lane: 'go', ...L('Only this halaqa\'s teacher (or its supervisor) may open it.', 'لا يفتحها إلا معلم الحلقة أو مشرفها.'), data: { kind: 'check', code: 'require_roles(teacher, …)\nensure_teaches(user, halaqa_id=7)' } },
      { at: 'data', lane: 'go', ...L('The session row gets its start time.', 'صف الجلسة يأخذ وقت البدء.'), table: { name: 'sessions', op: 'INSERT', cols: ['halaqa_id', 'teacher_id', 'session_date', 'session_type', 'started_at'] }, data: { kind: 'sql', code: 'INSERT INTO sessions (halaqa_id, teacher_id, session_date, session_type, started_at)' } },
      { at: 'output', lane: 'back', ...L('Students get «class started» and can join the recitation queue.', 'الطلاب يصلهم «بدأت الحصة» ويدخلون طابور التسميع.'), out: true, data: { kind: 'push', code: 'Web Push → «بدأت الحصة»\nPOST /sessions/91/queue/join' } },
      { at: 'app', lane: 'go', ...L('The teacher saves attendance for everyone at once.', 'المعلم يحفظ حضور الجميع دفعة واحدة.'), data: { kind: 'http', code: 'PUT /sessions/91/attendance\n[ { "student_id": 18, "status": "present" },\n  { "student_id": 21, "status": "late" }, … ]' } },
      { at: 'data', lane: 'go', ...L('One attendance row per student.', 'صف حضور لكل طالب.'), table: { name: 'attendance', op: 'INSERT', cols: ['session_id', 'student_id', 'status', 'present'] }, data: { kind: 'sql', code: 'INSERT INTO attendance (session_id, student_id, status, present)\nVALUES (91, 18, \'present\', true), (91, 21, \'late\', true), …' } },
      { at: 'output', lane: 'back', ...L('Attendance bars update for students and on the supervisor\'s board.', 'أشرطة الحضور تتحدّث عند الطلاب وفي لوحة المشرف.'), out: true, data: { kind: 'json', code: 'GET /pulse → changed\nGET /mosques/3/dashboard → { "sessions_running": 1, … }' } },
    ],
  },
  {
    id: 'mistake', color: 0xa1544a,
    name: L('Mistake → revision plan', 'خطأ ← خطة مراجعة'),
    steps: [
      { at: 'people', lane: 'go', role: 'teacher', ...L('In class, the teacher hears a tajweed mistake.', 'في الحلقة، يسمع المعلم خطأ تجويد.'), data: { kind: 'ui', code: 'MushafScreen → tap word → «تجويد»' } },
      { at: 'app', lane: 'go', helper: 'quran.com', ...L('The mistake is sent with its exact word: surah · ayah · word.', 'الخطأ يُرسل مع كلمته بالضبط: سورة · آية · كلمة.'), data: { kind: 'http', code: 'POST /sessions/91/errors\n{ "student_id": 18, "category": "tajweed",\n  "surah": "الملك", "ayah_range": "3", "word_key": "67:3:5" }' } },
      { at: 'edge', lane: 'go', ...L('The token travels with it.', 'الرمز يسافر معه.'), data: { kind: 'header', code: 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9…' } },
      { at: 'server', lane: 'go', ...L('Is he running this session? If not: 403.', 'هل هو صاحب هذه الجلسة؟ إن لم يكن: 403.'), data: { kind: 'check', code: 'scope.ensure_can_write_session(user, session)  ✓' } },
      { at: 'data', lane: 'go', ...L('Saved on the word itself.', 'يُحفظ على الكلمة نفسها.'), table: { name: 'error_logs', op: 'INSERT', cols: ['session_id', 'student_id', 'category', 'surah', 'word_key'] }, data: { kind: 'sql', code: 'INSERT INTO error_logs (session_id, student_id, category, surah, ayah_range, word_key)\nVALUES (91, 18, \'tajweed\', \'الملك\', \'3\', \'67:3:5\')' } },
      { at: 'data', lane: 'go', ...L('The plan reads the last 7 days of mistakes.', 'الخطة تقرأ أخطاء آخر 7 أيام.'), table: { name: 'error_logs', op: 'SELECT', cols: ['surah', 'category', 'ayah_range', 'word_key'] }, data: { kind: 'sql', code: 'SELECT surah, category, ayah_range, word_key FROM error_logs\nWHERE student_id = 18 AND created_at >= now() - interval \'7 days\'' } },
      { at: 'server', lane: 'back', helper: 'Gemini AI', ...L('Grouped by (surah, type); repeated twice or more become plan items. Gemini adds advice if enabled.', 'تُجمّع حسب (السورة، النوع)، وما تكرّر مرتين فأكثر يصير بندًا. Gemini يضيف نصيحة إن كان مفعّلًا.'), data: { kind: 'check', code: 'revision._build(student, window_days=7)\nai.revision_advice(items)' } },
      { at: 'output', lane: 'back', ...L('The student sees the word marked on their mushaf and this week\'s plan.', 'الطالب يرى الكلمة معلّمة على مصحفه وخطة الأسبوع.'), out: true, data: { kind: 'json', code: '{ "items": [ { "surah": "الملك", "category": "tajweed",\n  "ayah_range": "3-7", "error_count": 3, "word_keys": ["67:3:5"] } ] }' } },
    ],
  },
  {
    id: 'absence', color: 0xd9a45b,
    name: L('Teacher absent → volunteer', 'غياب المعلم ← متطوع'),
    steps: [
      { at: 'people', lane: 'go', role: 'teacher', ...L('A teacher can\'t come for three days.', 'معلم لن يحضر ثلاثة أيام.'), data: { kind: 'ui', code: '«لن تحضر جلسة؟» → TeacherAbsenceScreen' } },
      { at: 'app', lane: 'go', ...L('He files the absence.', 'يرفع طلب الغياب.'), data: { kind: 'http', code: 'POST /absence-requests\n{ "halaqa_id": 7, "start_date": "2026-12-06",\n  "end_date": "2026-12-08", "reason": "سفر" }' } },
      { at: 'data', lane: 'go', ...L('Saved as «pending» for the mosque supervisor.', 'يُحفظ «بانتظار» قرار مشرف المسجد.'), table: { name: 'absence_requests', op: 'INSERT', cols: ['teacher_id', 'halaqa_id', 'start_date', 'end_date', 'status'] }, data: { kind: 'sql', code: 'INSERT INTO absence_requests (teacher_id, halaqa_id, start_date, end_date, status)\nVALUES (12, 7, \'2026-12-06\', \'2026-12-08\', \'pending\')' } },
      { at: 'output', lane: 'back', ...L('The mosque supervisor sees it on the Requests tab within seconds.', 'مشرف المسجد يراه في تبويب «الطلبات» خلال ثوانٍ.'), data: { kind: 'json', code: 'GET /pulse → changed\nGET /absence-requests → [ { "id": 14, "status": "pending" } ]' } },
      { at: 'app', lane: 'go', ...L('The supervisor decides a substitute is needed.', 'المشرف يقرّر أن الحلقة تحتاج بديلًا.'), data: { kind: 'http', code: 'PATCH /absence-requests/14/decision\n{ "needs_substitute": true }   → status = open\nGET /absence-requests/14/candidates' } },
      { at: 'data', lane: 'go', ...L('Candidates: certified volunteers who fit the halaqa — interested first, then nearest.', 'المرشحون: المتطوعون المعتمدون المناسبون، المهتمون أولًا ثم الأقرب.'), table: { name: 'volunteer_teachers', op: 'SELECT', cols: ['is_certified', 'is_available', 'location'] }, data: { kind: 'sql', code: 'SELECT … FROM volunteer_teachers\nWHERE is_certified\nORDER BY interested DESC, ST_Distance(location, halaqa.location)' } },
      { at: 'data', lane: 'go', ...L('One assignment at a time is sent.', 'يُرسل تكليف واحد في كل مرة.'), table: { name: 'volunteer_assignments', op: 'INSERT', cols: ['volunteer_id', 'halaqa_id', 'start_at', 'end_at', 'status'] }, data: { kind: 'sql', code: 'POST /absence-requests/14/assign { "volunteer_id": 33 }\nINSERT INTO volunteer_assignments (…, status) VALUES (…, \'proposed\')' } },
      { at: 'server', lane: 'back', helper: 'Push alerts', ...L('A push alert goes to that volunteer.', 'يخرج إشعار لهذا المتطوع.'), data: { kind: 'push', code: 'push_now()  → FCM / Web Push\n«تكليف تغطية: حلقة النور، 6–8 ديسمبر»' } },
      { at: 'output', lane: 'back', ...L('The volunteer accepts. For those three days only, they have teacher rights in this halaqa — then access ends by itself.', 'المتطوع يقبل. في هذه الأيام الثلاثة فقط يملك صلاحيات المعلم في هذه الحلقة، ثم ينتهي وصوله تلقائيًا.'), out: true, data: { kind: 'check', code: 'POST /assignments/27/respond { "accept": true }\ndeps.active_assignment_halaqa_ids(user) → [7] until 2026-12-08' } },
    ],
  },
  {
    id: 'chat', color: 0x8ba689,
    name: L('Message + live update', 'رسالة وتحديث لحظي'),
    steps: [
      { at: 'people', lane: 'go', role: 'student', ...L('A student writes to her teacher.', 'طالبة تكتب لمعلمتها.'), data: { kind: 'ui', code: 'ChatThreadScreen → send' } },
      { at: 'app', lane: 'go', ...L('The message is sent.', 'تُرسل الرسالة.'), data: { kind: 'http', code: 'POST /chat/with/12/messages\n{ "content": "السلام عليكم، هل الحلقة غدًا؟" }' } },
      { at: 'server', lane: 'go', ...L('Allowed only if the teacher is in her contacts right now (same halaqa).', 'يُسمح فقط إن كانت المعلمة ضمن من تراسلهم الآن (نفس الحلقة).'), data: { kind: 'check', code: 'to_user_id in chat_contacts(sender)  ✓' } },
      { at: 'data', lane: 'go', ...L('The message is stored; the first unread one also creates an alert.', 'تُحفظ الرسالة، وأول رسالة غير مقروءة تنشئ تنبيهًا.'), table: { name: 'chat_messages', op: 'INSERT', cols: ['conversation_id', 'sender_id', 'content'] }, data: { kind: 'sql', code: 'INSERT INTO chat_messages (conversation_id, sender_id, content)\nINSERT INTO notifications (user_id, type, content)' } },
      { at: 'server', lane: 'back', helper: 'Push alerts', ...L('A successful write bumps the pulse, and a push goes out.', 'الكتابة الناجحة ترفع النبض، ويخرج إشعار.'), data: { kind: 'check', code: 'push_now()     # background, right after saving\npulse.bump()   # in memory, no database' } },
      { at: 'output', lane: 'back', ...L('Within 3 seconds the teacher\'s LiveSync sees the new pulse: the chat and the bell update.', 'خلال 3 ثوانٍ يرى LiveSync عند المعلمة النبض الجديد: المحادثة والجرس يتحدّثان.'), out: true, data: { kind: 'json', code: 'GET /pulse → { "v": 1764585012345 }  (changed)\nGET /chat/conversations → unread: 1' } },
    ],
  },
];

export const KIND = {
  ui: L('On screen', 'على الشاشة'),
  http: L('Request', 'الطلب'),
  header: L('On the wire', 'في الطريق'),
  check: L('On the server', 'في الخادم'),
  sql: L('In the database', 'في القاعدة'),
  json: L('Answer', 'الرد'),
  push: L('Delivered', 'التوصيل'),
};

export const UI = {
  brand: L('Qurb', 'قُرب'),
  tagline: L('How it works', 'كيف يعمل'),
  heroTitle: L('How does Qurb work?', 'كيف يعمل قُرب؟'),
  heroBody: L('A request leaves on the upper lane and the answer returns on the lower one. Follow it from a person\'s tap to a table in the database — and back.',
    'الطلب يذهب على الخط العلوي، والرد يرجع على الخط السفلي. تابعه من لمسة الشخص حتى جدول في قاعدة البيانات، ثم رجوعه.'),
  start: L('Start', 'ابدأ'),
  watch: L('Watch a request', 'شاهد طلبًا يمشي'),
  next: L('Next', 'التالي'),
  back: L('Back', 'السابق'),
  result: L('Result', 'النتيجة'),
  overview: L('Overview', 'نظرة'),
  details: L('Details', 'التفاصيل'),
  openTables: L('Open the data map · 33 tables', 'افتح خريطة البيانات · 33 جدولًا'),
  dataMap: L('Data map', 'خريطة البيانات'),
  dataMapSub: L('Supabase · PostgreSQL 17.6 + PostGIS · 33 tables in 8 groups', 'Supabase · PostgreSQL 17.6 + PostGIS · ‏33 جدولًا في 8 مجموعات'),
  search: L('Search a table or column…', 'ابحث عن جدول أو عمود…'),
  legend: L('PK primary key · → links to another table · GEO map location', 'PK مفتاح أساسي · → يرتبط بجدول آخر · GEO موقع على الخريطة'),
  more: L('more columns', 'أعمدة أخرى'),
  close: L('Close', 'إغلاق'),
  laneGo: L('Request', 'الطلب'),
  laneBack: L('Answer', 'الرد'),
  noMatch: L('No table or column matches.', 'لا جدول ولا عمود يطابق.'),
  stepOf: L('Step', 'خطوة'),
};

// ─── v4: outside services as fixed mini-stations ─────────────────────────
// `match` is the name a scenario step uses in its `helper` field.
export const SERVICES = [
  { id: 'quran', parent: 'app', icon: 'book', color: 0x8ba689, match: 'quran.com', name: L('quran.com', 'quran.com'), note: L('Mushaf pages + King Fahd Complex fonts', 'صفحات المصحف وخطوط المجمع') },
  { id: 'osm', parent: 'app', icon: 'map', color: 0xc9b28f, match: 'OpenStreetMap', name: L('OpenStreetMap', 'OpenStreetMap'), note: L('The map tiles', 'صور الخريطة') },
  { id: 'google', parent: 'app', icon: 'key', color: 0xd9a45b, match: 'Google sign-in', name: L('Google sign-in', 'دخول Google'), note: L('Confirms the email belongs to you', 'يؤكّد أن البريد لك') },
  { id: 'gmail', parent: 'server', icon: 'mail', color: 0xa1544a, match: 'Gmail', name: L('Gmail', 'Gmail'), note: L('Sends codes via Google Apps Script', 'يرسل الرموز عبر Google Apps Script') },
  { id: 'gemini', parent: 'server', icon: 'spark', color: 0xd9a45b, match: 'Gemini AI', name: L('Gemini', 'Gemini'), note: L('Writes revision advice and the assistant\'s answers', 'يكتب نصيحة المراجعة وردود المساعد') },
  { id: 'push', parent: 'server', icon: 'plane', color: 0x8ba689, match: 'Push alerts', name: L('Push alerts', 'الإشعارات'), note: L('FCM for Android · Web Push for browsers', 'FCM لأندرويد · Web Push للمتصفح') },
  { id: 'actions', parent: 'server', icon: 'gear', color: 0xa7a097, match: 'GitHub Actions', name: L('GitHub Actions', 'GitHub Actions'), note: L('Builds the APK · pings the server every 5 min', 'يبني APK · يوقظ الخادم كل 5 دقائق') },
  { id: 'storage', parent: 'data', icon: 'folder', color: 0x6b4f3a, match: 'Supabase Storage', name: L('Supabase Storage', 'Supabase Storage'), note: L('Volunteer certificate files', 'ملفات شهادات المتطوعين') },
];

// ─── v4: what happens inside each station ───────────────────────────────
// kind: line (steps in order) · grid (things side by side) · routes (two parallel ways)
export const INNER = {
  people: {
    kind: 'grid', cols: 3,
    items: [
      { id: 'student', name: L('Student', 'الطالب'), note: L('My halaqa · Mosques · Mushaf · Account', 'حلقتي · المساجد · المصحف · حسابي') },
      { id: 'teacher', name: L('Teacher', 'المعلم'), note: L('Home · My halaqa · Mushaf · Account', 'الرئيسية · حلقتي · المصحف · حسابي') },
      { id: 'volunteer', name: L('Volunteer', 'المتطوع'), note: L('Cover · Account', 'التغطية · حسابي') },
      { id: 'msup', name: L('Mosque supervisor', 'مشرف المسجد'), note: L('Board · Requests · Students · Halaqat', 'اللوحة · الطلبات · الطلاب · الحلقات') },
      { id: 'assoc', name: L('Association', 'الجمعية'), note: L('Overview · Mosques · Approvals · Reports', 'نظرة عامة · المساجد · الاعتماد · التقارير') },
      { id: 'visitor', name: L('Visitor', 'الزائر'), note: L('Home · Mosques · Mushaf — no account', 'الرئيسية · المساجد · المصحف — بلا حساب') },
    ],
  },
  app: {
    kind: 'line',
    items: [
      { id: 'screen', name: L('Screen', 'الشاشة'), note: L('The person taps; the screen calls a service', 'الشخص يضغط، والشاشة تستدعي خدمة') },
      { id: 'session', name: L('Session', 'Session'), note: L('Knows who is signed in; holds the token', 'يعرف من سجّل الدخول ويحمل الرمز') },
      { id: 'api', name: L('ApiClient', 'ApiClient'), note: L('Builds the request and attaches the token', 'يبني الطلب ويرفق الرمز') },
      { id: 'cache', name: L('Cache', 'الذاكرة المؤقتة'), note: L('A repeated read is answered from memory until the pulse changes', 'القراءة المكرّرة تُجاب من الذاكرة حتى يتغيّر النبض') },
      { id: 'https', name: L('HTTPS', 'HTTPS'), note: L('The request leaves the device, encrypted', 'الطلب يخرج من الجهاز مشفّرًا') },
    ],
    go: ['screen', 'session', 'api', 'cache', 'https'],
    back: ['https', 'api', 'screen'],
  },
  edge: {
    kind: 'routes',
    items: [
      { id: 'from', name: L('From the app', 'من التطبيق'), note: L('Every request starts here', 'كل طلب يبدأ من هنا') },
      { id: 'vercel', name: L('Vercel /api', 'Vercel ‎/api‎'), note: L('Default route for the web · 240–580 ms', 'الطريق الافتراضي للويب · 240–580 ms') },
      { id: 'direct', name: L('Direct', 'مباشر'), note: L('Tried at start-up; used if Render answers within 4 s · 110–450 ms', 'يُجرَّب عند الإقلاع، ويُستعمل إن ردّ Render خلال 4 ث · 110–450 ms') },
      { id: 'render', name: L('Render', 'Render'), note: L('The server, in Frankfurt', 'الخادم في فرانكفورت') },
    ],
    go: ['from', 'vercel', 'render'],
    back: ['render', 'vercel', 'from'],
  },
  server: {
    kind: 'line',
    items: [
      { id: 'cors', name: L('CORS', 'CORS'), note: L('Only Qurb\'s own sites may call', 'لا يتصل إلا موقع قُرب نفسه') },
      { id: 'pulse', name: L('Pulse', 'النبض'), note: L('On the way back: a successful write bumps a number that tells every screen to refresh', 'في الرجوع: الكتابة الناجحة ترفع رقمًا يخبر كل الشاشات أن تتحدّث') },
      { id: 'gzip', name: L('GZip', 'GZip'), note: L('Large answers are compressed', 'الردود الكبيرة تُضغط') },
      { id: 'router', name: L('Router', 'الرابط'), note: L('25 files; the path picks the function', '25 ملفًا؛ المسار يحدّد الدالة') },
      { id: 'guards', name: L('Guards', 'الحراس'), note: L('Who are you (JWT)? Your role? This exact halaqa or student?', 'من أنت (JWT)؟ ما دورك؟ هذه الحلقة أو هذا الطالب بالذات؟') },
      { id: 'logic', name: L('Logic', 'المنطق'), note: L('Revision plans, substitutes, queue, rules', 'خطط المراجعة، البديل، الطابور، القواعد') },
      { id: 'orm', name: L('SQLAlchemy', 'SQLAlchemy'), note: L('Turns Python objects into SQL', 'يحوّل كائنات Python إلى SQL') },
    ],
    go: ['cors', 'gzip', 'router', 'guards', 'logic', 'orm'],
    back: ['orm', 'logic', 'router', 'pulse', 'gzip', 'cors'],
  },
  data: {
    kind: 'grid', cols: 4,
    items: [
      { id: 'g-accounts', name: L('Accounts', 'الحسابات'), note: L('users · students · teachers · volunteer_teachers · supervisors', 'users · students · teachers · volunteer_teachers · supervisors') },
      { id: 'g-places', name: L('Mosques & halaqat', 'المساجد والحلقات'), note: L('mosques · halaqat (with PostGIS location)', 'mosques · halaqat (مع الموقع PostGIS)') },
      { id: 'g-membership', name: L('Membership', 'العضوية'), note: L('enrollments · transfer_requests', 'enrollments · transfer_requests') },
      { id: 'g-teaching', name: L('Teaching', 'التعليم'), note: L('sessions · attendance · error_logs · recitation_queue', 'sessions · attendance · error_logs · recitation_queue') },
      { id: 'g-review', name: L('Review', 'المراجعة'), note: L('revision_plans · memorized_surahs · review_assignments', 'revision_plans · memorized_surahs · review_assignments') },
      { id: 'g-absence', name: L('Absence', 'الغياب'), note: L('absence_requests · volunteer_assignments', 'absence_requests · volunteer_assignments') },
      { id: 'g-comms', name: L('Communication', 'التواصل'), note: L('chat_messages · notifications · announcements', 'chat_messages · notifications · announcements') },
      { id: 'g-security', name: L('Security', 'الأمان'), note: L('email_codes · audit_logs', 'email_codes · audit_logs') },
    ],
  },
  output: {
    kind: 'line',
    items: [
      { id: 'json', name: L('JSON', 'JSON'), note: L('The answer arrives as text', 'الرد يصل نصًّا') },
      { id: 'model', name: L('Model', 'النموذج'), note: L('Model.fromJson turns it into a Dart object', 'Model.fromJson يحوّله إلى كائن Dart') },
      { id: 'screen', name: L('Screen', 'الشاشة'), note: L('setState() redraws what the person sees', 'setState() يعيد رسم ما يراه الشخص') },
      { id: 'pulse', name: L('Pulse', 'النبض'), note: L('The new pulse number reaches other devices', 'رقم النبض الجديد يصل للأجهزة الأخرى') },
      { id: 'others', name: L('Other screens', 'الشاشات الأخرى'), note: L('LiveSync sees it within 3 s and reloads them', 'LiveSync يراه خلال 3 ث ويعيد تحميلها') },
    ],
    go: ['json', 'model', 'screen', 'pulse', 'others'],
    back: ['json', 'model', 'screen', 'pulse', 'others'],
  },
};

export const UI4 = {
  inside: L('Inside', 'من الداخل'),
  services: L('Outside services', 'خدمات خارجية'),
};
