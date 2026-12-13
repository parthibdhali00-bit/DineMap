(() => {
  'use strict';
  const api = window.DineMapApi;
  const ui = window.DineMap;
  const form = document.getElementById('exploreForm');
  const search = document.getElementById('exploreSearch');
  const locationInput = document.getElementById('exploreLocation');
  const cuisine = document.getElementById('exploreCuisine');
  const sort = document.getElementById('exploreSort');
  const grid = document.getElementById('exploreResults');
  const count = document.getElementById('exploreCount');
  const empty = document.getElementById('exploreEmpty');
  const status = document.getElementById('exploreStatus');
  let results = [];
  let searchController = null;
  const map = ui.createMap('exploreMap', { statusId: 'exploreStatus', onSelect: place => { ui.highlightRestaurant(grid, place.id); ui.showRestaurantDetails(place.id); } });

  function render() {
    const selectedCuisine = cuisine.value.toLowerCase();
    let matches = results.filter(place => !selectedCuisine || selectedCuisine === 'all' || place.cuisine.toLowerCase().includes(selectedCuisine) || place.categoryLabel.toLowerCase().includes(selectedCuisine));
    if (sort.value === 'distance') matches.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    grid.innerHTML = matches.map(place => ui.restaurantCard(place, { showDistance: true })).join('');
    ui.setCurrentPlaces(matches);
    count.textContent = `${matches.length} ${matches.length === 1 ? 'place' : 'places'}`;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
    map?.setPlaces(matches);
  }

  async function searchPlaces() {
    const location = locationInput.value.trim();
    if (!location) { ui.showToast('Enter a city or area to search.'); locationInput.focus(); return; }
    const query = search.value.trim();
    searchController?.abort();
    searchController = new AbortController();
    const signal = searchController.signal;
    status.textContent = 'Resolving location and searching OpenStreetMap…';
    count.textContent = 'Searching…';
    grid.setAttribute('aria-busy', 'true');
    try {
      const center = await api.geocode(location, { signal });
      map?.setCenter(center);
      const response = await api.searchRestaurants(center, 10000, { query, signal });
      results = response.places;
      render();
      status.textContent = `${results.length} mapped food places within 10 km of ${center.displayName}. Results are based on OpenStreetMap tags.`;
      if (!results.length) status.textContent += ' Try a broader search term or another nearby location.';
    } catch (error) {
      if (signal.aborted) return;
      status.textContent = error.message;
      ui.showToast(error.message);
      count.textContent = '—';
    } finally { if (!signal.aborted) grid.removeAttribute('aria-busy'); }
  }

  form.addEventListener('submit', event => { event.preventDefault(); searchPlaces(); });
  [cuisine, sort].forEach(control => control.addEventListener('change', render));
  document.getElementById('exploreReset')?.addEventListener('click', () => { search.value = ''; cuisine.value = 'all'; sort.value = 'recommended'; render(); });
  grid.addEventListener('click', event => {
    const card = event.target.closest('[data-restaurant-id]');
    if (!card) return;
    ui.highlightRestaurant(grid, card.dataset.restaurantId);
    map?.selectPlace(card.dataset.restaurantId);
    ui.showRestaurantDetails(card.dataset.restaurantId);
  });
  grid.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) {
      event.preventDefault(); ui.highlightRestaurant(grid, event.target.dataset.restaurantId); map?.selectPlace(event.target.dataset.restaurantId); ui.showRestaurantDetails(event.target.dataset.restaurantId);
    }
  });
  const params = new URLSearchParams(location.search);
  if (params.has('cuisine')) cuisine.value = params.get('cuisine');
  if (params.has('location')) locationInput.value = params.get('location');
  if (locationInput.value.trim()) searchPlaces();
})();
