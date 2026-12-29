// Sepet sayfası: ürün listeleme, adet güncelleme ve sipariş tamamlama

document.addEventListener('DOMContentLoaded', async () => {
  const container = getEl('cart-content');
  const cityPill = getEl('cart-city-pill');
  const cityLabel = getEl('cart-city-label');
  const currentUser = await getCurrentUser();

  function renderCart() {
    const cart = getCart();
    updateCartBadge();

    if (!cart.items.length) {
      cityPill.classList.add('d-none');
      container.innerHTML = `
        <section class="dashboard-card text-center py-5">
          <p class="fs-5 mb-2"><i class="fa-solid fa-cart-shopping me-2 text-muted" aria-hidden="true"></i>Sepetiniz şu anda boş.</p>
          <p class="text-muted small mb-4">Ana sayfadan beğendiğiniz ev yemeklerini sepetinize ekleyebilirsiniz.</p>
          <a href="/html/index.html" class="btn btn-primary fw-semibold px-4">
            <i class="fa-solid fa-utensils me-1" aria-hidden="true"></i>Yemeklere Göz At
          </a>
        </section>`;
      return;
    }

    cityPill.classList.remove('d-none');
    cityLabel.textContent = `Sipariş Şehri: ${cart.city}`;

    const rows = cart.items.map((item) => {
      const rawImg = item.image_url || FALLBACK_FOOD_IMAGE;
      return `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-3">
              <img src="${escapeHtml(rawImg)}" alt="${escapeHtml(item.title)}" class="cart-thumb" data-src="${escapeHtml(rawImg)}">
              <div>
                <a href="/html/food-detail.html?id=${encodeURIComponent(item.id)}" class="fw-semibold text-decoration-none text-dark d-block">${escapeHtml(item.title)}</a>
                <small class="text-muted">${escapeHtml(item.city)}${item.cook_name ? ' • Aşçı: ' + escapeHtml(item.cook_name) : ''}</small>
              </div>
            </div>
          </td>
          <td class="text-nowrap">${formatPrice(item.price)}</td>
          <td>
            <div class="input-group input-group-sm qty-control">
              <button type="button" class="btn btn-outline-secondary" data-action="dec" data-id="${item.id}">−</button>
              <input type="text" class="form-control text-center fw-semibold" value="${item.quantity}" readonly>
              <button type="button" class="btn btn-outline-secondary" data-action="inc" data-id="${item.id}">+</button>
            </div>
          </td>
          <td class="food-card-price text-nowrap">${formatPrice(Number(item.price) * item.quantity)}</td>
          <td class="text-end">
            <button type="button" class="btn btn-outline-danger btn-sm" data-action="remove" data-id="${item.id}">
              <i class="fa-solid fa-trash me-1" aria-hidden="true"></i>Kaldır
            </button>
          </td>
        </tr>`;
    });

    let checkoutHtml = '';
    if (!currentUser) {
      checkoutHtml = `
        <div class="alert alert-warning small mb-3">Siparişi tamamlamak için giriş yapmanız gerekmektedir.</div>
        <a href="/html/login.html" class="btn btn-primary w-100 fw-semibold mb-2"><i class="fa-solid fa-right-to-bracket me-1" aria-hidden="true"></i>Giriş Yap</a>
        <a href="/html/register.html" class="btn btn-outline-primary w-100 fw-semibold"><i class="fa-solid fa-user-plus me-1" aria-hidden="true"></i>Yeni Hesap Oluştur</a>`;
    } else if (currentUser.role !== 'customer') {
      checkoutHtml = '<div class="alert alert-warning small mb-0">Sadece müşteri hesapları sipariş verebilir.</div>';
    } else {
      checkoutHtml = `
        <form id="cart-checkout-form">
          <button type="submit" id="checkout-btn" class="btn btn-primary w-100 fw-semibold mb-2">
            <i class="fa-solid fa-check me-1" aria-hidden="true"></i>Siparişi Tamamla
          </button>
          <a href="/html/index.html" class="btn btn-outline-primary w-100 btn-sm">Alışverişe Devam Et</a>
        </form>`;
    }

    container.innerHTML = `
      <div class="row g-4">
        <section class="col-12 col-lg-8">
          <div class="dashboard-card">
            ${createTable(['Yemek', 'Birim Fiyat', 'Adet', 'Tutar', 'İşlem'], rows)}
            <div class="mt-3 pt-3 border-top d-flex justify-content-between align-items-center flex-wrap gap-2">
              <small class="text-muted">Tüm ürünler <strong>${escapeHtml(cart.city)}</strong> şehrinden hazırlanmaktadır.</small>
              <button type="button" data-action="clear" class="btn btn-outline-danger btn-sm">
                <i class="fa-solid fa-trash me-1" aria-hidden="true"></i>Sepeti Boşalt
              </button>
            </div>
          </div>
        </section>
        <aside class="col-12 col-lg-4">
          <div class="dashboard-card">
            <h2 class="h4 section-heading mb-3">Sipariş Özeti</h2>
            <div class="d-flex justify-content-between mb-2"><span class="text-muted">Şehir</span><span class="fw-semibold">${escapeHtml(cart.city)}</span></div>
            <div class="d-flex justify-content-between mb-2"><span class="text-muted">Yemek Çeşidi</span><span class="fw-semibold">${cart.items.length} çeşit</span></div>
            <div class="d-flex justify-content-between mb-3"><span class="text-muted">Toplam Adet</span><span class="fw-semibold">${getCartCount()} adet</span></div>
            <hr>
            <div class="d-flex justify-content-between align-items-center mb-4">
              <span class="fw-bold fs-5">Toplam</span>
              <span class="food-card-price fs-4">${formatPrice(getCartTotal())}</span>
            </div>
            ${checkoutHtml}
          </div>
        </aside>
      </div>`;

    container.querySelectorAll('img[data-src]').forEach((img) => attachImageFallback(img, img.dataset.src));
  }

  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    const item = getCart().items.find((i) => Number(i.id) === Number(id));

    if (action === 'inc' && item) { updateCartItemQuantity(id, item.quantity + 1); renderCart(); }
    if (action === 'dec' && item) { updateCartItemQuantity(id, item.quantity - 1); renderCart(); }
    if (action === 'remove') { removeFromCart(id); renderCart(); }
    if (action === 'clear' && (await showConfirm('Sepetteki tüm yemekleri kaldırmak istediğinize emin misiniz?'))) {
      clearCart();
      renderCart();
    }
  });

  container.addEventListener('submit', async (e) => {
    if (e.target.id !== 'cart-checkout-form') return;
    e.preventDefault();
    clearAlert('alert-container');
    const items = getCart().items.map((i) => ({ food_id: Number(i.id), quantity: Number(i.quantity) }));
    if (!items.length) return;

    const btn = getEl('checkout-btn');
    setButtonLoading(btn, true);
    try {
      const res = await apiFetch('/api/orders/cart', { method: 'POST', body: { items } });
      clearCart();
      renderCart();
      showAlert('alert-container', res.message || 'Siparişiniz başarıyla oluşturuldu!', 'success');
      setTimeout(() => redirectTo('/html/dashboard.html'), 1500);
    } catch (err) {
      showAlert('alert-container', err.message || 'Sipariş oluşturulamadı.');
      setButtonLoading(btn, false);
    }
  });

  renderCart();
});
