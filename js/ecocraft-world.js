/* 에코크래프트 세계 엔진: 블록·아이템 정의, 픽셀 텍스처(코드로 직접 그림), 지형 생성, 빛 계산, 청크 메시 */
(function (Eco) {
  const W = 112, H = 48, CS = 16, NC = W / CS, SEA = 14, A = W * W, SIZE = A * H;
  const I = (x, y, z) => (y * W + z) * W + x;
  const inside = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < W && z < W && y < H;

  /* ───── 블록 ───── t: [옆, 위, 아래] 타일 이름 */
  const B = {}, ITEMS = {};
  const def = (id, key, name, t, o) => { t = [].concat(t); B[key] = id; ITEMS[id] = Object.assign({ id, key, name, block: true, t: [t[0], t[1] || t[0], t[2] || t[1] || t[0]], hard: 1, solid: true, opaque: true, shape: 'cube', light: 0 }, o); };
  const plant = { shape: 'cross', solid: false, opaque: false, hard: .05, plant: true }, clear = { opaque: false };
  def(1, 'grass', '풀밭 흙', ['grass_side', 'grass_top', 'dirt'], { hard: .7, drop: 2, tool: 'shovel' });
  def(2, 'dirt', '흙', 'dirt', { hard: .6, tool: 'shovel' });
  def(3, 'dry', '시든 흙', 'dry', { hard: .6, tool: 'shovel', info: '생명이 사라진 땅. 나무를 심거나 퇴비를 주면 되살아나요.' });
  def(4, 'sand', '모래', 'sand', { hard: .5, tool: 'shovel' });
  def(5, 'stone', '돌', 'stone', { hard: 2.2, tool: 'pick', tier: 1, drop: 6 });
  def(6, 'cobble', '조약돌', 'cobble', { hard: 2.2, tool: 'pick', tier: 1 });
  def(7, 'coalOre', '석탄 광석', 'coal_ore', { hard: 2.6, tool: 'pick', tier: 1, drop: 101 });
  def(8, 'copperOre', '구리 광석', 'copper_ore', { hard: 2.8, tool: 'pick', tier: 2, drop: 104 });
  def(9, 'ironOre', '철 광석', 'iron_ore', { hard: 3, tool: 'pick', tier: 2, drop: 102 });
  def(10, 'crystalOre', '에너지 수정 광석', 'crystal_ore', { hard: 3.4, tool: 'pick', tier: 3, drop: 106, light: 5 });
  def(11, 'bedrock', '기반암', 'bedrock', { hard: Infinity });
  def(12, 'water', '맑은 물', 'water', { solid: false, opaque: false, liquid: true, hard: Infinity });
  def(13, 'dirty', '오염된 물', 'dirty', { solid: false, opaque: false, liquid: true, hard: Infinity });
  def(14, 'log', '원목', ['log', 'log_top'], { hard: 1.6, tool: 'axe' });
  def(15, 'leaves', '나뭇잎', 'leaves', Object.assign({ hard: .25, leaf: true }, clear));
  def(16, 'pine', '솔잎', 'pine', Object.assign({ hard: .25, leaf: true }, clear));
  def(17, 'maple', '단풍잎', 'maple', Object.assign({ hard: .25, leaf: true }, clear));
  def(18, 'planks', '나무판자', 'planks', { hard: 1.2, tool: 'axe' });
  def(19, 'glass', '유리', 'glass', Object.assign({ hard: .4 }, clear));
  def(20, 'torch', '횃불', 'torch', { shape: 'box', box: [.42, 0, .42, .58, .62, .58], solid: false, opaque: false, hard: .05, light: 14, attach: true });
  def(21, 'sapling', '묘목', 'sapling', Object.assign({}, plant, { info: '흙 위에 심으면 자라서 나무가 되고 둘레의 시든 땅을 살려요.' }));
  def(22, 'flowerR', '빨간 들꽃', 'flower_r', plant); def(23, 'flowerY', '노란 민들레', 'flower_y', plant);
  def(24, 'tallgrass', '풀', 'tallgrass', Object.assign({}, plant, { drop: 0 }));
  def(25, 'berry', '산딸기 덤불', 'berry', Object.assign({}, plant, { drop: 112 })); def(26, 'mushroom', '버섯', 'mushroom', plant);
  const trash = { hard: .9, trash: true, solid: true, opaque: false, shape: 'box', box: [.08, 0, .08, .92, .7, .92] };
  def(27, 'tPlastic', '버려진 플라스틱', 't_plastic', Object.assign({}, trash, { drop: 107 })); def(28, 'tCan', '버려진 캔', 't_can', Object.assign({}, trash, { drop: 108 })); def(29, 'tPaper', '버려진 종이', 't_paper', Object.assign({}, trash, { drop: 109 }));
  def(30, 'bench', '제작대', ['bench_side', 'bench_top', 'planks'], { hard: 1.2, tool: 'axe', use: '가까이에서 가방(E)을 열면 더 많은 물건을 만들 수 있어요.' });
  def(31, 'furnace', '화로', ['furnace', 'stone'], { hard: 2.2, tool: 'pick', use: '석탄을 태워 광석을 녹여요. 탄소가 늘어나니 태양열 화로도 만들어 보세요!' });
  def(32, 'solarOven', '태양열 화로', ['solar_oven', 'solar_oven_top', 'iron_block'], { hard: 1.5, use: '햇빛으로 광석을 녹여요. 석탄도 탄소도 필요 없어요!' });
  def(33, 'recycler', '재활용기', ['recycler', 'recycler_top', 'iron_block'], { hard: 1.5, use: '모은 쓰레기를 새 자원으로 바꿔요. 가까이에서 가방(E)을 여세요.' });
  def(34, 'solar', '태양광 패널', ['iron_block', 'solar'], { shape: 'box', box: [0, 0, 0, 1, .28, 1], opaque: false, hard: .8, power: true });
  def(35, 'wind', '풍력 발전기', 'white_metal', { shape: 'box', box: [.4, 0, .4, .6, 1, .6], opaque: false, hard: 1, power: true });
  def(36, 'lamp', 'LED 램프', 'lamp', { hard: .5, use: '8칸 안에 태양광 패널이나 풍력 발전기가 있으면 불이 켜져요.' });
  def(37, 'lampOn', '켜진 LED 램프', 'lamp_on', { hard: .5, drop: 36, light: 15, hidden: true });
  def(38, 'purifier', '물 정화기', ['purifier', 'purifier_top', 'iron_block'], { hard: 1.2, light: 6, use: '오염된 물 가까이에 두면 물을 조금씩 맑게 해요.' });
  def(39, 'birdhouse', '새집', ['birdhouse', 'birdhouse_top'], { shape: 'box', box: [.18, 0, .18, .82, .85, .82], opaque: false, hard: .5 });
  def(40, 'beehive', '벌통', ['beehive', 'planks'], { hard: .6 });
  def(41, 'brick', '돌벽돌', 'brick', { hard: 2.2, tool: 'pick' });
  [['white', '하얀', '#eef2f0'], ['red', '빨간', '#d8504a'], ['orange', '주황', '#ee8a3a'], ['yellow', '노란', '#f3cb45'], ['green', '초록', '#58ad4e'], ['blue', '파란', '#4a8fdc'], ['purple', '보라', '#8a63cf'], ['black', '검은', '#3a3d46']].forEach((c, i) => def(42 + i, 're_' + c[0], c[1] + ' 재생 블록', 're_' + c[0], { hard: .8, color: c[2] }));
  def(50, 'bag', '침낭', ['bag_side', 'bag'], { shape: 'box', box: [0, 0, 0, 1, .3, 1], opaque: false, hard: .3, use: '밤에 누르면 아침까지 잘 수 있어요.' });
  def(51, 'snow', '눈 덮인 흙', ['snow_side', 'snow', 'dirt'], { hard: .6, tool: 'shovel', drop: 2 });

  const item = (id, key, name, o) => { B[key] = id; ITEMS[id] = Object.assign({ id, key, name }, o); };
  item(100, 'stick', '막대기'); item(101, 'coal', '석탄'); item(102, 'rawIron', '철 원석'); item(103, 'iron', '철 주괴'); item(104, 'rawCopper', '구리 원석'); item(105, 'copper', '구리 주괴'); item(106, 'crystal', '에너지 수정');
  item(107, 'plastic', '플라스틱', { info: '재활용기에서 재생 블록이 돼요.' }); item(108, 'can', '캔', { info: '재활용기에서 철이 돼요.' }); item(109, 'paper', '종이', { info: '재활용기에서 나무판자가 돼요.' });
  item(110, 'compost', '퇴비', { use: true, info: '시든 흙을 살리거나 묘목을 바로 키워요.' });
  item(111, 'apple', '사과', { food: 4 }); item(112, 'berries', '산딸기', { food: 2 }); item(113, 'roast', '구운 버섯', { food: 6 }); item(114, 'jam', '산딸기 잼', { food: 8 });
  item(120, 'pick1', '나무 곡괭이', { toolType: 'pick', tierN: 1, speed: 2.2, max: 1 }); item(121, 'pick2', '돌 곡괭이', { toolType: 'pick', tierN: 2, speed: 3.6, max: 1 }); item(122, 'pick3', '철 곡괭이', { toolType: 'pick', tierN: 3, speed: 6, max: 1 });
  item(123, 'axe1', '나무 도끼', { toolType: 'axe', tierN: 1, speed: 2.4, max: 1 }); item(124, 'axe2', '돌 도끼', { toolType: 'axe', tierN: 2, speed: 4, max: 1 });
  item(125, 'shovel1', '나무 삽', { toolType: 'shovel', tierN: 1, speed: 3, max: 1 });
  item(126, 'tongs', '쓰레기 집게', { toolType: 'trash', tierN: 1, speed: 8, max: 1, info: '쓰레기를 빨리 줍고 두 배로 얻어요.' });
  item(127, 'can_water', '물뿌리개', { use: true, max: 1, info: '묘목을 빨리 키우고 시든 흙에 풀을 틔워요.' });
  item(128, 'broom', '바람 빗자루', { max: 1, dmg: 5, info: '스모그 몬스터를 한 번에 크게 정화해요.' });

  const SOLID = new Uint8Array(256), OPAQ = new Uint8Array(256), EMIT = new Uint8Array(256), DIM = new Uint8Array(256);
  for (let i = 1; i < 100; i++) { const b = ITEMS[i]; if (!b) continue; SOLID[i] = b.solid ? 1 : 0; OPAQ[i] = b.opaque ? 1 : 0; EMIT[i] = b.light; DIM[i] = b.liquid ? 2 : b.leaf ? 2 : 0; }

  /* ───── 난수·잡음 ───── */
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1234567) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
  function n2(x, z, s) { const a = Math.floor(x), b = Math.floor(z), u = sm(x - a), v = sm(z - b); return lerp(lerp(hash(a, 0, b, s), hash(a + 1, 0, b, s), u), lerp(hash(a, 0, b + 1, s), hash(a + 1, 0, b + 1, s), u), v); }
  function n3(x, y, z, s) { const a = Math.floor(x), c = Math.floor(y), b = Math.floor(z), u = sm(x - a), w = sm(y - c), v = sm(z - b); const f = yy => lerp(lerp(hash(a, yy, b, s), hash(a + 1, yy, b, s), u), lerp(hash(a, yy, b + 1, s), hash(a + 1, yy, b + 1, s), u), v); return lerp(f(c), f(c + 1), w); }

  /* ───── 텍스처 아틀라스 (16×16 픽셀을 코드로 그림) ───── */
  const TILE = {}; let atlas = null;
  function buildAtlas() {
    if (atlas) return atlas;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d', { willReadFrequently: true }); let n = 0;
    const R = rng(77), px = (x, y, c, w = 1, hh = 1) => { g.fillStyle = c; g.fillRect(ox + x, oy + y, w, hh); }; let ox, oy;
    const shade = (hex, d) => { const v = parseInt(hex.slice(1), 16), f = k => Math.max(0, Math.min(255, (v >> k & 255) + d)); return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; };
    const noise = (c, amt = 14, y0 = 0, y1 = 16) => { for (let y = y0; y < y1; y++) for (let x = 0; x < 16; x++) px(x, y, shade(c, ((R() - .5) * 2 * amt) | 0)); };
    const dots = (cs, k, s = 2) => { for (let i = 0; i < k; i++) px(R() * (17 - s) | 0, R() * (17 - s) | 0, cs[R() * cs.length | 0], s, R() < .5 ? s : 1); };
    const frame = (c, d) => { px(0, 0, c, 16, 1); px(0, 0, c, 1, 16); px(0, 15, d, 16, 1); px(15, 0, d, 1, 16); };
    const T = (name, fn) => { TILE[name] = n; ox = (n % 16) * 16; oy = (n / 16 | 0) * 16; n++; fn(); };
    T('grass_top', () => { noise('#69b548', 16); dots(['#7fcb58', '#559e3a'], 14, 1); });
    T('dirt', () => { noise('#8b6242', 12); dots(['#765035', '#9d7350'], 10); });
    T('grass_side', () => { noise('#8b6242', 12); for (let x = 0; x < 16; x++) { const d = 3 + (R() * 3 | 0); for (let y = 0; y < d; y++) px(x, y, shade('#69b548', (R() - .5) * 28 | 0)); } });
    T('dry', () => { noise('#b39a78', 9); dots(['#a68c6a', '#bfa886'], 12); [[2, 3, 1, 2], [3, 5, 2, 1], [5, 6, 1, 2], [10, 9, 2, 1], [12, 10, 1, 3], [11, 2, 2, 1], [4, 12, 2, 1]].forEach(c => px(c[0], c[1], '#9a8160', c[2], c[3])); });
    T('sand', () => { noise('#e7d49a', 9); dots(['#d9c383', '#f1e2b0'], 10, 1); });
    const stone = () => { noise('#8d9196', 9); dots(['#7b7f85', '#9da2a7'], 12, 3); };
    T('stone', stone);
    T('cobble', () => { noise('#6f7378', 6); [[0, 0, 6, 5], [7, 0, 5, 4], [13, 0, 3, 6], [0, 6, 4, 5], [5, 5, 7, 5], [13, 7, 3, 4], [0, 12, 7, 4], [8, 11, 4, 5], [13, 12, 3, 4]].forEach(c => { px(c[0], c[1], shade('#979ca1', (R() - .5) * 26 | 0), c[2], c[3]); px(c[0], c[1], '#abb0b5', c[2], 1); }); });
    const ore = (a, b) => () => { stone(); [[3, 3], [9, 2], [6, 7], [11, 9], [2, 11], [8, 12]].forEach(p => { px(p[0], p[1], a, 3, 2); px(p[0] + 1, p[1] - 1, a, 2, 1); px(p[0], p[1], b, 1, 1); }); };
    T('coal_ore', ore('#2b2d33', '#4c4f58')); T('copper_ore', ore('#d67a45', '#f2a673')); T('iron_ore', ore('#d9b493', '#f3dcc5')); T('crystal_ore', ore('#2fd6c8', '#c2fff6'));
    T('bedrock', () => { noise('#45474d', 26); dots(['#2b2c31', '#5d6068'], 16, 3); });
    T('water', () => { noise('#3f93dd', 7); dots(['#63aeea', '#3585cf'], 9, 3); }); T('dirty', () => { noise('#736a37', 10); dots(['#8f8444', '#57502a', '#94955a'], 12, 3); });
    T('log', () => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) px(x, y, shade('#73502f', (x % 4 === 0 ? -22 : 0) + (R() - .5) * 16 | 0)); });
    T('log_top', () => { noise('#73502f', 8); for (let r = 6; r >= 0; r -= 2) px(8 - r, 8 - r, r % 4 ? '#c79f68' : '#ad8550', r * 2 || 1, r * 2 || 1); });
    const leaf = (c, hole) => () => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (R() > hole) px(x, y, shade(c, (R() - .5) * 54 | 0)); };
    T('leaves', leaf('#4b9b3c', .1)); T('pine', leaf('#2f6e47', .08)); T('maple', leaf('#dd7a34', .1));
    T('planks', () => { noise('#c1935a', 8); [3, 7, 11, 15].forEach((y, i) => { px(0, y, '#8d6638', 16, 1); px(i % 2 ? 4 : 11, y - 3, '#8d6638', 1, 3); }); });
    T('glass', () => { frame('#dff4fb', '#a9d3e2'); px(3, 3, '#ffffff', 3, 1); px(3, 4, '#ffffff', 1, 2); px(10, 11, '#ffffff', 2, 1); });
    T('torch', () => { noise('#8a5d33', 10); px(0, 0, '#ffe98a', 16, 4); px(0, 4, '#ff9f2e', 16, 3); });
    const stem = (c, x, y, hh) => px(x, y, c, 1, hh);
    T('sapling', () => { stem('#7a5230', 7, 9, 7); stem('#7a5230', 8, 9, 7);[[4, 3, 8, 5], [6, 1, 4, 2], [3, 5, 2, 2], [11, 5, 2, 2]].forEach(r => px(r[0], r[1], '#5eb944', r[2], r[3])); px(5, 4, '#8ade6a', 2, 1); px(9, 5, '#3f8f30', 2, 2); });
    const flower = (c, m) => () => { stem('#3f8f30', 8, 8, 8); px(6, 12, '#4fa83a', 2, 1); px(9, 11, '#4fa83a', 2, 1); px(6, 4, c, 5, 5); px(7, 3, c, 3, 7); px(5, 5, c, 7, 3); px(7, 5, m, 3, 3); };
    T('flower_r', flower('#e5484d', '#ffd54a')); T('flower_y', flower('#ffd23f', '#f09a1a'));
    T('tallgrass', () => { for (let i = 0; i < 9; i++) { const x = 1 + i * 1.6 | 0, hh = 5 + (R() * 8 | 0); for (let y = 0; y < hh; y++) px(x + (y > hh * .6 ? (i % 2 ? 1 : -1) : 0), 15 - y, shade('#63b044', y * 4 - 16)); } });
    T('berry', () => { for (let y = 5; y < 16; y++) for (let x = 2; x < 14; x++) if (R() > .16) px(x, y, shade('#3f8a35', (R() - .5) * 40 | 0));[[4, 7], [9, 6], [6, 11], [11, 11], [3, 13]].forEach(p => px(p[0], p[1], '#e23c56', 2, 2)); });
    T('mushroom', () => { px(7, 9, '#f2e6cf', 3, 7); px(4, 6, '#c9533f', 9, 4); px(5, 5, '#c9533f', 7, 1); px(6, 7, '#fff', 1, 1); px(10, 6, '#fff', 1, 1); });
    T('t_plastic', () => { noise('#9fc3d6', 8);[[1, 1, 5, 7, '#58b4e8'], [7, 0, 4, 9, '#e9f4f8'], [12, 3, 4, 6, '#f26d7d'], [0, 9, 7, 6, '#ffd95c'], [8, 10, 7, 5, '#6fd1a5']].forEach(r => { px(r[0], r[1], r[4], r[2], r[3]); px(r[0], r[1], '#ffffff', r[2], 1); px(r[0], r[1] + r[3] - 1, '#6b8794', r[2], 1); }); });
    T('t_can', () => { noise('#7d858c', 8);[[1, 1, '#d8434b'], [6, 0, '#c9d0d6'], [11, 2, '#3fa05b'], [0, 9, '#c9d0d6'], [5, 8, '#e6a62e'], [10, 9, '#d8434b']].forEach(r => { px(r[0], r[1], '#dfe5ea', 4, 6); px(r[0], r[1] + 1, r[2], 4, 4); }); });
    T('t_paper', () => { noise('#cbb892', 7);[[0, 1, 9, 4], [7, 5, 9, 4], [1, 9, 8, 4], [8, 11, 8, 4]].forEach(r => { px(r[0], r[1], '#f5f0e2', r[2], r[3]); px(r[0] + 1, r[1] + 1, '#8d8878', r[2] - 3, 1); px(r[0], r[1] + r[3], '#a08d68', r[2], 1); }); });
    T('bench_side', () => { noise('#a97a45', 8); px(0, 0, '#d6ac6e', 16, 3); px(0, 3, '#7a5430', 16, 1); px(3, 6, '#5a3c20', 2, 7); px(2, 5, '#aeb6bd', 4, 2); px(10, 6, '#aeb6bd', 3, 5); px(11, 11, '#5a3c20', 1, 3); });
    T('bench_top', () => { noise('#d6ac6e', 7); frame('#7a5430', '#7a5430'); px(5, 1, '#9b713e', 1, 14); px(10, 1, '#9b713e', 1, 14); px(1, 5, '#9b713e', 14, 1); px(1, 10, '#9b713e', 14, 1); });
    T('furnace', () => { stone(); frame('#a9aeb3', '#63676c'); px(4, 3, '#4c4f55', 8, 2); px(3, 8, '#2a2b30', 10, 6); px(5, 11, '#ff8a2a', 6, 3); px(6, 10, '#ffd34d', 2, 3); px(9, 11, '#ffd34d', 1, 2); });
    const metal = () => { noise('#cfd6da', 5); frame('#eef3f5', '#97a1a8'); };
    T('iron_block', metal); T('white_metal', () => noise('#f0f4f5', 5));
    T('solar_oven', () => { metal(); px(3, 5, '#243044', 10, 8); px(4, 6, '#ffb43a', 8, 6); px(5, 7, '#ffe48a', 6, 3); }); T('solar_oven_top', () => { metal(); px(2, 2, '#6fc4ef', 12, 12); px(3, 3, '#c9efff', 5, 2); px(7, 7, '#ffe07a', 3, 3); });
    T('recycler', () => { noise('#4aa564', 7); frame('#7fd094', '#2f7343'); px(4, 9, '#1f4a2c', 8, 4);[[7, 2], [6, 3], [8, 3], [5, 5], [10, 5], [5, 6], [10, 6], [6, 7], [7, 7], [8, 7], [9, 7]].forEach(p => px(p[0], p[1], '#f4fff6')); }); T('recycler_top', () => { noise('#4aa564', 7); frame('#7fd094', '#2f7343'); px(3, 3, '#1f4a2c', 10, 10); });
    T('solar', () => { noise('#22468c', 5); for (let i = 0; i < 16; i += 5) { px(i, 0, '#a9c4e8', 1, 16); px(0, i, '#a9c4e8', 16, 1); } px(2, 2, '#5f8fdd', 2, 1); px(12, 7, '#5f8fdd', 2, 1); });
    T('lamp', () => { noise('#a7a28d', 5); frame('#d3cdb4', '#6f6b5a'); px(5, 5, '#c6c0a6', 6, 6); }); T('lamp_on', () => { noise('#fff1b0', 4); frame('#ffd977', '#eeb347'); px(5, 5, '#ffffff', 6, 6); });
    T('purifier', () => { metal(); px(3, 3, '#1d6fae', 10, 10); px(4, 6, '#5cc7f5', 8, 6); px(5, 4, '#bff0ff', 2, 2); px(10, 5, '#bff0ff', 1, 1); }); T('purifier_top', () => { metal(); px(4, 4, '#5cc7f5', 8, 8); px(6, 6, '#e2f9ff', 4, 4); });
    T('birdhouse', () => { noise('#c98b4a', 8); px(0, 0, '#a8433a', 16, 4); px(6, 7, '#2a1c10', 4, 4); px(7, 12, '#7a4f26', 2, 2); }); T('birdhouse_top', () => { noise('#b84d42', 9); for (let i = 3; i < 16; i += 4) px(0, i, '#8c352d', 16, 1); });
    T('beehive', () => { noise('#e8b44a', 8); for (let i = 3; i < 16; i += 4) px(0, i, '#a87420', 16, 1); px(5, 9, '#3d2a10', 6, 2); });
    T('brick', () => { noise('#9b9fa4', 6); [0, 8].forEach((y, i) => { px(0, y + 7, '#6d7176', 16, 1); px(i ? 3 : 11, y, '#6d7176', 1, 7); px(0, y, '#b4b9be', 16, 1); }); });
    for (let i = 42; i < 50; i++) { const b = ITEMS[i]; T(b.key, () => { noise(b.color, 5); frame(shade(b.color, 34), shade(b.color, -38)); px(7, 5, shade(b.color, 40), 2, 1); px(5, 9, shade(b.color, 40), 1, 2); px(10, 9, shade(b.color, 40), 1, 2); }); }
    T('bag', () => { noise('#3d9a6b', 6); px(0, 0, '#f4f1e6', 16, 5); px(0, 5, '#2b7450', 16, 1); px(7, 6, '#f3cb45', 1, 10); }); T('bag_side', () => { noise('#2f7d56', 6); });
    T('snow', () => noise('#f2f8fc', 6)); T('snow_side', () => { noise('#8b6242', 12); for (let x = 0; x < 16; x++) px(x, 0, '#f2f8fc', 1, 3 + (R() * 3 | 0)); });
    const avg = {}; Object.keys(TILE).forEach(k => { const d = g.getImageData((TILE[k] % 16) * 16, (TILE[k] / 16 | 0) * 16, 16, 16).data; let r = 0, gg = 0, b = 0, c = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; c++; } avg[k] = [r / c | 0, gg / c | 0, b / c | 0]; });
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.flipY = false;
    return atlas = { cv, tex, avg };
  }

  /* 아이템 아이콘 (데이터 URL) */
  const iconCache = {};
  function icon(id) {
    if (iconCache[id]) return iconCache[id];
    const it = ITEMS[id], a = buildAtlas(), c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const tile = (name, dark) => { const t = document.createElement('canvas'); t.width = t.height = 16; const q = t.getContext('2d'); q.drawImage(a.cv, (TILE[name] % 16) * 16, (TILE[name] / 16 | 0) * 16, 16, 16, 0, 0, 16, 16); if (dark) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(0,0,0,' + dark + ')'; q.fillRect(0, 0, 16, 16); } return t; };
    if (it.block && it.shape === 'cross') g.drawImage(tile(it.t[0]), 4, 4, 40, 40);
    else if (it.key === 'torch') { g.fillStyle = '#8a5d33'; g.fillRect(21, 20, 6, 24); g.fillStyle = '#ff9f2e'; g.fillRect(19, 10, 10, 12); g.fillStyle = '#ffe98a'; g.fillRect(21, 8, 6, 8); }
    else if (it.key === 'wind') { g.fillStyle = '#c9d2d6'; g.fillRect(22, 20, 5, 25); g.translate(24, 19); g.fillStyle = '#ffffff'; g.strokeStyle = '#8fa0a8'; for (let i = 0; i < 3; i++) { g.rotate(Math.PI * 2 / 3); g.fillRect(-3, -17, 6, 17); g.strokeRect(-3, -17, 6, 17); } }
    else if (it.block) {
      const hh = it.shape === 'box' ? it.box[4] : 1, top = 13 + (1 - hh) * 22;
      const face = (m, t, ph) => { g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); g.drawImage(t, 0, 16 - 16 * ph, 16, 16 * ph, 0, 0, 16, 16 * ph); };
      face([1.25, .625, 0, 1.4, 4, top], tile(it.t[0], .2), hh); face([1.25, -.625, 0, 1.4, 24, top + 10], tile(it.t[0], .38), hh); face([1.25, -.625, 1.25, .625, 4, top], tile(it.t[1]), 1);
    } else { g.scale(3, 3); drawItem(g, it); }
    return iconCache[id] = c.toDataURL();
  }
  function drawItem(g, it) {
    const p = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, k = it.key;
    const stick = () => { for (let i = 0; i < 9; i++) { p(3 + i, 12 - i, '#8a5d33', 2, 1); p(3 + i, 13 - i, '#5f3e20'); } };
    const mat = ['', '#c1935a', '#a3a8ad', '#e6edf1'][it.tierN] || '#ccc', dk = ['', '#8d6638', '#70757a', '#9fabb3'][it.tierN] || '#888';
    if (it.toolType === 'pick') { stick(); [[5, 2, 6, 2], [10, 3, 3, 3], [12, 5, 2, 6], [4, 3, 2, 1]].forEach(r => p(r[0], r[1], mat, r[2], r[3])); p(13, 7, dk, 1, 4); p(5, 3, dk, 5, 1); }
    else if (it.toolType === 'axe') { stick(); p(8, 1, mat, 5, 6); p(6, 2, mat, 3, 4); p(6, 5, dk, 3, 1); p(12, 3, dk, 1, 4); }
    else if (it.toolType === 'shovel') { stick(); p(10, 1, mat, 5, 5); p(9, 3, mat, 2, 3); p(14, 2, dk, 1, 4); }
    else if (k === 'tongs') { for (let i = 0; i < 10; i++) { p(3 + i, 13 - i, '#e0523f', 2, 1); p(2 + i * .8, 11 - i, '#c9d0d6', 1, 2); } p(12, 2, '#5b6770', 3, 3); }
    else if (k === 'can_water') { p(4, 6, '#4a8fdc', 7, 8); p(4, 6, '#7fb6f2', 7, 1); p(11, 8, '#4a8fdc', 2, 1); p(12, 6, '#4a8fdc', 2, 2); p(13, 4, '#7fb6f2', 2, 2); p(2, 7, '#2f69ab', 2, 1); p(1, 8, '#2f69ab', 1, 4); p(2, 12, '#2f69ab', 2, 1); }
    else if (k === 'broom') { stick(); p(9, 1, '#8fe3d2', 5, 6); p(8, 3, '#c5fff3', 3, 3); p(12, 4, '#4fb8a5', 3, 4); }
    else if (k === 'stick') stick();
    else if (k === 'compost') { p(3, 8, '#6b4a2c', 10, 6); p(5, 6, '#7d5936', 6, 2); p(4, 9, '#8fcf5a', 2, 1); p(9, 10, '#8fcf5a', 2, 1); p(7, 4, '#5eb944', 2, 3); }
    else if (k === 'apple') { p(4, 5, '#d83a3f', 8, 8); p(3, 6, '#d83a3f', 10, 5); p(5, 6, '#ff8a80', 2, 2); p(8, 2, '#6b4424', 1, 3); p(9, 3, '#5eb944', 3, 1); }
    else if (k === 'berries') { [[3, 6], [8, 5], [6, 10], [10, 10]].forEach(b => { p(b[0], b[1], '#d92f4d', 4, 4); p(b[0], b[1], '#ff8296'); }); p(7, 2, '#4fa83a', 3, 3); }
    else if (k === 'roast') { p(7, 8, '#e8cfa0', 3, 6); p(3, 4, '#8a4a24', 11, 5); p(5, 3, '#a8602f', 7, 2); }
    else if (k === 'jam') { p(4, 5, '#c22f50', 8, 9); p(4, 3, '#f2dfb2', 8, 2); p(5, 7, '#f07a92', 2, 4); }
    else if (k === 'plastic') { p(6, 5, '#bfe6fb', 5, 9); p(7, 3, '#bfe6fb', 3, 2); p(7, 1, '#3e8fd8', 3, 2); p(6, 8, '#58b4e8', 5, 3); }
    else if (k === 'can') { p(5, 3, '#dfe5ea', 6, 11); p(5, 5, '#d8434b', 6, 7); p(6, 6, '#f7a0a4', 1, 5); }
    else if (k === 'paper') { p(4, 2, '#f7f3e8', 8, 12); [4, 6, 8, 10].forEach(y => p(5, y, '#a7a291', 6, 1)); }
    else if (k === 'crystal') { p(7, 1, '#c2fff6', 2, 3); p(5, 4, '#5cf0e1', 6, 6); p(6, 10, '#2fd6c8', 4, 3); p(7, 13, '#1a9d92', 2, 1); p(6, 5, '#ffffff', 1, 3); }
    else { const c = { coal: ['#2b2d33', '#565a66'], rawIron: ['#c79a78', '#f0d2ba'], iron: ['#d5dce0', '#ffffff'], rawCopper: ['#b8622f', '#f2a673'], copper: ['#d67a45', '#ffc39c'] }[k] || ['#999', '#ccc']; if (/^(iron|copper)$/.test(k)) { p(2, 8, c[0], 12, 5); p(4, 6, c[1], 8, 3); p(2, 12, '#00000044', 12, 1); } else { p(4, 5, c[0], 8, 8); p(3, 7, c[0], 10, 5); p(5, 6, c[1], 3, 2); p(9, 9, c[1], 2, 1); } }
  }

  /* ───── 지형 생성 ───── */
  function treeCells(kind, r) {
    const out = [], hh = kind === 'pine' ? 6 + (r() * 3 | 0) : 4 + (r() * 2 | 0), leaf = B[kind === 'pine' ? 'pine' : kind === 'maple' ? 'maple' : 'leaves'];
    if (kind === 'pine') { for (let y = 2; y <= hh + 1; y++) { const rad = y > hh ? 0 : (hh - y) % 2 ? 1 : Math.min(2, 1 + ((hh - y) / 3 | 0)); for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) if (Math.abs(x) + Math.abs(z) <= rad + (rad > 1 ? 1 : 0)) out.push([x, y, z, leaf]); } }
    else for (let y = hh - 2; y <= hh + 1; y++) { const rad = y >= hh ? 1 : 2; for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) if (!(Math.abs(x) === rad && Math.abs(z) === rad && (y > hh || r() < .55))) out.push([x, y, z, leaf]); }
    for (let y = 0; y < hh; y++) out.push([0, y, 0, B.log]);
    return out;
  }
  function generate(seed, flat) {
    const d = new Uint8Array(SIZE), top = new Uint8Array(A), r = rng(seed), C = W / 2; let spawn;
    const surf = (x, z) => top[z * W + x];
    if (flat) {
      for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const pond = Math.hypot(x - 78, z - 40) < 9; const e = Math.max(Math.abs(x - C), Math.abs(z - C)); const h = e > C - 4 ? SEA - 3 : pond ? SEA - 2 : SEA + 1; for (let y = 0; y <= h; y++) d[I(x, y, z)] = y === 0 ? 11 : y < h - 3 ? 5 : y < h ? 2 : h < SEA ? 4 : 1; for (let y = h + 1; y <= SEA; y++) d[I(x, y, z)] = 12; top[z * W + x] = h; }
    } else {
      const poll = { x: C + 15, z: C - 9, r: 6.5 };
      const dryAt = (x, z) => Math.hypot(x - C, z - C) + (n2(x / 9, z / 9, seed + 5) - .5) * 14 < 27;
      for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
        const dc = Math.hypot(x - C, z - C), base = n2(x / 26, z / 26, seed) * .6 + n2(x / 11, z / 11, seed + 1) * .28 + n2(x / 5, z / 5, seed + 2) * .12;
        let h = SEA - 3 + base * 17; const mt = Math.max(0, n2(x / 24, z / 24, seed + 3) - .5) * Math.min(1, Math.max(0, dc - 26) / 12); h += mt * 46;
        const c0 = Math.min(1, Math.max(0, (dc - 18) / 14)); h = lerp(SEA + 3 + base * 2.2, h, sm(c0)); h = lerp(h, 6, sm(Math.min(1, Math.max(0, (dc - 46) / 10))));
        const pd = Math.hypot(x - poll.x, z - poll.z); if (pd < poll.r + 5) h = lerp(SEA + 3, h, sm(Math.max(0, (pd - poll.r) / 5)));
        h = Math.max(4, Math.min(H - 8, Math.floor(h))); let floor = h; if (pd < poll.r) floor = SEA + 3 - Math.max(1, Math.round((poll.r - pd) * .7));
        const dry = dryAt(x, z), beach = h <= SEA + 1 && !dry;
        for (let y = 0; y <= floor; y++) d[I(x, y, z)] = y === 0 ? 11 : y < floor - 3 ? 5 : beach || floor < h ? 4 : y < floor ? 2 : dry ? 3 : h > 31 ? 51 : 1;
        if (floor < h) for (let y = floor + 1; y <= SEA + 2; y++) d[I(x, y, z)] = 13;
        for (let y = floor + 1; y <= SEA; y++) if (!d[I(x, y, z)]) d[I(x, y, z)] = 12;
        top[z * W + x] = floor;
        if (floor > SEA + 1 && floor === h) for (let y = 2; y < h - 1; y++) if (Math.abs(n3(x / 9, y / 6, z / 9, seed + 7) - .5) < .055 && Math.abs(n3(x / 11, y / 7, z / 11, seed + 8) - .5) < .11) d[I(x, y, z)] = 0;
      }
      const vein = (id, count, ymax, len) => { for (let i = 0; i < count; i++) { let x = 4 + r() * (W - 8) | 0, z = 4 + r() * (W - 8) | 0, y = 2 + r() * ymax | 0; for (let k = 0; k < len; k++) { if (inside(x, y, z) && d[I(x, y, z)] === 5) d[I(x, y, z)] = id; const q = r() * 6 | 0; if (q < 2) x += q ? 1 : -1; else if (q < 4) y += q === 2 ? 1 : -1; else z += q === 4 ? 1 : -1; } } };
      vein(7, 210, 28, 9); vein(9, 130, 20, 6); vein(8, 130, 22, 7); vein(10, 60, 10, 4);
      /* 식물·나무 */
      for (let z = 4; z < W - 4; z++) for (let x = 4; x < W - 4; x++) {
        const y = surf(x, z), g = d[I(x, y, z)], up = I(x, y + 1, z); if (d[up]) continue; const q = r();
        if (g === 1 || g === 51) {
          const dens = n2(x / 14, z / 14, seed + 9) > .45 ? .035 : .008;
          if (q < dens && (x + z) % 2 === 0) { const kind = y > 24 ? 'pine' : n2(x / 20, z / 20, seed + 11) > .56 ? 'maple' : 'oak'; treeCells(kind, r).forEach(c => { const a = x + c[0], b = y + 1 + c[1], e = z + c[2]; if (inside(a, b, e) && (!d[I(a, b, e)] || (c[3] === 14 && ITEMS[d[I(a, b, e)]].leaf))) d[I(a, b, e)] = c[3]; }); }
          else if (g === 1) { if (q < .17) d[up] = 24; else if (q < .19) d[up] = 22; else if (q < .21) d[up] = 23; else if (q < .216) d[up] = 25; else if (q < .222) d[up] = 26; else if (q > .9985) d[up] = 27 + (r() * 3 | 0); }
        } else if (g === 3) { if (q < .03) d[up] = 27 + (r() * 3 | 0); else if (q < .037) { const n = 2 + (r() * 3 | 0); for (let k = 0; k < n; k++) d[I(x, y + 1 + k, z)] = 14; } }
        else if (g === 4 && y >= SEA && q < .012) d[up] = 27 + (r() * 3 | 0);
      }
      /* 버려진 공장 */
      const fx = C - 20, fz = C - 14, fy = SEA + 4; for (let x = 0; x < 9; x++) for (let z = 0; z < 7; z++) { const wall = x === 0 || z === 0 || x === 8 || z === 6; for (let y = -3; y < 9; y++) { const i = I(fx + x, fy + y, fz + z); if (y < 0) { if (!d[i]) d[i] = 6; } else if (y === 0) d[i] = 41; else if (y <= 4 && wall && !(z === 6 && x > 2 && x < 6 && y < 4)) d[i] = hash(x, y, z, seed) < .82 ? (y === 3 && (x + z) % 3 === 0 ? 19 : 41) : 0; else d[i] = y === 1 && r() < .28 ? 27 + (r() * 3 | 0) : 0; } }
      for (let y = 1; y < 12; y++) for (let k = 0; k < 4; k++) d[I(fx + 6 + k % 2, fy + y, fz + 1 + (k >> 1))] = 6;
    }
    let sx = C | 0, sz = (C | 0) + 6, sy = H - 2; while (sy > 1 && !SOLID[d[I(sx, sy, sz)]]) sy--; for (let y = sy + 1; y < sy + 4; y++) d[I(sx, y, sz)] = 0; if (ITEMS[d[I(sx, sy, sz)]].trash) { d[I(sx, sy, sz)] = 0; }
    spawn = [sx + .5, sy + 1.05, sz + .5]; return { d, spawn };
  }

  /* ───── 세계 객체 ───── */
  const FACES = [
    { d: [-1, 0, 0], s: .76, t: 0, c: [[0, 1, 0, 0, 1], [0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 1, 1, 0]] }, { d: [1, 0, 0], s: .76, t: 0, c: [[1, 1, 1, 0, 1], [1, 0, 1, 0, 0], [1, 1, 0, 1, 1], [1, 0, 0, 1, 0]] },
    { d: [0, -1, 0], s: .55, t: 2, c: [[1, 0, 1, 1, 0], [0, 0, 1, 0, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]] }, { d: [0, 1, 0], s: 1, t: 1, c: [[0, 1, 1, 1, 1], [1, 1, 1, 0, 1], [0, 1, 0, 1, 0], [1, 1, 0, 0, 0]] },
    { d: [0, 0, -1], s: .88, t: 0, c: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]] }, { d: [0, 0, 1], s: .88, t: 0, c: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 1, 0, 1], [1, 1, 1, 1, 1]] }];
  const AO = [.52, .7, .86, 1];

  function World(seed, flat, edits) {
    const gen = generate(seed, flat), d = gen.d, sky = new Uint8Array(SIZE), blk = new Uint8Array(SIZE), at = buildAtlas();
    const init = { dry: 0, trash: 0, dirty: 0 }, cnt = { dry: 0, trash: 0, dirty: 0, solar: 0, wind: 0, birdhouse: 0, beehive: 0 };
    const kind = b => b === 3 ? 'dry' : b >= 27 && b <= 29 ? 'trash' : b === 13 ? 'dirty' : b === 34 ? 'solar' : b === 35 ? 'wind' : b === 39 ? 'birdhouse' : b === 40 ? 'beehive' : null;
    for (let i = 0; i < SIZE; i++) { const k = d[i] && kind(d[i]); if (k && k in init) init[k]++; } Object.assign(cnt, init);
    const ed = new Map(); for (let i = 0; i < (edits || []).length; i += 2) { const p = edits[i], b = edits[i + 1], a = kind(d[p]), c = kind(b); if (a) cnt[a]--; if (c) cnt[c]++; d[p] = b; ed.set(p, b); }
    const get = (x, y, z) => y >= H ? 0 : y < 0 ? 11 : x < 0 || z < 0 || x >= W || z >= W ? 11 : d[I(x, y, z)];

    const Q = new Int32Array(SIZE); const DX = [1, -1, 0, 0, 0, 0], DY = [0, 0, 1, -1, 0, 0], DZ = [0, 0, 0, 0, 1, -1];
    function flood(arr, n, x0, x1, z0, z1) { for (let q = 0; q < n; q++) { const i = Q[q], v = arr[i]; if (v < 2) continue; const y = i / A | 0, z = (i % A) / W | 0, x = i % W; for (let k = 0; k < 6; k++) { const a = x + DX[k], b = y + DY[k], c = z + DZ[k]; if (a < x0 || a > x1 || c < z0 || c > z1 || b < 0 || b >= H) continue; const j = I(a, b, c); if (OPAQ[d[j]]) continue; const nv = v - 1 - DIM[d[j]]; if (nv > arr[j]) { arr[j] = nv; if (n < SIZE) Q[n++] = j; } } } }
    function relight(x0, x1, z0, z1, mark) {
      x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(W - 1, x1); z1 = Math.min(W - 1, z1); const w = x1 - x0 + 1, l = z1 - z0 + 1; let os, ob, k = 0;
      if (mark) { os = new Uint8Array(w * l * H); ob = new Uint8Array(w * l * H); for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) { const s = I(x0, y, z); os.set(sky.subarray(s, s + w), k); ob.set(blk.subarray(s, s + w), k); k += w; } }
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { let v = 15; for (let y = H - 1; y >= 0; y--) { const i = I(x, y, z), b = d[i]; if (OPAQ[b]) v = 0; else if (v) v = Math.max(0, v - DIM[b]); sky[i] = v; blk[i] = EMIT[b]; } }
      const edge = arr => { let n = 0; const seed2 = (x, z) => { if (x < 0 || z < 0 || x >= W || z >= W) return; for (let y = 0; y < H; y++) { const i = I(x, y, z); if (arr[i] > 1) Q[n++] = i; } }; if (mark) { for (let z = z0; z <= z1; z++) { seed2(x0 - 1, z); seed2(x1 + 1, z); } for (let x = x0; x <= x1; x++) { seed2(x, z0 - 1); seed2(x, z1 + 1); } } return n; };
      let n = edge(sky); for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = I(x, y, z), v = sky[i]; if (v > 1 && ((x > 0 && sky[i - 1] < v - 1) || (x < W - 1 && sky[i + 1] < v - 1) || (z > 0 && sky[i - W] < v - 1) || (z < W - 1 && sky[i + W] < v - 1) || (y > 0 && sky[i - A] < v - 1))) Q[n++] = i; } flood(sky, n, x0, x1, z0, z1);
      n = edge(blk); for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = I(x, y, z); if (blk[i] > 1) Q[n++] = i; } flood(blk, n, x0, x1, z0, z1);
      if (mark) { k = 0; for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++, k++) { const i = I(x, y, z); if (os[k] !== sky[i] || ob[k] !== blk[i]) dirtyAt(x, z); } }
    }
    const dirty = new Set(), dirtyAt = (x, z) => { const cx = x >> 4, cz = z >> 4, ax = x & 15, az = z & 15; dirty.add(cz * NC + cx); if (ax === 0 && cx) dirty.add(cz * NC + cx - 1); if (ax === 15 && cx < NC - 1) dirty.add(cz * NC + cx + 1); if (az === 0 && cz) dirty.add(cz * NC + cx - NC); if (az === 15 && cz < NC - 1) dirty.add(cz * NC + cx + NC); };
    relight(0, W - 1, 0, W - 1, false);

    /* 재질 */
    const uni = { map: { value: at.tex }, uDay: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uFog: { value: new THREE.Color(0x9fd4f7) }, uNear: { value: 40 }, uFar: { value: 70 }, uTime: { value: 0 } };
    const vs = 'attribute vec3 lt;varying vec2 vU;varying vec3 vL;varying float vD;varying vec3 vP;void main(){vU=uv;vL=lt;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 m=viewMatrix*w;vD=length(m.xyz);gl_Position=projectionMatrix*m;}';
    const fs = w => 'uniform sampler2D map;uniform float uDay,uNear,uFar,uTime;uniform vec3 uTint,uFog;varying vec2 vU;varying vec3 vL;varying float vD;varying vec3 vP;void main(){vec4 t=texture2D(map,vU);' + (w ? 't.a=.72;t.rgb+=.045*sin(vP.x*1.7+uTime*1.6)*sin(vP.z*1.9-uTime*1.2);' : 'if(t.a<.5)discard;') + 'float s=vL.x*vL.x*uDay,b=vL.y*vL.y;vec3 l=max(uTint*s,vec3(1.08,.9,.62)*b)+.07;vec3 c=t.rgb*l*vL.z;gl_FragColor=vec4(mix(c,uFog,smoothstep(uNear,uFar,vD)),t.a);}';
    const matS = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vs, fragmentShader: fs(false) }), matW = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vs, fragmentShader: fs(true), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const group = new THREE.Group(), chunks = [];

    function uvOf(name, u, v) { const t = TILE[name], e = .02; return [((t % 16) + e + u * (1 - 2 * e)) / 16, ((t / 16 | 0) + 1 - e - v * (1 - 2 * e)) / 8]; }
    function buf() { return { p: [], u: [], l: [], i: [] }; }
    function quad(o, vs4, tn, ls, flip) { const n = o.p.length / 3; vs4.forEach((v, k) => { o.p.push(v[0], v[1], v[2]); const q = uvOf(tn, v[3], v[4]); o.u.push(q[0], q[1]); o.l.push(ls[k][0], ls[k][1], ls[k][2]); }); if (flip) o.i.push(n, n + 1, n + 3, n, n + 3, n + 2); else o.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }
    function mesh(ci) {
      const cx = (ci % NC) * CS, cz = (ci / NC | 0) * CS, S = buf(), L = buf();
      for (let y = 0; y < H; y++) for (let z = cz; z < cz + CS; z++) for (let x = cx; x < cx + CS; x++) {
        const i = I(x, y, z), b = d[i]; if (!b) continue; const it = ITEMS[b];
        if (it.shape === 'cube') {
          const top = it.liquid && !(y + 1 < H && ITEMS[d[i + A]] && ITEMS[d[i + A]].liquid) ? .88 : 1;
          for (let f = 0; f < 6; f++) {
            const F = FACES[f], a = x + F.d[0], c = y + F.d[1], e = z + F.d[2]; if (c < 0 || a < 0 || e < 0 || a >= W || e >= W) continue; const nb = c >= H ? 0 : d[I(a, c, e)];
            if (OPAQ[nb] || (nb === b && !it.opaque) || (it.liquid && nb && ITEMS[nb].liquid)) continue;
            const ls = [], vv = []; let ao = [];
            for (let k = 0; k < 4; k++) {
              const co = F.c[k]; let s = 0, bl = 0, n = 0, occ = 0, o1 = 0, o2 = 0; const ax = f < 2 ? 1 : 0, bx = f < 4 && f > 1 ? 2 : f < 2 ? 2 : 1; const sa = co[ax] * 2 - 1, sb = co[bx] * 2 - 1;
              for (let m = 0; m < 4; m++) { if (m === 3 && o1 && o2) { occ = 3; break; } const q = [a, c, e]; if (m & 1) q[ax] += sa; if (m & 2) q[bx] += sb; if (q[0] < 0 || q[2] < 0 || q[0] >= W || q[2] >= W || q[1] < 0) continue; if (q[1] >= H) { s += 15; n++; continue; } const j = I(q[0], q[1], q[2]); if (OPAQ[d[j]]) { occ++; if (m === 1) o1 = 1; if (m === 2) o2 = 1; } else { s += sky[j]; bl += blk[j]; n++; } }
              ao.push(3 - occ); n = n || 1; ls.push([s / n / 15, bl / n / 15, F.s * (it.liquid ? 1 : AO[3 - occ])]); vv.push([x + co[0], y + (co[1] ? top : 0), z + co[2], co[3], co[4]]);
            }
            quad(it.liquid ? L : S, vv, it.t[F.t], ls, ao[1] + ao[2] < ao[0] + ao[3]);
          }
        } else {
          const l0 = [sky[i] / 15, blk[i] / 15];
          if (it.shape === 'cross') { const l = [l0[0], l0[1], .95], ls = [l, l, l, l], o = (hash(x, 0, z, 3) - .5) * .25, p = (hash(z, 1, x, 4) - .5) * .25, q = .12; [[q, q, 1 - q, 1 - q], [1 - q, q, q, 1 - q]].forEach(r => { const A1 = [x + r[0] + o, y, z + r[1] + p, 0, 0], B1 = [x + r[2] + o, y, z + r[3] + p, 1, 0], C1 = [A1[0], y + .92, A1[2], 0, 1], D1 = [B1[0], y + .92, B1[2], 1, 1]; quad(S, [A1, B1, C1, D1], it.t[0], ls); quad(S, [B1, A1, D1, C1], it.t[0], ls); }); }
          else { const X = it.box; for (let f = 0; f < 6; f++) { const F = FACES[f], l = [l0[0], Math.max(l0[1], it.light / 15), F.s], ls = [l, l, l, l]; quad(S, F.c.map(c => [x + (c[0] ? X[3] : X[0]), y + (c[1] ? X[4] : X[1]), z + (c[2] ? X[5] : X[2]), c[3], f === 2 || f === 3 || it.light ? c[4] : c[4] * Math.max(X[4], .5)]), it.t[F.t], ls); } }
        }
      }
      const put = (o, mat, key) => { const c = chunks[ci] = chunks[ci] || { x: cx + 8, z: cz + 8 }; if (c[key]) { group.remove(c[key]); c[key].geometry.dispose(); c[key] = null; } if (!o.i.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('lt', new THREE.Float32BufferAttribute(o.l, 3)); g.setIndex(o.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; if (key === 'w') m.renderOrder = 2; group.add(m); c[key] = m; };
      put(S, matS, 's'); put(L, matW, 'w');
    }
    function set(x, y, z, b, now) {
      if (!inside(x, y, z)) return false; const i = I(x, y, z), o = d[i]; if (o === b) return false; const a = kind(o), c = kind(b); if (a) cnt[a]--; if (c) cnt[c]++; d[i] = b; ed.set(i, b); dirtyAt(x, z);
      if (OPAQ[o] !== OPAQ[b] || EMIT[o] !== EMIT[b] || DIM[o] !== DIM[b]) relight(x - 15, x + 15, z - 15, z + 15, true);
      if (now) { const k = (z >> 4) * NC + (x >> 4); mesh(k); dirty.delete(k); } return true;
    }
    /** 여러 칸을 한꺼번에 바꾸고 빛은 한 번만 계산 */
    function setMany(list) { let x0 = W, x1 = 0, z0 = W, z1 = 0, n = 0; list.forEach(([x, y, z, b]) => { if (!inside(x, y, z)) return; const i = I(x, y, z), o = d[i]; if (o === b) return; const a = kind(o), c = kind(b); if (a) cnt[a]--; if (c) cnt[c]++; d[i] = b; ed.set(i, b); dirtyAt(x, z); if (OPAQ[o] !== OPAQ[b] || EMIT[o] !== EMIT[b] || DIM[o] !== DIM[b]) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }); if (n) relight(x0 - 15, x1 + 15, z0 - 15, z1 + 15, true); }
    function flush(max, px, pz) { if (!dirty.size) return; const a = [...dirty].sort((p, q) => { const f = k => Math.hypot((k % NC) * CS + 8 - px, (k / NC | 0) * CS + 8 - pz); return f(p) - f(q); }).slice(0, max); a.forEach(k => { mesh(k); dirty.delete(k); }); }
    const topY = (x, z) => { x |= 0; z |= 0; if (x < 0 || z < 0 || x >= W || z >= W) return 0; for (let y = H - 1; y > 0; y--) { const b = d[I(x, y, z)]; if (b && !ITEMS[b].plant && !ITEMS[b].attach) return y; } return 0; };
    /** 시선이 닿는 첫 블록 */
    function ray(o, v, max) { let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z), t = 0, n = [0, 0, 0]; const st = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)], dl = [Math.abs(1 / v.x), Math.abs(1 / v.y), Math.abs(1 / v.z)], f = (p, s, q) => s > 0 ? (Math.floor(p) + 1 - p) * q : s < 0 ? (p - Math.floor(p)) * q : Infinity; const m = [f(o.x, st[0], dl[0]), f(o.y, st[1], dl[1]), f(o.z, st[2], dl[2])]; while (t <= max) { if (inside(x, y, z)) { const b = d[I(x, y, z)]; if (b && !ITEMS[b].liquid) return { x, y, z, b, n, t }; } const k = m[0] < m[1] ? (m[0] < m[2] ? 0 : 2) : (m[1] < m[2] ? 1 : 2); t = m[k]; m[k] += dl[k]; n = [0, 0, 0]; n[k] = -st[k]; if (k === 0) x += st[0]; else if (k === 1) y += st[1]; else z += st[2]; } return null; }
    return {
      d, sky, blk, group, chunks, uni, init, cnt, spawn: gen.spawn, get, set, setMany, mesh, flush, topY, ray, dirty, edits: () => { const o = []; ed.forEach((b, i) => o.push(i, b)); return o; },
      lightAt(x, y, z, day) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (!inside(x, y, z)) return day; const i = I(x, y, z), s = sky[i] / 15, b = blk[i] / 15; return Math.max(s * s * day, b * b); },
      dispose() { chunks.forEach(c => { c.s && c.s.geometry.dispose(); c.w && c.w.geometry.dispose(); }); matS.dispose(); matW.dispose(); }
    };
  }
  Eco.EC = { W, H, CS, NC, SEA, I, inside, B, ITEMS, SOLID, OPAQ, rng, treeCells, icon, World, atlas: buildAtlas, TILE };
})(window.Eco);
