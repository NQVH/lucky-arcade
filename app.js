'use strict';

/* ============================================================
   Lucky Arcade – 3 mini game giải trí (coin ảo, không đổi thưởng)
   Dữ liệu lưu tại localStorage của trình duyệt.
   ============================================================ */

const LS_KEY = 'luckyArcade.v1';

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const fmt = n => Number(n).toLocaleString('vi-VN');
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function hashPw(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  const s = 'lucky-arcade::' + str;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

let idSeq = 1;
function uid() {
  return 'u' + Date.now().toString(36) + (idSeq++).toString(36) + Math.random().toString(36).slice(2, 6);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function symSvg(key) {
  return `<svg class="sym" viewBox="0 0 64 64" aria-hidden="true"><use href="#sym-${key}"></use></svg>`;
}

function flashCard(el, cls, ms) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms || 700);
}

/* ---------- hiệu ứng hình ảnh (canvas: confetti + coin) ---------- */
const fx = { canvas: null, ctx: null, particles: [], raf: null, dpr: 1 };

function initFx() {
  fx.canvas = $('#fx-canvas');
  if (!fx.canvas) return;
  fx.ctx = fx.canvas.getContext('2d');
  resizeFx();
  window.addEventListener('resize', resizeFx);
}

function resizeFx() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fx.dpr = dpr;
  fx.canvas.width = Math.floor(window.innerWidth * dpr);
  fx.canvas.height = Math.floor(window.innerHeight * dpr);
}

function burstFx(target, opts) {
  if (!fx.ctx || !target) return;
  const rect = target.getBoundingClientRect();
  if (!rect.width && !rect.height) return;

  const options = opts || {};
  const count = options.count || 46;
  const coinRatio = options.coinRatio !== undefined ? options.coinRatio : 0.5;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const colors = ['#ffc83d', '#ff9d2e', '#8b6cff', '#4da3ff', '#2fd07a', '#ff5d6c', '#ffffff'];

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 10;
    fx.particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 5,
      g: 0.35,
      size: 5 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.35,
      color: colors[Math.floor(Math.random() * colors.length)],
      coin: Math.random() < coinRatio,
      age: 0,
      life: 70 + Math.random() * 50
    });
  }
  if (!fx.raf) fx.raf = requestAnimationFrame(stepFx);
}

function stepFx() {
  const ctx = fx.ctx;
  const dpr = fx.dpr;
  const w = fx.canvas.width / dpr;
  const h = fx.canvas.height / dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const alive = [];
  for (const p of fx.particles) {
    p.age++;
    p.vy += p.g;
    p.vx *= 0.992;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    if (p.age < p.life && p.y < window.innerHeight + 40) {
      alive.push(p);
      const alpha = Math.max(0, Math.min(1, 1 - p.age / p.life + 0.15));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      if (p.coin) {
        const r = p.size;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#ffc83d';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#a36200';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      }
      ctx.restore();
    }
  }

  fx.particles = alive;
  if (alive.length) {
    fx.raf = requestAnimationFrame(stepFx);
  } else {
    fx.raf = null;
    ctx.clearRect(0, 0, w, h);
  }
}

function popText(text, fromEl, cls) {
  if (!fromEl) return;
  const rect = fromEl.getBoundingClientRect();
  if (!rect.width && !rect.height) return;
  const el = document.createElement('div');
  el.className = 'coin-pop' + (cls ? ' ' + cls : '');
  el.textContent = text;
  el.style.left = (rect.left + rect.width / 2) + 'px';
  el.style.top = (rect.top + rect.height / 2) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function popCoins(amount, fromEl) {
  if (amount <= 0) return;
  popText('+' + fmt(amount) + ' 🪙', fromEl || $('#coin-balance'));
}

/* ---------- state ---------- */
const DEMO_ADMIN_USERNAMES = ['admin1', 'admin2', 'admin3', 'admin4', 'admin5'];

function createDemoAdmin(username) {
  return {
    id: uid(),
    username,
    pass: hashPw('123456'),
    role: 'admin',
    coins: 999999,
    totalWon: 0,
    createdAt: Date.now(),
    stats: {}
  };
}

function defaultState() {
  return {
    users: [
      {
        id: uid(),
        username: 'admin',
        pass: hashPw('admin123'),
        role: 'admin',
        coins: 999999,
        totalWon: 0,
        createdAt: Date.now(),
        stats: {}
      },
      ...DEMO_ADMIN_USERNAMES.map(createDemoAdmin)
    ],
    session: null,
    activity: []
  };
}

let state = null;

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && parsed.users.length) return parsed;
    }
  } catch (e) { /* dữ liệu hỏng -> tạo mới */ }
  return defaultState();
}

function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* bỏ qua */ }
}

function currentUser() {
  return state.users.find(u => u.username === state.session) || null;
}

function logActivity(text) {
  state.activity.unshift({ text, at: Date.now() });
  if (state.activity.length > 60) state.activity.length = 60;
}

function updateHeader() {
  const user = currentUser();
  if (!user) return;
  $('#coin-balance').textContent = fmt(user.coins);
  $('#user-label').textContent = user.username;
  const avatar = $('#user-avatar');
  if (avatar) avatar.textContent = user.username.charAt(0).toUpperCase();
  const isAdmin = user.role === 'admin';
  $('#admin-badge').hidden = !isAdmin;
  $('#nav-admin').hidden = !isAdmin;
  $('#lobby-balance').textContent = fmt(user.coins);
  const bAdmin = $('#bottom-admin-btn');
  if (bAdmin) bAdmin.hidden = !isAdmin;
  const railAdmin = $('#rail-admin-btn');
  if (railAdmin) railAdmin.hidden = !isAdmin;
  const lv = $('#lobby-level');
  if (lv) lv.textContent = String(1 + Math.floor((user.totalWon || 0) / 300));
}

