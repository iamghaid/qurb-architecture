// The real structure behind each table, read from Qurb's code:
//   backend/app/models/*.py   → SQLAlchemy class, primary key, foreign keys
//   backend/app/schemas.py, routers/*.py → Pydantic classes (what goes in / out)
//   app/lib/models/*.dart     → the Dart class the app builds from the JSON
// A dash means no class for that layer was found; nothing is invented.

// Generated from the live code (SQLAlchemy metadata, master #105): every table,
// its primary key, its foreign keys, and which foreign keys are one-to-one.
export const PK = {"supervisors": "user_id", "teachers": "user_id", "volunteer_teachers": "user_id"};
export const pkOf = (table) => PK[table] || 'id';

export const FK = {
  absence_requests: {"teacher_id": "teachers", "halaqa_id": "halaqat", "decided_by": "users"},
  announcements: {"mosque_id": "mosques", "halaqa_id": "halaqat", "author_id": "users"},
  associations: {},
  attendance: {"session_id": "sessions", "student_id": "students"},
  audit_logs: {"actor_id": "users"},
  chat_messages: {"conversation_id": "conversations", "sender_id": "users"},
  conversations: {"user_a_id": "users", "user_b_id": "users"},
  device_tokens: {"user_id": "users"},
  email_codes: {"user_id": "users"},
  enrollments: {"student_id": "students", "halaqa_id": "halaqat", "decided_by": "users"},
  error_logs: {"session_id": "sessions", "student_id": "students", "corrected_by": "users"},
  halaqat: {"mosque_id": "mosques", "association_id": "associations", "teacher_id": "teachers"},
  memorized_surahs: {"student_id": "students", "added_by": "users", "approved_by": "users"},
  mosque_teachers: {"mosque_id": "mosques", "teacher_id": "teachers", "assigned_by": "users"},
  mosques: {"association_id": "associations"},
  notifications: {"user_id": "users"},
  reading_sessions: {"student_id": "students"},
  recitation_queue: {"session_id": "sessions", "student_id": "students"},
  review_assignments: {"student_id": "students", "created_by": "users", "completed_by": "users"},
  revision_plans: {"student_id": "students"},
  sessions: {"halaqa_id": "halaqat", "teacher_id": "teachers", "substitute_volunteer_id": "volunteer_teachers"},
  students: {"user_id": "users"},
  substitution_offers: {"request_id": "substitution_requests", "volunteer_id": "volunteer_teachers"},
  substitution_requests: {"session_id": "sessions", "absent_teacher_id": "teachers", "assigned_volunteer_id": "volunteer_teachers"},
  supervisors: {"user_id": "users", "association_id": "associations", "mosque_id": "mosques", "halaqa_id": "halaqat"},
  teachers: {"user_id": "users", "association_id": "associations"},
  transfer_requests: {"student_id": "students", "from_halaqa_id": "halaqat", "to_halaqa_id": "halaqat", "decided_by": "users"},
  users: {},
  volunteer_assignments: {"volunteer_id": "volunteer_teachers", "mosque_id": "mosques", "halaqa_id": "halaqat", "absence_request_id": "absence_requests", "assigned_by": "users"},
  volunteer_certificates: {"volunteer_id": "volunteer_teachers"},
  volunteer_interests: {"absence_request_id": "absence_requests", "volunteer_id": "volunteer_teachers"},
  volunteer_teachers: {"user_id": "users", "association_id": "associations"},
  web_push_subscriptions: {"user_id": "users"},
};

export const ONE_TO_ONE = new Set(["students.user_id", "substitution_requests.session_id", "supervisors.user_id", "supervisors.mosque_id", "supervisors.halaqa_id", "teachers.user_id", "volunteer_teachers.user_id"]);

// the classes that carry a row of this table through the code
export const CLASSES = {
  users: { orm: 'User', api: 'RegisterIn · LoginIn · UserOut', dart: 'AppUser' },
  students: { orm: 'Student', api: 'StudentIn · StudentOut', dart: 'Student' },
  teachers: { orm: 'Teacher', api: '—', dart: '—' },
  volunteer_teachers: { orm: 'VolunteerTeacher', api: 'NearbyVolunteerOut', dart: 'VolunteerProfile' },
  mosques: { orm: 'Mosque', api: '—', dart: 'Mosque' },
  halaqat: { orm: 'Halaqa', api: 'HalaqaOut', dart: 'Halaqa' },
  sessions: { orm: 'Session', api: 'SessionIn · SessionStart · SessionOut', dart: 'HalaqaSession' },
  attendance: { orm: 'Attendance', api: 'AttendanceIn · AttendanceOut', dart: 'AttendanceEntry' },
  error_logs: { orm: 'ErrorLog', api: 'ErrorLogIn · ErrorLogOut', dart: 'RecitationError' },
  enrollments: { orm: 'Enrollment', api: 'EnrollmentIn · EnrollmentOut', dart: 'Enrollment' },
  email_codes: { orm: 'EmailCode', api: 'EmailCodeIn · CodeIn', dart: '—' },
  absence_requests: { orm: 'AbsenceRequest', api: '—', dart: 'AbsenceRequest' },
  volunteer_assignments: { orm: 'VolunteerAssignment', api: '—', dart: 'VolunteerAssignment' },
  conversations: { orm: 'Conversation', api: 'ConversationOut', dart: 'ChatConversation' },
  chat_messages: { orm: 'ChatMessage', api: 'ChatMessageIn · ChatMessageOut', dart: 'ChatMessage' },
  notifications: { orm: 'Notification', api: 'NotificationOut', dart: 'AppNotification' },
  associations: { orm: 'Association', api: '—', dart: '—' },
};

// Build the graph for one scenario: nodes (rows + stubs for parents that were
// not read) and edges (child FK column → parent PK).
export function erGraph(rows) {
  const nodes = rows.map((r) => ({ ...r, stub: false }));
  const byKey = Object.fromEntries(nodes.map((n) => [n.key, n]));
  const edges = [];
  const seen = new Set();
  nodes.slice().forEach((n) => {
    n.cols.forEach(([col, val, fkKey], i) => {
      const target = FK[n.table] && FK[n.table][col];
      if (val === null || val === undefined || (!target && !fkKey)) return;
      if (n.table === target && col === pkOf(n.table)) return;
      const to = fkKey || `${target}#${val}`;
      if (to === n.key) return;
      const id = n.key + '.' + col + '>' + to;
      if (seen.has(id)) return;
      seen.add(id);
      if (!byKey[to]) {
        const [t, v] = to.split('#');
        const stub = { table: t, key: to, cols: [[pkOf(t), isNaN(+v) ? v : +v]], stub: true };
        nodes.push(stub);
        byKey[to] = stub;
      }
      const parent = byKey[to];
      edges.push({ from: n, col, row: i, to: parent, toRow: Math.max(0, parent.cols.findIndex(([c]) => c === pkOf(parent.table))), one: ONE_TO_ONE.has(n.table + '.' + col) });
    });
  });
  edges.forEach((e, i) => (e.n = i + 1));
  return { nodes, edges };
}
