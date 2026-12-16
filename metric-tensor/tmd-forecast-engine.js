// ============================================================================
// TMD Standard Forecast Phrase Table, Asymmetric Area Split Registry & Data Bank
// ============================================================================
(function (global) {
    'use strict';

    // 1. รายชื่อจังหวัด (10 จังหวัด) และอำเภอ (2 อำเภอตั้งต้น) ที่รูปทรงยาว/ไม่สมมาตร -> แสดง 3D Sim 2 หัวคู่กัน
    const ASYMMETRIC_SPLIT_AREAS = {
        // --- 10 จังหวัดแนวเหนือ–ใต้ (ตอนบน / ตอนล่าง) ---
        'แม่ฮ่องสอน': {
            axis: 'NS',
            radius: 45,
            zone1: { key: 'upper', label: 'แม่ฮ่องสอนตอนบน', lat: 19.3021, lon: 98.1544, coverage: 'อ.เมืองแม่ฮ่องสอน, อ.ปาย, อ.ปางมะผ้า, อ.ขุนยวม' },
            zone2: { key: 'lower', label: 'แม่ฮ่องสอนตอนล่าง', lat: 18.1611, lon: 97.9513, coverage: 'อ.แม่ลาน้อย, อ.แม่สะเรียง, อ.สบเมย' }
        },
        'เชียงใหม่': {
            axis: 'NS',
            radius: 45,
            zone1: { key: 'upper', label: 'เชียงใหม่ตอนบน', lat: 19.4895, lon: 98.9389, coverage: 'อ.ฝาง, อ.แม่อาย, อ.ไชยปราการ, อ.เชียงดาว, อ.เวียงแหง, อ.พร้าว, อ.แม่แตง' },
            zone2: { key: 'lower', label: 'เชียงใหม่ตอนล่าง', lat: 18.0098, lon: 98.4902, coverage: 'อ.เมืองเชียงใหม่, อ.หางดง, อ.สันป่าตอง, อ.จอมทอง, อ.ฮอด, อ.ดอยเต่า, อ.อมก๋อย' }
        },
        'ลำปาง': {
            axis: 'NS',
            radius: 45,
            zone1: { key: 'upper', label: 'ลำปางตอนบน', lat: 18.8621, lon: 99.6608, coverage: 'อ.วังเหนือ, อ.งาว, อ.แจ้ห่ม, อ.เมืองปาน, อ.เมืองลำปาง' },
            zone2: { key: 'lower', label: 'ลำปางตอนล่าง', lat: 17.7282, lon: 99.2934, coverage: 'อ.เกาะคา, อ.แม่ทะ, อ.เสริมงาม, อ.สบปราบ, อ.เถิน, อ.แม่พริก' }
        },
        'ตาก': {
            axis: 'NS',
            radius: 45,
            // แบ่งตรงคอคอดส่วนแคบของ จ.ตาก (~16.20°N)
            zone1: { key: 'upper', label: 'ตากตอนบน', lat: 17.0971, lon: 98.6382, coverage: 'อ.ท่าสองยาง, อ.สามเงา, อ.แม่ระมาด, อ.บ้านตาก, อ.เมืองตาก, อ.แม่สอด' },
            zone2: { key: 'lower', label: 'ตากตอนล่าง', lat: 15.7421, lon: 98.8859, coverage: 'อ.พบพระ, อ.อุ้มผาง (ใต้แนวคอคอด)' }
        },
        'กาญจนบุรี': {
            axis: 'NS',
            radius: 45,
            zone1: { key: 'upper', label: 'กาญจนบุรีตอนบน', lat: 15.0677, lon: 98.8948, coverage: 'อ.สังขละบุรี, อ.ทองผาภูมิ, อ.ศรีสวัสดิ์, อ.ไทรโยค' },
            zone2: { key: 'lower', label: 'กาญจนบุรีตอนล่าง', lat: 14.1474, lon: 99.3513, coverage: 'อ.เมืองกาญจนบุรี, อ.บ่อพลอย, อ.ท่าม่วง, อ.ท่ามะกา, อ.พนมทวน' }
        },
        'นครราชสีมา': {
            axis: 'NS',
            radius: 45,
            zone1: { key: 'upper', label: 'นครราชสีมาตอนบน', lat: 15.4873, lon: 102.4221, coverage: 'อ.บัวใหญ่, อ.คง, อ.พิมาย, อ.ประทาย, อ.ด่านขุนทด, อ.โนนสูง' },
            zone2: { key: 'lower', label: 'นครราชสีมาตอนล่าง', lat: 14.5358, lon: 101.7819, coverage: 'อ.เมืองนครราชสีมา, อ.ปากช่อง, อ.สีคิ้ว, อ.ปักธงชัย, อ.วังน้ำเขียว, อ.ครบุรี' }
        },
        'อุบลราชธานี': {
            axis: 'NS',
            radius: 45,
            zone1: { key: 'upper', label: 'อุบลราชธานีตอนบน', lat: 15.5663, lon: 104.9052, coverage: 'อ.เขมราฐ, อ.โพธิ์ไทร, อ.ตระการพืชผล, อ.ศรีเมืองใหม่, อ.เมืองอุบลราชธานี' },
            zone2: { key: 'lower', label: 'อุบลราชธานีตอนล่าง', lat: 14.6777, lon: 105.1047, coverage: 'อ.วารินชำราบ, อ.พิบูลมังสาหาร, อ.เดชอุดม, อ.บุณฑริก, อ.นาจะหลวย, อ.น้ำยืน' }
        },
        'ประจวบคีรีขันธ์': {
            axis: 'NS',
            radius: 45,
            // แบ่งตรงคอคอดส่วนแคบของ จ.ประจวบคีรีขันธ์ (~11.55°N)
            zone1: { key: 'upper', label: 'ประจวบคีรีขันธ์ตอนบน', lat: 12.1560, lon: 99.7002, coverage: 'อ.หัวหิน, อ.ปราณบุรี, อ.สามร้อยยอด, อ.กุยบุรี, อ.เมืองประจวบคีรีขันธ์' },
            zone2: { key: 'lower', label: 'ประจวบคีรีขันธ์ตอนล่าง', lat: 11.1862, lon: 99.3758, coverage: 'อ.ทับสะแก, อ.บางสะพาน, อ.บางสะพานน้อย (ใต้แนวคอคอด)' }
        },
        'ชุมพร': {
            axis: 'NS',
            radius: 38,
            zone1: { key: 'upper', label: 'ชุมพรตอนบน', lat: 10.6869, lon: 99.2176, coverage: 'อ.ปะทิว, อ.ท่าแซะ, อ.เมืองชุมพร' },
            zone2: { key: 'lower', label: 'ชุมพรตอนล่าง', lat: 9.9623, lon: 98.9891, coverage: 'อ.สวี, อ.ทุ่งตะโก, อ.หลังสวน, อ.ละแม, อ.พะโต๊ะ' }
        },
        'ระนอง': {
            axis: 'NS',
            radius: 40,
            zone1: { key: 'upper', label: 'ระนองตอนบน', lat: 10.4844, lon: 98.8593, coverage: 'อ.กระบุรี, อ.ละอุ่น, อ.เมืองระนอง' },
            zone2: { key: 'lower', label: 'ระนองตอนล่าง', lat: 9.6657, lon: 98.5389, coverage: 'อ.กะเปอร์, อ.สุขสำราญ' }
        },

        // --- อำเภอแนวยาวตะวันออก–ตก (ตะวันตก / ตะวันออก) ---
        'ธัญบุรี': {
            axis: 'EW',
            radius: 9,
            zone1: { key: 'west', label: 'ธัญบุรีตะวันตก', lat: 14.0045, lon: 100.6941, coverage: 'คลอง 1–คลอง 6 (โซนรังสิต–ธัญบุรีตะวันตก)' },
            zone2: { key: 'east', label: 'ธัญบุรีตะวันออก', lat: 14.0787, lon: 100.9146, coverage: 'คลอง 7–คลอง 14 (โซนบึงสนั่น–ธัญบุรีตะวันออก)' }
        },
        'ลำลูกกา': {
            axis: 'EW',
            radius: 9,
            zone1: { key: 'west', label: 'ลำลูกกาตะวันตก', lat: 13.9607, lon: 100.6727, coverage: 'คลอง 1–คลอง 6 (โซนคูคต–ลาดสวาย–บึงคำพร้อย)' },
            zone2: { key: 'east', label: 'ลำลูกกาตะวันออก', lat: 14.0036, lon: 100.8841, coverage: 'คลอง 7–คลอง 16 (โซนบึงทองหลาง–พืชอุดม)' }
        }
    };

    function resolveAsymmetricSplit(areaLabel) {
        if (!areaLabel || typeof areaLabel !== 'string') return null;
        const clean = areaLabel.trim();
        if (ASYMMETRIC_SPLIT_AREAS[clean]) return { baseName: clean, ...ASYMMETRIC_SPLIT_AREAS[clean] };
        const firstPart = clean.split(',')[0].trim();
        if (ASYMMETRIC_SPLIT_AREAS[firstPart]) return { baseName: firstPart, ...ASYMMETRIC_SPLIT_AREAS[firstPart] };
        return null;
    }

    // 2. เทเบิลคำพยากรณ์มาตรฐานกรมอุตุนิยมวิทยา (TMD Phrase Lookup Table)
    const TMD_FORECAST_TABLE = {
        windDirThai: [
            'ลมเหนือ', 'ลมเหนือค่อนตะวันออก', 'ลมตะวันออกเฉียงเหนือ', 'ลมตะวันออกค่อนเหนือ',
            'ลมตะวันออก', 'ลมตะวันออกค่อนใต้', 'ลมตะวันออกเฉียงใต้', 'ลมใต้ค่อนตะวันออก',
            'ลมใต้', 'ลมใต้ค่อนตะวันตก', 'ลมตะวันตกเฉียงใต้', 'ลมตะวันตกค่อนใต้',
            'ลมตะวันตก', 'ลมตะวันตกค่อนเหนือ', 'ลมตะวันตกเฉียงเหนือ', 'ลมเหนือค่อนตะวันตก'
        ],
        windSpeedScale: [
            { maxKmh: 1, label: 'ลมสงบ' },
            { maxKmh: 11, label: 'ลมอ่อน' },
            { maxKmh: 19, label: 'ลมโชย' },
            { maxKmh: 28, label: 'ลมปานกลาง' },
            { maxKmh: 38, label: 'ลมแรง' },
            { maxKmh: 49, label: 'ลมจัด' },
            { maxKmh: Infinity, label: 'ลมกำลังแรง' }
        ],
        cloudScale: [
            { maxPct: 10, label: 'ท้องฟ้าแจ่มใส' },
            { maxPct: 30, label: 'ท้องฟ้าโปร่ง' },
            { maxPct: 50, label: 'ท้องฟ้ามีเมฆบางส่วน' },
            { maxPct: 80, label: 'ท้องฟ้ามีเมฆเป็นส่วนมาก' },
            { maxPct: 90, label: 'ท้องฟ้ามีเมฆมาก' },
            { maxPct: 100, label: 'มีเมฆมาก' }
        ],
        rainScale: [
            { maxMm: 0.09, label: 'ไม่มีฝน' },
            { maxMm: 10.0, label: 'มีฝนเล็กน้อย' },
            { maxMm: 35.0, label: 'มีฝนปานกลาง' },
            { maxMm: 90.0, label: 'มีฝนตกหนัก' },
            { maxMm: Infinity, label: 'มีฝนตกหนักมาก' }
        ],
        verticalMotion: {
            strongUpdraft: 'มีแนวลมพัดสอบเข้าหากันกำลังค่อนข้างแรง อากาศลอยตัวขึ้นเบื้องบนอย่างต่อเนื่อง ก่อตัวเป็นเมฆฝนฟ้าคะนองได้ง่าย',
            moderateUpdraft: 'มีแนวลมพัดสอบเข้าหากัน อากาศยกตัวขึ้นเบื้องบน เอื้อต่อการก่อตัวของเมฆ',
            neutral: 'การไหลเวียนอากาศทรงตัว อากาศยกตัวและจมตัวในเกณฑ์ปกติ',
            subsidence: 'มวลอากาศจมตัวลงเบื้องล่าง กดทับการยกตัวของอากาศ ทำให้อากาศนิ่งและระวังการสะสมตัวของฝุ่นละออง'
        },
        windShear: {
            high: 'พบลมเฉือนแนวตั้งค่อนข้างแรงระหว่างชั้นล่าง–ชั้นกลาง มีโอกาสเกิดลมกระโชกแรงบางแห่ง',
            moderate: 'มีลมเฉือนแนวตั้งปานกลาง',
            low: 'ลมเฉือนแนวตั้งมีกำลังอ่อน'
        }
    };

    function degToThaiWindDir(deg) {
        if (!Number.isFinite(deg)) return 'ลมแปรปรวน';
        const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
        return TMD_FORECAST_TABLE.windDirThai[idx] || 'ลมแปรปรวน';
    }

    function lookupWindSpeedLabel(kmh) {
        const v = Number.isFinite(kmh) ? Math.max(0, kmh) : 0;
        return TMD_FORECAST_TABLE.windSpeedScale.find(s => v <= s.maxKmh)?.label || 'ลมอ่อน';
    }

    function lookupCloudLabel(cloudPct) {
        if (!Number.isFinite(cloudPct)) return null;
        const c = Math.max(0, Math.min(100, cloudPct));
        return TMD_FORECAST_TABLE.cloudScale.find(s => c <= s.maxPct)?.label || 'ท้องฟ้ามีเมฆบางส่วน';
    }

    function lookupRainLabel(rainMm) {
        if (!Number.isFinite(rainMm)) return null;
        const r = Math.max(0, rainMm);
        return TMD_FORECAST_TABLE.rainScale.find(s => r <= s.maxMm)?.label || 'ไม่มีฝน';
    }

    function composeTmdForecast(zoneLabel, resultObj, dataBankEntry, coverageText = '') {
        if (!resultObj) {
            return {
                zoneLabel: zoneLabel || 'พื้นที่ที่เลือก',
                coverageText: coverageText || 'รอข้อมูลพิกัด',
                forecastText: 'กำลังรอข้อมูล GFS เพื่อแปลผลคำพยากรณ์มาตรฐานกรมอุตุนิยมวิทยา...',
                verticalTag: 'neutral'
            };
        }

        const { core3D, levelMap, bottomLevel } = resultObj;
        const bot = levelMap?.[bottomLevel] || {};
        const mid = levelMap?.[500] || {};
        const top = levelMap?.[200] || {};

        const botSpeed = Number.isFinite(bot.meanSpeedKmh) ? bot.meanSpeedKmh : (core3D?.coreSpeedKmh ?? 0);
        const shearKmh = Number.isFinite(core3D?.throatShearKmh) ? core3D.throatShearKmh : 0;
        const wBot = Number.isFinite(bot.wMean) ? bot.wMean : 0;
        const divBot = Number.isFinite(bot.div) ? bot.div : 0;
        const divTop = Number.isFinite(top.div) ? top.div : 0;

        // 1) พิจารณาการยกตัว / จมตัวของอากาศจากรูหนอน
        let verticalPhrase = TMD_FORECAST_TABLE.verticalMotion.neutral;
        let verticalTag = 'neutral';
        if (wBot > 0.035 || (divBot < -1.5 && divTop > 0.5)) {
            verticalPhrase = TMD_FORECAST_TABLE.verticalMotion.strongUpdraft;
            verticalTag = 'updraft-strong';
        } else if (wBot > 0.008 || divBot < -0.4) {
            verticalPhrase = TMD_FORECAST_TABLE.verticalMotion.moderateUpdraft;
            verticalTag = 'updraft';
        } else if (wBot < -0.008 || divBot > 0.4) {
            verticalPhrase = TMD_FORECAST_TABLE.verticalMotion.subsidence;
            verticalTag = 'subsidence';
        }

        // 2) ลมเฉือนแนวตั้ง
        let shearPhrase = TMD_FORECAST_TABLE.windShear.low;
        if (shearKmh >= 25) shearPhrase = TMD_FORECAST_TABLE.windShear.high;
        else if (shearKmh >= 12) shearPhrase = TMD_FORECAST_TABLE.windShear.moderate;

        // 3) เมฆ 3 ระดับ & ฝน/ฝนแช่ & ความชื้นสัมพัทธ์ (RH) & ทัศนวิสัย (Visibility) & อุณหภูมิ (ข้ามหัวข้อที่ไม่มี)
        const cloudLabel = lookupCloudLabel(dataBankEntry?.cloudCover);
        const cldL = dataBankEntry?.cloudLow;
        const cldM = dataBankEntry?.cloudMid;
        const cldH = dataBankEntry?.cloudHigh;
        const cloudLayers = [];
        if (Number.isFinite(cldL) && cldL > 0) cloudLayers.push(`เมฆชั้นต่ำ ${Math.round(cldL)}%`);
        if (Number.isFinite(cldM) && cldM > 0) cloudLayers.push(`เมฆชั้นกลาง ${Math.round(cldM)}%`);
        if (Number.isFinite(cldH) && cldH > 0) cloudLayers.push(`เมฆชั้นสูง ${Math.round(cldH)}%`);
        const cloudLayerStr = cloudLayers.length ? `(${cloudLayers.join(', ')})` : '';

        const rainMm = dataBankEntry?.rain ?? dataBankEntry?.precipitation ?? 0;
        const showersMm = dataBankEntry?.showers;
        const rh2m = dataBankEntry?.rh2m;
        const visM = dataBankEntry?.vis;
        const rainLabel = lookupRainLabel(rainMm);
        const isPersistentRain = Number.isFinite(rainMm) && rainMm >= 0.2
            && (!Number.isFinite(showersMm) || rainMm > showersMm * 1.3)
            && (!Number.isFinite(rh2m) || rh2m >= 75);

        const dirThai = degToThaiWindDir(bot.meanDirDeg);
        const speedLow = Math.max(5, Math.floor(botSpeed / 5) * 5);
        const speedHigh = Math.max(speedLow + 5, Math.ceil((botSpeed + 3) / 5) * 5);
        const windClass = lookupWindSpeedLabel(botSpeed);

        const tempStr = Number.isFinite(dataBankEntry?.temp2m)
            ? `อุณหภูมิประมาณ ${dataBankEntry.temp2m.toFixed(1)} °C`
            : '';
        let rainPart = '';
        if (rainLabel && rainLabel !== 'ไม่มีฝน' && rainMm > 0) {
            rainPart = isPersistentRain
                ? `และมีแนวโน้มฝนแช่/ฝนตกต่อเนื่อง (${rainMm.toFixed(1)} มม./ชม.)`
                : `และ${rainLabel} (${rainMm.toFixed(1)} มม./ชม.)`;
        }

        let rhPart = '';
        if (Number.isFinite(rh2m)) {
            const rhDesc = rh2m >= 85 ? 'อากาศชื้นสูง' : (rh2m >= 60 ? 'ชื้นปานกลาง' : 'อากาศค่อนข้างแห้ง');
            rhPart = `ความชื้นสัมพัทธ์ ${Math.round(rh2m)}% (${rhDesc})`;
        }

        let visPart = '';
        if (Number.isFinite(visM) && visM > 0) {
            const visKm = (visM / 1000).toFixed(1);
            const visDesc = visM < 1500 ? 'ทัศนวิสัยเลว' : (visM < 5000 ? 'ทัศนวิสัยปานกลาง' : 'ทัศนวิสัยดี');
            visPart = `${visDesc} (${visKm} กม.)`;
        }

        // 4) แปลผลแถบ Thermal Inversion / Isothermal / ฝาชีครอบ (Weak Cap) + ท้องฟ้าปิด + ทัศนวิสัย
        const bands = Array.isArray(dataBankEntry?.inversionBands) ? dataBankEntry.inversionBands : [];
        const fmtZ = (z) => z >= 1000 ? `${z.toLocaleString('en-US')}` : `${z}`;
        const joinRanges = (arr) => arr.map(b => `${fmtZ(b.botZ)}–${fmtZ(b.topZ)} ม.`).join(' และ ');
        const invBands = bands.filter(b => b.status === 'TRUE_INVERSION');
        const isoBands = bands.filter(b => b.status === 'ISOTHERMAL');
        const capBands = bands.filter(b => b.status === 'WEAK_CAP');
        const hasHeavyCloud = Number.isFinite(dataBankEntry?.cloudCover) && dataBankEntry.cloudCover >= 80;
        const isClosedSky = invBands.length > 0 || hasHeavyCloud;

        const leadBadges = [];
        if (invBands.length) {
            leadBadges.push(`Thermal Inversion ที่ระดับ ${joinRanges(invBands)}`);
        }
        if (isClosedSky) {
            leadBadges.push('ท้องฟ้าปิด');
        } else if (cloudLabel) {
            leadBadges.push(cloudLabel);
        }
        if (visPart) leadBadges.push(visPart);
        if (rhPart) leadBadges.push(rhPart);

        const bandPhrases = [];
        if (isoBands.length) {
            bandPhrases.push(`เกิดชั้นอุณหภูมิคงที่ (Isothermal) ที่ระดับ ${joinRanges(isoBands)} เนื่องจากอุณหภูมิเปลี่ยนแปลงน้อยมากและลมสงบนิ่ง`);
        }
        if (capBands.length) {
            const layerCnt = capBands.length >= 2 ? ` ${capBands.length} ชั้น` : '';
            bandPhrases.push(`เกิดลักษณะอากาศคล้ายฝาชีครอบ${layerCnt} ที่ระดับ ${joinRanges(capBands)} เนื่องจากลมใกล้หยุดนิ่งและอุณหภูมิแตกต่างกันน้อยมาก กดการระบายอากาศแนวดิ่ง`);
        }
        const bandLine = bandPhrases.join(' ');
        const cloudDetailLine = [cloudLayerStr, rainPart].filter(Boolean).join(' ').trim();

        const sentences = [
            leadBadges.length ? leadBadges.join(' · ') : null,
            cloudDetailLine || null,
            bandLine || (!invBands.length ? verticalPhrase : null),
            `${shearPhrase} (ค่าเฉือน ${shearKmh.toFixed(1)} กม./ชม.)`,
            `${dirThai} ความเร็ว ${speedLow}–${speedHigh} กม./ชม. (${windClass})${tempStr ? ' · ' + tempStr : ''}`
        ].filter(Boolean);

        return {
            zoneLabel: zoneLabel || 'พื้นที่ที่เลือก',
            coverageText: coverageText || `รัศมีครอบคลุมรอบจุดศูนย์กลาง`,
            forecastText: sentences.join(' '),
            verticalTag,
            windLabel: `${dirThai} ${speedLow}–${speedHigh} กม./ชม.`
        };
    }

    // 3. ดาต้าแบงก์กลาง (Internal Data Bank สำหรับเก็บตัวแปรจาก Windy/GFS ไว้ใช้ต่อในกราฟแชร์)
    const DATA_BANK_STORAGE_KEY = 'ecd_windy_databank_v1';
    const WINDY_DATA_BANK = {
        entries: {},
        load() {
            try {
                const raw = localStorage.getItem(DATA_BANK_STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') this.entries = parsed;
                }
            } catch (_) {}
            return this.entries;
        },
        saveSnapshot(key, payload) {
            if (!key) return;
            this.entries[key] = { ...payload, updatedAt: Date.now() };
            const keys = Object.keys(this.entries);
            if (keys.length > 100) {
                keys.sort((a, b) => (this.entries[a]?.updatedAt || 0) - (this.entries[b]?.updatedAt || 0));
                while (Object.keys(this.entries).length > 80) {
                    delete this.entries[keys.shift()];
                }
            }
            try {
                localStorage.setItem(DATA_BANK_STORAGE_KEY, JSON.stringify(this.entries));
            } catch (_) {}
        },
        getSnapshot(key) {
            return this.entries[key] || null;
        },
        exportAll() {
            return { ...this.entries };
        }
    };
    WINDY_DATA_BANK.load();

    global.ASYMMETRIC_SPLIT_AREAS = ASYMMETRIC_SPLIT_AREAS;
    function resolveZoneCoverage(areaLabel) {
        if (!areaLabel) return null;
        const clean = String(areaLabel).trim();
        for (const spec of Object.values(ASYMMETRIC_SPLIT_AREAS)) {
            if (clean === spec.zone1.label || clean.startsWith(spec.zone1.label + ',')) return spec.zone1.coverage;
            if (clean === spec.zone2.label || clean.startsWith(spec.zone2.label + ',')) return spec.zone2.coverage;
        }
        return null;
    }

    global.resolveZoneCoverage = resolveZoneCoverage;
    global.resolveAsymmetricSplit = resolveAsymmetricSplit;
    global.TMD_FORECAST_TABLE = TMD_FORECAST_TABLE;
    global.composeTmdForecast = composeTmdForecast;
    global.ECD_DATA_BANK = WINDY_DATA_BANK;
})(window);
