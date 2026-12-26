# Augustenstraße Urban Twin — data provenance

The study is bounded around the Augustenstraße corridor from Schwabstraße (48.7692399, 9.1589821) to Silberburgstraße (48.7720507, 9.1680331), with context surrounding the central axis. Distances are based on ETRS89 / UTM 32N (EPSG:25832). The model adapts official open-source geometry, **not** an official municipal implementation.

## 3D buildings
Source: Landesamt für Geoinformation und Landentwicklung Baden-Württemberg (LGL), OpenGeoData BW, LoD2 CityGML. https://opengeodata.lgl-bw.de/ . Open data license Datenlizenz Deutschland – Namensnennung 2.0, https://www.govdata.de/dl-de/by-2-0 . Attribution: © LGL Baden-Württemberg.

Downloaded 25 Dec 2026. Data extract Feb 4–6 2026; ALKIS plan status 2025-04-01; ATKIS structures 2025-09-22. Official tiles:
- https://opengeodata.lgl-bw.de/data/lod2/LoD2_32_511_5400_2_bw.zip
- https://opengeodata.lgl-bw.de/data/lod2/LoD2_32_511_5402_2_bw.zip

The bundled `buildings-data.js` contains 570 building objects cropped by model-surface centroid; actual wall and roof coordinate rings are retained and rounded to 1 cm decimal resolution (not an accuracy claim). Heights are relative to each building's ground base. Ground terrain is flattened; interior polygon rings are not included. GIS source data carry no claim of current live capture. Building elevations are preserved as attributes. Use original data for engineering-grade work.

## Roads, mapped trees, parks
Source: © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright . The separate derived data file `streets-data.js` is available under ODbL 1.0. Snapshot timestamp 2026-12-25T20:43:55Z (Overpass). Query:
```
[out:json][timeout:60];(way["highway"](48.7672,9.1548,48.7730,9.1688);node["natural"="tree"](48.7672,9.1548,48.7730,9.1688);way["leisure"~"park|garden|playground"](48.7672,9.1548,48.7730,9.1688);way["landuse"~"grass|recreation_ground"](48.7672,9.1548,48.7730,9.1688);way["building"](48.7672,9.1548,48.7730,9.1688););out geom;
```
Road centre lines clipped to extent; width is class estimate where a valid width tag is absent. Mapped tree dimensions are estimated unless tags exist; 119 mapped points do not constitute a census. Modal-filter junctions identified in report; exact barrier arrangement is illustrative. Candidate parking, planting and seating positions are conceptual. Use Python with pyproj and `scripts/prepare-geodata.py <directory containing two LGL zip files and osm-full.json>` to regenerate the two data files.

## Official observations
Landeshauptstadt Stuttgart, report 0505/2026 BV (19 Nov 2026): https://allris.stuttgart.de/wicket/resource/org.apache.wicket.Application/doc1448874.pdf . Selected traffic values transcribed from BrennerPlan Table 6, printed p. 30 (PDF p. 70): 2022 and 2025 morning/evening peak volumes. Parking occupancy and changes from main report, pp. 2–3. Different spatial scopes: W4 parking vs model corridor, not interchangeable.
Committee confirmation 1 Dec 2026: https://www.stuttgart.de/pressemitteilungen/2026/dezember/superblock-west-weniger-durchgangsverkehr-und-laerm-hoehere-aufenthaltsqualitaet-7256040

## Dynamic conditions and station snapshot
Open-Meteo weather (DWD ICON seamless) and air quality (Copernicus CAMS European forecast grid) APIs requested at centroid when the urban-data tab opens or refreshes. Use for non-commercial research. These are model outputs, not street measurements. If API unavailable, display dated snapshot from 25 Dec 2026, explicitly labelled. 
UBA v4 air-quality API, station DEBW249 (Stuttgart Hauptstätter Straße), latest available hour 2026-12-25 19:00–20:00 CET, retrieved Dec 25. An imported provisional observation snapshot, not an automatically refreshed browser feed. https://luftdaten.umweltbundesamt.de/ . Data from monitoring station ~0.73 km from centroid, not corridor itself.

## Scenario limitations
Scenario indicators are heuristics; 60 hypothetical parking slots at 12.5 m² each are intentionally separate from measured parking counts. No traffic or thermal model calibration. Date and time solar approximation based on geographic centroid, envelope shadow projection to flat plane. No verified actual street sensor stream or tree cadastre.
