// «طبقات البيانات»: the same information, with its full values, layer by layer.
// Structure (tables, columns, links, fields) comes from Qurb's code.
// Values are consistent examples: student #18 (account #42), teacher #12,
// session #91 in halaqa #7 at mosque #3.

const L = (en, ar) => ({ en, ar });

export const LAYERS = [
  { k: 'screen', name: L('Screen', 'الشاشة'), arrow: L('a request is built', 'يُبنى طلب') },
  { k: 'dart', name: L('App · Dart', 'التطبيق · Dart'), arrow: L('becomes JSON', 'يصير JSON') },
  { k: 'http', name: L('Internet · HTTPS', 'الإنترنت · HTTPS'), arrow: L('encrypted and sent', 'يُشفّر ويُرسل') },
  { k: 'server', name: L('Server · FastAPI', 'الخادم · FastAPI'), arrow: L('SQLAlchemy writes SQL', 'SQLAlchemy يحوّله إلى SQL') },
  { k: 'db', name: L('Database · PostgreSQL', 'قاعدة البيانات · PostgreSQL'), arrow: L('the answer goes back', 'يرجع الرد') },
  { k: 'json', name: L('Answer · JSON', 'الرد · JSON'), arrow: L('drawn on screen', 'يُرسم على الشاشة') },
  { k: 'after', name: L('Screen after', 'الشاشة بعدها'), arrow: null },
];

// which layers light up for a scenario step
export function layersFor(step) {
  const back = step.lane === 'back';
  switch (step.at) {
    case 'people': return [0];
    case 'app': return back ? [5] : [1, 2];
    case 'edge': return [2];
    case 'server': return back ? [3, 5] : [3];
    case 'data': return [4];
    case 'output': return [5, 6];
    default: return [];
  }
}

const NOW = '2026-12-01 18:42:10+03';

// shared example rows (the "branches")
const R = {
  user42: { table: 'users', key: 'users#42', cols: [['id', 42], ['full_name', 'سارة أحمد'], ['phone', '0597740001'], ['email', 'qurbproject+taliba@gmail.com'], ['email_verified', true], ['password_hash', '$2b$12$Kq…'], ['gender', 'female'], ['role', 'student'], ['is_active', true], ['created_at', '2026-09-20 10:14']] },
  user12: { table: 'users', key: 'users#12', cols: [['id', 12], ['full_name', 'نورة الحربي'], ['phone', '0597710001'], ['role', 'teacher'], ['gender', 'female'], ['is_active', true]] },
  student18: { table: 'students', key: 'students#18', cols: [['id', 18], ['user_id', 42, 'users#42'], ['full_name', 'سارة أحمد'], ['gender', 'female'], ['memorization_level', 'جزء عمّ'], ['review_quota_unit', 'pages'], ['review_quota_amount', 2]] },
  teacher12: { table: 'teachers', key: 'teachers#12', cols: [['user_id', 12, 'users#12'], ['association_id', 1], ['ijazah_details', 'إجازة برواية حفص'], ['is_certified', true]] },
  halaqa7: { table: 'halaqat', key: 'halaqat#7', cols: [['id', 7], ['mosque_id', 3, 'mosques#3'], ['teacher_id', 12, 'teachers#12'], ['name', 'حلقة النور'], ['gender', 'female'], ['capacity', 20], ['schedule_days', 'أحد · ثلاثاء · خميس'], ['start_time', '16:30'], ['location', 'POINT(39.171 21.545)'], ['status', 'active']] },
  mosque3: { table: 'mosques', key: 'mosques#3', cols: [['id', 3], ['name', 'جامع الرحمة'], ['neighborhood', 'الروضة'], ['location', 'POINT(39.172 21.546)'], ['gender', 'female']] },
  session91: { table: 'sessions', key: 'sessions#91', cols: [['id', 91], ['halaqa_id', 7, 'halaqat#7'], ['teacher_id', 12, 'teachers#12'], ['session_date', '2026-12-01'], ['session_type', 'new_memorization'], ['started_at', '2026-12-01 16:31'], ['ended_at', null]] },
  volunteer33: { table: 'volunteer_teachers', key: 'volunteer_teachers#33', cols: [['user_id', 33], ['is_certified', true], ['is_available', true], ['location', 'POINT(39.168 21.551)'], ['memorized_juz', 30]] },
};
const main = (row, op, changed = []) => ({ ...row, op, main: true, changed });

