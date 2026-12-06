const express = require('express');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const multer = require('multer');
const crypto = require('crypto');
const { db, initDB } = require('./db');
const { getWaSettings, sendFonnteMessage, notifyAttendanceWA, notifyLeaveWA } = require('./wa');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'absensi-qr-secret-key-2026';

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'public', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `bukti-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Database
initDB();

// Helper: get today's date in YYYY-MM-DD (local time)
function getTodayDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCurrentTimeStr() {
  const d = new Date();
  return [
    String(d.getHours()).padStart(2, '0'),
    String(d.getMinutes()).padStart(2, '0'),
    String(d.getSeconds()).padStart(2, '0')
  ].join(':');
}

function timeToSeconds(t) {
  const parts = t.split(':').map(Number);
  return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
}

// Middleware: Verify Staff Token
function authStaff(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Token tidak ditemukan. Silakan login.' });
  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'staff') return res.status(403).json({ error: 'Akses khusus staf.' });
    const user = db.prepare('SELECT id, username, email, role_id, is_active FROM users WHERE id = ?').get(decoded.id);
    if (!user || !user.is_active) return res.status(401).json({ error: 'Akun tidak aktif atau tidak ditemukan.' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Sesi habis atau token tidak valid.' });
  }
}

// Middleware: Verify Student Token
function authStudent(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Token tidak ditemukan. Silakan login.' });
  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'student') return res.status(403).json({ error: 'Akses khusus siswa.' });
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(decoded.id);
    if (!student || !student.is_active) return res.status(401).json({ error: 'Akun siswa belum aktif.' });
    req.student = student;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Sesi habis atau token tidak valid.' });
  }
}

function getMenusForRole(roleId) {
  const menus = db.prepare(`
    SELECT m.*, rma.has_access
    FROM menus m
    LEFT JOIN role_menu_access rma ON rma.menu_id = m.id AND rma.role_id = ?
    WHERE COALESCE(rma.has_access, 0) = 1
    ORDER BY m.sort_order ASC
  `).all(roleId);

  const subStmt = db.prepare(`
    SELECT sm.*, rsa.has_access
    FROM sub_menus sm
    LEFT JOIN role_submenu_access rsa ON rsa.sub_menu_id = sm.id AND rsa.role_id = ?
    WHERE sm.menu_id = ? AND COALESCE(rsa.has_access, 0) = 1
    ORDER BY sm.sort_order ASC
  `);

  return menus.map(m => ({
    ...m,
    sub_menus: subStmt.all(roleId, m.id)
  }));
}

// ==========================================
// A & B. AUTH STAF & REGISTRASI
// ==========================================
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi.' });

  const user = db.prepare(`
    SELECT u.*, r.name as role_name, r.badge_color
    FROM users u
    JOIN roles r ON r.id = u.role_id
    WHERE LOWER(u.email) = LOWER(?)
  `).get(email.trim());

  if (!user) return res.status(401).json({ error: 'Email tidak terdaftar.' });
  if (!bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Password salah.' });
  }
  if (!user.email_verified) {
    return res.status(403).json({ error: 'Email belum diverifikasi. Silakan verifikasi email terlebih dahulu.', needVerification: true, email: user.email });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'Akun Anda dinonaktifkan oleh Administrator.' });
  }

  const token = jwt.sign({ id: user.id, role_id: user.role_id, type: 'staff' }, JWT_SECRET, { expiresIn: '24h' });
  const menus = getMenusForRole(user.role_id);

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role_id: user.role_id,
      role_name: user.role_name,
      badge_color: user.badge_color
    },
    menus
  });
});

app.post('/api/auth/register', (req, res) => {
  const { username, email, password, confirmPassword } = req.body;
  if (!username || !email || !password) return res.status(400).json({ error: 'Semua kolom wajib diisi.' });
  if (password !== confirmPassword) return res.status(400).json({ error: 'Konfirmasi password tidak cocok.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password minimal 6 karakter.' });

  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email.trim());
  if (existing) return res.status(400).json({ error: 'Email sudah terdaftar.' });

  const hash = bcrypt.hashSync(password, 10);
  // Default role = 2 (Wali Kelas / Petugas), email_verified = 0 (perlu verifikasi)
  db.prepare('INSERT INTO users (username, email, password_hash, role_id, is_active, email_verified) VALUES (?, ?, ?, 2, 1, 0)')
    .run(username.trim(), email.trim(), hash);

  res.json({
    message: 'Registrasi berhasil! Silakan lakukan verifikasi email Anda untuk mengaktifkan akun (Default Role: Wali Kelas).',
    email: email.trim()
  });
});

app.post('/api/auth/verify-email', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email wajib diisi.' });

  const user = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email.trim());
  if (!user) return res.status(404).json({ error: 'Email tidak ditemukan.' });

  db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(user.id);
  res.json({ message: 'Email berhasil diverifikasi! Sekarang Anda dapat login.' });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const { email, newPassword } = req.body;
  if (!email || !newPassword) return res.status(400).json({ error: 'Email dan password baru wajib diisi.' });
  const user = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email.trim());
  if (!user) return res.status(404).json({ error: 'Email tidak ditemukan.' });
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id);
  res.json({ message: 'Password berhasil diperbarui! Silakan login dengan password baru.' });
});

app.get('/api/auth/me', authStaff, (req, res) => {
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(req.user.role_id);
  const menus = getMenusForRole(req.user.role_id);
  res.json({
    user: {
      ...req.user,
      role_name: role.name,
      badge_color: role.badge_color
    },
    menus
  });
});

// ==========================================
// DASHBOARD STAF
// ==========================================
app.get('/api/dashboard', authStaff, (req, res) => {
  const totalSiswa = db.prepare('SELECT COUNT(*) as c FROM students').get().c;
  const totalPengguna = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const totalKelas = db.prepare('SELECT COUNT(*) as c FROM kelas').get().c;
  const totalJurusan = db.prepare('SELECT COUNT(*) as c FROM jurusan').get().c;

  const today = getTodayDate();
  const monthPrefix = today.slice(0, 7);

  const pendingLeaves = db.prepare(`
    SELECT lr.*, s.nama as student_name, s.nis, k.nama_kelas
    FROM leave_requests lr
    JOIN students s ON s.id = lr.student_id
    JOIN kelas k ON k.id = s.kelas_id
    WHERE lr.tanggal LIKE ?
    ORDER BY CASE WHEN lr.status = 'Menunggu Konfirmasi' THEN 0 ELSE 1 END, lr.id DESC
    LIMIT 6
  `).all(`${monthPrefix}%`);

  const todayAttendance = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM attendance_logs
    WHERE tanggal = ?
    GROUP BY status
  `).all(today);

  res.json({
    stats: {
      totalSiswa,
      totalPengguna,
      totalKelas,
      totalJurusan
    },
    pendingLeaves,
    todayAttendance,
    today
  });
});

