(() => {
  'use strict';
  const api = window.DineMapApi;
  const ui = window.DineMap;
  const form = document.getElementById('nearbySearchForm');
  const locationInput = document.getElementById('nearbyLocation');
  const radius = document.getElementById('nearbyRadius');
  const cuisine = document.getElementById('nearbyCuisine');
  const status = document.getElementById('nearbyStatus');
  const grid = document.getElementById('nearbyResults');
  const count = document.getElementById('nearbyCount');
  const empty = document.getElementById('nearbyEmpty');
  let center = null;
  let results = [];
  let searchController = null;
  let geocodeController = null;
  let locationSequence = 0;
  const map = ui.createMap('nearbyMap', { statusId: 'nearbyMapStatus', onSelect: place => { ui.highlightRestaurant(grid, place.id); ui.showRestaurantDetails(place.id); } });

  function render() {
    const selectedCuisine = cuisine.value.toLowerCase();
    const matches = results.filter(place => !selectedCuisine || selectedCuisine === 'all' || place.cuisine.toLowerCase().includes(selectedCuisine) || place.categoryLabel.toLowerCase().includes(selectedCuisine));
    grid.innerHTML = matches.map(place => ui.restaurantCard(place, { showDistance: true })).join('');
    ui.setCurrentPlaces(matches);
    count.textContent = `${matches.length} ${matches.length === 1 ? 'place' : 'places'}`;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
    map?.setPlaces(matches);
  }

  async function loadAround(point) {
    center = point;
    const radiusKm = Number(radius.value) || 5;
    status.textContent = `Searching within ${radiusKm} km…`;
    document.getElementById('nearbyMapStatus').textContent = 'Loading restaurant markers…';
    count.textContent = 'Searching…';
    searchController?.abort();
    searchController = new AbortController();
    const signal = searchController.signal;
    grid.setAttribute('aria-busy', 'true');
    try {
      const response = await api.searchRestaurants(center, radiusKm * 1000, { signal });
      results = response.places;
      render();
      const label = locationInput.value.trim() || 'your current location';
      status.textContent = `${results.length} mapped food places found within ${radiusKm} km of ${label}. Distances are straight-line estimates, not road distances.`;
      document.getElementById('nearbyMapStatus').textContent = `${results.length} OSM locations displayed · Map data © OpenStreetMap`;
      if (!results.length) status.textContent = `No mapped food places were found within ${radiusKm} km. Try a larger radius or another location.`;
    } catch (error) {
      if (signal.aborted) return;
      status.textContent = error.message;
      document.getElementById('nearbyMapStatus').textContent = error.message;
      ui.showToast(error.message);
      count.textContent = '—';
    } finally { if (!signal.aborted) grid.removeAttribute('aria-busy'); }
  }

  async function searchTypedLocation() {
    const value = locationInput.value.trim();
    if (!value) { ui.showToast('Enter an area or city, or use your current location.'); locationInput.focus(); return; }
    locationSequence += 1;
    geocodeController?.abort();
    searchController?.abort();
    geocodeController = new AbortController();
    const signal = geocodeController.signal;
    status.textContent = 'Finding the selected location…';
    try { const point = await api.geocode(value, { signal }); map?.setCenter(point); await loadAround(point); }
    catch (error) { if (signal.aborted) return; grid.removeAttribute('aria-busy'); status.textContent = error.message; ui.showToast(error.message); }
  }

  form.addEventListener('submit', event => { event.preventDefault(); searchTypedLocation(); });
  document.getElementById('nearbyLocate').addEventListener('click', () => {
    const requestId = ++locationSequence;
    geocodeController?.abort();
    searchController?.abort();
    grid.removeAttribute('aria-busy');
    status.textContent = 'Requesting your browser location permission…';
    ui.requestLocation(async coords => {
      if (requestId !== locationSequence) return;
      const point = { lat: coords.latitude, lon: coords.longitude };
      locationInput.value = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
      map?.setCenter(point);
      try {
        const address = await api.reverseGeocode(point.lat, point.lon);
        if (requestId !== locationSequence) return;
        locationInput.value = address.displayName;
      } catch (_) { /* Coordinates remain visible when reverse geocoding is unavailable. */ }
      if (requestId === locationSequence) await loadAround(point);
    }, message => { if (requestId === locationSequence) { status.textContent = message; ui.showToast(message); } });
  });
  [radius, cuisine].forEach(control => control.addEventListener('change', () => { if (center) loadAround(center); }));
  grid.addEventListener('click', event => {
    const card = event.target.closest('[data-restaurant-id]');
    if (card) { ui.highlightRestaurant(grid, card.dataset.restaurantId); map?.selectPlace(card.dataset.restaurantId); ui.showRestaurantDetails(card.dataset.restaurantId); }
  });
  grid.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) {
      event.preventDefault(); ui.highlightRestaurant(grid, event.target.dataset.restaurantId); map?.selectPlace(event.target.dataset.restaurantId); ui.showRestaurantDetails(event.target.dataset.restaurantId);
    }
  });
  const params = new URLSearchParams(location.search);
  if (params.has('location')) { locationInput.value = params.get('location'); searchTypedLocation(); }
})();
