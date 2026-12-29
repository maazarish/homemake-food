// Yeniden kullanılabilir arayüz bileşenleri: Navbar, Footer, Yemek Kartı ve Tablo

function isActivePage(targetPath) {
  const current = window.location.pathname;
  return targetPath === '/html/index.html'
    ? current === '/' || current.endsWith('/index.html')
    : current.endsWith(targetPath);
}

function navLink(href, icon, label) {
  const active = isActivePage(href);
  return `<li class="nav-item">
    <a class="nav-link${active ? ' active' : ''}" href="${href}"${active ? ' aria-current="page"' : ''}>
      <i class="fa-solid ${icon} me-1" aria-hidden="true"></i>${label}
    </a>
  </li>`;
}

async function getCurrentUser() {
  try {
    const data = await apiFetch('/api/auth/me');
    return data.user || null;
  } catch {
    return null;
  }
}

// 1) Navbar Bileşeni
function renderNavbar(user) {
  const header = getEl('navbar');
  if (!header) return;

  window.currentUser = user || null;
  const cartCount = getCartCount();

  const cartBtn = user && user.role === 'cook' ? '' : `
    <a class="btn btn-outline-secondary btn-sm cart-nav-link d-inline-flex align-items-center gap-1" href="/html/cart.html">
      <i class="fa-solid fa-cart-shopping" aria-hidden="true"></i>
      <span>Sepet</span>
      <span class="badge rounded-pill bg-danger cart-count-badge">${cartCount}</span>
    </a>`;

  const rightActions = user
    ? `${user.role === 'cook' ? `<a class="btn btn-outline-olive btn-sm d-inline-flex align-items-center gap-1" href="/html/add-food.html"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>Yemek Ekle</span></a>` : ''}
       <a class="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1" href="/html/dashboard.html"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i><span>Panel</span></a>
       ${cartBtn}
       <span class="navbar-text fw-semibold text-dark px-1"><i class="fa-regular fa-user me-1" aria-hidden="true"></i>Merhaba, ${escapeHtml(user.name)}</span>
       <button id="logoutBtn" type="button" class="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i><span>Çıkış Yap</span></button>`
    : `${cartBtn}
       <a class="btn btn-outline-olive btn-sm d-inline-flex align-items-center gap-1" href="/html/cook-login.html"><i class="fa-solid fa-fire-burner" aria-hidden="true"></i><span>Aşçı Girişi</span></a>
       <a class="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1" href="/html/login.html"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i><span>Giriş</span></a>
       <a class="btn btn-primary btn-sm d-inline-flex align-items-center gap-1" href="/html/register.html"><i class="fa-solid fa-user-plus" aria-hidden="true"></i><span>Kayıt</span></a>`;

  header.innerHTML = `
    <nav class="navbar navbar-expand-lg navbar-light site-navbar" aria-label="Ana navigasyon">
      <div class="container">
        <a class="navbar-brand" href="/html/index.html"><i class="fa-solid fa-utensils" aria-hidden="true"></i><span>Ev Lezzetleri</span></a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNavbar" aria-label="Menüyü aç veya kapat">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="mainNavbar">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            ${navLink('/html/index.html', 'fa-house', 'Ana Sayfa')}
            ${navLink('/html/about.html', 'fa-circle-info', 'Hakkımızda')}
            ${navLink('/html/contact.html', 'fa-envelope', 'İletişim')}
          </ul>
          <div class="navbar-actions">${rightActions}</div>
        </div>
      </div>
    </nav>`;

  const logoutBtn = getEl('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      redirectTo('/html/index.html');
    });
  }
  updateCartBadge();
}

