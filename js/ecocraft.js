/* 에코크래프트: 1인칭 복셀 생존·건축 게임. 자원을 캐고 조합해 시든 섬을 되살린다. (엔진: ecocraft-world.js) */
(function (Eco) {
  const { h } = Eco.ui;
  const DAY = 540, REACH = 5.2, SLOTS = 36;
  const MODES = { adv: { name: '모험', key: 'adv' }, cre: { name: '크리에이티브', key: 'cre' } };
  const wKey = m => 'ecoai.ec2.' + m + '.' + Eco.store.key;
  const load = m => { try { return JSON.parse(localStorage.getItem(wKey(m)) || 'null'); } catch (e) { return null; } };
  const meta = () => { const M = Eco.store.get().meta; return M.ec2 = M.ec2 || { ach: {}, hp: 0 }; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* 제작법: [결과, 개수, 재료, 필요한 장치] */
  const RECIPES = [
    ['planks', 4, { log: 1 }], ['stick', 4, { planks: 2 }], ['bench', 1, { planks: 4 }], ['torch', 4, { stick: 1, coal: 1 }], ['compost', 2, { leaves: 4, dirt: 1 }], ['compost', 2, { pine: 4, dirt: 1 }], ['compost', 2, { maple: 4, dirt: 1 }],
    ['pick1', 1, { planks: 3, stick: 2 }, 'bench'], ['axe1', 1, { planks: 3, stick: 2 }, 'bench'], ['shovel1', 1, { planks: 1, stick: 2 }, 'bench'], ['tongs', 1, { stick: 4 }, 'bench'], ['pick2', 1, { cobble: 3, stick: 2 }, 'bench'], ['axe2', 1, { cobble: 3, stick: 2 }, 'bench'], ['pick3', 1, { iron: 3, stick: 2 }, 'bench'], ['can_water', 1, { can: 3 }, 'bench'], ['broom', 1, { stick: 3, leaves: 6 }, 'bench'],
    ['furnace', 1, { cobble: 8 }, 'bench'], ['bag', 1, { planks: 3, leaves: 6 }, 'bench'], ['birdhouse', 1, { planks: 4, stick: 2 }, 'bench'], ['beehive', 1, { planks: 4, flowerY: 2 }, 'bench'], ['brick', 4, { cobble: 4 }, 'bench'], ['jam', 1, { berries: 4 }, 'bench'],
    ['solarOven', 1, { glass: 2, iron: 2, copper: 1 }, 'bench'], ['recycler', 1, { iron: 2, cobble: 4 }, 'bench'], ['solar', 1, { glass: 3, copper: 2, crystal: 1 }, 'bench'], ['wind', 1, { iron: 3, copper: 1, plastic: 2 }, 'bench'], ['lamp', 2, { glass: 1, copper: 1, crystal: 1 }, 'bench'], ['purifier', 1, { sand: 3, coal: 1, plastic: 2, iron: 1 }, 'bench'],
    ['iron', 1, { rawIron: 1 }, 'heat'], ['copper', 1, { rawCopper: 1 }, 'heat'], ['glass', 2, { sand: 2 }, 'heat'], ['stone', 2, { cobble: 2 }, 'heat'], ['roast', 1, { mushroom: 1 }, 'heat'],
    ['iron', 1, { can: 3 }, 'recycler'], ['planks', 3, { paper: 3 }, 'recycler'], ...['white', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'black'].map(c => ['re_' + c, 4, { plastic: 2 }, 'recycler'])
  ];
  const STN = { bench: '제작대', heat: '화로 또는 태양열 화로', recycler: '재활용기' };

  /* 도전 과제 */
  const ACH = [
    ['log', '첫 원목', '시든 땅에 서 있는 마른 나무를 캐요', 'log', c => c.got.log >= 1], ['planks', '목수의 시작', '가방(E)에서 나무판자를 만들어요', 'planks', c => c.made.planks], ['bench', '제작대', '제작대를 만들어 땅에 놓아요', 'bench', c => c.put.bench],
    ['tongs', '집게 준비!', '제작대 옆에서 쓰레기 집게를 만들어요', 'tongs', c => c.made.tongs], ['trash10', '섬 청소부', '쓰레기 더미 10개를 치워요', 'tPlastic', c => c.trash >= 10], ['pick', '첫 곡괭이', '나무 곡괭이를 만들어요', 'pick1', c => c.made.pick1],
    ['stone', '돌 캐기', '조약돌 8개를 모아요', 'cobble', c => c.got.cobble >= 8], ['coal', '검은 돌', '석탄을 캐요 (동굴이나 산에 많아요)', 'coal', c => c.got.coal], ['torch', '어둠을 밝혀요', '횃불을 만들어요', 'torch', c => c.made.torch],
    ['plant', '작은 약속', '묘목을 심어요 (나뭇잎에서 나와요)', 'sapling', c => c.put.sapling], ['tree3', '나무 세 그루', '심은 나무 3그루를 키워요', 'leaves', c => c.grown >= 3], ['can', '물 주기', '캔 3개로 물뿌리개를 만들어요', 'can_water', c => c.made.can_water],
    ['smog', '맑은 공기', '밤에 나오는 스모그 몬스터를 정화해요', 'broom', c => c.smog >= 1], ['sleep', '굿나잇', '침낭을 만들어 밤을 보내요', 'bag', c => c.slept], ['furnace', '뜨거운 화로', '화로를 놓아요', 'furnace', c => c.put.furnace],
    ['iron', '철의 시대', '철 주괴를 만들어요', 'iron', c => c.made.iron], ['recycle', '다시 태어난 자원', '재활용기로 재생 블록을 만들어요', 're_green', c => Object.keys(c.made).some(k => k.startsWith('re_'))], ['solaroven', '석탄 없이도!', '태양열 화로를 놓아요', 'solarOven', c => c.put.solarOven],
    ['purify', '다시 맑은 물', '정화기로 오염된 연못을 모두 정화해요', 'purifier', (c, w) => w.init.dirty > 0 && w.cnt.dirty === 0], ['crystal', '깊은 곳의 빛', '철 곡괭이로 에너지 수정을 캐요', 'crystal', c => c.got.crystal], ['energy', '깨끗한 에너지', '태양광 패널이나 풍력 발전기를 세워요', 'solar', c => c.put.solar || c.put.wind],
    ['lamp', 'LED 마을', '깨끗한 에너지로 램프를 켜요', 'lampOn', c => c.lamp], ['home', '새들의 집', '새집을 달아요', 'birdhouse', c => c.put.birdhouse], ['dex', '동물 도감', '동물 친구 5종과 인사해요', 'apple', c => Object.keys(c.dex).length >= 5], ['half', '돌아온 초록', '생태 건강도 50%', 'grass', (c, w, hp) => hp >= 50], ['full', '지구지킴이', '생태 건강도 100%! 섬을 완전히 되살려요', 'flowerR', (c, w, hp) => hp >= 100]
  ];
  const ANIMALS = {
    rabbit: { n: '토끼', at: 10, c: '#d9c3a5', say: '풀과 새싹을 먹는 초식동물이야. 풀밭이 넓어져서 돌아왔어!' }, squirrel: { n: '다람쥐', at: 20, c: '#a8622f', say: '도토리를 땅에 묻고 잊어버리면 거기서 새 나무가 자라기도 해!' },
    butterfly: { n: '나비', at: 25, c: '#f2a13a', fly: 1, say: '꽃가루를 옮겨서 꽃과 열매가 생기게 도와줘.' }, bird: { n: '박새', at: 30, c: '#5d86b8', fly: 1, need: c => c.birdhouse > 0, say: '새집 고마워! 나무를 갉아 먹는 벌레는 내가 잡아 줄게.' },
    frog: { n: '개구리', at: 15, c: '#58ad4e', need: (c, i) => c.dirty < i.dirty * .4, say: '난 깨끗한 물에서만 살아. 물이 맑아졌다는 신호야!' }, fox: { n: '여우', at: 45, c: '#e37a2f', say: '먹이가 되는 작은 동물이 많아져야 나도 살 수 있어. 먹이사슬이야!' }, bee: { n: '꿀벌', at: 35, c: '#f3c02e', fly: 1, need: c => c.beehive > 0, say: '우리가 먹는 과일과 채소는 대부분 벌이 꽃가루를 옮겨 줘서 열려!' }, deer: { n: '고라니', at: 60, c: '#b98a5a', big: 1, say: '숲이 이어져 있어야 안전하게 다닐 수 있어. 돌아올 숲을 만들어 줘서 고마워.' }
  };

  function start(host, mode, dev, exit) {
    const EC = Eco.EC, { B, ITEMS, W, H, SOLID, inside, I } = EC, cre = mode === 'cre', touch = dev === 'touch';
    const sv = load(mode), seed = sv ? sv.seed : (Math.random() * 1e9 | 0); const w = EC.World(seed, cre, sv && sv.edits);
    const st = Object.assign({ hp: 20, food: 20, time: .06, carbon: 60, sap: [], sel: 0, peace: false, eco: 0, c: {} }, sv ? sv.st : {});
    st.c = Object.assign({ got: {}, made: {}, put: {}, dex: {}, trash: 0, grown: 0, smog: 0, slept: 0, lamp: 0 }, st.c);
    const opt = Object.assign({ sens: 1, view: touch ? 48 : 64 }, (() => { try { return JSON.parse(localStorage.getItem('ecoai.ec2.opt') || '{}'); } catch (e) { return {}; } })()); const saveOpt = () => { try { localStorage.setItem('ecoai.ec2.opt', JSON.stringify(opt)); } catch (e) { } };
    const inv = sv && sv.inv ? sv.inv : Array(SLOTS).fill(null); if (!sv) { if (cre) ['grass', 'planks', 'brick', 'glass', 'log', 're_red', 're_blue', 'sapling', 'torch'].forEach((k, i) => inv[i] = { id: B[k], n: 64 }); else inv[0] = { id: B.apple, n: 5 }; }
    const P = { x: w.spawn[0], y: w.spawn[1], z: w.spawn[2], vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -.1, fly: false, ground: false, water: false, fall: 0 }; if (sv && sv.p) [P.x, P.y, P.z, P.yaw, P.pitch] = sv.p;
    let alive = true, paused = false, near = {}, dirtySave = false, raf;

    /* ── 화면 ── */
    const wrap = h('div.ec2' + (touch ? '.touch.max' : '')); host.append(wrap);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd4f7); scene.fog = new THREE.Fog(0x9fd4f7, 30, 60);
    const cam = new THREE.PerspectiveCamera(72, 1.6, .08, 220); cam.rotation.order = 'YXZ';
    const ren = new THREE.WebGLRenderer({ antialias: !touch, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75)); wrap.append(ren.domElement); const el = ren.domElement;
    const amb = new THREE.AmbientLight(0xffffff, .7), sunL = new THREE.DirectionalLight(0xffffff, .55); sunL.position.set(30, 60, 20); scene.add(amb, sunL, w.group);
    const size = () => { const a = wrap.clientWidth || 800, b = wrap.clientHeight || 500; ren.setSize(a, b, false); cam.aspect = a / b; cam.updateProjectionMatrix(); }; const ro = new ResizeObserver(size); ro.observe(wrap); size();
    for (let i = 0; i < EC.NC * EC.NC; i++) w.dirty.add(i);

    /* 하늘 */
    const basic = c => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true }); const sun = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), basic(0xfff3b0)), moon = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), basic(0xe8eefc)); scene.add(sun, moon);
    const stars = (() => { const p = [], r = EC.rng(5); for (let i = 0; i < 420; i++) { const a = r() * 6.283, b = Math.acos(r() * 1.9 - .95); p.push(Math.sin(b) * Math.cos(a) * 150, Math.cos(b) * 150, Math.sin(b) * Math.sin(a) * 150); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })); })(); scene.add(stars);
    const clouds = (() => { const r = EC.rng(9), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .78, fog: false }), 90), M = new THREE.Matrix4(); for (let i = 0; i < 30; i++) { const x = r() * 260 - 130, z = r() * 260 - 130; for (let k = 0; k < 3; k++) { M.makeScale(10 + r() * 12, 2, 7 + r() * 8); M.setPosition(x + r() * 12 - 6, 0, z + r() * 10 - 5); m.setMatrixAt(i * 3 + k, M); } } m.position.set(W / 2, 62, W / 2); return m; })(); scene.add(clouds);
    /* 섬 둘레 바다 */
    const seaM = new THREE.MeshLambertMaterial({ color: 0x3f93dd, transparent: true, opacity: .85 }); [[0, -130, W + 520, 260], [0, W + 130, W + 520, 260], [-130, W / 2, 260, W], [W + 130, W / 2, 260, W]].forEach((s, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s[2], s[3]), seaM); m.rotation.x = -Math.PI / 2; m.position.set(i < 2 ? W / 2 : s[0], EC.SEA + .88, s[1]); scene.add(m); });

    /* 선택 상자·금·가루 */
    const sel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: .65 })); sel.visible = false; scene.add(sel);
    const cracks = [0, 1, 2, 3, 4].map(k => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), r = EC.rng(31); g.fillStyle = 'rgba(15,12,10,.75)'; for (let i = 0; i < 3 + k * 2; i++) { let x = 8, y = 8; const a = r() * 6.28; for (let j = 0; j < 2 + k * 2; j++) { g.fillRect(x | 0, y | 0, 1, 1); x += Math.cos(a + r() - .5); y += Math.sin(a + r() - .5); } } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; });
    const crack = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({ map: cracks[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); crack.visible = false; scene.add(crack);
    const PN = 70, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.11, .11, .11), new THREE.MeshLambertMaterial(), PN), bit = []; bits.frustumCulled = false; const M4 = new THREE.Matrix4(), COL = new THREE.Color(); for (let i = 0; i < PN; i++) { bit.push({ t: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0 }); bits.setColorAt(i, COL); } scene.add(bits); let bi = 0;
    const burst = (x, y, z, rgb, n = 12, up = 3) => { for (let k = 0; k < n; k++) { const i = bi++ % PN, b = bit[i]; b.t = .5 + Math.random() * .4; b.x = x + Math.random() - .5; b.y = y + Math.random() - .5; b.z = z + Math.random() - .5; b.vx = (Math.random() - .5) * 3; b.vz = (Math.random() - .5) * 3; b.vy = Math.random() * up; const f = .8 + Math.random() * .35; COL.setRGB(rgb[0] / 255 * f, rgb[1] / 255 * f, rgb[2] / 255 * f); bits.setColorAt(i, COL); } bits.instanceColor.needsUpdate = true; };
    const colOf = b => EC.atlas().avg[ITEMS[b].t[1]] || [150, 150, 150];

    /* ── HUD ── */
    const D = (c, ...k) => h('div.' + c, ...k), icon = (id, cls) => h('img.' + (cls || 'ic'), { src: EC.icon(id), alt: '', draggable: 'false' });
    const goal = D('ec2-goal'), log = D('ec2-log'), hearts = D('ec2-bar'), foods = D('ec2-bar.r'), hot = D('ec2-hot'), name = D('ec2-name'), hand = h('img.ec2-hand', { alt: '' }), hurt = D('ec2-hurt'), aqua = D('ec2-aqua'), map = h('canvas.ec2-map', { width: 72, height: 72 }), ecoB = D('ec2-eco'), clock = D('ec2-clock');
    const btn = (t, fn, cls) => h('button.ec2-b' + (cls || ''), { type: 'button', onclick: e => { e.stopPropagation(); fn(); e.currentTarget && e.currentTarget.blur(); } }, t);
    const vit = D('ec2-vit', hearts, foods); if (cre) vit.style.display = 'none';
    wrap.append(aqua, hurt, hand, D('ec2-cross'), D('ec2-tl', goal, ecoB), D('ec2-tr', D('ec2-btns', btn('🎒 가방', () => openBag()), btn('☰ 메뉴', () => openMenu())), map, clock), log, D('ec2-bottom', name, vit, hot));
    function say(t, k) { const m = D('ec2-line' + (k ? '.' + k : ''), t); log.append(m); while (log.children.length > 5) log.firstChild.remove(); setTimeout(() => { m.classList.add('off'); setTimeout(() => m.remove(), 500); }, 5200); }
    const snd = n => Eco.ui.sfx(n), thud = (f, d = .07, ty = 'triangle', v = .07) => { if (Eco.store.get().settings.sound) Eco.ui.tone(f, d, ty, v); };
    let nameT = 0; const showName = () => { const s = inv[st.sel]; name.textContent = s ? ITEMS[s.id].name : ''; nameT = 1.6; name.style.opacity = 1; };
    function drawHot() {
      hot.innerHTML = ''; for (let i = 0; i < 9; i++) { const s = inv[i]; hot.append(h('button.ec2-slot' + (i === st.sel ? '.on' : ''), { type: 'button', 'aria-label': s ? ITEMS[s.id].name : '빈 칸', onclick: e => { e.stopPropagation(); pick(i); e.currentTarget.blur(); } }, s ? icon(s.id) : null, s && s.n > 1 && !cre ? h('span', s.n) : null)); }
      const s = inv[st.sel]; hand.style.display = s ? '' : 'none'; if (s) hand.src = EC.icon(s.id);
    }
    const pick = i => { st.sel = i; drawHot(); showName(); };
    function drawVit() { const row = (n, on, half, off) => Array.from({ length: 10 }, (_, i) => h('i' + (n >= i * 2 + 2 ? '.' + on : n === i * 2 + 1 ? '.' + half : '.' + off))); hearts.innerHTML = foods.innerHTML = ''; hearts.append(row(Math.ceil(st.hp), 'h2', 'h1', 'h0')); foods.append(row(Math.ceil(st.food), 'f2', 'f1', 'f0')); hearts.setAttribute('aria-label', '체력 ' + Math.ceil(st.hp) + ' / 20'); foods.setAttribute('aria-label', '배고픔 ' + Math.ceil(st.food) + ' / 20'); }

    /* ── 가방 ── */
    const maxOf = id => ITEMS[id].max || 64, count = id => inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
    function add(id, n) { const it = ITEMS[id], n0 = n; for (let i = 0; i < SLOTS && n; i++) { const s = inv[i]; if (s && s.id === id && s.n < maxOf(id)) { const k = Math.min(n, maxOf(id) - s.n); s.n += k; n -= k; } } for (let i = 0; i < SLOTS && n; i++) if (!inv[i]) { const k = Math.min(n, maxOf(id)); inv[i] = { id, n: k }; n -= k; } if (n) say('가방이 가득 찼어요! 필요 없는 것을 버려 주세요.', 'warn'); const got = n0 - n; if (got) st.c.got[it.key] = (st.c.got[it.key] || 0) + got; drawHot(); return got; }
    function take(id, n) { for (let i = SLOTS - 1; i >= 0 && n; i--) { const s = inv[i]; if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) inv[i] = null; } } }
    const use1 = () => { if (cre) return; const s = inv[st.sel]; if (s && --s.n <= 0) inv[st.sel] = null; drawHot(); };

    /* ── 세계 바꾸기 ── */
    const spots = { 35: new Map(), 38: new Set(), 36: new Set(), 34: new Set() };
    const bladeG = new THREE.BoxGeometry(.14, 1.5, .05), bladeM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    function spot(x, y, z, b, on) { const i = I(x, y, z), k = b === 37 ? 36 : b; if (!spots[k]) return; if (k === 35) { if (on) { const g = new THREE.Group(); for (let a = 0; a < 3; a++) { const m = new THREE.Mesh(bladeG, bladeM), q = new THREE.Group(); m.position.y = .75; q.rotation.z = a * 2.094; q.add(m); g.add(q); } g.position.set(x + .5, y + .92, z + .85); scene.add(g); spots[35].set(i, g); } else { scene.remove(spots[35].get(i)); spots[35].delete(i); } } else on ? spots[k].add(i) : spots[k].delete(i); }
    for (let i = 0; i < w.d.length; i++) { const b = w.d[i]; if (b >= 34 && b <= 38) spot(i % W, i / (W * W) | 0, (i % (W * W)) / W | 0, b, true); }
    function put(x, y, z, b, now) { const o = w.get(x, y, z); if (!w.set(x, y, z, b, now)) return; dirtySave = true; if (o >= 34 && o <= 38) spot(x, y, z, o, false); if (b >= 34 && b <= 38) spot(x, y, z, b, true); if ([34, 35, 36].includes(o) || [34, 35, 36].includes(b)) lamps(); }
    const xyz = i => [i % W, i / (W * W) | 0, (i % (W * W)) / W | 0]; let lampBusy = false;
    function lamps() { if (lampBusy) return; lampBusy = true; const src = [...spots[34], ...spots[35].keys()].map(xyz); [...spots[36]].forEach(i => { const p = xyz(i), on = src.some(s => Math.hypot(s[0] - p[0], s[1] - p[1], s[2] - p[2]) <= 8.5), b = w.d[i]; if (on && b === 36) { w.set(p[0], p[1], p[2], 37); st.c.lamp = 1; snd('coin'); } else if (!on && b === 37) w.set(p[0], p[1], p[2], 36); }); lampBusy = false; }
    /* 물길: 옆이나 위에 물이 있으면 조금 흘러든다 */
    function flow(x, y, z) { const q = [[x, y, z]]; let n = 0; const L = []; while (q.length && n < 24) { const [a, b, c] = q.shift(); if (!inside(a, b, c) || w.get(a, b, c)) continue; const s = [[a, b + 1, c], [a + 1, b, c], [a - 1, b, c], [a, b, c + 1], [a, b, c - 1]].map(p => w.get(...p)).find(v => v === 12 || v === 13); if (!s) continue; w.set(a, b, c, s); n++; q.push([a, b - 1, c]); if (w.get(a, b - 1, c)) q.push([a + 1, b, c], [a - 1, b, c], [a, b, c + 1], [a, b, c - 1]); } }

    const soil = b => b === 1 || b === 2 || b === 3 || b === 51;
    function greenify(x, z, r, y0) { const L = []; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (a * a + c * c > r * r + 1) continue; for (let y = y0 + 4; y > y0 - 5; y--) { const b = w.get(x + a, y, z + c); if (b === 3 && inside(x + a, y, z + c)) { L.push([x + a, y, z + c, 1]); if (!w.get(x + a, y + 1, z + c)) { const q = Math.random(); if (q < .3) L.push([x + a, y + 1, z + c, q < .22 ? 24 : q < .26 ? 22 : 23]); } } if (b && !ITEMS[b].plant && !ITEMS[b].leaf) break; } } w.setMany(L); return L.length; }
    function grow(s) { const [x, y, z] = xyz(s.i); if (w.d[s.i] !== B.sapling) return; const kinds = ['oak', 'oak', 'maple', 'pine'], cells = EC.treeCells(kinds[Math.random() * 4 | 0], Math.random).map(c => [x + c[0], y + c[1], z + c[2], c[3]]).filter(c => { const b = w.get(c[0], c[1], c[2]); return !b || (ITEMS[b] && (ITEMS[b].plant || (c[3] === 14 && ITEMS[b].leaf))); }); w.setMany(cells); greenify(x, z, 5, y - 1); st.c.grown++; st.carbon = Math.max(0, st.carbon - 3); burst(x + .5, y + 2, z + .5, [110, 200, 90], 30, 4); snd('ok'); say('🌳 나무가 자랐어요! 둘레의 땅이 되살아나요. (탄소 −3)', 'good'); dirtySave = true; if (cells.some(c => Math.floor(P.x) === c[0] && Math.floor(P.z) === c[2] && c[1] >= P.y - 1 && c[1] <= P.y + 2)) { P.y = w.topY(P.x, P.z) + 1.05; } }

    /* ── 캐기·놓기 ── */
    const dir = new THREE.Vector3(), rc = new THREE.Raycaster(), V2 = new THREE.Vector2(); let aim = null, brk = null, breaking = false, hitCd = 0, swing = 0;
    const eye = () => cam.position;
    function look() { if (aim) { rc.setFromCamera(V2.set(aim.x, aim.y), cam); dir.copy(rc.ray.direction); } else cam.getWorldDirection(dir); return dir; }
    const target = () => w.ray(eye(), look(), REACH);
    function swingHand() { if (swing <= 0) { swing = .25; hand.classList.remove('sw'); void hand.offsetWidth; hand.classList.add('sw'); } }
    function breakTime(b) { if (cre) return .05; const it = ITEMS[b], s = inv[st.sel], t = s && ITEMS[s.id]; let sp = 1; if (t && t.toolType && (t.toolType === it.tool || (t.toolType === 'trash' && it.trash))) sp = t.speed; else if (it.tool === 'pick') sp = .55; return it.hard / sp; }
    function harvest(x, y, z, b) {
      const it = ITEMS[b], s = inv[st.sel], t = s && ITEMS[s.id]; put(x, y, z, 0, true); burst(x + .5, y + .5, z + .5, colOf(b)); thud(150 + Math.random() * 60, .1); flow(x, y, z);
      const up = w.get(x, y + 1, z); if (up && ITEMS[up] && (ITEMS[up].plant || ITEMS[up].attach)) harvest(x, y + 1, z, up);
      st.sap = st.sap.filter(q => q.i !== I(x, y, z)); if (cre) return;
      if (it.trash) { const k = t && t.key === 'tongs' ? 2 : 1; add(it.drop, k); st.c.trash++; say('🧹 ' + ITEMS[it.drop].name + ' +' + k + '  (치운 쓰레기 ' + st.c.trash + ')'); if (st.c.trash % 5 === 0) snd('coin'); return; }
      if (it.tier && !(t && t.toolType === 'pick' && t.tierN >= it.tier)) { say('이 블록은 ' + ['', '나무', '돌', '철'][it.tier] + ' 곡괭이 이상으로 캐야 얻을 수 있어요.', 'warn'); return; }
      if (it.leaf) { add(b, 1); const q = Math.random(); if (q < .22) add(B.sapling, 1); else if (q < .3 && b !== 16) add(B.apple, 1); return; }
      if (it.drop === 0) { if (Math.random() < .06) add(B.sapling, 1); return; } add(it.drop || b, it.key === 'berry' ? 2 : 1);
    }
    function doBreak(dt) {
      if (!breaking || paused) { brk = null; crack.visible = false; return; } hitCd -= dt; const m = mobAt(); if (m) { if (hitCd <= 0) { hitCd = .38; hitMob(m); } return; }
      const t = target(); if (!t || t.b === 11) { brk = null; crack.visible = false; return; } swingHand(); if (hitCd > 0) return;
      if (!brk || brk.x !== t.x || brk.y !== t.y || brk.z !== t.z) brk = { x: t.x, y: t.y, z: t.z, p: 0, n: 0 }; const need = breakTime(t.b); brk.p += dt / need; brk.n += dt; if (brk.n > .22) { brk.n = 0; thud(110 + Math.random() * 40, .05); burst(t.x + .5 + t.n[0] * .5, t.y + .5 + t.n[1] * .5, t.z + .5 + t.n[2] * .5, colOf(t.b), 2, 1.5); }
      if (brk.p >= 1) { harvest(t.x, t.y, t.z, t.b); brk = null; crack.visible = false; hitCd = cre ? .16 : .06; after(); } else { crack.visible = !ITEMS[t.b].plant; crack.position.set(t.x + .5, t.y + .5, t.z + .5); crack.material.map = cracks[Math.min(4, brk.p * 5 | 0)]; }
    }
    function useItem() {
      if (paused) return; swingHand(); const m = mobAt(); if (m) { m.smog ? hitMob(m) : greet(m); return; }
      const s = inv[st.sel], it = s && ITEMS[s.id], t = target(); const tb = t && ITEMS[t.b];
      if (tb && !keys.sneak) { if (tb.key === 'bag') return sleep(); if (['bench', 'furnace', 'solarOven', 'recycler'].includes(tb.key)) return openBag(tb.key); if (tb.key === 'berry' && !(it && it.block)) { harvest(t.x, t.y, t.z, t.b); return after(); } }
      if (!it) { if (tb && tb.use) say(tb.name + ': ' + tb.use); return; }
      if (it.food) { if (cre) return; if (st.food >= 20 && st.hp >= 20) return say('배가 불러요!'); st.food = Math.min(20, st.food + it.food); if (st.hp < 20) st.hp = Math.min(20, st.hp + 1); use1(); drawVit(); snd('pop'); return; }
      if (!t) return;
      if (it.key === 'compost' || it.key === 'can_water') { const sx = st.sap.find(q => q.i === I(t.x, t.y, t.z)) || st.sap.find(q => q.i === I(t.x, t.y + 1, t.z)); if (sx) { if (it.key === 'compost') { sx.t = 0; use1(); } else { sx.t -= 25; say('💧 묘목이 쑥 자랐어요.'); } burst(t.x + .5, t.y + 1, t.z + .5, [90, 170, 240], 10); thud(520); return; } const y = tb.plant ? t.y - 1 : t.y; if (w.get(t.x, y, t.z) === 3) { greenify(t.x, t.z, it.key === 'compost' ? 2 : 0, y); burst(t.x + .5, y + 1, t.z + .5, [110, 200, 90], 10); thud(600); if (it.key === 'compost') use1(); return after(); } return say(it.key === 'compost' ? '퇴비는 시든 흙이나 묘목에 써요.' : '물은 묘목이나 시든 흙에 주세요.'); }
      if (!it.block) { if (it.info) say(it.name + ': ' + it.info); return; }
      let x = t.x, y = t.y, z = t.z; if (!(tb.plant && t.b !== B.sapling)) { x += t.n[0]; y += t.n[1]; z += t.n[2]; } if (!inside(x, y, z) || y >= H - 1) return; const cur = w.get(x, y, z); if (cur && !ITEMS[cur].liquid && !(ITEMS[cur].plant && cur !== B.sapling)) return;
      const below = w.get(x, y - 1, z); if (it.plant && !soil(below)) return say('식물은 흙 위에 심어요.', 'warn'); if (it.plant && ITEMS[cur] && ITEMS[cur].liquid) return say('물속에는 심을 수 없어요.', 'warn'); if (it.attach && !SOLID[below]) return say('횃불은 단단한 블록 위에 놓아요.', 'warn');
      if (it.solid && P.x + .3 > x && P.x - .3 < x + 1 && P.z + .3 > z && P.z - .3 < z + 1 && P.y + 1.75 > y && P.y < y + 1) return;
      put(x, y, z, it.id, true); thud(260, .06); st.c.put[it.key] = (st.c.put[it.key] || 0) + 1; if (it.key === 'sapling') { st.sap.push({ i: I(x, y, z), t: cre ? 4 : 70 }); if (st.c.put.sapling === 1) say('🌱 묘목은 1분쯤 지나면 나무가 돼요. 퇴비나 물을 주면 더 빨라요.', 'good'); } if (it.power && !cre) { st.carbon = Math.max(0, st.carbon - 4); say('⚡ 깨끗한 에너지! 탄소 −4. 8칸 안의 LED 램프가 켜져요.', 'good'); } if (it.key === 'purifier' && !cre) say('💧 정화기가 9칸 안의 오염된 물을 맑게 바꿔요.'); use1(); after();
    }
    function sleep() { if (!night()) return say('침낭은 밤에만 쓸 수 있어요.'); st.time = .03; st.c.slept = 1; st.hp = Math.min(20, st.hp + 6); mobs.filter(m => m.smog).forEach(kill); st.sap.forEach(s => s.t -= 40); wrap.classList.add('sleep'); setTimeout(() => wrap.classList.remove('sleep'), 900); say('🌅 푹 자고 아침이 되었어요!', 'good'); drawVit(); after(); }

    /* ── 동물·스모그 ── */
    const mobs = [], mobG = new THREE.Group(); scene.add(mobG); const bx = (g, w1, h1, d1, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w1, h1, d1), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); g.add(m); return m; };
    function model(k) {
      const g = new THREE.Group(), legs = [], wings = []; if (k === 'smog') { const m = [0x3b3742, 0x4a4552, 0x57515f]; [[0, .75, 0, .9], [.35, .5, .1, .55], [-.35, .55, -.1, .6], [.05, 1.2, -.05, .55], [-.2, .3, .15, .4]].forEach((q, i) => bx(g, q[3], q[3], q[3], m[i % 3], q[0], q[1], q[2])); bx(g, .16, .2, .06, 0xff5a4a, -.2, .85, .47); bx(g, .16, .2, .06, 0xff5a4a, .2, .85, .47); bx(g, .34, .08, .06, 0x1c1a20, 0, .58, .47); return { g, legs, wings }; }
      const a = ANIMALS[k], c = new THREE.Color(a.c), dk = c.clone().multiplyScalar(.72), eyes = (y, z, s) => { bx(g, .06, .08, .03, 0x15130f, -s, y, z); bx(g, .06, .08, .03, 0x15130f, s, y, z); };
      if (a.fly) { if (k === 'butterfly') { bx(g, .06, .06, .3, 0x3a2a20, 0, 0, 0);[-1, 1].forEach(s => { const p = new THREE.Group(); bx(p, .34, .03, .34, c, s * .19, 0, 0); g.add(p); wings.push([p, s]); }); } else { bx(g, k === 'bee' ? .24 : .26, .24, .36, c, 0, 0, 0); if (k === 'bee') { bx(g, .25, .25, .07, 0x2d2416, 0, 0, .02); bx(g, .25, .25, .07, 0x2d2416, 0, 0, -.12); } else { bx(g, .24, .22, .2, 0x2a2f3a, 0, .12, .22); bx(g, .07, .06, .1, 0xf0b429, 0, .1, .36); bx(g, .1, .05, .22, dk, 0, .02, -.27); } eyes(k === 'bee' ? .04 : .15, k === 'bee' ? .19 : .33, .08);[-1, 1].forEach(s => { const p = new THREE.Group(); bx(p, .26, .03, .2, k === 'bee' ? 0xe8f6ff : dk, s * .24, .06, 0); g.add(p); wings.push([p, s]); }); } return { g, legs, wings }; }
      const f = a.big ? 1.75 : k === 'fox' ? 1.15 : .8, q = (w1, h1, d1, col, x, y, z) => bx(g, w1 * f, h1 * f, d1 * f, col, x * f, y * f, z * f); const lh = k === 'frog' ? .1 : a.big ? .42 : .2;
      q(.36, .32, .56, c, 0, lh + .16, 0); q(.3, .28, .28, c, 0, lh + .42, .32); eyes((lh + .47) * f, .47 * f, .09 * f); q(.12, .08, .06, k === 'frog' ? 0x3d7a35 : 0xf6e7d2, 0, lh + .36, .48);
      if (k === 'rabbit') { q(.07, .3, .05, c, -.08, lh + .7, .28); q(.07, .3, .05, c, .08, lh + .7, .28); q(.13, .13, .1, 0xffffff, 0, lh + .2, -.31); } else if (k === 'squirrel') { q(.18, .5, .18, dk, 0, lh + .42, -.34); q(.07, .1, .05, dk, -.1, lh + .6, .3); q(.07, .1, .05, dk, .1, lh + .6, .3); } else if (k === 'fox') { q(.18, .18, .42, c, 0, lh + .2, -.45); q(.18, .18, .12, 0xffffff, 0, lh + .2, -.7); q(.09, .14, .05, dk, -.1, lh + .62, .3); q(.09, .14, .05, dk, .1, lh + .62, .3); } else if (a.big) { q(.08, .16, .05, dk, -.17, lh + .58, .28); q(.08, .16, .05, dk, .17, lh + .58, .28); q(.14, .14, .06, 0xffffff, 0, lh + .24, -.3); } else if (k === 'frog') { q(.1, .1, .1, c, -.1, lh + .6, .34); q(.1, .1, .1, c, .1, lh + .6, .34); }
      [[-.12, .18], [.12, .18], [-.12, -.18], [.12, -.18]].forEach((p, i) => { const l = q(.09, lh, .09, dk, p[0], lh / 2, p[1]); legs.push([l, i % 3 ? 1 : -1]); }); return { g, legs, wings };
    }
    const floorY = (x, z, y) => { x = Math.floor(x); z = Math.floor(z); for (let k = Math.min(H - 1, Math.floor(y) + 1); k > 0; k--) if (SOLID[w.get(x, k, z)]) return k + 1; return -1; };
    function spawnMob(k, x, y, z) { const a = ANIMALS[k], m = Object.assign({ k, x, y, z, yaw: Math.random() * 6, t: 0, go: 0, hp: 12, a, smog: k === 'smog', cd: 0, ph: Math.random() * 9 }, model(k)); m.r = m.smog ? .75 : a && a.big ? .8 : .5; mobG.add(m.g); mobs.push(m); return m; }
    function kill(m) { const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); mobG.remove(m.g); m.g.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }
    function mobAt() { const o = eye(), d = look(); let best = null, bt = REACH; const wall = w.ray(o, d, REACH); if (wall && !ITEMS[wall.b].plant) bt = wall.t; mobs.forEach(m => { const cx = m.x - o.x, cy = m.y + (m.smog ? .7 : m.a.fly ? 0 : .35) - o.y, cz = m.z - o.z, t = cx * d.x + cy * d.y + cz * d.z; if (t < 0 || t > bt) return; if (Math.hypot(cx - d.x * t, cy - d.y * t, cz - d.z * t) < m.r) { bt = t; best = m; } }); return best; }
    function greet(m) { const a = m.a; say('💬 ' + a.n + ': “' + a.say + '”', 'good'); snd('pop'); if (!st.c.dex[m.k]) { st.c.dex[m.k] = 1; say('📖 동물 도감에 ' + a.n + ' 등록! (' + Object.keys(st.c.dex).length + ' / ' + Object.keys(ANIMALS).length + ')'); snd('coin'); } m.go = 0; m.t = 2; after(); }
    function hitMob(m) { swingHand(); if (!m.smog) return greet(m); const s = inv[st.sel], t = s && ITEMS[s.id]; m.hp -= (t && t.dmg ? t.dmg : t && t.tierN ? 2 + t.tierN : 2); m.x += dir.x * .7; m.z += dir.z * .7; thud(300, .08, 'square', .04); burst(m.x, m.y + .7, m.z, [90, 85, 100], 8); if (m.hp <= 0) { burst(m.x, m.y + .7, m.z, [170, 235, 255], 28, 4); kill(m); st.c.smog++; st.carbon = Math.max(0, st.carbon - 1); snd('ok'); say('💨 스모그를 정화했어요! 맑은 공기로 바뀌었어요. (탄소 −1)', 'good'); if (!cre) add(Math.random() < .5 ? B.coal : B.plastic, 1); after(); } }
    const night = () => Math.sin(st.time * 6.2832) < -.12;
    let spT = 3; function mobTick(dt, t) {
      spT -= dt; if (spT <= 0) {
        spT = 4; const am = mobs.filter(m => !m.smog).length, sm2 = mobs.filter(m => m.smog).length, a = Math.random() * 6.283, r = 13 + Math.random() * 12, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
        if (x > 3 && z > 3 && x < W - 3 && z < W - 3) { const y = w.topY(x, z) + 1, g = w.get(Math.floor(x), y - 1, Math.floor(z)), lit = w.lightAt(x, y, z, 0); if (!cre && !st.peace && night() && sm2 < (st.eco < 40 ? 4 : st.eco < 80 ? 2 : 0) && lit < .1 && w.get(Math.floor(x), y, Math.floor(z)) !== 12 && y > EC.SEA) spawnMob('smog', x, y, z); else if (am < 9 && !night() && (g === 1 || g === 4)) { const ok = Object.keys(ANIMALS).filter(k => { const q = ANIMALS[k]; return cre || (st.eco >= q.at && (!q.need || q.need(w.cnt, w.init))); }).filter(k => mobs.filter(m => m.k === k).length < 2); if (ok.length) { const fresh = ok.filter(k => !st.c.dex[k]), k = (fresh.length ? fresh : ok)[Math.random() * (fresh.length || ok.length) | 0]; spawnMob(k, x, y + (ANIMALS[k].fly ? 1.5 : 0), z); if (!st.c.dex[k] && !st['seen_' + k]) { st['seen_' + k] = 1; say('🐾 ' + ANIMALS[k].n + '가(이) 섬에 돌아왔어요! 찾아가서 눌러 인사해 보세요.', 'good'); } } } }
      }
      mobs.slice().forEach(m => {
        const dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz); if (d > 48 || (m.smog && (!night() || st.peace))) { if (m.smog && d < 48) burst(m.x, m.y + .7, m.z, [200, 220, 235], 10); return kill(m); }
        m.t -= dt; let sp = 0; if (m.smog) { m.yaw = Math.atan2(dx, dz); sp = d > .9 && d < 22 ? 1.9 : 0; m.cd -= dt; if (d < 1.25 && Math.abs(P.y - m.y) < 1.8 && m.cd <= 0) { m.cd = 1.3; damage(2, '스모그에 콜록콜록!'); P.vx += dx / (d || 1) * 5; P.vz += dz / (d || 1) * 5; } } else { if (m.t <= 0) { m.go = Math.random() < .6; m.t = 1.5 + Math.random() * 3; m.yaw += (Math.random() - .5) * 2.6; } sp = m.go ? (m.a.fly ? 1.5 : 1.1) : 0; }
        const nx = clamp(m.x + Math.sin(m.yaw) * sp * dt, 2, W - 2), nz = clamp(m.z + Math.cos(m.yaw) * sp * dt, 2, W - 2);
        if (m.a && m.a.fly) { const fy = w.topY(nx, nz) + 2 + Math.sin(t * 1.3 + m.ph) * .5; m.x = nx; m.z = nz; m.y += (fy - m.y) * Math.min(1, dt * 1.5); m.wings.forEach(q => q[0].rotation.z = q[1] * Math.sin(t * (m.k === 'butterfly' ? 13 : 30) + m.ph) * .9); }
        else { const fy = floorY(nx, nz, m.y + .1), b = w.get(Math.floor(nx), Math.floor(fy), Math.floor(nz)); if (sp && fy > 0 && fy - m.y < 1.3 && m.y - fy < 3 && b !== 12 && b !== 13) { m.x = nx; m.z = nz; } else if (!m.smog) m.yaw += 1.7; const ty = floorY(m.x, m.z, m.y + .1); if (ty > 0) m.y += (ty - m.y) * Math.min(1, dt * 9); const mv = sp ? Math.sin(t * 11 + m.ph) : 0; m.legs.forEach(q => q[0].rotation.x = mv * .7 * q[1]); }
        const hop = (m.k === 'rabbit' || m.k === 'frog') && sp ? Math.abs(Math.sin(t * 7 + m.ph)) * .28 : 0; m.g.position.set(m.x, m.y + hop + (m.smog ? .25 + Math.sin(t * 2.4 + m.ph) * .14 : 0), m.z); m.g.rotation.y = m.yaw; m.g.visible = d < opt.view;
      });
    }

    /* ── 체력 ── */
    function damage(n, why) { if (cre || P.safe > 0) return; st.hp -= n; P.safe = .5; hurt.style.opacity = .55; setTimeout(() => hurt.style.opacity = 0, 160); thud(130, .16, 'sawtooth', .07); if (why) say('💥 ' + why, 'warn'); drawVit(); if (st.hp <= 0) { st.hp = 20; st.food = Math.max(12, st.food); [P.x, P.y, P.z] = w.spawn; const y = w.topY(P.x, P.z) + 1.05; P.y = Math.max(P.y, y); P.vx = P.vy = P.vz = P.fall = 0; P.safe = 4; mobs.filter(m => m.smog).forEach(kill); say('🌱 쓰러졌지만 처음 자리에서 다시 일어났어요. 가방은 그대로예요!', 'good'); drawVit(); } }
    let fT = 0, rT = 0; function vitals(dt) { P.safe = Math.max(0, (P.safe || 0) - dt); if (cre) return; fT += dt * (P.run ? 2 : 1); if (fT > 32) { fT = 0; st.food = Math.max(0, st.food - 1); if (st.food === 6) say('🍗 배가 고파요. 사과나 산딸기를 들고 오른쪽 클릭(✋)으로 먹어요.', 'warn'); drawVit(); } rT += dt; if (rT > 4) { rT = 0; if (st.food > 12 && st.hp < 20) { st.hp++; drawVit(); } else if (st.food === 0 && st.hp > 4) { st.hp--; drawVit(); } } }

    /* ── 생태 계산 ── */
    function eco() { if (cre) return 100; const c = w.cnt, n = w.init, f = (a, b) => clamp(a / b, 0, 1); return Math.floor(.01 + 30 * f(n.dry - c.dry, n.dry * .4) + 20 * f(n.trash - c.trash, n.trash * .6) + 20 * f(n.dirty - c.dirty, n.dirty) + 15 * f(st.c.grown, 12) + 10 * f(c.solar + c.wind, 4) + 5 * f(c.birdhouse + c.beehive, 2)); }
    function drawEco() { if (cre) { ecoB.style.display = 'none'; return; } ecoB.innerHTML = ''; ecoB.append(D('ec2-meter', h('span', '💚 생태 건강도'), h('b', st.eco + '%'), h('i', h('u', { style: { width: st.eco + '%' } }))), D('ec2-meter.co', h('span', '☁️ 탄소'), h('b', Math.round(st.carbon)), h('i', h('u', { style: { width: st.carbon + '%' } })))); }
    function after() {
      st.eco = eco(); drawEco(); if (cre) { goal.innerHTML = ''; goal.append(h('span', '🧱 크리에이티브'), ' 마음껏 지어 보세요'); return; } const M = meta(); M.hp = Math.max(M.hp || 0, st.eco);
      ACH.forEach(a => { if (!M.ach[a[0]] && a[4](st.c, w, st.eco)) { M.ach[a[0]] = Date.now(); Eco.store.save(); banner(a); Eco.store.addXP(a[0] === 'full' ? 60 : 6, '에코크래프트: ' + a[1]); if (a[0] === 'full') { Eco.store.get().meta.ecDone = 1; Eco.store.save(); Eco.checkBadges && Eco.checkBadges(); Eco.ui.confetti(); snd('win'); } } });
      const n = ACH.find(a => !M.ach[a[0]]); goal.innerHTML = ''; if (n) goal.append(h('span', '🎯 다음'), h('b', n[1]), ' ' + n[2]); else goal.append(h('span', '🏆 모든 도전 완료!'));
    }
    function banner(a) { const b = D('ec2-ban', icon(B[a[3]]), h('div', h('small', '도전 과제 달성! +' + (a[0] === 'full' ? 60 : 6) + ' XP'), h('b', a[1]))); b.style.marginTop = wrap.querySelectorAll('.ec2-ban').length * 66 + 'px'; wrap.append(b); snd('level'); setTimeout(() => b.remove(), 4200); }

    /* ── 창(가방·메뉴) ── */
    const ov = D('ec2-ov'); ov.style.display = 'none'; wrap.append(ov); const isOpen = () => ov.style.display !== 'none';
    function open(...k) { paused = true; breaking = false; Object.keys(keys).forEach(q => keys[q] = 0); if (document.pointerLockElement) document.exitPointerLock(); ov.innerHTML = ''; const p = D('ec2-panel', ...k); ov.append(p); ov.style.display = ''; return p; }
    function close() { ov.style.display = 'none'; ov.innerHTML = ''; paused = false; selSlot = -1; bagP = null; drawHot(); save(); if (!touch && !drag) lock(); }
    ov.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === ov) close(); });
    const head = (t, sub) => D('ec2-head', h('h3', t), sub ? h('small', sub) : null, btn('✕ 닫기', close));
    let selSlot = -1, bagP = null, tab = 'can';
    function stations() { near = {}; const x = Math.floor(P.x), y = Math.floor(P.y), z = Math.floor(P.z); for (let a = -4; a <= 4; a++) for (let b = -3; b <= 3; b++) for (let c = -4; c <= 4; c++) { const k = w.get(x + a, y + b, z + c); if (k === 30) near.bench = 1; if (k === 31) near.furnace = near.heat = 1; if (k === 32) near.solarOven = near.heat = 1; if (k === 33) near.recycler = 1; } }
    function openBag(from) { if (isOpen()) return close(); stations(); if (from) near[from === 'furnace' || from === 'solarOven' ? 'heat' : from] = near[from] = 1; tab = from === 'recycler' ? 'recycler' : from === 'furnace' || from === 'solarOven' ? 'heat' : 'can'; bagP = open(); drawBag(); }
    function drawBag() {
      const scr = bagP.querySelector('.ec2-list'), keep = scr ? scr.scrollTop : 0; bagP.innerHTML = ''; bagP.append(head(cre ? '블록 고르기' : '가방과 제작', cre ? '누르면 고른 단축칸에 들어가요' : null));
      const slot = i => { const s = inv[i]; return h('button.ec2-slot' + (selSlot === i ? '.pk' : ''), { type: 'button', title: s ? ITEMS[s.id].name : '', onclick: () => { if (selSlot < 0) { if (s) selSlot = i; } else { const a = inv[selSlot]; if (selSlot !== i) { if (a && s && a.id === s.id && maxOf(a.id) > 1) { const k = Math.min(a.n, 64 - s.n); s.n += k; a.n -= k; if (!a.n) inv[selSlot] = null; } else { inv[i] = a; inv[selSlot] = s; } } selSlot = -1; } drawBag(); } }, s ? icon(s.id) : null, s && s.n > 1 && !cre ? h('span', s.n) : null); };
      const si = selSlot >= 0 && inv[selSlot] ? ITEMS[inv[selSlot].id] : null;
      const left = D('ec2-side', cre ? null : [h('h4', '가방'), D('ec2-grid', Array.from({ length: 27 }, (_, i) => slot(i + 9)))], h('h4', '단축칸 (1~9)'), D('ec2-grid', Array.from({ length: 9 }, (_, i) => cre ? h('button.ec2-slot' + (i === st.sel ? '.on' : ''), { type: 'button', onclick: () => { st.sel = i; drawBag(); } }, inv[i] ? icon(inv[i].id) : null) : slot(i))),
        cre ? null : D('ec2-info', si ? [h('b', si.name), h('span', ' ' + (si.info || si.use || (si.food ? '먹으면 배고픔이 ' + si.food + ' 차요.' : '')).toString().replace('true', '') + ' 옮길 칸을 누르세요.'), btn('🗑️ 버리기', () => { inv[selSlot] = null; selSlot = -1; drawBag(); }, '.sm')] : '물건을 누르고 옮길 칸을 누르면 자리가 바뀌어요.'));
      let right;
      if (cre) right = D('ec2-side.wide', D('ec2-list.pal', Object.values(ITEMS).filter(i => i.block && !i.hidden && !i.liquid && i.key !== 'bedrock').map(i => h('button.ec2-slot', { type: 'button', title: i.name, onclick: () => { inv[st.sel] = { id: i.id, n: 64 }; st.sel = st.sel; drawBag(); say(i.name + ' 선택'); } }, icon(i.id), h('em', i.name)))));
      else {
        const able = r => Object.keys(r[2]).every(k => count(B[k]) >= r[2][k]), here = r => !r[3] || near[r[3]], tabs = [['can', '지금 가능'], ['hand', '맨손'], ['bench', '제작대'], ['heat', '화로'], ['recycler', '재활용기']];
        const L = RECIPES.filter(r => tab === 'can' ? able(r) && here(r) : (r[3] || 'hand') === tab);
        const coal = r => r[3] === 'heat' && !near.solarOven;
        right = D('ec2-side.wide', D('ec2-tabs', tabs.map(t => h('button' + (tab === t[0] ? '.on' : ''), { type: 'button', onclick: () => { tab = t[0]; drawBag(); } }, t[1]))), tab !== 'can' && tab !== 'hand' && !near[tab] ? D('ec2-need', '가까이에 ' + STN[tab] + '이(가) 없어요. 만들어서 땅에 놓은 뒤 옆에서 열어 주세요.') : null, tab === 'heat' && near.heat ? D('ec2-need' + (near.solarOven ? '.ok' : ''), near.solarOven ? '☀️ 태양열 화로: 석탄 없이, 탄소도 늘지 않아요!' : '🔥 화로: 한 번에 석탄 1개를 태우고 탄소가 2 늘어나요.') : null,
          D('ec2-list', L.length ? L.map(r => { const o = ITEMS[B[r[0]]], needCoal = coal(r), ok = able(r) && here(r) && (!needCoal || count(B.coal) > 0); const make = () => { Object.keys(r[2]).forEach(k => take(B[k], r[2][k])); if (needCoal) { take(B.coal, 1); st.carbon = Math.min(100, st.carbon + 2); } add(o.id, r[1]); st.c.made[o.key] = (st.c.made[o.key] || 0) + r[1]; snd('ok'); dirtySave = true; after(); drawBag(); };
            return h('button.ec2-rec' + (ok ? '.ok' : ''), { type: 'button', disabled: !ok, onclick: make }, icon(o.id), h('div', h('b', o.name + (r[1] > 1 ? ' ×' + r[1] : '')), h('small', Object.entries(r[2]).concat(needCoal ? [['coal', 1]] : []).map(([k, n]) => h('span' + (count(B[k]) >= n ? '' : '.no'), icon(B[k], 'mi'), ITEMS[B[k]].name + ' ' + Math.min(count(B[k]), 99) + '/' + n)))), h('em', ok ? '만들기' : '부족')); }) : D('ec2-need', '지금 만들 수 있는 것이 없어요. 나무부터 캐 볼까요? 다른 탭에서 필요한 재료를 볼 수 있어요.')));
      }
      bagP.append(D('ec2-cols', left, right)); const n2 = bagP.querySelector('.ec2-list'); if (n2) n2.scrollTop = keep; drawHot();
    }
    function openMenu() {
      if (isOpen()) return close(); const p = open(head('잠깐 쉬기', MODES[mode].name + ' 세계')); const row = (l, el2) => D('ec2-set', h('span', l), el2), seg = (v, set, list) => D('ec2-seg', list.map(o => h('button' + (v === o[0] ? '.on' : ''), { type: 'button', onclick: e => { set(o[0]); [...e.target.parentNode.children].forEach(b => b.classList.toggle('on', b === e.target)); } }, o[1])));
      p.append(D('ec2-mbtn', btn('▶ 계속하기', close, '.go'), btn('🏆 도전 과제', openAch), btn('📖 동물 도감', openDex), btn('🎮 조작 방법', openHelp), btn('📸 사진 저장', shot), btn('⛶ 전체 화면', full), btn('🚪 저장하고 나가기', () => { save(); exit(); })), h('h4', '설정'), row('시야 속도', seg(opt.sens, v => { opt.sens = v; saveOpt(); }, [[.6, '느리게'], [1, '보통'], [1.6, '빠르게']])), row('보이는 거리', seg(opt.view, v => { opt.view = v; saveOpt(); }, [[32, '가까이'], [48, '보통'], [64, '멀리'], [96, '아주 멀리']])), cre ? row('시간', seg('', v => { st.time = v; }, [[.06, '아침'], [.25, '낮'], [.47, '노을'], [.7, '밤']])) : row('스모그 몬스터', seg(st.peace, v => { st.peace = v; }, [[false, '나와요'], [true, '안 나와요']])), h('p.ec2-small', '컴퓨터가 느리면 ‘보이는 거리’를 줄여 주세요. 세계는 이 기기에 자동 저장돼요.'));
    }
    const openAch = () => { const M = meta(), p = open(head('도전 과제', Object.keys(M.ach).length + ' / ' + ACH.length)); p.append(D('ec2-list.ach', ACH.map(a => D('ec2-a' + (M.ach[a[0]] ? '.on' : ''), icon(B[a[3]]), h('div', h('b', a[1]), h('small', a[2])), h('em', M.ach[a[0]] ? '✅' : ''))))); };
    const openDex = () => { const p = open(head('동물 도감', Object.keys(st.c.dex).length + ' / ' + Object.keys(ANIMALS).length)); p.append(D('ec2-list.ach', Object.entries(ANIMALS).map(([k, a]) => D('ec2-a' + (st.c.dex[k] ? '.on' : ''), h('span.ec2-dot', { style: { background: st.c.dex[k] ? a.c : '#8b949c' } }), h('div', h('b', st.c.dex[k] ? a.n : '???'), h('small', st.c.dex[k] ? a.say : '생태 건강도 ' + a.at + '% 이상' + (k === 'bird' ? ' + 새집' : k === 'bee' ? ' + 벌통' : k === 'frog' ? ' + 맑아진 연못' : '') + '이면 찾아와요')))))); };
    const openHelp = () => { open(head('조작 방법'), helpTable(touch)); };
    function shot() { ren.render(scene, cam); const a = h('a', { href: el.toDataURL('image/png'), download: '에코크래프트.png' }); document.body.append(a); a.click(); a.remove(); say('📸 사진을 저장했어요.'); }
    function full() { if (document.fullscreenElement) document.exitFullscreen(); else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => touch || wrap.classList.toggle('max')); else touch || wrap.classList.toggle('max'); setTimeout(size, 200); }

    /* ── 입력 ── */
    const keys = { f: 0, b: 0, l: 0, r: 0, jump: 0, sneak: 0, run: 0, yl: 0, yr: 0, yu: 0, yd: 0 }, KM = { KeyW: 'f', KeyS: 'b', KeyA: 'l', KeyD: 'r', Space: 'jump', ShiftLeft: 'sneak', ShiftRight: 'sneak', ControlLeft: 'run', ArrowLeft: 'yl', ArrowRight: 'yr', ArrowUp: 'yu', ArrowDown: 'yd' }; const joy = { x: 0, y: 0 }; let drag = false, lastF = 0, lastJ = 0, fails = 0, ever = false;
    const lock = () => { try { const r = el.requestPointerLock && el.requestPointerLock(); if (r && r.catch) r.catch(() => { }); if (!el.requestPointerLock) drag = true; } catch (e) { drag = true; } }; const locked = () => document.pointerLockElement === el;
    const turn = (dx, dy, k) => { P.yaw -= dx * k * opt.sens; P.pitch = clamp(P.pitch - dy * k * opt.sens, -1.55, 1.55); };
    const jumpTap = () => { const n = performance.now(); if (cre && n - lastJ < 300) { P.fly = !P.fly; P.vy = 0; say(P.fly ? '🕊️ 날기 시작! 점프=위로, Shift(⇩)=아래로' : '날기 끝'); } lastJ = n; };
    const onKey = e => {
      if (!wrap.isConnected || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const dn = e.type === 'keydown';
      if (dn && e.code === 'KeyE' && !e.repeat) { e.preventDefault(); return isOpen() ? close() : openBag(); } if (dn && e.code === 'Escape' && isOpen()) return close(); if (dn && e.code === 'KeyP') return openMenu(); if (isOpen()) return;
      const k = KM[e.code]; if (k) { e.preventDefault(); if (dn && !e.repeat) { if (k === 'f') { const n = performance.now(); if (n - lastF < 280) P.dash = 1; lastF = n; } if (k === 'jump') jumpTap(); } if (!dn && k === 'f') P.dash = 0; keys[k] = dn ? 1 : 0; return; }
      if (e.code === 'KeyG') { breaking = dn; aim = null; } if (!dn) return; if (e.code === 'KeyF' && !e.repeat) { aim = null; useItem(); } if (/^Digit[1-9]$/.test(e.code)) pick(+e.code[5] - 1);
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    const ndc = e => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }; };
    const ptr = new Map(); el.style.touchAction = 'none'; el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      if (paused || (!touch && !drag && e.pointerType === 'mouse')) return; e.preventDefault();
      if (e.button === 2) { aim = ndc(e); useItem(); aim = null; return; } try { el.setPointerCapture(e.pointerId); } catch (x) { } const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), mv: false, n: ndc(e) }; ptr.set(e.pointerId, p); p.h = setTimeout(() => { if (!p.mv && ptr.get(e.pointerId) === p) { p.brk = true; aim = p.n; breaking = true; } }, 260);
    });
    /* 마우스 고정 방식: 브라우저가 '사용자 클릭'으로 인정하는 mousedown·click 이벤트를 쓴다 */
    el.addEventListener('mousedown', e => {
      if (paused || touch || drag || !locked()) return; e.preventDefault();
      if (e.button === 0) breaking = true; else if (e.button === 2) useItem(); else if (e.button === 1) { const t = target(); if (t) { const i = inv.findIndex((q, k) => k < 9 && q && q.id === t.b); if (i >= 0) pick(i); else if (cre && !ITEMS[t.b].hidden) { inv[st.sel] = { id: t.b, n: 64 }; pick(st.sel); } } }
    });
    el.addEventListener('click', () => { if (!paused && !touch && !drag && !locked()) lock(); });
    el.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (p.brk) { aim = p.n = ndc(e); return; } if (!p.mv && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) p.mv = true; if (p.mv) turn(dx, dy, .0062); });
    const up = e => { const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); clearTimeout(p.h); if (p.brk) { breaking = false; aim = null; } else if (!p.mv && e.type === 'pointerup') { aim = p.n; useItem(); aim = null; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    const onMove = e => { if (locked() && !paused) turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200), .0024); }, onUp = e => { if (locked() && e.button === 0) breaking = false; }, onLock = () => { const on = locked(); wrap.classList.toggle('locked', on); if (on) { ever = true; drag = false; } else { breaking = false; if (alive && !paused) openMenu(); } }, onErr = () => { if (!drag && !ever && ++fails > 2) { drag = true; say('🖱️ 화면을 끌어서 둘러보고, 꾹 누르면 캐고, 짧게 누르면 놓아요.'); } }, onBlur = () => { breaking = false; Object.keys(keys).forEach(k => keys[k] = 0); };
    document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp); document.addEventListener('pointerlockchange', onLock); document.addEventListener('pointerlockerror', onErr); addEventListener('blur', onBlur);
    wrap.addEventListener('wheel', e => { if (paused) return; e.preventDefault(); pick((st.sel + (e.deltaY > 0 ? 1 : 8)) % 9); }, { passive: false });
    if (touch) {
      const base = D('ec2-joy', h('i')), knob = base.firstChild; let id = null; const mv = e => { const r = base.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = Math.hypot(x, y); P.dash = m > 1.25 ? 1 : 0; if (m > 1) { x /= m; y /= m; } joy.x = Math.abs(x) < .14 ? 0 : x; joy.y = Math.abs(y) < .14 ? 0 : y; knob.style.transform = 'translate(' + x * 34 + 'px,' + y * 34 + 'px)'; }; base.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; try { base.setPointerCapture(id); } catch (x) { } mv(e); }); base.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const end = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; P.dash = 0; knob.style.transform = ''; }; base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
      const hold = (t, l, a, b, c) => { const k = h('button.ec2-tb' + c, { type: 'button', 'aria-label': l }, t); k.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { k.setPointerCapture(e.pointerId); } catch (x) { } a(); }); const z = () => b && b(); k.addEventListener('pointerup', z); k.addEventListener('pointercancel', z); k.addEventListener('contextmenu', e => e.preventDefault()); return k; };
      wrap.append(base, D('ec2-tbs', hold('⛏️', '캐기', () => { aim = null; breaking = true; }, () => breaking = false, '.a'), hold('✋', '놓기·쓰기', () => { aim = null; useItem(); }, null, '.b'), hold('⤒', '점프', () => { jumpTap(); keys.jump = 1; }, () => keys.jump = 0, '.c'), cre ? hold('⇩', '내려가기', () => keys.sneak = 1, () => keys.sneak = 0, '.d') : null));
    }

    /* ── 몸 움직임 ── */
    const hitBox = (x, y, z) => { for (let b = Math.floor(y); b <= Math.floor(y + 1.75); b++) for (let a = Math.floor(x - .3); a <= Math.floor(x + .3); a++) for (let c = Math.floor(z - .3); c <= Math.floor(z + .3); c++) { const k = w.get(a, b, c); if (!SOLID[k]) continue; const it = ITEMS[k]; if (it && it.shape === 'box' && k !== 11) { const X = it.box; if (x + .3 > a + X[0] && x - .3 < a + X[3] && z + .3 > c + X[2] && z - .3 < c + X[5] && y < b + X[4] && y + 1.75 > b) return b + X[4]; } else return b + 1; } return 0; };
    function move(dt) {
      if (keys.yl || keys.yr || keys.yu || keys.yd) turn((keys.yr - keys.yl) * dt * 420, (keys.yd - keys.yu) * dt * 300, .005);
      let ix = keys.r - keys.l + joy.x, iz = keys.f - keys.b - joy.y; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const feet = w.get(Math.floor(P.x), Math.floor(P.y + .4), Math.floor(P.z)), headB = w.get(Math.floor(P.x), Math.floor(P.y + 1.55), Math.floor(P.z)); P.water = !!(feet && ITEMS[feet] && ITEMS[feet].liquid); aqua.style.opacity = headB === 12 ? .42 : headB === 13 ? .6 : 0; aqua.classList.toggle('dirty', headB === 13);
      P.run = (keys.run || P.dash) && iz > .3 && !keys.sneak && (cre || st.food > 4); const sp = P.fly ? (P.run ? 16 : 9) : P.water ? 2.8 : keys.sneak ? 1.8 : P.run ? 6.6 : 4.4, s = Math.sin(P.yaw), c = Math.cos(P.yaw), tx = (ix * c - iz * s) * sp, tz = (-ix * s - iz * c) * sp, ac = Math.min(1, dt * (P.ground || P.fly ? 12 : P.water ? 6 : 5)); P.vx += (tx - P.vx) * ac; P.vz += (tz - P.vz) * ac;
      if (P.fly) P.vy += ((keys.jump - keys.sneak) * 9 - P.vy) * Math.min(1, dt * 10); else if (P.water) { P.vy += (keys.jump ? 16 : -7) * dt; P.vy = clamp(P.vy, -2.6, 3.6); P.fall = 0; } else { P.vy = Math.max(-38, P.vy - 25 * dt); if (keys.jump && P.ground) { P.vy = 8.1; P.ground = false; } }
      const steps = Math.ceil(Math.max(Math.abs(P.vx), Math.abs(P.vy), Math.abs(P.vz)) * dt / .3) || 1, d = dt / steps; const was = P.ground; let blocked = false;
      for (let i = 0; i < steps; i++) {
        const edge = keys.sneak && was && !P.fly; const tryAxis = k => { const v = P[k] + P['v' + k] * d, n = { x: P.x, z: P.z, [k]: v }; if (v < 1.3 || v > W - 1.3) { P['v' + k] = 0; return; } const top = hitBox(n.x, P.y, n.z); if (top) { if (P.ground && top - P.y <= .5 && top > P.y && !hitBox(n.x, top + .001, n.z)) { P.y = top + .001; P[k] = v; } else { blocked = true; P['v' + k] = 0; } return; } if (edge && !hitBox(n.x, P.y - .1, n.z)) { P['v' + k] = 0; return; } P[k] = v; }; tryAxis('x'); tryAxis('z');
        const ny = P.y + P.vy * d, top = hitBox(P.x, ny, P.z); if (top) { if (P.vy <= 0) { P.y = Math.abs(top - P.y) < 1.01 ? Math.max(top, ny) + .0005 : P.y; if (!P.ground && P.fall > 3.6 && !P.fly) { const dm = Math.floor(P.fall - 3); damage(dm, '높은 곳에서 떨어졌어요!'); } P.ground = true; if (P.fly && keys.sneak) P.fly = false; P.fall = 0; } P.vy = 0; } else { if (ny < P.y && !P.fly) P.fall += P.y - ny; P.y = ny; if (Math.abs(P.vy) > .5) P.ground = false; }
      }
      if (blocked && P.ground && l > .3 && (touch || opt.auto) && !hitBox(P.x + tx * .06, P.y + 1.02, P.z + tz * .06)) { P.vy = 8.1; P.ground = false; } if (blocked && P.water && keys.jump) P.vy = 5.5; if (P.y < -5) { [P.x, P.y, P.z] = w.spawn; P.vy = 0; }
      const bob = P.ground && l > .1 ? Math.sin((P.bob = (P.bob || 0) + dt * (P.run ? 13 : 9))) * .045 : 0; cam.position.set(P.x, P.y + (keys.sneak && !P.fly ? 1.42 : 1.6) + bob, P.z); cam.rotation.set(P.pitch, P.yaw, 0); const fov = P.run ? 80 : 72; if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix(); }
    }

    /* ── 하늘·지도·세계 시간 ── */
    const cA = new THREE.Color(), cB = new THREE.Color(); function sky(dt, t) {
      if (!paused && !(cre && st.time > .2 && st.time < .3)) st.time = (st.time + dt / DAY) % 1; const a = st.time * 6.2832, s = Math.sin(a), day = clamp(s * 2.6 + .5, .26, 1), dusk = clamp(1 - Math.abs(s) * 3.6, 0, 1); const cb = cre ? 0 : clamp(st.carbon / 100, 0, 1);
      cA.set(0x16224a).lerp(cB.set(0x86c9f5).lerp(new THREE.Color(0xb9b3a0), cb * .75), clamp(s * 2.6 + .4, 0, 1)); if (dusk) cA.lerp(cB.set(0xf09a5a), dusk * .55); scene.background.copy(cA); w.uni.uFog.value.copy(cA); scene.fog.color.copy(cA); const far = opt.view * (1 - cb * .22); w.uni.uFar.value = scene.fog.far = far; w.uni.uNear.value = scene.fog.near = far * .5; w.uni.uDay.value = day; w.uni.uTint.value.set(0xffffff).lerp(cB.set(0x9db4ff), 1 - day).lerp(cB.set(0xffc490), dusk * .4); w.uni.uTime.value = t; amb.intensity = .3 + day * .42; sunL.intensity = day * .55;
      sun.position.set(cam.position.x + Math.cos(a) * 130, cam.position.y + s * 130, cam.position.z - 30); moon.position.set(cam.position.x - Math.cos(a) * 130, cam.position.y - s * 130, cam.position.z + 30); sun.lookAt(cam.position); moon.lookAt(cam.position); stars.position.copy(cam.position); stars.material.opacity = clamp(-s * 2.5, 0, 1); clouds.position.x = W / 2 + ((t * .7) % 60) - 30; clouds.material.color.setScalar(.25 + day * .75);
      w.chunks.forEach(c => { const v = Math.hypot(c.x - P.x, c.z - P.z) < far + 12; if (c.s) c.s.visible = v; if (c.w) c.w.visible = v; }); spots[35].forEach(g => g.rotation.z = t * 2.4);
    }
    const mctx = map.getContext('2d'), mimg = mctx.createImageData(72, 72); function drawMap() { const a = EC.atlas().avg, px = Math.floor(P.x) - 36, pz = Math.floor(P.z) - 36; for (let z = 0; z < 72; z++) for (let x = 0; x < 72; x++) { const wx = px + x, wz = pz + z, k = (z * 72 + x) * 4; let c = [63, 147, 221]; if (wx >= 0 && wz >= 0 && wx < W && wz < W) { const y = w.topY(wx, wz), b = w.get(wx, y, wz); if (b) { c = a[ITEMS[b].t[1]]; const f = .62 + y / 48; c = [c[0] * f, c[1] * f, c[2] * f]; } } mimg.data[k] = c[0]; mimg.data[k + 1] = c[1]; mimg.data[k + 2] = c[2]; mimg.data[k + 3] = 255; } mctx.putImageData(mimg, 0, 0); mctx.save(); mctx.translate(36, 36); mctx.rotate(-P.yaw); mctx.fillStyle = '#fff'; mctx.strokeStyle = '#c0392b'; mctx.beginPath(); mctx.moveTo(0, -5); mctx.lineTo(3.6, 4); mctx.lineTo(-3.6, 4); mctx.closePath(); mctx.fill(); mctx.stroke(); mctx.restore(); const hr = Math.floor((st.time * 24 + 6) % 24); clock.textContent = (night() ? '🌙 ' : '☀️ ') + String(hr).padStart(2, '0') + '시'; }
    let sT = 0, wT = 0, mT = 0, aT = 0, warned = night(); function slow(dt) {
      sT += dt; wT += dt; mT += dt; aT += dt; st.sap.forEach(s => s.t -= dt); const g = st.sap.filter(s => s.t <= 0); if (g.length) { st.sap = st.sap.filter(s => s.t > 0); g.forEach(grow); after(); }
      if (wT > .45) { wT = 0; if (spots[38].size && w.cnt.dirty) { [...spots[38]].forEach(i => { const [x, y, z] = xyz(i), L = []; let bd = []; for (let a = -9; a <= 9; a++) for (let b = -5; b <= 3; b++) for (let c = -9; c <= 9; c++) if (w.get(x + a, y + b, z + c) === 13) bd.push([a * a + b * b + c * c, x + a, y + b, z + c]); bd.sort((p, q) => p[0] - q[0]).slice(0, 4).forEach(p => L.push([p[1], p[2], p[3], 12])); if (L.length) { w.setMany(L); dirtySave = true; } }); if (!w.cnt.dirty) { say('💧 연못이 완전히 맑아졌어요! 개구리가 돌아올 거예요.', 'good'); snd('win'); } }
        if (!cre && st.eco > 25) { const L = []; for (let k = 0; k < 24; k++) { const x = 20 + Math.random() * (W - 40) | 0, z = 20 + Math.random() * (W - 40) | 0, y = w.topY(x, z); if (w.get(x, y, z) === 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(q => [y - 1, y, y + 1].some(b => w.get(x + q[0], b, z + q[1]) === 1))) L.push([x, y, z, 1]); } if (L.length) { w.setMany(L); dirtySave = true; } } }
      if (mT > .5) { mT = 0; drawMap(); if (!cre) { const n = night(); if (n && !warned) say(st.eco >= 80 ? '🌙 공기가 맑아서 별이 잘 보여요.' : '🌙 밤이에요. 스모그 몬스터가 나와요! 횃불을 놓거나 침낭에서 자요.', 'warn'); warned = n; } }
      if (aT > 1.5) { aT = 0; after(); } if (sT > 12) { sT = 0; if (dirtySave) save(); else savePos(); }
    }
    let lastPos = ''; const savePos = () => { const k = [P.x, P.y, P.z].map(v => v.toFixed(0)).join(); if (k !== lastPos) { lastPos = k; save(); } };
    let full0 = false; function save() { dirtySave = false; try { localStorage.setItem(wKey(mode), JSON.stringify({ v: 1, seed, edits: w.edits(), inv, st, p: [P.x, P.y, P.z, P.yaw, P.pitch].map(v => +v.toFixed(3)) })); full0 = false; } catch (e) { if (!full0) { full0 = true; say('⚠️ 이 기기의 저장 공간이 부족해서 세계를 저장하지 못했어요. 선생님께 알려 주세요.', 'warn'); } } Eco.store.save(); }
    const onHide = () => { if (document.hidden && alive) save(); }, onBye = () => alive && save(); document.addEventListener('visibilitychange', onHide); addEventListener('pagehide', onBye);

    /* ── 루프 ── */
    let last = performance.now(), T = 0; function frame(now) {
      if (!alive) return; raf = requestAnimationFrame(frame); step(Math.min(.05, (now - last) / 1000)); last = now;
    }
    function step(dt) {
      if (!paused) { T += dt; move(dt); doBreak(dt); vitals(dt); mobTick(dt, T); slow(dt); swing -= dt; if (nameT > 0 && (nameT -= dt) <= 0) name.style.opacity = 0;
        const t = breaking || !touch ? target() : null; sel.visible = !!t; if (t) { const X = ITEMS[t.b].box; if (X) { sel.scale.set(X[3] - X[0], X[4] - X[1], X[5] - X[2]); sel.position.set(t.x + (X[0] + X[3]) / 2, t.y + (X[1] + X[4]) / 2, t.z + (X[2] + X[5]) / 2); } else { sel.scale.set(1, 1, 1); sel.position.set(t.x + .5, t.y + .5, t.z + .5); } }
        bit.forEach((b, i) => { if (b.t > 0) { b.t -= dt; b.vy -= 12 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; M4.makeTranslation(b.x, b.y, b.z); } else M4.makeTranslation(0, -99, 0); bits.setMatrixAt(i, M4); }); bits.instanceMatrix.needsUpdate = true; }
      sky(dt, T); w.flush(3, P.x, P.z); ren.render(scene, cam);
    }
    w.flush(12, P.x, P.z); cam.position.set(P.x, P.y + 1.6, P.z); drawHot(); drawVit(); st.eco = eco(); after(); drawMap(); showName();
    if (!sv) { if (cre) say('🧱 평평한 섬이에요. 가방(E)에서 블록을 골라 마음껏 지어요. 점프를 두 번 누르면 날 수 있어요!', 'good'); else { say('🏝️ 쓰레기와 스모그로 시든 섬에 도착했어요. 섬을 되살려 주세요!', 'good'); say(touch ? '⛏️ 왼쪽 원으로 걷고, 화면을 끌어 둘러봐요. 블록을 꾹 누르면 캐져요.' : '⛏️ 화면을 누르면 시작! WASD로 걷고, 왼쪽 버튼을 꾹 누르면 캐져요.'); say('🌲 먼저 마른 나무를 캐고 가방(E)에서 판자와 제작대를 만들어요.'); } } else say('👋 다시 왔네요! 이어서 시작해요.', 'good');
    raf = requestAnimationFrame(frame); if (!touch) lock();
    return { P, st, inv, w, mobs, keys, add, put, step, useItem, target, openBag, openMenu, close, spawnMob, save, after, harvest, eco, recipes: RECIPES, setBreak: v => breaking = v, setAim: v => aim = v,
      destroy() { if (!alive) return; save(); alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); document.removeEventListener('pointerlockchange', onLock); document.removeEventListener('pointerlockerror', onErr); removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onHide); removeEventListener('pagehide', onBye); if (document.pointerLockElement) document.exitPointerLock(); if (document.fullscreenElement) document.exitFullscreen(); w.dispose(); ren.dispose(); ren.forceContextLoss && ren.forceContextLoss(); wrap.remove(); } };
  }

  function helpTable(touch) {
    const pc = [['W A S D', '걷기 (W 두 번 = 달리기)'], ['Space', '점프 · 크리에이티브에서 두 번 = 날기'], ['마우스', '둘러보기 (Esc로 마우스 풀기, 방향키도 가능)'], ['왼쪽 꾹 / G', '블록 캐기 · 스모그 정화'], ['오른쪽 / F', '블록 놓기 · 먹기 · 장치 열기 · 동물과 인사'], ['1~9 / 휠', '단축칸 고르기'], ['E', '가방과 제작'], ['P', '메뉴'], ['Shift', '살금살금 (가장자리에서 안 떨어져요)']];
    const tc = [['왼쪽 원', '걷기 (끝까지 밀면 달리기)'], ['화면 끌기', '둘러보기'], ['톡 누르기', '블록 놓기 · 쓰기 · 동물과 인사'], ['꾹 누르기 / ⛏️', '블록 캐기'], ['✋', '가운데 놓기 · 먹기'], ['⤒', '점프 (낮은 턱은 저절로 올라가요)'], ['🎒', '가방과 제작']];
    return h('div', (touch ? tc : pc).map(r => h('div.ec2-key', h('kbd', r[0]), h('span', r[1]))));
  }

  Eco.ecocraft = function () {
    const box = h('div'); if (!window.THREE || !Eco.EC) { box.append(h('div.note', '3D 엔진(three.js)을 불러오지 못했어요. 새로고침 해 주세요.')); return box; }
    let game = null; const DK = 'ecoai.device', getDev = () => { let d; try { d = localStorage.getItem(DK); } catch (e) { } return d || (window.matchMedia && matchMedia('(pointer:coarse)').matches ? 'touch' : 'kbd'); }; let dev = getDev();
    const play = m => { box.innerHTML = ''; const ld = h('div.ec2.load', '섬을 만드는 중…'); box.append(ld); setTimeout(() => { if (!box.isConnected) return; try { game = start(box, m, dev, title); Eco._ec = game; ld.remove(); box.scrollIntoView({ block: 'center' }); } catch (e) { console.error(e); ld.textContent = '3D 화면을 열지 못했어요. 새로고침 하거나 다른 브라우저(크롬)로 열어 주세요.'; } }, 60); };
    function title() {
      if (game) { game.destroy(); game = Eco._ec = null; } box.innerHTML = ''; const n = Object.keys(meta().ach).length, A1 = load('adv'), C1 = load('cre');
      const big = (m, ic, t, sub, cls) => h('button.ec2-big' + cls, { type: 'button', onclick: () => play(m) }, h('img', { src: Eco.EC.icon(Eco.EC.B[ic]), alt: '' }), h('div', h('b', t), h('small', sub)), h('span', '›'));
      const wipe = (m, t) => h('button', { type: 'button', onclick: () => { if (confirm(t + ' 세계를 지우고 새로 시작할까요? 지은 것과 가방이 모두 사라져요.')) { try { localStorage.removeItem(wKey(m)); } catch (e) { } title(); } } }, '🔄 ' + t + ' 새 세계');
      const dv = h('div.ec2-seg.dev', [['kbd', '💻 컴퓨터·크롬북'], ['touch', '📱 태블릿·휴대폰']].map(d => h('button' + (dev === d[0] ? '.on' : ''), { type: 'button', onclick: () => { dev = d[0]; try { localStorage.setItem(DK, dev); } catch (e) { } title(); } }, d[1])));
      box.append(h('div.ec2-title', h('div.ec2-tin', h('h2', h('em', '에코'), '크래프트'), h('p', '시든 섬을 되살리는 블록 생존 모험'), big('adv', 'pick2', '모험', A1 ? '이어하기 · 생태 건강도 ' + (A1.st.eco || 0) + '%' : '캐고 만들고 심으며 섬을 되살려요', '.g'), big('cre', 'grass', '크리에이티브', C1 ? '이어하기 · 내가 지은 세계' : '모든 블록으로 자유롭게 지어요', '.bl'), dv, h('div.ec2-foot', h('span', '🏆 도전 과제 ' + n + ' / ' + ACH.length), A1 ? wipe('adv', '모험') : null, C1 ? wipe('cre', '크리에이티브') : null, Eco.store.get().meta.ec && Eco.ecocraftClassic ? h('a', { href: '#/meta/ecocraft-classic' }, '🌱 예전 작은 숲') : null))),
        h('div.grid.g2', { style: { marginTop: '16px', alignItems: 'start' } }, h('div.card', h('h3', '조작 방법'), helpTable(dev === 'touch')), h('div.card', h('h3', '섬을 되살리는 순서'), h('ol.ol', ['마른 나무를 캐서 판자·제작대·도구를 만들어요.', '쓰레기를 치우고, 묘목을 심어 시든 땅을 풀밭으로 바꿔요.', '돌과 광석을 캐서 화로·재활용기·물 정화기를 만들어요.', '태양광·풍력으로 석탄 없이 램프를 켜고 탄소를 줄여요.', '건강도가 오르면 동물 친구들이 하나씩 돌아와요!'].map(t => h('li', t))), h('div.note', '게임 속 섬은 며칠이면 되살아나지만, 진짜 숲이 돌아오는 데는 수십 년이 걸려요. 그래서 지금 있는 숲을 지키는 일이 가장 중요해요.'))));
    }
    title(); Eco.onLeave(() => { if (game) { game.destroy(); game = Eco._ec = null; } }); return box;
  };
  /** 학생 삭제·초기화 때 이 기기의 세계도 함께 지운다 */
  Eco.wipeWorlds = stKey => ['adv', 'cre'].forEach(m => { try { localStorage.removeItem('ecoai.ec2.' + m + '.' + stKey); } catch (e) { } });
})(window.Eco);
