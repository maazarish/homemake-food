// Müşteri giriş sayfası formu (ortak setupLoginForm fonksiyonunu kullanır)

document.addEventListener('DOMContentLoaded', () => {
  setupLoginForm({
    formId: 'login-form',
    buttonId: 'login-btn',
    redirectPath: '/html/index.html',
    successMessage: 'Giriş başarılı, yönlendiriliyorsunuz...',
    errorMessage: 'Giriş başarısız.'
  });
});
