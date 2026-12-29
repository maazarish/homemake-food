// Aşçı girişi portalı formu

document.addEventListener('DOMContentLoaded', async () => {
  const user = await getCurrentUser();
  if (user && user.role === 'cook') return redirectTo('/html/dashboard.html');
  if (user) {
    showAlert(
      'alert-container',
      'Şu anda müşteri hesabı ile giriş yaptınız. Aşçı paneline geçmek için aşçı hesabınızla giriş yapın.',
      'warning'
    );
  }

  setupLoginForm({
    formId: 'cook-login-form',
    buttonId: 'cook-login-btn',
    expectedRole: 'cook',
    redirectPath: '/html/dashboard.html',
    successMessage: 'Aşçı girişi başarılı, panelinize yönlendiriliyorsunuz...',
    errorMessage: 'Aşçı girişi başarısız.'
  });
});
