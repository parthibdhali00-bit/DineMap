# DineMap — live restaurant discovery

DineMap is a static HTML/CSS/vanilla-JavaScript website. Its existing page structure, theme and page-specific styles are retained. Restaurant discovery now uses OpenStreetMap data rather than the previous sample restaurant records.

## Run locally

Open the project root (the folder containing `html`, `css`, `js` and `assets`) in VS Code, then start Live Server from `html/index.html`.

Or run from the project root:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/html/index.html`.

No npm packages, build step, API key or `.env` file are required for the currently configured public endpoints. Internet access is required for Leaflet, map tiles, geocoding, restaurant queries, routing and Google Fonts.

## Project map

```text
DineMap-Fixed-Project/
├── index.html
├── html/                    # 8 existing website pages
├── css/                     # shared styles and page-specific stylesheets
├── js/
│   ├── dinemap-config.js    # provider endpoints and request settings
│   ├── dinemap-api.js       # shared geocoding, POI, caching and routing client
│   ├── main.js              # shared navigation, cards, details and Leaflet maps
│   ├── auth.js              # existing frontend-only authentication demo
│   └── ...                  # existing page-specific scripts
└── assets/
    └── restaurant-placeholder.svg
```

## Live data providers

- **Leaflet 1.9.4 + OpenStreetMap tiles:** interactive maps, markers, popups and route geometry. Map attribution is visible in the map controls.
- **Nominatim:** explicit city/address geocoding and reverse geocoding. Requests are queued and cached in the current browser. Search is submission-driven; there is no client-side autocomplete.
- **Overpass API:** nearby `amenity=restaurant|cafe|fast_food|food_court|pub|bar|ice_cream` records, including only tags actually returned by OpenStreetMap.
- **OSRM:** driving-route geometry, road distance and estimated duration. The duration is not a live-traffic estimate.

Change provider endpoints and request settings in `js/dinemap-config.js`. `js/dinemap-api.js` is the shared client used by the feature scripts; avoid copying API request logic into individual page scripts.

## Data limitations and production notes

OpenStreetMap coverage depends on local contributions. Restaurant photos, menu links, full addresses, phones, websites and opening hours are often absent. DineMap shows an item only when a valid source tag exists and otherwise displays a neutral local placeholder or an honest missing-information message. OSM does not provide consistent restaurant ratings or meal prices, so the Budget Finder's rupee value is a user-selected target, not a verified price filter.

The public Nominatim, Overpass, tile and OSRM demonstration services are shared community resources, not a production service-level guarantee. This frontend throttles geocoding per page and caches responses in the browser, but a frontend cannot enforce a global rate limit across all visitors. For a public/high-traffic deployment, move geocoding, caching, provider failover and abuse controls behind a small server-side proxy, and use a hosted or self-managed service with a suitable usage agreement. Nominatim's public policy must be followed: no client-side autocomplete, requests should be identifiable by an HTTP Referer or User-Agent, and usage is limited to at most one request per second per application. Browser JavaScript cannot set the User-Agent header itself.

The selected public APIs do not require private API keys, so no secrets or `.env` variables are embedded. If you replace them with a paid restaurant, image, menu or AI provider, keep the secret key on a backend and configure it through server environment variables.

## Additional restaurant-data providers evaluated

The current build deliberately stays with the no-key OpenStreetMap stack. The following providers were considered for fields that OSM often lacks; none is silently enabled, and switching to one requires a developer account, appropriate terms/licensing review, and (where applicable) billing or access approval.

- **Google Places API (New):** the strongest mainstream candidate for richer business details and place photos. Search/detail fields are billed by SKU and field mask; ratings, price level/range and current opening hours can trigger higher-tier fields. Google publishes India-specific free usage caps and pay-as-you-go rates, so the actual bill depends on which fields/endpoints are requested. A Google Cloud project, key, billing setup and server-side key restrictions are needed before adding it.
- **Foursquare Places API:** a possible global POI enrichment source. Its current API notice lists 500 free Pro calls, then paid usage (the published Pro rate starts at $15 per 1,000 calls for the next usage band). The next-generation Pro/Premium dataset is marked Early Access; Premium fields include operating hours, photos, ratings and price bands. Access and exact pricing should be confirmed against the account's approved dataset before implementation.
- **Yelp Fusion / Places:** offers business search fields such as address, phone, photos, ratings, price levels and opening hours where available. Yelp's public documentation confirms self-service Fusion access and the business search endpoint, but explicitly says businesses without reviews are not returned. The cited docs do not establish India city coverage or a fixed public free-call quota; validate both in the developer account before relying on it.
- **Zomato:** not selected. The accessible official API policy is dated April 22, 2020: it describes account/key-based access and up to 1,000 calls per day, while also reserving the right to change or remove content/API terms. Because this is not a current technical endpoint specification, confirm active access and current terms directly with Zomato before considering an integration.

No paid or access-restricted provider was connected because no provider account, credentials, billing approval or licence choice was supplied. Do not put any paid-provider secret into frontend JavaScript.

## Feature behaviour

- **Homepage / Explore / Nearby / Explore India:** live POI discovery after submitting a city, locality or browser location; interactive markers and synced result cards.
- **Budget Finder:** live local food-place results filtered by mapped cuisine/category where available. Budget remains a target because no reliable price source is connected.
- **Smart Route:** Nominatim location resolution and OSRM driving directions; route geometry is drawn on Leaflet and food places near the destination are queried separately.
- **AI Assistant:** preserves the existing assistant interface and uses a local keyword parser to search live OSM listings. It is not a connected generative-AI service.
- **Far Nearby:** remains an editorial destination discovery page; its destination cards are not live restaurant records. Each card links to live city discovery and to Smart Route with the selected cities prefilled.
- **Authentication:** remains frontend-only. Registration, sign-in, Google OAuth and password recovery require a real authentication backend before they can be used securely.

## Attribution

Keep the OpenStreetMap attribution visible whenever map tiles are displayed. See the OpenStreetMap copyright page for attribution requirements. Follow the terms and usage policies of each provider when deploying or changing service endpoints.

See `DEBUG-REPORT.md` for the implementation summary and `QA-CHECKS.md` for the checks actually completed.