// ==========================================
// C. MENU MANAGEMENT
// ==========================================
app.get('/api/menu-management', authStaff, (req, res) => {
  const roles = db.prepare('SELECT * FROM roles ORDER BY id ASC').all();
  const menus = db.prepare('SELECT * FROM menus ORDER BY sort_order ASC').all();
  const subMenus = db.prepare('SELECT * FROM sub_menus ORDER BY menu_id ASC, sort_order ASC').all();
  const menuAccess = db.prepare('SELECT * FROM role_menu_access').all();
  const subAccess = db.prepare('SELECT * FROM role_submenu_access').all();

  res.json({ roles, menus, subMenus, menuAccess, subAccess });
});

app.put('/api/menu-management/access', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator yang dapat mengubah hak akses menu.' });
  const { type, role_id, target_id, has_access } = req.body;
  const val = has_access ? 1 : 0;

  if (type === 'menu') {
    db.prepare(`
      INSERT INTO role_menu_access (role_id, menu_id, has_access) VALUES (?, ?, ?)
      ON CONFLICT(role_id, menu_id) DO UPDATE SET has_access = excluded.has_access
    `).run(role_id, target_id, val);
  } else if (type === 'submenu') {
    db.prepare(`
      INSERT INTO role_submenu_access (role_id, sub_menu_id, has_access) VALUES (?, ?, ?)
      ON CONFLICT(role_id, sub_menu_id) DO UPDATE SET has_access = excluded.has_access
    `).run(role_id, target_id, val);
  } else {
    return res.status(400).json({ error: 'Tipe akses tidak valid.' });
  }

  res.json({ message: 'Hak akses berhasil diperbarui.', menus: getMenusForRole(req.user.role_id) });
});

app.post('/api/menu-management/menus', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator.' });
  const { title, menu_key, icon } = req.body;
  if (!title || !menu_key) return res.status(400).json({ error: 'Judul dan key menu wajib diisi.' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM menus').get().m;
  const info = db.prepare('INSERT INTO menus (title, menu_key, icon, sort_order) VALUES (?, ?, ?, ?)').run(title, menu_key, icon || 'circle', maxOrder + 1);
  // Give admin access by default
  db.prepare('INSERT INTO role_menu_access (role_id, menu_id, has_access) VALUES (1, ?, 1)').run(info.lastInsertRowid);
  res.json({ message: 'Menu berhasil ditambahkan.' });
});

app.delete('/api/menu-management/menus/:id', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator.' });
  db.prepare('DELETE FROM menus WHERE id = ?').run(req.params.id);
  res.json({ message: 'Menu berhasil dihapus.' });
});

app.post('/api/menu-management/submenus', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator.' });
  const { menu_id, title, sub_key } = req.body;
  if (!menu_id || !title || !sub_key) return res.status(400).json({ error: 'Semua field wajib diisi.' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM sub_menus WHERE menu_id = ?').get(menu_id).m;
  const info = db.prepare('INSERT INTO sub_menus (menu_id, title, sub_key, sort_order) VALUES (?, ?, ?, ?)').run(menu_id, title, sub_key, maxOrder + 1);
  db.prepare('INSERT INTO role_submenu_access (role_id, sub_menu_id, has_access) VALUES (1, ?, 1)').run(info.lastInsertRowid);
  res.json({ message: 'Sub menu berhasil ditambahkan.' });
});

app.delete('/api/menu-management/submenus/:id', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator.' });
  db.prepare('DELETE FROM sub_menus WHERE id = ?').run(req.params.id);
  res.json({ message: 'Sub menu berhasil dihapus.' });
});

