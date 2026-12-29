// Ortak yardımcı fonksiyonlar (API, doğrulama, uyarılar, biçimlendirme ve sepet)

const FALLBACK_FOOD_IMAGE = '/images/hero-banner.jpg';
const CART_STORAGE_KEY = 'evLezzetleriCart';

const getEl = (id) => document.getElementById(id);
const getVal = (id) => (getEl(id) ? getEl(id).value.trim() : '');
const getQueryParam = (name) => new URLSearchParams(window.location.search).get(name);
const showConfirm = (message) => Promise.resolve(window.confirm(message));
const redirectTo = (path) => { window.location.href = path; };

// Görsel yüklenemezse önce .svg karşılığını, sonra varsayılan görseli dener
function attachImageFallback(imgEl, primarySrc) {
  if (!imgEl) return;
  const svgSrc = typeof primarySrc === 'string' && /\.jpg$/i.test(primarySrc)
    ? primarySrc.replace(/\.jpg$/i, '.svg')
    : null;
  const list = [svgSrc, FALLBACK_FOOD_IMAGE].filter(Boolean);
  let idx = 0;

  imgEl.addEventListener('error', () => {
    while (idx < list.length) {
      const next = list[idx++];
      if (imgEl.getAttribute('src') !== next) {
        imgEl.src = next;
        return;
      }
    }
  });
}

// XSS koruması
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text == null ? '' : String(text);
  return div.innerHTML;
}

// Ortak API isteği
async function apiFetch(url, options = {}) {
  const config = {
    credentials: 'include',
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  };
  if (config.body && typeof config.body !== 'string') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Bir hata oluştu.');
    error.status = response.status;
    throw error;
  }
  return data;
}

// Doğrulama yardımcıları
const validateEmail = (email) => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const validatePassword = (password) => typeof password === 'string' && password.length >= 6;
const validatePrice = (price) => Number.isFinite(Number(price)) && Number(price) > 0;

// Uyarı bileşeni (Alert Component)
function showAlert(containerId, message, type = 'danger') {
  const box = getEl(containerId);
  if (!box) return;
  box.innerHTML = `
    <div class="alert alert-${escapeHtml(type)} alert-dismissible fade show" role="alert">
      ${escapeHtml(message)}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Uyarıyı kapat"></button>
    </div>`;
  setTimeout(() => { if (box) box.innerHTML = ''; }, 4000);
}

function clearAlert(containerId) {
  const box = getEl(containerId);
  if (box) box.innerHTML = '';
}

// Biçimlendirme yardımcıları
function formatPrice(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 TL';
  return Number.isInteger(num) ? `${num} ₺` : `${num.toFixed(2).replace('.', ',')} ₺`;
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString.includes('T') ? dateString : `${dateString.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('tr-TR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

function setButtonLoading(btn, isLoading) {
  if (!btn) return;
  if (isLoading) {
    btn.dataset.originalHtml = btn.dataset.originalHtml || btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Lütfen bekleyin...';
  } else {
    btn.disabled = false;
    if (btn.dataset.originalHtml) btn.innerHTML = btn.dataset.originalHtml;
  }
}

function getOrderStatusInfo(status) {
  const map = {
    pending: { label: 'Beklemede', badgeClass: 'bg-warning text-dark' },
    accepted: { label: 'Onaylandı', badgeClass: 'bg-info text-dark' },
    delivered: { label: 'Teslim Edildi', badgeClass: 'bg-success' },
    cancelled: { label: 'İptal Edildi', badgeClass: 'bg-secondary' }
  };
  return map[status] || { label: status, badgeClass: 'bg-secondary' };
}

function renderStars(rating) {
  const full = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

// Ortak giriş formu bileşeni
function setupLoginForm({ formId, buttonId, expectedRole, redirectPath, successMessage, errorMessage }) {
  const form = getEl(formId);
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert('alert-container');

    const email = getVal('email');
    const password = getEl('password').value;
    const btn = getEl(buttonId);

    if (!validateEmail(email)) return showAlert('alert-container', 'Lütfen geçerli bir e-posta adresi giriniz.');
    if (!validatePassword(password)) return showAlert('alert-container', 'Şifre en az 6 karakter olmalıdır.');

    setButtonLoading(btn, true);
    try {
      const body = expectedRole ? { email, password, expectedRole } : { email, password };
      await apiFetch('/api/auth/login', { method: 'POST', body });
      showAlert('alert-container', successMessage, 'success');
      setTimeout(() => redirectTo(redirectPath), 1000);
    } catch (err) {
      showAlert('alert-container', err.message || errorMessage);
      setButtonLoading(btn, false);
    }
  });
}

// --- Sepet (localStorage) Yönetimi ---
const lowerCity = (c) => String(c || '').trim().toLocaleLowerCase('tr-TR');

function getCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '{}');
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter((i) => i && Number(i.id) > 0 && Number(i.quantity) > 0 && i.city)
      : [];
    return items.length ? { city: parsed.city || items[0].city, items } : { city: null, items: [] };
  } catch {
    return { city: null, items: [] };
  }
}

function saveCart(cart) {
  const items = Array.isArray(cart.items) ? cart.items : [];
  const next = { city: items.length ? (cart.city || items[0].city) : null, items };
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
  updateCartBadge();
  return next;
}

const getCartCount = () => getCart().items.reduce((sum, i) => sum + Number(i.quantity), 0);
const getCartTotal = () => Number(getCart().items.reduce((sum, i) => sum + Number(i.price) * Number(i.quantity), 0).toFixed(2));

function addToCart(food, quantity = 1) {
  const qty = Math.floor(Number(quantity));
  if (!food || !food.id || !food.city) return { ok: false, error: 'Geçersiz yemek bilgisi.' };
  if (!Number.isInteger(qty) || qty < 1) return { ok: false, error: 'Adet en az 1 olmalıdır.' };

  const cart = getCart();
  if (cart.items.length > 0 && lowerCity(cart.city) !== lowerCity(food.city)) {
    return {
      ok: false,
      error: `Sepette yalnızca aynı şehirden yemekler olabilir. Sepetinizde ${cart.city} şehrinden yemekler var; ${food.city} şehrinden yemek eklemek için önce sepeti boşaltın.`
    };
  }

  const existing = cart.items.find((i) => Number(i.id) === Number(food.id));
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.items.push({
      id: Number(food.id),
      title: String(food.title || ''),
      price: Number(food.price),
      city: String(food.city),
      image_url: food.image_url ? String(food.image_url) : '',
      cook_name: food.cook_name ? String(food.cook_name) : '',
      quantity: qty
    });
  }

  cart.city = cart.city || String(food.city);
  saveCart(cart);
  return { ok: true, count: getCartCount(), city: cart.city };
}

function updateCartItemQuantity(foodId, quantity) {
  const cart = getCart();
  const id = Number(foodId);
  const qty = Math.floor(Number(quantity));

  if (qty <= 0) {
    cart.items = cart.items.filter((i) => Number(i.id) !== id);
  } else {
    const item = cart.items.find((i) => Number(i.id) === id);
    if (item) item.quantity = qty;
  }
  return saveCart(cart);
}

const removeFromCart = (foodId) => updateCartItemQuantity(foodId, 0);
const clearCart = () => saveCart({ city: null, items: [] });

function updateCartBadge() {
  const count = String(getCartCount());
  document.querySelectorAll('.cart-count-badge').forEach((el) => { el.textContent = count; });
}

window.addEventListener('storage', (e) => {
  if (e.key === CART_STORAGE_KEY) updateCartBadge();
});
