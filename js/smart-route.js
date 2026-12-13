(() => {
  'use strict';
  const api = window.DineMapApi;
  const ui = window.DineMap;
  const form = document.getElementById('routeForm');
  const startInput = document.getElementById('routeStart');
  const endInput = document.getElementById('routeEnd');
  const radiusSelect = document.getElementById('routeStops');
  const timeline = document.getElementById('routeTimeline');
  const title = document.getElementById('routeTitle');
  const status = document.getElementById('routeStatus');
  const footer = document.getElementById('routeFooter');
  const cost = document.getElementById('routeCost');
  const mapStatus = document.getElementById('routeMapStatus');
  const map = ui.createMap('routeMap', { statusId: 'routeMapStatus', onSelect: place => { ui.highlightRestaurant(timeline, place.id); ui.showRestaurantDetails(place.id); } });
  let routeGeneration = 0;
  let routeController = null;
  let linkedDestination = '';
  let linkedDestinationLabel = '';

  const safe = value => ui.escapeHTML(value);
  function formatDistance(meters) { return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`; }
  function formatDuration(seconds) {
    const minutes = Math.max(1, Math.round(seconds / 60));
    const hours = Math.floor(minutes / 60);
    return hours ? `${hours} hr ${minutes % 60} min` : `${minutes} min`;
  }

  async function buildRoute(event) {
    event?.preventDefault();
    const generation = ++routeGeneration;
    routeController?.abort();
    routeController = new AbortController();
    const signal = routeController.signal;
    const start = startInput.value.trim();
    const end = endInput.value.trim();
    if (!start || !end) { ui.showToast('Enter both a starting point and destination.'); return; }
    status.textContent = 'Resolving locations…';
    mapStatus.textContent = 'Finding coordinates for both places…';
    map?.clearRoute();
    map?.setPlaces([]);
    footer.hidden = true;
    timeline.setAttribute('aria-busy', 'true');
    try {
      const destinationQuery = linkedDestination && end === linkedDestinationLabel ? linkedDestination : end;
      const [origin, destination] = await Promise.all([api.geocode(start, { signal }), api.geocode(destinationQuery, { signal })]);
      if (generation !== routeGeneration) return;
      title.textContent = `${start} → ${end}`;
      status.textContent = 'Calculating road route…';
      const route = await api.calculateRoute(origin, destination, 'driving', { signal });
      if (generation !== routeGeneration) return;
      map?.setCenter(origin);
      map?.setRoute(route);
      const distance = formatDistance(route.distanceMeters);
      const duration = formatDuration(route.durationSeconds);
      timeline.innerHTML = `<div class="route-point route-start"><span class="route-marker">A</span><div><small>START</small><strong>${safe(origin.displayName)}</strong><p>${origin.lat.toFixed(5)}, ${origin.lon.toFixed(5)}</p></div></div><div class="route-stop"><span class="route-marker">⌁</span><div class="route-stop-copy"><small>OSRM ROAD ROUTE · ${safe(route.profile.toUpperCase())}</small><strong>${distance} · ${duration}</strong><p>Estimated route duration from the road network. This is not a live-traffic prediction.</p></div></div><div class="route-point route-end"><span class="route-marker">B</span><div><small>DESTINATION</small><strong>${safe(destination.displayName)}</strong><p>${destination.lat.toFixed(5)}, ${destination.lon.toFixed(5)}</p></div></div>`;
      cost.textContent = `Road distance: ${distance}. Estimated travel time: ${duration}. Route provider: OSRM.`;
      footer.hidden = false;
      mapStatus.textContent = 'Route drawn from returned OSRM GeoJSON geometry · © OpenStreetMap contributors';
      status.textContent = 'Road route calculated';
      const radiusKm = Number(radiusSelect.value) || 5;
      try {
        const nearby = await api.searchRestaurants(destination, radiusKm * 1000, { signal });
        if (generation !== routeGeneration) return;
        if (nearby.places.length) {
          const cards = nearby.places.slice(0, 4).map(place => ui.restaurantCard(place, { showDistance: true })).join('');
          timeline.insertAdjacentHTML('beforeend', `<section class="route-nearby-places"><h3>Food places near your destination</h3><div class="dm-card-grid">${cards}</div></section>`);
          ui.setCurrentPlaces(nearby.places);
          map?.setPlaces(nearby.places);
          map?.setRoute(route);
        }
      } catch (_) { /* Route remains usable when the separate POI provider is unavailable. */ }
      if (generation !== routeGeneration) return;
      timeline.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) {
      if (generation !== routeGeneration) return;
      status.textContent = 'Route unavailable';
      mapStatus.textContent = error.message;
      timeline.innerHTML = `<div class="route-empty-state"><strong>We could not calculate this route</strong><p>${safe(error.message)}</p></div>`;
      ui.showToast(error.message);
    } finally { if (generation === routeGeneration) timeline.removeAttribute('aria-busy'); }
  }

  form.addEventListener('submit', buildRoute);
  document.getElementById('routeReset').addEventListener('click', () => {
    routeGeneration += 1;
    routeController?.abort();
    timeline.removeAttribute('aria-busy');
    startInput.value = '';
    endInput.value = '';
    linkedDestination = '';
    linkedDestinationLabel = '';
    status.textContent = 'Ready to plan';
    title.textContent = 'Your route preview';
    timeline.innerHTML = '<div class="route-empty-state"><span>⌁</span><strong>Your food route starts here</strong><p>Enter your journey details and build a road route.</p></div>';
    map?.clearRoute();
    map?.setPlaces([]);
    mapStatus.textContent = 'Choose two locations to display a route.';
    footer.hidden = true;
  });
  timeline.addEventListener('click', event => { const card = event.target.closest('[data-restaurant-id]'); if (card) { ui.highlightRestaurant(timeline, card.dataset.restaurantId); map?.selectPlace(card.dataset.restaurantId); ui.showRestaurantDetails(card.dataset.restaurantId); } });
  timeline.addEventListener('keydown', event => { if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) { event.preventDefault(); ui.highlightRestaurant(timeline, event.target.dataset.restaurantId); map?.selectPlace(event.target.dataset.restaurantId); ui.showRestaurantDetails(event.target.dataset.restaurantId); } });

  const params = new URLSearchParams(window.location.search);
  if (params.has('start')) startInput.value = params.get('start');
  if (params.has('destination')) {
    linkedDestination = params.get('destinationName') ? params.get('destination') : '';
    linkedDestinationLabel = params.get('destinationName') || '';
    endInput.value = linkedDestinationLabel || params.get('destination');
  }
  if (params.has('destination') && params.has('start')) buildRoute();
})();
