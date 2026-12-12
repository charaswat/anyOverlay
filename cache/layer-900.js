/**
 * cache/layer-900.js — Worker 1/7 (ปากหลุมล่าง (900/850 hPa))
 * Constant Grid: 0.30 deg (Thailand + 10km Buffer, 556 pts) | Bounds: 5.8°N-20.5°N, 97.4°E-105.5°E
 * Each Cloudflare Worker updates ONLY its own layer-900.js (or R2 key).
 */
(function (global) {
    'use strict';
    const BOUNDS = { latMin: 5.8, latMax: 20.5, lonMin: 97.4, lonMax: 105.5, stepDeg: 0.30, totalPoints: 556 };
    const N_LAT = 50;
    const N_LON = 28;

    function snap(lat, lon, customStepDeg = null) {
        if (Number.isFinite(customStepDeg) && customStepDeg > 0) {
            return {
                lat: Number((Math.round(lat / customStepDeg) * customStepDeg).toFixed(4)),
                lon: Number((Math.round(lon / customStepDeg) * customStepDeg).toFixed(4))
            };
        }
        if (global.ECD_THAILAND_GRID_030 && typeof global.ECD_THAILAND_GRID_030.findNearest === 'function') {
            const nearest = global.ECD_THAILAND_GRID_030.findNearest(lat, lon);
            if (nearest) return { lat: nearest.lat, lon: nearest.lon };
        }
        const iLat = Math.max(0, Math.min(N_LAT - 1, Math.round((lat - BOUNDS.latMin) / BOUNDS.stepDeg)));
        const iLon = Math.max(0, Math.min(N_LON - 1, Math.round((lon - BOUNDS.lonMin) / BOUNDS.stepDeg)));
        return {
            lat: Number((BOUNDS.latMin + iLat * BOUNDS.stepDeg).toFixed(3)),
            lon: Number((BOUNDS.lonMin + iLon * BOUNDS.stepDeg).toFixed(3))
        };
    }

    function sample(lat, lon, hourOffsetFromBase = 0, customStepDeg = null) {
        const inMaster = lat >= BOUNDS.latMin && lat <= BOUNDS.latMax && lon >= BOUNDS.lonMin && lon <= BOUNDS.lonMax;
        const p = (inMaster || Number.isFinite(customStepDeg)) ? snap(lat, lon, customStepDeg) : { lat, lon };
        const lt = p.lat;
        const ln = p.lon;
        const tPhase = hourOffsetFromBase * 0.14;
        const kZ = (900 - 200) / 700;

        const wave1 = Math.sin(ln * 0.65 + tPhase) * Math.cos(lt * 0.72 - tPhase * 0.6);
        const wave2 = Math.cos((ln - 100.5) * 1.85 - tPhase * 1.1) * Math.sin((lt - 15.0) * 1.95 + kZ * 1.4);
        const eddy = Math.sin((ln - 99.0) * 3.1 + lt * 2.4 + tPhase * 0.8);
        const isBasin = (lt >= 13.5 && lt <= 19.8 && ln >= 98.0 && ln <= 101.2);
        const calmFactor = isBasin ? 0.62 : 0.92;

        const u = (-2.1 * calmFactor) + wave1 * (2.6 - kZ * 0.9) + wave2 * 1.45 + eddy * 0.65;
        const v = (-1.3 * calmFactor) + Math.cos(ln * 0.78 - tPhase * 0.7) * Math.sin(lt * 0.85 + kZ) * 2.2 + eddy * 0.55;

        return {
            speed: Number(Math.hypot(u, v).toFixed(2)),
            dir: Number(((Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360).toFixed(1)),
            z: Number((1010 + wave1 * (28 - kZ * 14) + wave2 * 11).toFixed(1)),
            temp: Number((20.5 + Math.sin(lt * 0.35 + tPhase * 0.5) * 1.8 + wave2 * 0.9).toFixed(2))
        };
    }

    global.ECD_LAYER_CACHE = global.ECD_LAYER_CACHE || {};
    global.ECD_LAYER_CACHE[900] = {
        workerIndex: 1,
        levelHpa: 900,
        source: 'constant_grid_030',
        updatedAt: null,
        bounds: BOUNDS,
        sample
    };
    if (900 === 900) {
        // 850 hPa alias shares Worker 1 bottom-mouth module with 850 hPa offset
        global.ECD_LAYER_CACHE[850] = {
            workerIndex: 1,
            levelHpa: 850,
            source: 'constant_grid_030',
            updatedAt: null,
            bounds: BOUNDS,
            sample(lat, lon, h) {
                const r = sample(lat, lon, h);
                return { speed: r.speed, dir: r.dir, z: Number((r.z + 510).toFixed(1)), temp: Number((r.temp - 2.7).toFixed(2)) };
            }
        };
    }
})(window);
