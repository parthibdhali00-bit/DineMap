/* Shared public-data integrations for DineMap.
 * OpenStreetMap data is community-maintained and may be incomplete or out of date.
 * Public endpoints are configurable; use a managed/self-hosted provider for production scale.
 */
(() => {
  'use strict';

  const defaults = {
    nominatimBase: 'https://nominatim.openstreetmap.org',
    overpassEndpoints: [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.private.coffee/api/interpreter'
    ],
    osrmBase: 'https://router.project-osrm.org',
    osrmProfile: 'driving',
    tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    requestTimeoutMs: 30000,
    geocodeMinIntervalMs: 1100,
    cacheTtlMs: 5 * 60 * 1000
  };
  const config = Object.assign({}, defaults, window.DineMapConfig || {});
  const memoryCache = new Map();
  const inFlight = new Map();
  let geocodeQueue = Promise.resolve();
  let lastGeocodeAt = 0;

  class ApiError extends Error {
    constructor(message, details = {}) {
      super(message);
      this.name = 'DineMapApiError';
      Object.assign(this, details);
    }
  }

  function cacheGet(key) {
    const local = memoryCache.get(key);
    if (local && local.expiresAt > Date.now()) return local.value;
    memoryCache.delete(key);
    try {
      const stored = JSON.parse(localStorage.getItem(`dinemap:${key}`) || 'null');
      if (stored && stored.expiresAt > Date.now()) {
        memoryCache.set(key, stored);
        return stored.value;
      }
      if (stored) localStorage.removeItem(`dinemap:${key}`);
    } catch (_) { /* Storage can be unavailable in private browsing. */ }
    return null;
  }

  function cacheSet(key, value, ttl = config.cacheTtlMs) {
    const entry = { value, expiresAt: Date.now() + ttl };
    memoryCache.set(key, entry);
    try { localStorage.setItem(`dinemap:${key}`, JSON.stringify(entry)); } catch (_) { /* Memory cache still works. */ }
    return value;
  }

  async function fetchWithTimeout(url, options = {}, timeout = config.requestTimeoutMs) {
    const controller = new AbortController();
    const externalSignal = options.signal;
    const requestOptions = { ...options };
    delete requestOptions.signal;
    if (externalSignal?.aborted) throw new ApiError('Request cancelled.', { cancelled: true });
    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { ...requestOptions, signal: controller.signal });
      if (!response.ok) {
        const status = response.status;
        const message = status === 429 ? 'The public map service is rate-limiting requests. Please try again shortly.'
          : status === 504 ? 'The map service took too long to respond. Please narrow the search area and retry.'
            : `Map service request failed (HTTP ${status}).`;
        throw new ApiError(message, { status });
      }
      return await response.json();
    } catch (error) {
      if (externalSignal?.aborted) throw new ApiError('Request cancelled.', { cancelled: true });
      if (error.name === 'AbortError') throw new ApiError('The request timed out. Please try again.');
      if (error instanceof ApiError) throw error;
      throw new ApiError('Unable to connect to the map service. Check your internet connection and try again.', { cause: error });
    } finally {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }

  function queueGeocode(task, signal) {
    const next = geocodeQueue.then(async () => {
      if (signal?.aborted) throw new ApiError('Request cancelled.', { cancelled: true });
      const waitMs = Math.max(0, config.geocodeMinIntervalMs - (Date.now() - lastGeocodeAt));
      if (waitMs) await new Promise(resolve => window.setTimeout(resolve, waitMs));
      if (signal?.aborted) throw new ApiError('Request cancelled.', { cancelled: true });
      lastGeocodeAt = Date.now();
      return task();
    });
    geocodeQueue = next.catch(() => undefined);
    return next;
  }

  function parseCoordinates(value) {
    const match = String(value || '').trim().match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (!match) return null;
    const lat = Number(match[1]);
    const lon = Number(match[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return { lat, lon, displayName: `${lat.toFixed(5)}, ${lon.toFixed(5)}`, address: {} };
  }

  async function geocode(query, options = {}) {
    const clean = String(query || '').trim();
    if (!clean) throw new ApiError('Enter a city, address or place to search.');
    const coordinates = parseCoordinates(clean);
    if (coordinates) return coordinates;
    const key = `geocode:${clean.toLowerCase()}`;
    const cached = cacheGet(key);
    if (cached) return cached;
    const canJoinInFlight = !options.signal;
    if (canJoinInFlight && inFlight.has(key)) return inFlight.get(key);
    const task = queueGeocode(async () => {
      const url = new URL('/search', config.nominatimBase);
      url.search = new URLSearchParams({ q: clean, format: 'jsonv2', limit: '1', addressdetails: '1', countrycodes: 'in' });
      const data = await fetchWithTimeout(url.toString(), { headers: { Accept: 'application/json' }, signal: options.signal });
      if (!Array.isArray(data) || !data.length) throw new ApiError(`No location matched “${clean}”. Try a nearby city or a more specific address.`);
      const result = data[0];
      const lat = Number(result.lat);
      const lon = Number(result.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new ApiError('The location service returned invalid coordinates.');
      return cacheSet(key, { lat, lon, displayName: result.display_name || clean, address: result.address || {}, osmType: result.osm_type, osmId: result.osm_id }, 24 * 60 * 60 * 1000);
    }, options.signal);
    if (canJoinInFlight) inFlight.set(key, task);
    try { return await task; } finally { if (canJoinInFlight) inFlight.delete(key); }
  }

  async function reverseGeocode(lat, lon, options = {}) {
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      throw new ApiError('Valid latitude and longitude are required for address lookup.');
    }
    const key = `reverse:${latitude.toFixed(4)}:${longitude.toFixed(4)}`;
    const cached = cacheGet(key);
    if (cached) return cached;
    const canJoinInFlight = !options.signal;
    if (canJoinInFlight && inFlight.has(key)) return inFlight.get(key);
    const task = queueGeocode(async () => {
      const url = new URL('/reverse', config.nominatimBase);
      url.search = new URLSearchParams({ lat: String(latitude), lon: String(longitude), format: 'jsonv2', addressdetails: '1' });
      const result = await fetchWithTimeout(url.toString(), { headers: { Accept: 'application/json' }, signal: options.signal });
      if (!result || !result.lat || !result.lon) throw new ApiError('No address information was found for these coordinates.');
      return cacheSet(key, { lat: latitude, lon: longitude, displayName: result.display_name || 'Selected location', address: result.address || {} }, 24 * 60 * 60 * 1000);
    }, options.signal);
    if (canJoinInFlight) inFlight.set(key, task);
    try { return await task; } finally { if (canJoinInFlight) inFlight.delete(key); }
  }

  const CATEGORY_TAGS = 'restaurant|cafe|fast_food|food_court|pub|bar|ice_cream';
  function buildOverpassQuery(lat, lon, radius) {
    return `[out:json][timeout:25];(nwr["amenity"~"^(${CATEGORY_TAGS})$"](around:${radius},${lat},${lon}););out center tags;`;
  }

  function prettyTag(value) {
    return String(value || '').split(';').map(part => part.trim().replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())).filter(Boolean).join(', ');
  }

  function safeExternalUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
      const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw);
      const looksLikeDomain = /^[^\s/]+\.[^\s/]+(?:\/.*)?$/.test(raw);
      if (!hasScheme && !looksLikeDomain) return '';
      const url = new URL(hasScheme ? raw : `https://${raw}`);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (_) { return ''; }
  }

  function elementToPlace(element, origin) {
    const tags = element.tags || {};
    const latitude = Number(element.lat ?? element.center?.lat);
    const longitude = Number(element.lon ?? element.center?.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    const category = tags.amenity || 'food_establishment';
    const name = String(tags.name || tags.brand || tags.operator || '').trim();
    if (!name) return null;
    const address = tags['addr:full'] || [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'], tags['addr:city'] || tags['addr:town'] || tags['addr:village'], tags['addr:state'], tags['addr:postcode']].filter(Boolean).join(', ');
    const cuisine = prettyTag(tags.cuisine);
    const menuUrl = safeExternalUrl(tags.menu || tags['contact:menu']);
    const website = safeExternalUrl(tags.website || tags['contact:website']);
    const imageUrl = safeExternalUrl(tags.image);
    const distanceKm = origin ? haversineKm(origin.lat, origin.lon, latitude, longitude) : null;
    return {
      id: `${element.type}/${element.id}`,
      osmType: element.type,
      osmId: element.id,
      name,
      category,
      categoryLabel: category.replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()),
      cuisine,
      address: String(address || '').trim(),
      phone: String(tags.phone || tags['contact:phone'] || '').trim(),
      website,
      menuUrl,
      imageUrl,
      openingHours: String(tags.opening_hours || '').trim(),
      lat: latitude,
      lon: longitude,
      distanceKm,
      osmUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
      tags
    };
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = value => value * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const value = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  async function searchRestaurants(center, radiusMeters = 5000, filters = {}) {
    const lat = Number(center?.lat);
    const lon = Number(center?.lon);
    const radius = Math.min(20000, Math.max(500, Math.round(Number(radiusMeters) || 5000)));
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw new ApiError('Choose a valid search location before looking for restaurants.');
    }
    const queryText = String(filters.query || '').trim().toLowerCase();
    const cuisineFilter = String(filters.cuisine || '').trim().toLowerCase();
    const categoryFilter = String(filters.category || '').trim().toLowerCase();
    const key = `pois:${lat.toFixed(4)}:${lon.toFixed(4)}:${radius}`;
    let payload = cacheGet(key);
    if (!payload) {
      const canJoinInFlight = !filters.signal;
      if (canJoinInFlight && inFlight.has(key)) payload = await inFlight.get(key);
      else {
        const query = buildOverpassQuery(lat.toFixed(6), lon.toFixed(6), radius);
        const task = (async () => {
          let lastError;
          for (const endpoint of config.overpassEndpoints) {
            try {
              const response = await fetchWithTimeout(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', Accept: 'application/json' },
                body: new URLSearchParams({ data: query }).toString(),
                signal: filters.signal
              }, Math.max(config.requestTimeoutMs, 35000));
              if (response.remark) throw new ApiError(`OpenStreetMap query could not complete: ${response.remark}`);
              if (!Array.isArray(response.elements)) throw new ApiError('The restaurant data service returned an unexpected response.');
              return cacheSet(key, response, 5 * 60 * 1000);
            } catch (error) {
              lastError = error;
              if (filters.signal?.aborted || error.cancelled) break;
            }
          }
          throw lastError || new ApiError('Restaurant search is temporarily unavailable.');
        })();
        if (canJoinInFlight) inFlight.set(key, task);
        try { payload = await task; } finally { if (canJoinInFlight) inFlight.delete(key); }
      }
    }
    let places = payload.elements.map(element => elementToPlace(element, { lat, lon })).filter(Boolean);
    if (categoryFilter) places = places.filter(place => place.category.toLowerCase() === categoryFilter);
    if (cuisineFilter) places = places.filter(place => place.cuisine.toLowerCase().includes(cuisineFilter) || place.categoryLabel.toLowerCase().includes(cuisineFilter));
    if (queryText) places = places.filter(place => [place.name, place.cuisine, place.categoryLabel, place.address, place.tags.description || ''].join(' ').toLowerCase().includes(queryText));
    places.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    return { places, center: { lat, lon }, radiusMeters: radius, dataTimestamp: payload.osm3s?.timestamp_osm_base || null };
  }

  async function calculateRoute(origin, destination, profile = config.osrmProfile, options = {}) {
    const valid = point => Number.isFinite(Number(point?.lat)) && Number.isFinite(Number(point?.lon)) && Math.abs(Number(point.lat)) <= 90 && Math.abs(Number(point.lon)) <= 180;
    if (!valid(origin) || !valid(destination)) throw new ApiError('Valid starting and destination coordinates are required for routing.');
    const allowedProfiles = ['driving', 'cycling', 'walking'];
    const selectedProfile = allowedProfiles.includes(profile) ? profile : config.osrmProfile;
    const key = `route:${selectedProfile}:${origin.lat},${origin.lon}:${destination.lat},${destination.lon}`;
    const cached = cacheGet(key);
    if (cached) return cached;
    const canJoinInFlight = !options.signal;
    if (canJoinInFlight && inFlight.has(key)) return inFlight.get(key);
    const task = (async () => {
      const coordinates = `${Number(origin.lon)},${Number(origin.lat)};${Number(destination.lon)},${Number(destination.lat)}`;
      const url = `${String(config.osrmBase).replace(/\/$/, '')}/route/v1/${selectedProfile}/${coordinates}?overview=full&geometries=geojson&steps=false`;
      const response = await fetchWithTimeout(url, { headers: { Accept: 'application/json' }, signal: options.signal });
      if (response.code !== 'Ok' || !response.routes?.length || response.routes[0].geometry?.type !== 'LineString') {
        throw new ApiError(response.message || 'No road route was found between those locations.');
      }
      const route = response.routes[0];
      return cacheSet(key, { distanceMeters: route.distance, durationSeconds: route.duration, geometry: route.geometry, profile: selectedProfile }, 5 * 60 * 1000);
    })();
    if (canJoinInFlight) inFlight.set(key, task);
    try { return await task; } finally { if (canJoinInFlight) inFlight.delete(key); }
  }

  window.DineMapApi = {
    config,
    ApiError,
    geocode,
    reverseGeocode,
    searchRestaurants,
    calculateRoute,
    haversineKm,
    parseCoordinates,
    clearCache() {
      memoryCache.clear();
      try { Object.keys(localStorage).filter(key => key.startsWith('dinemap:')).forEach(key => localStorage.removeItem(key)); } catch (_) { /* Ignore storage restrictions. */ }
    }
  };
})();
