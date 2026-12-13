(() => {
  'use strict';
  const destinations = [
    { city: 'Darjeeling', state: 'West Bengal', type: 'Café & Bakery', title: 'Tea gardens and cosy cafés', dish: 'Darjeeling tea · momos · bakery treats', distance: 'Mountain escape', image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=85', region: 'Himalayan foothills', from: 'Kolkata' },
    { city: 'Digha', state: 'West Bengal', type: 'Seafood', title: 'A coastal seafood break', dish: 'Fresh fish fry · prawn curry · crab', distance: 'Coastal weekend', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=85', region: 'Bay of Bengal', from: 'Kolkata' },
    { city: 'Puri', state: 'Odisha', type: 'Local Classics', title: 'Temple town food traditions', dish: 'Mahaprasad · khaja · dalma', distance: 'Heritage and coast', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85', region: 'Odisha coast', from: 'Kolkata' },
    { city: 'Siliguri', state: 'West Bengal', type: 'Street Food', title: 'A gateway to eastern flavours', dish: 'Thukpa · momo · noodle bowls', distance: 'Foothills food stop', image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=85', region: 'North Bengal', from: 'Kolkata' },
    { city: 'Varanasi', state: 'Uttar Pradesh', type: 'Street Food', title: 'Classic lanes and chaat stops', dish: 'Kachori sabzi · tamatar chaat · lassi', distance: 'Historic city break', image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=900&q=85', region: 'Gangetic plains', from: 'Kolkata' },
    { city: 'Jaipur', state: 'Rajasthan', type: 'Local Classics', title: 'Royal kitchens and local snacks', dish: 'Dal baati churma · ghewar · pyaaz kachori', distance: 'Heritage city break', image: 'https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=900&q=85', region: 'Rajasthan', from: 'Kolkata' },
    { city: 'Kolkata', state: 'West Bengal', type: 'Fine Dining', title: 'A closer city dining escape', dish: 'Kosha mangsho · biryani · mishti doi', distance: 'City discovery', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85', region: 'Eastern India', from: 'Kolkata' }
  ];
  const search = document.getElementById('farSearch');
  const city = document.getElementById('farCity');
  const type = document.getElementById('farType');
  const grid = document.getElementById('farResults');
  const count = document.getElementById('farCount');
  const empty = document.getElementById('farEmpty');

  function render() {
    const term = search.value.trim().toLowerCase();
    const matches = destinations.filter(place => {
      const cityMatch = city.value === 'all' || place.city === city.value;
      const typeMatch = type.value === 'all' || place.type === type.value;
      const haystack = [place.city, place.state, place.type, place.title, place.dish, place.region].join(' ').toLowerCase();
      return cityMatch && typeMatch && (!term || haystack.includes(term));
    });
    grid.innerHTML = matches.map(place => `<article class="destination-card"><div class="destination-image"><img src="${place.image}" alt="${place.city} destination" loading="lazy"><span>${place.distance}</span></div><div class="destination-body"><p class="dm-kicker">${place.state} · ${place.type}</p><h3>${place.title}</h3><p>${place.dish}</p><small>${place.region}</small><div class="destination-actions"><a class="dm-text-link" href="explore.html?location=${encodeURIComponent(`${place.city}, ${place.state}`)}">Explore mapped food places <span>→</span></a><a class="dm-text-link" href="smart-route.html?start=${encodeURIComponent(place.from)}&destination=${encodeURIComponent(place.city)}">Plan a food route <span>→</span></a></div></div></article>`).join('');
    count.textContent = `${matches.length} ${matches.length === 1 ? 'destination' : 'destinations'}`;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
  }
  search.addEventListener('input', render);
  [city, type].forEach(control => control.addEventListener('change', render));
  render();
})();
