# Ev Lezzetleri — Ev Yapımı Yemek Pazarı

**Ev Lezzetleri**, mahallenizdeki ev aşçılarının hazırladığı taze ve doğal ev yemeklerini listeleyebildiği; müşterilerin yemekleri arayabildiği, kategorilere göre filtreleyebildiği, sipariş verebildiği ve değerlendirme yapabildiği tam kapsamlı bir web uygulamasıdır.

## Teknoloji Yığını

- **Backend:** Node.js, Express.js, `express-session`, `bcrypt`
- **Veritabanı:** SQLite (`better-sqlite3`)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Bootstrap 5 (CDN)

## Gereksinimler

- Node.js `>= 18`

## Kurulum ve Çalıştırma

1. Proje dizinine geçin ve bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
2. Uygulamayı başlatın:
   ```bash
   npm start
   ```
   Geliştirme modunda otomatik yeniden başlatma için:
   ```bash
   npm run dev
   ```
3. Tarayıcıdan açın:
   ```
   http://localhost:3000
   ```

İlk çalıştırmada `database/database.sqlite` veritabanı otomatik oluşturulur ve örnek Türkçe yemekler, kullanıcılar ve yorumlar yüklenir.

## Test Hesapları

| Rol | E-posta | Şifre | Şehir |
| --- | --- | --- | --- |
| Ev Aşçısı (`cook`) | `test@test.com` | `123456` | İstanbul |
| Müşteri (`customer`) | `customer1@test.com` | `123456` | İstanbul |
| Müşteri (`customer`) | `customer2@test.com` | `123456` | Ankara |

## Nasıl Test Edilir?

1. `test@test.com` / `123456` ile giriş yapın ve **Yemek Ekle** sayfasından yeni bir yemek ekleyin.
2. Çıkış yapıp `customer1@test.com` / `123456` ile giriş yapın, bir yemeğin **Detay** sayfasından sipariş verin ve yorum bırakın.
3. **Panel** sayfasından müşteri sipariş geçmişini ve ev aşçısı gelen sipariş durum güncellemesini kontrol edin.

## Render Üzerinde Yayınlama (Deployment)

1. Kodu GitHub deposuna gönderin (`node_modules` ve `database/*.sqlite*` hariç).
2. Render üzerinden **New + > Web Service** oluşturun.
3. **Build Command:** `npm install` — **Start Command:** `npm start`.
4. **Environment Variables** içine `SESSION_SECRET` değişkenini ekleyin (`server.js` otomatik olarak `process.env.PORT || 3000` kullanır).

## Canlı Demo

[https://homemake-food.onrender.com](https://homemake-food.onrender.com)