// ==========================================
// D. KELOLA ABSENSI (Libur, Data Absensi, Rekap, Jam Absen)
// ==========================================
app.get('/api/holidays', authStaff, (req, res) => {
  const national = db.prepare('SELECT * FROM holidays_national ORDER BY tanggal DESC').all();
  const weekend = db.prepare('SELECT * FROM holidays_weekend ORDER BY id ASC').all();
  res.json({ national, weekend });
});

app.post('/api/holidays/national', authStaff, (req, res) => {
  const { tanggal, keterangan, status } = req.body;
  if (!tanggal || !keterangan) return res.status(400).json({ error: 'Tanggal dan keterangan wajib diisi.' });
  db.prepare('INSERT INTO holidays_national (tanggal, keterangan, status) VALUES (?, ?, ?)').run(tanggal, keterangan, status || 'Aktif');
  res.json({ message: 'Libur nasional berhasil ditambahkan.' });
});

app.put('/api/holidays/national/:id', authStaff, (req, res) => {
  const { tanggal, keterangan, status } = req.body;
  db.prepare('UPDATE holidays_national SET tanggal = ?, keterangan = ?, status = ? WHERE id = ?')
    .run(tanggal, keterangan, status, req.params.id);
  res.json({ message: 'Libur nasional diperbarui.' });
});

app.delete('/api/holidays/national/:id', authStaff, (req, res) => {
  db.prepare('DELETE FROM holidays_national WHERE id = ?').run(req.params.id);
  res.json({ message: 'Libur nasional dihapus.' });
});

app.put('/api/holidays/weekend/:id', authStaff, (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE holidays_weekend SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ message: 'Status libur weekend diperbarui.' });
});

app.get('/api/attendance-hours', authStaff, (req, res) => {
  const hours = db.prepare('SELECT * FROM attendance_hours ORDER BY id ASC').all();
  res.json(hours);
});

app.put('/api/attendance-hours/:id', authStaff, (req, res) => {
  const { mulai, selesai } = req.body;
  if (!mulai || !selesai) return res.status(400).json({ error: 'Jam mulai dan selesai wajib diisi.' });
  db.prepare('UPDATE attendance_hours SET mulai = ?, selesai = ? WHERE id = ?').run(mulai, selesai, req.params.id);
  res.json({ message: 'Jam absen berhasil diperbarui.' });
});

app.get('/api/attendance/search', authStaff, (req, res) => {
  const { nis, kelas_id, jurusan_id, month } = req.query;
  const targetMonth = month || getTodayDate().slice(0, 7);

  let sql = `
    SELECT s.id, s.nis, s.nama, s.jenis_kelamin, k.nama_kelas, j.nama_jurusan
    FROM students s
    JOIN kelas k ON k.id = s.kelas_id
    JOIN jurusan j ON j.id = k.jurusan_id
    WHERE 1=1
  `;
  const params = [];
  if (nis) {
    sql += ' AND (s.nis LIKE ? OR LOWER(s.nama) LIKE LOWER(?))';
    params.push(`%${nis}%`, `%${nis}%`);
  }
  if (kelas_id) {
    sql += ' AND s.kelas_id = ?';
    params.push(kelas_id);
  }
  if (jurusan_id) {
    sql += ' AND k.jurusan_id = ?';
    params.push(jurusan_id);
  }
  sql += ' ORDER BY s.nama ASC';

  const students = db.prepare(sql).all(...params);
  const logsStmt = db.prepare('SELECT * FROM attendance_logs WHERE student_id = ? AND tanggal LIKE ?');

  const results = students.map(st => ({
    ...st,
    logs: logsStmt.all(st.id, `${targetMonth}%`)
  }));

  res.json({ month: targetMonth, students: results });
});

