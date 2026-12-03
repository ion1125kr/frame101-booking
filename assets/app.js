/* 프레임101 — 예약·견적 + 운영자 콘솔 (의존성 없음) */
(function () {
  'use strict';

  /* ---------------- 기준 데이터 ---------------- */
  var SPACES = {
    A: { id: 'A', name: 'A홀', full: 'A홀 · 사이클로라마', cap: 6, base: 60000, close: 21 },
    B: { id: 'B', name: 'B홀', full: 'B홀 · 자연광 룸', cap: 4, base: 45000, close: 21 },
    C: { id: 'C', name: 'C홀', full: 'C홀 · 리빙 세트', cap: 6, base: 50000, close: 21 }
  };
  var WEEKEND_EXTRA = 10000;
  var GUEST_EXTRA = 15000;
  var OPTIONS = {
    light: { name: '조명 장비 추가', price: 30000 },
    paper: { name: '배경지 컬러 교체', price: 20000 },
    retouch: { name: '보정 10장', price: 50000 },
    makeup: { name: '메이크업룸 사용', price: 40000 },
    parking: { name: '주차 2대', price: 10000 }
  };
  var STATUS = {
    req: { label: '접수', cls: 'badge--req', step: 0 },
    dep: { label: '입금대기', cls: 'badge--dep', step: 1 },
    conf: { label: '확정', cls: 'badge--conf', step: 2 },
    done: { label: '완료', cls: 'badge--done', step: 3 },
    cancel: { label: '취소', cls: 'badge--cancel', step: 0 }
  };

  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var NOW = new Date();
  var TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
  function ymd(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function isWeekend(s) { var w = parse(s).getDay(); return w === 0 || w === 6; }
  function defaultDate() {
    var d = addDays(TODAY, 2);
    while (d.getDay() === 1) d = addDays(d, 1); // 월요일 정기 휴무
    return ymd(d);
  }
  function md(s) { var d = parse(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function mdShort(s) { var d = parse(s); return (d.getMonth() + 1) + '.' + (d.getDate() < 10 ? '0' : '') + d.getDate(); }
  function won(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function maskPhone(p) {
    var d = p.replace(/[^0-9]/g, '');
    if (d.length === 11) return d.slice(0, 3) + '-****-' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + '-***-' + d.slice(6);
    return p;
  }
  function fmtPhone(v) {
    var d = v.replace(/[^0-9]/g, '').slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length < 11) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }

  /* ---------------- 예약 데이터 ---------------- */
  var seq = 11;
  var bookings = [
    { no: 'FR-2612-001', date: '2026-12-03', start: 10, hours: 3, space: 'A', name: '김서연', phone: '010-2841-7730', guests: 4, opts: ['light', 'retouch'], status: 'conf', created: '12.01 14:22', note: '화보 촬영 · 조명 세팅 30분 전 입장 요청' },
    { no: 'FR-2612-002', date: '2026-12-03', start: 14, hours: 2, space: 'B', name: '박준호', phone: '010-3317-9084', guests: 3, opts: ['makeup'], status: 'done', created: '12.01 09:10', note: '' },
    { no: 'FR-2612-003', date: '2026-12-03', start: 18, hours: 2, space: 'C', name: '이수민', phone: '010-5520-2215', guests: 5, opts: ['paper', 'parking'], status: 'conf', created: '11.30 18:02', note: '브랜드 룩북 · 주차 2대 필요' },
    { no: 'FR-2612-004', date: '2026-12-04', start: 11, hours: 4, space: 'A', name: '정하늘', phone: '010-8891-4412', guests: 6, opts: ['light'], status: 'dep', created: '12.02 11:35', note: '가족 촬영 6인' },
    { no: 'FR-2612-005', date: '2026-12-04', start: 15, hours: 2, space: 'B', name: '최민지', phone: '010-7742-1180', guests: 2, opts: [], status: 'req', created: '12.03 09:41', note: '' },
    { no: 'FR-2612-006', date: '2026-12-05', start: 12, hours: 3, space: 'C', name: '한지우', phone: '010-2205-6671', guests: 4, opts: ['retouch'], status: 'conf', created: '12.01 16:20', note: '보정본 12/9까지 요청' },
    { no: 'FR-2612-007', date: '2026-12-05', start: 16, hours: 2, space: 'A', name: '윤서진', phone: '010-6613-3320', guests: 3, opts: ['paper'], status: 'dep', created: '12.02 20:14', note: '' },
    { no: 'FR-2612-008', date: '2026-12-06', start: 13, hours: 3, space: 'B', name: '강도현', phone: '010-9982-7714', guests: 5, opts: ['makeup', 'parking'], status: 'conf', created: '11.29 13:48', note: '메이크업룸 12:30부터 사용' },
    { no: 'FR-2612-009', date: '2026-12-07', start: 10, hours: 2, space: 'A', name: '조은비', phone: '010-4417-8890', guests: 2, opts: [], status: 'req', created: '12.03 08:12', note: '' },
    { no: 'FR-2612-010', date: '2026-12-08', start: 15, hours: 4, space: 'C', name: '임세아', phone: '010-3358-2246', guests: 6, opts: ['light', 'retouch', 'makeup'], status: 'conf', created: '11.28 10:05', note: '제품 촬영 · 반입 차량 1대' },
    { no: 'FR-2612-011', date: '2026-12-09', start: 11, hours: 2, space: 'B', name: '백지훈', phone: '010-7729-5513', guests: 3, opts: ['paper'], status: 'req', created: '12.03 10:26', note: '' }
  ];
  var logs = [
    { ch: '알림톡', text: '백지훈님 예약 접수 안내를 발송했습니다.', when: '10:26' },
    { ch: '문자', text: '최민지님 예약금 안내를 문자로 대체 발송했습니다.', when: '09:42' },
    { ch: '알림톡', text: '조은비님 예약 접수 안내를 발송했습니다.', when: '08:12' },
    { ch: '알림톡', text: '이수민님 방문 리마인드를 발송했습니다.', when: '어제 10:00' },
    { ch: '이메일', text: '한지우님 세금계산서를 발행했습니다.', when: '어제 09:31' }
  ];

  /* ---------------- 상태 ---------------- */
  var state = {
    space: 'A',
    date: defaultDate(),
    start: 14,
    hours: 2,
    guests: 4,
    opts: [],
    filter: 'all',
    q: '',
    openNo: null
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- 계산 ---------------- */
  function quote(o) {
    o = o || state;
    var sp = SPACES[o.space];
    var lines = [];
    var base = sp.base * o.hours;
    lines.push({ label: sp.name + ' ' + won(sp.base) + '원 × ' + o.hours + '시간', amount: base });
    var weekend = isWeekend(o.date);
    if (weekend) lines.push({ label: '주말 할증 ' + won(WEEKEND_EXTRA) + '원 × ' + o.hours + '시간', amount: WEEKEND_EXTRA * o.hours });
    o.opts.forEach(function (k) { if (OPTIONS[k]) lines.push({ label: OPTIONS[k].name, amount: OPTIONS[k].price }); });
    var extra = Math.max(0, o.guests - sp.cap);
    if (extra) lines.push({ label: '정원 초과 ' + extra + '명', amount: extra * GUEST_EXTRA });
    var supply = lines.reduce(function (a, l) { return a + l.amount; }, 0);
    var vat = Math.round(supply * 0.1);
    var total = supply + vat;
    return { lines: lines, supply: supply, vat: vat, total: total, deposit: Math.round(total * 0.3), balance: total - Math.round(total * 0.3), weekend: weekend, extra: extra };
  }
  function closeHour(date) { return isWeekend(date) ? 20 : 21; }
  function slotHours(date) {
    var last = closeHour(date) - 1;
    var out = [];
    for (var h = 10; h <= last; h++) out.push(h);
    return out;
  }
  function isPast(date, h) {
    if (date !== ymd(TODAY)) return false;
    return h <= NOW.getHours();
  }
  function overlaps(date, space, start, hours, skipNo) {
    return bookings.some(function (b) {
      return b.no !== skipNo && b.date === date && b.space === space && b.status !== 'cancel' &&
        b.start < start + hours && start < b.start + b.hours;
    });
  }
  function slotState(date, h) {
    if (isPast(date, h)) return 'past';
    if (h + state.hours > closeHour(date)) return 'late';
    if (overlaps(date, state.space, h, state.hours)) return 'taken';
    return 'free';
  }
  function freeCount(date, space, hours) {
    return slotHours(date).filter(function (h) {
      if (date === ymd(TODAY) && h <= NOW.getHours()) return false;
      if (h + hours > closeHour(date)) return false;
      return !overlaps(date, space, h, hours);
    }).length;
  }
  function hh(h) { return (h < 10 ? '0' : '') + h + ':00'; }

  /* ---------------- 토스트 ---------------- */
  function toast(msg, sub, action) {
    var box = $('#toasts');
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<svg><use href="#i-check"/></svg><div><span>' + msg + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
    if (action) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = action.label;
      b.addEventListener('click', function () { action.fn(); el.remove(); });
      el.appendChild(b);
    }
    box.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, 3800);
    setTimeout(function () { el.remove(); }, 4100);
  }

  /* ---------------- 예약 폼 ---------------- */
  function renderDates() {
    var box = $('#dates');
    box.innerHTML = '';
    for (var i = 0; i < 14; i++) {
      var d = addDays(TODAY, i);
      var s = ymd(d);
      var w = d.getDay();
      var closed = w === 1;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'date' + (w === 0 ? ' is-sun' : '') + (w === 6 ? ' is-sat' : '') + (closed ? ' is-closed' : '');
      b.setAttribute('aria-pressed', s === state.date ? 'true' : 'false');
      b.dataset.date = s;
      if (closed) b.disabled = true;
      var free = closed ? 0 : freeCount(s, state.space, state.hours);
      b.innerHTML = '<span class="date__dow">' + DOW[w] + '</span><span class="date__day num">' + d.getDate() + '</span><span class="date__free">' + (closed ? '휴무' : (free ? '잔여 ' + free : '마감')) + '</span>';
      b.addEventListener('click', function () {
        state.date = this.dataset.date;
        if (slotState(state.date, state.start) !== 'free') state.start = null;
        renderDates(); renderSlots(); renderQuote();
      });
      box.appendChild(b);
    }
  }

  function renderSlots() {
    var box = $('#slots');
    box.innerHTML = '';
    slotHours(state.date).forEach(function (h) {
      var st = slotState(state.date, h);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.setAttribute('aria-pressed', state.start === h ? 'true' : 'false');
      if (st !== 'free') b.disabled = true;
      b.innerHTML = '<span class="slot__t">' + hh(h) + '</span>' + (st === 'free' ? '' : '<span class="slot__s">' + (st === 'past' ? '지난 시간' : '마감') + '</span>');
      b.addEventListener('click', function () {
        state.start = h;
        renderSlots(); renderQuote();
      });
      box.appendChild(b);
    });
    var note = $('#dow-note');
    var w = parse(state.date).getDay();
    note.textContent = DOW[w] + '요일' + (isWeekend(state.date) ? ' · 주말 요금 적용' : ' · 평일 요금');
  }

  function renderQuote() {
    var q = quote();
    var sp = SPACES[state.space];
    $('#q-title').textContent = sp.name + ' · ' + state.hours + '시간';
    var when = md(state.date) + ' (' + DOW[parse(state.date).getDay()] + ') ';
    when += state.start === null ? '시간 미선택' : hh(state.start) + '–' + hh(state.start + state.hours);
    when += ' · ' + state.guests + '명';
    $('#q-when').textContent = when;

    var ul = $('#q-lines');
    ul.innerHTML = '';
    if (!q.lines.length) {
      ul.innerHTML = '<li class="empty"><span>옵션을 선택하면 여기에 표시됩니다.</span><span></span></li>';
    }
    q.lines.forEach(function (l) {
      var li = document.createElement('li');
      li.innerHTML = '<span>' + l.label + '</span><span>' + won(l.amount) + '원</span>';
      ul.appendChild(li);
    });

    $('#q-supply').textContent = won(q.supply) + '원';
    $('#q-vat').textContent = won(q.vat) + '원';
    $('#q-total').innerHTML = won(q.total) + '<small>원</small>';
    $('#q-deposit').textContent = won(q.deposit) + '원';
    $('#q-balance').textContent = won(q.balance) + '원';

    var ok = state.start !== null && q.total > 0;
    $('#btn-submit').disabled = !ok;
    $('#btn-submit-m').disabled = !ok;
    $('#mbar-total').textContent = won(q.total) + '원';
    $('#mbar-sub').textContent = sp.name + ' · ' + state.hours + '시간 · ' + state.guests + '명' + (state.start === null ? ' · 시간 미선택' : '');

    var end = $('#end-note');
    if (state.start === null) {
      end.textContent = '시작 시간을 선택해 주세요.';
      end.style.color = 'var(--danger)';
    } else {
      end.textContent = hh(state.start) + ' 시작 · ' + hh(state.start + state.hours) + ' 종료' + (isWeekend(state.date) ? ' · 주말 운영 20:00 마감' : '');
      end.style.color = '';
    }
  }

  function syncFormToState() {
    var sp = $('input[name="space"]:checked');
    if (sp) state.space = sp.value;
    state.opts = $$('input[name="opt"]:checked').map(function (i) { return i.value; });
    $('#hours-out').textContent = state.hours + '시간';
    $('#guests-out').textContent = state.guests + '명';
    $('#hours-minus').disabled = state.hours <= 2;
    $('#hours-plus').disabled = state.hours >= 6;
    $('#guests-minus').disabled = state.guests <= 1;
    $('#guests-plus').disabled = state.guests >= 10;
  }

  function onChange() {
    syncFormToState();
    if (state.start !== null && slotState(state.date, state.start) !== 'free') state.start = null;
    renderDates(); renderSlots(); renderQuote();
  }

  /* ---------------- 접수 ---------------- */
  function nextNo() {
    seq += 1;
    var d = new Date();
    var p = (d.getMonth() + 1);
    return 'FR-' + String(d.getFullYear()).slice(2) + (p < 10 ? '0' + p : p) + '-' + ('00' + seq).slice(-3);
  }
  function validate() {
    var ok = true;
    var name = $('#f-name');
    var phone = $('#f-phone');
    var wrapName = name.closest('.field');
    var wrapPhone = phone.closest('.field');
    wrapName.classList.remove('is-bad');
    wrapPhone.classList.remove('is-bad');
    if (name.value.trim().length < 2) { wrapName.classList.add('is-bad'); ok = false; }
    var digits = phone.value.replace(/[^0-9]/g, '');
    if (!/^01[0-9]{8,9}$/.test(digits)) { wrapPhone.classList.add('is-bad'); ok = false; }
    var agree = $('#agree');
    $('#agree-wrap').classList.toggle('is-bad', !agree.checked);
    if (!agree.checked) ok = false;
    if (!ok) {
      var first = $('.field.is-bad') || $('#agree-wrap');
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('입력 내용을 확인해 주세요.', '이름·휴대폰·규정 동의는 필수 항목입니다.');
    }
    return ok;
  }

  function submitBooking(e) {
    if (e) e.preventDefault();
    if (state.start === null) { toast('시작 시간을 선택해 주세요.'); return; }
    if (!validate()) return;
    var q = quote();
    var b = {
      no: nextNo(),
      date: state.date,
      start: state.start,
      hours: state.hours,
      space: state.space,
      name: $('#f-name').value.trim(),
      phone: fmtPhone($('#f-phone').value),
      guests: state.guests,
      opts: state.opts.slice(),
      status: 'req',
      created: ('0' + (new Date().getMonth() + 1)).slice(-2) + '.' + ('0' + new Date().getDate()).slice(-2) + ' ' + ('0' + new Date().getHours()).slice(-2) + ':' + ('0' + new Date().getMinutes()).slice(-2),
      note: $('#f-note').value.trim(),
      email: $('#f-email').value.trim()
    };
    bookings.unshift(b);
    logs.unshift({ ch: '알림톡', text: b.name + '님 예약 접수 안내를 발송했습니다.', when: '방금' });
    renderAdmin();
    showDone(b, q);
    toast('예약이 접수되었습니다.', b.no + ' · 운영자 확인 후 예약금 안내를 보냅니다.');
  }

  function showDone(b, q) {
    var panel = $('#quote-panel');
    panel.innerHTML =
      '<div class="done">' +
      '<div class="done__ic"><svg><use href="#i-check"/></svg></div>' +
      '<h3>예약이 접수되었습니다</h3>' +
      '<p>운영자 확인 후 예약금 안내를 알림톡으로 보냅니다. 입금이 확인되면 예약이 확정됩니다.</p>' +
      '<dl>' +
      '<div><dt>예약번호</dt><dd>' + b.no + '</dd></div>' +
      '<div><dt>이용 일시</dt><dd>' + md(b.date) + ' (' + DOW[parse(b.date).getDay()] + ') ' + hh(b.start) + '–' + hh(b.start + b.hours) + '</dd></div>' +
      '<div><dt>홀 · 인원</dt><dd>' + SPACES[b.space].name + ' · ' + b.guests + '명</dd></div>' +
      '<div><dt>합계 (부가세 포함)</dt><dd>' + won(q.total) + '원</dd></div>' +
      '<div><dt>예약금 30%</dt><dd>' + won(q.deposit) + '원</dd></div>' +
      '</dl>' +
      '<button class="btn btn--primary btn--block" type="button" id="done-admin">관리자 콘솔에서 확인</button>' +
      '<button class="btn btn--block" type="button" id="done-new">새 예약 입력</button>' +
      '</div>';
    $('#done-admin').addEventListener('click', function () {
      location.hash = '#admin';
      setPane('bookings');
      var row = $('#adm-rows [data-no="' + b.no + '"]');
      if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('#done-new').addEventListener('click', resetForm);
    $('#mbar').style.display = 'none';
  }

  var quoteHTML = '';
  function resetForm() {
    $('#book-form').reset();
    state.start = 14; state.hours = 2; state.guests = 4; state.opts = [];
    state.space = 'A';
    state.date = defaultDate();
    if (slotState(state.date, state.start) !== 'free') state.start = null;
    $('#quote-panel').innerHTML = quoteHTML;
    $('#mbar').style.display = '';
    bindQuoteButtons();
    syncFormToState(); renderDates(); renderSlots(); renderQuote();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function bindQuoteButtons() {
    var s = $('#btn-submit');
    if (s) s.addEventListener('click', submitBooking);
  }

  /* ---------------- 운영자 콘솔 ---------------- */
  function activeBookings() { return bookings.filter(function (b) { return b.status !== 'cancel'; }); }

  function renderKPI() {
    var today = activeBookings().filter(function (b) { return b.date === ymd(TODAY); });
    var wait = activeBookings().filter(function (b) { return b.status === 'req' || b.status === 'dep'; });
    var start = ymd(TODAY), end = ymd(addDays(TODAY, 6));
    var week = activeBookings().filter(function (b) { return b.date >= start && b.date <= end && (b.status === 'conf' || b.status === 'done'); });
    var sales = week.reduce(function (a, b) { return a + quote({ space: b.space, date: b.date, hours: b.hours, guests: b.guests, opts: b.opts }).total; }, 0);
    var due = week.reduce(function (a, b) {
      if (b.status !== 'conf') return a;
      var t = quote({ space: b.space, date: b.date, hours: b.hours, guests: b.guests, opts: b.opts }).total;
      return a + (t - Math.round(t * 0.3));
    }, 0);
    $('#kpi-today').innerHTML = today.length + '<small>건</small>';
    $('#kpi-wait').innerHTML = wait.length + '<small>건</small>';
    $('#kpi-sales').innerHTML = won(sales) + '<small>원</small>';
    $('#kpi-due').innerHTML = won(due) + '<small>원</small>';
    $('#kpi-today-delta').textContent = today.length ? '+' + today.filter(function (b) { return b.status === 'conf'; }).length + ' 확정' : '없음';

    var freeToday = freeCount(ymd(TODAY), 'A', 2);
    var el = $('[data-today-free]');
    if (el) el.innerHTML = freeToday + '<small>타임</small>';
  }

  function renderTimetable() {
    var start = ymd(TODAY);
    var days = [];
    for (var i = 0; i < 7; i++) days.push(start && ymd(addDays(TODAY, i)));
    var thead = $('#tt thead'), tbody = $('#tt tbody');
    var html = '<tr><th></th>';
    days.forEach(function (d) {
      var dt = parse(d);
      html += '<th class="' + (d === ymd(TODAY) ? 'is-today' : '') + '">' + DOW[dt.getDay()] + '<span>' + mdShort(d) + '</span></th>';
    });
    html += '</tr>';
    thead.innerHTML = html;

    var rows = '';
    for (var h = 10; h <= 20; h++) {
      rows += '<tr><td class="t">' + hh(h) + '</td>';
      days.forEach(function (d) {
        var list = bookings.filter(function (b) { return b.date === d && b.start === h && b.status !== 'cancel'; });
        var cell = '';
        list.forEach(function (b) {
          var cls = 'chip';
          var label = '<b>' + SPACES[b.space].name + '</b> ' + b.name.slice(0, 4);
          var time = hh(b.start) + '–' + hh(b.start + b.hours);
          if (b.status === 'req' || b.status === 'dep') cls += ' chip--wait';
          else if (b.status === 'done') cls += ' chip--done';
          else if (b.space === 'B') cls += ' chip--b';
          else if (b.space === 'C') cls += ' chip--c';
          cell += '<button type="button" class="' + cls + '" data-no="' + b.no + '" title="' + label + ' · ' + time + '">' + '<span class="chip__n">' + label + '</span><span class="chip__t">' + time + '</span></button>';
        });
        rows += '<td class="' + (list.length ? 'has' : '') + '">' + cell + '</td>';
      });
      rows += '</tr>';
    }
    tbody.innerHTML = rows;
    $$('#tt .chip').forEach(function (c) { c.addEventListener('click', function () { openDrawer(this.dataset.no); }); });
    $('#tt-range').textContent = mdShort(days[0]) + ' – ' + mdShort(days[6]);

    var tm = '';
    days.forEach(function (d) {
      var dt = parse(d);
      var list = bookings.filter(function (b) { return b.date === d && b.status !== 'cancel'; })
        .sort(function (a, b) { return a.start - b.start; });
      tm += '<div class="ttm__day' + (d === ymd(TODAY) ? ' is-today' : '') + '"><b>' + DOW[dt.getDay()] + '</b><span class="dt">' + mdShort(d) + '</span><span>' + (d === ymd(TODAY) ? '오늘' : '') + '</span><span class="n">' + (list.length ? list.length + '건' : '') + '</span></div>';
      if (!list.length) { tm += '<div class="ttm__empty">예약 없음</div>'; return; }
      list.forEach(function (b) {
        var st = STATUS[b.status];
        tm += '<button type="button" class="ttm__row" data-no="' + b.no + '"><span class="t">' + hh(b.start) + '–' + hh(b.start + b.hours) + '</span><span class="h">' + SPACES[b.space].name + '</span><span class="nm">' + b.name + '</span><span class="badge ' + st.cls + '"><i></i>' + st.label + '</span></button>';
      });
    });
    $('#tt-mobile').innerHTML = tm;
    $$('#tt-mobile .ttm__row').forEach(function (c) { c.addEventListener('click', function () { openDrawer(this.dataset.no); }); });
  }

  function rowHTML(b) {
    var q = quote({ space: b.space, date: b.date, hours: b.hours, guests: b.guests, opts: b.opts });
    var st = STATUS[b.status];
    return '<button type="button" class="row" data-no="' + b.no + '">' +
      '<span class="r-no"><b>' + b.no + '</b><span class="sub">' + b.hours + '시간 · ' + b.guests + '명</span></span>' +
      '<span class="r-when"><b class="num">' + mdShort(b.date) + ' (' + DOW[parse(b.date).getDay()] + ') ' + hh(b.start) + '</b><span class="sub">' + SPACES[b.space].full + '</span></span>' +
      '<span class="r-who"><b>' + b.name + '</b><span class="sub num">' + maskPhone(b.phone) + '</span></span>' +
      '<span class="r-amt num">' + won(q.total) + '원</span>' +
      '<span class="r-state"><span class="badge ' + st.cls + '"><i></i>' + st.label + '</span></span>' +
      '<span class="r-cta">상세 <span aria-hidden="true">→</span></span>' +
      '</button>';
  }

  function renderTable() {
    var q = state.q.trim().toLowerCase();
    var list = bookings.filter(function (b) {
      if (state.filter === 'all' && b.status === 'cancel') return true;
      if (state.filter !== 'all' && b.status !== state.filter) return false;
      if (!q) return true;
      return (b.name + b.phone + b.no).toLowerCase().indexOf(q) >= 0;
    });
    list.sort(function (a, b) { return a.date === b.date ? a.start - b.start : (a.date < b.date ? -1 : 1); });
    var box = $('#adm-rows');
    if (!list.length) {
      box.innerHTML = '<div class="empty"><b>조건에 맞는 예약이 없습니다</b>검색어나 상태 필터를 바꿔 보세요.</div>';
    } else {
      box.innerHTML = list.map(rowHTML).join('');
      $$('#adm-rows .row').forEach(function (r) { r.addEventListener('click', function () { openDrawer(this.dataset.no); }); });
    }
    $('#row-count').textContent = list.length;
    var counts = { all: bookings.length, req: 0, dep: 0, conf: 0, done: 0 };
    bookings.forEach(function (b) { if (counts[b.status] !== undefined) counts[b.status]++; });
    $$('#filter-tabs [data-cnt]').forEach(function (e) { e.textContent = counts[e.dataset.cnt]; });
  }

  function logItem(l) {
    return '<li><span class="ch">' + l.ch + '</span><p>' + l.text + '<time>' + l.when + '</time></p></li>';
  }
  function renderLog() {
    $('#log-list').innerHTML = logs.slice(0, 6).map(logItem).join('');
    var nl = $('#notify-log');
    if (nl) nl.innerHTML = logs.slice(0, 10).map(logItem).join('');
  }

  function renderTodo() {
    var dep = bookings.filter(function (b) { return b.status === 'dep'; }).length;
    var req = bookings.filter(function (b) { return b.status === 'req'; }).length;
    var today = bookings.filter(function (b) { return b.date === ymd(TODAY) && b.status !== 'cancel'; }).sort(function (a, b) { return a.start - b.start; });
    var next = today.filter(function (b) { return b.start >= NOW.getHours(); })[0];
    var html = '';
    if (dep) html += '<li><span>예약금 입금 확인</span><span class="cnt">' + dep + '</span></li>';
    if (req) html += '<li><span>예약금 안내 발송</span><span class="cnt">' + req + '</span></li>';
    if (next) html += '<li><span>' + hh(next.start) + ' ' + SPACES[next.space].name + ' · ' + next.name + '</span><span class="cnt">오늘</span></li>';
    html += '<li><span>12/9 보정본 납품</span><span class="cnt">1</span></li>';
    $('#todo-list').innerHTML = html;
  }

  function amountOf(b) {
    return quote({ space: b.space, date: b.date, hours: b.hours, guests: b.guests, opts: b.opts }).total;
  }
  function renderSettle() {
    var paid = activeBookings().filter(function (b) { return b.status === 'conf' || b.status === 'done'; });
    var all = paid.reduce(function (a, b) { return a + amountOf(b); }, 0);
    var dep = Math.round(all * 0.3);
    if ($('#st-sales')) {
      $('#st-sales').innerHTML = won(all) + '<small>원</small>';
      $('#st-dep').innerHTML = won(dep) + '<small>원</small>';
      $('#st-due').innerHTML = won(all - dep) + '<small>원</small>';
    }
    var weeks = [
      { label: '12.01 – 12.06', from: '2026-12-01', to: '2026-12-06' },
      { label: '12.07 – 12.13', from: '2026-12-07', to: '2026-12-13' }
    ];
    $('#settle-body').innerHTML = weeks.map(function (w) {
      var list = paid.filter(function (b) { return b.date >= w.from && b.date <= w.to; });
      var total = list.reduce(function (a, b) { return a + amountOf(b); }, 0);
      var d = Math.round(total * 0.3);
      return '<tr><td class="strong">' + w.label + '</td><td class="num">' + list.length + '건</td><td class="num strong">' + won(total) + '원</td><td class="num">' + won(d) + '원</td><td class="num">' + won(total - d) + '원</td><td>확정·완료 기준</td></tr>';
    }).join('');

    // daily chart for the current month up to 13th
    var days = [];
    for (var i = 1; i <= 13; i++) {
      var d = '2026-12-' + (i < 10 ? '0' + i : i);
      days.push({ d: d, v: paid.filter(function (b) { return b.date === d; }).reduce(function (a, b) { return a + amountOf(b); }, 0) });
    }
    var max = Math.max.apply(null, days.map(function (x) { return x.v; }).concat([1]));
    $('#settle-chart').innerHTML = days.map(function (x) {
      var h = x.v ? Math.max(6, Math.round(x.v / max * 100)) : 0;
      return '<div class="chart__col"><div class="chart__bar' + (x.v ? '' : ' is-0') + '" style="height:' + (h || 2) + '%" title="' + won(x.v) + '원"></div><span class="chart__d">' + Number(x.d.slice(8)) + '</span></div>';
    }).join('');

    var halls = ['A', 'B', 'C'].map(function (k) {
      var list = paid.filter(function (b) { return b.space === k; });
      return { k: k, n: list.length, v: list.reduce(function (a, b) { return a + amountOf(b); }, 0) };
    });
    $('#settle-halls').innerHTML = halls.map(function (h) {
      var pct = all ? Math.round(h.v / all * 100) : 0;
      return '<tr><td class="strong">' + SPACES[h.k].full + '</td><td class="num">' + h.n + '건</td><td class="num strong">' + won(h.v) + '원</td><td class="num">' + pct + '%</td></tr>';
    }).join('');
  }

  function renderAdmin() {
    renderKPI(); renderTimetable(); renderTable(); renderLog(); renderTodo(); renderSettle();
  }

  /* ---------------- 드로어 ---------------- */
  function openDrawer(no) {
    var b = bookings.filter(function (x) { return x.no === no; })[0];
    if (!b) return;
    state.openNo = no;
    var q = quote({ space: b.space, date: b.date, hours: b.hours, guests: b.guests, opts: b.opts });
    var st = STATUS[b.status];
    var step = st.step;
    var steps = ['접수', '입금대기', '확정', '완료'];
    var html = '<div class="stepline">';
    steps.forEach(function (s, i) {
      if (i) html += '<span class="bar"></span>';
      html += '<li class="' + (i <= step && b.status !== 'cancel' ? 'on' : '') + '"><i>' + (i < step || (i === step && b.status === 'done') ? '✓' : (i + 1)) + '</i>' + s + '</li>';
    });
    html += '</div>';

    html += '<div class="dlgrid">' +
      '<div><dt>이용 일시</dt><dd class="num">' + md(b.date) + ' ' + hh(b.start) + '–' + hh(b.start + b.hours) + '</dd></div>' +
      '<div><dt>홀</dt><dd>' + SPACES[b.space].full + '</dd></div>' +
      '<div><dt>인원</dt><dd>' + b.guests + '명</dd></div>' +
      '<div><dt>예약금</dt><dd class="num">' + won(q.deposit) + '원</dd></div>' +
      '</div>';

    html += '<div class="sub-h">예약자</div><dl class="dl">' +
      '<div><dt>이름</dt><dd>' + b.name + '</dd></div>' +
      '<div><dt>휴대폰</dt><dd class="num">' + b.phone + '</dd></div>' +
      (b.email ? '<div><dt>이메일</dt><dd>' + b.email + '</dd></div>' : '') +
      '<div><dt>접수</dt><dd>' + b.created + '</dd></div>' +
      '</dl>';

    html += '<div class="sub-h">금액</div><dl class="dl">';
    q.lines.forEach(function (l) {
      html += '<div><dt>' + l.label + '</dt><dd>' + won(l.amount) + '원</dd></div>';
    });
    html += '<div><dt>공급가액</dt><dd>' + won(q.supply) + '원</dd></div>' +
      '<div><dt>부가세 (10%)</dt><dd>' + won(q.vat) + '원</dd></div>' +
      '<div><dt>합계</dt><dd class="big">' + won(q.total) + '원</dd></div></dl>';

    if (b.note) { html += '<div class="sub-h">요청사항</div><p class="memo">' + b.note + '</p>'; }
    html += '<div class="sub-h">처리 기록</div><p class="memo" style="background:#fff;border-style:dashed">' + b.created + ' 예약 접수 (웹) · 운영자 확인 대기</p>';

    $('#dw-title').textContent = '예약 ' + b.no;
    $('#dw-body').innerHTML = html;

    var foot = '';
    if (b.status === 'req') {
      foot = '<button class="btn" type="button" data-act="dep">예약금 안내 발송</button><button class="btn btn--primary" type="button" data-act="conf">입금 확인 · 확정</button>';
    } else if (b.status === 'dep') {
      foot = '<button class="btn" type="button" data-act="cancel">예약 취소</button><button class="btn btn--primary" type="button" data-act="conf">입금 확인 · 확정</button>';
    } else if (b.status === 'conf') {
      foot = '<button class="btn" type="button" data-act="resend">확정 안내 재발송</button><button class="btn" type="button" data-act="cancel">예약 취소</button>';
    } else {
      foot = '<button class="btn" type="button" data-act="close">닫기</button>';
    }
    $('#dw-foot').innerHTML = foot;
    $$('#dw-foot [data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () { drawerAction(btn.dataset.act, b); });
    });

    $('#drawer').classList.add('on');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('on');
  }

  function closeDrawer() {
    $('#drawer').classList.remove('on');
    $('#drawer').setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('on');
    state.openNo = null;
  }

  function drawerAction(act, b) {
    if (act === 'close') return closeDrawer();
    if (act === 'dep') {
      b.status = 'dep';
      logs.unshift({ ch: '알림톡', text: b.name + '님 예약금 안내를 발송했습니다. (24시간 내 입금)', when: '방금' });
      toast('예약금 안내를 발송했습니다.', b.no + ' · 입금 기한 24시간');
    }
    if (act === 'conf') {
      b.status = 'conf';
      logs.unshift({ ch: '알림톡', text: b.name + '님 예약 확정 안내를 발송했습니다.', when: '방금' });
      toast('예약을 확정했습니다.', b.no + ' · 확정 안내 알림톡 발송');
    }
    if (act === 'resend') {
      logs.unshift({ ch: '알림톡', text: b.name + '님 확정 안내를 재발송했습니다.', when: '방금' });
      toast('확정 안내를 재발송했습니다.');
    }
    if (act === 'cancel') {
      var prev = b.status;
      b.status = 'cancel';
      logs.unshift({ ch: '문자', text: b.name + '님 예약 취소 처리 · 환불 규정 안내를 발송했습니다.', when: '방금' });
      toast('예약을 취소했습니다.', b.no + ' · 취소 안내 발송', {
        label: '실행 취소', fn: function () { b.status = prev; renderAdmin(); toast('취소를 되돌렸습니다.', b.no); }
      });
      closeDrawer(); renderAdmin(); return;
    }
    renderAdmin();
    openDrawer(b.no);
  }

  /* ---------------- 뷰 전환 ---------------- */
  function setView(view) {
    var book = view !== 'admin';
    document.body.classList.toggle('is-admin', !book);
    $('#view-book').hidden = !book;
    $('#view-admin').hidden = book;
    $('#mbar').style.display = book ? '' : 'none';
    $$('[data-nav]').forEach(function (a) {
      var target = a.dataset.nav;
      var current = (view === 'admin') ? target === 'admin' : target === 'book';
      if (target === 'rates' || target === 'guide') current = false;
      if (current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }
  function setPane(pane) {
    var map = { dashboard: '대시보드', bookings: '예약 관리', settle: '정산', notify: '알림 발송' };
    $$('.side [data-pane]').forEach(function (a) {
      if (a.dataset.pane === pane) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#adm-title').textContent = map[pane] || '대시보드';
    var dash = pane === 'dashboard' || pane === 'bookings';
    $('#kpis').hidden = !dash;
    $('#adm-grid').hidden = !dash;
    $('#card-bookings').hidden = pane !== 'bookings' && pane !== 'dashboard';
    $('#pane-settle').hidden = pane !== 'settle';
    $('#pane-notify').hidden = pane !== 'notify';
    if (pane === 'settle') renderSettle();
  }

  function route() {
    var h = location.hash.replace('#', '') || 'book';
    if (h === 'admin') { setView('admin'); renderAdmin(); }
    else {
      setView('book');
      if (h === 'rates' || h === 'guide') {
        var el = document.getElementById(h);
        if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
      }
    }
  }

  /* ---------------- 초기화 ---------------- */
  function init() {
    quoteHTML = $('#quote-panel').innerHTML;

    $$('input[name="space"]').forEach(function (i) { i.addEventListener('change', onChange); });
    $$('input[name="opt"]').forEach(function (i) { i.addEventListener('change', onChange); });
    $('#hours-minus').addEventListener('click', function () { if (state.hours > 2) { state.hours--; onChange(); } });
    $('#hours-plus').addEventListener('click', function () { if (state.hours < 6) { state.hours++; onChange(); } });
    $('#guests-minus').addEventListener('click', function () { if (state.guests > 1) { state.guests--; onChange(); } });
    $('#guests-plus').addEventListener('click', function () { if (state.guests < 10) { state.guests++; onChange(); } });
    $('#f-phone').addEventListener('input', function () { this.value = fmtPhone(this.value); });
    $('#agree').addEventListener('change', function () { if (this.checked) $('#agree-wrap').classList.remove('is-bad'); });

    $('#book-form').addEventListener('submit', submitBooking);
    bindQuoteButtons();

    $('#adm-search').addEventListener('input', function () { state.q = this.value; renderTable(); });
    $('#adm-search-top').addEventListener('input', function () {
      state.q = this.value; $('#adm-search').value = this.value; renderTable();
    });
    $$('#filter-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.filter = b.dataset.filter;
        $$('#filter-tabs button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        renderTable();
      });
    });
    $$('.side [data-pane], #adm-grid [data-pane]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); location.hash = '#admin'; setPane(a.dataset.pane); });
    });
    $('#dw-close').addEventListener('click', closeDrawer);
    $('#scrim').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('#drawer').classList.contains('on')) closeDrawer(); });
    $$('[data-dismiss="notice"]').forEach(function (b) {
      b.addEventListener('click', function () { $('#notice').style.display = 'none'; docSettings(); });
    });
    $$('#seg-range button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#seg-range button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        toast(b.textContent + ' 기준으로 집계했습니다.', '데모에서는 이번 주 데이터만 표시합니다.');
      });
    });

    syncFormToState();
    renderDates();
    renderSlots();
    renderQuote();
    renderAdmin();
    window.addEventListener('hashchange', route);
    route();
  }
  function docSettings() {}

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
