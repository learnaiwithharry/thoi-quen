/* Thói quen & Ghi chép — toàn bộ logic app (không cần máy chủ, dữ liệu nằm trên máy) */
'use strict';
(function () {
  const KEY = 'thoiquen.v1';
  const APP_VERSION = '1.4.0';
  // NHẬP LẠI DỮ LIỆU CŨ: cho chọn ngày bắt đầu thói quen và đánh dấu bù từ ngày này đến hôm nay.
  // Khi nhập xong, đổi thành null để khóa: thói quen mới chỉ bắt đầu từ hôm nay.
  const BACKFILL_FROM = null; // đã khóa ngày 18/12/2026 sau khi nhập xong dữ liệu cũ
  const STATS_FROM = '2026-11-01'; // Thống kê và lưới tháng bắt đầu từ ngày này
  const READ_GOAL = 20; // số trang mỗi ngày để tính là đạt (ô lên màu xanh)
  const POMO_WORK = 25 * 60, POMO_BREAK = 5 * 60; // giây
  const BAR_TABS = ['home', 'habits', 'reading', 'pomodoro', 'notes']; // 5 nút ở thanh dưới
  const EDIT_DAYS = 3; // chỉ đánh dấu/bỏ đánh dấu được hôm nay và 2 ngày trước
  const LONG_PRESS_MS = 320;
  const CHALLENGE_LEN = 100;
  const MILESTONES = [3, 7, 14, 21, 30, 50, 66, 100, 150, 200, 365, 500, 1000];

  const CATS = [
    { id: 'tasks', name: 'Công việc', en: 'Tasks', icon: 'cTasks' },
    { id: 'choices', name: 'Lựa chọn', en: 'Choices', icon: 'cChoices' },
    { id: 'ideas', name: 'Ý tưởng', en: 'Ideas', icon: 'cIdeas' },
    { id: 'release', name: 'Gạt bỏ', en: 'Release', icon: 'cRelease' },
  ];
  const CAT_IDS = CATS.map(c => c.id);
  const EMOJIS = ['✅', '💧', '📖', '🏃', '🧘', '💪', '🥗', '😴', '✍️', '🎯', '🌱', '🙏', '🧹', '💰', '🎸', '🗣️',
    '🚭', '🍬', '📱', '🍺', '☕', '🍟', '🎮', '🛒'];
  const SUGGEST = [
    { name: 'Uống đủ 2 lít nước', emoji: '💧', type: 'build' },
    { name: 'Đọc sách 20 phút', emoji: '📖', type: 'build' },
    { name: 'Vận động 30 phút', emoji: '🏃', type: 'build' },
    { name: 'Ngủ trước 23h', emoji: '😴', type: 'build' },
    { name: 'Không lướt điện thoại trước khi ngủ', emoji: '📱', type: 'quit' },
    { name: 'Bỏ đồ ngọt', emoji: '🍬', type: 'quit' },
  ];
  const WD_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']; // bắt đầu từ thứ Hai
  const WD_LONG = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']; // theo getDay()

  const ICONS = {
    tick: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    chevL: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    chevR: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.4-4.6.2 1.4.9 2.4 1.9 2.8C11 9 11 6 12 3z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    house: '<svg viewBox="0 0 24 24"><path d="M3.5 11L12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/></svg>',
    timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M9.5 3h5M18.5 6.5l1.5-1.5"/></svg>',
    play: '<svg viewBox="0 0 24 24" class="solid"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" class="solid"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
    cTasks: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 12.5l3 3 5-6"/></svg>',
    cChoices: '<svg viewBox="0 0 24 24"><path d="M12 21v-8M12 13L6.5 6.5M12 13l5.5-6.5M6 6v4.5M6 6h4.5M18 6v4.5M18 6h-4.5"/></svg>',
    cIdeas: '<svg viewBox="0 0 24 24"><path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.1V16h5v-.1c0-.8.4-1.5 1.1-2.1A6 6 0 0 0 12 3z"/></svg>',
    cRelease: '<svg viewBox="0 0 24 24"><path d="M3.5 19h17M5.5 19a6.5 6.5 0 0 1 13 0M12 12.5V5M9.5 7.5L12 5l2.5 2.5"/></svg>',
  };

  /* ================= Ngày tháng ================= */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const isYmd = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function today() { return ymd(new Date()); }
  function minStart() { const t = today(); return BACKFILL_FROM && BACKFILL_FROM < t ? BACKFILL_FROM : t; }
  function clampStart(v) { const t = today(), m = minStart(); return !isYmd(v) ? t : v < m ? m : v > t ? t : v; }
  function diffDays(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); } // b - a
  function weekStart(s) { const d = parseYmd(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); }
  function dm(s) { const d = parseYmd(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); }
  function weekdayLong(s) { return WD_LONG[parseYmd(s).getDay()]; }
  function dateLabel(s) {
    const t = today();
    if (s === t) return 'Hôm nay';
    if (s === addDays(t, 1)) return 'Ngày mai';
    if (s === addDays(t, -1)) return 'Hôm qua';
    return dm(s);
  }

  /* ================= Tính chuỗi ngày ================= */
  // Chuỗi hiện tại: số ngày liên tiếp đã đánh dấu tính tới hôm nay.
  // Nếu hôm nay chưa đánh dấu thì chuỗi vẫn còn (tính tới hôm qua) cho tới hết ngày.
  function currentStreak(log, t) {
    t = t || today();
    let d = log[t] ? t : addDays(t, -1);
    let n = 0;
    while (log[d]) { n++; d = addDays(d, -1); }
    return n;
  }
  function longestStreak(log, t) {
    t = t || today();
    const days = Object.keys(log).filter(k => log[k] && k <= t).sort();
    let best = 0, run = 0, prev = null;
    for (const d of days) {
      run = prev && diffDays(prev, d) === 1 ? run + 1 : 1;
      if (run > best) best = run;
      prev = d;
    }
    return best;
  }
  function countIn(log, from, to) { // đếm ngày đã đánh dấu trong [from, to]
    let n = 0;
    for (const k in log) if (log[k] && k >= from && k <= to) n++;
    return n;
  }
  function habitStart(h) {
    const logged = Object.keys(h.log).filter(k => h.log[k]).sort()[0];
    return logged && logged < h.createdAt ? logged : h.createdAt;
  }
  function allTimeStats(h, t) {
    t = t || today();
    const start = habitStart(h);
    const span = Math.max(1, diffDays(start, t) + 1);
    const total = countIn(h.log, start, t);
    return { current: currentStreak(h.log, t), longest: longestStreak(h.log, t), total, span, rate: Math.round((total / span) * 100), start };
  }
  // Thử thách 100 ngày: ngày thứ mấy, đã làm, đã lỡ (không tính hôm nay vì hôm nay chưa hết)
  function challengeInfo(h, t) {
    t = t || today();
    const c = h.challenge;
    if (!c) return null;
    const len = c.length || CHALLENGE_LEN;
    const dayNum = diffDays(c.start, t) + 1;
    let done = 0, missed = 0;
    for (let i = 0; i < len; i++) {
      const d = addDays(c.start, i);
      if (d > t) break;
      if (h.log[d]) done++;
      else if (d < t) missed++;
    }
    const finished = dayNum > len;
    return { len, dayNum: Math.min(Math.max(dayNum, 0), len), rawDay: dayNum, done, missed, finished, pct: Math.round((done / len) * 100), start: c.start };
  }

  /* ================= Dữ liệu ================= */
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function blank() {
    return {
      version: 1, habits: [], notes: [], journal: {}, evening: {}, reading: {}, pomodoro: {},
      settings: { remindHour: 21, hideDone: false, lastBackup: null, lastAuto: null },
    };
  }
  function cleanLog(log) {
    const out = {};
    if (log && typeof log === 'object') for (const k in log) if (isYmd(k) && log[k]) out[k] = true;
    return out;
  }
  function normalize(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.habits) || !Array.isArray(d.notes)) {
      throw new Error('File không đúng định dạng sao lưu của app.');
    }
    const t = today();
    const out = blank();
    out.habits = d.habits.filter(h => h && typeof h.name === 'string').map((h, i) => ({
      id: String(h.id || uid()),
      name: h.name.slice(0, 80),
      emoji: String(h.emoji || '✅').slice(0, 8),
      type: h.type === 'quit' ? 'quit' : 'build',
      createdAt: isYmd(h.createdAt) ? h.createdAt : t,
      log: cleanLog(h.log),
      challenge: h.challenge && isYmd(h.challenge.start) ? { start: h.challenge.start, length: Number(h.challenge.length) || CHALLENGE_LEN } : null,
      order: Number.isFinite(h.order) ? h.order : i,
    }));
    out.notes = d.notes.filter(n => n && typeof n.text === 'string').map((n, i) => ({
      id: String(n.id || uid()),
      text: n.text.slice(0, 4000),
      cat: CAT_IDS.includes(n.cat) ? n.cat : 'tasks',
      done: !!n.done,
      createdAt: isYmd(n.createdAt) ? n.createdAt : t,
      forDate: isYmd(n.forDate) ? n.forDate : null,
      order: Number.isFinite(n.order) ? n.order : i,
    }));
    if (d.journal && typeof d.journal === 'object') for (const k in d.journal) if (isYmd(k) && typeof d.journal[k] === 'string') out.journal[k] = d.journal[k].slice(0, 10000);
    if (d.evening && typeof d.evening === 'object') for (const k in d.evening) if (isYmd(k) && d.evening[k]) out.evening[k] = true;
    const s = d.settings || {};
    const h = Number(s.remindHour);
    out.settings.remindHour = Number.isInteger(h) && h >= 0 && h <= 23 ? h : 21;
    out.settings.hideDone = !!s.hideDone;
    out.settings.lastBackup = typeof s.lastBackup === 'string' ? s.lastBackup : null;
    out.settings.lastAuto = isYmd(s.lastAuto) ? s.lastAuto : null;
    for (const f of ['reading', 'pomodoro']) {
      if (d[f] && typeof d[f] === 'object') for (const k in d[f]) {
        const v = Math.round(Number(d[f][k]));
        if (isYmd(k) && Number.isFinite(v) && v >= 0 && v <= 5000) out[f][k] = v;
      }
    }
    return out;
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? normalize(JSON.parse(raw)) : blank();
    } catch (e) {
      console.warn('Không đọc được dữ liệu, bắt đầu mới', e);
      return blank();
    }
  }
  let data = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { toast('Không lưu được dữ liệu. Bộ nhớ có thể đã đầy.'); }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* ================= Trạng thái giao diện ================= */
  const ui = { tab: 'home', openHabit: null, expanded: null, renderedDay: today() };
  let sheetCtx = null;

  const $ = s => document.querySelector(s);
  const view = $('#view');
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ================= Thông báo nhỏ ================= */
  let toastTimer = null;
  function toast(msg, actionLabel, actionFn, ms) {
    const el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button type="button">' + esc(actionLabel) + '</button>' : '');
    if (actionLabel) el.querySelector('button').onclick = () => { el.classList.remove('show'); actionFn(); };
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms || (actionLabel ? 5000 : 2600));
  }

  /* ================= Khung chung ================= */
  function setHeader(title, subtitle, actionsHtml) {
    $('#title').textContent = title;
    $('#subtitle').textContent = subtitle || '';
    $('#top-actions').innerHTML = actionsHtml || '';
  }
  function eveningDue() {
    return new Date().getHours() >= data.settings.remindHour && !data.evening[today()];
  }
  function renderTabs() {
    const tabs = [
      ['home', 'house', 'Trang chủ'],
      ['habits', 'flame', 'Thói quen'],
      ['reading', 'book', 'Đọc sách'],
      ['pomodoro', 'timer', 'Pomodoro'],
      ['notes', 'grid', 'Ghi chép'],
    ];
    $('#tabs').innerHTML = tabs.map(([id, ic, label]) =>
      `<button type="button" data-act="tab" data-tab="${id}" class="${ui.tab === id ? 'on' : ''} ${id === 'home' && eveningDue() ? 'dot' : ''}">${ICONS[ic]}<span>${label}</span></button>`
    ).join('');
  }
  function render() {
    ui.renderedDay = today();
    view.classList.toggle('fixed', ui.tab === 'notes' || ui.tab === 'stats');
    if (ui.tab === 'home') renderHome();
    else if (ui.tab === 'habits') renderHabits();
    else if (ui.tab === 'reading') renderReading();
    else if (ui.tab === 'pomodoro') renderPomo();
    else if (ui.tab === 'stats') renderStats();
    else if (ui.tab === 'notes') renderNotes();
    else if (ui.tab === 'evening') renderEvening();
    else renderSettings();
    if (!BAR_TABS.includes(ui.tab)) {
      $('#top-actions').insertAdjacentHTML('afterbegin', `<button class="icon-btn soft" type="button" data-act="tab" data-tab="home" aria-label="Về Trang chủ">${ICONS.house}</button>`);
    }
    renderTabs();
  }

  /* ================= Trang chủ ================= */
  function renderHome() {
    const t = today();
    const hs = data.habits;
    const doneToday = hs.filter(h => h.log[t]).length;
    setHeader('Trang chủ', `${weekdayLong(t)}, ${dm(t)}/${parseYmd(t).getFullYear()}`, '');
    let html = '';
    if (eveningDue()) html += `<button class="banner" type="button" data-act="tab" data-tab="evening">🌙 Đã ${data.settings.remindHour}:00. Ghi lại hôm nay và lên kế hoạch ngày mai</button>`;
    const planned = data.notes.filter(n => !n.done && n.forDate && n.forDate <= t).length;
    if (planned) html += `<button class="banner" type="button" data-act="goto-notes">📋 Có ${planned} việc đã lên kế hoạch cho hôm nay</button>`;
    if (backupDue()) html += `<button class="banner soft" type="button" data-act="tab" data-tab="settings">💾 Đã lâu chưa sao lưu. Chạm để lưu một file dự phòng.</button>`;
    const pages = data.reading[t];
    const rs = readStreakAt(t);
    const p = pomoState();
    const openNotes = data.notes.filter(n => !n.done).length;
    const tiles = [
      ['habits', 'flame', 'Thói quen', hs.length ? `${doneToday}/${hs.length} xong hôm nay` : 'Chưa có thói quen'],
      ['reading', 'book', 'Đọc sách', (pages !== undefined ? `${pages} trang hôm nay` : 'Chưa nhập hôm nay') + (rs ? ` · 🔥 ${rs}` : '')],
      ['pomodoro', 'timer', 'Pomodoro', p.running ? `Đang chạy · ${fmtTime(pomoRemaining())}` : `${data.pomodoro[t] || 0} phiên hôm nay`],
      ['notes', 'grid', 'Ghi chép', `${openNotes} mục chưa xong`],
      ['stats', 'chart', 'Thống kê', 'Bảng ngày × thói quen'],
      ['evening', 'moon', 'Cuối ngày', data.evening[t] ? 'Đã xong hôm nay' : eveningDue() ? 'Đến giờ rồi' : `Nhắc lúc ${data.settings.remindHour}:00`],
      ['settings', 'gear', 'Cài đặt', 'Sao lưu, lời nhắc, cập nhật'],
    ];
    html += `<div class="tiles">${tiles.map(([id, ic, name, sub]) =>
      `<button type="button" class="tile t-${id}" data-act="tab" data-tab="${id}">${ICONS[ic]}<b>${name}</b><span>${esc(sub)}</span></button>`).join('')}</div>`;
    view.innerHTML = html;
  }

  /* ================= Đọc sách ================= */
  const readOk = d => (data.reading[d] || 0) >= READ_GOAL;
  function readStart() { const k = Object.keys(data.reading).sort()[0]; const t = today(); return k && k < t ? k : t; }
  // Chuỗi ngày đạt liên tiếp tính tới ngày `end` (hôm nay chưa đạt thì chuỗi vẫn giữ, tính tới hôm qua)
  function readStreakAt(end) {
    let d = end === today() && !readOk(end) ? addDays(end, -1) : end;
    let n = 0;
    while (readOk(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function readLongestUpTo(end) {
    const days = Object.keys(data.reading).filter(k => k <= end && readOk(k)).sort();
    let best = 0, run = 0, prev = null;
    for (const d of days) { run = prev && diffDays(prev, d) === 1 ? run + 1 : 1; if (run > best) best = run; prev = d; }
    return best;
  }
  function readMonthStats(y, m, t) {
    const first = ymd(new Date(y, m, 1)), last = ymd(new Date(y, m + 1, 0));
    const from = first > readStart() ? first : readStart();
    let to = last < t ? last : t;
    if (to === t && data.reading[t] === undefined) to = addDays(t, -1); // hôm nay chưa nhập thì chưa tính
    let ok = 0, total = 0, pages = 0;
    for (let d = from; d <= to; d = addDays(d, 1)) { total++; if (readOk(d)) ok++; }
    for (const k in data.reading) if (k >= first && k <= last) pages += data.reading[k];
    const end = last < t ? last : t;
    return { ok, total, pages, streak: readStreakAt(end), longest: readLongestUpTo(end), current: end === t };
  }
  function renderReading() {
    const t = today();
    setHeader('Đọc sách', `Mục tiêu ${READ_GOAL} trang mỗi ngày · sửa được ${EDIT_DAYS} ngày gần nhất`, '');
    const f = parseYmd(readStart()), end = parseYmd(t);
    let y = f.getFullYear(), m = f.getMonth(), html = '';
    while (y < end.getFullYear() || (y === end.getFullYear() && m <= end.getMonth())) {
      html += readMonth(y, m, t);
      if (++m > 11) { m = 0; y++; }
    }
    const v = data.reading[t];
    html += `<div class="card rtoday"><b>Hôm nay ${weekdayLong(t)}, ${dm(t)} đọc được bao nhiêu trang?</b>
      <div class="addrow"><input id="rd-today" type="number" inputmode="numeric" min="0" max="5000" placeholder="Số trang" value="${v === undefined ? '' : v}">
      <button type="button" class="btn primary" data-act="read-save" data-date="${t}" data-input="rd-today">Lưu</button></div>
      <div class="catpick">${[0, 10, 15, 20, 25, 30, 50].map(n => `<button type="button" data-act="read-chip" data-input="rd-today" data-v="${n}">${n}</button>`).join('')}</div></div>`;
    view.innerHTML = html;
    view.scrollTop = view.scrollHeight;
  }
  function readMonth(y, m, t) {
    const days = new Date(y, m + 1, 0).getDate();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    let cells = WD_SHORT.map(w => `<i class="wd">${w}</i>`).join('');
    for (let i = 0; i < lead; i++) cells += '<i class="blank"></i>';
    for (let day = 1; day <= days; day++) {
      const d = ymd(new Date(y, m, day));
      const v = data.reading[d];
      const cls = `rcell ${v !== undefined && v >= READ_GOAL ? 'ok' : ''} ${d > t ? 'off' : ''} ${d === t ? 'today' : ''}`;
      const inner = `<small>${day}</small><b>${v === undefined ? '' : v}</b>`;
      cells += d <= t && d >= editFrom(t)
        ? `<button type="button" class="${cls} edit" data-act="read-open" data-date="${d}" aria-label="${dm(d)}: ${v === undefined ? 'chưa nhập' : v + ' trang'}">${inner}</button>`
        : `<span class="${cls}">${inner}</span>`;
    }
    const s = readMonthStats(y, m, t);
    return `<section class="rmonth"><div class="mhead"><b>Tháng ${m + 1}/${y}</b></div><div class="rgrid">${cells}</div></section>
      <div class="rsum">
        <div><b>${s.ok}/${s.total}</b><span>ngày đạt</span></div>
        <div><b>${s.streak}</b><span>${s.current ? 'chuỗi hiện tại' : 'chuỗi cuối tháng'}</span></div>
        <div><b>${s.longest}</b><span>dài nhất từng đạt</span></div>
        <div><b>${s.pages}</b><span>trang trong tháng</span></div>
      </div>`;
  }
  function saveReading(d, raw) {
    const t = today();
    if (!isYmd(d) || d > t || d < editFrom(t)) { toast(`Chỉ nhập được trong ${EDIT_DAYS} ngày gần nhất`); return false; }
    const str = String(raw).trim();
    if (str === '') { delete data.reading[d]; save(); render(); return true; }
    const v = Math.round(Number(str));
    if (!Number.isFinite(v) || v < 0 || v > 5000) { toast('Hãy nhập số trang từ 0 đến 5000'); return false; }
    data.reading[d] = v;
    save();
    if (v >= READ_GOAL && d === t) { const sk = readStreakAt(t); toast(sk > 1 ? `📗 Đạt! ${sk} ngày liên tiếp` : '📗 Đạt mục tiêu hôm nay'); }
    else toast('Đã lưu');
    render();
    return true;
  }
  function openReadSheet(d) {
    const v = data.reading[d];
    sheetCtx = { kind: 'read', date: d };
    openSheet(`<h2>Đọc sách ${weekdayLong(d)}, ${dm(d)}</h2>
      <label class="lbl" for="rd-sheet">Số trang đã đọc</label>
      <input class="field" id="rd-sheet" type="number" inputmode="numeric" min="0" max="5000" value="${v === undefined ? '' : v}" placeholder="VD: 20">
      <div class="catpick">${[0, 10, 15, 20, 25, 30, 50].map(n => `<button type="button" data-act="read-chip" data-input="rd-sheet" data-v="${n}">${n}</button>`).join('')}</div>
      <p class="hint">Từ ${READ_GOAL} trang trở lên thì ngày này lên màu xanh.</p>
      <div class="sheet-actions">${v !== undefined ? '<button class="btn danger" type="button" data-act="read-clear">Xóa</button>' : ''}<span class="sp"></span>
        <button class="btn" type="button" data-act="close-sheet">Hủy</button>
        <button class="btn primary" type="button" data-act="read-save" data-date="${d}" data-input="rd-sheet">Lưu</button></div>`);
    $('#rd-sheet').focus();
  }

  /* ================= Pomodoro ================= */
  const POMO_KEY = 'thoiquen.pomo';
  let pomo = (() => {
    try { const p = JSON.parse(localStorage.getItem(POMO_KEY)); if (p && (p.phase === 'work' || p.phase === 'break')) return p; } catch (e) { /* bỏ qua */ }
    return { phase: 'work', running: false, endAt: null, remaining: POMO_WORK };
  })();
  const pomoState = () => pomo;
  const phaseLen = ph => (ph === 'work' ? POMO_WORK : POMO_BREAK);
  function savePomo() { try { localStorage.setItem(POMO_KEY, JSON.stringify(pomo)); } catch (e) { /* bỏ qua */ } }
  function pomoRemaining() { return pomo.running ? Math.max(0, (pomo.endAt - Date.now()) / 1000) : pomo.remaining; }
  function fmtTime(sec) { sec = Math.ceil(sec); return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }
  let actx = null, wakeLock = null;
  function audio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }
  function beep() { // "tít tít" nhẹ
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + 0.02;
    for (const off of [0, 0.32, 1.1, 1.42]) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t0 + off);
      g.gain.exponentialRampToValueAtTime(0.22, t0 + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.2);
      o.connect(g); g.connect(a.destination);
      o.start(t0 + off); o.stop(t0 + off + 0.22);
    }
  }
  function keepAwake(on) {
    if (on && 'wakeLock' in navigator && !wakeLock) navigator.wakeLock.request('screen').then(l => { wakeLock = l; l.addEventListener('release', () => { wakeLock = null; }); }).catch(() => {});
    if (!on && wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  }
  function pomoToggle() {
    audio(); // mở khóa âm thanh trên iPhone (cần một lần chạm)
    if (pomo.running) { pomo.remaining = pomoRemaining(); pomo.running = false; pomo.endAt = null; keepAwake(false); }
    else { pomo.running = true; pomo.endAt = Date.now() + pomo.remaining * 1000; keepAwake(true); }
    savePomo(); updatePomo();
  }
  function pomoReset() { pomo = { phase: 'work', running: false, endAt: null, remaining: POMO_WORK }; keepAwake(false); savePomo(); updatePomo(); }
  function pomoNext(running, startAt) {
    if (pomo.phase === 'work') { const d = today(); data.pomodoro[d] = (data.pomodoro[d] || 0) + 1; save(); }
    pomo.phase = pomo.phase === 'work' ? 'break' : 'work';
    pomo.running = running;
    pomo.remaining = phaseLen(pomo.phase);
    pomo.endAt = running ? startAt + pomo.remaining * 1000 : null;
    savePomo();
  }
  function pomoTick() {
    if (pomo.running && Date.now() >= pomo.endAt) {
      const late = Date.now() - pomo.endAt;
      const wasWork = pomo.phase === 'work';
      if (late < 60000) { // đang mở app: kêu và chuyển ngay sang chặng tiếp theo
        pomoNext(true, pomo.endAt);
        beep();
        toast(wasWork ? '☕ Hết 25 phút. Nghỉ 5 phút nhé.' : '🍅 Hết giờ nghỉ. Vào phiên tập trung mới.');
      } else { // app bị đóng lúc hết giờ: dừng lại chờ bạn bấm tiếp
        pomoNext(false);
        keepAwake(false);
        toast(wasWork ? 'Phiên 25 phút đã xong khi app đóng. Bấm ▶ để nghỉ 5 phút.' : 'Giờ nghỉ đã hết khi app đóng. Bấm ▶ để bắt đầu phiên mới.', null, null, 5000);
      }
      if (ui.tab === 'pomodoro') renderPomo(); else if (ui.tab === 'home') render();
    }
    if (ui.tab === 'pomodoro') updatePomo();
  }
  const RING_C = 2 * Math.PI * 90;
  function renderPomo() {
    setHeader('Pomodoro', '25 phút tập trung · 5 phút nghỉ', '');
    view.innerHTML = `<div class="pomo">
      <div class="pphase" id="p-phase"></div>
      <div class="pring">
        <svg viewBox="0 0 200 200" aria-hidden="true"><circle class="ptrack" cx="100" cy="100" r="90"/><circle class="pbar" id="p-bar" cx="100" cy="100" r="90" stroke-dasharray="${RING_C.toFixed(2)}"/></svg>
        <div class="pcenter"><div class="ptime" id="p-time"></div>
          <button type="button" class="pplay" id="p-play" data-act="pomo-toggle"></button></div>
      </div>
      <div class="rowbtns pctrl"><button type="button" class="btn small" data-act="pomo-reset">↺ Làm lại</button>
        <button type="button" class="btn small" data-act="pomo-skip">Chuyển chặng ⏭</button></div>
      <div class="pcount" id="p-count"></div>
      <p class="hint" style="text-align:center">Tiếng báo chỉ kêu khi app đang mở trên màn hình. Nếu iPhone đang gạt chế độ im lặng thì có thể không nghe thấy.</p>
    </div>`;
    updatePomo();
  }
  function updatePomo() {
    const bar = $('#p-bar');
    if (!bar) return;
    const rem = pomoRemaining(), len = phaseLen(pomo.phase);
    bar.style.strokeDashoffset = (RING_C * (1 - rem / len)).toFixed(2);
    bar.classList.toggle('brk', pomo.phase === 'break');
    $('#p-time').textContent = fmtTime(rem);
    $('#p-phase').textContent = pomo.phase === 'work' ? '🍅 Tập trung' : '☕ Nghỉ ngơi';
    $('#p-phase').className = 'pphase ' + (pomo.phase === 'work' ? 'work' : 'brk');
    const play = $('#p-play');
    const want = pomo.running ? 'pause' : 'play';
    if (play.dataset.icon !== want) { play.innerHTML = ICONS[want]; play.dataset.icon = want; play.setAttribute('aria-label', pomo.running ? 'Tạm dừng' : 'Bắt đầu'); }
    const n = data.pomodoro[today()] || 0;
    $('#p-count').textContent = `Hôm nay: ${n} phiên tập trung` + (n ? ' ' + '🍅'.repeat(Math.min(n, 12)) : '');
  }

  /* ================= Tự cập nhật bản mới ================= */
  let swReg = null, checkingUpdate = false;
  async function checkUpdate(manual) {
    if (checkingUpdate || location.protocol === 'file:') return;
    if (!manual && (sheetOpen() || D.s || (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)))) return;
    checkingUpdate = true;
    try {
      if (swReg) swReg.update().catch(() => {});
      const r = await fetch('app.js?v=' + Date.now(), { cache: 'no-store' });
      const m = (await r.text()).match(/APP_VERSION = '([^']+)'/);
      if (m && m[1] !== APP_VERSION) {
        const key = 'thoiquen.reloadFor';
        if (!manual && sessionStorage.getItem(key) === m[1]) return; // tránh tải lại liên tục
        sessionStorage.setItem(key, m[1]);
        toast(`Đang cập nhật lên bản ${m[1]}…`);
        setTimeout(() => location.reload(), 700);
      } else if (manual) toast(`Đang dùng bản mới nhất (${APP_VERSION})`);
    } catch (e) {
      if (manual) toast('Chưa kiểm tra được, hãy thử lại khi có mạng');
    } finally { checkingUpdate = false; }
  }

  /* ================= Màn hình Thói quen ================= */
  function sortedHabits() { return data.habits.slice().sort((a, b) => a.order - b.order); }
  function backupDue() {
    const hasData = data.habits.length || data.notes.length;
    if (!hasData) return false;
    const last = data.settings.lastBackup;
    if (!last) {
      const first = data.habits.map(h => h.createdAt).concat(data.notes.map(n => n.createdAt)).sort()[0];
      return first && diffDays(first, today()) >= 7;
    }
    return diffDays(last.slice(0, 10), today()) >= 30;
  }

  // Ngày tính được đánh dấu: hôm nay và (EDIT_DAYS - 1) ngày trước đó, không trước ngày bắt đầu thói quen.
  function editFrom(t) { return addDays(t || today(), -(EDIT_DAYS - 1)); }
  function canEdit(h, d, t) {
    t = t || today();
    return isYmd(d) && d <= t && d >= editFrom(t) && d >= h.createdAt;
  }

  function renderHabits() {
    const t = today();
    const hs = sortedHabits();
    const doneToday = hs.filter(h => h.log[t]).length;
    setHeader('Thói quen',
      `${weekdayLong(t)}, ${dm(t)}` + (hs.length ? ` · ${doneToday}/${hs.length} xong hôm nay` : ''),
      `<button class="icon-btn" type="button" data-act="add-habit" aria-label="Thêm thói quen">${ICONS.plus}</button>`);

    let html = '';
    const planned = data.notes.filter(n => !n.done && n.forDate && n.forDate <= t).length;
    if (planned) html += `<button class="banner" type="button" data-act="goto-notes">📋 Có ${planned} việc đã lên kế hoạch cho hôm nay</button>`;
    if (eveningDue()) html += `<button class="banner" type="button" data-act="tab" data-tab="evening">🌙 Đã ${data.settings.remindHour}:00. Ghi lại hôm nay và lên kế hoạch ngày mai</button>`;
    if (backupDue()) html += `<button class="banner soft" type="button" data-act="tab" data-tab="settings">💾 Đã lâu chưa sao lưu. Chạm để lưu một file dự phòng.</button>`;

    if (!hs.length) {
      html += `<div class="empty"><div class="big">🌱</div><h2>Chưa có thói quen nào</h2>
        <p class="muted">Thêm một thói quen muốn xây, hoặc một thói quen muốn bỏ. Mỗi ngày chạm vào nút tròn để đánh dấu.</p>
        <div class="chips">${SUGGEST.map((s, i) => `<button class="chip" type="button" data-act="suggest" data-i="${i}">${s.emoji} ${esc(s.name)}</button>`).join('')}</div>
        <button class="btn primary" type="button" data-act="add-habit">${ICONS.plus} Thêm thói quen</button></div>`;
      view.innerHTML = html;
      return;
    }
    html += `<div id="hlist">${hs.map(habitCard).join('')}</div>`;
    html += `<p class="hint" style="text-align:center;margin-top:14px">Chạm vào thói quen để xem chi tiết. Giữ rồi kéo để sắp xếp.<br>Đánh dấu bù được trong ${EDIT_DAYS} ngày gần nhất (từ ${dm(editFrom(t))}).</p>`;
    view.innerHTML = html;
  }

  function habitCard(h) {
    const t = today();
    const done = !!h.log[t];
    const s = allTimeStats(h, t);
    const open = ui.openHabit === h.id;
    const icon = h.type === 'quit' ? '🛡️' : '🔥';
    return `<article class="habit ${h.type} ${open ? 'open' : ''}" data-id="${h.id}">
      <div class="hrow">
        <button class="hname" type="button" data-act="open-habit" data-id="${h.id}" aria-expanded="${open}">
          <span class="emoji">${esc(h.emoji)}</span>
          <span class="hn"><b>${esc(h.name)}</b>
            <span class="hstats">
              <span class="${s.current >= 3 ? 'hot' : ''}">${icon} <strong>${s.current}</strong> hiện tại</span>
              <span>🏆 <strong>${s.longest}</strong> dài nhất</span>
              <span><strong>${s.rate}%</strong></span>
            </span>
          </span>
        </button>
        <button class="check ${done ? 'on' : ''}" type="button" data-act="toggle" data-id="${h.id}" data-date="${t}"
          aria-label="${done ? 'Bỏ đánh dấu hôm nay' : 'Đánh dấu hôm nay'}">${ICONS.tick}</button>
      </div>
      ${open ? `<div class="hbody">${detailBody(h, t)}</div>` : ''}
    </article>`;
  }

  function detailBody(h, t) {
    const s = allTimeStats(h, t);
    const c = challengeInfo(h, t);
    return `<div class="stats">
        <div class="stat"><b>${s.current}</b><span>Chuỗi hiện tại</span></div>
        <div class="stat"><b>${s.longest}</b><span>Chuỗi dài nhất</span></div>
        <div class="stat"><b>${s.total}</b><span>Tổng số ngày</span></div>
        <div class="stat"><b>${s.rate}%</b><span>Tỉ lệ</span></div>
      </div>
      <div class="sumline"><span>${h.type === 'quit' ? 'Bỏ thói quen' : 'Xây thói quen'} · bắt đầu ${dm(s.start)}/${parseYmd(s.start).getFullYear()}</span><span>Sửa được từ ${dm(editFrom(t))}</span></div>
      <div class="months">${monthBlocks(h, t)}</div>
      ${c ? `<div class="c100box">${c100Body(h, t)}</div>` : ''}
      <div class="rowbtns">
        <button class="btn small" type="button" data-act="edit-habit" data-id="${h.id}">✏️ Sửa thói quen</button>
        ${c ? '' : `<button class="btn small" type="button" data-act="start-challenge" data-id="${h.id}">🏁 Thử thách 100 ngày</button>`}
      </div>`;
  }

  // Các khối tháng từ STATS_FROM đến tháng hiện tại; tuần bắt đầu từ thứ Hai.
  function monthBlocks(h, t) {
    const f = parseYmd(STATS_FROM), end = parseYmd(t);
    let y = f.getFullYear(), m = f.getMonth(), out = '';
    while (y < end.getFullYear() || (y === end.getFullYear() && m <= end.getMonth())) {
      out += monthBlock(h, y, m, t);
      if (++m > 11) { m = 0; y++; }
    }
    return out;
  }
  function monthBlock(h, y, m, t) {
    const days = new Date(y, m + 1, 0).getDate();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    let cells = WD_SHORT.map(w => `<i class="wd">${w}</i>`).join('');
    for (let i = 0; i < lead; i++) cells += '<i class="blank"></i>';
    let n = 0, counted = 0;
    for (let day = 1; day <= days; day++) {
      const d = ymd(new Date(y, m, day));
      const on = !!h.log[d];
      const off = d > t || d < h.createdAt || d < STATS_FROM;
      if (on) n++;
      if (!off) counted++;
      const cls = `cell ${on ? 'on' : ''} ${off ? 'off' : ''} ${d === t ? 'today' : ''}`;
      cells += canEdit(h, d, t)
        ? `<button type="button" class="${cls} edit" data-act="toggle" data-id="${h.id}" data-date="${d}" aria-label="${dm(d)}${on ? ' đã đánh dấu' : ''}">${day}</button>`
        : `<span class="${cls}">${day}</span>`;
    }
    const pct = counted ? Math.round((n / counted) * 100) : 0;
    return `<section class="mblock"><div class="mhead"><b>Tháng ${m + 1}/${y}</b><span>${n}/${counted} ngày · ${pct}%</span></div><div class="mgrid">${cells}</div></section>`;
  }

  function c100Body(h, t) {
    const c = challengeInfo(h, t);
    if (!c) return '';
    let cells = '';
    for (let i = 0; i < c.len; i++) {
      const d = addDays(c.start, i);
      const on = !!h.log[d];
      const ok = canEdit(h, d, t);
      const miss = !on && d < t;
      cells += `<button type="button" class="${on ? 'on' : ''} ${miss ? 'miss' : ''} ${d === t ? 'today' : ''} ${d > t ? 'future' : ''} ${ok ? 'edit' : ''}"
        data-act="toggle" data-id="${h.id}" data-date="${d}" ${ok ? '' : 'disabled'} aria-label="Ngày ${i + 1}, ${dm(d)}">${i + 1}</button>`;
    }
    const head = c.finished
      ? `<span>🏆 Thử thách 100 ngày đã kết thúc</span><b>${c.done}/${c.len}</b>`
      : `<span>Thử thách: ngày <b>${c.dayNum}</b>/${c.len} · từ ${dm(c.start)}</span><b>${c.done} ✓</b>`;
    return `<div class="c100head">${head}</div>
      <div class="bar"><i style="width:${c.pct}%"></i></div>
      <div class="grid100">${cells}</div>
      <div class="sumline"><span>Đã làm ${c.done} · lỡ ${c.missed} ngày</span><span>${c.pct}%</span></div>
      <div class="rowbtns">
        <button class="btn small" type="button" data-act="restart-challenge" data-id="${h.id}">${c.finished ? '🏁 Thử thách mới' : '↺ Bắt đầu lại'}</button>
        <button class="btn small danger" type="button" data-act="stop-challenge" data-id="${h.id}">Dừng thử thách</button>
      </div>`;
  }

  function toggleHabit(id, d) {
    const h = data.habits.find(x => x.id === id);
    if (!h || !isYmd(d)) return false;
    if (!canEdit(h, d)) { toast(`Chỉ đánh dấu được trong ${EDIT_DAYS} ngày gần nhất`); return false; }
    if (h.log[d]) delete h.log[d];
    else {
      h.log[d] = true;
      const s = currentStreak(h.log);
      if (d === today() && MILESTONES.includes(s)) toast(`🎉 ${s} ngày liên tiếp! Giữ vững nhé.`);
      const c = challengeInfo(h);
      if (c && c.done === c.len) toast('🏆 Hoàn thành thử thách 100 ngày!');
    }
    save();
    render();
    return true;
  }

  function moveHabit(id, beforeId) {
    const h = data.habits.find(x => x.id === id);
    if (!h) return;
    const list = sortedHabits().filter(x => x.id !== id);
    let idx = beforeId ? list.findIndex(x => x.id === beforeId) : -1;
    if (idx < 0) idx = list.length;
    list.splice(idx, 0, h);
    list.forEach((x, i) => { x.order = i; });
    save();
  }

  /* ================= Màn hình Thống kê (chỉ xem) ================= */
  function renderStats() {
    const t = today();
    const hs = sortedHabits();
    setHeader('Thống kê', `Từ ${dm(STATS_FROM)}/${parseYmd(STATS_FROM).getFullYear()} · chỉ xem, tự cập nhật`, '');
    if (!hs.length) { view.innerHTML = '<p class="hint" style="text-align:center;margin-top:30px">Chưa có thói quen nào.</p>'; return; }
    const head = `<tr><th class="corner">Ngày</th>${hs.map(h => `<th class="${h.type}"><span class="tn">${esc(h.name)}</span></th>`).join('')}</tr>`;
    // Dòng tổng của một tháng, đặt ngay dưới ngày cuối của tháng đó (tháng hiện tại: dưới hôm nay)
    const monthRow = (first, last) => {
      const m = parseYmd(first).getMonth() + 1;
      return `<tr class="mrow"><th>Tháng<br>${m}</th>${hs.map(h => {
        const from = first > h.createdAt ? first : h.createdAt;
        const total = from <= last ? diffDays(from, last) + 1 : 0;
        return `<td>${total ? countIn(h.log, from, last) + '/' + total : '–'}</td>`;
      }).join('')}</tr>`;
    };
    let rows = '', mFirst = STATS_FROM;
    for (let d = STATS_FROM; d <= t; d = addDays(d, 1)) {
      const dt = parseYmd(d);
      const wd = (dt.getDay() + 6) % 7;
      rows += `<tr class="${wd === 0 ? 'wk' : ''} ${d === t ? 'today' : ''}"><th>${dm(d)}</th>${hs.map(h => {
        if (d < h.createdAt) return '<td class="na">–</td>';
        return h.log[d] ? `<td class="on ${h.type}"><i>✓</i></td>` : '<td class="no"><i></i></td>';
      }).join('')}</tr>`;
      const next = addDays(d, 1);
      if (d === t || parseYmd(next).getDate() === 1) { rows += monthRow(mFirst, d); mFirst = next; }
    }
    view.innerHTML = `<div class="tblwrap" id="tblwrap"><table class="stbl"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
    const w = $('#tblwrap');
    w.scrollTop = w.scrollHeight; // mở ở ngày gần nhất
  }

  /* ================= Bảng thêm/sửa thói quen ================= */
  function openSheet(html) {
    $('#sheet-root').innerHTML = `<div class="backdrop" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  }
  function closeSheet() { $('#sheet-root').innerHTML = ''; sheetCtx = null; }
  const sheetOpen = () => !!$('#sheet-root').firstChild;

  function typeHint(type) {
    return type === 'quit'
      ? 'Mỗi ngày bạn giữ được (không làm điều đó), chạm nút tròn để ghi nhận.'
      : 'Mỗi ngày bạn làm được, chạm nút tròn để ghi nhận.';
  }
  function openHabitSheet(h, preset) {
    const v = h || Object.assign({ name: '', emoji: '✅', type: 'build' }, preset || {});
    sheetCtx = { kind: 'habit', id: h ? h.id : null, emoji: v.emoji, type: v.type };
    const c = h ? challengeInfo(h) : null;
    const canPick = minStart() < today();
    const startVal = h ? h.createdAt : today();
    const cStartVal = h && h.challenge ? h.challenge.start : startVal;
    const cLabel = c
      ? (c.finished ? `Thử thách 100 ngày (đã kết thúc, ${c.done}/${c.len})` : `Thử thách 100 ngày (đang ở ngày ${c.dayNum}/${c.len})`)
      : (canPick ? 'Tham gia thử thách 100 ngày' : 'Bắt đầu thử thách 100 ngày từ hôm nay');
    openSheet(`
      <h2>${h ? 'Sửa thói quen' : 'Thói quen mới'}</h2>
      <label class="lbl" for="f-name">Tên thói quen</label>
      <input class="field" id="f-name" maxlength="80" autocomplete="off" value="${esc(v.name)}" placeholder="VD: Đọc sách 20 phút">
      <div class="lbl">Loại</div>
      <div class="seg" data-field="type">
        <button type="button" data-act="seg" data-val="build" class="${v.type === 'build' ? 'on' : ''}">🌱 Xây mới</button>
        <button type="button" data-act="seg" data-val="quit" class="${v.type === 'quit' ? 'on' : ''}">🚫 Bỏ thói quen cũ</button>
      </div>
      <p class="hint" id="type-hint">${typeHint(v.type)}</p>
      <div class="lbl">Biểu tượng</div>
      <div class="emojis">${EMOJIS.map(e => `<button type="button" data-act="emoji" data-val="${e}" class="${e === v.emoji ? 'on' : ''}">${e}</button>`).join('')}</div>
      ${canPick ? `<label class="lbl" for="f-start">Ngày bắt đầu thói quen</label>
      <input class="field" type="date" id="f-start" min="${minStart()}" max="${today()}" value="${esc(startVal)}">
      <p class="hint">Chọn từ ${dm(minStart())}/${parseYmd(minStart()).getFullYear()} để nhập lại dữ liệu cũ. Sau đó đánh dấu bù các ngày trong xem Tuần hoặc Tháng.</p>` : ''}
      <label class="checkline"><input type="checkbox" id="f-c100" ${h && h.challenge ? 'checked' : ''}><span>${cLabel}</span></label>
      ${canPick ? `<label class="lbl" for="f-cstart">Ngày bắt đầu thử thách 100 ngày</label>
      <input class="field" type="date" id="f-cstart" min="${minStart()}" max="${today()}" value="${esc(cStartVal)}">` : ''}
      <div class="sheet-actions">
        ${h ? '<button class="btn danger" type="button" data-act="delete-habit">Xóa</button>' : ''}
        <span class="sp"></span>
        <button class="btn" type="button" data-act="close-sheet">Hủy</button>
        <button class="btn primary" type="button" data-act="save-habit">Lưu</button>
      </div>`);
    if (!h) $('#f-name').focus();
  }
  function saveHabit() {
    const name = $('#f-name').value.trim();
    if (!name) { toast('Hãy nhập tên thói quen'); $('#f-name').focus(); return; }
    const wantC = $('#f-c100').checked;
    const fs = $('#f-start'), fc = $('#f-cstart');
    const start = fs ? clampStart(fs.value) : null;
    const cStart = fc ? clampStart(fc.value) : today();
    if (sheetCtx.id) {
      const h = data.habits.find(x => x.id === sheetCtx.id);
      if (!h) return closeSheet();
      h.name = name; h.emoji = sheetCtx.emoji; h.type = sheetCtx.type;
      if (start) h.createdAt = start;
      if (wantC && !h.challenge) h.challenge = { start: cStart, length: CHALLENGE_LEN };
      else if (wantC && fc) h.challenge.start = cStart;
      if (!wantC && h.challenge) h.challenge = null;
    } else {
      const maxOrder = data.habits.reduce((m, x) => Math.max(m, x.order), -1);
      data.habits.push({
        id: uid(), name, emoji: sheetCtx.emoji, type: sheetCtx.type, createdAt: start || today(), log: {},
        challenge: wantC ? { start: cStart, length: CHALLENGE_LEN } : null, order: maxOrder + 1,
      });
      if (wantC) ui.openHabit = data.habits[data.habits.length - 1].id;
    }
    save(); closeSheet(); render();
    toast('Đã lưu');
  }
  function deleteHabit() {
    const h = data.habits.find(x => x.id === sheetCtx.id);
    if (!h) return closeSheet();
    if (!confirm(`Xóa “${h.name}” cùng toàn bộ lịch sử đánh dấu?`)) return;
    const idx = data.habits.indexOf(h);
    data.habits.splice(idx, 1);
    save(); closeSheet(); render();
    toast('Đã xóa thói quen', 'Hoàn tác', () => { data.habits.splice(idx, 0, h); save(); render(); });
  }

  /* ================= Màn hình Ghi chép (4 ô) ================= */
  function notesIn(cat) {
    return data.notes.filter(n => n.cat === cat).sort((a, b) => (a.done - b.done) || (a.order - b.order));
  }
  function dateChip(n) {
    if (!n.forDate) return '';
    const t = today();
    const cls = n.forDate <= t ? 'now' : n.forDate === addDays(t, 1) ? 'next' : '';
    const label = n.forDate < t && !n.done ? 'Quá hạn ' + dm(n.forDate) : dateLabel(n.forDate);
    return `<span class="ndate ${cls}">${label}</span>`;
  }
  function noteCard(n) {
    return `<div class="note ${n.done ? 'done' : ''}" data-id="${n.id}" data-act="edit-note">
      <button class="nchk" type="button" data-act="toggle-note" data-id="${n.id}" aria-label="${n.done ? 'Bỏ đánh dấu xong' : 'Đánh dấu xong'}">${ICONS.tick}</button>
      <div class="nbody"><div class="ntext">${esc(n.text)}</div>${dateChip(n)}</div>
    </div>`;
  }
  function renderNotes() {
    const open = data.notes.filter(n => !n.done).length;
    setHeader('Ghi chép', `${open} mục chưa xong · giữ và kéo thẻ để chuyển nhóm`, '');
    const hide = data.settings.hideDone;
    const doneCount = data.notes.filter(n => n.done).length;
    let html = `<div class="ntools">
      <button type="button" class="toggle ${hide ? 'on' : ''}" data-act="hide-done"><span class="knob"></span>Ẩn mục đã xong</button>
      ${doneCount ? `<button type="button" class="btn small" data-act="clear-done">Dọn ${doneCount} mục xong</button>` : ''}
    </div>`;
    const exp = ui.expanded;
    html += `<div class="quads ${exp ? 'has-exp' : ''}">`;
    for (const c of CATS) {
      const all = notesIn(c.id);
      const list = hide ? all.filter(n => !n.done) : all;
      const openN = all.filter(n => !n.done).length;
      const cls = exp ? (exp === c.id ? 'exp' : 'mini') : '';
      html += `<section class="quad q-${c.id} ${cls}" data-cat="${c.id}">
        <header class="qhead">
          <button type="button" class="qtitle" data-act="expand" data-cat="${c.id}" aria-label="${exp === c.id ? 'Thu nhỏ' : 'Phóng to'} ${c.name}">
            <span class="qicon">${ICONS[c.icon]}</span>
            <span class="qn"><b>${c.name}</b><small>${c.en}</small></span>
            ${openN ? `<em>${openN}</em>` : ''}
          </button>
          <button type="button" class="qadd" data-act="add-note" data-cat="${c.id}" aria-label="Thêm vào ${c.name}">${ICONS.plus}</button>
        </header>
        <div class="qlist">${list.length ? list.map(noteCard).join('') : '<div class="qempty">Trống. Chạm + để thêm.</div>'}</div>
      </section>`;
    }
    html += '</div>';
    view.innerHTML = html;
  }

  function moveNote(id, cat, beforeId) {
    const n = data.notes.find(x => x.id === id);
    if (!n || !CAT_IDS.includes(cat)) return false;
    const changed = n.cat !== cat;
    const list = notesIn(cat).filter(x => x.id !== id);
    let idx = beforeId ? list.findIndex(x => x.id === beforeId) : -1;
    if (idx < 0) idx = list.length;
    list.splice(idx, 0, n);
    n.cat = cat;
    list.forEach((x, i) => { x.order = i; });
    save();
    if (changed) toast(`Đã chuyển sang “${CATS.find(c => c.id === cat).name}”`);
    return true;
  }

  function openNoteSheet(n, cat) {
    const v = n || { text: '', cat: cat || 'tasks', forDate: null, done: false };
    const t = today(), tm = addDays(t, 1);
    let fd = 'none';
    if (v.forDate === t) fd = 'today'; else if (v.forDate === tm) fd = 'tomorrow'; else if (v.forDate) fd = v.forDate;
    sheetCtx = { kind: 'note', id: n ? n.id : null, cat: v.cat, forDate: fd };
    const other = fd !== 'none' && fd !== 'today' && fd !== 'tomorrow';
    openSheet(`
      <h2>${n ? 'Sửa ghi chép' : 'Ghi chép mới'}</h2>
      <textarea class="field" id="f-text" maxlength="4000" placeholder="Viết điều cần ghi...">${esc(v.text)}</textarea>
      <div class="lbl">Nhóm</div>
      <div class="seg wrap" data-field="cat">${CATS.map(c => `<button type="button" data-act="seg" data-val="${c.id}" class="${v.cat === c.id ? 'on' : ''}">${c.name}</button>`).join('')}</div>
      <div class="lbl">Dành cho ngày</div>
      <div class="seg" data-field="forDate">
        <button type="button" data-act="seg" data-val="none" class="${fd === 'none' ? 'on' : ''}">Không</button>
        <button type="button" data-act="seg" data-val="today" class="${fd === 'today' ? 'on' : ''}">Hôm nay</button>
        <button type="button" data-act="seg" data-val="tomorrow" class="${fd === 'tomorrow' ? 'on' : ''}">Ngày mai</button>
        ${other ? `<button type="button" data-act="seg" data-val="${fd}" class="on">${dm(fd)}</button>` : ''}
      </div>
      ${n ? `<label class="checkline"><input type="checkbox" id="f-done" ${v.done ? 'checked' : ''}><span>Đã xong</span></label>` : ''}
      <div class="sheet-actions">
        ${n ? '<button class="btn danger" type="button" data-act="delete-note">Xóa</button>' : ''}
        <span class="sp"></span>
        <button class="btn" type="button" data-act="close-sheet">Hủy</button>
        <button class="btn primary" type="button" data-act="save-note">Lưu</button>
      </div>`);
    if (!n) $('#f-text').focus();
  }
  function resolveForDate(v) {
    if (v === 'today') return today();
    if (v === 'tomorrow') return addDays(today(), 1);
    return isYmd(v) ? v : null;
  }
  function saveNote() {
    const text = $('#f-text').value.trim();
    if (!text) { toast('Hãy viết nội dung'); $('#f-text').focus(); return; }
    const forDate = resolveForDate(sheetCtx.forDate);
    if (sheetCtx.id) {
      const n = data.notes.find(x => x.id === sheetCtx.id);
      if (!n) return closeSheet();
      if (n.cat !== sheetCtx.cat) { moveNote(n.id, sheetCtx.cat, (notesIn(sheetCtx.cat)[0] || {}).id); }
      n.text = text; n.forDate = forDate;
      const d = $('#f-done'); if (d) n.done = d.checked;
    } else {
      addNote(text, sheetCtx.cat, forDate);
    }
    save(); closeSheet(); render();
  }
  function addNote(text, cat, forDate) {
    const minOrder = data.notes.filter(n => n.cat === cat).reduce((m, x) => Math.min(m, x.order), 0);
    const n = { id: uid(), text, cat, done: false, createdAt: today(), forDate: forDate || null, order: minOrder - 1 };
    data.notes.push(n);
    save();
    return n;
  }
  function removeNote(id, label) {
    const idx = data.notes.findIndex(x => x.id === id);
    if (idx < 0) return;
    const [n] = data.notes.splice(idx, 1);
    save(); render();
    toast(label || 'Đã xóa', 'Hoàn tác', () => { data.notes.push(n); save(); render(); });
  }

  /* ================= Kéo thả thẻ (giữ rồi kéo) ================= */
  const D = { s: null, suppressUntil: 0, lastTouch: 0 };
  function dragCard(target) {
    const note = target.closest('.note');
    if (note) return target.closest('.nchk') || note.classList.contains('ghost') ? null : note;
    const habit = target.closest('#hlist > .habit');
    if (habit && !target.closest('.hbody')) return habit;
    return null;
  }
  function dragStart(card, x, y, isMouse) {
    if (D.s) return;
    D.s = { card, id: card.dataset.id, mode: card.classList.contains('habit') ? 'habit' : 'note', x0: x, y0: y, x, y, isMouse, active: false, target: null };
    if (!isMouse) D.s.timer = setTimeout(activateDrag, LONG_PRESS_MS);
  }
  function activateDrag() {
    const s = D.s;
    if (!s || s.active || !s.card.isConnected) return;
    const r = s.card.getBoundingClientRect();
    s.active = true;
    s.dx = s.x0 - r.left; s.dy = s.y0 - r.top;
    const g = s.card.cloneNode(true);
    g.classList.add('ghost');
    g.removeAttribute('data-act');
    g.style.width = r.width + 'px';
    document.body.appendChild(g);
    s.ghost = g;
    const ph = document.createElement('div');
    ph.className = s.mode === 'habit' ? 'ph ph-habit' : 'ph';
    ph.style.height = r.height + 'px';
    s.card.after(ph);
    s.ph = ph;
    s.card.classList.add('drag-src');
    document.body.classList.add('dragging');
    if (navigator.vibrate) navigator.vibrate(12);
    positionGhost();
    updateTarget();
    requestAnimationFrame(autoScroll);
  }
  function positionGhost() {
    const s = D.s;
    s.ghost.style.transform = `translate(${s.x - s.dx}px, ${s.y - s.dy}px) scale(1.04) rotate(1.5deg)`;
  }
  function dragMove(x, y, ev) {
    const s = D.s;
    if (!s) return;
    s.x = x; s.y = y;
    if (!s.active) {
      const dist = Math.hypot(x - s.x0, y - s.y0);
      if (s.isMouse) { if (dist > 5) activateDrag(); else return; }
      else { if (dist > 10) cancelDrag(); return; }
    }
    if (ev && ev.cancelable) ev.preventDefault();
    positionGhost();
    updateTarget();
  }
  function updateTarget() {
    const s = D.s;
    if (!s || !s.active) return;
    if (s.mode === 'habit') {
      const list = $('#hlist');
      if (!list) return;
      let before = null;
      for (const c of list.querySelectorAll(':scope > .habit:not(.drag-src)')) {
        const r = c.getBoundingClientRect();
        if (s.y < r.top + r.height / 2) { before = c; break; }
      }
      if (before) { if (s.ph.nextElementSibling !== before) list.insertBefore(s.ph, before); }
      else if (s.ph !== list.lastElementChild) list.appendChild(s.ph);
      return;
    }
    const el = document.elementFromPoint(s.x, s.y);
    const quad = el && el.closest ? el.closest('.quad') : null;
    document.querySelectorAll('.quad.over').forEach(q => { if (q !== quad) q.classList.remove('over'); });
    s.target = quad;
    if (!quad) return;
    quad.classList.add('over');
    if (quad.classList.contains('mini')) return;
    const list = quad.querySelector('.qlist');
    const cards = [...list.querySelectorAll('.note:not(.drag-src)')];
    let before = null;
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      if (s.y < r.top + r.height / 2) { before = c; break; }
    }
    const empty = list.querySelector('.qempty');
    if (empty) empty.style.display = 'none';
    if (before) { if (s.ph.nextElementSibling !== before) list.insertBefore(s.ph, before); }
    else if (s.ph.parentNode !== list || s.ph !== list.lastElementChild) list.appendChild(s.ph);
  }
  function autoScroll() {
    const s = D.s;
    if (!s || !s.active) return;
    if (s.mode === 'habit') {
      const r = view.getBoundingClientRect();
      if (s.y < r.top + 50 && view.scrollTop > 0) { view.scrollTop -= 8; updateTarget(); }
      else if (s.y > r.bottom - 50 && view.scrollTop + view.clientHeight < view.scrollHeight) { view.scrollTop += 8; updateTarget(); }
      requestAnimationFrame(autoScroll);
      return;
    }
    const q = s.target;
    if (q && !q.classList.contains('mini')) {
      const list = q.querySelector('.qlist');
      const r = list.getBoundingClientRect();
      const edge = 40;
      if (s.y < r.top + edge && list.scrollTop > 0) { list.scrollTop -= 7; updateTarget(); }
      else if (s.y > r.bottom - edge && list.scrollTop + list.clientHeight < list.scrollHeight) { list.scrollTop += 7; updateTarget(); }
    }
    requestAnimationFrame(autoScroll);
  }
  function cleanupDrag() {
    const s = D.s;
    if (!s) return;
    clearTimeout(s.timer);
    if (s.ghost) s.ghost.remove();
    if (s.ph) s.ph.remove();
    if (s.card) s.card.classList.remove('drag-src');
    document.body.classList.remove('dragging');
    document.querySelectorAll('.quad.over').forEach(q => q.classList.remove('over'));
    D.s = null;
  }
  function cancelDrag() {
    const wasActive = D.s && D.s.active;
    cleanupDrag();
    if (wasActive) render();
  }
  function dragEnd() {
    const s = D.s;
    if (!s) return;
    if (!s.active) { cleanupDrag(); return; }
    if (s.mode === 'habit') {
      let n = s.ph.nextElementSibling;
      while (n && !(n.classList.contains('habit') && !n.classList.contains('drag-src'))) n = n.nextElementSibling;
      const beforeId = n ? n.dataset.id : null;
      const hid = s.id;
      cleanupDrag();
      D.suppressUntil = performance.now() + 450;
      moveHabit(hid, beforeId);
      render();
      return;
    }
    let cat = null, beforeId = null;
    if (s.target) {
      cat = s.target.dataset.cat;
      if (s.target.classList.contains('mini')) {
        const first = notesIn(cat).find(n => n.id !== s.id);
        beforeId = first ? first.id : null;
      } else {
        let n = s.ph.nextElementSibling;
        while (n && !(n.classList.contains('note') && !n.classList.contains('drag-src'))) n = n.nextElementSibling;
        beforeId = n ? n.dataset.id : null;
      }
    }
    const id = s.id;
    cleanupDrag();
    D.suppressUntil = performance.now() + 450;
    if (cat) moveNote(id, cat, beforeId);
    render();
  }
  function initDrag() {
    view.addEventListener('touchstart', e => {
      D.lastTouch = performance.now();
      if (e.touches.length > 1) { if (D.s) cancelDrag(); return; }
      const card = dragCard(e.target);
      if (!card) return;
      const t = e.touches[0];
      dragStart(card, t.clientX, t.clientY, false);
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (!D.s) return;
      const t = e.touches[0];
      dragMove(t.clientX, t.clientY, e);
    }, { passive: false });
    document.addEventListener('touchend', e => {
      D.lastTouch = performance.now();
      if (!D.s) return;
      if (D.s.active && e.cancelable) e.preventDefault();
      dragEnd();
    }, { passive: false });
    document.addEventListener('touchcancel', () => { if (D.s) cancelDrag(); });
    view.addEventListener('mousedown', e => {
      if (e.button !== 0 || performance.now() - D.lastTouch < 800) return;
      const card = dragCard(e.target);
      if (!card) return;
      dragStart(card, e.clientX, e.clientY, true);
    });
    document.addEventListener('mousemove', e => { if (D.s && D.s.isMouse) dragMove(e.clientX, e.clientY, e); });
    document.addEventListener('mouseup', () => { if (D.s && D.s.isMouse) dragEnd(); });
    view.addEventListener('contextmenu', e => { if (e.target.closest('.note, .habit')) e.preventDefault(); });
  }

  /* ================= Màn hình Cuối ngày ================= */
  let evCat = 'tasks';
  function renderEvening() {
    const t = today(), tm = addDays(t, 1);
    const hour = data.settings.remindHour;
    const late = new Date().getHours() >= hour;
    const doneTonight = !!data.evening[t];
    setHeader('Cuối ngày', `${weekdayLong(t)}, ${dm(t)} · nhắc lúc ${hour}:00`, '');
    let html = '';
    if (doneTonight) {
      html += `<div class="ev-intro ev-done"><div class="moon">✅</div><div><b>Xong phần cuối ngày rồi</b><p>Ngày mai mở app sẽ thấy các việc đã lên kế hoạch. Chúc ngủ ngon.</p></div></div>`;
    } else if (late) {
      html += `<div class="ev-intro"><div class="moon">🌙</div><div><b>Ngày hôm nay sắp khép lại</b><p>Dành 2 phút: đánh dấu thói quen, ghi lại hôm nay, lên kế hoạch cho ngày mai.</p></div></div>`;
    } else {
      html += `<p class="hint" style="margin:0 2px 4px">Lời nhắc sẽ hiện khi bạn mở app sau ${hour}:00. Bạn có thể lên kế hoạch bất cứ lúc nào.</p>`;
    }

    const hs = sortedHabits();
    if (hs.length) {
      html += `<div class="section-title">1 · Thói quen hôm nay (${hs.filter(h => h.log[t]).length}/${hs.length})</div><div class="list">`;
      html += hs.map(h => `<div class="li"><span class="em">${esc(h.emoji)}</span>
        <div class="grow">${esc(h.name)}<div class="sub">${h.type === 'quit' ? '🛡️' : '🔥'} ${currentStreak(h.log, t)} ngày liên tiếp</div></div>
        <button type="button" class="mini-check ${h.log[t] ? 'on' : ''}" data-act="toggle" data-id="${h.id}" data-date="${t}" aria-label="Đánh dấu ${esc(h.name)}">${ICONS.tick}</button></div>`).join('');
      html += '</div>';
    }

    const pending = data.notes.filter(n => !n.done && n.forDate && n.forDate <= t)
      .sort((a, b) => (a.forDate < b.forDate ? -1 : 1));
    const rv = data.reading[t];
    html += `<div class="section-title">📖 Đọc sách hôm nay (mục tiêu ${READ_GOAL} trang)</div>
      <div class="addrow" style="margin-top:0"><input id="ev-pages" type="number" inputmode="numeric" min="0" max="5000" placeholder="Số trang" value="${rv === undefined ? '' : rv}">
      <button type="button" class="btn primary" data-act="read-save" data-date="${t}" data-input="ev-pages">Lưu</button></div>`;
    html += `<div class="section-title">2 · Việc đã hẹn cho hôm nay</div>`;
    if (pending.length) {
      html += '<div class="list">' + pending.map(n => `<div class="li">
        <button type="button" class="mini-check" data-act="toggle-note" data-id="${n.id}" aria-label="Xong">${ICONS.tick}</button>
        <div class="grow">${esc(n.text)}<div class="sub">${CATS.find(c => c.id === n.cat).name}${n.forDate < t ? ' · hẹn ' + dm(n.forDate) : ''}</div></div>
        <button type="button" class="btn small" data-act="ev-tomorrow" data-id="${n.id}">Sang mai</button></div>`).join('') + '</div>';
    } else {
      html += `<p class="hint">Không còn việc nào tồn đọng cho hôm nay.</p>`;
    }

    html += `<div class="section-title">3 · Ghi lại hôm nay</div>
      <textarea class="journal" id="journal" data-date="${t}" placeholder="Hôm nay có gì tốt? Học được gì? Điều gì muốn buông bỏ?">${esc(data.journal[t] || '')}</textarea>`;

    const tomorrowNotes = data.notes.filter(n => n.forDate === tm).sort((a, b) => (a.done - b.done) || (a.order - b.order));
    html += `<div class="section-title">4 · Kế hoạch ${weekdayLong(tm)}, ${dm(tm)}</div>`;
    if (tomorrowNotes.length) {
      html += '<div class="list">' + tomorrowNotes.map(n => `<div class="li ${n.done ? 'done' : ''}">
        <button type="button" class="mini-check ${n.done ? 'on' : ''}" data-act="toggle-note" data-id="${n.id}" aria-label="Xong">${ICONS.tick}</button>
        <div class="grow">${esc(n.text)}<div class="sub">${CATS.find(c => c.id === n.cat).name}</div></div>
        <button type="button" class="x" data-act="ev-remove" data-id="${n.id}" aria-label="Xóa">×</button></div>`).join('') + '</div>';
    }
    html += `<div class="addrow"><input id="tm-input" maxlength="4000" enterkeyhint="done" autocomplete="off" placeholder="Thêm việc cho ngày mai..."><button type="button" class="btn primary" data-act="ev-add">Thêm</button></div>
      <div class="catpick">${CATS.map(c => `<button type="button" data-act="ev-cat" data-cat="${c.id}" class="${evCat === c.id ? 'on' : ''}">${c.name}</button>`).join('')}</div>`;

    html += `<div style="margin-top:22px">${doneTonight
      ? '<button type="button" class="btn block" data-act="ev-reopen">Mở lại phần cuối ngày</button>'
      : '<button type="button" class="btn accent block" data-act="ev-done">🌙 Xong cho hôm nay</button>'}</div>`;

    const past = Object.keys(data.journal).filter(k => k < t && data.journal[k].trim()).sort().reverse().slice(0, 30);
    if (past.length) {
      html += `<details class="past"><summary>Nhật ký các ngày trước (${past.length})</summary>
        ${past.map(k => `<div class="jentry"><b>${weekdayLong(k)}, ${dm(k)}/${parseYmd(k).getFullYear()}</b>${esc(data.journal[k])}</div>`).join('')}</details>`;
    }
    view.innerHTML = html;
  }
  function addTomorrow() {
    const inp = $('#tm-input');
    const text = inp.value.trim();
    if (!text) { inp.focus(); return; }
    addNote(text, evCat, addDays(today(), 1));
    render();
    const again = $('#tm-input');
    if (again) again.focus();
  }

  /* ================= Lời nhắc cuối ngày ================= */
  function maybeEvening() {
    if (ui.renderedDay !== today() && !D.s && !sheetOpen()) render(); // sang ngày mới
    if (eveningDue() && data.settings.lastAuto !== today() && !D.s && !sheetOpen()) {
      data.settings.lastAuto = today();
      save();
      ui.tab = 'evening';
      render();
      toast(`🌙 ${data.settings.remindHour}:00 rồi. Dành 2 phút ghi lại hôm nay và lên kế hoạch ngày mai nhé.`, null, null, 6000);
    } else {
      renderTabs();
    }
  }

  /* ================= Cài đặt, sao lưu ================= */
  function isStandalone() {
    return window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  }
  function renderSettings() {
    setHeader('Cài đặt', 'Lời nhắc, sao lưu, cài đặt app', '');
    const s = data.settings;
    const last = s.lastBackup ? new Date(s.lastBackup) : null;
    const hours = [];
    for (let h = 17; h <= 23; h++) hours.push(h);
    let html = '';
    if (!isStandalone()) {
      html += `<div class="card"><b>📲 Cài lên màn hình chính</b>
        <ol class="steps"><li>Mở trang này bằng <b>Safari</b>.</li><li>Chạm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên).</li><li>Chọn <b>Thêm vào MH chính</b>, rồi <b>Thêm</b>.</li></ol>
        <p class="hint">Sau đó mở app từ biểu tượng trên màn hình chính, app chạy toàn màn hình và dùng được cả khi không có mạng.</p></div>`;
    }
    html += `<div class="section-title">Nhắc cuối ngày</div>
      <div class="card"><div class="set-row"><span>Giờ nhắc ghi chép và lên kế hoạch</span>
        <select id="remind-hour">${hours.map(h => `<option value="${h}" ${h === s.remindHour ? 'selected' : ''}>${h}:00</option>`).join('')}</select></div>
        <p class="hint">Khi bạn mở app sau giờ này, app tự mở trang Cuối ngày.</p>
        <p class="hint">Muốn iPhone tự báo đúng 21:00 kể cả khi chưa mở app: chạm nút dưới, rồi chọn <b>Thêm tất cả</b> để đưa lời nhắc lặp lại hằng ngày vào app Lịch.</p>
        <div class="rowbtns"><a class="btn small" href="nhac-nho-21h.ics">📅 Thêm nhắc 21:00 vào Lịch</a></div></div>`;
    html += `<div class="section-title">Sao lưu dữ liệu</div>
      <div class="card"><p style="margin:0 0 4px;font-size:14px">Dữ liệu chỉ nằm trên iPhone này. Thỉnh thoảng hãy xuất một file sao lưu (lưu vào app Tệp hoặc gửi cho chính mình).</p>
        <p class="hint">Lần sao lưu gần nhất: ${last ? `${pad(last.getDate())}/${pad(last.getMonth() + 1)}/${last.getFullYear()}` : 'chưa có'}</p>
        <div class="rowbtns"><button type="button" class="btn primary" data-act="export">💾 Xuất file sao lưu</button>
        <button type="button" class="btn" data-act="import">📂 Nhập từ file</button></div></div>`;
    html += `<div class="section-title">Thống kê</div>
      <div class="card" style="font-size:14px">${data.habits.length} thói quen · ${data.notes.length} ghi chép · ${Object.keys(data.journal).length} ngày nhật ký</div>`;
    html += `<div class="section-title">Khác</div>
      <div class="card"><button type="button" class="btn danger block" data-act="clear-all">Xóa toàn bộ dữ liệu</button></div>
      <div class="card set-row"><span>Phiên bản ${APP_VERSION}</span><button type="button" class="btn small" data-act="check-update">Kiểm tra cập nhật</button></div>`;
    view.innerHTML = html;
  }

  function backupJson() {
    return JSON.stringify(Object.assign({ app: 'thoi-quen-ghi-chep', appVersion: APP_VERSION, exportedAt: new Date().toISOString() }, data), null, 2);
  }
  async function exportData() {
    const name = `thoi-quen-sao-luu-${today()}.json`;
    const json = backupJson();
    let file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) { /* trình duyệt cũ */ }
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        markBackup();
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    const blob = file || new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    markBackup();
  }
  function markBackup() {
    data.settings.lastBackup = new Date().toISOString();
    save(); render();
    toast('Đã tạo file sao lưu');
  }
  function importText(text, skipConfirm) {
    let next;
    try { next = normalize(JSON.parse(text)); }
    catch (e) { toast('Không đọc được file: ' + (e.message || 'sai định dạng')); return false; }
    const msg = `Thay toàn bộ dữ liệu hiện tại bằng file này?\n(${next.habits.length} thói quen, ${next.notes.length} ghi chép)`;
    if (!skipConfirm && !confirm(msg)) return false;
    data = next;
    save(); render();
    toast('Đã khôi phục dữ liệu');
    return true;
  }

  /* ================= Xử lý chạm ================= */
  function setSeg(btn) {
    const seg = btn.closest('.seg');
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === btn));
    const field = seg.dataset.field;
    if (sheetCtx && field) sheetCtx[field] = btn.dataset.val;
    if (field === 'type') $('#type-hint').textContent = typeHint(btn.dataset.val);
  }

  document.addEventListener('click', e => {
    if (performance.now() < D.suppressUntil) { e.preventDefault(); e.stopPropagation(); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;
    switch (act) {
      case 'tab': ui.tab = el.dataset.tab; closeSheet(); view.scrollTop = 0; render(); break;
      case 'goto-notes': ui.tab = 'notes'; render(); break;
      case 'add-habit': openHabitSheet(null); break;
      case 'suggest': openHabitSheet(null, SUGGEST[Number(el.dataset.i)]); break;
      case 'edit-habit': openHabitSheet(data.habits.find(h => h.id === id)); break;
      case 'toggle': toggleHabit(id, el.dataset.date); break;
      case 'open-habit': ui.openHabit = ui.openHabit === id ? null : id; render(); break;
      case 'start-challenge': case 'restart-challenge': {
        const h = data.habits.find(x => x.id === id);
        if (!h) break;
        if (act === 'restart-challenge' && h.challenge && !challengeInfo(h).finished && !confirm('Bắt đầu lại thử thách từ hôm nay? Các ngày đã đánh dấu vẫn được giữ trong lịch sử.')) break;
        h.challenge = { start: today(), length: CHALLENGE_LEN };
        ui.openHabit = h.id;
        save(); render(); toast('🏁 Bắt đầu thử thách 100 ngày. Ngày 1!');
        break;
      }
      case 'stop-challenge': {
        const h = data.habits.find(x => x.id === id);
        if (!h || !confirm('Dừng thử thách 100 ngày của thói quen này?')) break;
        h.challenge = null; save(); render(); break;
      }
      case 'add-note': openNoteSheet(null, el.dataset.cat); break;
      case 'edit-note': openNoteSheet(data.notes.find(n => n.id === id)); break;
      case 'toggle-note': {
        const n = data.notes.find(x => x.id === id);
        if (n) { n.done = !n.done; save(); render(); }
        break;
      }
      case 'expand': ui.expanded = ui.expanded === el.dataset.cat ? null : el.dataset.cat; render(); break;
      case 'hide-done': data.settings.hideDone = !data.settings.hideDone; save(); render(); break;
      case 'clear-done': {
        const done = data.notes.filter(n => n.done);
        if (!done.length || !confirm(`Xóa ${done.length} mục đã xong?`)) break;
        data.notes = data.notes.filter(n => !n.done);
        save(); render();
        toast(`Đã dọn ${done.length} mục`, 'Hoàn tác', () => { data.notes = data.notes.concat(done); save(); render(); });
        break;
      }
      case 'ev-tomorrow': {
        const n = data.notes.find(x => x.id === id);
        if (n) { n.forDate = addDays(today(), 1); save(); render(); toast('Đã dời sang ngày mai'); }
        break;
      }
      case 'ev-remove': removeNote(id); break;
      case 'ev-cat': evCat = el.dataset.cat; render(); break;
      case 'ev-add': addTomorrow(); break;
      case 'ev-done': data.evening[today()] = true; save(); render(); view.scrollTop = 0; toast('🌙 Chúc ngủ ngon!'); break;
      case 'ev-reopen': delete data.evening[today()]; save(); render(); break;
      case 'export': exportData(); break;
      case 'import': $('#import-file').value = ''; $('#import-file').click(); break;
      case 'clear-all':
        if (confirm('Xóa TOÀN BỘ thói quen, ghi chép và nhật ký trên máy này? Nên xuất file sao lưu trước.') && confirm('Chắc chắn xóa? Không thể hoàn tác.')) {
          data = blank(); save(); render(); toast('Đã xóa toàn bộ dữ liệu');
        }
        break;
      // trong bảng trượt
      case 'close-sheet': closeSheet(); break;
      case 'read-open': openReadSheet(el.dataset.date); break;
      case 'read-chip': { const i = $('#' + el.dataset.input); if (i) i.value = el.dataset.v; break; }
      case 'read-save': {
        const i = $('#' + el.dataset.input);
        if (i && saveReading(el.dataset.date, i.value) && el.dataset.input === 'rd-sheet') closeSheet();
        break;
      }
      case 'read-clear': { const dd = sheetCtx && sheetCtx.date; closeSheet(); if (dd) saveReading(dd, ''); break; }
      case 'pomo-toggle': pomoToggle(); break;
      case 'pomo-reset': pomoReset(); break;
      case 'pomo-skip': { audio(); const run = pomo.running; pomoNext(run, Date.now()); if (run) keepAwake(true); updatePomo(); break; }
      case 'check-update': checkUpdate(true); break;
      case 'quote-close': closeQuote(); break;
      case 'seg': setSeg(el); break;
      case 'emoji':
        el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el));
        sheetCtx.emoji = el.dataset.val; break;
      case 'save-habit': saveHabit(); break;
      case 'delete-habit': deleteHabit(); break;
      case 'save-note': saveNote(); break;
      case 'delete-note': { const nid = sheetCtx.id; closeSheet(); removeNote(nid); break; }
    }
  });

  let journalTimer = null;
  document.addEventListener('input', e => {
    if (e.target.id === 'journal') {
      const d = e.target.dataset.date, v = e.target.value;
      clearTimeout(journalTimer);
      journalTimer = setTimeout(() => {
        if (v.trim()) data.journal[d] = v; else delete data.journal[d];
        save();
      }, 300);
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'remind-hour') {
      data.settings.remindHour = Number(e.target.value);
      data.settings.lastAuto = null;
      save(); render();
      toast(`Sẽ nhắc lúc ${data.settings.remindHour}:00`);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'tm-input' && !e.isComposing) { e.preventDefault(); addTomorrow(); }
    if (e.key === 'Enter' && ['rd-today', 'rd-sheet', 'ev-pages'].includes(e.target.id)) {
      e.preventDefault();
      const btn = document.querySelector(`[data-act=read-save][data-input="${e.target.id}"]`);
      if (btn) btn.click();
    }
    if (e.key === 'Escape') { if ($('#quote-root').classList.contains('show')) closeQuote(); else if (sheetOpen()) closeSheet(); }
  });
  $('#import-file').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => importText(String(r.result));
    r.readAsText(f);
  });
  // Lưu nhật ký ngay khi app bị đóng/ẩn
  document.addEventListener('visibilitychange', () => {
    const j = $('#journal');
    if (document.visibilityState === 'hidden' && j) {
      clearTimeout(journalTimer);
      if (j.value.trim()) data.journal[j.dataset.date] = j.value; else delete data.journal[j.dataset.date];
      save();
    }
    if (document.visibilityState === 'hidden') hiddenAt = performance.now();
    if (document.visibilityState === 'visible') {
      if (hiddenAt !== null && performance.now() - hiddenAt >= QUOTE_GAP_MS && !sheetOpen()) showQuote();
      hiddenAt = null;
      maybeEvening();
      pomoTick();
      if (pomo.running) keepAwake(true);
      checkUpdate();
    }
  });


  /* ================= Câu truyền động lực =================
     Câu nguồn nước ngoài: tiếng Việt (dịch) trước, nguyên văn tiếng Anh sau. */
  const AH = 'James Clear, Atomic Habits';
  const QUOTES = [
    { vi: 'Bạn không vươn lên tầm mục tiêu của mình. Bạn rơi xuống tầm hệ thống của mình.', en: 'You do not rise to the level of your goals. You fall to the level of your systems.', src: AH },
    { vi: 'Mỗi hành động bạn làm là một lá phiếu bầu cho con người mà bạn muốn trở thành.', en: 'Every action you take is a vote for the type of person you wish to become.', src: AH },
    { vi: 'Thói quen là lãi kép của sự tiến bộ bản thân.', en: 'Habits are the compound interest of self-improvement.', src: AH },
    { vi: 'Nếu mỗi ngày tốt hơn 1% trong suốt một năm, cuối năm bạn sẽ tốt hơn khoảng 37 lần.', en: 'If you can get 1 percent better each day for one year, you’ll end up thirty-seven times better by the time you’re done.', src: AH },
    { vi: 'Thành công là kết quả của thói quen hằng ngày, không phải của một lần lột xác trong đời.', en: 'Success is the product of daily habits—not once-in-a-lifetime transformations.', src: AH },
    { vi: 'Hãy quan tâm đến hướng đi hiện tại của bạn nhiều hơn là kết quả hiện tại.', en: 'You should be far more concerned with your current trajectory than with your current results.', src: AH },
    { vi: 'Mục tiêu tốt cho việc định hướng, nhưng hệ thống mới là thứ giúp bạn tiến bộ.', en: 'Goals are good for setting a direction, but systems are best for making progress.', src: AH },
    { vi: 'Cách hiệu quả nhất để thay đổi thói quen là tập trung vào con người bạn muốn trở thành, không phải vào điều bạn muốn đạt được.', en: 'The most effective way to change your habits is to focus not on what you want to achieve, but on who you wish to become.', src: AH },
    { vi: 'Môi trường là bàn tay vô hình định hình hành vi của con người.', en: 'Environment is the invisible hand that shapes human behavior.', src: AH },
    { vi: 'Người chuyên nghiệp bám theo lịch. Người nghiệp dư để cuộc sống cản đường.', en: 'Professionals stick to the schedule; amateurs let life get in the way.', src: AH },
    { vi: 'Mối đe dọa lớn nhất với thành công không phải thất bại mà là sự nhàm chán.', en: 'The greatest threat to success is not failure but boredom.', src: AH },
    { vi: 'Điều được thưởng sẽ được lặp lại. Điều bị phạt sẽ bị tránh né.', en: 'What is rewarded is repeated. What is punished is avoided.', src: AH },
    { vi: 'Thời gian khuếch đại khoảng cách giữa thành công và thất bại.', en: 'Time magnifies the margin between success and failure.', src: AH },
    { vi: 'Mục đích của mục tiêu là thắng một ván. Mục đích của hệ thống là được chơi tiếp mãi.', en: 'The purpose of setting goals is to win the game. The purpose of building systems is to continue playing the game.', src: AH },
    { lesson: 'Đừng bao giờ bỏ lỡ hai lần', vi: 'Lỡ một ngày là chuyện bình thường. Điều quan trọng là quay lại ngay hôm sau, đừng để lỡ hai ngày liền.', en: 'Never miss twice.', src: AH },
    { lesson: 'Quy tắc 2 phút', vi: 'Khi bắt đầu một thói quen mới, hãy làm nó trong chưa tới 2 phút. Đọc một trang sách, mang giày chạy vào.', en: 'When you start a new habit, it should take less than two minutes to do.', src: AH },
    { lesson: '4 quy luật xây thói quen', vi: 'Làm cho nó rõ ràng. Làm cho nó hấp dẫn. Làm cho nó dễ dàng. Làm cho nó thỏa mãn.', en: 'Make it obvious. Make it attractive. Make it easy. Make it satisfying.', src: AH },
    { lesson: '4 quy luật bỏ thói quen xấu', vi: 'Làm cho nó vô hình. Làm cho nó kém hấp dẫn. Làm cho nó khó khăn. Làm cho nó không thỏa mãn.', en: 'Make it invisible. Make it unattractive. Make it difficult. Make it unsatisfying.', src: AH },
    { lesson: 'Xếp chồng thói quen', vi: 'Gắn thói quen mới vào một việc bạn đã làm mỗi ngày: “Sau khi [việc đang làm], tôi sẽ [thói quen mới].”', en: 'After [CURRENT HABIT], I will [NEW HABIT].', src: AH },
    { lesson: 'Ý định thực hiện', vi: 'Viết rõ khi nào và ở đâu: “Tôi sẽ [hành động] lúc [giờ] tại [địa điểm].”', en: 'I will [BEHAVIOR] at [TIME] in [LOCATION].', src: AH },
    { vi: 'Chúng ta là những gì ta lặp đi lặp lại. Vì thế, sự xuất sắc không phải một hành động, mà là một thói quen.', en: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', src: 'Will Durant, The Story of Philosophy (diễn giải ý của Aristotle)' },
    { vi: 'Hành trình ngàn dặm bắt đầu từ một bước chân.', en: 'A journey of a thousand miles begins with a single step.', src: 'Lão Tử, Đạo Đức Kinh' },
    { vi: 'Không có việc gì khó, chỉ sợ lòng không bền. Đào núi và lấp biển, quyết chí ắt làm nên.', src: 'Hồ Chí Minh' },
    { vi: 'Có công mài sắt, có ngày nên kim.', src: 'Tục ngữ Việt Nam' },
    { vi: 'Nước chảy đá mòn.', src: 'Tục ngữ Việt Nam' },
    { vi: 'Kiến tha lâu cũng đầy tổ.', src: 'Tục ngữ Việt Nam' },
    // Câu Harry gửi (chép đúng chữ trong ảnh; phần tiếng Việt của câu tiếng Anh là bản dịch)
    { vi: 'Mặt trời không bận tâm cỏ có trân trọng những tia nắng của nó hay không. Nó cứ thế tiếp tục chiếu sáng.', en: 'The sun doesn’t care if the grass appreciates its rays. It just keeps on shining.', src: 'Ethan Hawke' },
    { vi: 'Con chim phải tự phá vỡ vỏ trứng để chào đời. Bởi quả trứng chính là cả thế giới của nó. Và muốn được tái sinh, ta phải dám phá vỡ thế giới mà mình từng thuộc về.', src: 'Hermann Hesse (1877 - 1962), Giải Nobel văn chương năm 1946' },
    { vi: 'Mọi khuôn mẫu trong cuộc đời bạn sẽ lặp lại cho đến khi bạn học được bài học. Khoảnh khắc bạn chọn khác đi, vòng lặp kết thúc và sự trưởng thành bắt đầu.', en: 'Every pattern in your life repeats until you learn the lesson. The moment you choose differently, the loop ends and growth begins.', src: 'xo Mel' },
  ];
  const QUOTE_GAP_MS = 10 * 60 * 1000; // quay lại app sau ít nhất 10 phút thì hiện câu mới
  let hiddenAt = null, quoteIdx = -1;
  function pickQuote() {
    let last = -1;
    try { last = Number(localStorage.getItem('thoiquen.lastQuote')); } catch (e) { /* bỏ qua */ }
    let i;
    do { i = Math.floor(Math.random() * QUOTES.length); } while (QUOTES.length > 1 && (i === last || i === quoteIdx));
    quoteIdx = i;
    try { localStorage.setItem('thoiquen.lastQuote', String(i)); } catch (e) { /* bỏ qua */ }
    return QUOTES[i];
  }
  function quoteHtml(q) {
    const label = q.lesson ? '📘 Bài học từ Atomic Habits · ' + q.lesson : (q.src === AH ? '📘 Atomic Habits' : '✨ Câu nói truyền động lực');
    return `<div class="qcard" role="dialog" aria-modal="true" aria-label="Câu truyền động lực">
      <div class="qlabel">${esc(label)}</div>
      <p class="qvi">${esc(q.vi)}</p>
      ${q.en ? `<p class="qen">“${esc(q.en)}”</p>` : ''}
      <div class="qsrc">— ${esc(q.src)}</div>
      <div class="qbtns">
      <button type="button" class="btn primary" data-act="quote-close">Bắt đầu thôi</button></div>
    </div>`;
  }
  function showQuote() {
    const root = $('#quote-root');
    root.innerHTML = `<div class="qback" data-act="quote-close"></div>` + quoteHtml(pickQuote());
    root.classList.add('show');
  }
  function closeQuote() { const root = $('#quote-root'); root.classList.remove('show'); root.innerHTML = ''; }

  /* ================= Khởi động ================= */
  initDrag();
  render();
  maybeEvening();
  showQuote();
  setInterval(maybeEvening, 30000);
  setInterval(pomoTick, 500);
  setInterval(() => checkUpdate(), 15 * 60 * 1000);
  pomoTick();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { swReg = r; }).catch(() => {});
  }
  checkUpdate();

  // Dùng cho kiểm thử tự động
  window.__app = {
    get data() { return data; }, ui, currentStreak, longestStreak, challengeInfo, allTimeStats, moveNote, notesIn,
    saveReading, readMonthStats, readStreakAt, readLongestUpTo, READ_GOAL, get pomo() { return pomo; }, pomoTick, pomoToggle, fmtTime, checkUpdate, APP_VERSION,
    toggleHabit, moveHabit, canEdit, sortedHabits, EDIT_DAYS, STATS_FROM, importText, QUOTES, BACKFILL_FROM, minStart, backupJson, normalize, today, addDays, render,
  };
})();