app.post('/api/attendance/update', authStaff, (req, res) => {
  const { student_id, tanggal, status, keterangan, jam_masuk, jam_keluar } = req.body;
  if (!student_id || !tanggal || !status) return res.status(400).json({ error: 'Siswa, tanggal, dan status wajib diisi.' });

  const existing = db.prepare('SELECT * FROM attendance_logs WHERE student_id = ? AND tanggal = ?').get(student_id, tanggal);
  if (existing) {
    db.prepare(`
      UPDATE attendance_logs
      SET status = ?, keterangan = ?, jam_masuk = COALESCE(?, jam_masuk), jam_keluar = COALESCE(?, jam_keluar), updated_by = ?
      WHERE id = ?
    `).run(status, keterangan || '', jam_masuk || null, jam_keluar || null, req.user.username, existing.id);
  } else {
    db.prepare(`
      INSERT INTO attendance_logs (student_id, tanggal, jam_masuk, jam_keluar, status, keterangan, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(student_id, tanggal, jam_masuk || (status === 'Hadir' || status === 'Terlambat' ? '07:00:00' : null), jam_keluar || null, status, keterangan || '', req.user.username);
  }

  res.json({ message: 'Keterangan absen siswa berhasil diperbarui.' });
});

app.get('/api/attendance/rekap', authStaff, (req, res) => {
  const { kelas_id, jurusan_id, month } = req.query;
  const targetMonth = month || getTodayDate().slice(0, 7);

  let sql = `
    SELECT s.id, s.nis, s.nama, s.jenis_kelamin, k.nama_kelas, j.nama_jurusan
    FROM students s
    JOIN kelas k ON k.id = s.kelas_id
    JOIN jurusan j ON j.id = k.jurusan_id
    WHERE 1=1
  `;
  const params = [];
  if (kelas_id) {
    sql += ' AND s.kelas_id = ?';
    params.push(kelas_id);
  }
  if (jurusan_id) {
    sql += ' AND k.jurusan_id = ?';
    params.push(jurusan_id);
  }
  sql += ' ORDER BY k.nama_kelas ASC, s.nama ASC';

  const students = db.prepare(sql).all(...params);
  const logsStmt = db.prepare('SELECT * FROM attendance_logs WHERE student_id = ? AND tanggal LIKE ?');

  const data = students.map(st => {
    const logs = logsStmt.all(st.id, `${targetMonth}%`);
    const summary = { Hadir: 0, Terlambat: 0, Izin: 0, Sakit: 0, Alpha: 0 };
    const dayMap = {};
    for (const l of logs) {
      const day = parseInt(l.tanggal.split('-')[2], 10);
      dayMap[day] = l;
      if (summary[l.status] !== undefined) summary[l.status]++;
    }
    return { ...st, dayMap, summary };
  });

  res.json({ month: targetMonth, data });
});

// ==========================================
// E. SISWA, KELAS, JURUSAN, DATA IZIN
// ==========================================
app.get('/api/students', authStaff, (req, res) => {
  const { search } = req.query;
  let sql = `
    SELECT s.*, k.nama_kelas, k.tingkat, j.nama_jurusan
    FROM students s
    JOIN kelas k ON k.id = s.kelas_id
    JOIN jurusan j ON j.id = k.jurusan_id
  `;
  const params = [];
  if (search) {
    sql += ' WHERE s.nis LIKE ? OR LOWER(s.nama) LIKE LOWER(?) OR LOWER(k.nama_kelas) LIKE LOWER(?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  sql += ' ORDER BY s.id DESC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/students', authStaff, (req, res) => {
  const { nis, nama, jenis_kelamin, alamat, kelas_id, tanggal_lahir, no_hp } = req.body;
  if (!nis || !nama || !jenis_kelamin || !kelas_id) {
    return res.status(400).json({ error: 'NIS, Nama, Jenis Kelamin, dan Kelas wajib diisi.' });
  }
  const exists = db.prepare('SELECT id FROM students WHERE nis = ?').get(nis.trim());
  if (exists) return res.status(400).json({ error: 'NIS sudah terdaftar.' });

  const kodeUnik = `QR-${nis.trim()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  db.prepare(`
    INSERT INTO students (nis, nama, jenis_kelamin, alamat, kelas_id, tanggal_lahir, no_hp, kode_unik)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(nis.trim(), nama.trim(), jenis_kelamin, alamat || '', kelas_id, tanggal_lahir || '', no_hp || '', kodeUnik);

  res.json({ message: 'Data siswa berhasil ditambahkan.' });
});

app.put('/api/students/:id', authStaff, (req, res) => {
  const { nis, nama, jenis_kelamin, alamat, kelas_id, tanggal_lahir, no_hp } = req.body;
  db.prepare(`
    UPDATE students SET nis = ?, nama = ?, jenis_kelamin = ?, alamat = ?, kelas_id = ?, tanggal_lahir = ?, no_hp = ?
    WHERE id = ?
  `).run(nis, nama, jenis_kelamin, alamat, kelas_id, tanggal_lahir, no_hp, req.params.id);
  res.json({ message: 'Data siswa berhasil diperbarui.' });
});

app.delete('/api/students/:id', authStaff, (req, res) => {
  db.prepare('DELETE FROM students WHERE id = ?').run(req.params.id);
  res.json({ message: 'Data siswa berhasil dihapus.' });
});

app.get('/api/students/perkelas', authStaff, (req, res) => {
  const rows = db.prepare(`
    SELECT k.id, k.nama_kelas, k.tingkat, j.nama_jurusan, COUNT(s.id) as total_siswa
    FROM kelas k
    JOIN jurusan j ON j.id = k.jurusan_id
    LEFT JOIN students s ON s.kelas_id = k.id
    GROUP BY k.id
    ORDER BY k.tingkat ASC, k.nama_kelas ASC
  `).all();
  res.json(rows);
});

app.get('/api/kelas', authStaff, (req, res) => {
  const rows = db.prepare(`
    SELECT k.*, j.nama_jurusan
    FROM kelas k
    JOIN jurusan j ON j.id = k.jurusan_id
    ORDER BY k.tingkat ASC, k.nama_kelas ASC
  `).all();
  res.json(rows);
});

app.post('/api/kelas', authStaff, (req, res) => {
  const { nama_kelas, tingkat, jurusan_id } = req.body;
  if (!nama_kelas || !tingkat || !jurusan_id) return res.status(400).json({ error: 'Semua kolom kelas wajib diisi.' });
  db.prepare('INSERT INTO kelas (nama_kelas, tingkat, jurusan_id) VALUES (?, ?, ?)').run(nama_kelas, tingkat, jurusan_id);
  res.json({ message: 'Kelas berhasil ditambahkan.' });
});

app.put('/api/kelas/:id', authStaff, (req, res) => {
  const { nama_kelas, tingkat, jurusan_id } = req.body;
  db.prepare('UPDATE kelas SET nama_kelas = ?, tingkat = ?, jurusan_id = ? WHERE id = ?').run(nama_kelas, tingkat, jurusan_id, req.params.id);
  res.json({ message: 'Kelas berhasil diperbarui.' });
});

app.delete('/api/kelas/:id', authStaff, (req, res) => {
  try {
    db.prepare('DELETE FROM kelas WHERE id = ?').run(req.params.id);
    res.json({ message: 'Kelas berhasil dihapus.' });
  } catch (err) {
    res.status(400).json({ error: 'Kelas masih memiliki siswa terdaftar.' });
  }
});

app.get('/api/jurusan', authStaff, (req, res) => {
  res.json(db.prepare('SELECT * FROM jurusan ORDER BY id ASC').all());
});

app.post('/api/jurusan', authStaff, (req, res) => {
  const { nama_jurusan } = req.body;
  if (!nama_jurusan) return res.status(400).json({ error: 'Nama jurusan wajib diisi.' });
  db.prepare('INSERT INTO jurusan (nama_jurusan) VALUES (?)').run(nama_jurusan.trim());
  res.json({ message: 'Jurusan berhasil ditambahkan.' });
});

app.put('/api/jurusan/:id', authStaff, (req, res) => {
  const { nama_jurusan } = req.body;
  db.prepare('UPDATE jurusan SET nama_jurusan = ? WHERE id = ?').run(nama_jurusan.trim(), req.params.id);
  res.json({ message: 'Jurusan berhasil diperbarui.' });
});

app.delete('/api/jurusan/:id', authStaff, (req, res) => {
  try {
    db.prepare('DELETE FROM jurusan WHERE id = ?').run(req.params.id);
    res.json({ message: 'Jurusan berhasil dihapus.' });
  } catch (err) {
    res.status(400).json({ error: 'Jurusan masih digunakan oleh kelas.' });
  }
});

app.get('/api/izin', authStaff, (req, res) => {
  const { kelas_id, month } = req.query;
  let sql = `
    SELECT lr.*, s.nama as student_name, s.nis, k.nama_kelas
    FROM leave_requests lr
    JOIN students s ON s.id = lr.student_id
    JOIN kelas k ON k.id = s.kelas_id
    WHERE 1=1
  `;
  const params = [];
  if (kelas_id) {
    sql += ' AND s.kelas_id = ?';
    params.push(kelas_id);
  }
  if (month) {
    sql += ' AND lr.tanggal LIKE ?';
    params.push(`${month}%`);
  }
  sql += ' ORDER BY lr.id DESC';
  res.json(db.prepare(sql).all(...params));
});

app.put('/api/izin/:id/status', authStaff, (req, res) => {
  const { status } = req.body; // 'Diterima' or 'Ditolak'
  if (!['Diterima', 'Ditolak'].includes(status)) {
    return res.status(400).json({ error: 'Status tidak valid.' });
  }
  const reqData = db.prepare('SELECT * FROM leave_requests WHERE id = ?').get(req.params.id);
  if (!reqData) return res.status(404).json({ error: 'Data izin tidak ditemukan.' });

  db.prepare('UPDATE leave_requests SET status = ?, approved_by = ? WHERE id = ?').run(status, req.user.username, reqData.id);

  // Sync to attendance_logs
  const attStatus = status === 'Diterima' ? (reqData.alasan === 'Sakit' ? 'Sakit' : 'Izin') : 'Alpha';
  const existingLog = db.prepare('SELECT id FROM attendance_logs WHERE student_id = ? AND tanggal = ?').get(reqData.student_id, reqData.tanggal);
  if (existingLog) {
    db.prepare('UPDATE attendance_logs SET status = ?, keterangan = ?, updated_by = ? WHERE id = ?')
      .run(attStatus, `Izin ${status}: ${reqData.keterangan}`, req.user.username, existingLog.id);
  } else {
    db.prepare('INSERT INTO attendance_logs (student_id, tanggal, status, keterangan, updated_by) VALUES (?, ?, ?, ?, ?)')
      .run(reqData.student_id, reqData.tanggal, attStatus, `Izin ${status}: ${reqData.keterangan}`, req.user.username);
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(reqData.student_id);
  if (student) notifyLeaveWA(student, reqData, status);

  res.json({ message: `Pengajuan izin berhasil ${status.toLowerCase()}.` });
});

// ==========================================
// F. KELOLA DATA USERS (STAF & LOGIN SISWA)
// ==========================================
app.get('/api/users/staff', authStaff, (req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.username, u.email, u.role_id, u.is_active, u.email_verified, u.created_at, r.name as role_name, r.badge_color
    FROM users u
    JOIN roles r ON r.id = u.role_id
    ORDER BY u.id ASC
  `).all();
  res.json(rows);
});

app.put('/api/users/staff/:id', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator yang dapat mengatur user.' });
  const { username, role_id, is_active } = req.body;
  db.prepare('UPDATE users SET username = COALESCE(?, username), role_id = COALESCE(?, role_id), is_active = COALESCE(?, is_active) WHERE id = ?')
    .run(username || null, role_id || null, is_active !== undefined ? (is_active ? 1 : 0) : null, req.params.id);
  res.json({ message: 'Data user petugas berhasil diperbarui.' });
});

app.delete('/api/users/staff/:id', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator.' });
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: 'Tidak dapat menghapus akun sendiri.' });
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: 'User petugas berhasil dihapus.' });
});

