const bcrypt = require('bcrypt');
const db = require('./db');

/**
 * Veritabanı boşsa başlangıç örnek yemeklerini, test kullanıcılarını
 * ve örnek değerlendirmeleri otomatik olarak ekler.
 */
function seedDatabase() {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (count > 0) {
    return;
  }

  const hashedPassword = bcrypt.hashSync('123456', 10);

  const runSeed = db.transaction(() => {
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password, role, city)
      VALUES (?, ?, ?, ?, ?)
    `);

    const cookResult = insertUser.run('Ayşe Yılmaz', 'test@test.com', hashedPassword, 'cook', 'İstanbul');
    const customer1Result = insertUser.run('Mehmet Demir', 'customer1@test.com', hashedPassword, 'customer', 'İstanbul');
    const customer2Result = insertUser.run('Zeynep Kaya', 'customer2@test.com', hashedPassword, 'customer', 'Ankara');

    const cookId = cookResult.lastInsertRowid;
    const customer1Id = customer1Result.lastInsertRowid;
    const customer2Id = customer2Result.lastInsertRowid;

    const insertFood = db.prepare(`
      INSERT INTO foods (user_id, title, description, price, category, city, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const foods = [
      // === Ana Yemek (6) ===
      {
        title: 'Mantı',
        description: 'El açması incecik hamur, bol kıymalı iç harç, sarımsaklı süzme yoğurt ve naneli tereyağı sosu ile servis edilen geleneksel ev mantısı.',
        price: 85,
        category: 'Ana Yemek',
        city: 'Kayseri',
        image_url: '/images/foods/manti.jpg'
      },
      {
        title: 'Karnıyarık',
        description: 'Közlenmiş kemer patlıcanların içine özenle kavrulmuş kıyma, domates ve yeşil biber harcı doldurularak fırınlanmış nefis ev yemeği.',
        price: 95,
        category: 'Ana Yemek',
        city: 'İstanbul',
        image_url: '/images/foods/karniyarik.jpg'
      },
      {
        title: 'Yaprak Sarma',
        description: 'Taze asma yaprağına zeytinyağı, kuş üzümü, dolmalık fıstık ve baharatlarla sarılmış, incecik ve lokum gibi zeytinyağlı yaprak sarma.',
        price: 75,
        category: 'Ana Yemek',
        city: 'İstanbul',
        image_url: '/images/foods/yaprak-sarma.jpg'
      },
      {
        title: 'Kuru Fasulye',
        description: 'Toprak güveçte ağır ateşte lokum gibi pişirilmiş etli ispir kuru fasulye, tam kıvamında salçalı sosuyla geleneksel ev lezzeti.',
        price: 80,
        category: 'Ana Yemek',
        city: 'Ankara',
        image_url: '/images/foods/kuru-fasulye.jpg'
      },
      {
        title: 'İçli Köfte',
        description: 'İncecik bulgur dış hamuru, bol cevizli ve baharatlı kıyma harcıyla el yapımı kızartılmış çıtır Antep usulü içli köfte.',
        price: 110,
        category: 'Ana Yemek',
        city: 'Gaziantep',
        image_url: '/images/foods/icli-kofte.jpg'
      },
      {
        title: 'Etli Biber Dolması',
        description: 'Taze dolmalık yeşil biberlerin içine pirinç, dana kıyma ve taze baharatlar doldurulup domates sosunda pişirilmiş ev dolması.',
        price: 90,
        category: 'Ana Yemek',
        city: 'İstanbul',
        image_url: '/images/foods/biber-dolmasi.jpg'
      },
      // === Çorba (10) ===
      {
        title: 'Mercimek Çorbası',
        description: 'Kırmızı mercimek, havuç ve tereyağı ile ağır ateşte pişirilmiş, kıvamında süzülmüş, yanında limon dilimi ile sunulan sıcacık çorba.',
        price: 45,
        category: 'Çorba',
        city: 'İstanbul',
        image_url: '/images/foods/mercimek-corbasi.jpg'
      },
      {
        title: 'Ezogelin Çorbası',
        description: 'Kırmızı mercimek, bulgur ve pirincin nane ve pul biberli tereyağı sosuyla buluştuğu, doyurucu ve şifa dolu geleneksel ev çorbası.',
        price: 50,
        category: 'Çorba',
        city: 'Gaziantep',
        image_url: '/images/foods/ezogelin-corbasi.jpg'
      },
      {
        title: 'Yayla Çorbası',
        description: 'Ev yoğurdu, pirinç ve üzerine gezdirilmiş kızgın naneli tereyağı ile hafif ve ferahlatıcı anne usulü yayla çorbası.',
        price: 45,
        category: 'Çorba',
        city: 'İstanbul',
        image_url: '/images/foods/yayla-corbasi.jpg'
      },
      {
        title: 'Tarhana Çorbası',
        description: 'Yazdan kurutulmuş ev yapımı tarhana, domates salçası ve sarımsakla pişirilmiş mis kokulu geleneksel Anadolu çorbası.',
        price: 50,
        category: 'Çorba',
        city: 'Ankara',
        image_url: '/images/foods/tarhana-corbasi.jpg'
      },
      {
        title: 'Domates Çorbası',
        description: 'Olgunlaşmış taze domateslerle hazırlanmış, üzerinde taze rendelenmiş kaşar peyniri ile servis edilen kadife kıvamında domates çorbası.',
        price: 48,
        category: 'Çorba',
        city: 'İstanbul',
        image_url: '/images/foods/domates-corbasi.jpg'
      },
      {
        title: 'İşkembe Çorbası',
        description: 'Uzun saatler ağır ateşte kaynatılmış, sarımsaklı sirke ve pul biber sosuyla sunulan geleneksel şifa deposu işkembe çorbası.',
        price: 85,
        category: 'Çorba',
        city: 'İstanbul',
        image_url: '/images/foods/iskembe-corbasi.jpg'
      },
      {
        title: 'Beyran Çorbası',
        description: 'Gaziantep mutfağının eşsiz lezzeti; didiklenmiş kuzu eti, pirinç, sarımsak ve acı biber ile bakır sahanda kaynatılmış beyran.',
        price: 115,
        category: 'Çorba',
        city: 'Gaziantep',
        image_url: '/images/foods/beyran-corbasi.jpg'
      },
      {
        title: 'Kelle Paça Çorbası',
        description: 'Doğal kolajen kaynağı, ağır ateşte özenle pişirilmiş, terbiyeli ve sarımsak-sirke soslu geleneksel kelle paça çorbası.',
        price: 105,
        category: 'Çorba',
        city: 'İstanbul',
        image_url: '/images/foods/kelle-paca-corbasi.jpg'
      },
      {
        title: 'Mantar Çorbası',
        description: 'Taze kültür mantarları, krema ve tereyağı ile hazırlanan aromatik ve yumuşak içimli ev yapımı mantar çorbası.',
        price: 55,
        category: 'Çorba',
        city: 'İzmir',
        image_url: '/images/foods/mantar-corbasi.jpg'
      },
      {
        title: 'Tavuk Suyu Çorbası',
        description: 'Gerçek kemikli tavuk suyu, arpa şehriye, havuç ve taze limon suyuyla hazırlanan bağışıklık dostu ev çorbası.',
        price: 55,
        category: 'Çorba',
        city: 'İstanbul',
        image_url: '/images/foods/tavuk-suyu-corbasi.jpg'
      },
      // === Tatlı (10) ===
      {
        title: 'Baklava',
        description: 'Kırk kat el açması yufka, bol Antep fıstığı ve tam kıvamında doğal şeker şerbetiyle hazırlanmış çıtır çıtır ev yapımı baklava.',
        price: 120,
        category: 'Tatlı',
        city: 'Gaziantep',
        image_url: '/images/foods/baklava.jpg'
      },
      {
        title: 'Fırın Sütlaç',
        description: 'Günlük çiftlik sütüyle ağır ateşte pişirilip toprak güveçte üzeri nar gibi kızartılmış, fındık kırıklı geleneksel fırın sütlaç.',
        price: 65,
        category: 'Tatlı',
        city: 'İstanbul',
        image_url: '/images/foods/firin-sutlac.jpg'
      },
      {
        title: 'Künefe',
        description: 'Çıtır tel kadayıf arasında eriyen tuzsuz Hatay peyniri, sıcak şerbet ve bol Antep fıstığı ile servis edilen ev yapımı künefe.',
        price: 115,
        category: 'Tatlı',
        city: 'Hatay',
        image_url: '/images/foods/kunefe.jpg'
      },
      {
        title: 'Kazandibi',
        description: 'Altı karamelize edilmiş ipeksi muhallebisiyle rulo halinde sunulan, tarçın serpilmiş geleneksel sütlü tatlı.',
        price: 70,
        category: 'Tatlı',
        city: 'İstanbul',
        image_url: '/images/foods/kazandibi.jpg'
      },
      {
        title: 'Güllaç',
        description: 'Süt ve gül suyu ile yumuşatılmış ince güllaç yaprakları arasında bol ceviz ve üzerinde nar taneleriyle hafif sütlü tatlı.',
        price: 75,
        category: 'Tatlı',
        city: 'İstanbul',
        image_url: '/images/foods/gullac.jpg'
      },
      {
        title: 'Aşure',
        description: 'Buğday, nohut, kuru fasulye, kuru meyveler ve bol ceviz-nar süslemesiyle bereketli ve geleneksel anne usulü aşure.',
        price: 65,
        category: 'Tatlı',
        city: 'Ankara',
        image_url: '/images/foods/asure.jpg'
      },
      {
        title: 'Tulumba Tatlısı',
        description: 'Dışı altın sarısı çıtır, içi şerbetli ve taptaze günlük kızartılmış geleneksel ev yapımı tulumba tatlısı.',
        price: 60,
        category: 'Tatlı',
        city: 'İstanbul',
        image_url: '/images/foods/tulumba.jpg'
      },
      {
        title: 'Revani',
        description: 'Limon kabuğu aromalı yumuşacık irmik keki ve hafif şerbetiyle tam kıvamında, üzeri hindistan cevizi süslemeli revani.',
        price: 60,
        category: 'Tatlı',
        city: 'İzmir',
        image_url: '/images/foods/revani.jpg'
      },
      {
        title: 'Şekerpare',
        description: 'İrmikli ve tereyağlı ağızda dağılan kurabiye hamuru, ortasında bütün fındık ve dengeli şerbetiyle klasik şekerpare.',
        price: 65,
        category: 'Tatlı',
        city: 'İstanbul',
        image_url: '/images/foods/sekerpare.jpg'
      },
      {
        title: 'Kabak Tatlısı',
        description: 'Ağır ateşte kendi suyunda şekerle karamelize edilmiş bal kabağı, üzerinde bol tahin ve iri kırılmış ceviz ile servis edilir.',
        price: 70,
        category: 'Tatlı',
        city: 'Bursa',
        image_url: '/images/foods/kabak-tatlisi.jpg'
      },
      // === Hamur İşi (10) ===
      {
        title: 'Poğaça',
        description: 'Sabah fırından taze çıkmış, içi beyaz peynir ve maydanoz dolgulu, yumuşacık mayalı hamurdan anne eli değmiş ev poğaçası.',
        price: 35,
        category: 'Hamur İşi',
        city: 'İstanbul',
        image_url: '/images/foods/pogaca.jpg'
      },
      {
        title: 'Su Böreği',
        description: 'El açması haşlanmış yufka katları arasında bol beyaz peynir ve tereyağı ile tepside nar gibi kızarmış hakiki su böreği.',
        price: 85,
        category: 'Hamur İşi',
        city: 'İstanbul',
        image_url: '/images/foods/su-boregi.jpg'
      },
      {
        title: 'Lahmacun',
        description: 'İncecik çıtır hamur üzerinde zırh kıyması, domates, biber ve maydanoz harcıyla fırınlanmış, limon ve yeşillikle sunulan lahmacun.',
        price: 65,
        category: 'Hamur İşi',
        city: 'Gaziantep',
        image_url: '/images/foods/lahmacun.jpg'
      },
      {
        title: 'Gözleme',
        description: 'Sac üzerinde pişirilmiş ince el açması hamur içinde taze ıspanak ve beyaz peynir dolgulu, tereyağlı köy gözlemesi.',
        price: 60,
        category: 'Hamur İşi',
        city: 'Ankara',
        image_url: '/images/foods/gozleme.jpg'
      },
      {
        title: 'Simit',
        description: 'Pekmezli suya batırılıp bol kavrulmuş susamla taş fırında pişirilmiş, dışı çıtır içi yumuşacık geleneksel Türk simidi.',
        price: 25,
        category: 'Hamur İşi',
        city: 'İstanbul',
        image_url: '/images/foods/simit.jpg'
      },
      {
        title: 'Sigara Böreği',
        description: 'İncecik yufkaya sarılmış beyaz peynir ve maydanoz dolgulu, yağ çekmeden çıtır çıtır kızartılmış sıcak sigara böreği.',
        price: 55,
        category: 'Hamur İşi',
        city: 'İstanbul',
        image_url: '/images/foods/sigara-boregi.jpg'
      },
      {
        title: 'Çiğ Börek',
        description: 'Eskişehir usulü ince açılmış hamur içinde sulu kıymalı iç harcıyla yağda altın sarısı kızartılmış nefis çibörek.',
        price: 70,
        category: 'Hamur İşi',
        city: 'Eskişehir',
        image_url: '/images/foods/cig-borek.jpg'
      },
      {
        title: 'Kıymalı Pide',
        description: 'Taş fırında kenarları çıtır pişmiş, bol kıymalı, domatesli ve biberli iç harcıyla tereyağlı geleneksel Türk pidesi.',
        price: 110,
        category: 'Hamur İşi',
        city: 'Trabzon',
        image_url: '/images/foods/kiymali-pide.jpg'
      },
      {
        title: 'Açma',
        description: 'Tel tel ayrılan yumuşacık mayalı hamuru ve tereyağlı dokusuyla kahvaltıların vazgeçilmezi taze ev açması.',
        price: 30,
        category: 'Hamur İşi',
        city: 'İstanbul',
        image_url: '/images/foods/acma.jpg'
      },
      {
        title: 'Kol Böreği',
        description: 'El açması çıtır yufka ruloları içinde patatesli veya kıymalı harcıyla fırından yeni çıkmış doyurucu kol böreği.',
        price: 75,
        category: 'Hamur İşi',
        city: 'İstanbul',
        image_url: '/images/foods/kol-boregi.jpg'
      }
    ];

    const foodIds = foods.map((food) => {
      const result = insertFood.run(
        cookId,
        food.title,
        food.description,
        food.price,
        food.category,
        food.city,
        food.image_url
      );
      return result.lastInsertRowid;
    });

    const insertReview = db.prepare(`
      INSERT INTO reviews (food_id, user_id, rating, comment)
      VALUES (?, ?, ?, ?)
    `);

    insertReview.run(foodIds[0], customer1Id, 5, 'Hamuru incecik, sosu harikaydı. Tıpkı annemin yaptığı mantı gibi!');
    insertReview.run(foodIds[0], customer2Id, 5, 'Sıcak ve zamanında geldi, porsiyonu oldukça doyurucuydu.');
    insertReview.run(foodIds[1], customer1Id, 4, 'Patlıcanlar hiç yağ çekmemişti, çok lezzetliydi. Elinize sağlık.');
    insertReview.run(foodIds[10], customer1Id, 5, 'Sıcacık ve tam kıvamında mercimek çorbası, ellerinize sağlık.');
    insertReview.run(foodIds[20], customer2Id, 5, 'Şerbeti hiç baymıyor, fıstığı boldu. Kesinlikle tekrar sipariş vereceğim.');
    insertReview.run(foodIds[31], customer1Id, 5, 'Su böreği tam el açması tadında, peyniri çok boldu.');
  });

  runSeed();
  console.log('Seed data inserted successfully.');
}

module.exports = seedDatabase;