// Kullanıcı paneli: ev aşçısı yemek/sipariş yönetimi ve müşteri sipariş geçmişi

document.addEventListener('DOMContentLoaded', async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser) return redirectTo('/html/login.html');

  getEl('dashboard-header').classList.remove('d-none');
  getEl('welcome-heading').textContent = `Merhaba, ${currentUser.name}`;
  getEl('role-subtitle').textContent =
    currentUser.role === 'cook' ? `Ev Aşçısı Paneli • ${currentUser.city}` : `Müşteri Paneli • ${currentUser.city}`;

  async function loadCookFoods() {
    const box = getEl('cook-foods-container');
    try {
      const { foods = [] } = await apiFetch('/api/foods');
      const myFoods = foods.filter((f) => f.user_id === currentUser.id);

      if (!myFoods.length) {
        box.innerHTML = '<p class="text-muted mb-0">Henüz yemek eklemediniz. <a href="/html/add-food.html" class="text-brand">Yeni yemek ekleyin</a>.</p>';
        return;
      }

      const rows = myFoods.map((f) => {
        const rawImg = f.image_url || FALLBACK_FOOD_IMAGE;
        return `
          <tr>
            <td><img src="${escapeHtml(rawImg)}" alt="${escapeHtml(f.title)}" class="table-thumb" data-src="${escapeHtml(rawImg)}"></td>
            <td><a href="/html/food-detail.html?id=${encodeURIComponent(f.id)}" class="fw-semibold text-decoration-none text-dark">${escapeHtml(f.title)}</a></td>
            <td class="food-card-price text-nowrap">${formatPrice(f.price)}</td>
            <td class="text-end">
              <button type="button" class="btn btn-outline-danger btn-sm" data-delete="${f.id}">
                <i class="fa-solid fa-trash me-1" aria-hidden="true"></i>Sil
              </button>
            </td>
          </tr>`;
      });

      box.innerHTML = createTable(['Görsel', 'Yemek', 'Fiyat', 'İşlem'], rows);
      box.querySelectorAll('img[data-src]').forEach((img) => attachImageFallback(img, img.dataset.src));
    } catch (err) {
      showAlert('alert-container', err.message);
    }
  }

  async function loadCookOrders() {
    const box = getEl('cook-orders-container');
    try {
      const { orders = [] } = await apiFetch('/api/orders/my');
      if (!orders.length) {
        box.innerHTML = '<p class="text-muted mb-0">Henüz gelen sipariş bulunmamaktadır.</p>';
        return;
      }

      const statuses = [
        ['pending', 'Beklemede'],
        ['accepted', 'Onaylandı'],
        ['delivered', 'Teslim Edildi'],
        ['cancelled', 'İptal Edildi']
      ];

      const rows = orders.map((o) => `
        <tr>
          <td class="fw-semibold">${escapeHtml(o.food_title)}</td>
          <td>${o.quantity}</td>
          <td class="food-card-price text-nowrap">${formatPrice(o.total_price)}</td>
          <td>
            <select class="form-select form-select-sm" data-order-id="${o.id}">
              ${statuses.map(([val, label]) => `<option value="${val}" ${o.status === val ? 'selected' : ''}>${label}</option>`).join('')}
            </select>
          </td>
        </tr>`);

      box.innerHTML = createTable(['Yemek', 'Adet', 'Toplam', 'Durum'], rows);
    } catch (err) {
      showAlert('alert-container', err.message);
    }
  }

  async function loadCustomerOrders() {
    const box = getEl('customer-orders-container');
    try {
      const { orders = [] } = await apiFetch('/api/orders/my');
      if (!orders.length) {
        box.innerHTML = '<p class="text-muted mb-0">Henüz sipariş vermediniz.</p>';
        return;
      }

      const rows = orders.map((o) => {
        const s = getOrderStatusInfo(o.status);
        return `
          <tr>
            <td><a href="/html/food-detail.html?id=${encodeURIComponent(o.food_id)}" class="fw-semibold text-decoration-none text-dark">${escapeHtml(o.food_title)}</a></td>
            <td>${o.quantity}</td>
            <td class="food-card-price text-nowrap">${formatPrice(o.total_price)}</td>
            <td><span class="badge ${s.badgeClass}">${s.label}</span></td>
            <td class="small text-muted text-nowrap">${formatDate(o.created_at)}</td>
          </tr>`;
      });

      box.innerHTML = createTable(['Yemek', 'Adet', 'Toplam', 'Durum', 'Tarih'], rows);
    } catch (err) {
      showAlert('alert-container', err.message);
    }
  }

  if (currentUser.role !== 'cook') {
    getEl('customer-view').classList.remove('d-none');
    return loadCustomerOrders();
  }

  getEl('cook-view').classList.remove('d-none');
  await Promise.all([loadCookFoods(), loadCookOrders()]);

  getEl('cook-foods-container').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-delete]');
    if (!btn || !(await showConfirm('Bu yemeği silmek istediğinize emin misiniz?'))) return;
    setButtonLoading(btn, true);
    try {
      await apiFetch(`/api/foods/${btn.dataset.delete}`, { method: 'DELETE' });
      showAlert('alert-container', 'Yemek başarıyla silindi.', 'success');
      await Promise.all([loadCookFoods(), loadCookOrders()]);
    } catch (err) {
      showAlert('alert-container', err.message);
      setButtonLoading(btn, false);
    }
  });

  getEl('cook-orders-container').addEventListener('change', async (e) => {
    const select = e.target.closest('select[data-order-id]');
    if (!select) return;
    try {
      await apiFetch(`/api/orders/${select.dataset.orderId}/status`, { method: 'PATCH', body: { status: select.value } });
      showAlert('alert-container', 'Sipariş durumu güncellendi.', 'success');
    } catch (err) {
      showAlert('alert-container', err.message);
      loadCookOrders();
    }
  });
});
