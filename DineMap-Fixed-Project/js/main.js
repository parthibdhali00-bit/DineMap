/* DineMap shared data and site-wide interactions. */
(() => {
  'use strict';

  const restaurants = [
    { id: 1, name: 'The Spice Pavilion', cuisine: 'North Indian · Contemporary', categories: ['North Indian', 'Fine Dining', 'Budget Friendly'], rating: '4.8', price: '₹₹', avgCost: 450, area: 'Park Street, Kolkata', city: 'Kolkata', region: 'West Bengal', distanceKm: 1.2, tag: 'Budget Friendly', image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=85', dishes: [['Biryani', 'Available'], ['Paneer Butter Masala', 'Available'], ['Chicken Momos', 'Unavailable']] },
    { id: 2, name: 'Cafe Mocha & Co.', cuisine: 'Cafe · Bakery', categories: ['Cafe', 'Italian'], rating: '4.6', price: '₹₹', avgCost: 350, area: 'Camac Street, Kolkata', city: 'Kolkata', region: 'West Bengal', distanceKm: 2.1, tag: 'Trending', image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=85', dishes: [['Cappuccino', 'Available'], ['Blueberry Cheesecake', 'Available'], ['Truffle Pasta', 'Available']] },
    { id: 3, name: 'Coastal Dhaba', cuisine: 'Seafood · South Indian', categories: ['South Indian', 'Bengali'], rating: '4.8', price: '₹₹', avgCost: 600, area: 'Ballygunge, Kolkata', city: 'Kolkata', region: 'West Bengal', distanceKm: 4.3, tag: 'Popular', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=85', dishes: [['Fish Thali', 'Available'], ['Prawn Malai Curry', 'Available'], ['Chicken Momos', 'Unavailable']] },
    { id: 4, name: 'The Banyan Tree Bistro', cuisine: 'Indian Fusion', categories: ['North Indian', 'Fine Dining'], rating: '4.8', price: '₹₹₹', avgCost: 900, area: 'Alipore, Kolkata', city: 'Kolkata', region: 'West Bengal', distanceKm: 6.2, tag: 'Recommended', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85', dishes: [['Paneer Tikka', 'Available'], ['Biryani', 'Available'], ['Mushroom Galouti', 'Available']] },
    { id: 5, name: 'Flavours of Punjab', cuisine: 'Authentic Punjabi', categories: ['North Indian', 'Budget Friendly'], rating: '4.6', price: '₹', avgCost: 250, area: 'Salt Lake, Kolkata', city: 'Kolkata', region: 'West Bengal', distanceKm: 8.8, tag: 'Trending', image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=85', dishes: [['Chole Bhature', 'Available'], ['Paneer Butter Masala', 'Available'], ['Amritsari Kulcha', 'Available']] },
    { id: 6, name: 'Nirvana Rooftop', cuisine: 'Global · Rooftop Lounge', categories: ['Rooftop', 'Italian', 'Fine Dining'], rating: '4.8', price: '₹₹₹', avgCost: 1100, area: 'New Town, Kolkata', city: 'Kolkata', region: 'West Bengal', distanceKm: 12.5, tag: 'Popular', image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=85', dishes: [['Wood-fired Pizza', 'Available'], ['Grilled Fish', 'Available'], ['Tiramisu', 'Available']] }
  ];

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function showToast(message) {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 3000);
  }

  function requestLocation(onSuccess, onFailure) {
    if (!navigator.geolocation) {
      onFailure?.('Location is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => onSuccess?.(position.coords),
      () => onFailure?.('Location permission was not granted.'),
      { timeout: 10000, maximumAge: 60000 }
    );
  }

  function restaurantCard(restaurant, options = {}) {
    const distance = options.showDistance ? `<span>⌖ ${restaurant.distanceKm.toFixed(1)} km</span>` : '';
    const price = options.showCost ? `<span>₹${restaurant.avgCost.toLocaleString('en-IN')} / person</span>` : `<span>${restaurant.price}</span>`;
    return `<article class="restaurant-card dm-card" tabindex="0" role="button" aria-label="View ${escapeHTML(restaurant.name)} details" data-restaurant-id="${restaurant.id}">
      <div class="card-image-wrap dm-card-image"><img class="card-image" src="${restaurant.image}" alt="${escapeHTML(restaurant.name)} dining" loading="lazy"><span class="tag">${escapeHTML(restaurant.tag)}</span></div>
      <div class="card-body"><div class="card-title-row"><h3 class="card-title">${escapeHTML(restaurant.name)}</h3><span class="rating">★ ${restaurant.rating}</span></div>
      <p class="card-cuisine">${escapeHTML(restaurant.cuisine)}</p><div class="card-meta">${price}<span>⌖ ${escapeHTML(restaurant.area.split(',')[0])}</span>${distance}</div>
      <div class="availability"><i class="availability-dot"></i><span><b>${restaurant.dishes.filter(dish => dish[1] === 'Available').length} dishes available</b> · Sample menu</span></div></div></article>`;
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
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open navigation');
      }));
    }

    const currentFile = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(link => {
      const targetFile = link.getAttribute('href')?.split('#')[0];
      if (targetFile === currentFile) link.setAttribute('aria-current', 'page');
    });

    // Authentication is managed by the isolated js/auth.js module.
    // Keep the shared close handler for restaurant-detail dialogs only.
    document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog')?.close()));
  }


  function showRestaurantDetails(id) {
    const restaurant = restaurants.find(item => item.id === Number(id));
    const detailDialog = document.getElementById('detailDialog');
    const dialogContent = document.getElementById('dialogContent');
    if (!restaurant || !detailDialog || !dialogContent) {
      showToast('Restaurant details are not available on this page.');
      return;
    }
    dialogContent.innerHTML = `<img class="dialog-hero" src="${restaurant.image}" alt="${escapeHTML(restaurant.name)}"><div class="dialog-body"><span class="mini-kicker">${escapeHTML(restaurant.cuisine)}</span><h2>${escapeHTML(restaurant.name)}</h2><p>★ ${restaurant.rating} · ${restaurant.price} · ${escapeHTML(restaurant.area)}</p><p>Sample menu and dish availability</p><div class="dish-list">${restaurant.dishes.map(dish => `<div class="dish-row"><strong>${escapeHTML(dish[0])}</strong><span class="dish-status ${dish[1] === 'Available' ? '' : 'off'}">${dish[1] === 'Available' ? '✓ Available' : 'Currently unavailable'}</span></div>`).join('')}</div><p class="demo-note">This is demonstration content. Menu, prices and availability are not live.</p></div>`;
    if (typeof detailDialog.showModal === 'function') detailDialog.showModal();
    else detailDialog.setAttribute('open', '');
  }

  function initHomepage() {
    const grid = document.getElementById('restaurantGrid');
    if (!grid) return;

    let activeCuisine = 'All Cuisines';
    let searchTerm = '';
    let zoom = 1;
    const empty = document.getElementById('emptyState');
    const count = document.getElementById('resultsCount');

    function render() {
      const visible = restaurants.filter(restaurant => {
        const matchesCuisine = activeCuisine === 'All Cuisines' || restaurant.categories.includes(activeCuisine) || restaurant.cuisine.toLowerCase().includes(activeCuisine.toLowerCase());
        const haystack = [restaurant.name, restaurant.cuisine, restaurant.area, ...restaurant.categories, ...restaurant.dishes.map(dish => dish[0])].join(' ').toLowerCase();
        return matchesCuisine && (!searchTerm || haystack.includes(searchTerm));
      });
      grid.innerHTML = visible.map(restaurant => restaurantCard(restaurant)).join('');
      if (count) count.textContent = `${visible.length} ${visible.length === 1 ? 'place' : 'handpicked places'}`;
      if (empty) empty.hidden = visible.length !== 0;
      grid.hidden = visible.length === 0;
    }

    function setCuisine(cuisine) {
      activeCuisine = cuisine;
      document.querySelectorAll('.filter-chip').forEach(button => button.classList.toggle('active', button.dataset.cuisine === cuisine));
      render();
    }

    document.getElementById('cuisineFilters')?.addEventListener('click', event => {
      const button = event.target.closest('[data-cuisine]');
      if (button) setCuisine(button.dataset.cuisine);
    });

    document.getElementById('searchForm')?.addEventListener('submit', event => {
      event.preventDefault();
      searchTerm = document.getElementById('foodSearch')?.value.trim().toLowerCase() || '';
      const locationName = document.getElementById('locationSearch')?.value.trim();
      render();
      document.getElementById('restaurants')?.scrollIntoView({ behavior: 'smooth' });
      if (locationName) showToast(`Showing sample listings for ${locationName}.`);
    });

    document.getElementById('clearSearch')?.addEventListener('click', () => {
      searchTerm = '';
      const foodSearch = document.getElementById('foodSearch');
      const locationSearch = document.getElementById('locationSearch');
      if (foodSearch) foodSearch.value = '';
      if (locationSearch) locationSearch.value = '';
      setCuisine('All Cuisines');
    });
    document.getElementById('resetResults')?.addEventListener('click', () => {
      searchTerm = '';
      const foodSearch = document.getElementById('foodSearch');
      if (foodSearch) foodSearch.value = '';
      setCuisine('All Cuisines');
    });

    function openRestaurant(id) {
      showRestaurantDetails(id);
      selectMarker(id);
    }

    grid.addEventListener('click', event => {
      const card = event.target.closest('[data-restaurant-id]');
      if (card) openRestaurant(card.dataset.restaurantId);
    });
    grid.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-restaurant-id]')) {
        event.preventDefault();
        openRestaurant(event.target.dataset.restaurantId);
      }
    });

    document.getElementById('locateBtn')?.addEventListener('click', () => {
      showToast('Requesting location permission…');
      requestLocation(coords => {
        const locationInput = document.getElementById('locationSearch');
        if (locationInput) locationInput.value = `${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`;
        showToast('Location added. Search to view the sample listings.');
      }, showToast);
    });

    const markerPositions = { 1: [35, 50], 2: [57, 29], 3: [78, 56], 4: [26, 26], 5: [44, 76], 6: [69, 78] };
    function selectMarker(id) {
      const restaurant = restaurants.find(item => item.id === Number(id));
      const popup = document.getElementById('mapPopup');
      if (!restaurant || !popup) return;
      document.querySelectorAll('.map-marker').forEach(marker => marker.classList.toggle('selected', Number(marker.dataset.id) === restaurant.id));
      const image = document.getElementById('popupImage');
      if (image) { image.src = restaurant.image; image.alt = restaurant.name; }
      const name = document.getElementById('popupName');
      const info = document.getElementById('popupInfo');
      if (name) name.textContent = restaurant.name;
      if (info) info.textContent = `★ ${restaurant.rating} · ${restaurant.dishes.filter(dish => dish[1] === 'Available').length} dishes available`;
      popup.onclick = () => openRestaurant(restaurant.id);
      popup.style.cursor = 'pointer';
    }

    const mapCanvas = document.getElementById('mapCanvas');
    if (mapCanvas) {
      restaurants.forEach(restaurant => {
        const position = markerPositions[restaurant.id];
        if (!position) return;
        const marker = document.createElement('button');
        marker.className = 'map-marker';
        marker.style.left = `${position[0]}%`;
        marker.style.top = `${position[1]}%`;
        marker.type = 'button';
        marker.setAttribute('aria-label', `Show ${restaurant.name}`);
        marker.innerHTML = '<span>•</span>';
        marker.dataset.id = restaurant.id;
        marker.addEventListener('click', () => selectMarker(restaurant.id));
        mapCanvas.appendChild(marker);
      });
      selectMarker(1);
    }

    document.getElementById('zoomIn')?.addEventListener('click', () => {
      zoom = Math.min(1.35, zoom + 0.1);
      const mapArt = document.querySelector('.map-art');
      if (mapArt) mapArt.style.transform = `scale(${zoom})`;
    });
    document.getElementById('zoomOut')?.addEventListener('click', () => {
      zoom = Math.max(0.9, zoom - 0.1);
      const mapArt = document.querySelector('.map-art');
      if (mapArt) mapArt.style.transform = `scale(${zoom})`;
    });

    render();
  }

  window.DineMap = { restaurants, escapeHTML, showToast, requestLocation, restaurantCard, showRestaurantDetails };
  initSharedNavigation();
  initHomepage();
})();
