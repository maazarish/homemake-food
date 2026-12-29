// Yemek Rotaları: Listeleme, arama/filtreleme, detay, yemek ekleme ve silme
const express = require('express');
const db = require('../database/db');
const { requireAuth, requireRole } = require('./authMiddleware');

const router = express.Router();
const ALLOWED_CATEGORIES = ['Ana Yemek', 'Tatlı', 'Hamur İşi', 'Çorba'];
const lowerTr = (val) => String(val || '').trim().toLocaleLowerCase('tr-TR');

const BASE_FOOD_SQL = `
  SELECT foods.*, users.name AS cook_name, users.city AS cook_city,
    ROUND(AVG(reviews.rating), 1) AS average_rating,
    COUNT(reviews.id) AS review_count
  FROM foods
  JOIN users ON foods.user_id = users.id
  LEFT JOIN reviews ON reviews.food_id = foods.id
`;

// Yemekleri listele (kategori, arama ve kullanıcı filtreleri ile)
router.get('/', (req, res) => {
  try {
    const { category, search, user_id: userId } = req.query;
    let foods = db.prepare(`${BASE_FOOD_SQL} GROUP BY foods.id ORDER BY foods.created_at DESC, foods.id DESC`).all();

    if (category && category.trim()) {
      foods = foods.filter((f) => f.category === category.trim());
    }
    if (userId && Number.isInteger(Number(userId))) {
      foods = foods.filter((f) => f.user_id === Number(userId));
    }
    if (search && search.trim()) {
      const term = lowerTr(search);
      foods = foods.filter((f) =>
        term.length === 1
          ? lowerTr(f.title).startsWith(term)
          : [f.title, f.city, f.cook_name, f.description].some((field) => lowerTr(field).includes(term))
      );
    }

    res.json({ foods });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Yemekler yüklenirken bir hata oluştu.' });
  }
});

// Tek bir yemeğin detayını ve yorumlarını getir
router.get('/:id', (req, res) => {
  try {
    const foodId = Number(req.params.id);
    if (!Number.isInteger(foodId) || foodId <= 0) {
      return res.status(400).json({ error: 'Geçersiz yemek kimliği.' });
    }

    const food = db.prepare(`${BASE_FOOD_SQL} WHERE foods.id = ? GROUP BY foods.id`).get(foodId);
    if (!food) return res.status(404).json({ error: 'Yemek bulunamadı' });

    const reviews = db.prepare(`
      SELECT reviews.*, users.name AS reviewer_name
      FROM reviews JOIN users ON reviews.user_id = users.id
      WHERE reviews.food_id = ?
      ORDER BY reviews.created_at DESC, reviews.id DESC
    `).all(foodId);

    res.json({ food, reviews });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Yemek detayı yüklenirken bir hata oluştu.' });
  }
});

// Yeni ev yemeği ekle (sadece aşçı)
router.post('/', requireAuth, requireRole('cook'), (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const price = Number(req.body.price);
    const { category } = req.body;
    const city = String(req.body.city || '').trim();
    const imageUrl = String(req.body.image_url || '').trim();

    if (!title) return res.status(400).json({ error: 'Yemek adı zorunludur.' });
    if (!description) return res.status(400).json({ error: 'Yemek açıklaması zorunludur.' });
    if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: "Fiyat 0'dan büyük olmalıdır." });
    if (!ALLOWED_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Geçerli bir kategori seçiniz.' });
    if (!city) return res.status(400).json({ error: 'Şehir alanı zorunludur.' });

    const result = db
      .prepare('INSERT INTO foods (user_id, title, description, price, category, city, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(req.session.user.id, title, description, price, category, city, imageUrl);

    const food = db.prepare('SELECT * FROM foods WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Yemek başarıyla eklendi.', food });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Yemek eklenirken bir hata oluştu.' });
  }
});

// Yemeği sil (sadece yemeği ekleyen aşçı)
router.delete('/:id', requireAuth, requireRole('cook'), (req, res) => {
  try {
    const foodId = Number(req.params.id);
    if (!Number.isInteger(foodId) || foodId <= 0) return res.status(400).json({ error: 'Geçersiz yemek kimliği.' });

    const food = db.prepare('SELECT * FROM foods WHERE id = ?').get(foodId);
    if (!food) return res.status(404).json({ error: 'Yemek bulunamadı' });
    if (food.user_id !== req.session.user.id) return res.status(403).json({ error: 'Bu yemeği silme yetkiniz yok' });

    db.prepare('DELETE FROM foods WHERE id = ?').run(foodId);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Yemek silinirken bir hata oluştu.' });
  }
});

module.exports = router;
