/**
 * anyOverlay Cloudflare Cache Worker (11 Pressure Layers + PM2.5 Metric Table + 8-Month D1 Ring Buffer)
 * - Lower/Inversion 6 layers (1000, 950, 925, 900, 850, 700 hPa): 2x/day at 06:00 & 18:00 ICT (UTC 23:00 & 11:00)
 * - Mid/Upper 5 layers (600, 500, 400, 300, 200 hPa): 1x/day at 07:00 ICT (UTC 00:00)
 * - All 36 surface/inversion/PM2.5/soil variables distributed <= 10 vars/tick (1.0x Open-Meteo quota)
 * - Optional D1 Ring Buffer (`env.DB`): 240 days (8 months) circular overwrite with gzip BLOBs (14 rows/query = 40 queries <= 50 free limit)
 */
const gridData = {"name":"Thailand + 10km Buffer Grid (0.30 deg)","stepDeg":0.3,"bufferKm":10,"source":"layers/admin1.geojson","bounds":{"latMin":5.8,"latMax":20.5,"lonMin":97.4,"lonMax":105.5},"totalPoints":556,"layers":[900,700,600,500,400,300,200],"estimatedCallsPerLayer":556,"estimatedCallsPerFullRun":3892,"estimatedCalls2RunsPerDay":7784,"points":[[5.8,101.0],[5.8,101.3],[5.8,101.6],[5.8,101.9],[6.1,101.0],[6.1,101.3],[6.1,101.6],[6.1,101.9],[6.4,100.1],[6.4,100.7],[6.4,101.0],[6.4,101.3],[6.4,101.6],[6.4,101.9],[6.7,99.8],[6.7,100.1],[6.7,100.4],[6.7,100.7],[6.7,101.0],[6.7,101.3],[6.7,101.6],[7.0,99.5],[7.0,99.8],[7.0,100.1],[7.0,100.4],[7.0,100.7],[7.0,101.3],[7.3,99.2],[7.3,99.5],[7.3,99.8],[7.3,100.1],[7.3,100.4],[7.6,98.3],[7.6,98.9],[7.6,99.2],[7.6,99.5],[7.6,99.8],[7.6,100.1],[7.6,100.4],[7.9,98.3],[7.9,98.6],[7.9,98.9],[7.9,99.2],[7.9,99.5],[7.9,99.8],[7.9,100.1],[7.9,100.4],[8.2,98.3],[8.2,98.6],[8.2,98.9],[8.2,99.2],[8.2,99.5],[8.2,99.8],[8.2,100.1],[8.5,97.7],[8.5,98.3],[8.5,98.6],[8.5,98.9],[8.5,99.2],[8.5,99.5],[8.5,99.8],[8.5,100.1],[8.8,98.3],[8.8,98.6],[8.8,98.9],[8.8,99.2],[8.8,99.5],[8.8,99.8],[9.1,98.3],[9.1,98.6],[9.1,98.9],[9.1,99.2],[9.1,99.5],[9.1,99.8],[9.4,98.3],[9.4,98.6],[9.4,98.9],[9.4,99.2],[9.4,99.8],[9.4,100.1],[9.7,98.3],[9.7,98.6],[9.7,98.9],[9.7,99.2],[9.7,100.1],[10.0,98.6],[10.0,98.9],[10.0,99.2],[10.0,99.8],[10.3,98.9],[10.3,99.2],[10.6,98.9],[10.6,99.2],[10.9,98.9],[10.9,99.2],[10.9,99.5],[11.2,99.2],[11.2,99.5],[11.5,99.5],[11.8,99.8],[11.8,102.5],[11.8,102.8],[12.1,99.5],[12.1,99.8],[12.1,102.2],[12.1,102.5],[12.1,102.8],[12.4,99.5],[12.4,99.8],[12.4,102.2],[12.4,102.5],[12.4,102.8],[12.7,99.2],[12.7,99.5],[12.7,99.8],[12.7,100.7],[12.7,101.0],[12.7,101.3],[12.7,101.6],[12.7,101.9],[12.7,102.2],[12.7,102.5],[13.0,99.2],[13.0,99.5],[13.0,99.8],[13.0,100.1],[13.0,100.7],[13.0,101.0],[13.0,101.3],[13.0,101.6],[13.0,101.9],[13.0,102.2],[13.0,102.5],[13.3,99.2],[13.3,99.5],[13.3,99.8],[13.3,101.0],[13.3,101.3],[13.3,101.6],[13.3,101.9],[13.3,102.2],[13.6,99.2],[13.6,99.5],[13.6,99.8],[13.6,100.1],[13.6,100.4],[13.6,100.7],[13.6,101.0],[13.6,101.3],[13.6,101.6],[13.6,101.9],[13.6,102.2],[13.6,102.5],[13.9,99.2],[13.9,99.5],[13.9,99.8],[13.9,100.1],[13.9,100.4],[13.9,100.7],[13.9,101.0],[13.9,101.3],[13.9,101.6],[13.9,101.9],[13.9,102.2],[13.9,102.5],[13.9,102.8],[14.2,98.9],[14.2,99.2],[14.2,99.5],[14.2,99.8],[14.2,100.1],[14.2,100.4],[14.2,100.7],[14.2,101.0],[14.2,101.3],[14.2,101.6],[14.2,101.9],[14.2,102.2],[14.2,102.5],[14.2,102.8],[14.2,103.1],[14.2,105.2],[14.5,98.6],[14.5,98.9],[14.5,99.2],[14.5,99.5],[14.5,99.8],[14.5,100.1],[14.5,100.4],[14.5,100.7],[14.5,101.0],[14.5,101.3],[14.5,101.6],[14.5,101.9],[14.5,102.2],[14.5,102.5],[14.5,102.8],[14.5,103.1],[14.5,103.4],[14.5,103.7],[14.5,104.0],[14.5,104.3],[14.5,104.6],[14.5,104.9],[14.5,105.2],[14.5,105.5],[14.8,98.3],[14.8,98.6],[14.8,98.9],[14.8,99.2],[14.8,99.5],[14.8,99.8],[14.8,100.1],[14.8,100.4],[14.8,100.7],[14.8,101.0],[14.8,101.3],[14.8,101.6],[14.8,101.9],[14.8,102.2],[14.8,102.5],[14.8,102.8],[14.8,103.1],[14.8,103.4],[14.8,103.7],[14.8,104.0],[14.8,104.3],[14.8,104.6],[14.8,104.9],[14.8,105.2],[14.8,105.5],[15.1,98.3],[15.1,98.6],[15.1,98.9],[15.1,99.2],[15.1,99.5],[15.1,99.8],[15.1,100.1],[15.1,100.4],[15.1,100.7],[15.1,101.0],[15.1,101.3],[15.1,101.6],[15.1,101.9],[15.1,102.2],[15.1,102.5],[15.1,102.8],[15.1,103.1],[15.1,103.4],[15.1,103.7],[15.1,104.0],[15.1,104.3],[15.1,104.6],[15.1,104.9],[15.1,105.2],[15.1,105.5],[15.4,98.3],[15.4,98.6],[15.4,98.9],[15.4,99.2],[15.4,99.5],[15.4,99.8],[15.4,100.1],[15.4,100.4],[15.4,100.7],[15.4,101.0],[15.4,101.3],[15.4,101.6],[15.4,101.9],[15.4,102.2],[15.4,102.5],[15.4,102.8],[15.4,103.1],[15.4,103.4],[15.4,103.7],[15.4,104.0],[15.4,104.3],[15.4,104.6],[15.4,104.9],[15.4,105.2],[15.4,105.5],[15.7,98.6],[15.7,98.9],[15.7,99.2],[15.7,99.5],[15.7,99.8],[15.7,100.1],[15.7,100.4],[15.7,100.7],[15.7,101.0],[15.7,101.3],[15.7,101.6],[15.7,101.9],[15.7,102.2],[15.7,102.5],[15.7,102.8],[15.7,103.1],[15.7,103.4],[15.7,103.7],[15.7,104.0],[15.7,104.3],[15.7,104.6],[15.7,104.9],[15.7,105.2],[15.7,105.5],[16.0,98.6],[16.0,98.9],[16.0,99.2],[16.0,99.5],[16.0,99.8],[16.0,100.1],[16.0,100.4],[16.0,100.7],[16.0,101.0],[16.0,101.3],[16.0,101.6],[16.0,101.9],[16.0,102.2],[16.0,102.5],[16.0,102.8],[16.0,103.1],[16.0,103.4],[16.0,103.7],[16.0,104.0],[16.0,104.3],[16.0,104.6],[16.0,104.9],[16.0,105.2],[16.0,105.5],[16.3,98.6],[16.3,98.9],[16.3,99.2],[16.3,99.5],[16.3,99.8],[16.3,100.1],[16.3,100.4],[16.3,100.7],[16.3,101.0],[16.3,101.3],[16.3,101.6],[16.3,101.9],[16.3,102.2],[16.3,102.5],[16.3,102.8],[16.3,103.1],[16.3,103.4],[16.3,103.7],[16.3,104.0],[16.3,104.3],[16.3,104.6],[16.3,104.9],[16.6,98.6],[16.6,98.9],[16.6,99.2],[16.6,99.5],[16.6,99.8],[16.6,100.1],[16.6,100.4],[16.6,100.7],[16.6,101.0],[16.6,101.3],[16.6,101.6],[16.6,101.9],[16.6,102.2],[16.6,102.5],[16.6,102.8],[16.6,103.1],[16.6,103.4],[16.6,103.7],[16.6,104.0],[16.6,104.3],[16.6,104.6],[16.9,98.6],[16.9,98.9],[16.9,99.2],[16.9,99.5],[16.9,99.8],[16.9,100.1],[16.9,100.4],[16.9,100.7],[16.9,101.0],[16.9,101.3],[16.9,101.6],[16.9,101.9],[16.9,102.2],[16.9,102.5],[16.9,102.8],[16.9,103.1],[16.9,103.4],[16.9,103.7],[16.9,104.0],[16.9,104.3],[16.9,104.6],[17.2,98.3],[17.2,98.6],[17.2,98.9],[17.2,99.2],[17.2,99.5],[17.2,99.8],[17.2,100.1],[17.2,100.4],[17.2,100.7],[17.2,101.0],[17.2,101.3],[17.2,101.6],[17.2,101.9],[17.2,102.2],[17.2,102.5],[17.2,102.8],[17.2,103.1],[17.2,103.4],[17.2,103.7],[17.2,104.0],[17.2,104.3],[17.2,104.6],[17.5,98.0],[17.5,98.3],[17.5,98.6],[17.5,98.9],[17.5,99.2],[17.5,99.5],[17.5,99.8],[17.5,100.1],[17.5,100.4],[17.5,100.7],[17.5,101.0],[17.5,101.3],[17.5,101.6],[17.5,101.9],[17.5,102.2],[17.5,102.5],[17.5,102.8],[17.5,103.1],[17.5,103.4],[17.5,103.7],[17.5,104.0],[17.5,104.3],[17.5,104.6],[17.8,97.7],[17.8,98.0],[17.8,98.3],[17.8,98.6],[17.8,98.9],[17.8,99.2],[17.8,99.5],[17.8,99.8],[17.8,100.1],[17.8,100.4],[17.8,100.7],[17.8,101.0],[17.8,101.6],[17.8,101.9],[17.8,102.2],[17.8,102.5],[17.8,102.8],[17.8,103.1],[17.8,103.4],[17.8,103.7],[17.8,104.0],[17.8,104.3],[18.1,97.7],[18.1,98.0],[18.1,98.3],[18.1,98.6],[18.1,98.9],[18.1,99.2],[18.1,99.5],[18.1,99.8],[18.1,100.1],[18.1,100.4],[18.1,100.7],[18.1,101.0],[18.1,101.9],[18.1,102.2],[18.1,103.1],[18.1,103.4],[18.1,103.7],[18.1,104.0],[18.4,97.4],[18.4,97.7],[18.4,98.0],[18.4,98.3],[18.4,98.6],[18.4,98.9],[18.4,99.2],[18.4,99.5],[18.4,99.8],[18.4,100.1],[18.4,100.4],[18.4,100.7],[18.4,101.0],[18.4,103.4],[18.4,103.7],[18.4,104.0],[18.7,97.7],[18.7,98.0],[18.7,98.3],[18.7,98.6],[18.7,98.9],[18.7,99.2],[18.7,99.5],[18.7,99.8],[18.7,100.1],[18.7,100.4],[18.7,100.7],[18.7,101.0],[18.7,101.3],[19.0,97.7],[19.0,98.0],[19.0,98.3],[19.0,98.6],[19.0,98.9],[19.0,99.2],[19.0,99.5],[19.0,99.8],[19.0,100.1],[19.0,100.4],[19.0,100.7],[19.0,101.0],[19.0,101.3],[19.3,97.7],[19.3,98.0],[19.3,98.3],[19.3,98.6],[19.3,98.9],[19.3,99.2],[19.3,99.5],[19.3,99.8],[19.3,100.1],[19.3,100.4],[19.3,100.7],[19.3,101.0],[19.3,101.3],[19.6,98.0],[19.6,98.3],[19.6,98.6],[19.6,98.9],[19.6,99.2],[19.6,99.5],[19.6,99.8],[19.6,100.1],[19.6,100.4],[19.6,100.7],[19.6,101.0],[19.6,101.3],[19.9,99.2],[19.9,99.5],[19.9,99.8],[19.9,100.1],[19.9,100.4],[20.2,99.2],[20.2,99.5],[20.2,99.8],[20.2,100.1],[20.2,100.4],[20.5,99.8]]};

