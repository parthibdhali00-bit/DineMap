(() => {
  'use strict';
  const { restaurants, restaurantCard, requestLocation, showToast, showRestaurantDetails } = window.DineMap;
  const locationInput = document.getElementById('nearbyLocation');
  const radius = document.getElementById('nearbyRadius');
  const cuisine = document.getElementById('nearbyCuisine');
  const status = document.getElementById('nearbyStatus');
  const grid = document.getElementById('nearbyResults');
  const count = document.getElementById('nearbyCount');
  const empty = document.getElementById('nearbyEmpty');

  function render() {
    const maxDistance = Number(radius.value);
    const selectedCuisine = cuisine.value;
    const matches = restaurants.filter(place => place.distanceKm <= maxDistance && (selectedCuisine === 'all' || place.categories.includes(selectedCuisine) || place.cuisine.toLowerCase().includes(selectedCuisine.toLowerCase()))).sort((a, b) => a.distanceKm - b.distanceKm);
    grid.innerHTML = matches.map(place => restaurantCard(place, { showDistance: true, showCost: true })).join('');
    count.textContent = `${matches.length} ${matches.length === 1 ? 'place' : 'places'}`;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
    const area = locationInput.value.trim();
    status.textContent = area ? `Showing the Kolkata sample collection for “${area}”. Distance labels remain illustrative demo values.` : `Showing sample places within ${maxDistance} km of central Kolkata.`;
  }

  radius.addEventListener('change', render);
  cuisine.addEventListener('change', render);
  locationInput.addEventListener('input', render);
  document.getElementById('nearbyLocate').addEventListener('click', () => {
    status.textContent = 'Requesting your browser location permission…';
    requestLocation(coords => {
      locationInput.value = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
      status.textContent = 'Your coordinates were added. This demo does not geocode them or calculate live distances.';
      showToast('Location captured in this browser session.');
    }, message => { status.textContent = message; showToast(message); });
  });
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
