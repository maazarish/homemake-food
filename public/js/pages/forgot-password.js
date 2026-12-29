// Şifremi unuttum sayfası: iki adımlı sıfırlama kodu ve yeni şifre akışı

document.addEventListener('DOMContentLoaded', () => {
  const isCookFlow = getQueryParam('role') === 'cook';
  const loginBackUrl = isCookFlow ? '/html/cook-login.html' : '/html/login.html';

  if (isCookFlow) {
    getEl('role-badge').classList.remove('d-none');
    getEl('login-back-link').textContent = 'Aşçı Girişi sayfasına dön';
  }
  getEl('login-back-link').href = loginBackUrl;
  getEl('register-link').href = isCookFlow ? '/html/register.html?role=cook' : '/html/register.html';

  let resetEmail = '';
  const requestForm = getEl('request-form');
  const resetForm = getEl('reset-form');
  const demoCodeBox = getEl('demo-code-box');
  const stepSubtitle = getEl('step-subtitle');

  requestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert('alert-container');
    const email = getVal('email');
    const btn = getEl('request-btn');
    if (!validateEmail(email)) return showAlert('alert-container', 'Lütfen geçerli bir e-posta adresi giriniz.');

    setButtonLoading(btn, true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', { method: 'POST', body: { email } });
      resetEmail = email;
      showAlert('alert-container', res.message, 'success');

      if (res.demoCode) {
        demoCodeBox.innerHTML = `Demo sıfırlama kodunuz: <strong>${escapeHtml(res.demoCode)}</strong> <span class="text-muted">(15 dakika geçerli)</span>`;
        demoCodeBox.classList.remove('d-none');
      } else {
        demoCodeBox.classList.add('d-none');
      }

      requestForm.classList.add('d-none');
      resetForm.classList.remove('d-none');
      stepSubtitle.textContent = `${email} için oluşturulan 6 haneli kodu ve yeni şifrenizi giriniz.`;
    } catch (err) {
      showAlert('alert-container', err.message || 'Kod oluşturulamadı.');
    } finally {
      setButtonLoading(btn, false);
    }
  });

  getEl('back-step-btn').addEventListener('click', () => {
    resetForm.classList.add('d-none');
    requestForm.classList.remove('d-none');
    demoCodeBox.classList.add('d-none');
    stepSubtitle.textContent = 'Kayıtlı e-posta adresinizi girin, size 6 haneli şifre sıfırlama kodu oluşturalım.';
    clearAlert('alert-container');
  });

  resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert('alert-container');

    const code = getVal('reset-code');
    const newPassword = getEl('new-password').value;
    const confirmPassword = getEl('confirm-password').value;
    const btn = getEl('reset-btn');

    if (!/^\d{6}$/.test(code)) return showAlert('alert-container', 'Lütfen 6 haneli sıfırlama kodunu giriniz.');
    if (!validatePassword(newPassword)) return showAlert('alert-container', 'Yeni şifre en az 6 karakter olmalıdır.');
    if (newPassword !== confirmPassword) return showAlert('alert-container', 'Yeni şifreler birbiriyle eşleşmiyor.');

    setButtonLoading(btn, true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: { email: resetEmail, code, newPassword }
      });
      showAlert('alert-container', res.message, 'success');
      setTimeout(() => redirectTo(loginBackUrl), 1400);
    } catch (err) {
      showAlert('alert-container', err.message || 'Şifre güncellenemedi.');
      setButtonLoading(btn, false);
    }
  });
});
