(() => {
  'use strict';
  const api = window.DineMapApi;
  const ui = window.DineMap;
  const slider = document.getElementById('budgetSlider');
  const locationInput = document.getElementById('budgetLocation');
  const people = document.getElementById('budgetPeople');
  const cuisine = document.getElementById('budgetCuisine');
  const fineDining = document.getElementById('budgetFineDining');
  const value = document.getElementById('budgetValue');
  const grid = document.getElementById('budgetResults');
  const count = document.getElementById('budgetCount');
  const summary = document.getElementById('budgetSummary');
  const empty = document.getElementById('budgetEmpty');
  const status = document.getElementById('budgetStatus');
  let allPlaces = [];
  let center = null;
  let searchController = null;
  const map = ui.createMap('budgetMap', { statusId: 'budgetMapStatus', onSelect: place => { ui.highlightRestaurant(grid, place.id); ui.showRestaurantDetails(place.id); } });

  function render() {
    const selectedCuisine = cuisine.value.toLowerCase();
    let matches = allPlaces.filter(place => !selectedCuisine || selectedCuisine === 'all' || place.cuisine.toLowerCase().includes(selectedCuisine) || place.categoryLabel.toLowerCase().includes(selectedCuisine));
    if (!fineDining.checked) matches = matches.filter(place => String(place.tags?.['dining_style'] || '').toLowerCase() !== 'fine_dining');
    grid.innerHTML = matches.map(place => ui.restaurantCard(place, { showDistance: true })).join('');
    ui.setCurrentPlaces(matches);
    count.textContent = `${matches.length} places`;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
    const budget = Number(slider.value);
    const groupSize = Number(people.value);
    summary.textContent = `Your selected target is ₹${budget.toLocaleString('en-IN')} per person for ${groupSize} ${groupSize === 1 ? 'person' : 'people'}. OpenStreetMap does not provide consistent meal prices, so these places are not confirmed to fit that budget. Contact the venue or check its official menu before visiting.`;
    map?.setPlaces(matches);
    document.getElementById('budgetMapStatus').textContent = `${matches.length} mapped food places · No verified meal prices supplied`;
  }

  async function searchBudgetArea() {
    const location = locationInput.value.trim();
    if (!location) { ui.showToast('Enter a city or area to search for food places.'); locationInput.focus(); return; }
    searchController?.abort();
    searchController = new AbortController();
    const signal = searchController.signal;
    status.textContent = 'Searching real food-place listings…';
    try {
      center = await api.geocode(location, { signal });
      map?.setCenter(center);
      const response = await api.searchRestaurants(center, 10000, { signal });
      allPlaces = response.places;
      render();
      status.textContent = `Live OpenStreetMap listings near ${center.displayName}. Budget is a target only; no verified menu-price feed is connected.`;
    } catch (error) { if (signal.aborted) return; status.textContent = error.message; ui.showToast(error.message); count.textContent = '—'; }
  }

  slider.addEventListener('input', () => { value.textContent = `₹${Number(slider.value).toLocaleString('en-IN')}`; render(); });
  [people, cuisine, fineDining].forEach(control => control.addEventListener('change', render));
  document.getElementById('budgetApply').addEventListener('click', searchBudgetArea);
  document.getElementById('budgetSearchForm').addEventListener('submit', event => { event.preventDefault(); searchBudgetArea(); });
  document.getElementById('budgetLocate').addEventListener('click', () => {
    searchController?.abort();
    searchController = new AbortController();
    const signal = searchController.signal;
    status.textContent = 'Requesting location permission…';
    ui.requestLocation(async coords => {
      if (signal.aborted) return;
      center = { lat: coords.latitude, lon: coords.longitude };
      locationInput.value = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
      map?.setCenter(center);
      try { const response = await api.searchRestaurants(center, 10000, { signal }); allPlaces = response.places; render(); status.textContent = `Live listings around your current location. Meal prices are not available from this source.`; }
      catch (error) { if (signal.aborted) return; status.textContent = error.message; ui.showToast(error.message); }
    }, message => { if (!signal.aborted) { status.textContent = message; ui.showToast(message); } });
  });
  grid.addEventListener('click', event => { const card = event.target.closest('[data-restaurant-id]'); if (card) { ui.highlightRestaurant(grid, card.dataset.restaurantId); map?.selectPlace(card.dataset.restaurantId); ui.showRestaurantDetails(card.dataset.restaurantId); } });
  grid.addEventListener('keydown', event => { if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) { event.preventDefault(); ui.highlightRestaurant(grid, event.target.dataset.restaurantId); map?.selectPlace(event.target.dataset.restaurantId); ui.showRestaurantDetails(event.target.dataset.restaurantId); } });
  render();
})();
