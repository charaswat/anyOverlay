/**
 * anyOverlay Cloudflare Cache Worker (1 Cron Controller + Location-Indexed Unified Matrix)
 * - 1 Cron Trigger: "0,2,4,6,8,10,12 11,23 * * *" (UTC 23:00-23:12 = 06:00-06:12 ICT, UTC 11:00-11:12 = 18:00-18:12 ICT)
 * - Fetches 1 pressure level per 2-minute tick: 900 -> 700 -> 600 -> 500 -> 400 -> 300 -> 200 hPa
 * - Uses 556-point Thailand + 10 km Buffer Grid (0.30 deg), split into 3 safe GET chunks (~190 pts/chunk)
 * - Piggybacks 18 surface/cloud/soil variables across 900, 700, 600 hPa ticks (<= 10 vars/tick = 1.0x quota, 0 extra calls)
 * - Builds and stores a unified `location-matrix` indexed by "lat,lon" with all 7 wind layers + 18 surface/soil params per point
 */
import gridData from './thailand-grid-030.json';

const LAYERS = [900, 700, 600, 500, 400, 300, 200];
const CHUNK_SIZE = 190; // 556 pts -> 3 chunks (190 + 190 + 176), keeps GET URL well under 4 KB

const EXTRA_VARS_BY_LAYER = {
  900: {
    t2m: 'temperature_2m',
    rh2m: 'relative_humidity_2m',
    rain: 'rain',
    pop: 'precipitation_probability',
    sp: 'surface_pressure',
    tsfc: 'surface_temperature'
  },
  700: {
    cldt: 'cloud_cover',
    cldl: 'cloud_cover_low',
    cldm: 'cloud_cover_mid',
    cldh: 'cloud_cover_high',
    st10: 'soil_temperature_0_to_10cm',
    sm10: 'soil_moisture_0_to_10cm'
  },
  600: {
    st40: 'soil_temperature_10_to_40cm',
    st100: 'soil_temperature_40_to_100cm',
    st200: 'soil_temperature_100_to_200cm',
    sm40: 'soil_moisture_10_to_40cm',
    sm100: 'soil_moisture_40_to_100cm',
    sm200: 'soil_moisture_100_to_200cm'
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

function getLevelForUtcMinute(utcMinute) {
  const idx = Math.floor(utcMinute / 2);
  if (idx >= 0 && idx < LAYERS.length && utcMinute % 2 === 0) {
    return LAYERS[idx];
  }
  return null;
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
      headers: { 'User-Agent': 'anyOverlay-CacheWorker/1.2' }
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
  if (!env.CACHE_KV || !Array.isArray(fullPayload.data) || !fullPayload.data.length) return;
  let matrix = null;
  try {
    matrix = await env.CACHE_KV.get('location-matrix', 'json');
  } catch (_) {}

  if (!matrix || !Array.isArray(matrix.rows) || matrix.rows.length !== gridData.points.length) {
    const byCoord = {};
    const rows = gridData.points.map(([lat, lon], idx) => {
      const key = coordKey(lat, lon);
      byCoord[key] = idx;
      return {
        lat,
        lon,
        key,
        surface: {},
        layers: {}
      };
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
    row.layers[lvlKey] = {
      ws: pt.ws,
      wd: pt.wd,
      z: pt.z,
      t: pt.t
    };
    if (fullPayload.surfaceRows && fullPayload.surfaceRows[i]) {
      const { lat: _la, lon: _lo, ...sParams } = fullPayload.surfaceRows[i];
      Object.assign(row.surface, sParams);
    }
  }

  await env.CACHE_KV.put('location-matrix', JSON.stringify(matrix));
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
    await mergeLocationMatrixInKV(env, full);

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
    const utcMin = dt.getUTCMinutes();
    const levelHpa = getLevelForUtcMinute(utcMin);

    if (!levelHpa) {
      console.log(`Skipping tick at UTC minute ${utcMin} (no mapped layer).`);
      return;
    }

    ctx.waitUntil(
      updateLayerInKV(env, levelHpa, `cron-utc-${String(dt.getUTCHours()).padStart(2, '0')}:${String(utcMin).padStart(2, '0')}`)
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
        grid: {
          stepDeg: gridData.stepDeg,
          bufferKm: gridData.bufferKm,
          totalPoints: gridData.totalPoints,
          bounds: gridData.bounds
        },
        cronScheduleUTC: '0,2,4,6,8,10,12 11,23 * * *',
        cronScheduleICT: '06:00-06:12 & 18:00-18:12 (2-min stagger, 1 layer/tick)',
        layers: status || {},
        kvBound: Boolean(env.CACHE_KV)
      });
    }

    if (path === '/api/grid') {
      return jsonResponse(gridData, 200, { 'Cache-Control': 'public, max-age=86400' });
    }

    if (path === '/api/cache/matrix') {
      if (!env.CACHE_KV) {
        return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      }
      const cached = await env.CACHE_KV.get('location-matrix', 'text');
      if (!cached) {
        return jsonResponse({ error: 'Location matrix not cached yet.' }, 404);
      }
      return new Response(cached, {
        status: 200,
        headers: { ...CORS_HEADERS, 'Cache-Control': 'public, max-age=300' }
      });
    }

    if (path === '/api/cache/point') {
      if (!env.CACHE_KV) {
        return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      }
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
      return jsonResponse({
        model: matrix.model,
        stepDeg: matrix.stepDeg,
        updatedAt: matrix.updatedAt,
        times: matrix.times,
        point: row
      });
    }

    if (path === '/api/cache/surface') {
      if (!env.CACHE_KV) {
        return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      }
      const cached = await env.CACHE_KV.get('surface-databank', 'text');
      if (!cached) {
        return jsonResponse({ error: 'Surface databank not cached yet.' }, 404);
      }
      return new Response(cached, {
        status: 200,
        headers: { ...CORS_HEADERS, 'Cache-Control': 'public, max-age=300' }
      });
    }

    const layerMatch = path.match(/^\/api\/cache\/layer\/(\d+)$/);
    if (layerMatch) {
      const level = Number(layerMatch[1]);
      if (!LAYERS.includes(level)) {
        return jsonResponse({ error: `Unsupported level ${level}. Allowed: ${LAYERS.join(', ')}` }, 400);
      }
      if (!env.CACHE_KV) {
        return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      }
      const cached = await env.CACHE_KV.get(`layer-${level}`, 'text');
      if (!cached) {
        return jsonResponse({ error: `Layer ${level} hPa not cached yet.` }, 404);
      }
      return new Response(cached, {
        status: 200,
        headers: { ...CORS_HEADERS, 'Cache-Control': 'public, max-age=300' }
      });
    }

    if (path === '/api/cache/all') {
      if (!env.CACHE_KV) {
        return jsonResponse({ error: 'CACHE_KV binding is not configured.' }, 500);
      }
      const out = {};
      await Promise.all(
        LAYERS.map(async lvl => {
          const raw = await env.CACHE_KV.get(`layer-${lvl}`, 'json');
          if (raw) out[lvl] = raw;
        })
      );
      const surface = await env.CACHE_KV.get('surface-databank', 'json');
      return jsonResponse({
        grid: { stepDeg: gridData.stepDeg, totalPoints: gridData.totalPoints },
        layers: out,
        surface: surface || null
      });
    }

    if (path === '/api/admin/trigger') {
      if (env.ADMIN_SECRET) {
        const provided = request.headers.get('X-Admin-Secret') || url.searchParams.get('secret');
        if (provided !== env.ADMIN_SECRET) {
          return jsonResponse({ error: 'Unauthorized' }, 401);
        }
      }
      const levelParam = Number(url.searchParams.get('level') || 900);
      if (!LAYERS.includes(levelParam)) {
        return jsonResponse({ error: `Invalid level. Allowed: ${LAYERS.join(', ')}` }, 400);
      }
      const payload = await updateLayerInKV(env, levelParam, 'manual-http');
      return jsonResponse({
        ok: true,
        levelHpa: payload.levelHpa,
        pointCount: payload.pointCount,
        updatedAt: payload.updatedAt
      });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  }
};