// 2) Footer Bileşeni
function renderFooter() {
  const footer = getEl('footer');
  if (!footer) return;

  footer.innerHTML = `
    <div class="container">
      <p class="fw-bold mb-1 text-dark"><i class="fa-solid fa-utensils me-1 text-brand" aria-hidden="true"></i>Ev Lezzetleri</p>
      <p class="small mb-3"><em>Ev yapımı doğal lezzetler, mahallenizden kapınıza gelsin.</em></p>
      <nav aria-label="Alt bilgi bağlantıları">
        <ul class="footer-links mb-3 ps-0">
          <li><a href="/html/index.html"><i class="fa-solid fa-house" aria-hidden="true"></i>Ana Sayfa</a></li>
          <li><a href="/html/about.html"><i class="fa-solid fa-circle-info" aria-hidden="true"></i>Hakkımızda</a></li>
          <li><a href="/html/contact.html"><i class="fa-solid fa-envelope" aria-hidden="true"></i>İletişim</a></li>
          <li><a href="/html/cook-login.html"><i class="fa-solid fa-fire-burner" aria-hidden="true"></i>Aşçı Girişi</a></li>
          <li><a href="/html/cart.html"><i class="fa-solid fa-cart-shopping" aria-hidden="true"></i>Sepetim</a></li>
        </ul>
      </nav>
      <p class="mb-0 small">&copy; ${new Date().getFullYear()} Ev Lezzetleri. Tüm hakları saklıdır.</p>
    </div>`;
}

// 3) Yemek Kartı Bileşeni
function createFoodCard(food) {
  const col = document.createElement('div');
  col.className = 'col-12 col-sm-6 col-md-4 col-lg-3';
  const rawImg = food.image_url || FALLBACK_FOOD_IMAGE;

  col.innerHTML = `
    <article class="food-card">
      <figure class="food-card-figure">
        <img src="${escapeHtml(rawImg)}" class="food-card-img" alt="${escapeHtml(food.title)}" loading="lazy">
        <figcaption class="visually-hidden">${escapeHtml(food.title)}</figcaption>
      </figure>
      <div class="food-card-body">
        <h3 class="food-card-title mb-1">${escapeHtml(food.title)}</h3>
        ${food.cook_name ? `<p class="food-card-cook mb-1"><i class="fa-solid fa-user" aria-hidden="true"></i><span>Aşçı: <strong>${escapeHtml(food.cook_name)}</strong></span></p>` : ''}
        <p class="food-card-price mb-2">${formatPrice(food.price)}</p>
        <div class="food-card-meta mb-3">
          <span class="badge bg-light text-dark border"><i class="fa-solid fa-location-dot me-1" aria-hidden="true"></i>${escapeHtml(food.city)}</span>
          <span class="badge badge-category">${escapeHtml(food.category)}</span>
        </div>
        <div class="food-card-actions">
          <button type="button" class="btn btn-outline-primary btn-sm flex-grow-1 add-to-cart-btn">
            <i class="fa-solid fa-cart-plus me-1" aria-hidden="true"></i>Sepete Ekle
          </button>
          <a href="/html/food-detail.html?id=${encodeURIComponent(food.id)}" class="btn btn-primary btn-sm">Detay</a>
        </div>
      </div>
    </article>`;

  attachImageFallback(col.querySelector('.food-card-img'), rawImg);

  col.querySelector('.add-to-cart-btn').addEventListener('click', () => {
    if (window.currentUser && window.currentUser.role === 'cook') {
      return showAlert('alert-container', 'Sadece müşteri hesapları sepete yemek ekleyebilir.', 'warning');
    }
    const result = addToCart(food, 1);
    showAlert(
      'alert-container',
      result.ok ? `"${food.title}" sepete eklendi. Sepette toplam ${result.count} yemek var.` : result.error,
      result.ok ? 'success' : 'warning'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  return col;
}

// 4) Ortak Tablo Bileşeni
function createTable(headers, rowsHtml) {
  const ths = headers.map((h) => `<th scope="col"${h === 'İşlem' ? ' class="text-end"' : ''}>${h}</th>`).join('');
  return `
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr>${ths}</tr></thead>
        <tbody>${rowsHtml.join('')}</tbody>
      </table>
    </div>`;
}

document.addEventListener('DOMContentLoaded', async () => {
  renderFooter();
  renderNavbar(await getCurrentUser());
});