app.get('/api/users/students', authStaff, (req, res) => {
  const rows = db.prepare(`
    SELECT s.id, s.nis, s.nama, s.email, s.is_active, s.kode_unik, k.nama_kelas
    FROM students s
    JOIN kelas k ON k.id = s.kelas_id
    ORDER BY s.id ASC
  `).all();
  res.json(rows);
});

app.put('/api/users/students/:id', authStaff, (req, res) => {
  const { is_active, email } = req.body;
  db.prepare('UPDATE students SET is_active = COALESCE(?, is_active), email = COALESCE(?, email) WHERE id = ?')
    .run(is_active !== undefined ? (is_active ? 1 : 0) : null, email || null, req.params.id);
  res.json({ message: 'Data login siswa diperbarui.' });
});

// ==========================================
// G. PORTAL SISWA & KAITKAN NIS & KAMERA QR
// ==========================================
app.post('/api/student/auth/link', (req, res) => {
  const { nis, email, password } = req.body;
  if (!nis || !email || !password) return res.status(400).json({ error: 'NIS, Email, dan Password wajib diisi.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password minimal 6 karakter.' });

  const student = db.prepare('SELECT * FROM students WHERE nis = ?').get(nis.trim());
  if (!student) return res.status(404).json({ error: 'NIS tidak ditemukan di data sekolah. Hubungi Admin/Wali Kelas.' });
  if (student.is_active) return res.status(400).json({ error: 'NIS ini sudah dikaitkan dengan akun dan sudah aktif. Silakan langsung login.' });

  const hash = bcrypt.hashSync(password, 10);
  db.prepare('UPDATE students SET email = ?, password_hash = ?, is_active = 1 WHERE id = ?')
    .run(email.trim(), hash, student.id);

  res.json({
    message: `Berhasil! NIS ${student.nis} (${student.nama}) telah dikaitkan & diverifikasi (is_active = 1). Silakan login sekarang.`
  });
});

