/* 한낮 예약 데모 — 실시간 견적 계산, 예약 접수, 관리자 보드와 자동 알림 기록.
   All of it runs in the browser: a booking is written to localStorage (the demo's store) and the admin board
   redraws from it, the way the site would read the same rows back from its sheet. */

const KEY = 'hannat.booking.v1';

const SPACES = {
  a: { name: '화이트 스튜디오 A', short: 'A', rate: 60000 },
  b: { name: '데이라이트 룸 B', short: 'B', rate: 45000 },
  c: { name: '리빙 세트 C', short: 'C', rate: 50000 },
};
const OPTS = {
  light: { name: '조명 장비 2대', price: 30000 },
  retouch: { name: '보정 5장', price: 50000 },
  makeup: { name: '메이크업 룸', price: 40000 },
  backdrop: { name: '배경지 색상 교체', price: 15000 },
};
const INCLUDED_PEOPLE = 4;
const EXTRA_PERSON = 15000;
const MIN_HOURS = 2;
const MAX_HOURS = 8;
const MIN_PEOPLE = 1;
const MAX_PEOPLE = 8;
const CLOSING_HOUR = 21;
const SLOTS = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

const state = { space: 'a', hours: 2, people: 2, opts: new Set(), date: null, time: null };
let db = load();

/* ---------- store ---------- */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.bookings) && Array.isArray(parsed.log)) return parsed;
  } catch (e) { /* a browser that blocks storage still runs the demo for this visit */ }
  return { bookings: [], log: [] };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* in-memory only */ }
}

/* ---------- small helpers ---------- */
const won = n => n.toLocaleString('ko-KR');
const pad = n => String(n).padStart(2, '0');
const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hourOf = t => parseInt(t.slice(0, 2), 10);
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const maskPhone = p => String(p).replace(/[^0-9]/g, '').replace(/(\d{3})(\d{3,4})(\d{4})/, '$1-****-$3');

function nextDays(count) {
  const out = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    out.push({ iso: isoDate(d), m: d.getMonth() + 1, d: d.getDate(), w: DAYS[d.getDay()], today: i === 0 });
  }
  return out;
}
const DAY_LIST = nextDays(8);
const TODAY = DAY_LIST[0].iso;

/* ---------- money ---------- */
function quote() {
  const space = SPACES[state.space];
  const lines = [];
  const extraPeople = Math.max(0, state.people - INCLUDED_PEOPLE);
  if (extraPeople > 0) lines.push({ label: `추가 인원 ${extraPeople}명`, value: extraPeople * EXTRA_PERSON });
  let optTotal = 0;
  for (const id of Object.keys(OPTS)) {
    if (!state.opts.has(id)) continue;
    optTotal += OPTS[id].price;
    lines.push({ label: OPTS[id].name, value: OPTS[id].price });
  }
  const total = space.rate * state.hours + extraPeople * EXTRA_PERSON + optTotal;
  return { lines, total };
}

function renderQuote() {
  const space = SPACES[state.space];
  const { lines, total } = quote();
  document.getElementById('bk-total').textContent = won(total);
  document.getElementById('bk-sub').textContent = `${space.name} · ${state.hours}시간 · 부가세 포함`;
  const ul = document.getElementById('bk-lines');
  ul.replaceChildren(...lines.map(l => {
    const li = document.createElement('li');
    const a = document.createElement('span'); a.textContent = l.label;
    const b = document.createElement('span'); b.textContent = `+ ${won(l.value)}원`;
    li.append(a, b);
    return li;
  }));
  document.getElementById('bk-hours').textContent = `${state.hours}시간`;
  document.getElementById('bk-people').textContent = `${state.people}명`;
  document.querySelectorAll('[data-step]').forEach(btn => {
    const by = Number(btn.dataset.by);
    const value = state[btn.dataset.step];
    btn.disabled = by < 0
      ? value <= (btn.dataset.step === 'hours' ? MIN_HOURS : MIN_PEOPLE)
      : value >= (btn.dataset.step === 'hours' ? MAX_HOURS : MAX_PEOPLE);
  });
}

