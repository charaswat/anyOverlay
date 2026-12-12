const options = {
    key: 'PGbPuwRSBBBjQFIAmVKXkfrHFHI24zZ7',
    verbose: false,
    lat: 13.7367,
    lon: 100.5231,
    zoom: 6,
};

async function getWeatherData(lat, lon, env) {
    const apiKey = env.WINDY_API_KEY;
    const url = `https://api.windy.com/api/point-forecast/v2`;

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            lat: lat,
            lon: lon,
            model: "gfs",
            parameters: ["temp", "precip", "wind"],
            key: apiKey
        })
    });
    return await response.json();
}

// สถานะเริ่มต้น: master เป็น 'off', slave เป็น true (ON)
var syncState = {
    master: 'off', // 'off' | 'standby' | 'on'
    slave: true
};
var windyMapRef = null;
window.__isDrawingStagnation = false;
window.__lastStagnationGrid = null;

// สร้างตาราง Wormhole Metric Tensor มาตรฐาน 7x7x7 (49 จุด x 7 ชั้น = 343 โหนด)
function createWormholeTensorGrid(map, centerLat, centerLng, radiusMeters) {
    const GRID_SIZE = 7;
    const THROAT_LEVELS = [700, 600, 500, 400, 300];
    const MOUTH_BOTTOM = 900;
    const MOUTH_TOP = 200;

    // ปรับระยะกริด 7x7 ให้พอดีในรัศมีวงกลมฟรีไซส์ (1 deg lat ~ 111,320 m)
    const stepMeters = Math.max(radiusMeters / 3.5, 300);
    const stepLat = stepMeters / 111320;
    const cosLat = Math.max(Math.cos(centerLat * Math.PI / 180), 0.15);
    const stepLng = stepMeters / (111320 * cosLat);
    const halfLat = stepLat / 2;
    const halfLng = stepLng / 2;

    const gridGroup = L.layerGroup().addTo(map);
    const points25 = [];
    const throat9 = [];

    // จุดศูนย์กลางรูหนอน (Wormhole Core)
    L.circleMarker([centerLat, centerLng], {
        radius: 3.5,
        color: '#ffff00',
        weight: 1.5,
        fillColor: '#ff1744',
        fillOpacity: 1,
        interactive: false,
        renderer: window.__svgFootprintRenderer
    }).addTo(gridGroup);

    for (let r = 0; r < GRID_SIZE; r++) {
        const dr = r - 3; // -3..+3
        const lat = centerLat + dr * stepLat;
        for (let c = 0; c < GRID_SIZE; c++) {
            const dc = c - 3; // -3..+3
            const lng = centerLng + dc * stepLng;
            const isThroat = Math.abs(dr) <= 2 && Math.abs(dc) <= 2;

            const bounds = [
                [lat - halfLat, lng - halfLng],
                [lat + halfLat, lng + halfLng]
            ];

            L.rectangle(bounds, {
                color: isThroat ? '#ff4081' : '#00e5ff',
                weight: isThroat ? 1.25 : 0.8,
                opacity: isThroat ? 0.9 : 0.65,
                dashArray: isThroat ? null : '3 3',
                fillColor: isThroat ? '#ff4081' : '#00e5ff',
                fillOpacity: isThroat ? 0.10 : 0.03,
                interactive: false,
                renderer: window.__svgFootprintRenderer
            }).addTo(gridGroup);

            const pt = { r, c, dr, dc, lat, lng, isThroat };
            points25.push(pt);
            if (isThroat) throat9.push(pt);
        }
    }

    // โครงสร้าง 95 โหนด: 25 (ล่าง) + 45 (คอคอด 5 ชั้น x 9) + 25 (บน)
    const nodes95 = [
        ...points25.map(p => ({ ...p, level: MOUTH_BOTTOM, role: 'mouth_bottom' })),
        ...THROAT_LEVELS.flatMap(lvl => throat9.map(p => ({ ...p, level: lvl, role: 'throat' }))),
        ...points25.map(p => ({ ...p, level: MOUTH_TOP, role: 'mouth_top' }))
    ];

    return {
        gridGroup,
        center: { lat: centerLat, lng: centerLng },
        radiusMeters,
        stepMeters,
        stepLat,
        stepLng,
        points25,
        throat9,
        nodes95
    };
}