app.post('/api/student/auth/login', (req, res) => {
  const { identifier, password } = req.body; // bisa NIS atau Email
  if (!identifier || !password) return res.status(400).json({ error: 'NIS/Email dan Password wajib diisi.' });

  const student = db.prepare(`
    SELECT s.*, k.nama_kelas, j.nama_jurusan
    FROM students s
    JOIN kelas k ON k.id = s.kelas_id
    JOIN jurusan j ON j.id = k.jurusan_id
    WHERE s.nis = ? OR LOWER(s.email) = LOWER(?)
  `).get(identifier.trim(), identifier.trim());

  if (!student) return res.status(401).json({ error: 'NIS atau Email tidak ditemukan.' });
  if (!student.is_active || !student.password_hash) {
    return res.status(403).json({ error: 'Akun belum diaktifkan. Silakan gunakan menu "Kaitkan NIS dengan Akun" terlebih dahulu.' });
  }
  if (!bcrypt.compareSync(password, student.password_hash)) {
    return res.status(401).json({ error: 'Password salah.' });
  }

  const token = jwt.sign({ id: student.id, nis: student.nis, type: 'student' }, JWT_SECRET, { expiresIn: '24h' });
  res.json({
    token,
    student: {
      id: student.id,
      nis: student.nis,
      nama: student.nama,
      kelas: student.nama_kelas,
      jurusan: student.nama_jurusan,
      email: student.email,
      kode_unik: student.kode_unik
    }
  });
});

