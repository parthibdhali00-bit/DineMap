(() => {
  'use strict';
  const { restaurants, restaurantCard, showRestaurantDetails } = window.DineMap;
  const search = document.getElementById('exploreSearch');
  const cuisine = document.getElementById('exploreCuisine');
  const sort = document.getElementById('exploreSort');
  const grid = document.getElementById('exploreResults');
  const count = document.getElementById('exploreCount');
  const empty = document.getElementById('exploreEmpty');
  const initialCuisine = new URLSearchParams(window.location.search).get('cuisine');
  if (initialCuisine && [...cuisine.options].some(option => option.value === initialCuisine || option.text === initialCuisine)) cuisine.value = initialCuisine;

  function render() {
    const term = search.value.trim().toLowerCase();
    const selectedCuisine = cuisine.value;
    let matches = restaurants.filter(place => {
      const cuisineMatch = selectedCuisine === 'all' || place.categories.includes(selectedCuisine) || place.cuisine.toLowerCase().includes(selectedCuisine.toLowerCase());
      const searchable = [place.name, place.cuisine, place.area, ...place.categories, ...place.dishes.map(dish => dish[0])].join(' ').toLowerCase();
      return cuisineMatch && (!term || searchable.includes(term));
    });
    if (sort.value === 'rating') matches.sort((a, b) => Number(b.rating) - Number(a.rating));
    if (sort.value === 'cost-low') matches.sort((a, b) => a.avgCost - b.avgCost);
    if (sort.value === 'cost-high') matches.sort((a, b) => b.avgCost - a.avgCost);
    grid.innerHTML = matches.map(place => restaurantCard(place, { showCost: true })).join('');
    count.textContent = `${matches.length} ${matches.length === 1 ? 'place' : 'sample places'}`;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
  }

  document.getElementById('exploreForm').addEventListener('submit', event => { event.preventDefault(); render(); });
  [search, cuisine, sort].forEach(control => { control.addEventListener('input', render); control.addEventListener('change', render); });
  document.getElementById('exploreReset').addEventListener('click', () => { search.value = ''; cuisine.value = 'all'; sort.value = 'recommended'; render(); });
  grid.addEventListener('click', event => {
    const card = event.target.closest('[data-restaurant-id]');
    if (card) showRestaurantDetails(card.dataset.restaurantId);
  });
  grid.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) {
      event.preventDefault(); showRestaurantDetails(event.target.dataset.restaurantId);
    }
  });
  render();
})();
