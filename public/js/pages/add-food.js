// Yemek ekleme sayfası: aşçı doğrulaması ve yeni yemek formu

document.addEventListener('DOMContentLoaded', async () => {
  const form = getEl('add-food-form');
  const user = await getCurrentUser();

  if (!user) return redirectTo('/html/login.html');
  if (user.role !== 'cook') {
    showAlert('alert-container', 'Sadece ev aşçıları yemek ekleyebilir.', 'warning');
    form.querySelectorAll('input, textarea, select, button').forEach((el) => { el.disabled = true; });
    return;
  }
  if (user.city) getEl('city').value = user.city;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert('alert-container');

    const title = getVal('title');
    const description = getVal('description');
    const price = getVal('price');
    const category = getVal('category');
    const city = getVal('city');
    const imageUrl = getVal('image_url');
    const btn = getEl('submit-btn');

    if (!title || !description || !category || !city) {
      return showAlert('alert-container', 'Lütfen zorunlu alanları eksiksiz doldurunuz.');
    }
    if (!validatePrice(price)) {
      return showAlert('alert-container', "Fiyat 0'dan büyük olmalıdır.");
    }
    if (imageUrl && !/^(https?:\/\/|\/images\/)/i.test(imageUrl)) {
      return showAlert('alert-container', 'Görsel URL http://, https:// veya /images/ ile başlamalıdır.');
    }

    setButtonLoading(btn, true);
    try {
      await apiFetch('/api/foods', {
        method: 'POST',
        body: { title, description, price: Number(price), category, city, image_url: imageUrl }
      });
      showAlert('alert-container', 'Yemek başarıyla eklendi.', 'success');
      setTimeout(() => redirectTo('/html/dashboard.html'), 1000);
    } catch (err) {
      showAlert('alert-container', err.message);
      setButtonLoading(btn, false);
    }
  });
});
