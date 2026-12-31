/* 숲속탐험대 월드 — 탐험 요소: 전시관, 숨은 보물, 무지개 하늘길, 호수 배, 지도 이동, 안내판, 효과
   구성은 로블록스 연수(사진 전시·3D 전시·오비·독도 맵·신석기 맵·대화 선택지)에서 배운 요소를 숲 이야기에 맞춰 새로 만들었다 */
(function (Eco) {
  const T = window.THREE, FW = Eco.FW; if (!T || !FW) return;
  const { h } = Eco.ui, { H, SEA, LAKE, PEAK, rbox, lam, ellip, clamp, mix, Merger, mat } = FW;
  const V = 8, C0 = 24, OX = 12, OZ = 151;               // C0: 하늘길 높이, OX: 첫 구간 x, OZ: 둘째 구간 z
  const RB = [['빨', '#f0483e'], ['주', '#ff9130'], ['노', '#ffd83a'], ['초', '#3fbf55'], ['파', '#3f9cf0'], ['남', '#3a52c4'], ['보', '#9a55dc']];

  /* 숨은 보물: [아이디, 이름, x, z, 높이(없으면 땅), 찾는 곳, 설명] */
  const TREASURE = [
    ['acorn', '도토리', -76, 66, null, '되살림 숲 오두막 너머', '참나무 열매예요. 다람쥐와 어치가 땅에 묻어 두고 잊은 도토리에서 새 참나무가 자라기도 해요.'],
    ['pine', '솔방울', 36, -66, null, '햇살 봉우리 산비탈', '소나무의 씨앗을 품은 열매예요. 맑은 날에는 비늘이 벌어져 씨앗이 날아가고, 비 오는 날에는 오므라들어요.'],
    ['ring', '나이테 조각', -108, 6, null, '되살림 숲 서쪽 끝', '나무가 한 해 자랄 때마다 테가 하나씩 생겨요. 테 사이가 넓으면 그해에 잘 자랐다는 뜻이에요.'],
    ['fossil', '나뭇잎 화석', 84, -104, null, '햇살 봉우리 뒤편', '아주 오래전 나뭇잎이 흙에 묻혀 돌에 자국으로 남은 거예요. 옛날에 어떤 숲이 있었는지 알려 줘요.'],
    ['shell', '조개껍데기', 105, 47, SEA + .6, '맑은 호수 물 위', '민물에 사는 조개는 물을 빨아들였다 내보내며 작은 먹이를 걸러 먹어요. 그래서 물을 맑게 하는 데 도움을 줘요.'],
    ['feather', '새 깃털', -92, -78, 26.8, '나무 위 마을 두 번째 집', '깃털은 가볍고 따뜻해서 새가 날고 체온을 지키게 해 줘요. 해마다 낡은 깃털이 빠지고 새 깃털이 나요.'],
    ['comb', '벌집 조각', -30, 104, null, '되살림 숲 남쪽', '꿀벌이 밀랍으로 지은 육각형 방이에요. 꿀벌이 꽃가루를 옮겨 주어야 많은 식물이 열매를 맺어요.'],
    ['quartz', '반짝 수정', -58, 145, C0, '무지개 하늘길 끝 섬', '석영이라는 광물이 자란 거예요. 숲의 흙에도 바위가 잘게 부서진 석영 알갱이가 섞여 있어요.']
  ];
  /* O·X 유리 다리 문제: [문장, 참인가, 풀이] */
  const OXQ = [
    ['나무는 햇빛을 받아 이산화탄소를 흡수하고 산소를 내보낸다', 1, '광합성을 할 때 이산화탄소를 쓰고 산소를 내보내요.'],
    ['기름이 많이 묻은 종이 상자도 깨끗한 종이와 함께 모은다', 0, '기름에 젖은 종이는 재활용하기 어려워요. 깨끗한 부분만 떼어 모아요.'],
    ['죽은 나무는 숲에 아무 쓸모가 없다', 0, '버섯과 곤충의 집이 되고, 썩으면 흙을 기름지게 해요.'],
    ['지렁이가 다니면 흙 속에 공기가 잘 통한다', 1, '지렁이 굴로 공기와 물이 드나들어 식물이 잘 자라요.'],
    ['투명 페트병은 라벨을 떼고 버린다', 1, '비우고, 라벨을 떼고, 찌그러뜨려 뚜껑을 닫아 버려요.'],
    ['산에서 만난 야생동물에게 과자를 주면 건강에 좋다', 0, '사람 음식은 동물을 아프게 할 수 있어요. 멀리서 지켜봐요.'],
    ['쓰지 않는 전기 제품의 플러그를 뽑으면 전기를 아낄 수 있다', 1, '꺼 두어도 조금씩 쓰이는 대기 전력을 줄일 수 있어요.'],
    ['숲은 빗물을 머금었다가 천천히 흘려보낸다', 1, '숲의 흙이 스펀지처럼 물을 품어 홍수와 가뭄을 줄여 줘요.'],
    ['깨진 유리컵은 유리병과 함께 재활용한다', 0, '깨진 유리는 신문지에 싸서 종량제 봉투나 전용 봉투에 버려요.'],
    ['꿀벌이 사라지면 열매를 맺기 어려운 식물이 있다', 1, '많은 식물이 꿀벌 같은 곤충의 꽃가루받이로 열매를 맺어요.']
  ];
  const SAFE = [
    [40, 38, '물가 안전', ['어른과 함께 있을 때만 물가에 가요.', '구명조끼를 입고, 깊은 곳에는 들어가지 않아요.', '물에 빠진 사람을 보면 뛰어들지 말고 119에 알려요.']],
    [-34, 40, '숲길 안전', ['정해진 길로 다니고 긴 옷과 긴 양말을 입어요.', '벌집을 보면 건드리지 말고 조용히 멀리 물러나요.', '모르는 버섯과 열매는 만지거나 먹지 않아요.']],
    [28, -46, '산길 안전', ['비가 많이 오거나 번개가 치면 산에 오르지 않아요.', '바위 끝에 가까이 서지 않아요.', '해가 지기 전에 내려와요.']],
    [-70, -32, '높은 곳 안전', ['난간에 기대거나 매달리지 않아요.', '사다리는 한 사람씩 두 손으로 잡고 올라가요.']]
  ];

  /* ── 작은 도우미 ── */
  function plate(lines, o = {}) {
    const c = document.createElement('canvas'); c.width = o.w || 256; c.height = o.h || 256; const g = c.getContext('2d');
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [].concat(lines).forEach((s, i, L) => { g.font = '800 ' + (o.px || 170) + 'px Pretendard, sans-serif'; g.fillText(s, c.width / 2, c.height / 2 + (i - (L.length - 1) / 2) * (o.px || 170) * 1.25, c.width - 16); });
    return new T.CanvasTexture(c);
  }
  const plane = (tex, w, d, o = {}) => new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial(Object.assign({ map: tex, transparent: !o.solid, depthWrite: !!o.solid }, o.m)));

  /** 보물 모형 */
  function Treasure(k) {
    const g = new T.Group(), a = (geo, c, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const m = new T.Mesh(geo, lam(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
    if (k === 'acorn') { a(ellip(.55, .75, .55), '#b9783a', 0, -.1); a(ellip(.65, .36, .65), '#74502e', 0, .42); a(new T.CylinderGeometry(.07, .09, .35, 6), '#5d3f24', 0, .88); }
    else if (k === 'pine') { for (let i = 0; i < 6; i++) { const r = [.42, .62, .68, .6, .44, .24][i]; for (let j = 0; j < 7; j++) { const t = j / 7 * 6.283 + i * .45; const m = a(ellip(.24, .1, .3), i % 2 ? '#8a5c34' : '#9c6b3f', Math.cos(t) * r * .75, -.6 + i * .26, Math.sin(t) * r * .75); m.rotation.y = -t + 1.57; } } a(ellip(.42, .8, .42), '#6d4526'); }
    else if (k === 'ring') { a(new T.CylinderGeometry(.95, 1, .42, 24), '#6f4a2b', 0, 0, 0, 1.3); for (let i = 0; i < 5; i++) a(new T.CylinderGeometry(.88 - i * .17, .88 - i * .17, .44 + i * .012, 24), i % 2 ? '#c99355' : '#ecc78d', 0, 0, 0, 1.3); }
    else if (k === 'fossil') { a(rbox(1.7, 1.5, .4, .2), '#b3a894'); a(ellip(.42, .62, .08), '#7d705c', 0, .05, .2); a(rbox(.06, 1.2, .1, .02), '#5f5444', 0, 0, .25); [-.3, 0, .3].forEach(y => [-1, 1].forEach(s => a(rbox(.4, .05, .1, .02), '#5f5444', s * .18, y + .08, .25, 0, s * .6))); }
    else if (k === 'shell') { for (let i = -3; i < 4; i++) { const m = a(ellip(.17, .8 - Math.abs(i) * .06, .2), i % 2 ? '#f6d9cf' : '#e9a994', i * .2, .05, 0, 0, -i * .23); m.position.y -= Math.abs(i) * .05; } a(ellip(.3, .16, .16), '#d98d78', 0, -.7); }
    else if (k === 'feather') { const s = new T.Shape(); s.moveTo(0, -.9); s.quadraticCurveTo(.62, -.1, .1, 1); s.quadraticCurveTo(-.55, .2, 0, -.9); const m = a(new T.ShapeGeometry(s, 10), '#5aa7e6'); m.material.side = T.DoubleSide; a(new T.CylinderGeometry(.03, .05, 2.1, 6), '#f4f1e6', .02, -.1, .02); }
    else if (k === 'comb') { for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { if (Math.abs(q + r) > 1) continue; const x = (q + r / 2) * .72, y = r * .63; a(new T.CylinderGeometry(.42, .42, .5, 6), '#e2982b', x, y, 0, 1.57); a(new T.CylinderGeometry(.28, .28, .54, 6), '#ffce54', x, y, 0, 1.57); } }
    else { [[0, 0, 1.6, .36, 0], [.45, -.3, 1, .26, -.45], [-.45, -.25, 1.1, .28, .4]].forEach(p => { const m = a(new T.CylinderGeometry(p[3] * .9, p[3], p[2], 6), '#bfe9ff', p[0], p[1], 0, 0, p[4]); m.material.emissive.set('#2b5f86'); const t = a(new T.ConeGeometry(p[3] * .9, .5, 6), '#e6f8ff', p[0] - Math.sin(p[4]) * (p[2] / 2 + .24), p[1] + Math.cos(p[4]) * (p[2] / 2 + .24), 0, 0, p[4]); t.material.emissive.set('#2b5f86'); }); }
    return g;
  }

  /* ───── 1. 장면에 세우기 ───── */
  function build(scene, w) {
    const st = Merger(), part = (W, Hh, D, c, x, y, z, o = {}) => { st.add(rbox(W, Hh, D, o.r || .14, 1), mat(x, y + Hh / 2, z, o.rx, o.ry, o.rz), c); return o.ghost ? null : w.reg({ x0: x - W / 2, x1: x + W / 2, y0: y, y1: y + Hh, z0: z - D / 2, z1: z + D / 2 }); };
    const cyl = (r, hh, c, x, y, z, o = {}) => { st.add(new T.CylinderGeometry(r, o.r1 || r, hh, o.seg || 24), mat(x, y + hh / 2, z), c); return o.ghost ? null : w.reg({ x, z, r, y0: y, y1: y + hh, bounce: o.bounce }); };
    const put = (m, x, y, z, rx = 0, ry = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); scene.add(m); return m; };
    const X = { cases: [], frames: [], tiles: [], glass: [], stars: [] };

    /* 전시관(탐험 본부 안): 붉은 카펫, 뒷벽 사진 액자, 양옆 유리 진열장 */
    const hz = -20, y0 = V + .6; part(5, .16, 15.6, '#c8433b', 0, y0, hz + .3, { ghost: 1, r: .05 }); [-2.6, 2.6].forEach(x => part(.25, .2, 15.6, '#e9bd55', x, y0, hz + .3, { ghost: 1, r: .05 }));
    for (let i = 0; i < 8; i++) { const x = (i % 4 - 1.5) * 5.9, y = y0 + (i < 4 ? 6.7 : 2.9); part(5.2, 3.5, .22, '#5b3a20', x, y - 1.75, -27.95, { ghost: 1, r: .08 }); const m = plane(plate('?', { w: 320, h: 200, bg: '#e8dcc3', fg: '#a5936f', px: 110 }), 4.8, 3, { solid: 1 }); put(m, x, y, -27.8); X.frames.push(m); }
    for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, x = s * 9.9, z = -25.2 + (i % 4) * 3.7; part(2.6, 2.3, 2.6, '#3a3f45', x, y0, z); part(2.7, .16, 2.7, '#e9bd55', x, y0 + 2.3, z, { ghost: 1, r: .05 }); part(.22, .8, 1, '#7d858c', x - s * 1.36, y0 + .9, z, { ghost: 1, r: .06 }); part(.2, .5, .62, '#e8402f', x - s * 1.5, y0 + 1.06, z, { ghost: 1, r: .08 });
      const gl = new T.Mesh(new T.BoxGeometry(2.4, 2.6, 2.4), new T.MeshLambertMaterial({ color: 0xd8f1ff, transparent: true, opacity: .2, depthWrite: false })); put(gl, x, y0 + 3.75, z); w.reg({ x0: x - 1.2, x1: x + 1.2, y0: y0 + 2, y1: y0 + 5, z0: z - 1.2, z1: z + 1.2 });
      const item = Treasure(TREASURE[i][0]), q = plane(plate('?', { fg: '#ffffff' }), 1.6, 1.6); put(item, x, y0 + 3.7, z); put(q, x - s * .2, y0 + 3.7, z, 0, -s * 1.57); X.cases.push({ x: x - s * 1.6, y: y0 + 3, z, item, q, i }); }
    part(9, 2, .3, '#2f8a4a', 0, V + 10.7, -10.7, { ghost: 1 }); put(plane(plate('탐험 전시관', { w: 768, h: 160, px: 116 }), 8.4, 1.75), 0, V + 11.7, -10.5);

    /* 알림판 */ part(.4, 5, .4, '#7a5230', -9.4, V, 1.5); part(.4, 5, .4, '#7a5230', -4.6, V, 1.5); part(5.6, 3.4, .35, '#a8713f', -7, V + 2.2, 1.5, { r: .1 }); put(plane(plate(['탐험 알림판', '무엇을 할까?'], { w: 512, h: 300, bg: '#fff6da', fg: '#40531f', px: 72 }), 5, 2.9, { solid: 1 }), -7, V + 3.9, 1.7);
    /* 안전 표지 */ SAFE.forEach(s => { const y = H(s[0], s[1]); part(.35, 3.6, .35, '#6b5a48', s[0], y - .3, s[1]); part(2.5, 2.5, .3, '#ffd23e', s[0], y + 2.9, s[1], { r: .3, ghost: 1 }); const t = plate('!', { fg: '#2b2512', px: 210 });[0, Math.PI].forEach(r => put(plane(t, 2.2, 2.2), s[0], y + 4.15, s[1] + (r ? -.18 : .18), 0, r)); });

    /* ── 무지개 하늘길 ── */
    const WH = '#f7f4ec', WD = '#c48d57', STAR = plate('★', { fg: '#ffffff', px: 220 });
    const star = (x, z) => { cyl(2.6, .3, '#35b36a', x, C0, z, { ghost: 1 }); put(plane(STAR, 3.6, 3.6), x, C0 + .33, z, -1.57); X.stars.push({ x, z }); };
    const ly = H(OX, 101) + .2, lift = new T.Mesh(rbox(6.4, .8, 6.4, .15), lam('#ffcf4a')); lift.castShadow = lift.receiveShadow = true; scene.add(lift); const lc = w.reg({ x0: OX - 3.2, x1: OX + 3.2, y0: ly, y1: ly + .8, z0: 97.8, z1: 104.2 }); X.lift = { m: lift, c: lc, a: ly + .8, b: C0 }; X.lift.t = put(plane(plate('↕', { fg: '#7a5200', px: 220 }), 4, 4), 0, 0, 0, -1.57);
    [-4.2, 4.2].forEach(s => [97.4, 104.6].forEach(z => part(.6, C0 + 5 - ly, .6, WD, OX + s, ly - 1, z, { r: .1 })));
    part(12, 1, 9, WH, OX, C0 - 1, 109.6); star(OX - 2.6, 109.4);
    const colT = RB.map(c => plate(c[0], { fg: '#ffffff', px: 190 })), colG = rbox(4.5, .6, 3.7, .12, 1), colM = RB.map(c => lam(c[1]));
    RB.forEach((c, r) => { const z = 117 + r * 4.6, ok = [1, 0, 2, 1, 2, 0, 1][r]; for (let k = 0; k < 3; k++) { const ci = k === ok ? r : (r + 2 + k * 2 + (k > ok ? 0 : 1)) % 7, cc = ci === r && k !== ok ? (ci + 3) % 7 : ci, x = OX + (k - 1) * 5.1, m = new T.Mesh(colG, colM[cc]); put(m, x, C0 - .3, z); m.receiveShadow = true; const l = plane(colT[cc], 2.6, 2.6); l.rotation.set(-1.57, 0, Math.PI, 'YXZ'); l.position.y = .33; m.add(l); X.tiles.push({ m, ok: k === ok, r, c: w.reg({ x0: x - 2.25, x1: x + 2.25, y0: C0 - .6, y1: C0, z0: z - 1.85, z1: z + 1.85 }), x, z, off: 0 }); } });
    part(12, 1, 10, WH, OX, C0 - 1, OZ + 1.5); star(OX, OZ);
    const cx = -4.6; cyl(8.2, 1, '#a8713f', cx, C0 - 1, OZ, { seg: 30 }); cyl(6.2, .06, '#c89259', cx, C0, OZ, { ghost: 1, seg: 30 }); cyl(.8, 3, '#7d858c', cx, C0, OZ);
    const arm = new T.Group(); arm.position.set(cx, C0 + 1.1, OZ); [0, Math.PI].forEach(a => { for (let i = 0; i < 6; i++) { const s = new T.Mesh(new T.CylinderGeometry(.55, .55, 1.15, 12), lam(i % 2 ? '#ffffff' : '#e8402f')); s.rotation.z = 1.57; s.position.set(Math.cos(a) * (1.4 + i * 1.12), 0, 0); s.castShadow = true; arm.add(s); } }); scene.add(arm); X.arm = { g: arm, x: cx, z: OZ, a: 0 };
    part(9, 1, 11, WH, -20.8, C0 - 1, OZ); star(-19.5, OZ);
    const oT = plate('O', { fg: '#1d6fd1', px: 220 }), xT = plate('X', { fg: '#d5382b', px: 220 }); for (let r = 0; r < 4; r++) [1, -1].forEach(s => { const x = -29 - r * 5.4, z = OZ + s * 3, m = new T.Mesh(rbox(4.6, .4, 4.6, .08, 1), new T.MeshLambertMaterial({ color: 0xbfeaff, transparent: true, opacity: .55 })); put(m, x, C0 - .2, z); const l = plane(s > 0 ? oT : xT, 3, 3); l.rotation.set(-1.57, 0, 1.57, 'YXZ'); l.position.y = .23; m.add(l); X.glass.push({ m, r, o: s > 0, c: w.reg({ x0: x - 2.3, x1: x + 2.3, y0: C0 - .4, y1: C0, z0: z - 2.3, z1: z + 2.3 }), x, z, off: 0 }); });
    [-.45, .45].forEach(s => part(22.5, .3, .3, '#e9bd55', -37.2, C0 - .45, OZ + s, { ghost: 1, r: .06 })); [-5.6, 5.6].forEach(s => part(22.5, .3, .3, '#e9bd55', -37.2, C0 - .45, OZ + s, { ghost: 1, r: .06 }));
    cyl(9, 1.2, '#6fbf4b', -58, C0 - 1.2, OZ, { seg: 26 }); st.add(new T.ConeGeometry(8.8, 11, 12), mat(-58, C0 - 6.6, OZ, Math.PI), '#9a7a55'); star(-55, OZ); [[-63, 147], [-63, 155], [-58, 158]].forEach(p => { cyl(.5, 3.4, '#80563a', p[0], C0, p[1], { seg: 7 }); st.add(new T.IcosahedronGeometry(2, 1), mat(p[0], C0 + 4.6, p[1]), '#74cf55'); });
    part(.8, 7, .8, WD, -65.4, C0, OZ - 2.4); part(.8, 7, .8, WD, -65.4, C0, OZ + 2.4); part(.8, .8, 6, WD, -65.4, C0 + 7, OZ); const gate = plane(plate('마을로', { fg: '#ffffff', px: 78 }), 4, 6.4, { m: { color: 0xffffff, side: T.DoubleSide } }); put(gate, -65.3, C0 + 3.6, OZ, 0, 1.57); const film = new T.Mesh(new T.PlaneGeometry(4.2, 6.8), new T.MeshBasicMaterial({ color: 0x59c8ff, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false })); put(film, -65.4, C0 + 3.5, OZ, 0, 1.57); X.film = film;
    const y5 = H(OX, 88); part(.5, 5, .5, '#7a5230', OX - 6, y5 - .5, 88); part(5.4, 2.4, .35, '#a8713f', OX - 6, y5 + 3, 88, { ghost: 1 });[0, Math.PI].forEach(r => put(plane(plate('무지개 하늘길', { w: 512, h: 200, px: 74 }), 5.2, 2), OX - 6, y5 + 4.2, 88 + (r ? -.2 : .2), 0, r));

    /* 호수 배 */
    const boat = new T.Group(), ba = (geo, c, x, y, z, rx = 0) => { const m = new T.Mesh(geo, lam(c)); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; boat.add(m); }; ba(rbox(4.2, .5, 7.4, .2), '#a8713f', 0, 0, 0); [-1, 1].forEach(s => ba(rbox(.4, 1.3, 7.4, .15), '#d9604c', s * 2, .6, 0)); ba(rbox(4.2, 1.3, .4, .15), '#d9604c', 0, .6, -3.6); ba(rbox(2.9, 1.3, 2.9, .2), '#d9604c', 0, .6, 0); boat.children[boat.children.length - 1].rotation.y = Math.PI / 4; boat.children[boat.children.length - 1].position.z = 3.6; ba(rbox(3.4, .3, 1.3, .1), '#c89259', 0, .95, -1); ba(new T.CylinderGeometry(.1, .1, 4.6, 6), '#7a5230', 0, 2.6, 3.4); ba(rbox(.08, 1.1, 1.7, .03), '#7bd05a', 0, 4.3, 2.5); boat.position.set(84.5, SEA + .15, 29.5); scene.add(boat); X.boat = { g: boat, x: 84.5, z: 29.5, a: 1.57, v: 0 };

    /* 호수 위 무지개: 호수가 맑아지면 나타난다 */
    const bow = new T.Group(); RB.forEach((c, i) => { const m = new T.Mesh(new T.TorusGeometry(47 - i * 1.5, .78, 5, 48, Math.PI), new T.MeshBasicMaterial({ color: c[1], transparent: true, opacity: 0, depthWrite: false, fog: false })); bow.add(m); }); bow.position.set(LAKE.x + 14, SEA - 2, LAKE.z); bow.rotation.y = 1.57; bow.visible = false; scene.add(bow); X.bow = bow;

    const solid = new T.Mesh(st.geo(), w.solidM); solid.castShadow = solid.receiveShadow = true; scene.add(solid);

    /* 반짝임(보물·별)과 모닥불 연기 */
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64); const glow = new T.CanvasTexture(gc);
    X.tr = TREASURE.map((a, i) => { const y = a[4] == null ? H(a[2], a[3]) : a[4], m = Treasure(a[0]); m.position.set(a[2], y + 2.2, a[3]); m.scale.setScalar(1.25); scene.add(m); return { m, i, x: a[2], y: y + 2.2, z: a[3] }; });
    const EM = X.tr.map(t => [t.x, t.y - 1.6, t.z, t.i]), PN = 9, pp = new Float32Array(EM.length * PN * 3), pc = new Float32Array(EM.length * PN * 3), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3)); const pts = new T.Points(pg, new T.PointsMaterial({ size: 1, map: glow, vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
    X.spark = (t, on) => { EM.forEach((e, i) => { for (let k = 0; k < PN; k++) { const q = (t * .45 + k / PN + i * .13) % 1, j = (i * PN + k) * 3, a = k * 2.4 + t * .7, r = 1 + Math.sin(k * 7) * .5, b = on(e[3]) ? Math.sin(q * 3.14) : 0; pp[j] = e[0] + Math.cos(a) * r; pp[j + 1] = e[1] + q * 4.4; pp[j + 2] = e[2] + Math.sin(a) * r; pc[j] = b; pc[j + 1] = b * .85; pc[j + 2] = b * .4; } }); pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true; };
    const smoke = [0, 1, 2, 3, 4].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0xdfe3e6, transparent: true, depthWrite: false })); scene.add(s); return s; }); X.smoke = t => smoke.forEach((s, i) => { const q = (t * .16 + i / 5) % 1; s.position.set(-15 + Math.sin(t + i) * q, V + 3 + q * 11, 15 + q * 2); s.scale.setScalar(2 + q * 5); s.material.opacity = .42 * (1 - q); }); X.hearth = new T.PointLight(0xff9a3d, .8, 22); X.hearth.position.set(-15, V + 3, 15); scene.add(X.hearth);
    return X;
  }

  /* ───── 2. 게임에 연결하기 ───── */
  function attach(g, X) {
    const { P, S, M, w, say, fx, tn, coins, panel, closeP, save, track, banner, place, hit, CPS, touch, wrap } = g;
    const PIC = 'ecoai.fw.pic.' + (Eco.session && Eco.session.role === 'student' ? Eco.session.code + '-' + Eco.session.no : 'guest'); let pics = {}; try { pics = JSON.parse(localStorage.getItem(PIC) || '{}') || {}; } catch (e) { }
    const btn = (t, fn, go) => h('button' + (go ? '.go' : ''), { onclick: fn }, t);

    /* 사진 전시 */
    const hang = i => { const a = g.wild[i], src = M.an[a.k] && pics[a.k]; if (!src) { if (M.an[a.k]) { X.frames[i].material.map = plate([a.n], { w: 320, h: 200, bg: '#cfe8c8', fg: '#2f5a36', px: 62 }); X.frames[i].material.needsUpdate = true; } return; } const im = new Image(); im.onload = () => { const t = new T.Texture(im); t.needsUpdate = true; X.frames[i].material.map = t; X.frames[i].material.needsUpdate = true; }; im.src = src; };
    g.wild.forEach((_, i) => hang(i));
    /** 방금 찍은 화면을 작은 그림으로 남긴다(이 기기에만 저장) */
    const eye = new T.PerspectiveCamera(34, 1.6, .5, 900), snap = a => { try { const p = a.g.position, d = Math.hypot(P.x - p.x, P.z - p.z) || 1, k = clamp(d, 7, 13) / d; eye.position.set(p.x + (P.x - p.x) * k, Math.max(P.y + 3.6, p.y + 2.6), p.z + (P.z - p.z) * k); eye.lookAt(p.x, p.y + 1.3, p.z); g.photo(eye); const cv = g.canvas, c = document.createElement('canvas'); c.width = 320; c.height = 200; const s = Math.min(cv.width / 1.6, cv.height) * .72; c.getContext('2d').drawImage(cv, (cv.width - s * 1.6) / 2, (cv.height - s) / 2, s * 1.6, s, 0, 0, 320, 200); pics[a.k] = c.toDataURL('image/jpeg', .72); localStorage.setItem(PIC, JSON.stringify(pics)); } catch (e) { } hang(g.wild.indexOf(a)); };
    const gallery = (at = 0) => { const L = g.wild.filter(a => M.an[a.k]); panel('사진 전시', b => { if (!L.length) return b.append(h('p', '아직 걸린 사진이 없어요. 나무 위 마을의 다람쥐에게 사진기를 받아 동물을 찍으면 여기에 전시돼요.'), h('div.fw-row', btn('나가기', closeP, 1))); let i = at; const draw = () => { const a = L[i]; b.innerHTML = ''; b.append(h('figure.fw-photo', pics[a.k] ? h('img', { src: pics[a.k], alt: a.n + ' 사진' }) : h('div', '사진은 찍은 기기에서만 볼 수 있어요'), h('figcaption', h('b', a.n), h('span', i + 1 + ' / ' + L.length))), h('p', a.info), h('div.fw-row', i ? btn('이전', () => { i--; draw(); }) : null, i < L.length - 1 ? btn('다음', () => { i++; draw(); }, 1) : null, btn('나가기', closeP, i === L.length - 1))); }; draw(); }); };

    /* 보물 진열장: 돌려 보기 */
    const showcase = i => { const a = TREASURE[i]; let raf = 0, r = null; if (!M.tr.includes(i)) return panel('비어 있는 진열장', b => b.append(h('p', '아직 찾지 못한 보물이에요.'), h('p', '찾는 곳: ' + a[5]), h('div.fw-row', btn('나가기', closeP, 1)))); panel(a[1], b => { const cv = h('canvas.fw-prev.fw-turn'); b.append(h('div.fw-case', cv, h('div', h('p', a[6]), h('p.small', '그림을 끌면 돌려 볼 수 있어요.'))), h('div.fw-row', btn('나가기', closeP, 1))); try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return; } r.setPixelRatio(Math.min(2, devicePixelRatio)); const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 30), m = Treasure(a[0]), sun = new T.DirectionalLight(0xffffff, .55); sun.position.set(3, 5, 6); sc.add(new T.HemisphereLight(0xffffff, 0xc8d8b8, .8), sun, m); cam.position.set(0, .5, 5.2); cam.lookAt(0, 0, 0); let d = null, spin = 1; cv.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY]; spin = 0; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!d) return; m.rotation.y += (e.clientX - d[0]) * .013; m.rotation.x = clamp(m.rotation.x + (e.clientY - d[1]) * .01, -1.2, 1.2); d = [e.clientX, e.clientY]; }); cv.addEventListener('pointerup', () => d = null); const loop = () => { raf = requestAnimationFrame(loop); if (spin) m.rotation.y += .02; const W = cv.clientWidth, Hh = cv.clientHeight; if (W && cv._w !== W) { cv._w = W; r.setSize(W, Hh, false); cam.aspect = W / Hh; cam.updateProjectionMatrix(); } r.render(sc, cam); }; loop(); }, () => { cancelAnimationFrame(raf); if (r) { r.dispose(); r.forceContextLoss && r.forceContextLoss(); } }); };
    const syncTr = () => { X.tr.forEach(t => t.m.visible = !M.tr.includes(t.i)); X.cases.forEach(c => { c.item.visible = M.tr.includes(c.i); c.q.visible = !c.item.visible; }); }; syncTr();
    const found = t => { M.tr.push(t.i); coins(5); fx('win'); syncTr(); banner(TREASURE[t.i][1] + ' 발견!', '숨은 보물 ' + M.tr.length + '/' + TREASURE.length); say(TREASURE[t.i][1] + ((TREASURE[t.i][1].slice(-1).charCodeAt(0) - 44032) % 28 ? '을' : '를') + ' 찾았어요. 마을 전시관 진열장에서 돌려 볼 수 있어요.', 'good'); if (M.tr.length === TREASURE.length) { coins(60); Eco.ui.confetti(90); Eco.dailyOnce('fw:tr', 8, '숲속탐험대 · 숨은 보물 모두 찾기'); say('숨은 보물을 모두 찾았어요! 잎새 60장을 더 받았어요.', 'quest'); } save(); track(); };

    /* 알림판·안전 표지 */
    const notice = () => panel('탐험 알림판', b => b.append(h('ul.fw-list', [['숲 되살리기', '네 지역 친구의 부탁을 들어줘요. 노란 화살표가 길을 알려 줘요.'], ['숨은 보물 ' + M.tr.length + '/' + TREASURE.length, '반짝이는 보물 여덟 개를 찾으면 전시관 진열장이 채워져요.'], ['무지개 하늘길' + (M.ob ? ' · 내 기록 ' + time(M.ob) : ''), '마을 남쪽에서 노란 승강기를 타고 올라가요. 떨어져도 마지막 별에서 다시 시작해요.'], ['호수 배', '부두 옆 배를 타고 호수를 한 바퀴 돌아요. 배에서도 쓰레기를 주울 수 있어요.'], ['지도', '위쪽 지도 단추를 누르면 가 본 체크포인트로 바로 갈 수 있어요.']].map(r => h('li', h('b', r[0]), r[1]))), h('div.fw-row', btn('나가기', closeP, 1))));
    const safety = s => panel(s[2], b => b.append(h('ul.fw-list', s[3].map(t => h('li', t))), h('div.fw-row', btn('나가기', closeP, 1))));
    const time = t => Math.floor(t / 60) + '분 ' + (t % 60).toFixed(1) + '초';

    /* 지도와 체크포인트 이동 */
    if (!M.vc.includes(M.cp)) M.vc.push(M.cp); let base = null, land = null; const R0 = 178, px = v => (v + R0) / (2 * R0) * 100;
    const mapImg = () => { if (base) return base; const c = document.createElement('canvas'), n = c.width = c.height = 220, x = c.getContext('2d'), d = x.createImageData(n, n), col = ['#a9d58a', '#8cc56f', '#9ccf86', '#7fb877', '#a5c48b'].map(q => new T.Color(q)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X0 = i / n * 2 * R0 - R0, Z0 = j / n * 2 * R0 - R0, y = H(X0, Z0), k = (j * n + i) * 4, z = col[w.zoneOf(X0, Z0)], f = 255 * (.92 + clamp((y - H(X0 + 3, Z0 + 3)) * .05, -.18, .18)), q = y < SEA ? [126, 196, 232] : y < 3.6 ? [240, 224, 172] : y > 50 ? [240, 245, 248] : w.pathD(X0, Z0) < 3.4 ? [226, 196, 146] : [z.r * f, z.g * f, z.b * f]; d.data.set([q[0], q[1], q[2], 255], k); } x.putImageData(d, 0, 0); land = c; return base = c.toDataURL(); };
    const go = i => { closeP(); S.boat = S.sit = S.zip = null; S.ob = null; const c = CPS[i]; S.cp = M.cp = i; place(c[0], c[1], g.floor(c[0], c[1], H(c[0], c[1]) + 2).y + .3); tn(500, .1, 'sine'); tn(760, .16, 'sine', .06, .09); banner(c[2]); save(); };
    const map = () => { if (S.panel) return closeP(); if (S.talk || S.dead) return; panel('숲 지도', b => { const t = g.target(); b.append(h('div.fw-mapw', h('div.fw-map', { style: { backgroundImage: 'url(' + mapImg() + ')' } }, t ? h('i.goal', { style: { left: px((t[1].g ? t[1].g.position.x : t[1].x)) + '%', top: px((t[1].g ? t[1].g.position.z : t[1].z)) + '%' }, title: '지금 목표' }) : null, h('i.me', { style: { left: px(P.x) + '%', top: px(P.z) + '%', transform: 'translate(-50%,-50%) rotate(' + (Math.PI - P.face) + 'rad)' } }, '▲'), CPS.map((c, i) => h('span', { style: { left: px(c[0]) + '%', top: px(c[1]) + '%' } }, String(i + 1)))), h('div.fw-go', CPS.map((c, i) => h('button', { disabled: !M.vc.includes(i), onclick: () => go(i) }, h('b', i + 1 + '. ' + c[2]), h('small', M.vc.includes(i) ? '바로 가기' : '걸어서 먼저 가 봐요'))))), h('p.small', '노란 점은 지금 목표, 흰 세모는 나예요. 숨은 보물은 ' + M.tr.length + '개 찾았어요.'), M.tr.length < TREASURE.length ? h('p.small', '다음 보물이 있을 만한 곳: ' + TREASURE.find((_, i) => !M.tr.includes(i))[5]) : null); }); };

    /* 미니맵: 내가 가운데, 바라보는 쪽이 위. 누르면 큰 지도가 열린다 */
    const mm = h('canvas', { width: 280, height: 280 }), mini = h('button.fw-mini', { title: '큰 지도 열기 (N)', 'aria-label': '미니맵. 누르면 큰 지도가 열려요', onclick: e => { e.currentTarget.blur(); map(); } }, mm); wrap.append(mini); const mx = mm.getContext('2d'), SEE = 62, Z = 140 / SEE; mapImg(); let mt = 0;
    const drawMini = () => { const c = Math.cos(g.yaw()), s = Math.sin(g.yaw()), q = 2 * R0 / land.width * Z; mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = '#7ec4e8'; mx.fillRect(0, 0, 280, 280); mx.setTransform(c, s, -s, c, 140, 140); mx.drawImage(land, (-R0 - P.x) * Z, (-R0 - P.z) * Z, land.width * q, land.height * q); mx.setTransform(1, 0, 0, 1, 0, 0); mx.textAlign = 'center'; mx.textBaseline = 'middle';
      const at = (x, z) => { const a = (x - P.x) * Z, b = (z - P.z) * Z; return [a * c - b * s, a * s + b * c]; }, dot = (x, z, r, col, txt, edge) => { let [a, b] = at(x, z); const d = Math.hypot(a, b), far = d > 122; if (far) { if (!edge) return; a *= 122 / d; b *= 122 / d; } mx.beginPath(); mx.arc(140 + a, 140 + b, r, 0, 7); mx.fillStyle = col; mx.fill(); mx.lineWidth = 3; mx.strokeStyle = '#26322a'; mx.stroke(); if (txt) { mx.fillStyle = '#fff'; mx.font = '800 20px Pretendard, sans-serif'; mx.fillText(txt, 140 + a, 141 + b); } };
      CPS.forEach((k, i) => dot(k[0], k[1], 14, '#1f6b45', String(i + 1))); Object.values(g.npc).forEach(n => dot(n.x, n.z, 8, '#fff')); if (!S.boat) dot(X.boat.x, X.boat.z, 8, '#d9604c');
      X.tr.forEach(t => { if (t.m.visible && Math.hypot(t.x - P.x, t.z - P.z) < 32) dot(t.x, t.z, 7 + Math.sin(S.t * 6) * 3, '#8fe8ff'); });
      const t = g.target(), o = t && t[1]; if (o) dot(o.g ? o.g.position.x : o.x, o.g ? o.g.position.z : o.z, 11, '#ffd23e', '', 1);
      const n = at(P.x, P.z - 1), l = Math.hypot(n[0], n[1]); mx.font = '800 24px Pretendard, sans-serif'; mx.lineWidth = 6; mx.strokeStyle = '#26322a'; mx.fillStyle = '#fff'; mx.strokeText('북', 140 + n[0] / l * 118, 140 + n[1] / l * 118); mx.fillText('북', 140 + n[0] / l * 118, 140 + n[1] / l * 118);
      const fx1 = Math.sin(P.face), fz = Math.cos(P.face); mx.translate(140, 140); mx.rotate(Math.atan2(fx1 * c - fz * s, -(fx1 * s + fz * c))); mx.beginPath(); mx.moveTo(0, -17); mx.lineTo(12, 13); mx.lineTo(0, 6); mx.lineTo(-12, 13); mx.closePath(); mx.lineWidth = 5; mx.lineJoin = 'round'; mx.stroke(); mx.fillStyle = '#ff5a3c'; mx.fill(); };

    /* 배 */
    const wet = (x, z) => H(x, z) < SEA - 1.6 && !w.near(x, z).some(c => !c.climb && !c.cam && c.y0 < SEA + 3 && c.y1 > SEA - .5 && (c.r ? Math.hypot(x - c.x, z - c.z) < c.r + 1.2 : x > c.x0 - 1.2 && x < c.x1 + 1.2 && z > c.z0 - 1.2 && z < c.z1 + 1.2));
    const board = () => { S.boat = X.boat; S.boat.v = 0; g.view(S.boat.a + Math.PI); tn(300, .15, 'sine'); say(touch ? '왼쪽을 밀어 배를 몰아요. 점프 단추를 누르면 내려요.' : 'W·S로 나아가고 A·D로 방향을 바꿔요. Space를 누르면 내려요.', 'quest'); };
    /** 배 몰기. 배를 타고 있는 동안 걷기 대신 불린다 */
    const sail = (dt, ix, fw, off) => { const b = S.boat; b.v += (fw * (fw < 0 ? 9 : 24) - b.v) * Math.min(1, dt * 1.4); const da = -ix * 1.25 * dt * clamp(.35 + Math.abs(b.v) / 14, 0, 1) * (b.v < -1 ? -1 : 1), a = b.a + da, nx = b.x + Math.sin(a) * b.v * dt, nz = b.z + Math.cos(a) * b.v * dt, ok = (x, z, q) => [0, 4, -3.4].every(l => wet(x + Math.sin(q) * l, z + Math.cos(q) * l)); if (ok(nx, nz, a)) { b.a = a; b.x = nx; b.z = nz; g.turn(da); } else { if (Math.abs(b.v) > 6) tn(120, .08, 'triangle', .05); b.v *= -.3; } P.x = b.x - Math.sin(b.a); P.z = b.z - Math.cos(b.a); P.y = SEA + .75 + Math.sin(S.t * 2) * .12; P.face = b.a; P.vx = P.vy = P.vz = 0; P.ground = true; P.swim = false; P.climb = null; P.glide = false;
      if (off) { S.boat = null; S.jq = 0; let best = null; for (let r = 4; r < 9 && !best; r++) for (let q = 0; q < 16; q++) { const x = b.x + Math.cos(q * .393) * r, z = b.z + Math.sin(q * .393) * r, f = g.floor(x, z, SEA + 6); if (f.y > SEA + .4 && f.y < SEA + 7) { best = [x, z, f.y]; break; } } if (best) place(best[0], best[1], best[2] + .2); else place(b.x + Math.cos(b.a) * 4.5, b.z - Math.sin(b.a) * 4.5, SEA - 1); } };

    /* 무지개 하늘길 */
    const qEl = h('div.fw-ox', { hidden: true }); wrap.append(qEl); const shuffle = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const ask = () => { const o = S.ob; if (!o || o.star !== 2 || o.q > 3) { qEl.hidden = true; return; } qEl.hidden = false; qEl.innerHTML = ''; qEl.append(h('small', '유리 다리 ' + (o.q + 1) + '/4'), h('b', o.L[o.q][0]), h('span', '맞으면 왼쪽 O, 틀리면 오른쪽 X')); };
    const drop = t => { if (t.off) return; t.off = 1; t.m.visible = false; t.c.y0 = t.c.y1 = -999; tn(1500, .05, 'square', .04); tn(700, .18, 'sawtooth', .04, .04); }, raise = t => { if (!t.off) return; t.off = 0; t.m.visible = true; t.c.y0 = C0 - .5; t.c.y1 = C0; };
    const reset = () => X.tiles.concat(X.glass).forEach(raise);
    const back = () => { const o = S.ob, s = X.stars[o.star]; reset(); place(s.x, s.z, C0 + .35); P.face = o.star ? -1.57 : 0; g.view(P.face + Math.PI); o.falls++; tn(260, .15, 'sine', .06); say('별에서 다시 시작해요.'); ask(); };
    const on = t => P.ground && Math.abs(P.y - C0) < .3 && P.x > t.c.x0 - .3 && P.x < t.c.x1 + .3 && P.z > t.c.z0 - .3 && P.z < t.c.z1 + .3;
    const course = dt => {
      const l = X.lift, ly = mix(l.a, l.b, FW.sm(.5 - .5 * Math.cos(S.t * 1.05) * 1.25)); l.c.y1 = ly; l.c.y0 = ly - .8; l.m.position.set(OX, ly - .4, 101); l.t.position.set(OX, ly + .03, 101);
      X.arm.a += dt * 1.25; X.arm.g.rotation.y = X.arm.a; const inC = P.y > C0 - 8 && P.y < C0 + 40 && (P.z > 104 && Math.abs(P.x - OX) < 14 || P.z > 134 && P.x < OX + 14 && P.x > -72);
      if (!S.ob) { if (inC && !S.dead && !S.zip && X.stars.some((s, i) => { if (Math.hypot(P.x - s.x, P.z - s.z) < 3 && P.ground && Math.abs(P.y - C0) < 1 && i < 3) { S.ob = { star: i, t: 0, falls: 0, q: 0, full: i === 0, L: shuffle(OXQ).slice(0, 4) }; return true; } })) { fx('ok'); say('별 발판에 저장했어요. 떨어지면 여기로 돌아와요.', 'good'); ask(); } qEl.hidden = !S.ob || S.ob.star !== 2; return; }
      const o = S.ob; if (S.dead) return; o.t += dt; if (!o.star && P.z < 105) { S.ob = null; reset(); return; } if (P.y < C0 - 6) { if (!P.glide || P.y < C0 - 10) return back(); }
      if (Math.hypot(P.x - OX, P.z - 109) > 150 || P.z < 88) { S.ob = null; reset(); qEl.hidden = true; return; }
      X.stars.forEach((s, i) => { if (i > o.star && Math.hypot(P.x - s.x, P.z - s.z) < 2.9 && P.ground && Math.abs(P.y - C0) < .6) { if (i === 3 && o.q < 4) return; o.star = i; if (i === 3) return finish(); fx('ok'); say('별 발판에 저장했어요!', 'good'); if (i === 1 && S.hp < 100) S.hp = 100; ask(); } }); if (!S.ob) return;
      X.tiles.forEach(t => { if (!t.ok && !t.off && on(t)) { drop(t); say('이 색이 아니에요. 빨주노초파남보 순서예요.', 'bad'); } });
      X.glass.forEach(t => { if (t.off || !on(t) || t.r < o.q || o.star !== 2) return; if (t.r > o.q) { drop(t); say('한 줄씩 차례로 건너요.', 'bad'); return; } const q = o.L[t.r]; if (t.o === !!q[1]) { o.q = t.r + 1; fx('ok'); coins(2); say('맞았어요! ' + q[2], 'good'); ask(); } else { drop(t); say('유리가 깨졌어요. ' + q[2], 'bad'); } });
      const A = X.arm, dx = P.x - A.x, dz = P.z - A.z, d = Math.hypot(dx, dz); if (d < 8.3 && d > .8 && P.y < C0 + 1.35 && P.y > C0 - 1 && S.hurt > 1) { const c = Math.cos(A.a), s = -Math.sin(A.a), side = dx * -s + dz * c; if (Math.abs(side) < 1.25) { const k = side >= 0 ? 1 : -1; P.vx = -s * k * 26 + dx / d * 14; P.vz = c * k * 26 + dz / d * 14; P.vy = 30; P.ground = false; hit(15, '돌아가는 통나무에 부딪혔어요! 뛰어넘어 봐요.'); } }
    };
    const finish = () => { const o = S.ob; S.ob = null; qEl.hidden = true; reset(); const t = Math.round(o.t * 10) / 10, best = o.full && (!M.ob || t < M.ob); if (best) M.ob = t; else if (!M.ob) M.ob = 0; if (!M.obd) { M.obd = 1; coins(40); if (!M.pets.includes('fox')) { M.pets.push('fox'); M.pet = 'fox'; g.mkPet(); } Eco.dailyOnce('fw:sky', 8, '숲속탐험대 · 무지개 하늘길 완주'); say('여우가 함께 다니기로 했어요!', 'good'); } else coins(10); fx('win'); Eco.ui.confetti(90); S.emote = 'cheer'; banner('무지개 하늘길 완주!', o.full ? time(t) + (best ? ' · 새 기록' : '') : '첫 별부터 시작하면 기록이 남아요'); save(); };
    const home = () => { S.ob = null; reset(); place(0, 12, V + .8); P.face = Math.PI; g.view(0); tn(500, .1, 'sine'); tn(800, .18, 'sine', .06, .1); banner('탐험대 마을'); };

    /* 안내창 등록 */
    const pr = g.pr; pr(0, V + 5, -26.4, '사진 전시', '크게 보기', () => gallery(), { r: 6.5 }); X.cases.forEach(c => pr(c.x, c.y, c.z, () => M.tr.includes(c.i) ? TREASURE[c.i][1] : '빈 진열장', () => M.tr.includes(c.i) ? '돌려 보기' : '살펴보기', () => showcase(c.i), { r: 4 }));
    pr(-7, V + 4, 2, '탐험 알림판', '크게 보기', notice, { r: 7 }); SAFE.forEach(s => pr(s[0], H(s[0], s[1]) + 3.6, s[1], s[2], '살펴보기', () => safety(s), { r: 6 }));
    pr(X.boat.x, SEA + 2.4, X.boat.z, '나무배', '타기', board, { r: 9, on: () => !S.boat }); const bpr = g.PR[g.PR.length - 1]; pr(-65, C0 + 3, OZ, '하늘길 문', '마을로 돌아가기', home, { r: 6 });

    let bowV = 0; const tick = dt => { if ((mt -= dt) <= 0) { mt = .06; drawMini(); } X.spark(S.t, i => !M.tr.includes(i)); X.smoke(S.t); X.hearth.intensity = .7 + Math.sin(S.t * 9) * .12; X.film.material.opacity = .5 + Math.sin(S.t * 2) * .12; const b = X.boat; b.g.position.set(b.x, SEA + .15 + Math.sin(S.t * 2) * .12, b.z); b.g.rotation.set(Math.sin(S.t * 1.6) * .015, b.a, 0, 'YXZ'); bpr.x = b.x; bpr.y = SEA + 2.4; bpr.z = b.z;
      X.tr.forEach(t => { if (!t.m.visible) return; t.m.rotation.y = S.t * 1.5; t.m.position.y = t.y + Math.sin(S.t * 2 + t.i) * .25; if (!S.dead && Math.hypot(P.x - t.x, P.z - t.z) < (S.boat ? 5 : 3) && Math.abs(P.y + 2 - t.y) < 4.5) found(t); }); X.cases.forEach(c => c.item.rotation.y = S.t * .8); const bv = M.q[2] === 3 ? .5 : 0; bowV += (bv - bowV) * Math.min(1, dt); X.bow.visible = bowV > .01; X.bow.children.forEach(m => m.material.opacity = bowV); course(dt); };
    return { tick, sail, snap, map, gallery, found, board, back, TREASURE, X, treasures: TREASURE.length };
  }

  /* 주민에게 물어볼 수 있는 말: [질문, 대답] */
  const ASK = {
    owl: [['숲이 왜 시들었어?', '나무를 많이 베고 쓰레기를 함부로 버려서 흙과 물이 지쳤어. 그래도 돌보면 다시 살아날 수 있어!'], ['숨은 보물이 뭐야?', '월드 곳곳에 반짝이는 자연물이 여덟 개 있어. 찾으면 마을 전시관에서 돌려 볼 수 있지.']],
    bear: [['나무는 왜 중요해?', '뿌리로 흙을 붙잡아 산사태를 막고, 그늘과 집과 먹이도 내어 줘.'], ['물은 언제 주는 게 좋아?', '해가 뜨거운 한낮보다 아침이나 저녁이 좋아. 물이 덜 증발하거든.']],
    otter: [['페트병은 어떻게 버려?', '내용물을 비우고 라벨을 떼고 눌러서, 뚜껑을 닫아 버리면 돼.'], ['쓰레기는 어디서 온 거야?', '길에 버린 쓰레기가 빗물에 쓸려 개울을 지나 호수와 바다까지 와.']],
    squirrel: [['동물을 잘 찍으려면?', '천천히 다가가서 화면 가운데에 동물을 두고 눌러. 진짜 숲에서는 큰 소리를 내지 않는 게 중요해.'], ['찍은 사진은 어디에 있어?', '마을 전시관 뒷벽 액자에 걸려. 가까이 가면 크게 볼 수 있어.']],
    goat: [['햇빛으로 어떻게 전기를 만들어?', '태양광 판이 햇빛을 받으면 그 에너지가 전기로 바뀌어.'], ['흐린 날에는 어떡해?', '흐리면 전기가 적게 만들어져. 그래서 맑은 날 만든 전기를 배터리에 모아 두고 써.']]
  };
  Eco.FWX = { build, attach, ASK };
})(window.Eco);
