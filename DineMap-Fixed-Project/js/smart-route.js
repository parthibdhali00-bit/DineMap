(() => {
  'use strict';
  const { restaurants, showToast } = window.DineMap;
  const form = document.getElementById('routeForm');
  const startInput = document.getElementById('routeStart');
  const endInput = document.getElementById('routeEnd');
  const preference = document.getElementById('routePreference');
  const stops = document.getElementById('routeStops');
  const timeline = document.getElementById('routeTimeline');
  const title = document.getElementById('routeTitle');
  const status = document.getElementById('routeStatus');
  const footer = document.getElementById('routeFooter');
  const cost = document.getElementById('routeCost');

  function buildRoute(event) {
    event?.preventDefault();
    const start = startInput.value.trim();
    const end = endInput.value.trim();
    if (!start || !end) {
      showToast('Enter both a starting point and destination.');
      return;
    }
    let candidates = [...restaurants];
    if (preference.value === 'budget') candidates.sort((a, b) => a.avgCost - b.avgCost);
    else if (preference.value === 'top-rated') candidates.sort((a, b) => Number(b.rating) - Number(a.rating));
    else if (preference.value === 'cafe') candidates = candidates.filter(place => place.categories.includes('Cafe') || place.cuisine.toLowerCase().includes('cafe')).concat(candidates.filter(place => !place.categories.includes('Cafe') && !place.cuisine.toLowerCase().includes('cafe')));
    else candidates.sort((a, b) => a.distanceKm - b.distanceKm);

    const selected = candidates.slice(0, Number(stops.value));
    title.textContent = `${start} → ${end}`;
    status.textContent = 'Sample route ready';
    timeline.innerHTML = `<div class="route-point route-start"><span class="route-marker">A</span><div><small>START</small><strong>${escapeText(start)}</strong><p>Begin your journey here.</p></div></div>${selected.map((place, index) => `<article class="route-stop"><span class="route-marker">${index + 1}</span><div class="route-stop-copy"><small>DINING STOP ${index + 1} · ${place.distanceKm.toFixed(1)} KM DEMO DISTANCE</small><strong>${escapeText(place.name)}</strong><p>${escapeText(place.cuisine)} · ${escapeText(place.area)}</p><span class="route-stop-meta">★ ${place.rating} · Approx. ₹${place.avgCost.toLocaleString('en-IN')} per person</span></div><a href="explore.html" class="route-stop-link">View explore <span>↗</span></a></article>`).join('')}<div class="route-point route-end"><span class="route-marker">B</span><div><small>DESTINATION</small><strong>${escapeText(end)}</strong><p>Finish your journey here.</p></div></div>`;
    const totalCost = selected.reduce((sum, place) => sum + place.avgCost, 0);
    cost.textContent = `${selected.length} sample stops · Approx. ₹${totalCost.toLocaleString('en-IN')} per person if you visited every stop.`;
    footer.hidden = false;
    timeline.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  form.addEventListener('submit', buildRoute);
  document.getElementById('routeReset').addEventListener('click', () => {
    startInput.value = 'Park Street, Kolkata';
    endInput.value = 'New Town, Kolkata';
    preference.value = 'balanced';
    stops.value = '3';
    title.textContent = 'Your route preview';
    status.textContent = 'Ready to plan';
    timeline.innerHTML = '<div class="route-empty-state"><span>⌁</span><strong>Your food route starts here</strong><p>Enter your journey details and build a route to see suggested stops.</p></div>';
    footer.hidden = true;
  });

  const params = new URLSearchParams(window.location.search);
  if (params.has('start')) startInput.value = params.get('start');
  if (params.has('destination')) endInput.value = params.get('destination');
  if (params.has('destination')) buildRoute();
})();