export const XRAY = {
  login: {
    layers: {
      screen: { where: 'LoginScreen', fields: [[L('Phone or email', 'الجوال أو البريد'), '0597740001'], [L('Password', 'كلمة المرور'), '••••••••']] },
      dart: { code: 'await session.signIn(phone: \'0597740001\', password: \'••••••••\');\n// Session → ApiClient.login()' },
      http: { code: 'POST https://qurb-halaqat.vercel.app/api/auth/login\nContent-Type: application/json\n\n{\n  "phone": "0597740001",\n  "password": "••••••••"\n}' },
      server: { code: 'LoginIn(phone="0597740001", password="••••••••")   ✓ Pydantic\nrouters/auth.py → login()\n  user = SELECT … FROM users WHERE phone = …\n  verify_password("••••••••", user.password_hash)   ✓ bcrypt\n  create_access_token(sub=42, role="student")       → JWT, 7 days' },
      db: { rows: [main(R.user42, 'SELECT')], note: L('One read. Nothing is written when you sign in.', 'قراءة واحدة. لا يُكتب شيء عند الدخول.') },
      json: { code: '200 OK\n{\n  "access_token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJzdHVkZW50In0.Xk…",\n  "token_type": "bearer",\n  "user": { "id": 42, "full_name": "سارة أحمد", "role": "student", "email_verified": true }\n}\n\n// inside the token (signed, not secret):\n{ "sub": "42", "role": "student", "exp": 1765204930 }' },
      after: { where: L('Device + student tabs', 'الجهاز + تبويبات الطالب'), fields: [['SharedPreferences', 'qurb_access_token = "eyJhbGciOi…"'], [L('Tabs', 'التبويبات'), L('My halaqa · Mosques · Mushaf · Account', 'حلقتي · المساجد · المصحف · حسابي')]] },
    },
  },

  register: {
    layers: {
      screen: { where: 'RegisterScreen', fields: [[L('Full name', 'الاسم الكامل'), 'ريم خالد'], [L('Phone', 'الجوال'), '0551234567'], [L('Email', 'البريد'), 'reem.k@gmail.com'], [L('Password', 'كلمة المرور'), '••••••••'], [L('Gender', 'الجنس'), L('Female', 'أنثى')], [L('Role', 'الدور'), L('Student', 'طالب')]] },
      dart: { code: 'await session.register(\n  fullName: \'ريم خالد\', phone: \'0551234567\', email: \'reem.k@gmail.com\',\n  password: \'••••••••\', gender: \'female\', role: \'student\',\n);' },
      http: { code: 'POST https://qurb-halaqat.vercel.app/api/auth/register\nContent-Type: application/json\n\n{\n  "full_name": "ريم خالد",\n  "phone": "0551234567",\n  "email": "reem.k@gmail.com",\n  "password": "••••••••",\n  "gender": "female",\n  "role": "student"\n}' },
      server: { code: 'RegisterIn(…)   ✓ Pydantic\nrole "student" in SELF_SERVICE_ROLES   ✓\nphone / email not used before          ✓\nhash_password("••••••••") → "$2b$12$Vn…"\nissue_code(user, purpose="verify")   → 6 digits, stored hashed\nmailer.send(…)   → Apps Script → Gmail' },
      db: {
        rows: [
          main({ table: 'users', key: 'users#57', cols: [['id', 57], ['full_name', 'ريم خالد'], ['phone', '0551234567'], ['email', 'reem.k@gmail.com'], ['email_verified', false], ['password_hash', '$2b$12$Vn…'], ['gender', 'female'], ['role', 'student'], ['is_active', true], ['created_at', NOW]] }, 'INSERT'),
          main({ table: 'students', key: 'students#31', cols: [['id', 31], ['user_id', 57, 'users#57'], ['full_name', 'ريم خالد'], ['gender', 'female'], ['memorization_level', null], ['registration_suspended', false], ['created_at', NOW]] }, 'INSERT'),
          main({ table: 'email_codes', key: 'email_codes#204', cols: [['id', 204], ['user_id', 57, 'users#57'], ['email', 'reem.k@gmail.com'], ['purpose', 'verify'], ['code_hash', '$2b$12$a9…'], ['attempts', 0], ['expires_at', '2026-12-01 18:57'], ['used_at', null]] }, 'INSERT'),
        ],
        note: L('Three rows in one request: the account, its student profile, and the email code.', 'ثلاثة صفوف في طلب واحد: الحساب، وملف الطالب، ورمز البريد.'),
      },
      json: { code: '201 Created\n{ "access_token": "eyJhbGciOi…", "token_type": "bearer",\n  "user": { "id": 57, "role": "student", "email_verified": false } }\n\n// later, after typing the code:\nPOST /auth/me/email/verify   { "code": "483920" }\nUPDATE users SET email_verified = true WHERE id = 57\nUPDATE email_codes SET used_at = now() WHERE id = 204' },
      after: { where: 'EmailGateScreen → StudentHomeScreen', fields: [[L('Before the code', 'قبل الرمز'), L('Only «Confirm your email» opens', 'لا تفتح إلا «أكّد بريدك»')], [L('After the code', 'بعد الرمز'), L('Student tabs open', 'تفتح تبويبات الطالب')]] },
    },
  },

  join: {
    layers: {
      screen: { where: 'HalaqatScreen', fields: [[L('My location', 'موقعي'), '21.540, 39.170'], [L('Radius', 'المسافة'), '3 km'], [L('Chosen halaqa', 'الحلقة المختارة'), 'حلقة النور · 1.2 km']] },
      dart: { code: 'final list = await api.nearbyHalaqat(lat: 21.54, lng: 39.17, radiusKm: 3);\n// user taps «طلب الانضمام»\nawait api.requestEnrollment(studentId: 18, halaqaId: 7);' },
      http: { code: 'GET https://qurb-halaqat.vercel.app/api/halaqat/nearby?lat=21.54&lng=39.17&radius_km=3\nAuthorization: Bearer eyJhbGciOi…\n\nPOST https://qurb-halaqat.vercel.app/api/enrollments\nAuthorization: Bearer eyJhbGciOi…\nContent-Type: application/json\n\n{ "student_id": 18, "halaqa_id": 7 }' },
      server: { code: 'nearby_halaqat(lat=21.54, lng=39.17, radius_km=3)\n  ST_DWithin(location, POINT(39.17 21.54), 3000)\n  ORDER BY ST_Distance(…)\n\nEnrollmentIn(student_id=18, halaqa_id=7)   ✓ Pydantic\nensure_gender_fits(halaqa 7: female, student: female)   ✓\nseats: 14 / 20 taken                                    ✓\nno other active request                                 ✓' },
      db: {
        rows: [
          main({ table: 'enrollments', key: 'enrollments#53', cols: [['id', 53], ['student_id', 18, 'students#18'], ['halaqa_id', 7, 'halaqat#7'], ['status', 'pending → approved'], ['requested_at', NOW], ['decided_at', '2026-12-01 19:05'], ['decided_by', 9, 'users#9'], ['ended_at', null], ['daily_memorization', null]] }, 'INSERT · UPDATE', ['status', 'decided_at', 'decided_by']),
          R.student18, R.halaqa7, R.mosque3,
          { table: 'users', key: 'users#9', cols: [['id', 9], ['full_name', 'هدى السالم'], ['role', 'mosque_supervisor']] },
        ],
        note: L('The request is one row in enrollments. It points to the student, the halaqa (which points to its mosque) and, once approved, the supervisor who decided.', 'الطلب صف واحد في enrollments. يشير إلى الطالب، وإلى الحلقة (التي تشير إلى مسجدها)، وبعد الموافقة إلى المشرف الذي قرّر.'),
      },
      json: { code: '200 OK   (nearby)\n[ { "id": 7, "name": "حلقة النور", "mosque": "جامع الرحمة", "distance_km": 1.2, "seats_left": 6 },\n  { "id": 11, "name": "حلقة الهدى", "mosque": "مسجد التقوى", "distance_km": 2.4, "seats_left": 3 } ]\n\n201 Created   (enrollment)\n{ "id": 53, "status": "pending", "halaqa": { "id": 7, "name": "حلقة النور" } }' },
      after: { where: 'StudentHomeScreen', fields: [[L('After approval', 'بعد الموافقة'), L('Pulse changes → home reloads in ≤ 3 s', 'النبض يتغيّر ← الرئيسية تتحدّث خلال 3 ث')], [L('Shows', 'يظهر'), 'حلقة النور · نورة الحربي · 16:30']] },
    },
  },

  session: {
    layers: {
      screen: { where: 'TeacherHomeScreen', fields: [[L('Halaqa', 'الحلقة'), 'حلقة النور'], [L('Type', 'النوع'), L('New memorization', 'حفظ جديد')], [L('Attendance', 'الحضور'), L('Sara: present · Lama: late · Huda: absent (sick)', 'سارة: حاضرة · لمى: متأخرة · هدى: غائبة (مرض)')]] },
      dart: { code: 'final s = await api.createSession(halaqaId: 7, date: DateTime(2026, 12, 1));\nawait api.startSession(s.id, \'new_memorization\');\nawait api.saveAttendance(91, [ … ]);' },
      http: { code: 'POST /api/sessions\n{ "halaqa_id": 7, "session_date": "2026-12-01", "session_type": "new_memorization" }\n\nPOST /api/sessions/91/start\n{ "session_type": "new_memorization" }\n\nPUT /api/sessions/91/attendance\n[ { "student_id": 18, "status": "present" },\n  { "student_id": 21, "status": "late" },\n  { "student_id": 24, "status": "absent", "absence_reason": "مرض" } ]\n\nAuthorization: Bearer eyJhbGciOi…   (on every call)' },
      server: { code: 'require_roles(teacher, mosque_supervisor, …)   ✓\nensure_teaches(user 12, halaqa 7)               ✓\nensure_members([18, 21, 24], halaqa 7)          ✓ all in this halaqa\npulse.bump()  → push «بدأت الحصة» to the halaqa' },
      db: {
        rows: [
          main(R.session91, 'INSERT', ['started_at']),
          main({ table: 'attendance', key: 'attendance#510', cols: [['id', 510], ['session_id', 91, 'sessions#91'], ['student_id', 18, 'students#18'], ['status', 'present'], ['present', true], ['absence_reason', null]] }, 'INSERT'),
          main({ table: 'attendance', key: 'attendance#511', cols: [['id', 511], ['session_id', 91, 'sessions#91'], ['student_id', 21, 'students#21'], ['status', 'late'], ['present', true], ['absence_reason', null]] }, 'INSERT'),
          main({ table: 'attendance', key: 'attendance#512', cols: [['id', 512], ['session_id', 91, 'sessions#91'], ['student_id', 24, 'students#24'], ['status', 'absent'], ['present', false], ['absence_reason', 'مرض']] }, 'INSERT'),
          R.halaqa7, R.teacher12, R.student18,
          { table: 'students', key: 'students#21', cols: [['id', 21], ['full_name', 'لمى']] },
          { table: 'students', key: 'students#24', cols: [['id', 24], ['full_name', 'هدى']] },
        ],
        note: L('One session row, then one attendance row per student — each pointing back to the session and to the student.', 'صف للجلسة، ثم صف حضور لكل طالب، وكل صف يشير إلى الجلسة وإلى الطالب.'),
      },
      json: { code: '201 Created  { "id": 91, "halaqa_id": 7, "started_at": "2026-12-01T16:31:00+03:00", … }\n200 OK       [ { "student_id": 18, "status": "present" }, … ]\n\nGET /pulse  → { "v": 1764602460123 }   (changed)' },
      after: { where: L('Students + supervisor', 'الطلاب + المشرف'), fields: [[L('Students', 'الطلاب'), L('«Class started» + join the queue', '«بدأت الحصة» + دخول الطابور')], [L('Supervisor board', 'لوحة المشرف'), 'sessions_running: 1 · present: 2 / 3']] },
    },
  },

  mistake: {
    layers: {
      screen: { where: 'MushafScreen · page 562', fields: [[L('Word', 'الكلمة'), 'الملك 67 · آية 3 · الكلمة 5'], [L('Type', 'النوع'), L('Tajweed', 'تجويد')], [L('Student', 'الطالب'), 'سارة أحمد']] },
      dart: { code: 'await api.logError(\n  sessionId: 91, studentId: 18, category: \'tajweed\',\n  surah: \'الملك\', ayahRange: \'3\', wordKey: \'67:3:5\',\n);' },
      http: { code: 'POST https://qurb-halaqat.vercel.app/api/sessions/91/errors\nAuthorization: Bearer eyJhbGciOi…   ← teacher #12\nContent-Type: application/json\n\n{\n  "student_id": 18,\n  "category": "tajweed",\n  "surah": "الملك",\n  "ayah_range": "3",\n  "word_key": "67:3:5"\n}' },
      server: { code: 'ErrorLogIn(student_id=18, category="tajweed", surah="الملك",\n           ayah_range="3", word_key="67:3:5")          ✓ Pydantic\nget_current_user → users #12 (teacher)              ✓ JWT\nscope.ensure_can_write_session(user 12, session 91) ✓ his session\nensure_members([18], halaqa 7)                      ✓\nErrorLog(…) → db.add() → db.commit()' },
      db: {
        rows: [
          main({ table: 'error_logs', key: 'error_logs#812', cols: [['id', 812], ['session_id', 91, 'sessions#91'], ['student_id', 18, 'students#18'], ['category', 'tajweed'], ['surah', 'الملك'], ['ayah_range', '3'], ['word_key', '67:3:5'], ['notes', null], ['custom_label', null], ['corrected_at', null], ['corrected_by', null], ['created_at', NOW]] }, 'INSERT'),
          R.session91, R.student18, R.halaqa7, R.user42,
        ],
        note: L('The mistake is one row. Through its two links you reach the session (and its halaqa) and the student (and her account).', 'الخطأ صف واحد. ومن رابطيه تصل للجلسة (وحلقتها) وللطالب (وحسابه).'),
      },
      json: { code: '201 Created\n{ "id": 812, "category": "tajweed", "word_key": "67:3:5", "created_at": "2026-12-01T18:42:10+03:00" }\n\n// the student\'s app, after the pulse:\nGET /students/18/revision-plan/preview\n{ "week_start": "2026-11-29",\n  "items": [ { "surah": "الملك", "category": "tajweed", "ayah_range": "3-7",\n               "error_count": 3, "word_keys": ["67:3:5", "67:5:2"], "priority": 1 } ],\n  "sessions_considered": 3 }' },
      after: { where: L('Student\'s mushaf + plan', 'مصحف الطالب + الخطة'), fields: [[L('Mushaf', 'المصحف'), L('Word 67:3:5 underlined in amber', 'الكلمة 67:3:5 مسطّرة بالكهرماني')], [L('This week', 'هذا الأسبوع'), L('Review Al-Mulk 3–7 (tajweed), 3 mistakes', 'مراجعة الملك 3–7 (تجويد)، 3 أخطاء')]] },
    },
  },

  absence: {
    layers: {
      screen: { where: 'TeacherAbsenceScreen', fields: [[L('Halaqa', 'الحلقة'), 'حلقة النور'], [L('From', 'من'), '2026-12-06'], [L('To', 'إلى'), '2026-12-08'], [L('Reason', 'السبب'), 'سفر']] },
      dart: { code: 'await api.createAbsence(halaqaId: 7, start: DateTime(2026, 12, 6), end: DateTime(2026, 12, 8), reason: \'سفر\');\n// supervisor:\nawait api.decideAbsence(14, needsSubstitute: true);\nawait api.assignVolunteer(14, 33);\n// volunteer:\nawait api.respondToAssignment(27, accept: true);' },
      http: { code: 'POST /api/absence-requests\n{ "halaqa_id": 7, "start_date": "2026-12-06", "end_date": "2026-12-08", "reason": "سفر" }\n\nPATCH /api/absence-requests/14/decision   { "needs_substitute": true }\nGET   /api/absence-requests/14/candidates\nPOST  /api/absence-requests/14/assign     { "volunteer_id": 33 }\nPOST  /api/assignments/27/respond          { "accept": true }' },
      server: { code: 'ensure_teaches(user 12, halaqa 7)              ✓\nensure_supervises(user 9, halaqa 7)            ✓\ncandidates: certified · fits the halaqa · free those days\n  ORDER BY interested DESC, ST_Distance(volunteer.location, halaqa.location)\n  → #33 (1.9 km, interested), #40 (3.4 km), …\none assignment at a time                       ✓\npush_now() → FCM / Web Push to #33' },
      db: {
        rows: [
          main({ table: 'absence_requests', key: 'absence_requests#14', cols: [['id', 14], ['teacher_id', 12, 'teachers#12'], ['halaqa_id', 7, 'halaqat#7'], ['start_date', '2026-12-06'], ['end_date', '2026-12-08'], ['reason', 'سفر'], ['status', 'pending → open → covered'], ['decided_by', 9, 'users#9']] }, 'INSERT · UPDATE', ['status', 'decided_by']),
          main({ table: 'volunteer_assignments', key: 'volunteer_assignments#27', cols: [['id', 27], ['volunteer_id', 33, 'volunteer_teachers#33'], ['halaqa_id', 7, 'halaqat#7'], ['absence_request_id', 14, 'absence_requests#14'], ['start_at', '2026-12-06 00:00'], ['end_at', '2026-12-08 23:59'], ['status', 'proposed → accepted'], ['assigned_by', 9, 'users#9']] }, 'INSERT · UPDATE', ['status']),
          R.teacher12, R.halaqa7, R.volunteer33,
          { table: 'users', key: 'users#9', cols: [['id', 9], ['full_name', 'هدى السالم'], ['role', 'mosque_supervisor']] },
        ],
        note: L('The absence and the assignment are two rows linked to each other, to the halaqa, the teacher, the volunteer and the supervisor who decided.', 'الغياب والتكليف صفّان مرتبطان ببعض، وبالحلقة والمعلم والمتطوع والمشرف الذي قرّر.'),
      },
      json: { code: '201 Created  { "id": 14, "status": "pending" }\n200 OK       [ { "volunteer_id": 33, "name": "منى", "distance_km": 1.9, "interested": true }, … ]\n201 Created  { "id": 27, "status": "proposed" }\n200 OK       { "id": 27, "status": "accepted" }' },
      after: { where: L('Volunteer #33', 'المتطوع #33'), fields: [[L('6–8 Dec', '6–8 ديسمبر'), L('Teacher rights in halaqa 7: sessions, attendance, mistakes', 'صلاحيات المعلم في الحلقة 7: الجلسات والحضور والأخطاء')], [L('After 8 Dec 23:59', 'بعد 8 ديسمبر 23:59'), L('Access ends by itself', 'ينتهي الوصول تلقائيًا')]] },
    },
  },

  chat: {
    layers: {
      screen: { where: 'ChatThreadScreen', fields: [[L('To', 'إلى'), 'نورة الحربي (المعلمة)'], [L('Message', 'الرسالة'), 'السلام عليكم، هل الحلقة غدًا؟']] },
      dart: { code: 'await api.sendChatMessage(12, \'السلام عليكم، هل الحلقة غدًا؟\');' },
      http: { code: 'POST https://qurb-halaqat.vercel.app/api/chat/with/12/messages\nAuthorization: Bearer eyJhbGciOi…   ← student account #42\nContent-Type: application/json\n\n{ "content": "السلام عليكم، هل الحلقة غدًا؟" }' },
      server: { code: 'ChatMessageIn(content="…")             ✓ 1–2000 chars\nto_user_id 12 in chat_contacts(user 42)   ✓ same halaqa now\nconversation between 12 and 42 → #6 (exists)\nfirst unread from 42 → also a notification\npush_now() in the background · pulse.bump()' },
      db: {
        rows: [
          main({ table: 'chat_messages', key: 'chat_messages#3301', cols: [['id', 3301], ['conversation_id', 6, 'conversations#6'], ['sender_id', 42, 'users#42'], ['content', 'السلام عليكم، هل الحلقة غدًا؟'], ['created_at', NOW], ['read_at', null]] }, 'INSERT'),
          main({ table: 'notifications', key: 'notifications#977', cols: [['id', 977], ['user_id', 12, 'users#12'], ['type', 'general'], ['content', 'رسالة من سارة أحمد: السلام عليكم، هل الحلقة غدًا؟'], ['is_read', false], ['created_at', NOW], ['pushed_at', '2026-12-01 18:42:11']] }, 'INSERT'),
          { table: 'conversations', key: 'conversations#6', cols: [['id', 6], ['user_a_id', 12, 'users#12'], ['user_b_id', 42, 'users#42'], ['last_message_at', NOW]], changed: ['last_message_at'], op: 'UPDATE' },
          R.user42, R.user12,
        ],
        note: L('The message points to its conversation and its sender; the alert points to the teacher who receives it.', 'الرسالة تشير إلى محادثتها ومرسلتها، والتنبيه يشير إلى المعلمة التي تستلمه.'),
      },
      json: { code: '201 Created\n{ "id": 3301, "content": "السلام عليكم، هل الحلقة غدًا؟", "created_at": "2026-12-01T18:42:10+03:00", "mine": true }\n\n// teacher\'s app, ≤ 3 s later:\nGET /pulse → { "v": 1764604930456 }   (changed)\nGET /chat/unread-count → { "count": 1 }' },
      after: { where: L('Teacher\'s app', 'تطبيق المعلمة'), fields: [[L('Chat', 'المحادثات'), L('New message at the top, badge 1', 'رسالة جديدة في الأعلى، شارة 1')], [L('Phone', 'الجوال'), L('Push: «رسالة من سارة أحمد: السلام عليكم، هل الحلقة غدًا؟»', 'إشعار: «رسالة من سارة أحمد: السلام عليكم، هل الحلقة غدًا؟»')]] },
    },
  },
};

export const XUI = {
  open: L('Full data', 'البيانات كاملة'),
  title: L('Data layers', 'طبقات البيانات'),
  sub: L('The same information, with its values, as it changes from layer to layer.', 'نفس المعلومة بقيمها، وهي تتحوّل من طبقة إلى طبقة.'),
  honest: L('Structure from the code · values are examples', 'البنية من الكود · القيم أمثلة'),
  written: L('written / read', 'يُكتب / يُقرأ'),
  linked: L('linked rows', 'صفوف مرتبطة'),
  changed: L('changed', 'تغيّر'),
};
