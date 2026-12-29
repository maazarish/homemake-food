// Yemek detay sayfası: yemek bilgisi, sepete ekleme, sipariş ve yorumlar

document.addEventListener('DOMContentLoaded', async () => {
  const foodId = getQueryParam('id');
  if (!foodId) return showAlert('alert-container', 'Yemek bulunamadı.');

  function renderReviews(reviews) {
    const box = getEl('reviews-list');
    if (!reviews || !reviews.length) {
      box.innerHTML = '<p class="text-muted mb-0">Henüz değerlendirme yapılmamış.</p>';
      return;
    }

    box.innerHTML = reviews.map((r) => `
      <article class="review-item">
        <div class="d-flex justify-content-between align-items-center mb-1 gap-2">
          <strong>${escapeHtml(r.reviewer_name)}</strong>
          <span class="star-rating">${renderStars(r.rating)}</span>
        </div>
        <p class="mb-1">${escapeHtml(r.comment)}</p>
        <small class="text-muted">${formatDate(r.created_at)}</small>
      </article>`).join('');
  }

  function renderOrderCard(user, food) {
    const box = getEl('order-container');
    if (user && user.role !== 'customer') {
      box.innerHTML = `
        <div class="mb-2">
          <label for="quantity" class="form-label fw-semibold">Adet</label>
          <input type="number" id="quantity" class="form-control" min="1" value="1" disabled>
        </div>
        <p class="text-muted small mb-0">Sadece müşteri hesapları sipariş verebilir.</p>`;
      return;
    }

    const isCustomer = Boolean(user && user.role === 'customer');
    box.innerHTML = `
      <form id="order-form">
        <div class="mb-3">
          <label for="quantity" class="form-label fw-semibold">Adet</label>
          <input type="number" id="quantity" class="form-control" min="1" value="1" required>
        </div>
        <p class="fw-semibold mb-2">Toplam: <span id="order-total" class="food-card-price">${formatPrice(food.price)}</span></p>
        <p class="text-muted small mb-3"><em>Not: Sepette yalnızca aynı şehirden (${escapeHtml(food.city)}) yemekler olabilir.</em></p>
        <button type="button" id="add-cart-btn" class="btn btn-outline-primary w-100 fw-semibold mb-2">
          <i class="fa-solid fa-cart-plus me-1" aria-hidden="true"></i>Sepete Ekle
        </button>
        ${isCustomer
          ? '<button type="submit" id="order-btn" class="btn btn-primary w-100 fw-semibold"><i class="fa-solid fa-check me-1" aria-hidden="true"></i>Hemen Sipariş Ver</button>'
          : '<p class="text-muted small text-center mt-2 mb-0">Siparişi tamamlamak için <a href="/html/login.html" class="text-brand">giriş yapın</a> veya <a href="/html/register.html" class="text-brand">yeni hesap oluşturun</a>.</p>'}
      </form>`;

    const qtyInput = getEl('quantity');
    const totalSpan = getEl('order-total');
    const resetQty = () => { qtyInput.value = 1; totalSpan.textContent = formatPrice(food.price); };

    qtyInput.addEventListener('input', () => {
      totalSpan.textContent = formatPrice(food.price * Math.max(1, parseInt(qtyInput.value, 10) || 1));
    });

    getEl('add-cart-btn').addEventListener('click', () => {
      clearAlert('alert-container');
      const qty = parseInt(qtyInput.value, 10);
      if (!Number.isInteger(qty) || qty < 1) return showAlert('alert-container', 'Adet en az 1 olmalıdır.');

      const result = addToCart(food, qty);
      showAlert(
        'alert-container',
        result.ok ? `"${food.title}" (${qty} adet) sepete eklendi. Sepette toplam ${result.count} yemek var.` : result.error,
        result.ok ? 'success' : 'warning'
      );
      if (result.ok) resetQty();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    if (isCustomer) {
      getEl('order-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAlert('alert-container');
        const qty = parseInt(qtyInput.value, 10);
        const btn = getEl('order-btn');
        if (!Number.isInteger(qty) || qty < 1) return showAlert('alert-container', 'Adet en az 1 olmalıdır.');

        setButtonLoading(btn, true);
        try {
          await apiFetch('/api/orders', { method: 'POST', body: { food_id: Number(food.id), quantity: qty } });
          showAlert('alert-container', 'Siparişiniz başarıyla oluşturuldu!', 'success');
          resetQty();
        } catch (err) {
          showAlert('alert-container', err.message);
        } finally {
          setButtonLoading(btn, false);
        }
      });
    }
  }

  function renderReviewForm(user, id) {
    const box = getEl('review-form-container');
    if (!user || user.role !== 'customer') {
      box.innerHTML = '';
      return;
    }

    box.innerHTML = `
      <hr>
      <form id="review-form" novalidate>
        <div class="mb-3">
          <label for="rating" class="form-label fw-semibold">Puan</label>
          <select id="rating" class="form-select" required>
            <option value="5">5 - Harika</option>
            <option value="4">4 - Çok İyi</option>
            <option value="3">3 - İyi</option>
            <option value="2">2 - İdare Eder</option>
            <option value="1">1 - Kötü</option>
          </select>
        </div>
        <div class="mb-3">
          <label for="comment" class="form-label fw-semibold">Yorumunuz</label>
          <textarea id="comment" class="form-control" rows="3" placeholder="Deneyiminizi paylaşın..." required></textarea>
        </div>
        <div class="form-actions">
          <button type="submit" id="review-btn" class="btn btn-outline-primary flex-grow-1 fw-semibold">
            <i class="fa-solid fa-paper-plane me-1" aria-hidden="true"></i>Yorum Yap
          </button>
          <button type="reset" class="btn btn-outline-secondary">Temizle</button>
        </div>
      </form>`;

    getEl('review-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAlert('alert-container');
      const rating = parseInt(getVal('rating'), 10);
      const comment = getVal('comment');
      const btn = getEl('review-btn');
      if (!comment) return showAlert('alert-container', 'Yorum alanı boş bırakılamaz.');

      setButtonLoading(btn, true);
      try {
        await apiFetch('/api/reviews', { method: 'POST', body: { food_id: Number(id), rating, comment } });
        showAlert('alert-container', 'Yorumunuz başarıyla eklendi.', 'success');
        getEl('comment').value = '';
        const refreshed = await apiFetch(`/api/reviews/${encodeURIComponent(id)}`);
        renderReviews(refreshed.reviews || []);
      } catch (err) {
        showAlert('alert-container', err.message);
      } finally {
        setButtonLoading(btn, false);
      }
    });
  }

  try {
    const [{ food, reviews = [] }, currentUser] = await Promise.all([
      apiFetch(`/api/foods/${encodeURIComponent(foodId)}`),
      getCurrentUser()
    ]);

    const imgEl = getEl('food-image');
    const rawImg = food.image_url || FALLBACK_FOOD_IMAGE;
    imgEl.src = rawImg;
    imgEl.alt = `${food.title} - ${food.cook_name}`;
    attachImageFallback(imgEl, rawImg);

    document.title = `${food.title} - Ev Lezzetleri`;
    getEl('food-caption').textContent = `${food.title} (${food.city})`;
    getEl('food-category').textContent = food.category;
    getEl('food-city').innerHTML = `<i class="fa-solid fa-location-dot me-1" aria-hidden="true"></i>${escapeHtml(food.city)}`;
    getEl('food-title').textContent = food.title;
    getEl('food-cook').innerHTML = `<i class="fa-solid fa-user me-1" aria-hidden="true"></i>Aşçı: <strong>${escapeHtml(food.cook_name)}</strong>`;
    getEl('food-description').textContent = food.description;
    getEl('food-price').textContent = formatPrice(food.price);

    renderOrderCard(currentUser, food);
    renderReviews(reviews);
    renderReviewForm(currentUser, food.id);
    getEl('food-detail-wrapper').classList.remove('d-none');
  } catch (err) {
    getEl('food-detail-wrapper').classList.add('d-none');
    showAlert('alert-container', err.status === 404 ? 'Yemek bulunamadı.' : err.message);
  }
});