/* ---------- navigation ---------- */
function showView(name) {
  $$('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById('view-' + name);
  if (target) target.classList.add('active');
  $('#app-view').hidden = (name === 'auth');

  if (name === 'lobby') renderLobby();
  if (name === 'admin') renderAdmin();
  if (name === 'slots') renderSlotsBet();
  if (name === 'memory') initMemory();
  if (name === 'highlow') enterHighLow();

  $('#nav-lobby').classList.toggle('active', name === 'lobby');
  $('#nav-admin').classList.toggle('active', name === 'admin');
  updateHeader();
  currentView = name;
  syncMusic();
  window.scrollTo({ top: 0 });
}

function goLobby() {
  if (hl.active && !hl.busy) cashOutHL(true);
  showView('lobby');
}

function goAdmin() {
  if (hl.active && !hl.busy) cashOutHL(true);
  showView('admin');
}

/* ---------- lobby ---------- */
function renderLobby() {
  const user = currentUser();
  if (!user) return;
  $('#lobby-hello').textContent = user.username;
  $('#lobby-balance').textContent = fmt(user.coins);
  const carousel = $('.lobby-carousel');
  if (carousel) carousel.scrollLeft = 0;
  renderLeaderboard();
  renderPromo();
}

function renderLeaderboard() {
  const users = [...state.users]
    .sort((a, b) => (b.totalWon - a.totalWon) || (b.coins - a.coins))
    .slice(0, 10);
  const body = $('#leaderboard-body');
  body.innerHTML = '';
  if (!users.length) {
    body.innerHTML = '<tr><td colspan="4" class="empty">Chưa có người chơi.</td></tr>';
    return;
  }
  users.forEach((u, i) => {
    const tr = document.createElement('tr');
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1);
    tr.innerHTML = `
      <td>${medal}</td>
      <td><b>${escapeHtml(u.username)}</b>${u.role === 'admin' ? '<span class="badge-inline">admin</span>' : ''}</td>
      <td>${fmt(u.coins)}</td>
      <td>${fmt(u.totalWon)}</td>`;
    body.appendChild(tr);
  });
}

/* ---------- quà miễn phí mỗi phút (lobby) ---------- */
const BONUS_AMOUNT = 100;
const BONUS_COOLDOWN_MS = 60 * 1000;

function bonusRemainingMs(user) {
  return Math.max(0, BONUS_COOLDOWN_MS - (Date.now() - (user.lastBonus || 0)));
}

function renderPromo() {
  const cta = $('#lobby-promo-cta');
  const promo = $('#lobby-promo');
  if (!cta || !promo) return;
  const user = currentUser();
  if (!user) return;
  const remain = bonusRemainingMs(user);
  if (remain > 0) {
    cta.textContent = `⏳ ${Math.ceil(remain / 1000)}s`;
    promo.classList.add('cooling');
  } else {
    cta.textContent = 'NHẬN 🎁';
    promo.classList.remove('cooling');
  }
}

function claimBonus() {
  const user = currentUser();
  if (!user) return;
  if (bonusRemainingMs(user) > 0) {
    renderPromo();
    return;
  }
  user.lastBonus = Date.now();
  user.coins += BONUS_AMOUNT;
  logActivity(`${user.username} nhận quà miễn phí +${BONUS_AMOUNT} coin.`);
  save();
  updateHeader();
  popCoins(BONUS_AMOUNT, $('#coin-balance'));
  burstFx($('#lobby-promo'), { count: 30, coinRatio: 0.6 });
  playSfx('coins', 0.65);
  renderPromo();
}

function bindLobby() {
  const promo = $('#lobby-promo');
  if (promo) promo.addEventListener('click', claimBonus);

  const scrollLeaderboard = () => {
    const panel = $('#leaderboard-panel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const lb1 = $('#bnav-leaderboard');
  if (lb1) lb1.addEventListener('click', scrollLeaderboard);
  const lb2 = $('#rail-leaderboard');
  if (lb2) lb2.addEventListener('click', scrollLeaderboard);

  const bnavLobby = $('#bnav-lobby');
  if (bnavLobby) bnavLobby.addEventListener('click', goLobby);

  const bottomAdmin = $('#bottom-admin-btn');
  if (bottomAdmin) bottomAdmin.addEventListener('click', goAdmin);
  const railAdmin = $('#rail-admin-btn');
  if (railAdmin) railAdmin.addEventListener('click', goAdmin);

  const railHome = $('#rail-home');
  if (railHome) railHome.addEventListener('click', goLobby);

  $$('.rail-btn[data-game]').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.game));
  });
}

/* ============================================================
   GAME 1: Lucky Reels (slot 3 trục)
   EV lý thuyết ≈ 0.93 (lợi thế nhà cái ~7%)
   ============================================================ */
const SLOT_SYMBOLS = [
  { key: 'cherry', weight: 20, triple: 8, name: 'anh đào' },
  { key: 'lemon', weight: 22, triple: 6, name: 'chanh' },
  { key: 'bell', weight: 16, triple: 12, name: 'chuông' },
  { key: 'star', weight: 12, triple: 20, name: 'ngôi sao' },
  { key: 'diamond', weight: 7, triple: 40, name: 'kim cương' },
  { key: 'seven', weight: 3, triple: 100, name: 'bảy may mắn' }
];
const SLOT_TOTAL_WEIGHT = SLOT_SYMBOLS.reduce((sum, s) => sum + s.weight, 0);

let slotsBet = 10;
let slotsSpinning = false;

function pickSlotSymbol() {
  let r = Math.random() * SLOT_TOTAL_WEIGHT;
  for (const s of SLOT_SYMBOLS) {
    r -= s.weight;
    if (r < 0) return s;
  }
  return SLOT_SYMBOLS[0];
}

function randomSlotKey() {
  return SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)].key;
}

function setSlotsMessage(text, cls) {
  const el = $('#slots-message');
  el.textContent = text;
  el.className = 'game-message' + (cls ? ' ' + cls : '');
}

