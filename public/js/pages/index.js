// Ana sayfa: anlık yemek arama ve kategori filtresi

document.addEventListener('DOMContentLoaded', () => {
  const foodGrid = getEl('food-grid');
  const emptyMessage = getEl('empty-message');
  const searchForm = getEl('search-form');
  const searchInput = getEl('search-input');
  const categoryButtons = document.querySelectorAll('[data-category]');

  let currentCategory = 'all';

  function selectCategory(cat) {
    currentCategory = cat;
    categoryButtons.forEach((btn) => {
      const active = btn.dataset.category === cat;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  async function loadFoods() {
    try {
      const params = new URLSearchParams();
      if (getVal('search-input')) params.append('search', getVal('search-input'));
      if (currentCategory !== 'all') params.append('category', currentCategory);

      const { foods = [] } = await apiFetch(`/api/foods?${params.toString()}`);
      foodGrid.innerHTML = '';
      emptyMessage.classList.toggle('d-none', foods.length > 0);
      foods.forEach((food) => foodGrid.appendChild(createFoodCard(food)));
    } catch (err) {
      showAlert('alert-container', err.message || 'Yemekler yüklenirken hata oluştu.');
    }
  }

  if (searchInput) {
    searchInput.addEventListener('input', loadFoods);
    searchInput.addEventListener('search', loadFoods);
  }

  if (searchForm) {
    searchForm.addEventListener('submit', (e) => { e.preventDefault(); loadFoods(); });
    searchForm.addEventListener('reset', () => {
      setTimeout(() => { selectCategory('all'); loadFoods(); }, 0);
    });
  }

  categoryButtons.forEach((btn) => {
    btn.addEventListener('click', () => { selectCategory(btn.dataset.category); loadFoods(); });
  });

  loadFoods();
});
