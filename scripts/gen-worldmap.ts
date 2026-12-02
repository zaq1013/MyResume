/**
 * One-off generator for the dotted world map (src/assets/world-dots.generated.json).
 * Runs at dev time with world-atlas + d3-geo; the site itself ships only a
 * static SVG path, no map library. Re-run with `npm run worldmap`.
 */
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoContains, geoCentroid } from 'd3-geo';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection } from 'geojson';

const require = createRequire(import.meta.url);
const land110 = require('world-atlas/land-110m.json') as Topology;
const countries50 = require('world-atlas/countries-50m.json') as Topology;

const STEP = 2.4; // degrees between dots
const LAT_MAX = 76;
const LAT_MIN = -56;
const W = 360 / STEP;
const H = (LAT_MAX - LAT_MIN) / STEP;

const land = feature(land110, land110.objects.land as GeometryCollection) as FeatureCollection;
const project = (lon: number, lat: number) => [(lon + 180) / STEP, (LAT_MAX - lat) / STEP] as const;

let d = '';
let count = 0;
for (let lat = LAT_MAX - STEP / 2; lat > LAT_MIN; lat -= STEP) {
  for (let lon = -180 + STEP / 2; lon < 180; lon += STEP) {
    if (land.features.some((f) => geoContains(f, [lon, lat]))) {
      const [x, y] = project(lon, lat);
      // tiny square dot: M x y h s v s h -s z
      d += `M${(x - 0.22).toFixed(2)} ${(y - 0.22).toFixed(2)}h.44v.44h-.44z`;
      count++;
    }
  }
}

// ISO 3166-1 numeric → alpha-2 for countries we may plot. Anchor overrides keep
// markers on the mainland where a centroid would drift (US: Alaska/Hawaii).
const NUMERIC: Record<string, string> = {
  '392': 'JP',
  '410': 'KR',
  '158': 'TW',
  '840': 'US',
  '344': 'HK',
  '360': 'ID',
  '156': 'CN',
  '702': 'SG',
  '764': 'TH',
  '458': 'MY',
  '608': 'PH',
  '704': 'VN',
  '124': 'CA',
  '826': 'GB',
  '276': 'DE',
  '250': 'FR',
  '036': 'AU',
  '356': 'IN',
};
const ANCHOR: Record<string, [number, number]> = { US: [-98, 39], HK: [114.17, 22.32] };

const cs = feature(countries50, countries50.objects.countries as GeometryCollection) as FeatureCollection;
const points: Record<string, [number, number]> = {};
for (const f of cs.features as Feature[]) {
  const code = NUMERIC[String(f.id).padStart(3, '0')];
  if (!code) continue;
  const [lon, lat] = ANCHOR[code] ?? geoCentroid(f);
  const [x, y] = project(lon, lat);
  points[code] = [Number(x.toFixed(2)), Number(y.toFixed(2))];
}
for (const [code, [lon, lat]] of Object.entries(ANCHOR)) {
  if (!points[code]) {
    const [x, y] = project(lon, lat);
    points[code] = [Number(x.toFixed(2)), Number(y.toFixed(2))];
  }
}

await fs.writeFile(
  'src/assets/world-dots.generated.json',
  JSON.stringify({ width: W, height: H, land: d, points }) + '\n',
);
console.log(
  `world map: ${count} dots, ${Object.keys(points).length} anchors, ${(d.length / 1024).toFixed(1)} KB path`,
);
