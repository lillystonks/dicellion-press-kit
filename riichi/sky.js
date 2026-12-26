/* The living sky from the Riichi! app, for the website's headers.
 *
 * A port of the app's App/Design/Sky (LivingSky, SkyPlan, SkyPalette, SkyCycle, SkyTuning,
 * SceneryLayout; see docs/SKY.md): one day every 8 minutes (sunrise, day, sunset, night with the
 * full moon, dawn), the sun and moon on one turning wheel below Mount Fuji's summit, cream clouds
 * drifting, the two pink strips sliding past each other, the town's windows lighting up at night,
 * the cherry branch swaying and petals blowing across the sky. Same layouts, numbers and art as
 * the app (website/assets/sky, made by Scripts/make-web-sky.swift).
 *
 * Every element with [data-sky] gets a sky. Its horizon (where the layout's bottom edge sits) is the
 * top of the element's [data-sky-horizon] child plus 2 px, or its bottom less data-sky-inset px.
 * Every layer is a plain element moved by transform/opacity from one requestAnimationFrame loop
 * (30 fps); nothing big is redrawn per frame. Opens at noon, the green daytime sky, as the app does
 * (SkyOptions). Still there with Reduce Motion, paused while the
 * tab is hidden or the header is off screen. The day carries on from page to page (sessionStorage).
 *
 * Testing (like the app's launch arguments): ?sky=sunrise|morning|noon|sunset|twilight|night|dawn
 * pins a moment, ?skytime=<seconds> pins a sky time, ?skylive=1 lets a pinned sky run from there,
 * ?skyspeed=<factor> runs the day faster (the branch and petals keep real time).
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------- the kit (SceneryLayout.swift)
  // Layer frames in layout pixels [x, y, w, h], origin top-left.
  const LAYOUTS = {
    wide: {
      size: [2556, 1179], ppp: 3, hangDrop: 50, wheelCentreY: 840,
      sun: [1770, 466, 326, 326],
      clouds: { 'cloud-01': [1316, 39, 480, 95], 'cloud-02': [2099, 397, 322, 74], 'cloud-03': [2362, 473, 350, 102] },
      fuji: [411, 658, 3553, 674], summit: [2194, 662],
      pinkBack: [0, 813, 3530, 366], pinkBackPeriod: 3530,
      pinkFront: [0, 813, 3244, 366], pinkFrontPeriod: 3244,
      town: [0, 910, 2556, 269],
      branch: [-238, -92, 904, 924], branchPivot: [238, 628], maxRotation: 4,
      petals: { 'petal-01': [319, 254, 69, 63], 'petal-02': [161, 735, 69, 57] },
    },
    pad: {
      size: [2388, 1668], ppp: 2, hangDrop: 323, wheelCentreY: 1306,
      sun: [1629, 917, 334, 334],
      clouds: { 'cloud-01': [1229, 37, 476, 94], 'cloud-02': [1961, 562, 319, 74], 'cloud-03': [2207, 670, 348, 101] },
      fuji: [156, 1115, 3776, 717], summit: [2050, 1119],
      pinkBack: [0, 1279, 3298, 389], pinkBackPeriod: 3298,
      pinkFront: [0, 1279, 3031, 389], pinkFrontPeriod: 3031,
      town: [0, 1401, 2388, 267],
      branch: [-244, -95, 929, 949], branchPivot: [244, 645], maxRotation: 4,
      petals: { 'petal-01': [298, 285, 65, 58], 'petal-02': [150, 815, 65, 54] },
    },
    tall: {
      size: [1179, 2556], ppp: 3, hangDrop: 388, wheelCentreY: 2250,
      sun: [788, 1955, 189, 189],
      clouds: { 'cloud-01': [803, 26, 334, 76], 'cloud-02': [1005, 629, 290, 72], 'cloud-03': [985, 1485, 287, 72], 'cloud-04': [-80, 2100, 313, 66] },
      fuji: [-501, 2077, 3040, 577], summit: [1024, 2081],
      pinkBack: [0, 2250, 1702, 306], pinkBackPeriod: 1702,
      pinkFront: [0, 2250, 1533, 306], pinkFrontPeriod: 1533,
      town: [0, 2347, 1179, 209],
      branch: [-195, -73, 748, 730], branchPivot: [195, 496], maxRotation: 4,
      petals: { 'petal-01': [88, 766, 50, 37], 'petal-02': [123, 1402, 45, 43] },
    },
  };
  /** The kit's five loose petals and their pixel sizes. */
  const LOOSE = [[166, 178], [206, 148], [142, 196], [181, 170], [214, 144]];

  // ---------------------------------------------------------------- tuning (SkyTuning.swift)
  const T = {
    period: 480,
    cloudCrossing: { 'cloud-01': 205, 'cloud-02': 150, 'cloud-03': 240, 'cloud-04': 180 },
    cloudCrossingDefault: 200,
    cloudGap: 4,
    strips: [['pink-back', 240], ['pink-front', 150]],
    swayMain: 1.6, swayMainPeriod: 7, swaySlow: 0.6, swaySlowPeriod: 19,
    branchMinDepth: 0.4,
    dawnRedDegrees: 24,
    petalEvery: 4.9, petalCrossing: [17, 26], petalWarmUp: 30,
    petalBob: [6, 11], petalBobPeriod: [3.1, 4.6], petalSpin: [16, 30],
    petalFlipPeriod: [2.2, 3.6], petalFall: [0.18, 0.75],
    lightSweepEdge: 0.05, haloStrength: 0.5, nightLightLift: 0.06,
  };
  const wrap = (x, m) => { if (!(m > 0)) return 0; const r = x % m; return r < 0 ? r + m : r; };
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
  const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); };
  const lerp = (r, f) => r[0] + (r[1] - r[0]) * f;

  // ---------------------------------------------------------------- colours (SkyPalette.swift)
  const STOPS = [0, 0.18, 0.36, 0.52, 0.66, 0.8, 1];
  const KEYFRAMES = [
    [0, [0xF11622, 0xF21722, 0xF41B23, 0xF82526, 0xFA3230, 0xFB4039, 0xFB4A3C]],
    [22, [0xEF3B2B, 0xF2442D, 0xF5532F, 0xF8663A, 0xFA7A45, 0xFB8E50, 0xFB9A57]],
    [45, [0xF2765A, 0xF68A5F, 0xF8A066, 0xF9B672, 0xFAC680, 0xFBD290, 0xFBD99B]],
    [57, [0xE48CA4, 0xEEA6A6, 0xF6BFA8, 0xF8D0AF, 0xF9D8B5, 0xF9DAB8, 0xF9DCBB]],
    [67, [0xA396DC, 0xB2A7DE, 0xD6BFD3, 0xEFD3BF, 0xF8D8B8, 0xF8DAB9, 0xF8DCBD]],
    [77, [0x6DA2D9, 0x86BBE1, 0xAED6E2, 0xD4DCCB, 0xEDD9BF, 0xF5DBBE, 0xF8DEC0]],
    [92, [0x2B7B9C, 0x58A4BA, 0x8CC8CF, 0xBFD1C4, 0xECD6BD, 0xF5DBBE, 0xF8DEC0]],
    [255, [0x2B7B9C, 0x58A4BA, 0x8CC8CF, 0xBFD1C4, 0xECD6BD, 0xF5DBBE, 0xF8DEC0]],
    [267, [0x6A9AC3, 0x8EB9D1, 0xBFD3D1, 0xE9D8C0, 0xF6D3AC, 0xF8CA9A, 0xF9C390]],
    [277, [0xA79ACB, 0xBFA9C6, 0xDDBBB9, 0xF2C2A0, 0xF8B585, 0xFAA874, 0xFBA06C]],
    [286, [0xD5809E, 0xE8919A, 0xF49E84, 0xF8A066, 0xFA9050, 0xFB8045, 0xFB7840]],
    [297, [0xE5203A, 0xEE2432, 0xF42A2E, 0xF8352C, 0xFA4230, 0xFB5034, 0xFB5838]],
    [318, [0x4D2B66, 0x6A3476, 0x8E3F7E, 0xB44B7C, 0xD35B76, 0xE26A72, 0xE8726F]],
    [345, [0x13123E, 0x1D265B, 0x2C3C79, 0x444F91, 0x5A5FA6, 0x8373AD, 0xA682B1]],
    [416, [0x13123E, 0x1D265B, 0x2C3C79, 0x444F91, 0x5A5FA6, 0x8373AD, 0xA682B1]],
    [443, [0x2E2259, 0x4A2F70, 0x744180, 0xA04C82, 0xC85A7A, 0xDF646E, 0xE86A67]],
    [464, [0xDC2440, 0xE8293A, 0xF02F33, 0xF6362F, 0xF9402F, 0xFB4C36, 0xFB553A]],
  ];

  /** sRGB hex → Björn Ottosson's OKLab. */
  function toLab(hex) {
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    const r = lin(((hex >> 16) & 255) / 255), g = lin(((hex >> 8) & 255) / 255), b = lin((hex & 255) / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  /** OKLab → a CSS rgb() string. */
  function labCSS([L, a, b]) {
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    const enc = (v) => { const c = clamp(v, 0, 1); return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); };
    return `rgb(${enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)} ${enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)} ${enc(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)})`;
  }
  const LABS = KEYFRAMES.map(([, hexes]) => hexes.map(toLab));

  /** The seven sky colours (CSS) at palette time `p`. */
  function skyColours(p) {
    p = wrap(p, T.period);
    let i = KEYFRAMES.length - 1;
    while (i > 0 && KEYFRAMES[i][0] > p) i--;
    const j = (i + 1) % KEYFRAMES.length;
    const t0 = KEYFRAMES[i][0], t1 = j === 0 ? T.period : KEYFRAMES[j][0];
    const f = t1 > t0 ? (p - t0) / (t1 - t0) : 0;
    return LABS[i].map((a, n) => { const b = LABS[j][n]; return labCSS([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); });
  }
  const windowLights = (p) => { p = wrap(p, T.period); return 1 - smooth(15, 70, p) + smooth(262, 315, p); };
  const haloAt = (p) => { p = wrap(p, T.period); return smooth(285, 345, p) - smooth(418, 466, p); };
  const sunOrangeAt = (p) => { p = wrap(p, T.period); return p >= 380 ? 1 - smooth(443, T.period, p) : smooth(240, 297, p); };

  // ---------------------------------------------------------------- the sun and moon's wheel (SkyWheel)
  const DEG_PER_S = 360 / T.period;
  function makeWheel(sun, centre, horizon) {
    const radius = sun.w / 2;
    const dx = sun.x + sun.w / 2 - centre.x, dy = centre.y - (sun.y + sun.h / 2);
    const wheelRadius = Math.max(Math.hypot(dx, dy), 1);
    const theta0 = Math.atan2(dx, dy) * 180 / Math.PI;
    const hide = 180 - Math.abs(theta0);
    const step = (radius / wheelRadius) * 180 / Math.PI;
    const half = Math.max(hide - step, 20);
    const touch = Math.min(Math.max(hide - 2 * step, Math.abs(theta0) + 5), half - 5);
    const dawnRed = Math.max(360 - touch, 360 + theta0 - T.dawnRedDegrees);
    const anchors = [[theta0, 0], [0, 92], [touch, 262], [half, 297], [hide, 318], [180, 380],
                     [360 - hide, 443], [dawnRed, 464], [360 + theta0, T.period]];
    const w = {
      centre, wheelRadius, radius, horizon, theta0,
      sunAngle: (t) => theta0 + DEG_PER_S * t,
      point(angle) { const a = angle * Math.PI / 180; return { x: centre.x + wheelRadius * Math.sin(a), y: centre.y - wheelRadius * Math.cos(a) }; },
      aboveHorizon(angle) { return w.point(angle).y - radius < horizon; },
      solar(t) {
        const a = wrap(w.sunAngle(t) - theta0, 360) + theta0;
        for (let i = 1; i < anchors.length; i++) {
          if (a <= anchors[i][0]) {
            const f = (a - anchors[i - 1][0]) / Math.max(anchors[i][0] - anchors[i - 1][0], 1e-9);
            return anchors[i - 1][1] + (anchors[i][1] - anchors[i - 1][1]) * f;
          }
        }
        return 0;
      },
      clockTime(s, day = 0) {
        s = wrap(s, T.period);
        let angle = theta0;
        for (let i = 1; i < anchors.length; i++) {
          if (s <= anchors[i][1]) {
            const f = (s - anchors[i - 1][1]) / Math.max(anchors[i][1] - anchors[i - 1][1], 1e-9);
            angle = anchors[i - 1][0] + (anchors[i][0] - anchors[i - 1][0]) * f;
            break;
          }
        }
        return (angle - theta0) / DEG_PER_S + day * T.period;
      },
    };
    return w;
  }
  const MOMENTS = { sunrise: 0, morning: 45, noon: 92, sunset: 297, twilight: 318, night: 380, dawn: 455 };

  // ---------------------------------------------------------------- placement (SkyPlan)
  const rect = (a) => ({ x: a[0], y: a[1], w: a[2], h: a[3] });

  /** The layout whose shape fits this sky best (log of width ÷ height). */
  function chooseDevice(W, H) {
    const wanted = Math.log(W / Math.max(H, 1));
    let pick = 'wide', best = Infinity;
    for (const [id, L] of Object.entries(LAYOUTS)) {
      const d = Math.abs(Math.log(L.size[0] / L.size[1]) - wanted);
      if (d < best) { best = d; pick = id; }
    }
    return pick;
  }

  function makePlan(W, horizon, device) {
    const L = LAYOUTS[device];
    const [LW, LH] = L.size;
    const k = Math.max(W / LW, horizon / LH);
    const left = (W - LW * k) / 2;
    const ground = (f) => ({ x: left + f[0] * k, y: horizon - (LH - f[1]) * k, w: f[2] * k, h: f[3] * k });
    const ppp = L.ppp;

    const topAnchored = LH * k - horizon;
    const branchBottom = horizon - (LH - (L.branch[1] + L.branch[3])) * k;
    const minDepth = T.branchMinDepth * horizon - branchBottom;
    const hang = Math.max(0, Math.min(Math.max(L.hangDrop * ppp * k, minDepth), topAnchored));

    const sun = ground(L.sun);
    const summit = { x: left + L.summit[0] * k, y: horizon - (LH - L.summit[1]) * k };
    const wheel = makeWheel(sun, { x: summit.x, y: horizon - (LH - L.wheelCentreY) * k }, horizon);

    const pinkTop = Math.min(L.pinkBack[1], L.pinkFront[1]);
    const gap = T.cloudGap * ppp;
    const openBottom = horizon - (LH - pinkTop + gap) * k;
    const clouds = Object.entries(L.clouds).map(([id, c]) => {
      const f = clamp(c[1] / Math.max(pinkTop - gap - c[3], 1), 0, 1);
      const w = c[2] * k, h = c[3] * k;
      return { id, x: left + c[0] * k, y: f * Math.max(0, openBottom - h), w, h,
               crossing: T.cloudCrossing[id] || T.cloudCrossingDefault };
    });

    const strips = T.strips.map(([id, seconds]) => {
      const f = id === 'pink-back' ? L.pinkBack : L.pinkFront;
      const period = id === 'pink-back' ? L.pinkBackPeriod : L.pinkFrontPeriod;
      const r = ground(f);
      return { id, x: r.x, y: r.y, w: period * k, h: r.h, speed: W / seconds };
    });

    const branch = ground(L.branch); branch.y += hang;
    const branchPivot = { x: L.branchPivot[0] / L.branch[2], y: L.branchPivot[1] / L.branch[3] };

    const sprites = Object.entries(L.petals).map(([id, p]) => ({ src: `${device}/${id}`, w: p[2] * k, h: p[3] * k }));
    const petalWidth = Math.max(...sprites.map((s) => s.w));
    const petalKinds = sprites.concat(LOOSE.map((s, i) => ({ src: `petals/loose-0${i + 1}`, w: petalWidth, h: petalWidth * s[1] / s[0] })));
    const town = ground(L.town);

    return {
      W, horizon, device, k, pointScale: k * ppp, sun, wheel, clouds, strips, town,
      fuji: ground(L.fuji), branch, branchPivot, maxSway: L.maxRotation,
      petalKinds, petalFade: horizon - town.h * 0.85, petalFadeLength: town.h * 0.35,
    };
  }

  // ---------------------------------------------------------------- motion (SkyState)
  function cloudX(minX, width, win, speed, t) {
    const start = minX >= win ? -width : minX;
    const raw = start + speed * t;
    if (raw < -width) return raw;
    return wrap(raw + width, win + width) - width;
  }
  const hash = (x) => { const v = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
  const PETAL_VIEWS = Math.ceil(T.petalCrossing[1] * 1.25 / T.petalEvery) + 2;

  /** The petals at stream time `t`: one slot per view, as in the app. */
  function petals(plan, t) {
    const k = plan.pointScale, W = plan.W, kinds = plan.petalKinds, r = plan.branch;
    const yTop = 6;
    const yLimit = Math.max(yTop + 4, plan.petalFade - plan.petalFadeLength - 10);
    const xMin = Math.min(Math.max(4, r.x + 0.3 * r.w), 0.3 * W);
    const xMax = Math.max(xMin + 10, Math.min(0.5 * W, r.x + 0.85 * r.w));
    const yMin = Math.min(Math.max(r.y + 0.35 * r.h, yTop), yLimit);
    const yMax = Math.min(Math.max(r.y + 0.85 * r.h, yMin), yLimit);
    const out = [];
    for (let i = 0; i < PETAL_VIEWS; i++) out.push({ src: kinds[i % kinds.length].src, x: 0, y: 0, w: 0, h: 0, angle: 0, flip: 1, opacity: 0 });
    if (t < 0 || !kinds.length) return out;
    const every = T.petalEvery;
    const newest = Math.floor(t / every);
    for (let j = Math.max(0, newest - PETAL_VIEWS + 1); j <= newest; j++) {
      const tau = t - j * every;
      if (tau < 0) continue;
      const h = []; for (let n = 0; n < 8; n++) h.push(hash(j * (3.17 + n * 1.618) + n * 11.9));
      const kind = kinds[j % kinds.length];
      const sc = 0.85 + 0.3 * h[2];
      const w = kind.w * sc, hh = kind.h * sc;
      const fx = xMin + (xMax - xMin) * h[0] - w / 2;
      const fy = yMin + (yMax - yMin) * h[1] - hh / 2;
      const angle0 = h[2] * 360;
      const crossing = lerp(T.petalCrossing, h[3]);
      const speed = W / crossing;
      const leave = Math.max((W + w - fx) / speed, 1);
      const depth = lerp(T.petalFall, h[4]);
      const sink = depth * Math.max(0, plan.petalFade - (fy + hh / 2)) / leave;
      const phase = 2 * Math.PI * h[5];
      const bob = lerp(T.petalBob, h[6]) * k;
      const bobPeriod = lerp(T.petalBobPeriod, h[7]);
      const spin = lerp(T.petalSpin, h[3]) * (j % 2 === 0 ? 1 : -1);
      const flipPeriod = lerp(T.petalFlipPeriod, h[5]);
      const dx = speed * tau + 0.5 * bob * (Math.sin(2 * Math.PI * tau / (bobPeriod * 1.7) + phase) - Math.sin(phase));
      const dy = sink * tau + bob * (Math.sin(2 * Math.PI * tau / bobPeriod + phase) - Math.sin(phase));
      const x = fx + dx, y = fy + dy;
      if (x > W) continue;
      const fadeIn = smooth(0, 0.9, tau);
      const fadeOut = 1 - smooth(plan.petalFade - plan.petalFadeLength, plan.petalFade, y + hh / 2);
      const angle = angle0 + spin * tau + 15 * (Math.sin(2 * Math.PI * tau / (bobPeriod * 1.3) + phase) - Math.sin(phase));
      const flip = 0.3 + 0.7 * Math.abs(Math.cos(Math.PI * tau / flipPeriod));
      out[j % PETAL_VIEWS] = { src: kind.src, x, y, w, h: hh, angle, flip, opacity: fadeIn * fadeOut };
    }
    return out;
  }

  // ---------------------------------------------------------------- the clock (SkyClock, SkyOptions)
  const query = new URLSearchParams(location.search);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const options = (() => {
    const moment = MOMENTS[(query.get('sky') || '').toLowerCase()];
    const time = parseFloat(query.get('skytime'));
    const start = Number.isFinite(time) ? { clock: time } : { solar: moment !== undefined ? moment : MOMENTS.noon };
    const sp = parseFloat(query.get('skyspeed'));
    const speed = Number.isFinite(sp) ? Math.max(0, sp) : 1;
    const chosen = Number.isFinite(time) || moment !== undefined;
    const pinned = speed === 0 || (chosen && !['1', 'yes', 'true'].includes((query.get('skylive') || '').toLowerCase()));
    return { start, speed, pinned, testing: chosen || Number.isFinite(sp) };
  })();
  const startTime = (wheel) => ('solar' in options.start ? wheel.clockTime(options.start.solar) : options.start.clock);

  /** Foreground seconds of sky so far: carried across pages in this tab, stopped while hidden. */
  const clock = (() => {
    const KEY = 'riichi-sky-elapsed';
    let banked = 0;
    if (!options.testing) { try { banked = parseFloat(sessionStorage.getItem(KEY)) || 0; } catch (e) { /* private mode */ } }
    let resumed = document.hidden ? null : performance.now();
    const elapsed = () => banked + (resumed === null ? 0 : (performance.now() - resumed) / 1000);
    const save = () => { if (!options.testing) { try { sessionStorage.setItem(KEY, String(elapsed())); } catch (e) { /* ignore */ } } };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { banked = elapsed(); resumed = null; save(); } else if (resumed === null) { resumed = performance.now(); }
    });
    window.addEventListener('pagehide', save);
    return { elapsed };
  })();

  // ---------------------------------------------------------------- drawing
  const ASSETS = document.currentScript ? new URL('assets/sky/', document.currentScript.src).href : 'assets/sky/';
  const src = (name) => `${ASSETS}${name}.avif`;
  const loaded = new Map();      // url → Promise<HTMLImageElement>
  function load(url) {
    if (!loaded.has(url)) {
      loaded.set(url, new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img));
        img.onerror = reject;
        img.src = url;
      }));
    }
    return loaded.get(url);
  }

  /** The sun tinted deeper orange (the app's colorMultiply(1, 0.66, 0.45)), made once. */
  function orangeSun(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { p[i + 1] *= 0.66; p[i + 2] *= 0.45; }
    g.putImageData(d, 0, 0);
    return c.toDataURL();
  }

  /** The soft glow round the lit windows (SkyHalo): the lights at ¼ size, blurred (σ 4 px, three
   * box passes) and their alpha × 2.4, made once. */
  function halo(img) {
    const w = Math.max(1, Math.round(img.naturalWidth / 4)), h = Math.max(1, Math.round(img.naturalHeight / 4));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data;
    const n = w * h, ch = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) {          // premultiplied, as Core Image blurs
      const a = p[i * 4 + 3] / 255;
      ch[0][i] = p[i * 4] * a; ch[1][i] = p[i * 4 + 1] * a; ch[2][i] = p[i * 4 + 2] * a; ch[3][i] = a;
    }
    const tmp = new Float32Array(n), R = 4;   // box radius 4, three passes ≈ Gaussian σ 4; edges clamp
    const pass = (src, dst, along) => {
      const len = along ? w : h, lines = along ? h : w;
      for (let l = 0; l < lines; l++) {
        const at = (q) => (along ? l * w + clamp(q, 0, w - 1) : clamp(q, 0, h - 1) * w + l);
        let sum = 0;
        for (let q = -R; q <= R; q++) sum += src[at(q)];
        for (let q = 0; q < len; q++) {
          dst[along ? l * w + q : q * w + l] = sum / (2 * R + 1);
          sum += src[at(q + R + 1)] - src[at(q - R)];
        }
      }
    };
    for (const a of ch) for (let r = 0; r < 3; r++) { pass(a, tmp, true); pass(tmp, a, false); }
    for (let i = 0; i < n; i++) {
      const a = ch[3][i];
      const un = a > 1e-4 ? 1 / a : 0;
      p[i * 4] = ch[0][i] * un; p[i * 4 + 1] = ch[1][i] * un; p[i * 4 + 2] = ch[2][i] * un;
      p[i * 4 + 3] = clamp(a * 2.4, 0, 1) * 255;
    }
    g.putImageData(d, 0, 0);
    return c.toDataURL();
  }

  const el = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
  const box = (e, w, h) => { e.style.width = `${w}px`; e.style.height = `${h}px`; };
  const move = (e, x, y, extra = '') => { e.style.transform = `translate3d(${x}px, ${y}px, 0)${extra}`; };

  class Sky {
    constructor(host) {
      this.host = host;
      this.layer = document.createElement('div');
      this.layer.className = 'sky-layers';
      host.prepend(this.layer);
      this.layer.setAttribute('aria-hidden', 'true');
      this.plan = null;
      this.gradient = '';
      this.visible = true;
      new ResizeObserver(() => this.layout()).observe(host);
      new IntersectionObserver((es) => { this.visible = es[es.length - 1].isIntersecting; }).observe(host);
      this.layout();
    }

    horizon() {
      const mark = this.host.querySelector('[data-sky-horizon]');
      if (mark) return mark.offsetTop + 2;
      return this.host.clientHeight - (parseFloat(this.host.dataset.skyInset) || 0) + 2;
    }

    layout() {
      const W = this.host.clientWidth, H = this.horizon();
      if (W < 2 || H < 2) return;
      if (this.plan && this.plan.W === W && this.plan.horizon === H) return;
      const device = chooseDevice(W, H);
      if (this.plan && this.plan.device === device) {
        this.token = {}; this.pending = null;       // drop any build for a layout no longer wanted
        this.plan = makePlan(W, H, device);
        this.place();
      } else if (this.pending !== device) {
        this.build(device);
      }
    }

    /** The sky's colours at this moment, behind the header until the pictures are ready. */
    tint(plan) {
      const base = startTime(plan.wheel);
      const t = options.pinned || reduceMotion.matches ? base : base + clock.elapsed() * options.speed;
      this.host.style.backgroundImage = `linear-gradient(${skyColours(plan.wheel.solar(t)).map((c, i) => `${c} ${STOPS[i] * 100}%`).join(', ')})`;
    }

    /** Makes the layers for a layout, back to front, and shows them once every picture is ready. */
    build(device) {
      const token = (this.token = {});
      this.pending = device;
      const d = device, L = LAYOUTS[d];
      const plan0 = makePlan(Math.max(this.host.clientWidth, 2), Math.max(this.horizon(), 2), d);
      this.tint(plan0);
      const names = ['sun', 'moon', ...Object.keys(L.clouds), 'mount-fuji', 'pink-back', 'pink-front', 'town', 'window-lights', 'cherry-branch'];
      const urls = names.map((n) => src(`${d}/${n}`)).concat(plan0.petalKinds.map((p) => src(p.src)));
      Promise.all(urls.map(load)).then((imgs) => {
        if (token !== this.token) return;
        this.pending = null;
        // Measured now, not when the build started: the header may have changed size meanwhile.
        const plan = makePlan(Math.max(this.host.clientWidth, 2), Math.max(this.horizon(), 2), d);
        // Odd-sized pictures carry one extra edge-copied row or column (make-web-sky.swift), so
        // each element is that much bigger than its kit frame: the kit's own pixels then land
        // exactly on the frame, as in the app, and the extra one falls just outside it.
        const frames = { sun: L.sun, moon: L.sun, 'mount-fuji': L.fuji, 'pink-back': L.pinkBack, 'pink-front': L.pinkFront,
                         town: L.town, 'window-lights': L.town, 'cherry-branch': L.branch, ...L.clouds };
        this.grow = {};
        names.forEach((n, i) => { const f = frames[n]; this.grow[n] = [imgs[i].naturalWidth / f[2], imgs[i].naturalHeight / f[3]]; });
        plan.petalKinds.forEach((kind, i) => {
          const im = imgs[names.length + i];
          const id = kind.src.split('/')[1];
          const f = kind.src.startsWith('petals/') ? [0, 0, ...LOOSE[Number(id.slice(-1)) - 1]] : L.petals[id];
          this.grow[kind.src] = [im.naturalWidth / f[2], im.naturalHeight / f[3]];
        });
        const img = Object.fromEntries(names.map((n, i) => [n, imgs[i]]));
        const root = document.createElement('div');
        root.className = 'sky-root';
        const pic = (name, cls) => { const e = el('img', `sky-${cls || name}`, root); e.alt = ''; e.src = img[name].src; return e; };
        this.els = {
          root,
          gradient: el('div', 'sky-gradient', root),
          sun: pic('sun'),
          sunOrange: (() => { const e = el('img', 'sky-sun-orange', root); e.alt = ''; e.src = orangeSun(img.sun); return e; })(),
          moon: pic('moon'),
          clouds: Object.keys(L.clouds).map((n) => pic(n, 'cloud')),
          fuji: pic('mount-fuji', 'fuji'),
          strips: ['pink-back', 'pink-front'].map((n) => [pic(n, 'strip'), pic(n, 'strip')]),
          townBase: el('div', 'sky-town-base', root),
          town: pic('town'),
          halo: (() => { const e = el('img', 'sky-halo', root); e.alt = ''; e.src = halo(img['window-lights']); return e; })(),
          lights: pic('window-lights', 'lights'),
          branch: pic('cherry-branch', 'branch'),
          petals: Array.from({ length: PETAL_VIEWS }, () => { const e = el('img', 'sky-petal', root); e.alt = ''; return e; }),
        };
        this.layer.replaceChildren(root);
        this.plan = plan;
        this.gradient = '';
        this.place();
        this.frame(true);
        this.host.classList.add('sky-ready');
        Sky.start();
      }).catch(() => { if (token === this.token) { this.host.style.backgroundImage = ''; this.host.classList.add('sky-failed'); } });   // the still picture instead
    }

    /** Sizes every layer for the current plan (positions that never move are set here too). */
    place() {
      const p = this.plan, e = this.els;
      if (!e) return;
      box(e.root, p.W, p.horizon + 2);
      box(e.gradient, p.W, p.horizon + 2);
      const g = (n) => this.grow[n] || [1, 1];
      const fit = (el2, n, w, h, extra = 0) => box(el2, w * g(n)[0] + extra, h * g(n)[1]);
      fit(e.sun, 'sun', p.sun.w, p.sun.h); fit(e.sunOrange, 'sun', p.sun.w, p.sun.h); fit(e.moon, 'moon', p.sun.w, p.sun.h);
      p.clouds.forEach((c, i) => fit(e.clouds[i], c.id, c.w, c.h));
      fit(e.fuji, 'mount-fuji', p.fuji.w, p.fuji.h); move(e.fuji, p.fuji.x, p.fuji.y);
      p.strips.forEach((s, i) => e.strips[i].forEach((c) => fit(c, s.id, s.w, s.h, 1 / (window.devicePixelRatio || 1))));
      box(e.townBase, p.W, 2); move(e.townBase, 0, p.horizon - 1);
      fit(e.town, 'town', p.town.w, p.town.h); fit(e.lights, 'window-lights', p.town.w, p.town.h);
      fit(e.halo, 'window-lights', p.town.w, p.town.h);
      for (const t of [e.town, e.halo, e.lights]) move(t, p.town.x, p.town.y);
      fit(e.branch, 'cherry-branch', p.branch.w, p.branch.h);
      e.branch.style.transformOrigin = `${p.branchPivot.x * p.branch.w}px ${p.branchPivot.y * p.branch.h}px`;
      this.frame(true);
    }

    /** Everything that moves, at this moment. */
    frame(force) {
      const p = this.plan, e = this.els;
      if (!p || !e || (!force && !this.visible)) return;
      const still = options.pinned || reduceMotion.matches;
      const wheel = p.wheel;
      const base = startTime(wheel);
      const real = clock.elapsed();
      const t = still ? base : base + real * options.speed;
      const m = still ? t : real;
      const s = wheel.solar(t);

      const colours = skyColours(s);
      const g = colours.map((c, i) => `${c} ${(STOPS[i] * 100).toFixed(1)}%`).join(', ');
      if (g !== this.gradient) {
        this.gradient = g;
        e.gradient.style.backgroundImage = `linear-gradient(${g})`;
        e.gradient.style.backgroundImage = `linear-gradient(in oklab, ${g})`;   // kept only where supported
      }

      // Sun and moon: opposite ends of the turning wheel.
      const a = wheel.sunAngle(t), r = p.sun.w / 2;
      const sc = t === 0 ? { x: p.sun.x + r, y: p.sun.y + r } : wheel.point(a);
      const sunUp = wheel.aboveHorizon(a);
      const orange = sunOrangeAt(s);
      e.sun.style.visibility = sunUp ? 'visible' : 'hidden';
      move(e.sun, sc.x - r, sc.y - r);
      e.sunOrange.style.visibility = sunUp && orange > 0.001 ? 'visible' : 'hidden';
      e.sunOrange.style.opacity = (orange * 0.85).toFixed(3);
      move(e.sunOrange, sc.x - r, sc.y - r);
      const mc = wheel.point(a + 180);
      e.moon.style.visibility = wheel.aboveHorizon(a + 180) ? 'visible' : 'hidden';
      move(e.moon, mc.x - r, mc.y - r);

      p.clouds.forEach((c, i) => move(e.clouds[i], cloudX(c.x, c.w, p.W, p.W / c.crossing, t), c.y));
      p.strips.forEach((s2, i) => {
        const off = wrap(s2.speed * t, s2.w);
        e.strips[i].forEach((c, j) => move(c, s2.x + off + (j - 1) * s2.w, s2.y));
      });

      // Window lights: a soft-edged sweep across the town, from the right.
      const lights = windowLights(s), glow = haloAt(s);
      let mask = 'none';
      if (lights < 0.999) {
        const edge = T.lightSweepEdge;
        if (s < T.period / 2) {
          const b = -edge + lights * (1 + 2 * edge);
          mask = `linear-gradient(to right, #000 ${((b - edge) * 100).toFixed(2)}%, transparent ${((b + edge) * 100).toFixed(2)}%)`;
        } else {
          const b = 1 + edge - lights * (1 + 2 * edge);
          mask = `linear-gradient(to right, transparent ${((b - edge) * 100).toFixed(2)}%, #000 ${((b + edge) * 100).toFixed(2)}%)`;
        }
      }
      for (const x of [e.lights, e.halo]) { x.style.webkitMaskImage = mask; x.style.maskImage = mask; }
      e.lights.style.visibility = lights > 0.001 ? 'visible' : 'hidden';
      e.lights.style.filter = glow > 0.001 ? `brightness(${(1 + T.nightLightLift * glow).toFixed(3)})` : 'none';
      e.halo.style.visibility = glow > 0.001 && lights > 0.001 ? 'visible' : 'hidden';
      e.halo.style.opacity = (glow * T.haloStrength).toFixed(3);

      // The branch: a main swing of about 7 s plus a slower one.
      const sway = T.swayMain * Math.sin(2 * Math.PI * m / T.swayMainPeriod) + T.swaySlow * Math.sin(2 * Math.PI * m / T.swaySlowPeriod);
      move(e.branch, p.branch.x, p.branch.y, ` rotate(${clamp(sway, -p.maxSway, p.maxSway).toFixed(3)}deg)`);

      // Petals: none in a still sky (a petal is only ever shown blowing across).
      const list = still ? null : petals(p, m + T.petalWarmUp);
      e.petals.forEach((img, i) => {
        const q = list && list[i];
        if (!q || q.opacity <= 0.001) { img.style.visibility = 'hidden'; return; }
        const url = src(q.src);
        if (img.dataset.src !== url) { img.dataset.src = url; img.src = url; }
        img.style.visibility = 'visible';
        const gr = this.grow[q.src] || [1, 1];
        box(img, q.w * gr[0], q.h * gr[1]);
        img.style.transformOrigin = `${q.w / 2}px ${q.h / 2}px`;      // the kit frame's centre
        img.style.opacity = q.opacity.toFixed(3);
        move(img, q.x, q.y, ` rotate(${q.angle.toFixed(2)}deg) scaleX(${q.flip.toFixed(3)})`);
      });
    }

    static start() {
      if (Sky.running) return;
      Sky.running = true;
      let last = 0;
      const tick = (now) => {
        requestAnimationFrame(tick);
        if (document.hidden || now - last < 1000 / 30 - 2) return;
        last = now;
        if (options.pinned || reduceMotion.matches) return;
        for (const s of Sky.all) s.frame(false);
      };
      requestAnimationFrame(tick);
      reduceMotion.addEventListener?.('change', () => Sky.all.forEach((s) => s.frame(true)));
    }
  }
  Sky.all = [];

  const boot = () => document.querySelectorAll('[data-sky]').forEach((h) => Sky.all.push(new Sky(h)));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