windyInit(options, windyAPI => {
    const { map, store } = windyAPI;
    windyMapRef = map;

    let isDrawingMode = false;
    let tempCircle = null;

    if (!map) {
        console.error("Windy Map instance is null or undefined");
        return;
    }

    if (map.options) {
        map.options.preferCanvas = true;
        map.options.zoomSnap = 1;
        map.options.zoomDelta = 1;
    }

    // ระบบจัดการโหมดวาด (Double Click เพื่อเข้าโหมด / Single Click เพื่อออก)
    map.on('dblclick', () => {
        if (!isDrawingMode) {
            isDrawingMode = true;
            window.__isDrawingStagnation = true;
            map.dragging.disable();
            map.doubleClickZoom.disable();
            document.body.style.cursor = 'crosshair';
        }
    });

    map.on('click', () => {
        if (isDrawingMode) {
            isDrawingMode = false;
            window.__isDrawingStagnation = false;
            map.dragging.enable();
            map.doubleClickZoom.enable();
            document.body.style.cursor = '';
        }
    });

    // ระบบวาดวงกลม + ตี 36 Grid อัตโนมัติ และคลิกขวาเพื่อลบทั้งชุด
    map.on('mousedown', e => {
        if (!isDrawingMode) return;

        const { lat, lng } = e.latlng;
        tempCircle = L.circle([lat, lng], {
            color: 'yellow',
            weight: 1.5,
            fill: false,
            interactive: true
        }).addTo(map);

        const onMouseMove = (me) => {
            if (tempCircle) {
                const radius = map.distance(e.latlng, me.latlng);
                tempCircle.setRadius(radius);
            }
        };

        const onMouseUp = () => {
            map.off('mousemove', onMouseMove);
            map.off('mouseup', onMouseUp);

            if (!tempCircle) return;
            const drawnCircle = tempCircle;
            tempCircle = null;

            if (drawnCircle.getRadius() < 100) {
                map.removeLayer(drawnCircle);
                return;
            }

            const center = drawnCircle.getLatLng();
            const radiusMeters = drawnCircle.getRadius();
            const tensorGrid = createWormholeTensorGrid(map, center.lat, center.lng, radiusMeters);
            drawnCircle._stagnationGrid = tensorGrid.gridGroup;

            window.__lastWormholeTensor = {
                center: tensorGrid.center,
                radius: radiusMeters,
                stepMeters: tensorGrid.stepMeters,
                stepLat: tensorGrid.stepLat,
                stepLng: tensorGrid.stepLng,
                points25: tensorGrid.points25,
                throat9: tensorGrid.throat9,
                totalNodes: tensorGrid.nodes95.length,
                nodes95: tensorGrid.nodes95
            };
            window.__lastStagnationGrid = window.__lastWormholeTensor;

            try {
                (window.top || window.parent)?.postMessage({
                    protocol: 'WORMHOLE_TENSOR',
                    event: 'FOOTPRINT_READY',
                    tensor: window.__lastWormholeTensor
                }, '*');
            } catch (_) {}

            window.__activeDrawnFootprint = drawnCircle;
            drawnCircle.bindPopup("Wormhole Tensor (7×7×7 = 343 Nodes)<br><small>Right-click yellow line to remove</small>");
            drawnCircle.on('contextmenu', function(ev) {
                L.DomEvent.stopPropagation(ev);
                if (this._stagnationGrid) {
                    map.removeLayer(this._stagnationGrid);
                }
                map.removeLayer(this);
                try {
                    (window.top || window.parent)?.postMessage({
                        protocol: 'WORMHOLE_TENSOR',
                        event: 'FOOTPRINT_REMOVED'
                    }, '*');
                } catch (_) {}
            });
        };

        map.on('mousemove', onMouseMove);
        map.on('mouseup', onMouseUp);
    });

    map.on('contextmenu', e => {
        if (isDrawingMode) L.DomEvent.preventDefault(e);
    });

    window.addEventListener('message', (ev) => {
        const d = ev.data;
        if (d?.protocol === 'WORMHOLE_TENSOR' && d?.event === 'CLEAR_FOOTPRINT') {
            const c = window.__activeDrawnFootprint;
            if (c) {
                try { if (c._stagnationGrid) map.removeLayer(c._stagnationGrid); } catch (_) {}
                try { map.removeLayer(c); } catch (_) {}
                window.__activeDrawnFootprint = null;
            }
            window.__lastWormholeTensor = null;
            window.__lastStagnationGrid = null;
        }
    });

    // การตั้งค่าเลเยอร์เริ่มต้น
    store.set('overlay', 'wind');
    store.set('level', '900h');
    store.set('particlesAnim', 'intensive');


    const svgFootprintRenderer = L.svg();
    window.__svgFootprintRenderer = svgFootprintRenderer;

    // ซิงก์ไทม์ไลน์ (timestamp) ของชั้นลมทั้ง 3 ชั้นให้เดินพร้อมกันทั้งกด Play และลากเลื่อน
    window.__windyStoreRef = store;
    let isApplyingRemoteTs = false;
    let lastBroadcastTs = null;

    function broadcastTimestampIfChanged(ts) {
        if (isApplyingRemoteTs || typeof ts !== 'number') return;
        const isStackNow = Boolean((window.top || window)?.document?.getElementById('dashboard')?.classList?.contains('layout-stack'));
        const isT1 = Boolean(window.frameElement?.closest?.('.pane-card')?.classList?.contains('tier-1'));
        if (isStackNow && !isT1) return;
        if (lastBroadcastTs !== null && Math.abs(lastBroadcastTs - ts) < 1000) return;
        lastBroadcastTs = ts;
        try {
            const rootWin = window.top || window.parent;
            rootWin?.document?.querySelectorAll('iframe').forEach(ifr => {
                if (!ifr.contentWindow || ifr.contentWindow === window) return;
                const src = (ifr.getAttribute('src') || '').toLowerCase();
                if (src.includes('basemap')) return;
                ifr.contentWindow.postMessage({
                    protocol: 'IFRAME_MAPSYNC',
                    event: 'TIMESTAMP_SYNC',
                    timestamp: ts
                }, '*');
            });
        } catch (_) {}
    }

    if (typeof store.on === 'function') {
        store.on('timestamp', broadcastTimestampIfChanged);
    }
    setInterval(() => {
        try {
            const ts = store.get('timestamp');
            broadcastTimestampIfChanged(ts);
        } catch (_) {}
    }, 250);

    window.__applyRemoteTimestamp = (ts) => {
        if (typeof ts !== 'number' || !store || typeof store.set !== 'function') return;
        const cur = store.get('timestamp');
        if (typeof cur === 'number' && Math.abs(cur - ts) < 60000) return;
        isApplyingRemoteTs = true;
        lastBroadcastTs = ts;
        try { store.set('timestamp', ts); } catch (_) {}
        setTimeout(() => { isApplyingRemoteTs = false; }, 180);
    };

    window.checkStagnation = (level) => {
        store.set('level', level + 'h');
    };

    window.runStagnationAnalyzer = async () => {
        const btn = document.getElementById('stagnation-btn');
        const levels = [
            { h: 900, label: '900hPa' },
            { h: 850, label: '850hPa' },
            { h: 500, label: '500hPa' },
            { h: 200, label: '200hPa' }
        ];

        btn.disabled = true;
        for (const level of levels) {
            btn.innerText = `Checking ${level.label}...`;
            window.checkStagnation(level.h);
            await new Promise(r => setTimeout(r, 3000));
        }

        btn.disabled = false;
        btn.innerText = 'Start Analyzer';
        alert("Analysis Complete");
    };
});

