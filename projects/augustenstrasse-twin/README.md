# Augustenstraße Urban Twin — portable website handoff

This is the actual static frontend from the published version 2 of Hediyeh Khoramshahi's Augustenstraße Urban Twin, including bundled LoD2 geometry, roads and trees, observed traffic and parking data, and environmental API integration. No build step, dependencies, API keys, or ChatGPT hosting services are required. The original source attribution and provenance must be retained.

## Integrate into an existing website

1. Unzip the package. Copy the complete `augustenstrasse-urban-twin/` folder to a public/static-assets directory in the existing website, e.g. `public/projects/augustenstrasse-twin/` (the exact folder depends on the website framework).
2. Keep the HTML, CSS and JavaScript files together: the HTML references the assets with relative paths. Serve via HTTP/HTTPS, not as a file URL. The Python script and provenance notes are documentation/reproducibility resources, not needed by the browser.
3. Link the existing portfolio project card or page to `/projects/augustenstrasse-twin/index.html`. If an integrated experience is desired, embed the same-origin page in an iframe or integrate the frontend as an isolated component without losing existing functionality. Use a responsive container with a meaningful accessible title; ensure the model remains usable at narrow widths. A same-origin full-page demo is recommended for the 3-column dashboard.
4. Retain the current interactive map, 2D/3D views, building selection, scenario controls, solar study, traffic charts, governance, local feedback log, saving/export, environmental data refresh, and source disclosures.
5. The weather and air quality API fetches use Open-Meteo and CAMS; permit their existing HTTPS endpoints if the website has a content-security policy. If the API is unavailable, the program displays explicitly labelled snapshots. Check provider terms before commercial use.
6. Test the final page on desktop/mobile and on the deployed website. Verify the bundled data and relative assets resolve (no 404s), map draws, sliders update, navigation opens all sections, and API responses or snapshot fallback are accurately labelled.

## Data integrity

Preserve the distinction between imported official LoD2 building objects, mapped OpenStreetMap features, measured municipal traffic/parking observations, model-grid environmental estimates, dated UBA station measurements, and illustrative intervention/score results. The prototype is not a calibrated traffic or microclimate prediction model. Terrain is flattened. Read DATA-PROVENANCE.md for source attribution, dates and limitations.

## Claude handoff prompt

Integrate the attached Augustenstraße Urban Twin project into my existing website as a fully functional interactive portfolio case study. Inspect my website's current framework and existing design before making changes. Use the actual supplied application and datasets; do not generate a mock-up, substitute the geospatial data, or invent new results. Preserve every working interaction and all source attribution and limitations. Match my site's typography and navigation wherever appropriate without breaking the interactive dashboard. Prefer a dedicated responsive demo route, linked from the existing project page; if embedding, isolate its styles and preserve a full-screen option. Test the integration and report any limitations or failures. Do not remove or redesign unrelated pages.

## Files
- index.html: entry point and research interface
- style.css: dashboard styles
- app.js: scenario controls, spatial model and governance logic
- streets-data.js: georeferenced street and mapped tree features
- buildings-data.js: official LoD2 geometry adapted for rendering
- urban-data.js: environmental API, observed traffic and parking charts
- env-snapshot.js: dated environmental fallback and station observation
- DATA-PROVENANCE.md: sources, licenses, and limitations
- scripts/prepare-geodata.py: reproducibility script (requires original input data and pyproj)
