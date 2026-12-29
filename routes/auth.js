// Kimlik Doğrulama Rotaları: Kayıt, giriş, çıkış ve şifre sıfırlama işlemleri
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const db = require('../database/db');

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim());
const hashCode = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');

// Yeni kullanıcı kaydı (aşçı veya müşteri)
router.post('/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const { role } = req.body;
    const city = String(req.body.city || '').trim();

    if (!name) return res.status(400).json({ error: 'Ad soyad alanı zorunludur.' });
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
    if (password.length < 6) return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
    if (!['cook', 'customer'].includes(role)) return res.status(400).json({ error: 'Geçerli bir hesap türü seçiniz.' });
    if (!city) return res.status(400).json({ error: 'Şehir alanı zorunludur.' });

    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return res.status(400).json({ error: 'Bu e-posta zaten kayıtlı' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password, role, city) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, hashed, role, city);

    req.session.user = { id: result.lastInsertRowid, name, email, role, city };
    res.status(201).json({ message: 'Kayıt başarılı.', user: req.session.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Kayıt sırasında bir sunucu hatası oluştu.' });
  }
});

// Kullanıcı girişi ve oturum başlatma
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const { expectedRole } = req.body;

    if (!isValidEmail(email)) return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
    if (!password) return res.status(400).json({ error: 'Şifre alanı zorunludur.' });

    const record = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!record || !(await bcrypt.compare(password, record.password))) {
      return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
    }

    if (expectedRole === 'cook' && record.role !== 'cook') {
      return res.status(403).json({ error: 'Bu hesap bir aşçı hesabı değil. Lütfen normal giriş sayfasını kullanın.' });
    }
    if (expectedRole === 'customer' && record.role !== 'customer') {
      return res.status(403).json({ error: 'Bu hesap bir müşteri hesabı değil. Lütfen Aşçı Girişi sayfasını kullanın.' });
    }

    req.session.user = { id: record.id, name: record.name, email: record.email, role: record.role, city: record.city };
    res.json({ message: 'Giriş başarılı.', user: req.session.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Giriş sırasında bir sunucu hatası oluştu.' });
  }
});

// Oturumu sonlandırma (çıkış)
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: 'Çıkış yapılırken bir hata oluştu.' });
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

// 6 haneli şifre sıfırlama kodu oluşturma (demo ortamında kodu ekranda gösterir)
router.post('/forgot-password', (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const message = 'Eğer bu e-posta adresi kayıtlıysa 6 haneli şifre sıfırlama kodu oluşturuldu.';
    if (!user) return res.json({ message });

    const code = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    db.prepare('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0').run(user.id);
    db.prepare('INSERT INTO password_resets (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 0)')
      .run(user.id, hashCode(code), expiresAt);

    res.json({ message, demoCode: code });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Şifre sıfırlama kodu oluşturulurken bir hata oluştu.' });
  }
});

// 6 haneli kod ile yeni şifre belirleme
router.post('/reset-password', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();
    const newPassword = String(req.body.newPassword || '');

    if (!isValidEmail(email)) return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'Lütfen 6 haneli sıfırlama kodunu giriniz.' });
    if (newPassword.length < 6) return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır.' });

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const reset = user && db
      .prepare('SELECT * FROM password_resets WHERE user_id = ? AND used = 0 ORDER BY id DESC LIMIT 1')
      .get(user.id);

    if (!reset || new Date(reset.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Geçersiz veya süresi dolmuş sıfırlama kodu.' });
    }
    if (reset.token_hash !== hashCode(code)) {
      return res.status(400).json({ error: 'Sıfırlama kodu hatalı.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashed, user.id);
    db.prepare('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0').run(user.id);

    res.json({ message: 'Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Şifre güncellenirken bir hata oluştu.' });
  }
});

// Aktif oturumdaki kullanıcı bilgisini döndürür
router.get('/me', (req, res) => {
  res.json({ user: (req.session && req.session.user) || null });
});

module.exports = router;