/* ---------- dates and times ---------- */
function taken(dateIso, space, startHour, hours) {
  const end = startHour + hours;
  return db.bookings.some(b => b.date === dateIso && b.space === space
    && startHour < hourOf(b.time) + b.hours && hourOf(b.time) < end);
}

function renderDays() {
  const box = document.getElementById('bk-days');
  box.replaceChildren(...DAY_LIST.map(day => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.date = day.iso;
    b.setAttribute('aria-pressed', String(state.date === day.iso));
    b.innerHTML = `${day.today ? '오늘' : `${day.m}월 ${day.d}일`}<small>${day.w}</small>`;
    b.setAttribute('aria-label', `${day.m}월 ${day.d}일 ${day.w}요일`);
    b.addEventListener('click', () => { state.date = day.iso; state.time = null; renderDays(); renderTimes(); });
    return b;
  }));
}

function renderTimes() {
  const box = document.getElementById('bk-times');
  if (!state.date) {
    box.replaceChildren();
    const p = document.createElement('p');
    p.className = 'bk__hint';
    p.textContent = '날짜를 먼저 고르면 예약 가능한 시간이 나옵니다.';
    box.append(p);
    return;
  }
  const thisHour = new Date().getHours();
  box.replaceChildren(...SLOTS.map(slot => {
    const start = hourOf(slot);
    const past = state.date === TODAY && start <= thisHour;
    const late = start + state.hours > CLOSING_HOUR;
    const busy = taken(state.date, state.space, start, state.hours);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = slot;
    b.disabled = past || late || busy;
    b.setAttribute('aria-pressed', String(state.time === slot));
    if (past) b.setAttribute('aria-label', `${slot}, 이미 지난 시간`);
    if (busy) b.setAttribute('aria-label', `${slot}, 예약 마감`);
    if (late) b.setAttribute('aria-label', `${slot}, 마감 시간에 걸립니다`);
    b.addEventListener('click', () => {
      state.time = slot;
      document.getElementById('bk-slot-err').hidden = true;
      renderTimes();
    });
    return b;
  }));
}

/* ---------- admin board ---------- */
const CHANNELS = {
  sheets: { label: '구글 시트', icon: 'google-sheets', src: 'assets/icons/google-sheets.svg' },
  discord: { label: '디스코드', icon: 'discord', src: 'assets/icons/discord.svg' },
  kakao: { label: '카카오톡', icon: 'kakaotalk', src: 'assets/icons/kakaotalk.svg' },
};

function logEvent(channel, text, at) {
  db.log.unshift({ at: at || nowTime(), channel, text });
  db.log = db.log.slice(0, 40);
}

function automation(booking, action) {
  const hm = booking.time;
  if (action === 'confirm') {
    logEvent('sheets', `예약 시트에서 ${booking.date} ${hm} 행의 상태를 확정으로 바꿨습니다`);
    logEvent('discord', `#예약 채널에 ${booking.name}님 ${hm} 확정을 알렸습니다`);
    logEvent('kakao', `${booking.name}님께 확정 알림톡을 보냈습니다`);
  } else {
    logEvent('discord', `#예약 채널에 ${booking.name}님 ${booking.date} ${hm} 접수를 알렸습니다`);
    logEvent('kakao', `${booking.name}님께 접수 알림톡을 보냈습니다`);
  }
}

function renderWeek() {
  const box = document.getElementById('adm-week');
  const days = nextDays(6);
  box.replaceChildren(...days.map(day => {
    const col = document.createElement('div');
    col.className = 'week__day';
    const head = document.createElement('div');
    head.className = 'week__date';
    head.innerHTML = `<b>${day.m}/${day.d} ${day.w}</b>`;
    col.append(head);
    const list = db.bookings.filter(b => b.date === day.iso).sort((a, b) => a.time.localeCompare(b.time));
    if (!list.length) {
      const free = document.createElement('span');
      free.className = 'week__free';
      free.textContent = '—';
      col.append(free);
    }
    list.slice(0, 3).forEach(b => {
      const block = document.createElement('span');
      block.className = 'week__block' + (b.status === 'confirmed' ? ' week__block--ok' : '');
      block.textContent = `${b.time} ${SPACES[b.space].short}`;
      col.append(block);
    });
    return col;
  }));
}

