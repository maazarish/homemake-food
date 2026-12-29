// Değerlendirme (Yorum ve Puan) Rotaları
const express = require('express');
const db = require('../database/db');
const { requireAuth, requireRole } = require('./authMiddleware');

const router = express.Router();

// Yemeğe puan ve yorum ekle (sadece müşteri)
router.post('/', requireAuth, requireRole('customer'), (req, res) => {
  try {
    const foodId = Number(req.body.food_id);
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();

    if (!Number.isInteger(foodId) || foodId <= 0) return res.status(400).json({ error: 'Geçersiz yemek kimliği.' });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Puan 1 ile 5 arasında olmalıdır.' });
    }
    if (!comment) return res.status(400).json({ error: 'Yorum alanı boş bırakılamaz.' });
    if (!db.prepare('SELECT id FROM foods WHERE id = ?').get(foodId)) {
      return res.status(404).json({ error: 'Yorum yapılmak istenen yemek bulunamadı.' });
    }

    db.prepare('INSERT INTO reviews (food_id, user_id, rating, comment) VALUES (?, ?, ?, ?)')
      .run(foodId, req.session.user.id, rating, comment);

    res.status(201).json({ message: 'Yorumunuz başarıyla eklendi.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Yorum eklenirken bir hata oluştu.' });
  }
});

// Bir yemeğe ait tüm yorumları listele
router.get('/:foodId', (req, res) => {
  try {
    const foodId = Number(req.params.foodId);
    if (!Number.isInteger(foodId) || foodId <= 0) return res.status(400).json({ error: 'Geçersiz yemek kimliği.' });

    const reviews = db.prepare(`
      SELECT reviews.*, users.name AS reviewer_name
      FROM reviews JOIN users ON reviews.user_id = users.id
      WHERE reviews.food_id = ?
      ORDER BY reviews.created_at DESC, reviews.id DESC
    `).all(foodId);

    res.json({ reviews });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Yorumlar yüklenirken bir hata oluştu.' });
  }
});

module.exports = router;