function renderSlotsBet() {
  $$('#slots-bets .bet-btn').forEach(b => {
    b.classList.toggle('selected', Number(b.dataset.bet) === slotsBet);
    b.disabled = slotsSpinning;
  });
  const btn = $('#slots-spin-btn');
  btn.disabled = slotsSpinning;
  btn.textContent = slotsSpinning ? 'Đang quay...' : `QUAY – CƯỢC ${fmt(slotsBet)} 🪙`;
  const maxBtn = $('#slots-maxbet');
  if (maxBtn) maxBtn.disabled = slotsSpinning;
}

function spinSlots() {
  if (slotsSpinning) return;
  const user = currentUser();
  if (!user) return;
  if (user.coins < slotsBet) {
    setSlotsMessage('Không đủ coin! Hãy chọn mức cược thấp hơn hoặc nhờ admin cộng thêm coin.', 'bad');
    return;
  }

  slotsSpinning = true;
  user.coins -= slotsBet;
  save();
  updateHeader();
  renderSlotsBet();
  setSlotsMessage('Đang quay... Chúc may mắn!', '');
  const winBanner = $('#slots-win-banner');
  if (winBanner) winBanner.hidden = true;
  stopSound(slotSpinSound);
  slotSpinSound = playSfx('spin', 0.45);

  const finals = [pickSlotSymbol(), pickSlotSymbol(), pickSlotSymbol()];
  const cycles = [];

  for (let i = 0; i < 3; i++) {
    const symEls = $$(`#reel-${i} .reel-symbol`);
    $(`#reel-${i}`).classList.add('spinning');
    cycles[i] = setInterval(() => {
      symEls.forEach(el => { el.innerHTML = symSvg(randomSlotKey()); });
    }, 70);
  }

  for (let i = 0; i < 3; i++) {
    setTimeout(() => {
      clearInterval(cycles[i]);
      playSfx('reelStop', 0.45);
      const reel = $(`#reel-${i}`);
      reel.classList.remove('spinning');
      // 3 hàng: hàng giữa (index 1) là kết quả trả thưởng, 2 hàng còn lại là biểu tượng trang trí
      $$(`#reel-${i} .reel-symbol`).forEach((el, row) => {
        el.innerHTML = symSvg(row === 1 ? finals[i].key : randomSlotKey());
      });
      reel.classList.add('bounce');
      setTimeout(() => reel.classList.remove('bounce'), 340);
    }, 450 + i * 380);
  }

  setTimeout(() => finishSlots(finals), 450 + 2 * 380 + 360);
}

function finishSlots(syms) {
  stopSound(slotSpinSound);
  slotSpinSound = null;
  const user = currentUser();
  const [a, b, c] = syms;

  let mult = 0;
  let label = '';
  if (a.key === b.key && b.key === c.key) {
    mult = a.triple;
    label = `Ba ${a.name}!`;
  } else if (a.key === b.key || b.key === c.key || a.key === c.key) {
    mult = 1;
    label = 'Hai biểu tượng trùng nhau – hoàn cược.';
  }

  const payout = slotsBet * mult;
  if (user) {
    user.stats = user.stats || {};
    user.stats.slotsSpins = (user.stats.slotsSpins || 0) + 1;
    if (payout > 0) {
      user.coins += payout;
      user.totalWon += Math.max(0, payout - slotsBet);
      if (payout > slotsBet) {
        logActivity(`${user.username} quay Lucky Reels thắng ${fmt(payout - slotsBet)} coin (cược ${fmt(slotsBet)}, x${mult}).`);
        setSlotsMessage(`🎉 ${label} Thắng x${mult} → +${fmt(payout)} coin!`, 'good');
      } else {
        setSlotsMessage(`🎉 ${label} +${fmt(payout)} coin.`, 'good');
      }
    } else {
      setSlotsMessage('Chưa trúng lần này. Chúc bạn may mắn lần sau!', 'bad');
    }
    save();
    updateHeader();
  }

  if (payout > slotsBet) playSfx('winBig', 0.7);
  else if (payout > 0) playSfx('winSmall', 0.55);

  if (payout > slotsBet) {
    burstFx($('.reels'), { count: 70, coinRatio: 0.6 });
    popCoins(payout, $('#coin-balance'));
  } else if (payout > 0) {
    burstFx($('.reels'), { count: 20, coinRatio: 0.35 });
  }
  if (payout > 0) {
    $$('.reel').forEach(r => {
      r.classList.add('win');
      setTimeout(() => r.classList.remove('win'), 950);
    });
    const keys = [a.key, b.key, c.key];
    let winCells = [];
    if (mult >= 6) {
      winCells = [0, 1, 2];
    } else {
      keys.forEach((k, idx) => {
        if (keys.filter(x => x === k).length >= 2) winCells.push(idx);
      });
    }
    const reels = $$('.reel');
    winCells.forEach(idx => {
      const cell = reels[idx] ? reels[idx].querySelector('.reel-cell.mid') : null;
      if (cell) cell.classList.add('cell-win');
    });
    setTimeout(() => $$('.reel-cell.cell-win').forEach(c => c.classList.remove('cell-win')), 2300);
  }

  const bigBanner = $('#slots-win-banner');
  if (bigBanner) {
    if (mult >= 6) {
      bigBanner.textContent = `🎉 ${label} x${mult} • +${fmt(payout)} coin!`;
      bigBanner.hidden = false;
    } else {
      bigBanner.hidden = true;
    }
  }

  slotsSpinning = false;
  renderSlotsBet();
}

function bindSlots() {
  $('#slots-bets').addEventListener('click', e => {
    const btn = e.target.closest('.bet-btn');
    if (!btn || slotsSpinning) return;
    slotsBet = Number(btn.dataset.bet);
    renderSlotsBet();
    playSfx('click', 0.35);
  });
  $('#slots-spin-btn').addEventListener('click', spinSlots);
  const maxBet = $('#slots-maxbet');
  if (maxBet) {
    maxBet.addEventListener('click', () => {
      if (slotsSpinning) return;
      slotsBet = 100;
      renderSlotsBet();
      playSfx('bet', 0.5);
    });
  }
}

