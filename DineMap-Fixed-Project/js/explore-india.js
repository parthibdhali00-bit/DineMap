(() => {
  'use strict';
  const regions = [
    { region: 'East India', place: 'West Bengal', title: 'Bengal’s rich and comforting table', cuisine: 'Bengali', foods: 'Shorshe ilish · kosha mangsho · mishti doi', note: 'Mustard, river fish, rice and sweets shape a distinctive food culture.', image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=85' },
    { region: 'East India', place: 'Odisha', title: 'Temple traditions and coastal flavours', cuisine: 'South Indian', foods: 'Dalma · pakhala bhata · chhena poda', note: 'A varied cuisine with temple food traditions and a lively coastline.', image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85' },
    { region: 'North India', place: 'Punjab', title: 'Bold flavours and hearty classics', cuisine: 'North Indian', foods: 'Sarson da saag · makki di roti · chole', note: 'Wheat breads, dairy-rich dishes and generous shared meals.', image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=85' },
    { region: 'North India', place: 'Uttar Pradesh', title: 'Street snacks and royal kitchens', cuisine: 'North Indian', foods: 'Kachori · kebabs · tehri · peda', note: 'A broad culinary landscape from Awadhi cooking to street-side chaat.', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85' },
    { region: 'South India', place: 'Tamil Nadu', title: 'Dosa, filter coffee and home-style meals', cuisine: 'South Indian', foods: 'Dosa · idli · sambar · filter coffee', note: 'Rice, lentils, spice blends and regional tiffin traditions.', image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=900&q=85' },
    { region: 'South India', place: 'Kerala', title: 'Coconut, spice and coastal cooking', cuisine: 'South Indian', foods: 'Appam · stew · puttu · fish curry', note: 'Coconut, seafood and spice plantations influence local kitchens.', image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=85' },
    { region: 'West India', place: 'Gujarat', title: 'A bright mix of sweet, savoury and spice', cuisine: 'North Indian', foods: 'Dhokla · undhiyu · thepla · khandvi', note: 'Vegetarian food traditions with a balance of textures and flavours.', image: 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=900&q=85' },
    { region: 'North-East India', place: 'Assam', title: 'Fresh, seasonal and deeply regional', cuisine: 'Bengali', foods: 'Masor tenga · khar · pitha', note: 'River fish, herbs, fermented ingredients and seasonal produce.', image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85' }
  ];
  const search = document.getElementById('indiaSearch');
  const region = document.getElementById('indiaRegion');
  const grid = document.getElementById('indiaResults');
  const count = document.getElementById('indiaCount');
  const empty = document.getElementById('indiaEmpty');
  function render() {
    const term = search.value.trim().toLowerCase();
    const matches = regions.filter(item => {
      const regionMatch = region.value === 'all' || item.region === region.value;
      const searchable = [item.region, item.place, item.title, item.cuisine, item.foods, item.note].join(' ').toLowerCase();
      return regionMatch && (!term || searchable.includes(term));
    });
    grid.innerHTML = matches.map(item => `<article class="india-region-card"><div class="india-image"><img src="${item.image}" alt="${item.place} food" loading="lazy"><span>${item.region}</span></div><div class="india-card-body"><p class="dm-kicker">${item.place}</p><h3>${item.title}</h3><p>${item.note}</p><div class="india-dishes"><strong>Try:</strong> ${item.foods}</div><a class="dm-text-link" href="explore.html?cuisine=${encodeURIComponent(item.cuisine)}">Explore ${item.cuisine} picks <span>→</span></a></div></article>`).join('');
    count.textContent = `${matches.length} ${matches.length === 1 ? 'food journey' : 'food journeys'}`;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
  }
  search.addEventListener('input', render);
  region.addEventListener('change', render);
  render();
})();
