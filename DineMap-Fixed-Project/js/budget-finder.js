(() => {
  'use strict';
  const { restaurants, restaurantCard, showRestaurantDetails } = window.DineMap;
  const slider = document.getElementById('budgetSlider');
  const budgetValue = document.getElementById('budgetValue');
  const people = document.getElementById('budgetPeople');
  const cuisine = document.getElementById('budgetCuisine');
  const fineDining = document.getElementById('budgetFineDining');
  const grid = document.getElementById('budgetResults');
  const count = document.getElementById('budgetCount');
  const summary = document.getElementById('budgetSummary');
  const empty = document.getElementById('budgetEmpty');

  function render() {
    const limit = Number(slider.value);
    const groupSize = Number(people.value);
    const selectedCuisine = cuisine.value;
    budgetValue.textContent = `₹${limit.toLocaleString('en-IN')}`;
    const matches = restaurants.filter(place => place.avgCost <= limit && (selectedCuisine === 'all' || place.categories.includes(selectedCuisine) || place.cuisine.toLowerCase().includes(selectedCuisine.toLowerCase())) && (fineDining.checked || !place.categories.includes('Fine Dining'))).sort((a, b) => a.avgCost - b.avgCost);
    grid.innerHTML = matches.map(place => restaurantCard(place, { showCost: true })).join('');
    count.textContent = `${matches.length} matches`;
    summary.textContent = matches.length ? `${matches.length} sample ${matches.length === 1 ? 'restaurant fits' : 'restaurants fit'} your ₹${limit.toLocaleString('en-IN')} per-person budget. Estimated group spend: ₹${(matches.length ? matches[0].avgCost * groupSize : 0).toLocaleString('en-IN')}–₹${(matches[matches.length - 1].avgCost * groupSize).toLocaleString('en-IN')} for ${groupSize} ${groupSize === 1 ? 'person' : 'people'}.` : 'No sample restaurants fit these filters yet. Try increasing your budget.';
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
  }
  slider.addEventListener('input', render);
  [people, cuisine, fineDining].forEach(control => control.addEventListener('change', render));
  document.getElementById('budgetApply').addEventListener('click', render);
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