// ============================================================================
// NON-HUB MAPSYNC TRANSCEIVER (ทุกเฟรมขนาด 100% x 100% เท่ากัน ไม่มี scrollbar ชดเชย)
// - Overlay Mode: ชั้นบนสุด (tier-1) คุมแพน/ซูม (Master) ส่งให้ tier-2, tier-3 และ basemap
// - Row/Col Mode: Master 3 ระดับ + ส่งซ้ำ 1 ครั้งจังหวะ on -> standby
// ============================================================================
(function initLayerMapsyncTransceiver() {
    if (window.__nonHubMapsyncTransceiverLoaded) return;
    window.__nonHubMapsyncTransceiverLoaded = true;

    if (typeof window.syncState === 'undefined' || typeof window.syncState.master !== 'string') {
        window.syncState = { master: 'off', slave: true };
    }
    if (typeof window.windyMapRef === 'undefined') {
        window.windyMapRef = null;
    }

    let isPointerInside = false;
    let isEngaged = false;
    let isApplyingRemoteView = false;
    let rafScheduled = false;
    let lastMasterOnAt = 0;
    let lastSentLat = null;
    let lastSentLng = null;
    let lastSentZoom = null;

    function isOverlayMode() {
        try {
            const topWin = window.top || window;
            return Boolean(topWin?.document?.getElementById('dashboard')?.classList?.contains('layout-stack'));
        } catch (_) {
            return false;
        }
    }

    function isTier1Frame() {
        try {
            return Boolean(window.frameElement?.closest?.('.pane-card')?.classList?.contains('tier-1'));
        } catch (_) {
            return false;
        }
    }

    function getTargetMap() {
        if (window.windyMapRef && typeof window.windyMapRef.setView === 'function') {
            return window.windyMapRef;
        }
        if (typeof map !== 'undefined' && map && typeof map.setView === 'function') {
            return map;
        }
        return null;
    }

    function postToIframes(filterMode, payload) {
        try {
            const rootWin = window.top || window.parent;
            if (!rootWin || !rootWin.document) return;

            const iframes = rootWin.document.querySelectorAll('iframe');
            iframes.forEach((iframe) => {
                if (!iframe.contentWindow || iframe.contentWindow === window) return;

                const src = (iframe.getAttribute('src') || '').toLowerCase();
                const isBasemap = src.includes('basemap');

                if (filterMode === 'iframe_layer' && isBasemap) return;
                if (filterMode === 'basemap' && !isBasemap) return;

                iframe.contentWindow.postMessage({
                    protocol: 'IFRAME_MAPSYNC',
                    senderRole: 'iframe_layer',
                    ...payload
                }, '*');
            });
        } catch (err) {
            console.warn('[LAYER TRANSCEIVER] postToIframes error:', err);
        }
    }

    function broadcastTwoWays(payload) {
        postToIframes('iframe_layer', { ...payload, targetType: 'iframe_layer' });
        postToIframes('basemap', { ...payload, targetType: 'basemap' });
    }

    function canBroadcastNow() {
        if (isOverlayMode()) {
            return isTier1Frame();
        }
        return window.syncState.master === 'on';
    }

    function sendViewNow(targetMap, force) {
        if (isApplyingRemoteView || window.__isDrawingStagnation || !targetMap) return;
        if (!force && !canBroadcastNow()) return;

        const center = targetMap.getCenter?.();
        const zoom = targetMap.getZoom?.();
        const lat = center?.lat;
        const lng = center?.lng ?? center?.lon;

        if (typeof lat !== 'number' || typeof lng !== 'number') return;

        if (force || lat !== lastSentLat || lng !== lastSentLng || zoom !== lastSentZoom) {
            lastSentLat = lat;
            lastSentLng = lng;
            lastSentZoom = zoom;

            broadcastTwoWays({
                event: 'MOUSE_MOVE',
                master: 'on',
                slave: false,
                latlng: { lat, lng, lon: lng },
                center: { lat, lng, lon: lng },
                zoom: zoom
            });
            try {
                if (window.top && window.top !== window) {
                    window.top.postMessage({
                        protocol: 'IFRAME_MAPSYNC',
                        event: 'VIEW_UPDATE',
                        center: { lat, lng, lon: lng },
                        zoom: zoom
                    }, '*');
                }
            } catch (_) {}
        }
    }

    function scheduleSendView(targetMap) {
        if (rafScheduled) return;
        rafScheduled = true;
        requestAnimationFrame(() => {
            rafScheduled = false;
            sendViewNow(targetMap, false);
        });
    }

    function setMasterLevel(level) {
        if (isOverlayMode()) {
            if (isTier1Frame()) {
                const prevMaster = window.syncState.master;
                const validLevel = (level === 'on' || level === 'standby') ? level : 'standby';
                if (prevMaster === 'on' && validLevel === 'standby') {
                    const targetMap = getTargetMap();
                    if (targetMap) sendViewNow(targetMap, true);
                }
                window.syncState.master = validLevel;
                window.syncState.slave = false;
            } else {
                window.syncState.master = 'off';
                window.syncState.slave = true;
            }
            return;
        }

        const validLevel = (level === 'on' || level === 'standby' || level === 'off') ? level : 'off';
        const nextSlave = (validLevel === 'off');
        const prevMaster = window.syncState.master;
        const prevSlave = window.syncState.slave;

        if (validLevel === 'on') {
            lastMasterOnAt = Date.now();
        }

        // ส่งพิกัดซ้ำ 1 ครั้งตรงจังหวะเปลี่ยนจาก 'on' -> 'standby' (ขณะที่ slave ยังเป็น false/OFF อยู่)
        if (prevMaster === 'on' && validLevel === 'standby') {
            const targetMap = getTargetMap();
            if (targetMap) {
                sendViewNow(targetMap, true);
            }
        }

        const changed = prevMaster !== validLevel || prevSlave !== nextSlave;

        window.syncState.master = validLevel;
        window.syncState.slave = nextSlave;

        if (changed) {
            broadcastTwoWays({
                event: 'ROLE_CHANGE',
                master: window.syncState.master,
                slave: window.syncState.slave
            });
        }
    }

    function applyViewDirect(targetMap, data) {
        if (!targetMap || typeof targetMap.setView !== 'function' || !data) return;

        const curCenter = targetMap.getCenter?.();
        const curZoom = targetMap.getZoom?.();

        const lat = data.center?.lat ?? data.lat ?? curCenter?.lat;
        const lng = data.center?.lng ?? data.center?.lon ?? data.lng ?? data.lon ?? curCenter?.lng;
        const zoom = typeof data.zoom === 'number' ? data.zoom : curZoom;

        if (typeof lat !== 'number' || typeof lng !== 'number') return;

        const sameLat = curCenter && lat.toFixed(6) === curCenter.lat.toFixed(6);
        const sameLng = curCenter && lng.toFixed(6) === curCenter.lng.toFixed(6);
        const sameZoom = zoom === curZoom;

        if (!sameLat || !sameLng || !sameZoom) {
            isApplyingRemoteView = true;
            try {
                targetMap.setView([lat, lng], zoom, { animate: false });
            } finally {
                setTimeout(() => {
                    isApplyingRemoteView = false;
                }, 0);
            }
        }
    }

    function bindLayerMapEvents() {
        const targetMap = getTargetMap();
        if (!targetMap || typeof targetMap.on !== 'function') {
            setTimeout(bindLayerMapEvents, 200);
            return;
        }

        if (targetMap.__mapsyncBound) return;
        targetMap.__mapsyncBound = true;

        const container = targetMap.getContainer?.();

        const enterStandby = () => {
            if (isOverlayMode() && !isTier1Frame()) return;
            isPointerInside = true;
            if (!isEngaged && window.syncState.master !== 'on') {
                setMasterLevel('standby');
            }
        };

        const engageMasterOn = () => {
            if (isOverlayMode() && !isTier1Frame()) return;
            if (isApplyingRemoteView || window.__isDrawingStagnation) return;
            isPointerInside = true;
            isEngaged = true;
            setMasterLevel('on');
            scheduleSendView(targetMap);
        };

        const stopActionToStandby = () => {
            if (isOverlayMode() && !isTier1Frame()) return;
            isEngaged = false;
            if (isPointerInside || isOverlayMode()) {
                setMasterLevel('standby');
            } else {
                setMasterLevel('off');
            }
        };

        const leaveAreaToOff = () => {
            if (isOverlayMode()) return;
            isPointerInside = false;
            isEngaged = false;
            setMasterLevel('off');
        };

        targetMap.on('mousemove', () => {
            if (isOverlayMode() && !isTier1Frame()) return;
            if (isApplyingRemoteView || window.__isDrawingStagnation) return;
            if (!isPointerInside) enterStandby();
            if (canBroadcastNow()) scheduleSendView(targetMap);
        });

        targetMap.on('mousedown', engageMasterOn);
        targetMap.on('dragstart', engageMasterOn);
        targetMap.on('zoomstart', engageMasterOn);
        targetMap.on('drag', () => {
            if (canBroadcastNow()) scheduleSendView(targetMap);
        });
        targetMap.on('move', () => {
            if (!isApplyingRemoteView && canBroadcastNow()) scheduleSendView(targetMap);
        });
        targetMap.on('zoom', () => {
            if (!isApplyingRemoteView && canBroadcastNow()) scheduleSendView(targetMap);
        });

        if (container) {
            container.addEventListener('pointerenter', enterStandby);
            container.addEventListener('mouseenter', enterStandby);
            container.addEventListener('pointerdown', engageMasterOn, { passive: true });
            container.addEventListener('mousedown', engageMasterOn, { passive: true });
            container.addEventListener('touchstart', engageMasterOn, { passive: true });
            container.addEventListener('mouseleave', leaveAreaToOff);
        }

        const onEndAndFlush = () => {
            if (isOverlayMode() && !isTier1Frame()) return;
            if (canBroadcastNow() || (Date.now() - lastMasterOnAt) < 500) {
                sendViewNow(targetMap, true);
                setTimeout(() => sendViewNow(targetMap, true), 80);
                setTimeout(() => sendViewNow(targetMap, true), 200);
            }
            stopActionToStandby();
        };

        window.addEventListener('pointerup', stopActionToStandby);
        window.addEventListener('mouseup', stopActionToStandby);
        window.addEventListener('touchend', stopActionToStandby);
        targetMap.on('click', stopActionToStandby);
        targetMap.on('dragend', onEndAndFlush);
        targetMap.on('zoomend', onEndAndFlush);
        targetMap.on('moveend', onEndAndFlush);
    }

    bindLayerMapEvents();

    window.addEventListener('message', (event) => {
        const data = event.data;
        if (!data || event.source === window) return;
        if (data.protocol && data.protocol !== 'IFRAME_MAPSYNC') return;

        if (data.event === 'ROLE_CHANGE') {
            if (isOverlayMode()) return;
            if (data.master === 'on' || data.master === true) {
                isEngaged = false;
                isPointerInside = false;
                window.syncState.master = 'off';
                window.syncState.slave = true;
                lastSentLat = null;
                lastSentLng = null;
                lastSentZoom = null;
            }
            return;
        }

        if (data.event === 'SYNC_ALIGN') {
            const targetMap = getTargetMap();
            if (targetMap) applyViewDirect(targetMap, data);
            return;
        }

        if (data.event === 'TIMESTAMP_SYNC') {
            if (typeof window.__applyRemoteTimestamp === 'function') {
                window.__applyRemoteTimestamp(data.timestamp);
            }
            return;
        }

        if (data.event === 'PARTICLES_ONLY_MODE') {
            if (typeof window.__setParticlesOnly === 'function') {
                window.__setParticlesOnly(Boolean(data.enabled));
            }
            return;
        }

        if (data.event === 'ZOOM_TO_PROVINCE' && isTier1Frame()) {
            const targetMap = getTargetMap();
            if (targetMap && typeof data.lat === 'number' && typeof data.lng === 'number') {
                targetMap.setView([data.lat, data.lng], data.zoom || 9, { animate: false });
                sendViewNow(targetMap, true);
            }
            return;
        }

        if (isOverlayMode()) {
            if (isTier1Frame()) return;
        } else {
            if (!window.syncState.slave) return;
        }

        const targetMap = getTargetMap();
        if (!targetMap) return;

        applyViewDirect(targetMap, data);
    });
})();