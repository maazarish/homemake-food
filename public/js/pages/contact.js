// İletişim sayfası formu ve doğrulama

document.addEventListener('DOMContentLoaded', () => {
  const form = getEl('contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert('alert-container');

    const name = getVal('name');
    const email = getVal('email');
    const message = getVal('message');
    const btn = getEl('submit-btn');

    if (!name || !message) return showAlert('alert-container', 'Lütfen tüm alanları eksiksiz doldurunuz.');
    if (!validateEmail(email)) return showAlert('alert-container', 'Lütfen geçerli bir e-posta adresi giriniz.');

    setButtonLoading(btn, true);
    try {
      await apiFetch('/api/contact', { method: 'POST', body: { name, email, message } });
      showAlert('alert-container', 'Mesajınız alındı. En kısa sürede dönüş yapacağız.', 'success');
      form.reset();
    } catch (err) {
      showAlert('alert-container', err.message);
    } finally {
      setButtonLoading(btn, false);
    }
  });
});
