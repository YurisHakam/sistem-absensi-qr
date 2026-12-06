const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const dbPath = path.join(__dirname, 'absensi.db');
const db = new DatabaseSync(dbPath);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON;');

function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      badge_color TEXT DEFAULT '#6366f1'
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role_id INTEGER NOT NULL DEFAULT 2,
      is_active INTEGER NOT NULL DEFAULT 1,
      email_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (role_id) REFERENCES roles(id)
    );

    CREATE TABLE IF NOT EXISTS menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      menu_key TEXT NOT NULL UNIQUE,
      icon TEXT DEFAULT 'circle',
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sub_menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      menu_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      sub_key TEXT NOT NULL UNIQUE,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (menu_id) REFERENCES menus(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS role_menu_access (
      role_id INTEGER NOT NULL,
      menu_id INTEGER NOT NULL,
      has_access INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (role_id, menu_id),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_id) REFERENCES menus(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS role_submenu_access (
      role_id INTEGER NOT NULL,
      sub_menu_id INTEGER NOT NULL,
      has_access INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (role_id, sub_menu_id),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (sub_menu_id) REFERENCES sub_menus(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS jurusan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_jurusan TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS kelas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_kelas TEXT NOT NULL,
      tingkat TEXT NOT NULL,
      jurusan_id INTEGER NOT NULL,
      FOREIGN KEY (jurusan_id) REFERENCES jurusan(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nis TEXT NOT NULL UNIQUE,
      nama TEXT NOT NULL,
      jenis_kelamin TEXT NOT NULL,
      alamat TEXT DEFAULT '',
      kelas_id INTEGER NOT NULL,
      tanggal_lahir TEXT DEFAULT '',
      no_hp TEXT DEFAULT '',
      kode_unik TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT NULL,
      password_hash TEXT DEFAULT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (kelas_id) REFERENCES kelas(id)
    );

    CREATE TABLE IF NOT EXISTS holidays_national (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      keterangan TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Aktif'
    );

    CREATE TABLE IF NOT EXISTS holidays_weekend (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hari TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'Aktif'
    );

    CREATE TABLE IF NOT EXISTS attendance_hours (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipe TEXT NOT NULL UNIQUE,
      mulai TEXT NOT NULL,
      selesai TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      tanggal TEXT NOT NULL,
      jam_masuk TEXT DEFAULT NULL,
      jam_keluar TEXT DEFAULT NULL,
      status TEXT NOT NULL DEFAULT 'Hadir',
      keterangan TEXT DEFAULT '',
      updated_by TEXT DEFAULT 'System QR',
      UNIQUE(student_id, tanggal),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS leave_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      tanggal TEXT NOT NULL,
      alasan TEXT NOT NULL,
      keterangan TEXT DEFAULT '',
      bukti_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Menunggu Konfirmasi',
      approved_by TEXT DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wa_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      token TEXT NOT NULL DEFAULT '',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      send_to_student INTEGER NOT NULL DEFAULT 1,
      admin_target TEXT DEFAULT ''
    );
  `);

  // Ensure wa_settings row exists even on existing DB
  db.prepare(`
    INSERT OR IGNORE INTO wa_settings (id, token, is_enabled, send_to_student, admin_target)
    VALUES (1, '2CJReSoVZUxjsroqZ2v8', 1, 1, '')
  `).run();

  // Ensure sub_menu notif_wa exists even on existing DB
  const hasNotifSub = db.prepare("SELECT id FROM sub_menus WHERE sub_key = 'notif_wa'").get();
  if (!hasNotifSub) {
    const kaMenu = db.prepare("SELECT id FROM menus WHERE menu_key = 'kelola_absensi'").get();
    if (kaMenu) {
      const info = db.prepare("INSERT INTO sub_menus (menu_id, title, sub_key, sort_order) VALUES (?, 'Notif WhatsApp', 'notif_wa', 5)").run(kaMenu.id);
      db.prepare('INSERT OR IGNORE INTO role_submenu_access (role_id, sub_menu_id, has_access) VALUES (1, ?, 1)').run(info.lastInsertRowid);
    }
  }

  // Check if already seeded
  const roleCount = db.prepare('SELECT COUNT(*) as c FROM roles').get().c;
  if (roleCount > 0) return;

  console.log('Seeding initial database...');

  // 1. Roles
  const insertRole = db.prepare('INSERT INTO roles (id, name, badge_color) VALUES (?, ?, ?)');
  insertRole.run(1, 'Administrator', '#7c3aed');
  insertRole.run(2, 'Wali Kelas', '#2563eb');
  insertRole.run(3, 'Guru', '#0891b2');

  // 2. Users (Staf)
  const defaultPass = bcrypt.hashSync('123456', 10);
  const insertUser = db.prepare('INSERT INTO users (username, email, password_hash, role_id, is_active, email_verified) VALUES (?, ?, ?, ?, ?, ?)');
  insertUser.run('Helmi Tazkia', 'Admin@gmail.com', defaultPass, 1, 1, 1);
  insertUser.run('Asep Setiawan', 'Petugas@gmail.com', defaultPass, 2, 1, 1);
  insertUser.run('Fauzan Ahmad', 'guru@gmail.com', defaultPass, 3, 1, 1);

  // 3. Menus & SubMenus
  const insertMenu = db.prepare('INSERT INTO menus (id, title, menu_key, icon, sort_order) VALUES (?, ?, ?, ?, ?)');
  insertMenu.run(1, 'Beranda', 'dashboard', 'layout-dashboard', 1);
  insertMenu.run(2, 'Kelola Menu', 'menu_management', 'sliders', 2);
  insertMenu.run(3, 'Kelola Absensi', 'kelola_absensi', 'calendar-check', 3);
  insertMenu.run(4, 'Siswa', 'siswa', 'graduation-cap', 4);
  insertMenu.run(5, 'Users', 'users', 'users', 5);

  const insertSub = db.prepare('INSERT INTO sub_menus (id, menu_id, title, sub_key, sort_order) VALUES (?, ?, ?, ?, ?)');
  // Kelola Absensi (menu_id = 3)
  insertSub.run(1, 3, 'Atur Libur', 'atur_libur', 1);
  insertSub.run(2, 3, 'Data Absensi', 'data_absensi', 2);
  insertSub.run(3, 3, 'Rekap Absen', 'rekap_absen', 3);
  insertSub.run(4, 3, 'Jam Absen', 'jam_absen', 4);
  // Siswa (menu_id = 4)
  insertSub.run(5, 4, 'Data Seluruh Siswa', 'data_siswa', 1);
  insertSub.run(6, 4, 'Kelas & Jurusan', 'kelas_jurusan', 2);
  insertSub.run(7, 4, 'Siswa Perkelas', 'siswa_perkelas', 3);
  insertSub.run(8, 4, 'Data Izin', 'data_izin', 4);
  // Users (menu_id = 5)
  insertSub.run(9, 5, 'Data User Petugas', 'data_users_petugas', 1);
  insertSub.run(10, 5, 'Data Login Siswa', 'data_login_siswa', 2);

  // Access matrix
  const insertMenuAccess = db.prepare('INSERT INTO role_menu_access (role_id, menu_id, has_access) VALUES (?, ?, ?)');
  const menuMatrix = {
    1: [1, 2, 3, 4, 5],       // Admin: all
    2: [1, 3, 4],             // Wali Kelas: Beranda, Kelola Absensi, Siswa
    3: [1, 3, 4]              // Guru: Beranda, Kelola Absensi, Siswa
  };
  for (let r = 1; r <= 3; r++) {
    for (let m = 1; m <= 5; m++) {
      insertMenuAccess.run(r, m, menuMatrix[r].includes(m) ? 1 : 0);
    }
  }

  const insertSubAccess = db.prepare('INSERT INTO role_submenu_access (role_id, sub_menu_id, has_access) VALUES (?, ?, ?)');
  const subMatrix = {
    1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], // Admin: all
    2: [2, 3, 4, 5, 7, 8],              // Wali Kelas
    3: [2, 3, 5, 7, 8]                  // Guru
  };
  for (let r = 1; r <= 3; r++) {
    for (let s = 1; s <= 10; s++) {
      insertSubAccess.run(r, s, subMatrix[r].includes(s) ? 1 : 0);
    }
  }

  // 4. Jurusan
  const insertJurusan = db.prepare('INSERT INTO jurusan (id, nama_jurusan) VALUES (?, ?)');
  insertJurusan.run(1, 'IPA');
  insertJurusan.run(2, 'IPS');
  insertJurusan.run(3, 'Agama');

  // 5. Kelas
  const insertKelas = db.prepare('INSERT INTO kelas (id, nama_kelas, tingkat, jurusan_id) VALUES (?, ?, ?, ?)');
  insertKelas.run(1, 'X IPA 1', 'X', 1);
  insertKelas.run(2, 'X IPS 1', 'X', 2);
  insertKelas.run(3, 'XI IPA 1', 'XI', 1);
  insertKelas.run(4, 'XI IPS 1', 'XI', 2);
  insertKelas.run(5, 'XI Agama 1', 'XI', 3);
  insertKelas.run(6, 'XII IPA 1', 'XII', 1);
  insertKelas.run(7, 'XII IPS 1', 'XII', 2);

  // 6. Students
  const insertStudent = db.prepare(`
    INSERT INTO students (nis, nama, jenis_kelamin, alamat, kelas_id, tanggal_lahir, no_hp, kode_unik, email, password_hash, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const studentPass = bcrypt.hashSync('123456', 10);
  const seedStudents = [
    ['7939006491', 'Citra Wahyuni', 'Perempuan', 'Jl. Merdeka No. 12, Bandung', 1, '2008-05-14', '08129937388', 'QR-7939006491-CITRA', 'citra@siswa.sch.id', studentPass, 1],
    ['4977568152', 'Lukman Hakim', 'Laki-laki', 'Jl. Sentot Alibasa No. 698, Bitung', 1, '2008-08-21', '08129937389', 'QR-4977568152-LUKMAN', 'lukman@siswa.sch.id', studentPass, 1],
    ['6607822750', 'Ellis Gasti Usada', 'Perempuan', 'Jl. Ahmad Yani No. 45, Surabaya', 1, '2008-03-11', '089522811620', 'QR-6607822750-ELLIS', null, null, 0],
    ['8982334050', 'Rahayu Vera Mayasari', 'Perempuan', 'Gg. Ikan No. 322, Pontianak', 2, '2008-11-02', '089522811621', 'QR-8982334050-RAHAYU', 'rahayu@siswa.sch.id', studentPass, 1],
    ['9841904462', 'Adikara Tarihoran', 'Laki-laki', 'Jl. Sudirman No. 88, Jakarta', 1, '2008-01-19', '081345678901', 'QR-9841904462-ADIKARA', null, null, 0],
    ['1419856324', 'Ani Aryani', 'Perempuan', 'Jl. Diponegoro No. 15, Semarang', 1, '2008-07-30', '081345678902', 'QR-1419856324-ANI', 'ani@siswa.sch.id', studentPass, 1],
    ['9478363596', 'Aurora Mayasari', 'Perempuan', 'Jl. Gatot Subroto No. 23, Medan', 3, '2007-04-12', '081345678903', 'QR-9478363596-AURORA', null, null, 0],
    ['3648033580', 'Banawa Latupono', 'Laki-laki', 'Jl. Pattimura No. 9, Ambon', 3, '2007-09-25', '081345678904', 'QR-3648033580-BANAWA', 'banawa@siswa.sch.id', studentPass, 1],
    ['1204117091', 'Makuta Budiman', 'Laki-laki', 'Jl. Asia Afrika No. 77, Bandung', 4, '2007-06-18', '081345678905', 'QR-1204117091-MAKUTA', 'makuta@siswa.sch.id', studentPass, 1],
    ['4080799228', 'Sadina Mala Yolanda', 'Perempuan', 'Jl. Malioboro No. 50, Yogyakarta', 5, '2007-12-05', '081345678906', 'QR-4080799228-SADINA', null, null, 0],
    ['8656672099', 'Kamal Wijaya', 'Laki-laki', 'Jl. Pemuda No. 31, Jakarta', 6, '2006-02-28', '081345678907', 'QR-8656672099-KAMAL', 'kamal@siswa.sch.id', studentPass, 1],
    ['7751234098', 'Jelita Susanti', 'Perempuan', 'Jl. Kartini No. 14, Solo', 7, '2006-10-10', '081345678908', 'QR-7751234098-JELITA', 'jelita@siswa.sch.id', studentPass, 1],
  ];
  for (const s of seedStudents) {
    insertStudent.run(...s);
  }

  // 7. Holidays
  const insertNat = db.prepare('INSERT INTO holidays_national (tanggal, keterangan, status) VALUES (?, ?, ?)');
  insertNat.run('2026-12-25', 'Hari Raya Natal', 'Aktif');
  insertNat.run('2026-08-17', 'Libur Hari Kemerdekaan RI', 'Aktif');

  const insertWk = db.prepare('INSERT INTO holidays_weekend (hari, status) VALUES (?, ?)');
  insertWk.run('Sabtu', 'Nonaktif');
  insertWk.run('Minggu', 'Aktif');

  // 8. Attendance Hours
  const insertHr = db.prepare('INSERT INTO attendance_hours (tipe, mulai, selesai) VALUES (?, ?, ?)');
  insertHr.run('Masuk', '06:15:00', '07:15:00');
  insertHr.run('Terlambat', '07:15:01', '08:30:00');
  insertHr.run('Keluar', '15:00:00', '17:00:00');

  // 9. Seed Attendance Logs for current month
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const insertLog = db.prepare('INSERT INTO attendance_logs (student_id, tanggal, jam_masuk, jam_keluar, status, keterangan, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)');
  
  const sampleDays = [1, 2, 3, 4, 5, 8, 9, 10];
  for (const day of sampleDays) {
    if (day > now.getDate()) continue;
    const dStr = `${ym}-${String(day).padStart(2, '0')}`;
    insertLog.run(1, dStr, '06:45:12', '15:25:00', 'Hadir', 'Tepat waktu', 'System QR');
    insertLog.run(2, dStr, day === 3 ? '07:35:00' : '06:50:10', '15:30:00', day === 3 ? 'Terlambat' : 'Hadir', '', 'System QR');
    insertLog.run(4, dStr, '06:55:00', '15:20:00', 'Hadir', '', 'System QR');
    insertLog.run(6, dStr, '07:05:00', null, 'Hadir', 'Belum absen keluar', 'System QR');
  }

  // 10. Seed Leave Requests
  const todayStr = `${ym}-${String(now.getDate()).padStart(2, '0')}`;
  const insertLeave = db.prepare('INSERT INTO leave_requests (student_id, tanggal, alasan, keterangan, bukti_url, status) VALUES (?, ?, ?, ?, ?, ?)');
  insertLeave.run(1, todayStr, 'Sakit', 'Demam tinggi dan batuk sejak semalam, mohon izin istirahat di rumah.', '', 'Menunggu Konfirmasi');
  insertLeave.run(12, todayStr, 'Izin', 'Mengikuti lomba karya ilmiah tingkat provinsi mewakili sekolah.', '', 'Menunggu Konfirmasi');
  insertLeave.run(2, `${ym}-05`, 'Sakit', 'Periksa ke dokter gigi.', '', 'Diterima');

  console.log('Database seeded successfully!');
}

module.exports = { db, initDB };