app.get('/api/student/me', authStudent, async (req, res) => {
  const student = db.prepare(`
    SELECT s.*, k.nama_kelas, j.nama_jurusan
    FROM students s
    JOIN kelas k ON k.id = s.kelas_id
    JOIN jurusan j ON j.id = k.jurusan_id
    WHERE s.id = ?
  `).get(req.student.id);

  const qrDataUrl = await QRCode.toDataURL(student.kode_unik, {
    width: 320,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' }
  });

  const today = getTodayDate();
  const natHoliday = db.prepare("SELECT * FROM holidays_national WHERE tanggal = ? AND status = 'Aktif'").get(today);
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayDayName = dayNames[new Date().getDay()];
  const wkHoliday = db.prepare("SELECT * FROM holidays_weekend WHERE hari = ? AND status = 'Aktif'").get(todayDayName);

  const todayLog = db.prepare('SELECT * FROM attendance_logs WHERE student_id = ? AND tanggal = ?').get(student.id, today);

  res.json({
    student: {
      id: student.id,
      nis: student.nis,
      nama: student.nama,
      jenis_kelamin: student.jenis_kelamin,
      alamat: student.alamat,
      nama_kelas: student.nama_kelas,
      nama_jurusan: student.nama_jurusan,
      email: student.email,
      kode_unik: student.kode_unik
    },
    qrDataUrl,
    holidayToday: natHoliday ? natHoliday.keterangan : (wkHoliday ? `Libur Akhir Pekan (${todayDayName})` : null),
    todayLog
  });
});

app.get('/api/student/attendance', authStudent, (req, res) => {
  const month = req.query.month || getTodayDate().slice(0, 7);
  const logs = db.prepare('SELECT * FROM attendance_logs WHERE student_id = ? AND tanggal LIKE ? ORDER BY tanggal DESC').all(req.student.id, `${month}%`);
  const leaves = db.prepare('SELECT * FROM leave_requests WHERE student_id = ? AND tanggal LIKE ? ORDER BY id DESC').all(req.student.id, `${month}%`);
  const holidays = db.prepare("SELECT * FROM holidays_national WHERE tanggal LIKE ? AND status = 'Aktif'").all(`${month}%`);
  res.json({ month, logs, leaves, holidays });
});

app.post('/api/student/izin', authStudent, upload.single('bukti'), (req, res) => {
  const { tanggal, alasan, keterangan } = req.body;
  if (!tanggal || !alasan) return res.status(400).json({ error: 'Tanggal dan alasan izin wajib diisi.' });
  const buktiUrl = req.file ? `/uploads/${req.file.filename}` : '';
  db.prepare('INSERT INTO leave_requests (student_id, tanggal, alasan, keterangan, bukti_url, status) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.student.id, tanggal, alasan, keterangan || '', buktiUrl, 'Menunggu Konfirmasi');
  res.json({ message: 'Pengajuan izin berhasil dikirim! Menunggu persetujuan Wali Kelas/Guru agar tidak dianggap Alpa.' });
});

app.post('/api/student/change-password', authStudent, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) return res.status(400).json({ error: 'Password lama dan baru wajib diisi.' });
  if (!bcrypt.compareSync(oldPassword, req.student.password_hash)) {
    return res.status(400).json({ error: 'Password lama salah.' });
  }
  if (newPassword.length < 6) return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE students SET password_hash = ? WHERE id = ?').run(hash, req.student.id);
  res.json({ message: 'Password berhasil diubah!' });
});

// ==========================================
// CAMERA QR SCANNING ENDPOINTS
// ==========================================
function getActiveSessionInfo(modeOverride) {
  const hours = db.prepare('SELECT * FROM attendance_hours').all();
  if (modeOverride && ['Masuk', 'Terlambat', 'Keluar'].includes(modeOverride)) {
    return { active: true, tipe: modeOverride, remainingSeconds: 3600, isDemo: true, hours };
  }

  const nowSec = timeToSeconds(getCurrentTimeStr());
  for (const h of hours) {
    const startSec = timeToSeconds(h.mulai);
    const endSec = timeToSeconds(h.selesai);
    if (nowSec >= startSec && nowSec <= endSec) {
      return {
        active: true,
        tipe: h.tipe,
        remainingSeconds: endSec - nowSec,
        isDemo: false,
        hours
      };
    }
  }
  return { active: false, tipe: null, remainingSeconds: 0, isDemo: false, hours };
}

app.get('/api/camera/status', (req, res) => {
  const today = getTodayDate();
  const natHoliday = db.prepare("SELECT * FROM holidays_national WHERE tanggal = ? AND status = 'Aktif'").get(today);
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayDayName = dayNames[new Date().getDay()];
  const wkHoliday = db.prepare("SELECT * FROM holidays_weekend WHERE hari = ? AND status = 'Aktif'").get(todayDayName);

  const session = getActiveSessionInfo(req.query.mode);
  const recentScans = db.prepare(`
    SELECT al.*, s.nama, s.nis, k.nama_kelas
    FROM attendance_logs al
    JOIN students s ON s.id = al.student_id
    JOIN kelas k ON k.id = s.kelas_id
    WHERE al.tanggal = ?
    ORDER BY al.id DESC LIMIT 8
  `).all(today);

  res.json({
    today,
    currentTime: getCurrentTimeStr(),
    holiday: natHoliday ? natHoliday.keterangan : (wkHoliday ? `Libur ${todayDayName}` : null),
    session,
    recentScans
  });
});

