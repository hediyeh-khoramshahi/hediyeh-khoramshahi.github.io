# Neckar Nexus Urban Twin — data provenance

Supplementary prototype by Hediyeh Khoramshahi, added in 2026 after the Neckar Nexus studio (M.Sc. IUSD, University of Stuttgart, 2025). It was not part of the original studio submission. Its numbers are calculated from open data and are not studio findings.

The model covers about 1.15 × 0.9 km along a 1 km stretch of the Neckar in central Bad Cannstatt, between the König-Karls-Brücke area and the Mühlsteg, with both banks. Coordinates are ETRS89 / UTM 32N (EPSG:25832), shown in a local frame aligned with the river. Terrain is flattened.

## 3D buildings
Source: Landesamt für Geoinformation und Landentwicklung Baden-Württemberg (LGL), OpenGeoData BW, LoD2 CityGML. https://opengeodata.lgl-bw.de/ . Licence: Datenlizenz Deutschland – Namensnennung 2.0, https://www.govdata.de/dl-de/by-2-0 . Attribution: © LGL Baden-Württemberg.

Tiles downloaded 26 Dec 2026 (2026 release):
- https://opengeodata.lgl-bw.de/data/lod2/LoD2_32_515_5404_2_bw.zip
- https://opengeodata.lgl-bw.de/data/lod2/LoD2_32_515_5406_2_bw.zip

`buildings-data.js` holds the building objects whose surface centroid lies inside the model extent. Wall and roof rings are kept and rounded to 1 cm (not an accuracy claim). Heights are relative to each building's lowest ground point. Interior rings are not included.

## River, streets, green space, trees and everyday places
Source: © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright . Overpass snapshot 26 Dec 2026 (timestamp in `streets-data.js`), bounding box 48.7955, 9.2010, 48.8130, 9.2260.

- River: mapped water areas (`natural=water`), the Neckar being the largest water body in the extent, including the lock canal.
- Green space: parks, gardens, grass, meadows, woodland, scrub, grassland, allotments, recreation grounds, playgrounds and pitches.
- Everyday places: OSM points grouped as food and drink, community and culture, education and childcare, play and sport (plus mapped playgrounds and pitches at their centroid), shops, and public transport stops. This is not a census; coverage can be uneven.
- Road widths and tree sizes are estimates where not tagged. River crossings are highway bridges whose line intersects the river area; some have no name in OSM.

## Calculated indicators
- Distance to the river: straight-line distance from a place point or building centroid to the nearest edge of the river area. Not a walking-network distance; barriers are not modelled.
- Walking bands: buffers of 100 to 500 m around the river area, over land, clipped to the model extent. Bands near 500 m reach the edge of the extent.
- Green share of land: mapped green area inside a band divided by the land area of that band.

## From the studio
Hypothesis, three pillars, three layers (spatial, programmatic, governance), the three phases with objectives, milestones and key actions, and the actor list are transcribed from the Neckar Nexus studio boards (team: Habiba Al Harrasi, Gréta Fazekas, Veronika Babiča, Hediyeh Khoramshahi; supervision: Dr. Shaharin Elham, Angie Carolina Camacho Gutiérrez, Prof. Dr.-Ing. Astrid Ley, Dr. Leonie Fischer). The plan's locations are schematic. The phase highlights in the model show kinds of real places, not sites chosen by the studio.

## Live conditions
Open-Meteo weather (DWD ICON seamless) requested at the model centre when the page opens. These are model estimates on a grid, not street measurements. If the service is unavailable, no values are shown.

## Not included
No social or demographic data, and no location of communities or people. The studio's observations of community presence along the right bank are not georeferenced in this model.

## Reproduce
`python scripts/prepare-neckar.py <folder with the two LGL zip files, osm-full.json and osm-poi.json> <output folder>` (requires pyproj and shapely).
