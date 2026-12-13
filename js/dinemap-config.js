/* Public-service configuration. Change endpoints here when self-hosting or switching providers. */
window.DineMapConfig = Object.freeze({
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
  cacheTtlMs: 300000
});