/* ============================================================
   GAME 2: Memory Match (8 cặp)
   ============================================================ */
const MEMORY_ICONS = ['clover', 'dice', 'diamond', 'cherry', 'star', 'bell', 'watermelon', 'gift'];
let mem = null;

function initMemory() {
  if (mem && mem.timer) clearInterval(mem.timer);
  const cards = [];
  MEMORY_ICONS.forEach(icon => {
    cards.push({ key: icon, matched: false });
    cards.push({ key: icon, matched: false });
  });
  shuffle(cards);

  mem = {
    cards,
    open: [],
    moves: 0,
    matched: 0,
    lock: false,
    started: false,
    timer: null,
    seconds: 0,
    done: false
  };

  const grid = $('#memory-grid');
  grid.innerHTML = '';
  cards.forEach((card, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mem-card';
    btn.dataset.index = i;
    btn.dataset.key = card.key;
    btn.setAttribute('aria-label', 'Thẻ ' + (i + 1));
    btn.innerHTML = `<span class="mem-inner"><span class="mem-face mem-back">✦</span><span class="mem-face mem-front">${symSvg(card.key)}</span></span>`;
    grid.appendChild(btn);
  });

  $('#memory-moves').textContent = '0';
  $('#memory-time').textContent = '00:00';
  $('#memory-pairs').textContent = '0';
  const progress = $('#memory-progress');
  if (progress) progress.style.width = '0%';
  const winBanner = $('#memory-win-banner');
  if (winBanner) winBanner.hidden = true;
  const status = $('#memory-status');
  status.textContent = 'Lật thẻ để bắt đầu.';
  status.className = 'game-message';
}

function startMemoryTimer() {
  mem.started = true;
  mem.timer = setInterval(() => {
    mem.seconds++;
    const m = String(Math.floor(mem.seconds / 60)).padStart(2, '0');
    const s = String(mem.seconds % 60).padStart(2, '0');
    $('#memory-time').textContent = `${m}:${s}`;
  }, 1000);
}

function onMemoryCardClick(e) {
  const m = mem;
  const btn = e.target.closest('.mem-card');
  if (!btn || !m || m.lock || m.done) return;

  const idx = Number(btn.dataset.index);
  const card = m.cards[idx];
  if (card.matched || m.open.includes(idx)) return;

  if (!m.started) startMemoryTimer();

  m.open.push(idx);
  btn.classList.add('flipped');
  playSfx('flip', 0.5);

  if (m.open.length < 2) return;

  m.moves++;
  $('#memory-moves').textContent = m.moves;
  const [i1, i2] = m.open;

  if (m.cards[i1].key === m.cards[i2].key) {
    m.cards[i1].matched = true;
    m.cards[i2].matched = true;
    m.matched++;
    m.open = [];
    playSfx('match', 0.55);

    setTimeout(() => {
      if (mem !== m) return;
      $$('#memory-grid .mem-card').forEach(c => {
        if (m.cards[Number(c.dataset.index)].matched) c.classList.add('matched');
      });
      $('#memory-pairs').textContent = String(m.matched);
      const progress = $('#memory-progress');
      if (progress) progress.style.width = Math.round((m.matched / 8) * 100) + '%';
      burstFx(btn, { count: 10, coinRatio: 0.3 });
      popText(`✨ ${m.matched}/8`, btn);
      checkMemoryWin(m);
    }, 240);
  } else {
    m.lock = true;
    playSfx('mismatch', 0.55);
    const firstCard = $(`#memory-grid .mem-card[data-index="${i1}"]`);
    if (firstCard) firstCard.classList.add('wrong');
    btn.classList.add('wrong');
    setTimeout(() => {
      if (mem !== m) return;
      $$('#memory-grid .mem-card').forEach(c => {
        if (!m.cards[Number(c.dataset.index)].matched) c.classList.remove('flipped');
        c.classList.remove('wrong');
      });
      m.open = [];
      m.lock = false;
    }, 750);
  }
}

function checkMemoryWin(m) {
  if (m.matched < 8 || m.done) return;
  m.done = true;
  clearInterval(m.timer);

  const reward = Math.max(30, 140 - m.moves * 5);
  const user = currentUser();
  const status = $('#memory-status');
  if (!user) return;

  user.coins += reward;
  user.totalWon += reward;
  user.stats = user.stats || {};
  if (!user.stats.memoryBest || m.moves < user.stats.memoryBest) user.stats.memoryBest = m.moves;
  user.stats.memoryWins = (user.stats.memoryWins || 0) + 1;

  logActivity(`${user.username} hoàn thành Memory Match trong ${m.moves} lượt, nhận thưởng ${fmt(reward)} coin.`);
  save();
  updateHeader();
  burstFx($('#memory-grid'), { count: 64, coinRatio: 0.55 });
  popCoins(reward, $('#coin-balance'));
  playSfx('memoryWin', 0.7);

  status.textContent = `🎉 Hoàn thành trong ${m.moves} lượt! Thưởng +${fmt(reward)} coin vào ví.`;
  status.className = 'game-message good';

  const winBanner = $('#memory-win-banner');
  if (winBanner) {
    const winText = $('#memory-win-text');
    if (winText) winText.textContent = `CHIẾN THẮNG! +${fmt(reward)} coin`;
    winBanner.hidden = false;
  }

  const board = $('.memory-board');
  if (board) {
    board.classList.add('board-win');
    setTimeout(() => board.classList.remove('board-win'), 2400);
  }
}

function bindMemory() {
  $('#memory-grid').addEventListener('click', onMemoryCardClick);
  $('#memory-restart').addEventListener('click', initMemory);
}

/* ============================================================
   GAME 3: High or Low
   ============================================================ */
const RANKS = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const SUITS = ['♠', '♥', '♦', '♣'];

let hlBet = 25;
let hlToken = 0;
const hl = { active: false, busy: false, deck: [], current: null, next: null, bet: 0, pot: 0, streak: 0 };

