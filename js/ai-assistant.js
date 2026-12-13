(() => {
  'use strict';
  const api = window.DineMapApi;
  const ui = window.DineMap;
  const messages = document.getElementById('chatMessages');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  let lastLocation = '';
  let busy = false;

  function addMessage(text, sender, recommendations = []) {
    const message = document.createElement('div');
    message.className = `chat-message ${sender === 'user' ? 'user-message' : 'bot-message'}`;
    const avatar = document.createElement('span'); avatar.className = 'message-avatar'; avatar.textContent = sender === 'user' ? 'You' : '✧';
    const bubble = document.createElement('div'); bubble.className = 'message-bubble';
    const paragraph = document.createElement('p'); paragraph.textContent = text; bubble.appendChild(paragraph);
    if (recommendations.length) {
      const list = document.createElement('div'); list.className = 'assistant-recommendations';
      recommendations.forEach(place => {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'assistant-result'; button.dataset.restaurantId = place.id;
        const info = document.createElement('span');
        const name = document.createElement('strong'); name.textContent = place.name;
        const detail = document.createElement('small'); detail.textContent = [place.cuisine, place.categoryLabel, place.address].filter(Boolean).join(' · ');
        info.append(name, detail); button.append(info); list.appendChild(button);
      });
      bubble.appendChild(list);
    }
    message.append(avatar, bubble); messages.appendChild(message); messages.scrollTop = messages.scrollHeight;
  }

  function inferLocation(prompt) {
    const explicit = prompt.match(/\b(?:in|near|around|at)\s+(.+?)(?:\s+(?:for|with|under|within|that|which)\b.*)?$/i);
    if (explicit?.[1]) return explicit[1].replace(/[?.!,]+$/, '').trim();
    return lastLocation;
  }

  function inferCuisine(prompt) {
    const terms = ['bengali', 'south indian', 'north indian', 'punjabi', 'italian', 'chinese', 'thai', 'japanese', 'seafood', 'cafe', 'coffee', 'bakery', 'pizza', 'biryani', 'fast food'];
    const lower = prompt.toLowerCase();
    return terms.find(term => lower.includes(term)) || '';
  }

  async function handlePrompt(prompt) {
    const clean = prompt.trim();
    if (!clean || busy) return;
    addMessage(clean, 'user');
    const location = inferLocation(clean);
    if (!location) {
      addMessage('Which city or neighbourhood should I search? For example: “Find Bengali restaurants in Kolkata.” I use OpenStreetMap listings, so coverage and details depend on what local contributors have mapped.', 'bot');
      return;
    }
    busy = true;
    try {
      const center = await api.geocode(location);
      lastLocation = location;
      const cuisine = inferCuisine(clean);
      const response = await api.searchRestaurants(center, 7000, { cuisine });
      const matches = response.places.slice(0, 4);
      ui.setCurrentPlaces(matches);
      if (!matches.length) {
        addMessage(`I couldn't find mapped food places matching “${cuisine || clean}” within 7 km of ${center.displayName}. Try a broader cuisine term or another area. I don't have a verified live menu-price or ratings feed.`, 'bot');
      } else {
        addMessage(`I found ${response.places.length} mapped food places within 7 km of ${center.displayName}${cuisine ? ` matching the available “${cuisine}” tags` : ''}. Open a result for its source-listed details. Ratings and meal prices are not provided by this data source.`, 'bot', matches);
      }
    } catch (error) { addMessage(error.message, 'bot'); }
    finally { busy = false; }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const message = input.value;
    input.value = '';
    handlePrompt(message);
  });
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => handlePrompt(button.dataset.prompt)));
  messages.addEventListener('click', event => {
    const button = event.target.closest('[data-restaurant-id]');
    if (button) ui.showRestaurantDetails(button.dataset.restaurantId);
  });
  document.getElementById('clearChat').addEventListener('click', () => {
    messages.innerHTML = '<div class="chat-message bot-message"><span class="message-avatar">✧</span><div class="message-bubble"><p>Chat cleared. Tell me a cuisine and the city or neighbourhood to search.</p></div></div>';
    input.focus();
  });
})();
