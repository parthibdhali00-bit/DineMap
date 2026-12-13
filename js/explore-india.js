(() => {
  'use strict';
  const api = window.DineMapApi;
  const ui = window.DineMap;
  const regions = [
    { place: 'East India', region: 'East India', title: 'A vibrant mix of coastal and river flavours', note: 'Explore food places in eastern Indian cities and discover cuisines recorded by local contributors.', foods: 'Bengali, Odia and Assamese cuisine', cuisine: 'Bengali', city: 'Kolkata' },
    { place: 'North India', region: 'North India', title: 'Hearty regional kitchens and street food', note: 'Search local listings in northern cities, from casual eateries to traditional restaurants.', foods: 'Punjabi, Awadhi and Mughlai cuisine', cuisine: 'North Indian', city: 'Delhi' },
    { place: 'South India', region: 'South India', title: 'Distinct regional food traditions', note: 'Find mapped restaurants and cafés in southern cities and explore their available cuisine tags.', foods: 'Tamil, Kerala, Karnataka and Andhra cuisine', cuisine: 'South Indian', city: 'Bengaluru' },
    { place: 'West India', region: 'West India', title: 'Street snacks and regional specialities', note: 'Search mapped food establishments across western Indian cities.', foods: 'Gujarati, Maharashtrian and Goan cuisine', cuisine: 'West Indian', city: 'Mumbai' },
    { place: 'North-East India', region: 'North-East India', title: 'Local food cultures across the hills', note: 'Explore food-place records where OpenStreetMap contributors have added them.', foods: 'Assamese, Naga, Mizo and Manipuri cuisine', cuisine: 'North-East Indian', city: 'Guwahati' }
  ];
  const search = document.getElementById('indiaSearch');
  const region = document.getElementById('indiaRegion');
  const grid = document.getElementById('indiaResults');
  const count = document.getElementById('indiaCount');
  const empty = document.getElementById('indiaEmpty');
  const cityInput = document.getElementById('indiaCity');
  const liveGrid = document.getElementById('indiaRestaurantResults');
  const liveCount = document.getElementById('indiaRestaurantCount');
  const status = document.getElementById('indiaRestaurantStatus');
  let currentResults = [];
  let searchController = null;
  const map = ui.createMap('indiaMap', { statusId: 'indiaMapStatus', onSelect: place => { ui.highlightRestaurant(liveGrid, place.id); ui.showRestaurantDetails(place.id); } });

  function renderRegions() {
    const term = search.value.trim().toLowerCase();
    const matches = regions.filter(item => (region.value === 'all' || item.region === region.value) && [item.place, item.title, item.note, item.foods].join(' ').toLowerCase().includes(term));
    grid.innerHTML = matches.map(item => `<article class="india-region-card"><div class="india-image india-image-placeholder"><span>${ui.escapeHTML(item.region)}</span></div><div class="india-card-body"><p class="dm-kicker">${ui.escapeHTML(item.place)}</p><h3>${ui.escapeHTML(item.title)}</h3><p>${ui.escapeHTML(item.note)}</p><div class="india-dishes"><strong>Explore:</strong> ${ui.escapeHTML(item.foods)}</div><button class="dm-text-link india-search-city" type="button" data-city="${ui.escapeHTML(item.city)}">Find food places in ${ui.escapeHTML(item.city)} <span>→</span></button></div></article>`).join('');
    count.textContent = `${matches.length} regions`;
    empty.hidden = matches.length > 0;
  }

  function renderPlaces() {
    const selectedRegion = region.value;
    const matches = currentResults;
    liveGrid.innerHTML = matches.map(place => ui.restaurantCard(place, { showDistance: true })).join('');
    ui.setCurrentPlaces(matches);
    liveCount.textContent = `${matches.length} places`;
    map?.setPlaces(matches);
  }

  async function searchCity() {
    const city = cityInput.value.trim();
    if (!city) { ui.showToast('Enter an Indian city or locality to find real listings.'); cityInput.focus(); return; }
    searchController?.abort();
    searchController = new AbortController();
    const signal = searchController.signal;
    status.textContent = 'Finding the city and querying OpenStreetMap…';
    liveCount.textContent = 'Searching…';
    try {
      const center = await api.geocode(city, { signal });
      map?.setCenter(center);
      const response = await api.searchRestaurants(center, 10000, { signal });
      currentResults = response.places;
      renderPlaces();
      status.textContent = `${currentResults.length} mapped food places within 10 km of ${center.displayName}. Coverage depends on OpenStreetMap contributions.`;
      document.getElementById('indiaDiscoveries')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) { if (signal.aborted) return; status.textContent = error.message; ui.showToast(error.message); liveCount.textContent = '—'; }
  }

  search.addEventListener('input', renderRegions);
  region.addEventListener('change', renderRegions);
  document.getElementById('indiaRestaurantForm').addEventListener('submit', event => { event.preventDefault(); searchCity(); });
  grid.addEventListener('click', event => { const button = event.target.closest('[data-city]'); if (button) { cityInput.value = button.dataset.city; searchCity(); } });
  liveGrid.addEventListener('click', event => { const card = event.target.closest('[data-restaurant-id]'); if (card) { ui.highlightRestaurant(liveGrid, card.dataset.restaurantId); map?.selectPlace(card.dataset.restaurantId); ui.showRestaurantDetails(card.dataset.restaurantId); } });
  liveGrid.addEventListener('keydown', event => { if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) { event.preventDefault(); ui.highlightRestaurant(liveGrid, event.target.dataset.restaurantId); map?.selectPlace(event.target.dataset.restaurantId); ui.showRestaurantDetails(event.target.dataset.restaurantId); } });
  renderRegions();
})();
