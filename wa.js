const { db } = require('./db');

function getWaSettings() {
  return db.prepare('SELECT * FROM wa_settings WHERE id = 1').get();
}

function normalizePhone(phone) {
  if (!phone) return '';
  let p = String(phone).replace(/[^0-9]/g, '');
  if (p.startsWith('0')) p = '62' + p.slice(1);
  return p;
}

async function sendFonnteMessage(target, message, customToken = null) {
  const settings = getWaSettings();
  const token = customToken || (settings ? settings.token : '');
  const cleanTarget = normalizePhone(target);

  if (!token || !cleanTarget) {
    return { status: false, reason: 'Token atau nomor tujuan kosong.' };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('target', cleanTarget);
    formData.append('message', message);
    formData.append('countryCode', '62');

    const res = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        'Authorization': token
      },
      body: formData
    });

    const data = await res.json().catch(() => ({}));
    return data;
  } catch (err) {
    console.error('[Fonnte Error]', err.message);
    return { status: false, reason: err.message };
  }
}

async function dispatchNotifications(studentNoHp, message) {
  const settings = getWaSettings();
  if (!settings || !settings.is_enabled || !settings.token) return;

  const targets = new Set();
  if (settings.send_to_student && studentNoHp) {
    const p = normalizePhone(studentNoHp);
    if (p) targets.add(p);
  }
  if (settings.admin_target) {
    // Support comma-separated numbers for admin/wali targets
    settings.admin_target.split(',').forEach(num => {
      const p = normalizePhone(num);
      if (p) targets.add(p);
    });
  }

  for (const t of targets) {
    sendFonnteMessage(t, message, settings.token)
      .then(r => console.log(`[WA Fonnte -> ${t}]`, r.status ? 'Terkirim' : r.reason || r.detail || r))
      .catch(e => console.error(`[WA Fonnte -> ${t}] Gagal:`, e.message));
  }
}

function notifyAttendanceWA(student, tipe, jam, attStatus) {
  const msg =
    `*PresentSiswa — Notifikasi Absensi QR*\n\n` +
    `Nama : *${student.nama}*\n` +
    `NIS : ${student.nis}\n` +
    `Kelas : ${student.nama_kelas}\n` +
    `Jenis Absen : *Absen ${tipe}*\n` +
    `Waktu : ${jam}\n` +
    `Status : *${attStatus}*\n\n` +
    `_Pesan otomatis dari Sistem Absensi Siswa Via QR._`;

  dispatchNotifications(student.no_hp, msg);
}

function notifyLeaveWA(student, leave, newStatus) {
  const msg =
    `*PresentSiswa — Status Pengajuan Izin*\n\n` +
    `Nama : *${student.nama}*\n` +
    `NIS : ${student.nis}\n` +
    `Tanggal : ${leave.tanggal}\n` +
    `Alasan : ${leave.alasan}\n` +
    `Status : *${newStatus}*\n\n` +
    `_Pesan otomatis dari Sistem Absensi Siswa Via QR._`;

  dispatchNotifications(student.no_hp, msg);
}

module.exports = {
  getWaSettings,
  sendFonnteMessage,
  notifyAttendanceWA,
  notifyLeaveWA
};