function buildDeck() {
  const deck = [];
  for (let s = 0; s < SUITS.length; s++) {
    for (let r = 2; r <= 14; r++) deck.push({ rank: r, suit: SUITS[s] });
  }
  return shuffle(deck);
}

function setHlStatus(text, cls) {
  const el = $('#hl-status');
  el.textContent = text;
  el.className = 'game-message' + (cls ? ' ' + cls : '');
}

function renderCardEl(el, card, faceDown) {
  el.classList.remove('red', 'black');
  if (!card || faceDown) {
    el.classList.add('face-down');
    el.innerHTML = '<span class="card-back-icon">✦</span>';
    return;
  }
  el.classList.remove('face-down');
  const isRed = card.suit === '♥' || card.suit === '♦';
  el.classList.add(isRed ? 'red' : 'black');
  const r = RANKS[card.rank];
  el.innerHTML = `<span class="corner tl">${r}<i>${card.suit}</i></span><span class="card-rank">${r}</span><span class="card-suit">${card.suit}</span><span class="corner br">${r}<i>${card.suit}</i></span>`;
}

function renderHighLow() {
  $$('#hl-bets .bet-btn').forEach(b => {
    b.classList.toggle('selected', Number(b.dataset.bet) === (hl.active ? hl.bet : hlBet));
    b.disabled = hl.active || hl.busy;
  });
  renderCardEl($('#hl-current'), hl.current, !hl.current);
  renderCardEl($('#hl-next'), hl.next, !hl.next || hl.busy);

  $('#hl-start').disabled = hl.active || hl.busy;
  $('#hl-higher').disabled = !hl.active || hl.busy;
  $('#hl-lower').disabled = !hl.active || hl.busy;
  $('#hl-cashout').disabled = !hl.active || hl.busy || hl.streak < 1;

  $('#hl-bet-display').textContent = hl.active ? fmt(hl.bet) : '0';
  $('#hl-streak').textContent = String(hl.streak);
  $('#hl-pot').textContent = hl.active ? fmt(hl.pot) : '0';

  const streakEl = $('#hl-streak');
  if (streakEl) {
    const streakCard = streakEl.closest('.hl-stat-card');
    if (streakCard) streakCard.classList.toggle('hot', hl.active && hl.streak > 0);
  }
}

function enterHighLow() {
  renderHighLow();
  if (!hl.active) setHlStatus('Chọn mức cược và bắt đầu ván mới.', '');
}

function startHighLow() {
  const user = currentUser();
  if (!user || hl.active || hl.busy) return;
  if (user.coins < hlBet) {
    setHlStatus('Không đủ coin cho mức cược này. Chọn mức thấp hơn hoặc nhờ admin cộng coin.', 'bad');
    return;
  }

  user.coins -= hlBet;
  hlToken++;
  if (!hl.deck || hl.deck.length < 12) hl.deck = buildDeck();

  hl.active = true;
  hl.busy = false;
  hl.bet = hlBet;
  hl.pot = hlBet;
  hl.streak = 0;
  hl.current = hl.deck.pop();
  hl.next = null;

  save();
  updateHeader();
  renderHighLow();
  flashCard($('#hl-current'), 'card-deal', 600);
  flashCard($('#hl-next'), 'card-deal', 600);
  playSfx('deal', 0.5);
  setHlStatus(`Đã cược ${fmt(hl.bet)} coin. Đoán lá tiếp theo: Higher (cao hơn) hay Lower (thấp hơn)?`, '');
}

function guessHL(dir) {
  if (!hl.active || hl.busy) return;
  hl.busy = true;
  const token = hlToken;

  let next;
  do {
    if (!hl.deck.length) hl.deck = buildDeck();
    next = hl.deck.pop();
  } while (next.rank === hl.current.rank); // lá bằng nhau: bốc lại, không tính thắng/thua

  hl.next = next;
  renderHighLow();

  setTimeout(() => {
    if (hlToken !== token || !hl.active) return;

    const correct = dir === 'higher' ? next.rank > hl.current.rank : next.rank < hl.current.rank;

    if (correct) {
      hl.pot += hl.bet;
      hl.streak++;
      hl.current = next;
      hl.next = null;
      hl.busy = false;
      renderHighLow();
      flashCard($('#hl-current'), 'card-win-pop', 650);
      burstFx($('#hl-current'), { count: 18, coinRatio: 0.45 });
      playSfx('correct', 0.55);
      popText('+' + fmt(hl.bet) + ' 🪙', $('#hl-current'));
      const potCard = $('.hl-stat-card.highlight');
      if (potCard) flashCard(potCard, 'pot-pop', 520);
      setHlStatus(`Chính xác! Chuỗi thắng ${hl.streak}. Có thể rút ${fmt(hl.pot)} coin hoặc đoán tiếp.`, 'good');
    } else {
      const user = currentUser();
      const lostBet = hl.bet;
      hl.active = false;
      hl.busy = false;
      hl.streak = 0;
      hl.pot = 0;
      // giữ hl.next để hiển thị lá bài thua
      renderHighLow();
      flashCard($('#hl-next'), 'card-lose', 750);
      popText('−' + fmt(lostBet) + ' 🪙', $('#hl-next'), 'bad');
      playSfx('wrong', 0.55);
      setHlStatus(`Sai rồi! Lá tiếp theo là ${RANKS[next.rank]}${next.suit}. Bạn mất ${fmt(lostBet)} coin tiền cược ván này.`, 'bad');
      if (user) {
        logActivity(`${user.username} thua High-Low ${fmt(lostBet)} coin (cược ${fmt(lostBet)}).`);
        save();
        updateHeader();
      }
    }
  }, 650);
}