app.post('/api/camera/scan', (req, res) => {
  const { qr_code, mode_override } = req.body;
  if (!qr_code) return res.status(400).json({ status: 'error', message: 'Kode QR tidak terbaca.' });

  const today = getTodayDate();
  const nowTime = getCurrentTimeStr();
  const session = getActiveSessionInfo(mode_override);

  if (!session.active) {
    return res.status(400).json({
      status: 'closed',
      message: 'Kamera absen sedang tidak aktif karena di luar jadwal Jam Absen. Gunakan Mode Simulasi untuk pengujian di luar jam.'
    });
  }

  const student = db.prepare(`
    SELECT s.*, k.nama_kelas, j.nama_jurusan
    FROM students s
    JOIN kelas k ON k.id = s.kelas_id
    JOIN jurusan j ON j.id = k.jurusan_id
    WHERE s.kode_unik = ? OR s.nis = ?
  `).get(qr_code.trim(), qr_code.trim());

  if (!student) {
    return res.status(404).json({
      status: 'not_found',
      message: `QR Code "${qr_code}" tidak dikenali dalam sistem!`
    });
  }

  const existing = db.prepare('SELECT * FROM attendance_logs WHERE student_id = ? AND tanggal = ?').get(student.id, today);

  if (session.tipe === 'Masuk' || session.tipe === 'Terlambat') {
    if (existing && existing.jam_masuk) {
      return res.json({
        status: 'already_in',
        student,
        message: 'Kamu sudah absen masuk hari ini, selamat beraktivitas :)'
      });
    }

    const attStatus = session.tipe === 'Terlambat' ? 'Terlambat' : 'Hadir';
    if (existing) {
      db.prepare('UPDATE attendance_logs SET jam_masuk = ?, status = ?, updated_by = ? WHERE id = ?')
        .run(nowTime, attStatus, 'System QR', existing.id);
    } else {
      db.prepare('INSERT INTO attendance_logs (student_id, tanggal, jam_masuk, status, keterangan, updated_by) VALUES (?, ?, ?, ?, ?, ?)')
        .run(student.id, today, nowTime, attStatus, session.tipe === 'Terlambat' ? 'Absen saat jam terlambat' : 'Tepat waktu', 'System QR');
    }

    notifyAttendanceWA(student, session.tipe, nowTime, attStatus);

    return res.json({
      status: 'success_in',
      student,
      jam: nowTime,
      attStatus,
      message: `Berhasil Absen ${session.tipe}! Selamat belajar, ${student.nama} (${student.nama_kelas}).`
    });
  }

  if (session.tipe === 'Keluar') {
    if (!existing || !existing.jam_masuk) {
      return res.status(400).json({
        status: 'no_checkin',
        student,
        message: 'Kamu tidak bisa absen keluar, karena tidak ada data absen masuk kamu hari ini!'
      });
    }
    if (existing.jam_keluar) {
      return res.json({
        status: 'already_out',
        student,
        message: 'Kamu sudah absen keluar hari ini. Hati-hati di jalan!'
      });
    }

    db.prepare('UPDATE attendance_logs SET jam_keluar = ?, updated_by = ? WHERE id = ?')
      .run(nowTime, 'System QR', existing.id);

    notifyAttendanceWA(student, 'Keluar', nowTime, existing.status);

    return res.json({
      status: 'success_out',
      student,
      jam: nowTime,
      message: `Berhasil Absen Keluar pada ${nowTime}! Hati-hati di jalan, ${student.nama}.`
    });
  }
});

// ==========================================
// WHATSAPP FONNTE SETTINGS & TEST
// ==========================================
app.get('/api/wa/settings', authStaff, (req, res) => {
  res.json(getWaSettings());
});

app.put('/api/wa/settings', authStaff, (req, res) => {
  if (req.user.role_id !== 1) return res.status(403).json({ error: 'Hanya Administrator yang dapat mengubah pengaturan WhatsApp.' });
  const { token, is_enabled, send_to_student, admin_target } = req.body;
  db.prepare(`
    UPDATE wa_settings
    SET token = ?, is_enabled = ?, send_to_student = ?, admin_target = ?
    WHERE id = 1
  `).run(token || '', is_enabled ? 1 : 0, send_to_student ? 1 : 0, admin_target || '');
  res.json({ message: 'Pengaturan WhatsApp Fonnte berhasil disimpan!', settings: getWaSettings() });
});

app.post('/api/wa/test', authStaff, async (req, res) => {
  const { target, message } = req.body;
  if (!target) return res.status(400).json({ error: 'Nomor WhatsApp tujuan wajib diisi.' });
  const result = await sendFonnteMessage(
    target,
    message || '*Tes Koneksi Fonnte*\nNotifikasi WhatsApp dari PresentSiswa berhasil terhubung!'
  );
  if (result && result.status) {
    res.json({ message: 'Pesan tes berhasil dikirim ke WhatsApp via Fonnte!', detail: result });
  } else {
    res.status(400).json({ error: result?.reason || result?.detail || 'Gagal mengirim pesan via Fonnte. Cek token & status device Fonnte Anda.' });
  }
});

// Fallback to SPA index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server Sistem Absensi QR berjalan di http://localhost:${PORT}`);
});
