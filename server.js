// Ana Sunucu Dosyası (server.js): Express yapılandırması, oturum (session) ve API rotaları
const path = require('path');
const express = require('express');
const session = require('express-session');
const seedDatabase = require('./database/seed');

const app = express();
const PORT = process.env.PORT || 3000;

// Veritabanı boşsa başlangıç örnek verilerini yükle
seedDatabase();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', 1);

// Kullanıcı oturumu (session) ayarları
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 24 * 60 * 60 * 1000 }
}));

// Statik dosyaları (HTML, CSS, JS, görseller) sun
app.use(express.static(path.join(__dirname, 'public')));
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'public', 'html')));

// API Rotaları
app.use('/api/auth', require('./routes/auth'));
app.use('/api/foods', require('./routes/foods'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/contact', require('./routes/contact'));

app.get('/', (req, res) => res.redirect('/html/index.html'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Bulunamadı' }));

// Merkezi hata yakalama katmanı (Global Error Handler)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Geçersiz JSON formatı gönderildi.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Beklenmeyen bir sunucu hatası oluştu.' });
});

app.listen(PORT, () => {
  console.log(`Ev Lezzetleri sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
});