function renderAdmin(highlightId) {
  const list = document.getElementById('adm-list');
  const empty = document.getElementById('adm-empty');
  const sorted = [...db.bookings].sort((a, b) => b.createdAt - a.createdAt);
  empty.hidden = sorted.length > 0;
  list.replaceChildren(...sorted.map(b => {
    const li = document.createElement('li');
    li.className = 'adm__row' + (b.id === highlightId ? ' is-new' : '');
    const day = b.date.slice(5).split('-').map(Number);
    const extras = b.opts && b.opts.length ? ` · ${b.opts.map(id => OPTS[id].name).join(', ')}` : '';
    const main = document.createElement('div');
    main.className = 'adm__when';
    main.innerHTML = `<b>${day[0]}월 ${day[1]}일 ${b.weekday} ${b.time} · ${SPACES[b.space].name}</b>`
      + `<span>${b.name} · ${maskPhone(b.phone)} · ${b.hours}시간 · ${b.people}명${extras}</span>`;
    const end = document.createElement('div');
    end.className = 'adm__end';
    const money = document.createElement('span');
    money.className = 'adm__money';
    money.textContent = `${won(b.total)}원`;
    end.append(money);
    if (b.status === 'confirmed') {
      const st = document.createElement('span');
      st.className = 'st st--ok';
      st.textContent = '확정';
      end.append(st);
    } else {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--secondary btn--sm';
      btn.textContent = '확정';
      btn.setAttribute('aria-label', `${b.name}님 ${b.date} ${b.time} 예약 확정`);
      btn.addEventListener('click', () => confirmBooking(b.id));
      end.append(btn);
    }
    li.append(main, end);
    return li;
  }));

  document.getElementById('adm-count').textContent = db.bookings.length;
  const confirmed = db.bookings.filter(b => b.status === 'confirmed');
  document.getElementById('adm-confirmed').textContent = confirmed.length;
  document.getElementById('adm-sum').textContent = won(confirmed.reduce((sum, b) => sum + b.total, 0));

  const log = document.getElementById('adm-log');
  const logEmpty = document.getElementById('adm-log-empty');
  logEmpty.hidden = db.log.length > 0;
  log.replaceChildren(...db.log.slice(0, 6).map(e => {
    const li = document.createElement('li');
    li.className = 'log__item';
    const span = document.createElement('span');
    span.textContent = `${CHANNELS[e.channel].label} · ${e.text}`;
    const time = document.createElement('time');
    time.textContent = e.at;
    li.append(span, time);
    return li;
  }));
  renderWeek();
}

function confirmBooking(id) {
  const booking = db.bookings.find(b => b.id === id);
  if (!booking || booking.status === 'confirmed') return;
  booking.status = 'confirmed';
  automation(booking, 'confirm');
  save();
  renderAdmin();
}

/* ---------- the board opens with the reservations already on the studio's sheet ---------- */
function seed() {
  if (db.seeded) return;
  db.seeded = true;
  const days = nextDays(7);
  const make = (dayIndex, time, space, hours, people, opts, total, name, phone, status, at) => ({
    id: `HN${dayIndex}${time.replace(':', '')}`,
    createdAt: new Date(2026, 11, 3, 9, at).getTime() + dayIndex * 1000,
    date: days[dayIndex].iso,
    weekday: days[dayIndex].w,
    time, space, hours, people, opts, total, name, phone, status,
  });
  db.bookings.push(
    make(5, '17:00', 'c', 4, 3, [], 200000, '이수민', '010-3307-2215', 'pending', 21),
    make(3, '11:00', 'b', 2, 6, ['makeup'], 160000, '박준호', '010-5512-9084', 'pending', 12),
    make(2, '14:00', 'a', 3, 4, ['light', 'retouch'], 260000, '김서연', '010-2841-7730', 'confirmed', 4),
  );
  const log = [
    ['kakao', '김서연님께 접수 알림톡을 보냈습니다', '08:41'],
    ['discord', '#예약 채널에 김서연님 접수를 알렸습니다', '08:41'],
    ['sheets', '예약 시트에 김서연님 3시간 예약을 추가했습니다', '08:40'],
    ['kakao', '김서연님께 확정 알림톡을 보냈습니다', '09:05'],
    ['sheets', '김서연님 행의 상태를 확정으로 바꿨습니다', '09:04'],
    ['discord', '#예약 채널에 박준호님 접수를 알렸습니다', '11:26'],
    ['kakao', '박준호님께 접수 알림톡을 보냈습니다', '11:26'],
  ];
  db.log = log.map(([channel, text, at]) => ({ channel, text, at })).reverse();
  save();
}