const LOWER_LAYERS = [1000, 950, 925, 900, 850, 700];
const UPPER_LAYERS = [600, 500, 400, 300, 200];
const LAYERS = [...LOWER_LAYERS, ...UPPER_LAYERS];
const CHUNK_SIZE = 190;
const RING_DAYS = 240; // 8 months circular buffer

const EXTRA_VARS_BY_LAYER = {
  1000: {
    t2m: 'temperature_2m',
    rh2m: 'relative_humidity_2m',
    td2m: 'dew_point_2m',
    tapp: 'apparent_temperature',
    tsfc: 'surface_temperature'
  },
  950: {
    t80: 'temperature_80m',
    ws10: 'wind_speed_10m',
    wd10: 'wind_direction_10m',
    ws80: 'wind_speed_80m',
    wd80: 'wind_direction_80m'
  },
  925: {
    wg10: 'wind_gusts_10m',
    vpd: 'vapour_pressure_deficit',
    vis: 'visibility',
    et: 'evapotranspiration',
    et0: 'et0_fao_evapotranspiration'
  },
  900: {
    msl: 'pressure_msl',
    sp: 'surface_pressure',
    rain: 'rain',
    showers: 'showers',
    precip: 'precipitation'
  },
  850: {
    pop: 'precipitation_probability',
    wcode: 'weather_code',
    cldt: 'cloud_cover',
    cldl: 'cloud_cover_low',
    cldm: 'cloud_cover_mid',
    cldh: 'cloud_cover_high'
  },
  700: {
    t875: 'temperature_875hPa',
    ws875: 'wind_speed_875hPa',
    wd875: 'wind_direction_875hPa',
    t975: 'temperature_975hPa',
    ws975: 'wind_speed_975hPa',
    wd975: 'wind_direction_975hPa'
  },
  600: {
    st40: 'soil_temperature_10_to_40cm',
    st100: 'soil_temperature_40_to_100cm',
    st200: 'soil_temperature_100_to_200cm',
    sm40: 'soil_moisture_10_to_40cm',
    sm100: 'soil_moisture_40_to_100cm',
    sm200: 'soil_moisture_100_to_200cm'
  },
  500: {
    st10: 'soil_temperature_0_to_10cm',
    sm10: 'soil_moisture_0_to_10cm',
    snowfall: 'snowfall',
    sdepth: 'snow_depth'
  }
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Secret',
  'Content-Type': 'application/json; charset=utf-8'
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, ...extraHeaders }
  });
}

