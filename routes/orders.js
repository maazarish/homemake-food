// Sipariş Rotaları: Sepet siparişi, tekli sipariş, sipariş listesi ve durum güncelleme
const express = require('express');
const db = require('../database/db');
const { requireAuth, requireRole } = require('./authMiddleware');

const router = express.Router();
const ALLOWED_STATUSES = ['pending', 'accepted', 'delivered', 'cancelled'];
const lowerTr = (city) => String(city || '').trim().toLocaleLowerCase('tr-TR');

// Çoklu sepet siparişi oluştur (sadece müşteri, tüm yemekler aynı şehirden olmalı)
router.post('/cart', requireAuth, requireRole('customer'), (req, res) => {
  try {
    const rawItems = req.body && req.body.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return res.status(400).json({ error: 'Sepetiniz boş.' });
    }

    const rows = [];
    let cartCity = null;

    for (const item of rawItems) {
      const foodId = Number(item && item.food_id);
      const quantity = Number(item && item.quantity);
      if (!Number.isInteger(foodId) || foodId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ error: 'Sepette geçersiz yemek veya adet var.' });
      }

      const food = db.prepare('SELECT * FROM foods WHERE id = ?').get(foodId);
      if (!food) return res.status(404).json({ error: 'Sepetteki yemeklerden biri artık bulunamadı.' });

      if (!cartCity) {
        cartCity = food.city;
      } else if (lowerTr(food.city) !== lowerTr(cartCity)) {
        return res.status(400).json({
          error: `Sepetteki tüm yemekler aynı şehirden olmalıdır (${cartCity} ve ${food.city} birlikte sipariş edilemez).`
        });
      }

      rows.push({ foodId: food.id, quantity, totalPrice: Number((food.price * quantity).toFixed(2)) });
    }

    const insertStmt = db.prepare(
      "INSERT INTO orders (food_id, customer_id, quantity, total_price, status) VALUES (?, ?, ?, ?, 'pending')"
    );
    const createdOrders = db.transaction(() =>
      rows.map((r) => {
        const resInsert = insertStmt.run(r.foodId, req.session.user.id, r.quantity, r.totalPrice);
        return db.prepare('SELECT * FROM orders WHERE id = ?').get(resInsert.lastInsertRowid);
      })
    )();

    res.status(201).json({
      message: `${createdOrders.length} çeşit yemek siparişiniz başarıyla oluşturuldu.`,
      orders: createdOrders
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Sepet siparişi oluşturulurken bir hata oluştu.' });
  }
});

// Tek yemek için doğrudan sipariş oluştur (sadece müşteri)
router.post('/', requireAuth, requireRole('customer'), (req, res) => {
  try {
    const foodId = Number(req.body.food_id);
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(foodId) || foodId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'Geçersiz yemek seçimi veya adet.' });
    }

    const food = db.prepare('SELECT * FROM foods WHERE id = ?').get(foodId);
    if (!food) return res.status(404).json({ error: 'Sipariş verilmek istenen yemek bulunamadı.' });

    const totalPrice = Number((food.price * quantity).toFixed(2));
    const result = db
      .prepare("INSERT INTO orders (food_id, customer_id, quantity, total_price, status) VALUES (?, ?, ?, ?, 'pending')")
      .run(foodId, req.session.user.id, quantity, totalPrice);

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Siparişiniz başarıyla oluşturuldu.', order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Sipariş oluşturulurken bir hata oluştu.' });
  }
});

// Giriş yapmış kullanıcının siparişlerini getir (müşteri geçmişi veya aşçıya gelenler)
router.get('/my', requireAuth, (req, res) => {
  try {
    const { id, role } = req.session.user;
    const sql = role === 'customer'
      ? `SELECT orders.*, foods.title AS food_title, foods.category AS food_category,
           foods.price AS unit_price, cook.name AS cook_name
         FROM orders JOIN foods ON orders.food_id = foods.id
         JOIN users AS cook ON foods.user_id = cook.id
         WHERE orders.customer_id = ? ORDER BY orders.created_at DESC, orders.id DESC`
      : `SELECT orders.*, foods.title AS food_title, foods.category AS food_category,
           foods.price AS unit_price, customer.name AS customer_name, customer.city AS customer_city
         FROM orders JOIN foods ON orders.food_id = foods.id
         JOIN users AS customer ON orders.customer_id = customer.id
         WHERE foods.user_id = ? ORDER BY orders.created_at DESC, orders.id DESC`;

    res.json({ orders: db.prepare(sql).all(id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Siparişler yüklenirken bir hata oluştu.' });
  }
});

// Sipariş durumunu güncelle (sadece yemeğin sahibi olan aşçı)
router.patch('/:id/status', requireAuth, requireRole('cook'), (req, res) => {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;
    if (!Number.isInteger(orderId) || orderId <= 0 || !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Geçersiz sipariş bilgisi.' });
    }

    const order = db
      .prepare('SELECT orders.*, foods.user_id AS cook_id FROM orders JOIN foods ON orders.food_id = foods.id WHERE orders.id = ?')
      .get(orderId);

    if (!order) return res.status(404).json({ error: 'Sipariş bulunamadı.' });
    if (order.cook_id !== req.session.user.id) {
      return res.status(403).json({ error: 'Bu siparişin durumunu güncelleme yetkiniz yok.' });
    }

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
    res.json({ message: 'Sipariş durumu güncellendi.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Sipariş durumu güncellenirken bir hata oluştu.' });
  }
});

module.exports = router;
