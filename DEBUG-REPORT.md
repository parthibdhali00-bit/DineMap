# DineMap — API integration report

## Existing architecture retained

The project remains a static HTML/CSS/vanilla-JavaScript website with eight pages under `html/`, shared styles/scripts in sibling `css/` and `js/` folders, and a root redirect in `index.html`. The existing theme, typography, primary layout and page-to-page navigation were retained.

## Integration files added

| File | Purpose |
|---|---|
| `js/dinemap-config.js` | Central provider endpoints, request timeout, geocoding interval and cache settings. |
| `js/dinemap-api.js` | Shared Nominatim, Overpass and OSRM client; input validation, timeout handling, response parsing, cache, de-duplication and Overpass fallback. |
| `assets/restaurant-placeholder.svg` | Neutral local fallback when a source does not provide a restaurant photograph. |

## Existing files updated

| Feature | HTML | JavaScript | CSS |
|---|---|---|---|
| Homepage | `html/index.html` | `js/main.js` | `css/style.css` |
| Explore | `html/explore.html` | `js/explore.js` | `css/style.css` (shared additions) |
| Nearby | `html/nearby.html` | `js/nearby.js` | `css/style.css` (shared additions) |
| Explore India | `html/explore-india.html` | `js/explore-india.js` | `css/style.css` (shared additions) |
| Budget Finder | `html/budget-finder.html` | `js/budget-finder.js` | `css/style.css` (shared additions) |
| Smart Route | `html/smart-route.html` | `js/smart-route.js` | `css/style.css` (shared additions) |
| AI Assistant | `html/ai-assistant.html` | `js/ai-assistant.js` | Existing assistant styles retained; no new CSS required. |
| Far Nearby | `html/far-nearby.html` | `js/far-nearby.js` | `css/far-nearby.css` (action links added) |

All eight HTML pages load the shared configuration and API scripts before `main.js`; map pages load Leaflet before shared map initialisation. Local styles/scripts use paths relative to the `html/` directory. Existing `js/auth.js`, page-specific CSS files and the Far Nearby editorial feature were preserved.

## What is connected

- Nominatim forward/reverse geocoding for explicit location submissions.
- Overpass queries for mapped food-place categories in a bounded radius, with two configured endpoints tried sequentially.
- OSM-derived names, categories, cuisines, coordinates, mapped addresses, contact numbers, website/menu URLs, opening hours and image URLs where present.
- Leaflet maps with OSM tiles, attribution, markers, popups, selection synchronisation and GeoJSON route rendering.
- OSRM driving routes with returned distance, duration and route geometry.
- Browser-side caching, in-flight request de-duplication, timeouts, abort signals and user-facing service errors.

## Deliberate limitations

- OSM restaurant information is incomplete and not guaranteed to be current. No missing ratings, prices, dishes, images or menu links are invented.
- The Budget Finder treats its rupee amount as a user-selected target; this data source cannot validate meal prices.
- The AI Assistant remains a keyword-based interface connected to real OSM search; no generative AI API key or backend was supplied.
- Far Nearby keeps its existing editorial destination cards; these are not represented as live restaurant listings.
- Authentication remains frontend-only; no account backend, OAuth credentials or secure session service was supplied.
- Public Nominatim, Overpass, OSM tile and OSRM demo services are best-effort shared services. Frontend throttling cannot enforce a global per-application rate limit. Production deployment should use an appropriately configured backend proxy or managed/self-hosted provider.

## Additional provider assessment

The implementation uses the free public OSM stack by default. Google Places API (New) is the most direct enrichment option for photos and more complete place fields, but data fields are SKU-tiered and India billing is pay-as-you-go with per-SKU free-use caps. Foursquare's current pricing notice lists 500 free Pro calls before paid usage; its next-generation Places Pro/Premium dataset is marked Early Access and includes richer attributes such as hours, photos, rating and price bands. Yelp publicly offers self-service Fusion search and rich business fields, but its search endpoint excludes businesses without reviews; India coverage and account quotas should be confirmed in the developer account. Zomato was not selected because the accessible official API policy is dated 2020 and must be reconfirmed for currently active technical access and terms before integration. No paid or restricted service was activated without keys, account access and terms approval.

## Provider configuration

Edit `js/dinemap-config.js` to replace the public endpoints. No secret keys are currently required and no `.env` file is needed. Any future paid-provider secret must be stored server-side, never in a browser script.

## Project launch

From the project root:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/html/index.html`. See `README.md` for Live Server and production notes.
