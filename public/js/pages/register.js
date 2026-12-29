// Kayıt sayfası: ?role=cook parametresine göre müşteri veya aşçı kaydı

document.addEventListener('DOMContentLoaded', () => {
  const role = getQueryParam('role') === 'cook' ? 'cook' : 'customer';

  if (role === 'cook') {
    document.title = 'Aşçı Kaydı - Ev Lezzetleri';
    getEl('register-role-badge').classList.remove('d-none');
    getEl('register-title').textContent = 'Yeni Aşçı Hesabı Oluştur';
    getEl('register-subtitle').textContent = 'Ev aşçısı hesabınızı oluşturarak yemeklerinizi paylaşın ve sipariş alın.';
  }

  const form = getEl('register-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert('alert-container');

    const name = getVal('name');
    const email = getVal('email');
    const password = getEl('password').value;
    const city = getVal('city');
    const btn = getEl('register-btn');

    if (!name || !city) return showAlert('alert-container', 'Lütfen ad soyad ve şehir alanlarını doldurunuz.');
    if (!validateEmail(email)) return showAlert('alert-container', 'Lütfen geçerli bir e-posta adresi giriniz.');
    if (!validatePassword(password)) return showAlert('alert-container', 'Şifre en az 6 karakter olmalıdır.');

    setButtonLoading(btn, true);
    try {
      await apiFetch('/api/auth/register', { method: 'POST', body: { name, email, password, role, city } });
      showAlert('alert-container', 'Kayıt başarılı, yönlendiriliyorsunuz...', 'success');
      setTimeout(() => redirectTo(role === 'cook' ? '/html/dashboard.html' : '/html/index.html'), 1000);
    } catch (err) {
      showAlert('alert-container', err.message || 'Kayıt başarısız.');
      setButtonLoading(btn, false);
    }
  });
});