function cashOutHL(silent) {
  if (!hl.active || hl.busy) return false;
  const user = currentUser();
  const payout = hl.pot;

  if (user) {
    user.coins += payout;
    user.totalWon += Math.max(0, payout - hl.bet);
    user.stats = user.stats || {};
    if (hl.streak > 0) {
      user.stats.hlBestStreak = Math.max(user.stats.hlBestStreak || 0, hl.streak);
      logActivity(`${user.username} rút ${fmt(payout)} coin sau chuỗi ${hl.streak} thắng High-Low (lãi ${fmt(payout - hl.bet)}).`);
    }
    save();
    updateHeader();
    if (!silent && hl.streak > 0) {
      burstFx($('#coin-balance'), { count: 40, coinRatio: 0.6 });
      popCoins(payout, $('#coin-balance'));
      playSfx('coins', 0.65);
    }
  }

  hl.active = false;
  hl.busy = false;
  hl.streak = 0;
  hl.pot = 0;
  hl.next = null;
  hlToken++;
  renderHighLow();

  if (!silent) setHlStatus(`Đã rút ${fmt(payout)} coin về ví. Chơi ván mới nào!`, 'good');
  return true;
}

function bindHighLow() {
  $('#hl-bets').addEventListener('click', e => {
    const btn = e.target.closest('.bet-btn');
    if (!btn || hl.active || hl.busy) return;
    hlBet = Number(btn.dataset.bet);
    renderHighLow();
    playSfx('click', 0.35);
  });
  $('#hl-start').addEventListener('click', startHighLow);
  $('#hl-higher').addEventListener('click', () => guessHL('higher'));
  $('#hl-lower').addEventListener('click', () => guessHL('lower'));
  $('#hl-cashout').addEventListener('click', () => cashOutHL(false));
}

/* ============================================================
   ADMIN
   ============================================================ */
function renderAdmin() {
  const users = [...state.users].sort((a, b) => a.createdAt - b.createdAt);
  const totalCoins = users.reduce((sum, u) => sum + u.coins, 0);

  $('#admin-total-users').textContent = String(users.length);
  $('#admin-total-coins').textContent = fmt(totalCoins);

  const body = $('#admin-users-body');
  body.innerHTML = '';
  users.forEach(u => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><b>${escapeHtml(u.username)}</b>${u.role === 'admin' ? '<span class="badge-inline">admin</span>' : ''}</td>
      <td>${fmt(u.coins)}</td>
      <td>${fmt(u.totalWon)}</td>
      <td class="muted">${new Date(u.createdAt).toLocaleDateString('vi-VN')}</td>
      <td>
        <span class="admin-actions">
          <input type="number" class="input adm-amount" min="1" step="10" value="500" aria-label="Số coin">
          <button class="btn btn-sm btn-green" data-admin-action="add" data-user="${escapeHtml(u.id)}" type="button">＋ Cộng</button>
          <button class="btn btn-sm btn-ghost" data-admin-action="sub" data-user="${escapeHtml(u.id)}" type="button">－ Trừ</button>
          <button class="btn btn-sm btn-ghost" data-admin-action="resetpw" data-user="${escapeHtml(u.id)}" type="button">Đặt lại MK</button>
          ${u.role !== 'admin' ? `<button class="btn btn-sm btn-danger" data-admin-action="delete" data-user="${escapeHtml(u.id)}" type="button">Xóa</button>` : ''}
        </span>
      </td>`;
    body.appendChild(tr);
  });

  renderActivity();
}

function renderActivity() {
  const list = $('#admin-activity');
  list.innerHTML = '';
  if (!state.activity.length) {
    list.innerHTML = '<li class="muted">Chưa có hoạt động nào.</li>';
    return;
  }
  state.activity.slice(0, 30).forEach(item => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="muted">${new Date(item.at).toLocaleString('vi-VN')}</span> — ${escapeHtml(item.text)}`;
    list.appendChild(li);
  });
}

function bindAdmin() {
  $('#admin-create-form').addEventListener('submit', e => {
    e.preventDefault();
    const uname = $('#admin-new-username').value.trim().toLowerCase();
    const pass = $('#admin-new-password').value;
    const coins = Math.max(0, Math.floor(Number($('#admin-new-coins').value) || 0));

    if (!/^[a-z0-9_]{3,16}$/.test(uname)) {
      alert('Tên đăng nhập cần 3–16 ký tự: a-z, 0-9 hoặc dấu _.');
      return;
    }
    if (pass.length < 4) {
      alert('Mật khẩu tối thiểu 4 ký tự.');
      return;
    }
    if (state.users.some(u => u.username === uname)) {
      alert('Tên đăng nhập đã tồn tại.');
      return;
    }

    state.users.push({
      id: uid(),
      username: uname,
      pass: hashPw(pass),
      role: 'player',
      coins,
      totalWon: 0,
      createdAt: Date.now(),
      stats: {}
    });
    logActivity(`Admin đã tạo tài khoản ${uname} với ${fmt(coins)} coin.`);
    save();

    e.target.reset();
    $('#admin-new-coins').value = '1000';
    renderAdmin();
    updateHeader();
    alert(`Đã tạo tài khoản "${uname}" với mật khẩu "${pass}".`);
  });

  $('#admin-users-body').addEventListener('click', e => {
    const btn = e.target.closest('[data-admin-action]');
    if (!btn) return;

    const action = btn.dataset.adminAction;
    const user = state.users.find(u => u.id === btn.dataset.user);
    if (!user) return;

    if (action === 'delete') {
      if (user.role === 'admin') return;
      if (!confirm(`Xóa người chơi "${user.username}"?`)) return;
      state.users = state.users.filter(u => u.id !== user.id);
      if (state.session === user.username) state.session = null;
      logActivity(`Admin đã xóa người chơi ${user.username}.`);
      save();
      renderAdmin();
      updateHeader();
      return;
    }

    if (action === 'resetpw') {
      user.pass = hashPw('123456');
      logActivity(`Admin đã đặt lại mật khẩu của ${user.username} thành 123456.`);
      save();
      renderAdmin();
      alert(`Mật khẩu của "${user.username}" đã đặt lại thành: 123456`);
      return;
    }

    const input = btn.closest('tr').querySelector('.adm-amount');
    const amount = Math.floor(Number(input.value));
    if (!amount || amount <= 0) {
      alert('Nhập số coin hợp lệ (số dương).');
      return;
    }

    if (action === 'add') {
      user.coins += amount;
      logActivity(`Admin cộng ${fmt(amount)} coin cho ${user.username}.`);
    } else if (action === 'sub') {
      user.coins = Math.max(0, user.coins - amount);
      logActivity(`Admin trừ ${fmt(amount)} coin của ${user.username}.`);
    }
    save();
    renderAdmin();
    updateHeader();
  });

  $('#admin-reset-all').addEventListener('click', () => {
    if (!confirm('Bạn chắc chắn muốn reset toàn bộ dữ liệu? Người chơi và lịch sử hoạt động sẽ bị xóa, các tài khoản demo sẽ được tạo lại.')) return;
    state = defaultState();
    state.session = 'admin';
    logActivity('Admin đã reset toàn bộ dữ liệu hệ thống.');
    save();
    renderAdmin();
    updateHeader();
    alert('Đã reset dữ liệu. Tài khoản demo: admin1, admin2, admin3, admin4, admin5 / 123456 (999.999 coin mỗi tài khoản). Tài khoản cũ: admin / admin123.');
  });
}

