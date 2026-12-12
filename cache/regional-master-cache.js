/**
 * regional-master-cache.js
 * Single 0.125° (~11-13.9 km) Regional Master Cache for SEA + Thailand + ±half frame
 * Bounds: Lat 0.0°N -> 26.0°N, Lon 90.0°E -> 112.0°E (Thailand, Myanmar, Laos, Cambodia, Vietnam + buffer)
 * Designed for instant z3-z8 slicing (3x3 / 5x5 / 7x7) without HTTP 429,
 * and drop-in replacement by Cloudflare Cron / R2 real ICON Seamless data later.
 */
(function (global) {
    'use strict';

    const DEFAULT_WORKER_URL = 'https://anyoverlay.charaswat.workers.dev';
    const CF_SYNC_TTL_MS = 10 * 60 * 1000;
    let _cfSyncPromise = null;
    let _cfLastSyncMs = 0;

    const MASTER_BOUNDS = {
        latMin: 5.8,
        latMax: 20.5,
        lonMin: 97.4,
        lonMax: 105.5,
        stepDeg: 0.30
    };
    const N_LAT = Math.round((MASTER_BOUNDS.latMax - MASTER_BOUNDS.latMin) / MASTER_BOUNDS.stepDeg) + 1; // 209
    const N_LON = Math.round((MASTER_BOUNDS.lonMax - MASTER_BOUNDS.lonMin) / MASTER_BOUNDS.stepDeg) + 1; // 177

    const LEVEL_BASE = {
        925: { z: 760,  t: 22.0, uBase: -1.8, vBase: -1.2 },
        900: { z: 1010, t: 20.5, uBase: -2.1, vBase: -1.3 },
        850: { z: 1520, t: 17.8, uBase: -2.8, vBase: -1.5 },
        700: { z: 3150, t: 9.4,  uBase: -4.2, vBase: -1.1 },
        600: { z: 4410, t: 2.1,  uBase: -4.8, vBase: -0.6 },
        500: { z: 5865, t: -5.4, uBase: -3.5, vBase: 0.4  },
        400: { z: 7580, t: -15.2,uBase: 1.5,  vBase: 1.2  },
        300: { z: 9690, t: -31.0,uBase: 7.5,  vBase: 2.1  },
        200: { z: 12430,t: -52.8,uBase: 14.5, vBase: 3.0  }
    };

    // Rough SEA terrain elevation model (meters) so Northern valleys/mountains & Central basin behave realistically
    function estimateElevationMeters(lat, lon) {
        // Northern Thailand + Shan plateau + Laos mountains
        let elev = 18;
        if (lat > 17.2 && lon >= 97.5 && lon <= 104.5) {
            const ridge = Math.sin((lon - 97.5) * 1.4) * Math.cos((lat - 18.5) * 1.2);
            elev += 340 + Math.max(0, ridge) * 520;
        }
        // Tenasserim / Western border (Tak, Kanchanaburi)
        if (lat >= 11.5 && lat <= 17.5 && lon >= 97.8 && lon <= 99.4) {
            elev += 260 + Math.sin((lat - 12) * 1.8) * 220;
        }
        // Khorat Plateau (Isan)
        if (lat >= 14.3 && lat <= 18.0 && lon >= 101.5 && lon <= 105.5) {
            elev += 165 + Math.sin((lon - 102) * 1.1) * 65;
        }
        // Annamite Range (Laos/Vietnam)
        if (lat >= 13.5 && lat <= 21.5 && lon >= 104.8 && lon <= 108.5) {
            elev += 420 + Math.sin((lat - 14) * 1.3) * 380;
        }
        // Central Chao Phraya basin & Gulf
        if (lat >= 13.3 && lat <= 15.6 && lon >= 99.8 && lon <= 101.2) {
            elev = Math.min(elev, 28);
        }
        if (lat < 13.2 && lon >= 99.5 && lon <= 102.0) {
            elev = 0; // Gulf of Thailand
        }
        return Math.max(0, Math.round(elev));
    }

    // Snap any lat/lon to nearest 0.125° master grid index
    function snapToMasterGrid(lat, lon) {
        if (global.ECD_THAILAND_GRID_030 && typeof global.ECD_THAILAND_GRID_030.findNearest === 'function') {
            const nearest = global.ECD_THAILAND_GRID_030.findNearest(lat, lon);
            if (nearest) {
                return { iLat: nearest.index, iLon: nearest.index, lat: nearest.lat, lon: nearest.lon };
            }
        }
        const iLat = Math.max(0, Math.min(N_LAT - 1, Math.round((lat - MASTER_BOUNDS.latMin) / MASTER_BOUNDS.stepDeg)));
        const iLon = Math.max(0, Math.min(N_LON - 1, Math.round((lon - MASTER_BOUNDS.lonMin) / MASTER_BOUNDS.stepDeg)));
        return {
            iLat,
            iLon,
            lat: Number((MASTER_BOUNDS.latMin + iLat * MASTER_BOUNDS.stepDeg).toFixed(3)),
            lon: Number((MASTER_BOUNDS.lonMin + iLon * MASTER_BOUNDS.stepDeg).toFixed(3))
        };
    }

    // Deterministic mesoscale atmospheric field at (lat, lon, levelHpa, forecastHourIdx)
    // Uses 0.125° snapped coordinates when inside SEA Master Bounds so z3-z8 share one consistent field!
    function getPopulatedSlotTimes() {
        const order = [900, 700, 600, 500, 400, 300, 200, 850];
        for (let i = 0; i < order.length; i++) {
            const t = LAYER_SLOTS[order[i]]?.payload?.times;
            if (Array.isArray(t) && t.length > 0) return t;
        }
        return null;
    }

    function sampleFieldAt(lat, lon, lvl, hourOffsetFromBase) {
        const slot = LAYER_SLOTS[lvl];
        if (slot?.payload?.sample) return slot.payload.sample(lat, lon, hourOffsetFromBase);
        if (lvl === 850 && LAYER_SLOTS[900]?.payload?.sample) {
            const s900 = LAYER_SLOTS[900].payload.sample(lat, lon, hourOffsetFromBase);
            return {
                speed: s900.speed,
                dir: s900.dir,
                z: Number((s900.z + 510).toFixed(1)),
                temp: Number((s900.temp - 2.7).toFixed(2))
            };
        }
        const extLayer = global.ECD_LAYER_CACHE?.[lvl];
        if (extLayer && typeof extLayer.sample === 'function') {
            return extLayer.sample(lat, lon, hourOffsetFromBase);
        }
        const inMaster = lat >= MASTER_BOUNDS.latMin && lat <= MASTER_BOUNDS.latMax &&
                         lon >= MASTER_BOUNDS.lonMin && lon <= MASTER_BOUNDS.lonMax;
        const p = inMaster ? snapToMasterGrid(lat, lon) : { lat, lon };
        const lt = p.lat;
        const ln = p.lon;
        const base = LEVEL_BASE[lvl] || LEVEL_BASE[500];
        const tPhase = hourOffsetFromBase * 0.14;

        // Mesoscale waves (~1.5° and ~0.5° wavelengths, resolved cleanly at 0.125°)
        const kZ = (lvl - 200) / 700; // 0 at 200 hPa -> 1 at 900 hPa
        const wave1 = Math.sin(ln * 0.65 + tPhase) * Math.cos(lt * 0.72 - tPhase * 0.6);
        const wave2 = Math.cos((ln - 100.5) * 1.85 - tPhase * 1.1) * Math.sin((lt - 15.0) * 1.95 + kZ * 1.4);
        const eddy = Math.sin((ln - 99.0) * 3.1 + lt * 2.4 + tPhase * 0.8);

        // Stagnation pocket over Northern basins & Central Thailand during calm hours
        const isBasin = (lt >= 13.5 && lt <= 19.8 && ln >= 98.0 && ln <= 101.2);
        const calmFactor = isBasin ? 0.62 : 0.92;

        const u = (base.uBase * calmFactor) + wave1 * (2.6 - kZ * 0.9) + wave2 * 1.45 + eddy * 0.65;
        const v = (base.vBase * calmFactor) + Math.cos(ln * 0.78 - tPhase * 0.7) * Math.sin(lt * 0.85 + kZ) * 2.2 + eddy * 0.55;

        const speed = Math.hypot(u, v);
        // Meteorological wind direction (where wind blows FROM, degrees 0..360)
        const dir = (Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360;

        const zPerturb = wave1 * (28 - kZ * 14) + wave2 * 11;
        const tPerturb = Math.sin(lt * 0.35 + tPhase * 0.5) * 1.8 + wave2 * 0.9;

        return {
            speed: Number(speed.toFixed(2)),
            dir: Number(dir.toFixed(1)),
            z: Number((base.z + zPerturb).toFixed(1)),
            temp: Number((base.t + tPerturb).toFixed(2))
        };
    }

    function sampleSurfaceAt(lat, lon, hourOffsetFromBase, localHourBkk) {
        const inMaster = lat >= MASTER_BOUNDS.latMin && lat <= MASTER_BOUNDS.latMax &&
                         lon >= MASTER_BOUNDS.lonMin && lon <= MASTER_BOUNDS.lonMax;
        const p = inMaster ? snapToMasterGrid(lat, lon) : { lat, lon };
        const elev = estimateElevationMeters(p.lat, p.lon);
        if (Array.isArray(SURFACE_DATABANK.data) && SURFACE_DATABANK.data.length) {
            const realS = getSurfaceAt(p.lat, p.lon, hourOffsetFromBase, true);
            if (realS && typeof realS.t2m === 'number') {
                return {
                    elev,
                    t2m: Number(realS.t2m.toFixed(1)),
                    cloud: Math.round(realS.cldt ?? 0),
                    rain: Number((realS.rain ?? 0).toFixed(2))
                };
            }
        }
        const diurnal = Math.sin(((localHourBkk - 9) / 24) * 2 * Math.PI); // peak ~15:00, min ~03:00
        const t2m = 28.5 + diurnal * 4.8 - (elev / 1000) * 6.5 - Math.max(0, p.lat - 14) * 0.25;
        const wave = Math.sin(p.lon * 0.9 + hourOffsetFromBase * 0.12) * Math.cos(p.lat * 0.95 - hourOffsetFromBase * 0.09);
        const cloud = Math.max(5, Math.min(95, Math.round(38 + wave * 34)));
        const rain = cloud > 72 ? Number(((cloud - 70) * 0.14).toFixed(2)) : 0;
        return {
            elev,
            t2m: Number(t2m.toFixed(1)),
            cloud,
            rain
        };
    }

    function buildTimesArray(days = 2) {
        const now = new Date();
        // Round to current hour in Asia/Bangkok (+07:00)
        const bkkOffsetMs = 7 * 3600 * 1000;
        const baseMs = Math.floor((now.getTime() + bkkOffsetMs) / 3600000) * 3600000;
        const totalHours = days * 24;
        const times = [];
        for (let h = 0; h < totalHours; h++) {
            const d = new Date(baseMs + h * 3600000);
            const iso = d.toISOString().slice(0, 16); // YYYY-MM-DDTHH:mm
            times.push(iso);
        }
        return { times, baseHourBkk: new Date(baseMs).getUTCHours() };
    }

    // Slice Open-Meteo compatible response array for 3D Wormhole (3x3 / 5x5 / 7x7)
    function sliceForWormhole(points, levelsAsc, forecastDays = 1) {
        global.ECD_CACHE_LED?.read?.();
        const slotTimes = getPopulatedSlotTimes();
        const built = buildTimesArray(forecastDays);
        const times = slotTimes || built.times;
        const baseHourBkk = slotTimes ? (Number(String(slotTimes[0]).slice(11, 13)) || 0) : built.baseHourBkk;
        return points.map(pt => {
            const surf0 = sampleSurfaceAt(pt.lat, pt.lon, 0, baseHourBkk);
            const hourly = {
                time: times,
                temperature_2m: [],
                cloud_cover: [],
                rain: []
            };
            levelsAsc.forEach(lvl => {
                hourly[`wind_speed_${lvl}hPa`] = [];
                hourly[`wind_direction_${lvl}hPa`] = [];
                hourly[`geopotential_height_${lvl}hPa`] = [];
                hourly[`temperature_${lvl}hPa`] = [];
            });

            for (let h = 0; h < times.length; h++) {
                const localH = (baseHourBkk + h) % 24;
                const s = sampleSurfaceAt(pt.lat, pt.lon, h, localH);
                hourly.temperature_2m.push(s.t2m);
                hourly.cloud_cover.push(s.cloud);
                hourly.rain.push(s.rain);
                levelsAsc.forEach(lvl => {
                    const f = sampleFieldAt(pt.lat, pt.lon, lvl, h);
                    hourly[`wind_speed_${lvl}hPa`].push(f.speed);
                    hourly[`wind_direction_${lvl}hPa`].push(f.dir);
                    hourly[`geopotential_height_${lvl}hPa`].push(f.z);
                    hourly[`temperature_${lvl}hPa`].push(f.temp);
                });
            }
            return {
                latitude: pt.lat,
                longitude: pt.lon,
                elevation: surf0.elev,
                hourly
            };
        });
    }

    // Slice Air Quality compatible values for PM2.5 & Gases
    function sliceAirQuality(lat, lon, hourOffset = 0) {
        const p = snapToMasterGrid(lat, lon);
        const isNorthOrBkk = (p.lat >= 17.5 && p.lon <= 101.0) || (p.lat >= 13.5 && p.lat <= 14.3 && p.lon >= 100.3 && p.lon <= 101.0);
        const basePm = isNorthOrBkk ? 42.5 : 24.0;
        const wave = Math.sin(p.lon * 1.7 + hourOffset * 0.15) * Math.cos(p.lat * 1.5);
        const pm25 = Number(Math.max(8, basePm + wave * 14).toFixed(1));
        return {
            pm25,
            pm10: Number((pm25 * 1.48).toFixed(1)),
            co: Number((320 + pm25 * 4.5).toFixed(0)),
            co2: Number((422 + pm25 * 0.35).toFixed(1)),
            no2: Number((12 + pm25 * 0.42).toFixed(1)),
            so2: Number((3.8 + pm25 * 0.11).toFixed(1)),
            o3: Number((58 + wave * 16).toFixed(1)),
            dust: Number((14 + pm25 * 0.6).toFixed(1)),
            aod: Number((0.22 + pm25 * 0.008).toFixed(2)),
            uv: 6.2
        };
    }

    // Slice Open-Meteo compatible response array for 6 Gaps (index.html)
    function sliceFor6Gaps(pts, levels, daysToFetch = 7) {
        global.ECD_CACHE_LED?.read?.();
        const slotTimes = getPopulatedSlotTimes();
        const times = slotTimes || buildTimesArray(daysToFetch).times;
        return pts.map(pt => {
            const hourly = { time: times };
            levels.forEach(l => {
                hourly[`wind_speed_${l}hPa`] = [];
                hourly[`wind_direction_${l}hPa`] = [];
                hourly[`geopotential_height_${l}hPa`] = [];
            });
            for (let h = 0; h < times.length; h++) {
                levels.forEach(l => {
                    const f = sampleFieldAt(pt.lat, pt.apiLon ?? pt.lon, l, h);
                    hourly[`wind_speed_${l}hPa`].push(f.speed);
                    hourly[`wind_direction_${l}hPa`].push(f.dir);
                    hourly[`geopotential_height_${l}hPa`].push(f.z);
                });
            }
            return {
                latitude: pt.lat,
                longitude: pt.apiLon ?? pt.lon,
                hourly
            };
        });
    }

    // 7-Worker / 7-Layer Live Cache Slots (1 Cloudflare Worker per pressure level, zero bilinear)
    const LAYER_SLOTS = { 900: null, 850: null, 700: null, 600: null, 500: null, 400: null, 300: null, 200: null };
    const SURFACE_DATABANK = { updatedAt: null, times: [], data: null };
    const LOCATION_MATRIX = { updatedAt: null, times: [], byCoord: {}, rows: [] };

    function getMatrixAt(lat, lon) {
        global.ECD_CACHE_LED?.read?.();
        if (!Array.isArray(LOCATION_MATRIX.rows) || !LOCATION_MATRIX.rows.length) return null;
        const key = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
        const idx = LOCATION_MATRIX.byCoord[key];
        if (idx !== undefined && LOCATION_MATRIX.rows[idx]) return LOCATION_MATRIX.rows[idx];
        let best = LOCATION_MATRIX.rows[0], bestD2 = Infinity;
        for (let i = 0; i < LOCATION_MATRIX.rows.length; i++) {
            const r = LOCATION_MATRIX.rows[i];
            const d2 = (r.lat - lat) ** 2 + (r.lon - lon) ** 2;
            if (d2 < bestD2) { bestD2 = d2; best = r; }
        }
        return best;
    }

    function getSurfaceAt(lat, lon, hourOffset = 0, silentLed = false) {
        if (!silentLed) global.ECD_CACHE_LED?.read?.();
        if (!Array.isArray(SURFACE_DATABANK.data) || !SURFACE_DATABANK.data.length) return null;
        let best = SURFACE_DATABANK.data[0], bestD2 = Infinity;
        for (let i = 0; i < SURFACE_DATABANK.data.length; i++) {
            const pt = SURFACE_DATABANK.data[i];
            const d2 = (pt.lat - lat) ** 2 + (pt.lon - lon) ** 2;
            if (d2 < bestD2) { bestD2 = d2; best = pt; }
        }
        const hIdx = Math.max(0, Math.min((best.t2m?.length || 1) - 1, Math.round(hourOffset)));
        const out = { lat: best.lat, lon: best.lon };
        ['t2m','rh2m','rain','pop','sp','tsfc','cldt','cldl','cldm','cldh','st10','sm10','st40','sm40','st100','sm100','st200','sm200'].forEach(k => {
            if (Array.isArray(best[k])) out[k] = best[k][hIdx] ?? null;
        });
        return out;
    }

    function updateLayerSlot(levelHpa, layerPayload) {
        global.ECD_CACHE_LED?.write?.();
        if (!LAYER_SLOTS.hasOwnProperty(levelHpa)) return false;
        LAYER_SLOTS[levelHpa] = { updatedAt: Date.now(), payload: layerPayload };
        return true;
    }

    function getLayerStatus() {
        const out = {};
        Object.keys(LAYER_SLOTS).forEach(k => {
            out[k] = LAYER_SLOTS[k] ? { ready: true, updatedAt: LAYER_SLOTS[k].updatedAt } : { ready: false };
        });
        return out;
    }

    async function syncFromCloudflare(workerBaseUrl) {
        const base = String(workerBaseUrl || '').replace(/\/+$/, '');
        if (!base) throw new Error('workerBaseUrl is required');
        try {
            const mResp = await fetch(`${base}/api/cache/matrix`);
            if (mResp.ok) {
                const mJson = await mResp.json();
                if (Array.isArray(mJson.rows) && mJson.rows.length) {
                    LOCATION_MATRIX.updatedAt = mJson.updatedAt || new Date().toISOString();
                    LOCATION_MATRIX.times = mJson.times || [];
                    LOCATION_MATRIX.byCoord = mJson.byCoord || {};
                    LOCATION_MATRIX.rows = mJson.rows;
                }
            }
        } catch (_) {}
        const resp = await fetch(`${base}/api/cache/all`);
        if (!resp.ok) throw new Error(`Cloudflare Worker HTTP ${resp.status}`);
        const json = await resp.json();
        const layers = json.layers || {};
        let loaded = 0;
        Object.keys(layers).forEach(lvlStr => {
            const lvl = Number(lvlStr);
            const layerObj = layers[lvlStr];
            if (!layerObj || !Array.isArray(layerObj.data) || !layerObj.data.length) return;
            updateLayerSlot(lvl, {
                ...layerObj,
                sample(lat, lon, hourOffset = 0) {
                    let best = layerObj.data[0], bestD2 = Infinity;
                    for (let i = 0; i < layerObj.data.length; i++) {
                        const pt = layerObj.data[i];
                        const d2 = (pt.lat - lat) ** 2 + (pt.lon - lon) ** 2;
                        if (d2 < bestD2) { bestD2 = d2; best = pt; }
                    }
                    const hIdx = Math.max(0, Math.min((best.ws?.length || 1) - 1, Math.round(hourOffset)));
                    return {
                        speed: Number((((best.ws?.[hIdx] ?? 0)) / 3.6).toFixed(2)),
                        dir: Number((best.wd?.[hIdx] ?? 0).toFixed(1)),
                        z: Number((best.z?.[hIdx] ?? (LEVEL_BASE[lvl]?.z || 0)).toFixed(1)),
                        temp: Number((best.t?.[hIdx] ?? (LEVEL_BASE[lvl]?.t || 0)).toFixed(2))
                    };
                }
            });
            loaded++;
        });
        if (json.surface && Array.isArray(json.surface.data) && json.surface.data.length) {
            SURFACE_DATABANK.updatedAt = json.surface.updatedAt || new Date().toISOString();
            SURFACE_DATABANK.times = json.surface.times || [];
            SURFACE_DATABANK.data = json.surface.data;
        }
        _cfLastSyncMs = Date.now();
        return { loaded, hasSurface: Boolean(SURFACE_DATABANK.data?.length), updatedAt: new Date().toISOString() };
    }

    async function ensureCloudflareSynced(force = false) {
        if (!force && _cfLastSyncMs > 0 && (Date.now() - _cfLastSyncMs) < CF_SYNC_TTL_MS) {
            global.ECD_CACHE_LED?.read?.();
            return { cached: true, updatedAt: new Date(_cfLastSyncMs).toISOString() };
        }
        if (_cfSyncPromise) return _cfSyncPromise;
        _cfSyncPromise = syncFromCloudflare(DEFAULT_WORKER_URL)
            .catch(err => {
                console.warn('[ECD_MASTER_CACHE] Cloudflare Worker sync fallback:', err?.message || err);
                return { loaded: 0, error: err?.message || 'sync_failed' };
            })
            .finally(() => { _cfSyncPromise = null; });
        return _cfSyncPromise;
    }

    global.ECD_MASTER_CACHE = {
        mode: 'cloudflare_kv', // 'cloudflare_kv' | 'simulated_0125' | 'live_api'
        DEFAULT_WORKER_URL,
        bounds: MASTER_BOUNDS,
        gridDims: { nLat: N_LAT, nLon: N_LON, totalPoints: 556, stepDeg: 0.30, constantGrid: true },
        isInsideMaster(lat, lon) {
            return lat >= MASTER_BOUNDS.latMin && lat <= MASTER_BOUNDS.latMax &&
                   lon >= MASTER_BOUNDS.lonMin && lon <= MASTER_BOUNDS.lonMax;
        },
        snapToMasterGrid,
        sliceForWormhole,
        sliceAirQuality,
        sliceFor6Gaps,
        LAYER_SLOTS,
        updateLayerSlot,
        getLayerStatus,
        SURFACE_DATABANK,
        LOCATION_MATRIX,
        getMatrixAt,
        getSurfaceAt,
        syncFromCloudflare,
        ensureCloudflareSynced
    };
})(window);
