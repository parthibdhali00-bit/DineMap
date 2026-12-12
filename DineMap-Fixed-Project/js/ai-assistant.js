(() => {
  'use strict';
  const { restaurants, showRestaurantDetails, escapeHTML } = window.DineMap;
  const messages = document.getElementById('chatMessages');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');

  function addMessage(text, sender, recommendations = []) {
    const message = document.createElement('div');
    message.className = `chat-message ${sender === 'user' ? 'user-message' : 'bot-message'}`;
    const avatar = document.createElement('span');
    avatar.className = 'message-avatar';
    avatar.textContent = sender === 'user' ? 'You' : '✧';
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    bubble.appendChild(paragraph);
    if (recommendations.length) {
      const list = document.createElement('div');
      list.className = 'assistant-recommendations';
      recommendations.forEach(place => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'assistant-result';
        button.dataset.restaurantId = place.id;
        button.innerHTML = `<span><strong>${escapeHTML(place.name)}</strong><small>${escapeHTML(place.cuisine)} · Approx. ₹${place.avgCost.toLocaleString('en-IN')} / person</small></span><b>★ ${place.rating}</b>`;
        list.appendChild(button);
      });
      bubble.appendChild(list);
    }
    message.append(avatar, bubble);
    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
  }

  function recommend(prompt) {
    const query = prompt.toLowerCase();
    let matches = [...restaurants];
    let response = 'Here are a few sample DineMap places to start with. You can open a recommendation to see its sample menu.';

    if (/budget|cheap|afford|under|₹\s?\d+|\b\d{2,4}\b/.test(query)) {
      const amount = query.match(/(?:₹\s?)(\d{2,4})|under\s+(\d{2,4})|(\d{2,4})\s?(?:rupee|rs|inr)/);
      const limit = amount ? Number(amount[1] || amount[2] || amount[3]) : 500;
      matches = matches.filter(place => place.avgCost <= limit).sort((a, b) => a.avgCost - b.avgCost);
      response = matches.length ? `For a budget around ₹${limit.toLocaleString('en-IN')} per person, these sample places are worth exploring:` : `I couldn't find a sample place under ₹${limit.toLocaleString('en-IN')}. Try a higher budget to see more suggestions.`;
    } else if (/bengal|fish|seafood|prawn|coastal|ilish/.test(query)) {
      matches = matches.filter(place => place.categories.includes('Bengali') || /seafood/i.test(place.cuisine));
      response = 'For Bengali flavours and seafood, start with these sample picks:';
    } else if (/cafe|coffee|dessert|cake|bakery|cappuccino/.test(query)) {
      matches = matches.filter(place => place.categories.includes('Cafe') || place.cuisine.toLowerCase().includes('cafe'));
      response = 'For a relaxed coffee or dessert break, try this café pick:';
    } else if (/fine dining|special|occasion|date|celebrat/.test(query)) {
      matches = matches.filter(place => place.categories.includes('Fine Dining')).sort((a, b) => Number(b.rating) - Number(a.rating));
      response = 'For a more special meal, these sample fine-dining options may fit:';
    } else if (/biryani|paneer|momo|chole|pizza|pasta/.test(query)) {
      matches = matches.filter(place => place.dishes.some(dish => query.includes(dish[0].toLowerCase().split(' ')[0]) || dish[0].toLowerCase().includes(query.match(/biryani|paneer|momo|chole|pizza|pasta/)[0])));
      response = 'I found sample restaurants with dishes close to what you mentioned:';
    } else if (/north indian|punjabi/.test(query)) {
      matches = matches.filter(place => place.categories.includes('North Indian'));
      response = 'Here are a few North Indian sample restaurants:';
    } else if (/italian|pizza|pasta/.test(query)) {
      matches = matches.filter(place => place.categories.includes('Italian'));
      response = 'Here are some Italian-style sample picks:';
    } else if (/rooftop|view/.test(query)) {
      matches = matches.filter(place => place.categories.includes('Rooftop'));
      response = 'This sample rooftop option could be a good fit:';
    }

    return { response, matches: matches.slice(0, 3) };
  }

  function handlePrompt(prompt) {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) return;
    addMessage(cleanPrompt, 'user');
    const result = recommend(cleanPrompt);
    addMessage(result.response, 'bot', result.matches);
    messages.scrollTop = messages.scrollHeight;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    handlePrompt(input.value);
    input.value = '';
    input.focus();
  });
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => handlePrompt(button.dataset.prompt)));
  messages.addEventListener('click', event => {
    const button = event.target.closest('[data-restaurant-id]');
    if (button) showRestaurantDetails(button.dataset.restaurantId);
  });
  document.getElementById('clearChat').addEventListener('click', () => {
    messages.innerHTML = '<div class="chat-message bot-message"><span class="message-avatar">✧</span><div class="message-bubble"><p>Chat cleared. What would you like to eat today?</p></div></div>';
    input.focus();
  });
})();
