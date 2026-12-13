/* Shared DineMap UI, live restaurant state and Leaflet map helpers. */
(() => {
  'use strict';

  const api = window.DineMapApi;
  const placeStore = new Map();
  const fallbackImage = '../assets/restaurant-placeholder.svg';
  let currentPlaces = [];

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function showToast(message) {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast'; toast.className = 'toast';
      toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 3600);
  }

  function requestLocation(onSuccess, onFailure) {
    if (!navigator.geolocation) { onFailure?.('Location is not available in this browser.'); return; }
    navigator.geolocation.getCurrentPosition(
      position => onSuccess?.(position.coords),
      error => {
        const messages = { 1: 'Location permission was denied. Enter a city or address instead.', 2: 'Your current location could not be determined. Enter a location manually.', 3: 'The location request timed out. Please try again.' };
        onFailure?.(messages[error.code] || 'Unable to read your current location.');
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    );
  }

  function rememberPlaces(places) {
    currentPlaces = Array.isArray(places) ? places : [];
    currentPlaces.forEach(place => placeStore.set(String(place.id), place));
    return currentPlaces;
  }

  function setCurrentPlaces(places) { return rememberPlaces(places); }
  function getCurrentPlaces() { return currentPlaces.slice(); }

  function highlightRestaurant(container, id) {
    if (!container) return;
    const cards = Array.from(container.querySelectorAll('[data-restaurant-id]'));
    cards.forEach(card => card.classList.toggle('is-map-selected', String(card.dataset.restaurantId) === String(id)));
    const selected = cards.find(card => String(card.dataset.restaurantId) === String(id));
    selected?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function restaurantCard(place, options = {}) {
    placeStore.set(String(place.id), place);
    const image = place.imageUrl || fallbackImage;
    const cuisine = place.cuisine ? `<p class="card-cuisine">${escapeHTML(place.cuisine)}</p>` : '';
    const distance = options.showDistance && Number.isFinite(place.distanceKm) ? `<span>⌖ ${place.distanceKm.toFixed(1)} km direct distance</span>` : '';
    const location = place.address || 'Address not available in OpenStreetMap';
    const hours = place.openingHours ? `Hours: ${escapeHTML(place.openingHours)}` : 'Opening hours not listed';
    const metadata = [place.phone ? `Phone: ${escapeHTML(place.phone)}` : '', hours].filter(Boolean).join(' · ');
    return `<article class="restaurant-card dm-card" tabindex="0" role="button" aria-label="View ${escapeHTML(place.name)} details" data-restaurant-id="${escapeHTML(place.id)}">
      <div class="card-image-wrap dm-card-image"><img class="card-image" src="${escapeHTML(image)}" alt="${escapeHTML(place.name)}" loading="lazy" data-image-fallback><span class="tag">${escapeHTML(place.categoryLabel || 'Food place')}</span></div>
      <div class="card-body"><div class="card-title-row"><h3 class="card-title">${escapeHTML(place.name)}</h3></div>${cuisine}<div class="card-meta"><span>⌖ ${escapeHTML(location)}</span>${distance}</div>
      <div class="availability"><i class="availability-dot"></i><span>${escapeHTML(metadata || 'OpenStreetMap listing · details may be incomplete')}</span></div></div></article>`;
  }

  function showRestaurantDetails(id) {
    const place = placeStore.get(String(id)) || currentPlaces.find(item => String(item.id) === String(id));
    const dialog = document.getElementById('detailDialog');
    const content = document.getElementById('dialogContent');
    if (!place || !dialog || !content) { showToast('Select a restaurant from the current live results first.'); return; }
    placeStore.set(String(place.id), place);
    const links = [
      place.website ? `<a href="${escapeHTML(place.website)}" target="_blank" rel="noopener noreferrer">Website listed in OpenStreetMap ↗</a>` : '',
      place.menuUrl ? `<a href="${escapeHTML(place.menuUrl)}" target="_blank" rel="noopener noreferrer">View menu ↗</a>` : '<span>Menu not available in OpenStreetMap</span>',
      `<a href="${escapeHTML(place.osmUrl)}" target="_blank" rel="noopener noreferrer">OpenStreetMap source ↗</a>`,
      `<a href="smart-route.html?destination=${encodeURIComponent(`${place.lat},${place.lon}`)}&destinationName=${encodeURIComponent(place.name)}">Get directions ↗</a>`
    ].filter(Boolean).join(' · ');
    const image = place.imageUrl || fallbackImage;
    const rows = [
      ['Category', place.categoryLabel], ['Cuisine', place.cuisine], ['Address', place.address],
      ['Opening hours', place.openingHours], ['Contact', place.phone]
    ].filter(([, value]) => value);
    content.innerHTML = `<img class="dialog-hero" src="${escapeHTML(image)}" alt="${escapeHTML(place.name)}" data-image-fallback><div class="dialog-body"><span class="mini-kicker">${escapeHTML(place.categoryLabel || 'Food establishment')}</span><h2>${escapeHTML(place.name)}</h2><div class="dish-list">${rows.map(([label, value]) => `<div class="dish-row"><strong>${escapeHTML(label)}</strong><span>${escapeHTML(value)}</span></div>`).join('')}</div><p class="demo-note">Information is shown only when it is present in OpenStreetMap. Ratings, menu prices and dish availability are not supplied by this listing.</p><p class="dm-detail-links">${links}</p></div>`;
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }

  function initSharedNavigation() {
    const toggle = document.getElementById('menuToggle');
    const links = document.getElementById('navLinks');
    if (toggle && links) {
      toggle.addEventListener('click', () => {
        const isOpen = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(isOpen));
        toggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
      });
      links.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
        links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open navigation');
      }));
    }
    const currentFile = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(link => {
      const targetFile = link.getAttribute('href')?.split('#')[0];
      if (targetFile === currentFile) link.setAttribute('aria-current', 'page');
    });
    document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog')?.close()));
  }

  function createMap(elementId, options = {}) {
    const element = document.getElementById(elementId);
    if (!element) return null;
    if (!window.L) {
      const message = document.getElementById(options.statusId || 'mapStatus');
      if (message) message.textContent = 'The map library did not load. Restaurant results are still available below.';
      return null;
    }
    const map = L.map(element, { scrollWheelZoom: false, preferCanvas: true }).setView(options.center || [22.5726, 88.3639], options.zoom || 12);
    L.tileLayer(options.tileUrl || api.config.tileUrl || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'
    }).addTo(map);
    const markers = L.featureGroup().addTo(map);
    let routeLayer = null;
    const markerById = new Map();
    const markerStyle = { radius: 8, color: '#ffffff', weight: 2, fillColor: '#174f3b', fillOpacity: 0.95 };
    const selectedMarkerStyle = { radius: 11, color: '#ffffff', weight: 3, fillColor: '#d39b45', fillOpacity: 1 };
    function selectPlace(id, panToMarker = true) {
      const selected = markerById.get(String(id));
      if (!selected) return;
      markerById.forEach((marker, markerId) => marker.setStyle(markerId === String(id) ? selectedMarkerStyle : markerStyle));
      selected.bringToFront();
      if (panToMarker) map.setView(selected.getLatLng(), Math.max(map.getZoom(), 15));
      selected.openPopup();
    }
    function setPlaces(places) {
      markers.clearLayers(); markerById.clear();
      (places || []).forEach(place => {
        if (!Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lon))) return;
        const marker = L.circleMarker([place.lat, place.lon], markerStyle).addTo(markers);
        const popup = document.createElement('div');
        const title = document.createElement('strong'); title.textContent = place.name;
        const sub = document.createElement('div'); sub.textContent = [place.categoryLabel, place.cuisine].filter(Boolean).join(' · ');
        popup.append(title, sub);
        marker.bindPopup(popup);
        marker.on('click', () => { selectPlace(place.id, false); options.onSelect?.(place); });
        markerById.set(String(place.id), marker);
      });
      if (markers.getLayers().length) map.fitBounds(markers.getBounds().pad(0.18), { maxZoom: 15 });
      window.requestAnimationFrame(() => map.invalidateSize());
    }
    function setCenter(point, zoom = 14) { map.setView([point.lat, point.lon], zoom); }
    function setRoute(route) {
      if (routeLayer) { map.removeLayer(routeLayer); routeLayer = null; }
      if (!route?.geometry) return;
      routeLayer = L.geoJSON(route.geometry, { style: { color: '#174f3b', weight: 5, opacity: 0.86 } }).addTo(map);
      map.fitBounds(routeLayer.getBounds().pad(0.15));
    }
    function clearRoute() { if (routeLayer) map.removeLayer(routeLayer); routeLayer = null; }
    return { map, setPlaces, selectPlace, setCenter, setRoute, clearRoute, invalidateSize: () => map.invalidateSize() };
  }

  function initHomepage() {
    const grid = document.getElementById('restaurantGrid');
    if (!grid) return;
    const form = document.getElementById('searchForm');
    const searchInput = document.getElementById('foodSearch');
    const locationInput = document.getElementById('locationSearch');
    const count = document.getElementById('resultsCount');
    const empty = document.getElementById('emptyState');
    const mapStatus = document.getElementById('mapStatus');
    let activeCuisine = '';
    let latestPlaces = [];
    let allPlaces = [];
    let searchController = null;
    let locationController = null;
    const map = createMap('mapCanvas', { statusId: 'mapStatus', onSelect: place => { highlightRestaurant(grid, place.id); showRestaurantDetails(place.id); } });

    function render(places, replaceSource = true) {
      if (replaceSource) allPlaces = Array.isArray(places) ? places.slice() : [];
      latestPlaces = allPlaces.filter(place => !activeCuisine || place.cuisine.toLowerCase().includes(activeCuisine.toLowerCase()) || place.categoryLabel.toLowerCase().includes(activeCuisine.toLowerCase()));
      rememberPlaces(latestPlaces);
      grid.innerHTML = latestPlaces.map(place => restaurantCard(place, { showDistance: true })).join('');
      if (count) count.textContent = `${latestPlaces.length} ${latestPlaces.length === 1 ? 'place' : 'places'}`;
      if (empty) empty.hidden = latestPlaces.length > 0;
      grid.hidden = latestPlaces.length === 0;
      map?.setPlaces(latestPlaces);
      if (mapStatus) mapStatus.textContent = `${latestPlaces.length} mapped food places · OpenStreetMap data`;
    }

    async function searchAt(center) {
      searchController?.abort();
      searchController = new AbortController();
      const signal = searchController.signal;
      const query = searchInput?.value.trim() || '';
      if (mapStatus) mapStatus.textContent = 'Searching OpenStreetMap for food places…';
      if (count) count.textContent = 'Searching…';
      grid.setAttribute('aria-busy', 'true');
      try {
        const result = await api.searchRestaurants(center, 5000, { query, signal });
        if (signal.aborted) return;
        render(result.places);
        if (!result.places.length && mapStatus) mapStatus.textContent = 'No matching mapped food places were found in this 5 km search area.';
      } catch (error) {
        if (signal.aborted) return;
        if (mapStatus) mapStatus.textContent = error.message;
        showToast(error.message);
        if (count) count.textContent = '—';
      } finally { if (!signal.aborted) grid.removeAttribute('aria-busy'); }
    }

    form?.addEventListener('submit', async event => {
      event.preventDefault();
      const locationText = locationInput?.value.trim();
      if (!locationText) { showToast('Enter a city or area, or use the location button first.'); locationInput?.focus(); return; }
      locationController?.abort();
      locationController = new AbortController();
      searchController?.abort();
      const signal = locationController.signal;
      try {
        if (mapStatus) mapStatus.textContent = 'Finding the selected location…';
        const center = await api.geocode(locationText, { signal });
        if (signal.aborted) return;
        map?.setCenter(center);
        await searchAt(center);
        if (!signal.aborted) document.getElementById('restaurants')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (error) { if (!signal.aborted) { grid.removeAttribute('aria-busy'); if (mapStatus) mapStatus.textContent = error.message; showToast(error.message); } }
    });

    document.getElementById('locateBtn')?.addEventListener('click', () => {
      locationController?.abort();
      searchController?.abort();
      if (mapStatus) mapStatus.textContent = 'Requesting your current location…';
      locationController = new AbortController();
      const signal = locationController.signal;
      requestLocation(async coords => {
        if (signal.aborted) return;
        const center = { lat: coords.latitude, lon: coords.longitude };
        if (locationInput) locationInput.value = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
        map?.setCenter(center);
        await searchAt(center);
      }, message => { if (!signal.aborted) { grid.removeAttribute('aria-busy'); if (mapStatus) mapStatus.textContent = message; showToast(message); } });
    });

    document.getElementById('cuisineFilters')?.addEventListener('click', event => {
      const button = event.target.closest('[data-cuisine]');
      if (!button) return;
      activeCuisine = button.dataset.cuisine === 'All Cuisines' ? '' : button.dataset.cuisine;
      document.querySelectorAll('.filter-chip').forEach(item => item.classList.toggle('active', item === button));
      render(allPlaces, false);
    });
    function clearHomepageSearch() {
      locationController?.abort();
      searchController?.abort();
      grid.removeAttribute('aria-busy');
      if (searchInput) searchInput.value = '';
      if (locationInput) locationInput.value = '';
      activeCuisine = '';
      allPlaces = [];
      latestPlaces = [];
      rememberPlaces([]);
      grid.innerHTML = '';
      grid.hidden = true;
      if (count) count.textContent = 'Search for live places';
      if (empty) { empty.hidden = false; empty.querySelector('h3').textContent = 'Start exploring live food places'; empty.querySelector('p').textContent = 'Enter a city or area above, or use your current location to search OpenStreetMap.'; }
      document.querySelectorAll('.filter-chip').forEach(item => item.classList.toggle('active', item.dataset.cuisine === 'All Cuisines'));
      if (mapStatus) mapStatus.textContent = 'Search a city or use your location to load real places.';
      map?.setPlaces([]);
    }
    document.getElementById('clearSearch')?.addEventListener('click', clearHomepageSearch);
    document.getElementById('resetResults')?.addEventListener('click', clearHomepageSearch);
    grid.addEventListener('click', event => {
      const card = event.target.closest('[data-restaurant-id]');
      if (!card) return;
      highlightRestaurant(grid, card.dataset.restaurantId);
      map?.selectPlace(card.dataset.restaurantId);
      showRestaurantDetails(card.dataset.restaurantId);
    });
    grid.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) {
        event.preventDefault(); highlightRestaurant(grid, event.target.dataset.restaurantId); map?.selectPlace(event.target.dataset.restaurantId); showRestaurantDetails(event.target.dataset.restaurantId);
      }
    });
    grid.hidden = true;
    if (empty) empty.hidden = false;
    if (count) count.textContent = 'Search for live places';
  }

  document.addEventListener('error', event => {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.hasAttribute('data-image-fallback')) {
      image.src = fallbackImage;
      image.removeAttribute('data-image-fallback');
    }
  }, true);

  window.DineMap = { escapeHTML, showToast, requestLocation, restaurantCard, showRestaurantDetails, rememberPlaces, setCurrentPlaces, getCurrentPlaces, highlightRestaurant, createMap, fallbackImage };
  initSharedNavigation();
  initHomepage();
})();