/* ============================================================
   Âm thanh: nhạc nền sảnh + hiệu ứng (file do chủ dự án cung cấp)
   ============================================================ */
const MUSIC_KEY = 'luckyArcade.music';
const AUDIO_FILES = {
  bgmLobby: 'audio/bgm-lobby.mp3',
  bgmSlots: 'audio/bgm-slots.mp3',
  bgmMemory: 'audio/bgm-memory.mp3',
  bgmHighLow: 'audio/bgm-highlow.mp3',
  click: 'audio/ui-click.mp3',
  spin: 'audio/slot-spin.mp3',
  reelStop: 'audio/reel-stop.mp3',
  winSmall: 'audio/win-small.mp3',
  winBig: 'audio/win-big.mp3',
  flip: 'audio/card-flip.mp3',
  match: 'audio/card-match.mp3',
  mismatch: 'audio/card-mismatch.mp3',
  memoryWin: 'audio/memory-win.mp3',
  deal: 'audio/card-deal.mp3',
  correct: 'audio/hl-correct.mp3',
  wrong: 'audio/hl-wrong.mp3',
  coins: 'audio/coins.mp3',
  bet: 'audio/bet-select.mp3'
};

const bgm = {
  tracks: {},
  audio: null,
  currentKey: null,
  playing: false,
  enabled: true,
  unlocked: false,
  blocked: false
};
let currentView = 'auth';
const sfxCache = {};
let slotSpinSound = null;

function preloadSfx() {
  Object.keys(AUDIO_FILES).forEach(key => {
    if (key.indexOf('bgm') === 0) return;
    try {
      const a = new Audio();
      a.preload = 'auto';
      a.src = AUDIO_FILES[key];
      sfxCache[key] = a;
    } catch (e) { /* bỏ qua */ }
  });
}

function playSfx(key, vol) {
  if (!bgm.enabled) return null;
  const base = sfxCache[key];
  if (!base) return null;
  try {
    const a = base.cloneNode();
    a.volume = Math.max(0, Math.min(1, vol !== undefined ? vol : 0.6));
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
    return a;
  } catch (e) {
    return null;
  }
}

function stopSound(a) {
  if (!a) return;
  try { a.pause(); a.currentTime = 0; } catch (e) { /* bỏ qua */ }
}

const MUSIC_VOLUME = 0.42;
const MUSIC_BY_VIEW = {
  auth: 'bgmLobby',
  lobby: 'bgmLobby',
  slots: 'bgmSlots',
  memory: 'bgmMemory',
  highlow: 'bgmHighLow'
};
const fadeTimers = new WeakMap();

function fadeAudio(a, to, ms, done) {
  if (!a) return;
  const prev = fadeTimers.get(a);
  if (prev) clearInterval(prev);
  const from = a.volume;
  const start = performance.now();
  const timer = setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / ms);
    try { a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); } catch (e) { /* bỏ qua */ }
    if (k >= 1) {
      clearInterval(timer);
      fadeTimers.delete(a);
      if (done) done();
    }
  }, 30);
  fadeTimers.set(a, timer);
}

function ensureTrack(key) {
  if (bgm.tracks[key]) return bgm.tracks[key];
  const src = AUDIO_FILES[key];
  if (!src) return null;
  try {
    const a = new Audio(src);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    bgm.tracks[key] = a;
    return a;
  } catch (e) {
    return null;
  }
}

function showAudioHint() {
  const el = $('#audio-hint');
  if (el) el.hidden = false;
}

function hideAudioHint() {
  const el = $('#audio-hint');
  if (el) el.hidden = true;
}

function startMusic(key) {
  if (!bgm.enabled || !key) return;
  if (bgm.playing && bgm.currentKey === key && bgm.audio && !bgm.audio.paused) return;
  const a = ensureTrack(key);
  if (!a) return;

  if (bgm.audio && bgm.audio !== a) {
    const old = bgm.audio;
    fadeAudio(old, 0, 280, () => {
      try { old.pause(); old.currentTime = 0; } catch (e) { /* bỏ qua */ }
    });
  }

  bgm.audio = a;
  bgm.currentKey = key;
  bgm.playing = true;
  try {
    a.volume = 0;
    const p = a.play();
    const ok = () => {
      if (!bgm.playing || !bgm.enabled || bgm.currentKey !== key) {
        if (bgm.currentKey !== key) { try { a.pause(); } catch (e) { /* bỏ qua */ } }
        return;
      }
      bgm.blocked = false;
      hideAudioHint();
      fadeAudio(a, MUSIC_VOLUME, 450);
      updateMusicButton();
    };
    if (p && p.then) {
      p.then(ok).catch(() => {
        if (bgm.currentKey === key) {
          bgm.playing = false;
          bgm.blocked = true;
          updateMusicButton();
          showAudioHint();
        }
      });
    } else {
      ok();
    }
  } catch (e) {
    bgm.playing = false;
    bgm.blocked = true;
    updateMusicButton();
    showAudioHint();
  }
}