/* ---------- form wiring ---------- */
function wire() {
  const form = document.getElementById('bk-form');
  if (!form) return;
  const status = form.querySelector('[data-form-status]');
  const say = text => { if (status) status.textContent = text; };

  form.querySelectorAll('input[name="space"]').forEach(input => {
    input.addEventListener('change', () => {
      state.space = input.value;
      state.time = null;
      renderQuote(); renderTimes();
    });
  });
  form.querySelectorAll('input[name="opt"]').forEach(input => {
    input.addEventListener('change', () => {
      if (input.checked) state.opts.add(input.value); else state.opts.delete(input.value);
      renderQuote();
    });
  });
  form.querySelectorAll('[data-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.step;
      const min = key === 'hours' ? MIN_HOURS : MIN_PEOPLE;
      const max = key === 'hours' ? MAX_HOURS : MAX_PEOPLE;
      state[key] = Math.min(max, Math.max(min, state[key] + Number(btn.dataset.by)));
      state.time = null;
      renderQuote(); renderTimes();
    });
  });

  form.addEventListener('submit', e => {
    if (e.defaultPrevented) return;   // system.js already stopped it over a field
    e.preventDefault();
    const bad = [...form.elements].find(el => el.willValidate && el.type !== 'submit' && !el.checkValidity());
    if (bad) {                       // the page runs without system.js too: say which field, and focus it
      const id = bad.getAttribute('aria-describedby');
      const err = id ? document.getElementById(id) : null;
      if (err) err.hidden = false;
      bad.setAttribute('aria-invalid', 'true');
      bad.focus();
      say('이름과 휴대폰 번호를 다시 확인해 주세요.');
      return;
    }
    if (!state.date || !state.time) {
      document.getElementById('bk-slot-err').hidden = false;
      say('날짜와 시작 시간을 골라 주세요.');
      document.querySelector('#bk-days .chip')?.focus();
      return;
    }
    const { total } = quote();
    const day = DAY_LIST.find(d => d.iso === state.date);
    const booking = {
      id: `HN${Date.now().toString(36).toUpperCase()}`,
      createdAt: Date.now(),
      date: state.date,
      weekday: day ? day.w : '',
      time: state.time,
      space: state.space,
      hours: state.hours,
      people: state.people,
      opts: [...state.opts],
      total,
      name: form.elements.name.value.trim(),
      phone: form.elements.phone.value.trim(),
      status: 'pending',
    };
    db.bookings.unshift(booking);
    automation(booking, 'submit');
    save();
    const picked = state.time;
    state.time = null;
    form.elements.name.value = '';
    form.elements.phone.value = '';
    form.querySelectorAll('input').forEach(el => el.removeAttribute('aria-invalid'));
    form.querySelectorAll('.field__error').forEach(el => { el.hidden = true; });
    renderAdmin(booking.id);
    renderTimes();
    say(`촬영 예약이 접수됐습니다. ${day.m}월 ${day.d}일 ${picked} 건은 관리자 화면에 바로 올라갔습니다.`);
  });
}

/* the space tiles preselect the space before the anchor carries the visitor to the builder */
document.querySelectorAll('[data-space]').forEach(a => {
  a.addEventListener('click', () => {
    state.space = a.dataset.space;
    state.time = null;
    const input = document.querySelector(`input[name="space"][value="${a.dataset.space}"]`);
    if (input) input.checked = true;
    renderQuote(); renderTimes();
  });
});

seed();
wire();
state.date = TODAY;
renderQuote();
renderDays();
renderTimes();
renderAdmin();
