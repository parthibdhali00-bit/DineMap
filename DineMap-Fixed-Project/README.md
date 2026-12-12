# DineMap — repaired project

This folder layout is aligned with the URL shown in the problem screenshot (`/html/index.html`). The HTML pages are inside `html/`; the shared stylesheets and scripts remain in sibling `css/` and `js/` folders.

## Start in VS Code

1. Extract this ZIP.
2. In VS Code, choose **File → Open Folder** and open the extracted `DineMap-Fixed-Project` folder (the folder containing `html`, `css`, and `js`).
3. Start Live Server from `html/index.html` by right-clicking that file and choosing **Open with Live Server**.
4. The expected URL is similar to `http://127.0.0.1:5500/html/index.html`.

Alternatively, from the project root run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000/html/index.html`. Visiting `http://localhost:8000/` also redirects to the homepage.

## Project layout

```text
DineMap-Fixed-Project/
├── index.html                 # root redirect to html/index.html
├── html/                      # all 8 website pages
│   ├── index.html
│   ├── explore.html
│   ├── nearby.html
│   ├── far-nearby.html
│   ├── explore-india.html
│   ├── budget-finder.html
│   ├── smart-route.html
│   └── ai-assistant.html
├── css/                       # shared and page-specific stylesheets
├── js/                        # shared and page-specific JavaScript
└── assets/                    # reserved for optional self-hosted assets
```

## Image and external-service notes

The project currently uses remote Unsplash image URLs in `css/style.css`, `js/main.js`, `js/far-nearby.js`, and `js/explore-india.js`. The `assets/` folder contains no local photographs. These images need an internet connection and an available Unsplash image endpoint. Google Fonts are also loaded remotely; the CSS font stacks have system fallbacks.

The listings, ratings, menus, costs and distance figures are demonstration data. Nearby location capture uses browser geolocation but does not geocode or calculate live distances. Smart Route builds a sample dining itinerary rather than turn-by-turn directions. AI Assistant is a local keyword-based demo. Authentication forms perform frontend validation only; account creation, sign-in, Google OAuth and password reset are not connected to a backend.

The authentication modal includes Privacy Policy and Terms of Service anchors, but the supplied project does not include corresponding policy pages or target sections. No legal text was invented during this repair; these links remain a known content gap.

See `DEBUG-REPORT.md` for the audit and `QA-CHECKS.md` for verification details.