function stopMusic() {
  if (!bgm.playing && !bgm.audio) return;
  bgm.playing = false;
  const a = bgm.audio;
  if (!a) return;
  fadeAudio(a, 0, 300, () => {
    if (!bgm.playing) { try { a.pause(); } catch (e) { /* bỏ qua */ } }
  });
}

function updateMusicButton() {
  const btn = $('#music-btn');
  if (!btn) return;
  btn.classList.toggle('off', !bgm.enabled);
  btn.classList.toggle('playing', bgm.playing);
  btn.setAttribute('aria-pressed', bgm.enabled ? 'true' : 'false');
  btn.textContent = bgm.enabled ? '🎵' : '🔇';
  btn.title = bgm.enabled ? 'Tắt âm thanh' : 'Bật âm thanh';
}

function syncMusic() {
  const key = MUSIC_BY_VIEW[currentView] || null;
  const should = bgm.enabled && !!key && !document.hidden;
  if (should) startMusic(key);
  else stopMusic();
  updateMusicButton();
  if (!should || (bgm.playing && !bgm.blocked)) hideAudioHint();
  else if (bgm.enabled && (bgm.blocked || !bgm.unlocked)) showAudioHint();
}

function unlockAudio() {
  if (bgm.unlocked && !bgm.blocked) return;
  bgm.unlocked = true;
  if (bgm.enabled) {
    syncMusic();
    if (!bgm.playing) showAudioHint();
  }
}

function bindMusic() {
  preloadSfx();
  const btn = $('#music-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      bgm.enabled = !bgm.enabled;
      try { localStorage.setItem(MUSIC_KEY, bgm.enabled ? 'on' : 'off'); } catch (e) { /* bỏ qua */ }
      bgm.unlocked = true;
      if (bgm.enabled) {
        syncMusic();
        playSfx('click', 0.4);
      } else {
        stopSound(slotSpinSound);
        slotSpinSound = null;
        syncMusic();
      }
    });
  }
  document.addEventListener('pointerdown', unlockAudio);
  document.addEventListener('keydown', unlockAudio);
  document.addEventListener('visibilitychange', syncMusic);
}

/* ============================================================
   AUTH & INIT
   ============================================================ */
function bindAuth() {
  $$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      $$('.auth-form').forEach(f => f.classList.toggle('active', f.id === btn.dataset.tab + '-form'));
    });
  });

  $('#login-form').addEventListener('submit', e => {
    e.preventDefault();
    const uname = $('#login-username').value.trim().toLowerCase();
    const pass = $('#login-password').value;
    const err = $('#login-error');
    const user = state.users.find(u => u.username === uname);

    if (!user || user.pass !== hashPw(pass)) {
      err.textContent = 'Sai tên đăng nhập hoặc mật khẩu.';
      return;
    }
    err.textContent = '';
    state.session = user.username;
    save();
    $('#login-password').value = '';
    showView('lobby');
  });

  $('#register-form').addEventListener('submit', e => {
    e.preventDefault();
    const uname = $('#register-username').value.trim().toLowerCase();
    const pass = $('#register-password').value;
    const err = $('#register-error');

    if (!/^[a-z0-9_]{3,16}$/.test(uname)) {
      err.textContent = 'Tên đăng nhập cần 3–16 ký tự: a-z, 0-9 hoặc dấu _. Không dùng dấu cách/tiếng Việt.';
      return;
    }
    if (pass.length < 4) {
      err.textContent = 'Mật khẩu tối thiểu 4 ký tự.';
      return;
    }
    if (state.users.some(u => u.username === uname)) {
      err.textContent = 'Tên đăng nhập đã tồn tại.';
      return;
    }

    err.textContent = '';
    state.users.push({
      id: uid(),
      username: uname,
      pass: hashPw(pass),
      role: 'player',
      coins: 1000,
      totalWon: 0,
      createdAt: Date.now(),
      stats: {}
    });
    state.session = uname;
    logActivity(`Người chơi mới ${uname} đăng ký tài khoản.`);
    save();
    $('#register-form').reset();
    showView('lobby');
  });
}

function bindNav() {
  $('#logout-btn').addEventListener('click', () => {
    if (hl.active && !hl.busy) cashOutHL(true);
    hl.active = false;
    hl.busy = false;
    hl.streak = 0;
    hl.pot = 0;
    hl.next = null;
    hlToken++;
    state.session = null;
    save();
    showView('auth');
  });

  $('#nav-lobby').addEventListener('click', goLobby);
  $('#nav-admin').addEventListener('click', goAdmin);
  $('#brand-home').addEventListener('click', goLobby);

  $$('.game-card').forEach(card => {
    card.addEventListener('click', () => showView(card.dataset.game));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showView(card.dataset.game);
      }
    });
  });

  $$('[data-back]').forEach(btn => btn.addEventListener('click', goLobby));
}

function init() {
  state = loadState();
  if (!Array.isArray(state.activity)) state.activity = [];
  let addedDemoAdmins = false;
  DEMO_ADMIN_USERNAMES.forEach(username => {
    if (!state.users.some(user => user.username === username)) {
      state.users.push(createDemoAdmin(username));
      addedDemoAdmins = true;
    }
  });
  if (!state.users.some(u => u.role === 'admin')) {
    const admin = defaultState().users[0];
    admin.pass = hashPw('admin123');
    state.users.unshift(admin);
  }
  if (addedDemoAdmins) save();
  if (state.session && !state.users.some(u => u.username === state.session)) {
    state.session = null;
  }

  try { bgm.enabled = localStorage.getItem(MUSIC_KEY) !== 'off'; } catch (e) { /* bỏ qua */ }
  initFx();
  bindMusic();
  bindAuth();
  bindNav();
  bindLobby();
  bindSlots();
  bindMemory();
  bindHighLow();
  bindAdmin();
  setInterval(renderPromo, 1000);

  if (currentUser()) showView('lobby');
  else showView('auth');
}

init();
