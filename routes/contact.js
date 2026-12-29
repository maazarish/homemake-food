// İletişim Formu Rotası: Kullanıcı mesajlarını veritabanına kaydeder
const express = require('express');
const db = require('../database/db');

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/', (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const message = String(req.body.message || '').trim();

    if (!name) return res.status(400).json({ error: 'Ad soyad alanı zorunludur.' });
    if (!EMAIL_REGEX.test(email)) return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
    if (!message) return res.status(400).json({ error: 'Mesaj alanı boş bırakılamaz.' });

    db.prepare('INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)').run(name, email, message);
    res.status(201).json({ success: true, message: 'Mesajınız alındı' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Mesaj gönderilirken bir sunucu hatası oluştu.' });
  }
});

module.exports = router;