function coordKey(lat, lon) {
  return `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
}

function getLevelForUtcTime(utcHour, utcMinute) {
  if (utcMinute % 2 !== 0) return null;
  const idx = Math.floor(utcMinute / 2);
  if (utcHour === 11 || utcHour === 23) return LOWER_LAYERS[idx] ?? null;
  if (utcHour === 0) return UPPER_LAYERS[idx] ?? null;
  return null;
}

function avgArr(arr) {
  if (!Array.isArray(arr) || !arr.length) return null;
  let sum = 0, cnt = 0;
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] === 'number') { sum += arr[i]; cnt++; }
  }
  return cnt ? Math.round((sum / cnt) * 1000) / 1000 : null;
}

function sumArr(arr) {
  if (!Array.isArray(arr) || !arr.length) return null;
  let sum = 0, cnt = 0;
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] === 'number') { sum += arr[i]; cnt++; }
  }
  return cnt ? Math.round(sum * 100) / 100 : null;
}

function minArr(arr) {
  if (!Array.isArray(arr) || !arr.length) return null;
  let m = Infinity;
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] === 'number' && arr[i] < m) m = arr[i];
  }
  return m === Infinity ? null : Math.round(m * 1000) / 1000;
}

function maxDiff(arrA, arrB) {
  if (!Array.isArray(arrA) || !Array.isArray(arrB)) return null;
  const len = Math.min(arrA.length, arrB.length);
  let m = -Infinity;
  for (let i = 0; i < len; i++) {
    if (typeof arrA[i] === 'number' && typeof arrB[i] === 'number') {
      const d = arrA[i] - arrB[i];
      if (d > m) m = d;
    }
  }
  return m === -Infinity ? null : Math.round(m * 100) / 100;
}

function diffSeries(arrA, arrB) {
  if (!Array.isArray(arrA) || !Array.isArray(arrB)) return [];
  const len = Math.min(arrA.length, arrB.length);
  const out = new Array(len);
  for (let i = 0; i < len; i++) {
    const a = arrA[i], b = arrB[i];
    out[i] = (typeof a === 'number' && typeof b === 'number')
      ? Math.round((a - b) * 100) / 100
      : null;
  }
  return out;
}

function sliceValue(val, hourIdx) {
  if (hourIdx === null) return val;
  if (Array.isArray(val)) return val[hourIdx] ?? null;
  return val;
}

async function gzipString(str) {
  const cs = new CompressionStream('gzip');
  const writer = cs.writable.getWriter();
  writer.write(new TextEncoder().encode(str));
  writer.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function gunzipToJson(blobData) {
  const bytes = blobData instanceof Uint8Array ? blobData : new Uint8Array(blobData);
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const text = await new Response(ds.readable).text();
  return JSON.parse(text);
}

function buildMetricRow(row, hourIdx = null) {
  const s = row.surface || {};
  const l1000 = row.layers?.['1000'] || {};
  const l950 = row.layers?.['950'] || {};
  const l925 = row.layers?.['925'] || {};
  const l900 = row.layers?.['900'] || {};
  const l850 = row.layers?.['850'] || {};
  const l700 = row.layers?.['700'] || {};

  const pick = (obj, key) => sliceValue(obj[key] || [], hourIdx);
  const dT_80_2 = diffSeries(s.t80, s.t2m);
  const dT_80_sfc = diffSeries(s.t80, s.tsfc);
  const dT_950_2 = diffSeries(l950.t, s.t2m);
  const dT_925_2 = diffSeries(l925.t, s.t2m);
  const shear_80_10 = diffSeries(s.ws80, s.ws10);

  return {
    key: row.key,
    lat: row.lat,
    lon: row.lon,
    inversion: {
      tSurface: pick(s, 'tsfc'),
      t2m: pick(s, 't2m'),
      t80m: pick(s, 't80'),
      t1000: pick(l1000, 't'),
      t875: pick(s, 't875'),
      t975: pick(s, 't975'),
      t950: pick(l950, 't'),
      t925: pick(l925, 't'),
      t900: pick(l900, 't'),
      t850: pick(l850, 't'),
      t700: pick(l700, 't'),
      deltaT_80_2: sliceValue(dT_80_2, hourIdx),
      deltaT_80_sfc: sliceValue(dT_80_sfc, hourIdx),
      deltaT_950_2: sliceValue(dT_950_2, hourIdx),
      deltaT_925_2: sliceValue(dT_925_2, hourIdx)
    },
    wind: {
      ws10: pick(s, 'ws10'),
      wd10: pick(s, 'wd10'),
      wg10: pick(s, 'wg10'),
      ws80: pick(s, 'ws80'),
      wd80: pick(s, 'wd80'),
      shear_80_10: sliceValue(shear_80_10, hourIdx),
      ws1000: pick(l1000, 'ws'),
      wd1000: pick(l1000, 'wd'),
      ws875: pick(s, 'ws875'),
      wd875: pick(s, 'wd875'),
      ws975: pick(s, 'ws975'),
      wd975: pick(s, 'wd975'),
      ws950: pick(l950, 'ws'),
      wd950: pick(l950, 'wd'),
      ws925: pick(l925, 'ws'),
      wd925: pick(l925, 'wd'),
      ws900: pick(l900, 'ws'),
      wd900: pick(l900, 'wd'),
      ws850: pick(l850, 'ws'),
      wd850: pick(l850, 'wd')
    },
    dryness: {
      rh2m: pick(s, 'rh2m'),
      td2m: pick(s, 'td2m'),
      tapp: pick(s, 'tapp'),
      vpd: pick(s, 'vpd'),
      et: pick(s, 'et'),
      et0: pick(s, 'et0'),
      vis: pick(s, 'vis')
    },
    pressure: {
      msl: pick(s, 'msl'),
      sp: pick(s, 'sp')
    },
    precipCloud: {
      rain: pick(s, 'rain'),
      showers: pick(s, 'showers'),
      precip: pick(s, 'precip'),
      pop: pick(s, 'pop'),
      snowfall: pick(s, 'snowfall'),
      sdepth: pick(s, 'sdepth'),
      wcode: pick(s, 'wcode'),
      cldt: pick(s, 'cldt'),
      cldl: pick(s, 'cldl'),
      cldm: pick(s, 'cldm'),
      cldh: pick(s, 'cldh')
    },
    soil: {
      st10: pick(s, 'st10'),
      st40: pick(s, 'st40'),
      st100: pick(s, 'st100'),
      st200: pick(s, 'st200'),
      sm10: pick(s, 'sm10'),
      sm40: pick(s, 'sm40'),
      sm100: pick(s, 'sm100'),
      sm200: pick(s, 'sm200')
    }
  };
}

async function fetchLayerFromOpenMeteo(levelHpa) {
  const points = gridData.points;
  const extraMap = EXTRA_VARS_BY_LAYER[levelHpa] || null;
  const baseVars = [
    `wind_speed_${levelHpa}hPa`,
    `wind_direction_${levelHpa}hPa`,
    `geopotential_height_${levelHpa}hPa`,
    `temperature_${levelHpa}hPa`
  ];
  const extraApiNames = extraMap ? Object.values(extraMap) : [];
  const hourlyVars = [...baseVars, ...extraApiNames].join(',');

  const results = [];
  const surfaceRows = extraMap ? [] : null;
  let times = null;

  for (let i = 0; i < points.length; i += CHUNK_SIZE) {
    const chunk = points.slice(i, i + CHUNK_SIZE);
    const lats = chunk.map(p => p[0]).join(',');
    const lons = chunk.map(p => p[1]).join(',');

    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lats}` +
      `&longitude=${lons}` +
      `&hourly=${hourlyVars}` +
      `&models=gfs_seamless` +
      `&forecast_days=1` +
      `&wind_speed_unit=kmh` +
      `&timezone=Asia%2FBangkok`;

    const resp = await fetch(url, {
      headers: { 'User-Agent': 'anyOverlay-CacheWorker/1.5' }
    });

    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Open-Meteo HTTP ${resp.status} for ${levelHpa} hPa chunk ${i}: ${errText.slice(0, 200)}`);
    }

    const json = await resp.json();
    const arr = Array.isArray(json) ? json : [json];

    for (let j = 0; j < arr.length; j++) {
      const item = arr[j];
      if (!times && item.hourly && Array.isArray(item.hourly.time)) {
        times = item.hourly.time;
      }
      const h = item.hourly || {};
      results.push({
        lat: chunk[j][0],
        lon: chunk[j][1],
        ws: h[`wind_speed_${levelHpa}hPa`] || [],
        wd: h[`wind_direction_${levelHpa}hPa`] || [],
        z: h[`geopotential_height_${levelHpa}hPa`] || [],
        t: h[`temperature_${levelHpa}hPa`] || []
      });

      if (extraMap && surfaceRows) {
        const sRow = { lat: chunk[j][0], lon: chunk[j][1] };
        for (const [shortKey, apiKey] of Object.entries(extraMap)) {
          sRow[shortKey] = h[apiKey] || [];
        }
        surfaceRows.push(sRow);
      }
    }
  }

  return {
    levelHpa,
    model: 'gfs_seamless',
    stepDeg: gridData.stepDeg,
    bufferKm: gridData.bufferKm,
    pointCount: results.length,
    updatedAt: new Date().toISOString(),
    times: times || [],
    data: results,
    surfaceRows
  };
}

async function mergeSurfaceDatabankInKV(env, payload) {
  if (!env.CACHE_KV || !Array.isArray(payload.surfaceRows) || !payload.surfaceRows.length) return;
  let bank = null;
  try {
    bank = await env.CACHE_KV.get('surface-databank', 'json');
  } catch (_) {}

  if (!bank || !Array.isArray(bank.data) || bank.data.length !== payload.surfaceRows.length) {
    bank = {
      model: payload.model,
      stepDeg: payload.stepDeg,
      pointCount: payload.surfaceRows.length,
      times: payload.times,
      updatedAt: payload.updatedAt,
      data: payload.surfaceRows.map(r => ({ lat: r.lat, lon: r.lon }))
    };
  } else {
    bank.updatedAt = payload.updatedAt;
    if (payload.times?.length) bank.times = payload.times;
  }

  for (let i = 0; i < payload.surfaceRows.length; i++) {
    Object.assign(bank.data[i], payload.surfaceRows[i]);
  }
  await env.CACHE_KV.put('surface-databank', JSON.stringify(bank));
}

async function mergeLocationMatrixInKV(env, fullPayload) {
  if (!env.CACHE_KV || !Array.isArray(fullPayload.data) || !fullPayload.data.length) return null;
  let matrix = null;
  try {
    matrix = await env.CACHE_KV.get('location-matrix', 'json');
  } catch (_) {}

  if (!matrix || !Array.isArray(matrix.rows) || matrix.rows.length !== gridData.points.length) {
    const byCoord = {};
    const rows = gridData.points.map(([lat, lon], idx) => {
      const key = coordKey(lat, lon);
      byCoord[key] = idx;
      return { lat, lon, key, surface: {}, layers: {} };
    });
    matrix = {
      model: fullPayload.model,
      stepDeg: gridData.stepDeg,
      bufferKm: gridData.bufferKm,
      pointCount: rows.length,
      times: fullPayload.times || [],
      updatedAt: fullPayload.updatedAt,
      byCoord,
      rows
    };
  } else {
    matrix.updatedAt = fullPayload.updatedAt;
    if (fullPayload.times?.length) matrix.times = fullPayload.times;
  }

  const lvlKey = String(fullPayload.levelHpa);
  for (let i = 0; i < fullPayload.data.length; i++) {
    const pt = fullPayload.data[i];
    const row = matrix.rows[i];
    if (!row) continue;
    row.layers[lvlKey] = { ws: pt.ws, wd: pt.wd, z: pt.z, t: pt.t };
    if (fullPayload.surfaceRows && fullPayload.surfaceRows[i]) {
      const { lat: _la, lon: _lo, ...sParams } = fullPayload.surfaceRows[i];
      Object.assign(row.surface, sParams);
    }
  }

  await env.CACHE_KV.put('location-matrix', JSON.stringify(matrix));
  return matrix;
}

async function archiveSnapshotToD1(env, matrix) {
  if (!env.DB || !matrix || !Array.isArray(matrix.rows) || !matrix.rows.length) return 0;

  const obsDate = (matrix.times?.[0] || new Date(Date.now() + 7 * 3600000).toISOString()).slice(0, 10);
  const epochDays = Math.floor(Date.parse(`${obsDate}T00:00:00Z`) / 86400000);
  const slotDay = ((epochDays % RING_DAYS) + RING_DAYS) % RING_DAYS;

  const BATCH_ROWS = 14; // 14 rows * 7 params = 98 bound params (< 100 D1 limit), 556/14 = 40 queries (< 50 Free limit)
  const stmts = [];

  for (let start = 0; start < matrix.rows.length; start += BATCH_ROWS) {
    const chunk = matrix.rows.slice(start, start + BATCH_ROWS);
    const placeholders = [];
    const params = [];

    for (let k = 0; k < chunk.length; k++) {
      const idx = start + k;
      const r = chunk[k];
      const s = r.surface || {};
      const l925 = r.layers?.['925'] || {};

      const summary = {
        updatedAt: matrix.updatedAt,
        rainSum: sumArr(s.rain),
        precipSum: sumArr(s.precip),
        sm10Avg: avgArr(s.sm10),
        sm40Avg: avgArr(s.sm40),
        sm100Avg: avgArr(s.sm100),
        sm200Avg: avgArr(s.sm200),
        invMax80_2: maxDiff(s.t80, s.t2m),
        invMax925_2: maxDiff(l925.t, s.t2m),
        vpdMin: minArr(s.vpd)
      };

      const gz = await gzipString(JSON.stringify({
        times: matrix.times,
        surface: r.surface,
        layers: r.layers
      }));

      placeholders.push('(?, ?, ?, ?, ?, ?, ?)');
      params.push(slotDay, idx, r.lat, r.lon, obsDate, JSON.stringify(summary), gz);
    }

    const sql =
      `INSERT INTO weather_ring (slot_day, point_idx, lat, lon, obs_date, summary_json, hourly_gz) ` +
      `VALUES ${placeholders.join(',')} ` +
      `ON CONFLICT(slot_day, point_idx) DO UPDATE SET ` +
      `obs_date=excluded.obs_date, summary_json=excluded.summary_json, hourly_gz=excluded.hourly_gz`;

    stmts.push(env.DB.prepare(sql).bind(...params));
  }

  await env.DB.batch(stmts);
  return matrix.rows.length;
}

async function updateLayerInKV(env, levelHpa, triggerSource = 'cron') {
  const full = await fetchLayerFromOpenMeteo(levelHpa);
  const { surfaceRows, ...layerPayload } = full;
  layerPayload.triggerSource = triggerSource;

  if (env.CACHE_KV) {
    await env.CACHE_KV.put(`layer-${levelHpa}`, JSON.stringify(layerPayload));
    if (surfaceRows) {
      await mergeSurfaceDatabankInKV(env, full);
    }
    const matrix = await mergeLocationMatrixInKV(env, full);

    // Archive complete snapshot to D1 8-month Ring Buffer after finishing lower batch (700) or upper batch (200)
    if (env.DB && matrix && (levelHpa === 700 || levelHpa === 200)) {
      await archiveSnapshotToD1(env, matrix);
    }

    let statusObj = {};
    try {
      const prev = await env.CACHE_KV.get('meta-status', 'json');
      if (prev && typeof prev === 'object') statusObj = prev;
    } catch (_) {}

    statusObj[String(levelHpa)] = {
      levelHpa,
      pointCount: layerPayload.pointCount,
      updatedAt: layerPayload.updatedAt,
      triggerSource,
      hasSurfacePiggyback: Boolean(surfaceRows),
      extraVarCount: EXTRA_VARS_BY_LAYER[levelHpa] ? Object.keys(EXTRA_VARS_BY_LAYER[levelHpa]).length : 0,
      firstTime: layerPayload.times[0] || null,
      lastTime: layerPayload.times[layerPayload.times.length - 1] || null
    };
    await env.CACHE_KV.put('meta-status', JSON.stringify(statusObj));
  }

  return layerPayload;
}

export default {
  async scheduled(event, env, ctx) {
    const dt = new Date(event.scheduledTime || Date.now());
    const utcHour = dt.getUTCHours();
    const utcMin = dt.getUTCMinutes();
    const levelHpa = getLevelForUtcTime(utcHour, utcMin);

    if (!levelHpa) {
      console.log(`Skipping tick at UTC ${utcHour}:${utcMin} (no mapped layer).`);
      return;
    }

    ctx.waitUntil(
      updateLayerInKV(env, levelHpa, `cron-utc-${String(utcHour).padStart(2, '0')}:${String(utcMin).padStart(2, '0')}`)
        .then(res => console.log(`Updated layer ${res.levelHpa} hPa (${res.pointCount} pts) at ${res.updatedAt}`))
        .catch(err => console.error(`Cron error for ${levelHpa} hPa:`, err))
    );
  },

  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/' || path === '/api/cache/status') {
      const status = env.CACHE_KV ? await env.CACHE_KV.get('meta-status', 'json') : null;
      return jsonResponse({
        service: 'anyOverlay-cache-worker',
        model: 'gfs_seamless',
        supportedLayers: LAYERS,
        ringBufferDays: RING_DAYS,
        grid: {
          stepDeg: gridData.stepDeg,
          bufferKm: gridData.bufferKm,
          totalPoints: gridData.totalPoints,
          bounds: gridData.bounds
        },
        cronScheduleUTC: [
          '0,2,4,6,8,10 11,23 * * *',
          '0,2,4,6,8 0 * * *'
        ],
        cronScheduleICT: 'Lower 6 layers (1000-700): 06:00 & 18:00 | Upper 5 layers (600-200): 07:00',
        endpoints: [
          '/api/cache/status',
          '/api/cache/metrics',
          '/api/cache/metrics?hour=0',
          '/api/cache/metrics?lat=13.75&lon=100.50',
          '/api/history?lat=13.75&lon=100.50&days=30',
          '/api/cache/matrix',
          '/api/cache/point?lat=13.75&lon=100.50',
          '/api/cache/surface',
          '/api/cache/layer/925',
          '/api/cache/all',
          '/api/grid'
        ],
        layers: status || {},
        kvBound: Boolean(env.CACHE_KV),
        d1Bound: Boolean(env.DB)
      });
    }

    if (path === '/api/grid') {
      return jsonResponse(gridData, 200, { 'Cache-Control': 'public, max-age=86400' });
    }

    // 8-Month D1 Ring Buffer History Endpoint (Landslide / Soil Moisture / Inversion trend)
    if (path === '/api/history') {
      if (!env.DB) {
        return jsonResponse({ error: 'D1 DB binding is not configured yet.' }, 501);
      }
      const lat = Number(url.searchParams.get('lat'));
      const lon = Number(url.searchParams.get('lon'));
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        return jsonResponse({ error: 'lat and lon query params are required.' }, 400);
      }
      const days = Math.min(RING_DAYS, Math.max(1, Number(url.searchParams.get('days') || 30)));
      const includeHourly = url.searchParams.get('hourly') === '1';

      let bestIdx = 0, bestD2 = Infinity;
      for (let i = 0; i < gridData.points.length; i++) {
        const p = gridData.points[i];
        const d2 = (p[0] - lat) ** 2 + (p[1] - lon) ** 2;
        if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
      }

      const cols = includeHourly
        ? 'obs_date, summary_json, hourly_gz'
        : 'obs_date, summary_json';
      const { results } = await env.DB.prepare(
        `SELECT ${cols} FROM weather_ring WHERE point_idx = ? ORDER BY obs_date DESC LIMIT ?`
      ).bind(bestIdx, days).all();

      const rows = [];
      for (let i = (results?.length || 0) - 1; i >= 0; i--) {
        const r = results[i];
        const entry = {
          obsDate: r.obs_date,
          summary: JSON.parse(r.summary_json)
        };
        if (includeHourly && r.hourly_gz) {
          entry.hourly = await gunzipToJson(r.hourly_gz);
        }
        rows.push(entry);
      }

      return jsonResponse({
        pointIndex: bestIdx,
        lat: gridData.points[bestIdx][0],
        lon: gridData.points[bestIdx][1],
        ringDays: RING_DAYS,
        count: rows.length,
        rows
      });
    }

    if (path === '/api/cache/metrics' || path === '/api/cache/metric-table') {
      if (!env.CACHE_KV) {
        return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      }
      const matrix = await env.CACHE_KV.get('location-matrix', 'json');
      if (!matrix || !Array.isArray(matrix.rows) || !matrix.rows.length) {
        return jsonResponse({ error: 'Location matrix not cached yet.' }, 404);
      }

      const hourParam = url.searchParams.get('hour');
      let hourIdx = null;
      if (hourParam !== null && hourParam !== '') {
        const parsedHour = Number(hourParam);
        if (!Number.isInteger(parsedHour) || parsedHour < 0 || parsedHour >= (matrix.times?.length || 24)) {
          return jsonResponse({ error: `Invalid hour index. Expected 0..${(matrix.times?.length || 24) - 1}` }, 400);
        }
        hourIdx = parsedHour;
      }

      const latParam = url.searchParams.get('lat');
      const lonParam = url.searchParams.get('lon');
      if (latParam !== null && lonParam !== null) {
        const lat = Number(latParam);
        const lon = Number(lonParam);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
          return jsonResponse({ error: 'lat and lon must be valid numbers.' }, 400);
        }
        const exactKey = coordKey(lat, lon);
        let row = matrix.byCoord?.[exactKey] !== undefined ? matrix.rows[matrix.byCoord[exactKey]] : null;
        if (!row) {
          let best = matrix.rows[0], bestD2 = Infinity;
          for (let i = 0; i < matrix.rows.length; i++) {
            const r = matrix.rows[i];
            const d2 = (r.lat - lat) ** 2 + (r.lon - lon) ** 2;
            if (d2 < bestD2) { bestD2 = d2; best = r; }
          }
          row = best;
        }
        return jsonResponse({
          model: matrix.model,
          stepDeg: matrix.stepDeg,
          updatedAt: matrix.updatedAt,
          hourIndex: hourIdx,
          time: hourIdx !== null ? matrix.times?.[hourIdx] : undefined,
          times: hourIdx === null ? matrix.times : undefined,
          row: buildMetricRow(row, hourIdx)
        }, 200, { 'Cache-Control': 'public, max-age=300' });
      }

      const rows = matrix.rows.map(r => buildMetricRow(r, hourIdx));
      return jsonResponse({
        model: matrix.model,
        stepDeg: matrix.stepDeg,
        bufferKm: matrix.bufferKm,
        pointCount: rows.length,
        updatedAt: matrix.updatedAt,
        hourIndex: hourIdx,
        time: hourIdx !== null ? matrix.times?.[hourIdx] : undefined,
        times: hourIdx === null ? matrix.times : undefined,
        schema: {
          inversion: ['tSurface', 't2m', 't80m', 't1000', 't975', 't875', 't950', 't925', 't900', 't850', 't700', 'deltaT_80_2', 'deltaT_80_sfc', 'deltaT_950_2', 'deltaT_925_2'],
          wind: ['ws10', 'wd10', 'wg10', 'ws80', 'wd80', 'shear_80_10', 'ws1000', 'wd1000', 'ws975', 'wd975', 'ws875', 'wd875', 'ws950', 'wd950', 'ws925', 'wd925', 'ws900', 'wd900', 'ws850', 'wd850'],
          dryness: ['rh2m', 'td2m', 'tapp', 'vpd', 'et', 'et0', 'vis'],
          pressure: ['msl', 'sp'],
          precipCloud: ['rain', 'showers', 'precip', 'pop', 'snowfall', 'sdepth', 'wcode', 'cldt', 'cldl', 'cldm', 'cldh'],
          soil: ['st10', 'st40', 'st100', 'st200', 'sm10', 'sm40', 'sm100', 'sm200']
        },
        rows
      }, 200, { 'Cache-Control': 'public, max-age=300' });
    }

    if (path === '/api/cache/matrix') {
      if (!env.CACHE_KV) return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      const cached = await env.CACHE_KV.get('location-matrix', 'text');
      if (!cached) return jsonResponse({ error: 'Location matrix not cached yet.' }, 404);
      return new Response(cached, { status: 200, headers: { ...CORS_HEADERS, 'Cache-Control': 'public, max-age=300' } });
    }

    if (path === '/api/cache/point') {
      if (!env.CACHE_KV) return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      const lat = Number(url.searchParams.get('lat'));
      const lon = Number(url.searchParams.get('lon'));
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        return jsonResponse({ error: 'lat and lon query params are required.' }, 400);
      }
      const matrix = await env.CACHE_KV.get('location-matrix', 'json');
      if (!matrix || !Array.isArray(matrix.rows) || !matrix.rows.length) {
        return jsonResponse({ error: 'Location matrix not cached yet.' }, 404);
      }
      const exactKey = coordKey(lat, lon);
      let row = matrix.byCoord?.[exactKey] !== undefined ? matrix.rows[matrix.byCoord[exactKey]] : null;
      if (!row) {
        let best = matrix.rows[0], bestD2 = Infinity;
        for (let i = 0; i < matrix.rows.length; i++) {
          const r = matrix.rows[i];
          const d2 = (r.lat - lat) ** 2 + (r.lon - lon) ** 2;
          if (d2 < bestD2) { bestD2 = d2; best = r; }
        }
        row = best;
      }
      return jsonResponse({ model: matrix.model, stepDeg: matrix.stepDeg, updatedAt: matrix.updatedAt, times: matrix.times, point: row });
    }

    if (path === '/api/cache/surface') {
      if (!env.CACHE_KV) return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      const cached = await env.CACHE_KV.get('surface-databank', 'text');
      if (!cached) return jsonResponse({ error: 'Surface databank not cached yet.' }, 404);
      return new Response(cached, { status: 200, headers: { ...CORS_HEADERS, 'Cache-Control': 'public, max-age=300' } });
    }

    const layerMatch = path.match(/^\/api\/cache\/layer\/(\d+)$/);
    if (layerMatch) {
      const level = Number(layerMatch[1]);
      if (!LAYERS.includes(level)) {
        return jsonResponse({ error: `Unsupported level ${level}. Allowed: ${LAYERS.join(', ')}` }, 400);
      }
      if (!env.CACHE_KV) return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      const cached = await env.CACHE_KV.get(`layer-${level}`, 'text');
      if (!cached) return jsonResponse({ error: `Layer ${level} hPa not cached yet.` }, 404);
      return new Response(cached, { status: 200, headers: { ...CORS_HEADERS, 'Cache-Control': 'public, max-age=300' } });
    }

    if (path === '/api/cache/all') {
      if (!env.CACHE_KV) return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      const out = {};
      await Promise.all(
        LAYERS.map(async lvl => {
          const raw = await env.CACHE_KV.get(`layer-${lvl}`, 'json');
          if (raw) out[lvl] = raw;
        })
      );
      const surface = await env.CACHE_KV.get('surface-databank', 'json');
      return jsonResponse({ grid: { stepDeg: gridData.stepDeg, totalPoints: gridData.totalPoints }, layers: out, surface: surface || null });
    }

    if (path === '/api/admin/trigger') {
      if (env.ADMIN_SECRET) {
        const provided = request.headers.get('X-Admin-Secret') || url.searchParams.get('secret');
        if (provided !== env.ADMIN_SECRET) return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const levelParam = Number(url.searchParams.get('level') || 900);
      if (!LAYERS.includes(levelParam)) {
        return jsonResponse({ error: `Invalid level. Allowed: ${LAYERS.join(', ')}` }, 400);
      }
      const payload = await updateLayerInKV(env, levelParam, 'manual-http');
      return jsonResponse({ ok: true, levelHpa: payload.levelHpa, pointCount: payload.pointCount, updatedAt: payload.updatedAt });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  }
};