  let state = {
    theme: 'dark',
    user: null,
    activeTab: 'overview',
    ielts: '5.5',
    stdCourses: [],
    stdSubTab: 'grid',
    stdSelected: 'NUR 313',
    stdSearch: '', stdYear: 'all', stdBlock: 'all', stdBottleneckOnly: false, stdShowSummer: true, stdElecSearch: '',
    customSemesters: [],
    customPlan: [],
    customYearFilter: 'all',
    bankSearch: '', bankFilter: 'unplaced', bankBlock: 'all', bankTargetSem: 1,
    isDirty: false,
    savedProfilePlan: { courses: [], semesters: [], ielts: '5.5', savedAt: null },
    ovSearch: '',
    simUseStandardFallback: false,
    simScenario: 'course',
    simCourseCode: '',
    simDelayTerms: 1,
    simIeltsTarget: '6.0',
    simIeltsDelay: 1,
    // Advisor Workspace State
    advisorRoster: [],
    advSelectedId: null,
    advSearch: '',
    advFilter: 'all',
    advSelectedCourse: null
  };

  let dragCode = null;
  let dragSource = null;
  let toastTimer = null;

  // ==================== HELPERS & THEME ====================
  const $ = id => document.getElementById(id);
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  function ieltsNum(v) {
    const s = String(v || '');
    if (s.includes('6.0')) return 6.0;
    if (s.includes('5.5')) return 5.5;
    return 0;
  }
  const roleLabel = r => r === 'advisor' ? 'Cố vấn / Giảng viên' : 'Sinh viên';

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    try { localStorage.setItem(THEME_KEY, state.theme); } catch {}
    const isLight = state.theme === 'light';
    if ($('btnSideTheme')) $('btnSideTheme').textContent = isLight ? '🌙 Chuyển sang nền Tối' : '☀️ Chuyển sang nền Sáng';
    if ($('btnRailTheme')) $('btnRailTheme').textContent = isLight ? '🌙' : '☀️';
    if ($('btnMobileTheme')) $('btnMobileTheme').textContent = isLight ? '🌙' : '☀️';
  }

  function showToast(msg) {
    const el = $('toastBox');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function copyText(text, customMsg = 'Đã sao chép vào bộ nhớ tạm!') {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(customMsg); }
    catch { showToast('Không thể sao chép tự động.'); }
    document.body.removeChild(ta);
  }

  function getActiveStorageKey() {
    return state.user && state.user.email
      ? `${STORAGE_KEY}_${state.user.email.toLowerCase()}`
      : STORAGE_KEY;
  }

  function getAdvisorRosterKey() {
    const email = (state.user && state.user.email) ? state.user.email.toLowerCase() : 'default';
    return `eiu_nurpath_advisor_roster_${email}`;
  }

  function persistAll() {
    try {
      localStorage.setItem(getActiveStorageKey(), JSON.stringify({
        profile: state.user,
        ielts: state.ielts,
        stdCourses: state.stdCourses,
        customSemesters: state.customSemesters,
        customPlan: state.customPlan,
        savedProfilePlan: state.savedProfilePlan
      }));
    } catch (e) { console.warn('Save error:', e); }
  }

  function persistAdvisorRoster() {
    try {
      localStorage.setItem(getAdvisorRosterKey(), JSON.stringify(state.advisorRoster));
    } catch (e) { console.warn('Save roster error:', e); }
  }

  function loadAccountData() {
    try {
      const raw = localStorage.getItem(getActiveStorageKey());
      if (raw) {
        const d = JSON.parse(raw);
        state.ielts = d.ielts || '5.5';
        state.stdCourses = Array.isArray(d.stdCourses) && d.stdCourses.length ? d.stdCourses : clone(DEFAULT_COURSES);
        state.customSemesters = Array.isArray(d.customSemesters) && d.customSemesters.length ? d.customSemesters : clone(DEFAULT_SEMESTERS_16);
        state.customPlan = Array.isArray(d.customPlan) ? d.customPlan : [];
        state.savedProfilePlan = d.savedProfilePlan && Array.isArray(d.savedProfilePlan.courses)
          ? d.savedProfilePlan : { courses: [], semesters: clone(DEFAULT_SEMESTERS_16), ielts: state.ielts, savedAt: null };
        state.isDirty = false;
      } else {
        resetInMemoryData();
      }
    } catch {
      resetInMemoryData();
    }

    try {
      const rRaw = localStorage.getItem(getAdvisorRosterKey());
      state.advisorRoster = rRaw ? JSON.parse(rRaw) : [];
      if (!Array.isArray(state.advisorRoster)) state.advisorRoster = [];
      state.advSelectedId = state.advisorRoster[0]?.id || null;
    } catch {
      state.advisorRoster = [];
      state.advSelectedId = null;
    }
  }

  function resetInMemoryData() {
    state.ielts = '5.5';
    state.stdCourses = clone(DEFAULT_COURSES);
    state.customSemesters = clone(DEFAULT_SEMESTERS_16);
    state.customPlan = [];
    state.savedProfilePlan = { courses: [], semesters: clone(DEFAULT_SEMESTERS_16), ielts: '5.5', savedAt: null };
    state.isDirty = false;
  }

  function getAllCatalogCourses() {
    const map = {};
    state.stdCourses.forEach(c => { map[c.code] = {...c}; });
    ELECTIVE_GROUPS.forEach(g => {
      g.options.forEach(o => {
        if (!map[o.code]) {
          map[o.code] = {
            code:o.code, name:o.name, credits:o.credits, lt:o.lt, th:o.th,
            slot:1, block:g.block, prereq:clone(o.prereq), coreq:[], prevStudy:[], equiv:clone(o.equiv), ielts:o.ielts,
            electiveGroup:g.id, status:'planned'
          };
        }
      });
    });
    state.customPlan.forEach(c => { if (!map[c.code]) map[c.code] = {...c}; });
    return Object.values(map);
  }

  function semFullLabel(sem) {
    return `${sem.yearLabel || ('Năm ' + (sem.y || sem.year || 1))} • ${sem.label}`;
  }

  function slotLabel(slotId, semList = DEFAULT_SEMESTERS_16) {
    const found = semList.find(s => s.id === slotId);
    if (found) return semFullLabel(found);
    const y = Math.floor((slotId - 1) / 4) + 1;
    const t = ((slotId - 1) % 4) + 1;
    return `Năm ${y} • ${t === 4 ? 'HK HÈ N' + y : `HK ${y}.${t}`}`;
  }

  function switchTab(tabId) {
    if (tabId === 'advisor' && state.user?.role !== 'advisor') tabId = 'overview';
    state.activeTab = tabId;
    document.querySelectorAll('.tab-view').forEach(el => el.classList.toggle('active', el.id === tabId));
    document.querySelectorAll('.nav-btn[data-tab], .rail-btn[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.body.classList.remove('mobile-menu-open');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ==================== SHARE CODE ENCODE / DECODE (EIU26_...) ====================
  function encodePlanPayload(profile, ielts, sems, courses) {
    const payload = {
      v: 6,
      profile: {
        name: profile?.name || 'Sinh viên EIU',
        mssv: profile?.mssv || '',
        email: profile?.email || ''
      },
      ielts: ielts || '5.5',
      sems: (sems || DEFAULT_SEMESTERS_16).map(s => ({
        id: s.id,
        label: s.label,
        year: s.y || s.year || 1,
        isSummer: !!s.isSummer
      })),
      items: (courses || []).map(c => ({
        code: c.code,
        semId: c.slot,
        status: c.status || 'planned',
        credits: Number(c.credits) || 0,
        name: c.name,
        block: c.block || 'NGANH',
        prereq: c.prereq || [],
        coreq: c.coreq || [],
        ielts: c.ielts || ''
      }))
    };
    const json = JSON.stringify(payload);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return 'EIU26_' + b64;
  }

  function decodePlanPayload(raw) {
    const clean = String(raw || '').trim().replace(/^.*#plan=/, '').trim();
    if (!clean.startsWith('EIU26_')) throw new Error('Mã phải bắt đầu bằng tiền tố EIU26_');
    const json = decodeURIComponent(escape(atob(clean.slice(6))));
    const data = JSON.parse(json);
    if (!data || !Array.isArray(data.items)) throw new Error('Cấu trúc mã chia sẻ không hợp lệ');
    const sems = Array.isArray(data.sems) && data.sems.length
      ? data.sems.map(s => ({
          id: Number(s.id),
          y: Number(s.year) || 1,
          yearLabel: `Năm ${Number(s.year) || 1}`,
          label: s.label || `HK ${s.id}`,
          weeks: s.isSummer ? '8+2w' : '10+2w',
          max: s.isSummer ? 10 : 18,
          isSummer: !!s.isSummer,
          isCustom: Number(s.id) > 16,
          breakAfter: !!s.isSummer && Number(s.id) < 16
        }))
      : clone(DEFAULT_SEMESTERS_16);
    const catalog = getAllCatalogCourses();
    const courses = data.items.map(it => {
      const ref = catalog.find(x => x.code === it.code);
      return {
        code: it.code,
        name: it.name || ref?.name || it.code,
        credits: it.credits !== undefined ? Number(it.credits) : (ref?.credits ?? 3),
        lt: ref?.lt ?? Number(it.credits) ?? 3,
        th: ref?.th ?? 0,
        slot: Number(it.semId) || 1,
        block: it.block || ref?.block || 'NGANH',
        prereq: Array.isArray(it.prereq) ? it.prereq : (ref?.prereq || []),
        coreq: Array.isArray(it.coreq) ? it.coreq : (ref?.coreq || []),
        prevStudy: ref?.prevStudy || [],
        equiv: ref?.equiv || [],
        ielts: it.ielts !== undefined ? it.ielts : (ref?.ielts || ''),
        status: it.status || 'planned'
      };
    });
    return {
      profile: data.profile || { name: 'Sinh viên EIU', mssv: '', email: '' },
      ielts: data.ielts || '5.5',
      semesters: sems,
      courses
    };
  }

  // ==================== DEFENSIVE EVALUATION ENGINE ====================
  function defaultEval(course = null) {
    return {
      course, readiness: 'planned', ieltsOk: true,
      missingPrereqs: [], missingCoreqs: [], failedPrereqs: [],
      directUnlocks: [], isBottleneck: false, conflicts: [], reason: 'Hợp lệ.'
    };
  }

  function evaluateAll(courses, ieltsLevel = '6.0') {
    const byCode = {};
    courses.forEach(c => { byCode[c.code] = c; });
    const unlocksMap = {};
    courses.forEach(c => { unlocksMap[c.code] = []; });
    courses.forEach(c => {
      (c.prereq || []).forEach(p => { if (unlocksMap[p]) unlocksMap[p].push(c.code); });
    });

    const curIelts = ieltsNum(ieltsLevel);
    const out = {};
    courses.forEach(c => {
      const ieltsOk = !c.ielts || curIelts >= ieltsNum(c.ielts) || c.status === 'passed';
      const missingPrereqs = (c.prereq || []).filter(p => !byCode[p] || byCode[p].slot >= c.slot);
      const failedPrereqs = (c.prereq || []).filter(p => byCode[p] && byCode[p].status === 'failed' && c.status !== 'passed');
      const missingCoreqs = (c.coreq || []).filter(p => !byCode[p] || byCode[p].slot > c.slot);

      const conflicts = [];
      missingPrereqs.forEach(p => conflicts.push(!byCode[p] ? `Thiếu TQ ${p}` : `TQ ${p} xếp ở HK sau/cùng`));
      failedPrereqs.forEach(p => conflicts.push(`TQ ${p} đang Chưa đạt`));
      missingCoreqs.forEach(p => conflicts.push(!byCode[p] ? `Thiếu SH ${p}` : `SH ${p} xếp ở HK sau`));
      if (!ieltsOk) conflicts.push(`Thiếu ${c.ielts}`);

      const directUnlocks = unlocksMap[c.code] || [];
      out[c.code] = {
        course: c,
        readiness: c.status || 'planned',
        ieltsOk, missingPrereqs, missingCoreqs, failedPrereqs, directUnlocks,
        isBottleneck: directUnlocks.length >= 4,
        conflicts,
        reason: conflicts.length ? conflicts.join(' • ') : 'Hợp lệ.'
      };
    });
    return out;
  }

  function getChain(list, code) {
    const byCode = {};
    list.forEach(c => { byCode[c.code] = c; });
    const prereqs = new Set(), coreqs = new Set(), prevs = new Set(), unlocks = new Set();
    const c = byCode[code];
    if (!c) return {prereqs, coreqs, prevs, unlocks};
    const q1 = [...(c.prereq || [])];
    while (q1.length) {
      const p = q1.shift();
      if (!prereqs.has(p)) {
        prereqs.add(p);
        if (byCode[p]) (byCode[p].prereq || []).forEach(pp => q1.push(pp));
      }
    }
    (c.coreq || []).forEach(x => coreqs.add(x));
    (c.prevStudy || []).forEach(x => prevs.add(x));
    const q2 = [code];
    while (q2.length) {
      const cur = q2.shift();
      list.forEach(x => {
        if ((x.prereq || []).includes(cur) && !unlocks.has(x.code)) {
          unlocks.add(x.code);
          q2.push(x.code);
        }
      });
    }
    return {prereqs, coreqs, prevs, unlocks};
  }

  function applyChainHighlights(focusCode) {
    const cards = document.querySelectorAll('#stdSemesterGrid .c-card');
    if (!focusCode) {
      cards.forEach(el => {
        el.classList.remove('hl-prereq','hl-coreq','hl-prev','hl-unlock','hl-dim');
        el.classList.toggle('hl-selected', el.dataset.code === state.stdSelected);
      });
      return;
    }
    const ch = getChain(state.stdCourses, focusCode);
    cards.forEach(el => {
      const code = el.dataset.code;
      el.classList.remove('hl-selected','hl-prereq','hl-coreq','hl-prev','hl-unlock','hl-dim');
      if (code === focusCode) el.classList.add('hl-selected');
      else if (ch.prereqs.has(code)) el.classList.add('hl-prereq');
      else if (ch.coreqs.has(code)) el.classList.add('hl-coreq');
      else if (ch.prevs.has(code)) el.classList.add('hl-prev');
      else if (ch.unlocks.has(code)) el.classList.add('hl-unlock');
      else el.classList.add('hl-dim');
    });
  }

  // ==================== DYNAMIC LABELS & RENDER ALL ====================
  function updateDynamicLabels(stdEval) {
    const bottleneckCount = state.stdCourses.filter(c => (stdEval[c.code] || defaultEval(c)).isBottleneck).length;
    if ($('btnStdBottleneck')) $('btnStdBottleneck').textContent = `🔥 Môn nút cổ chai (${bottleneckCount})`;

    const totalGroups = ELECTIVE_GROUPS.length;
    const totalOpts = ELECTIVE_GROUPS.reduce((s, g) => s + g.options.length, 0);
    if ($('btnSubtabElec')) $('btnSubtabElec').textContent = `🧩 Danh mục Tự chọn (${totalOpts} môn / ${totalGroups} nhóm)`;

    const stdTC = state.stdCourses.reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
    if ($('navStdBadge')) $('navStdBadge').textContent = `${stdTC} TC`;
    if ($('stdRefHeadline')) $('stdRefHeadline').textContent = `✅ Lộ trình tham khảo hoàn chỉnh: ${stdTC} / 186 TC (${state.stdCourses.length} học phần • 4 năm học)`;

    const customTC = state.customPlan.reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
    if ($('navCustomBadge')) $('navCustomBadge').textContent = `${customTC} TC`;
  }

  function renderAll() {
    const stdEval = evaluateAll(state.stdCourses, '6.0');
    updateDynamicLabels(stdEval);
    renderShellUser();
    renderOverview();
    renderStandardView(stdEval);
    renderCustomView();
    renderSimView();
    if (state.user?.role === 'advisor') renderAdvisorView();
  }

  function renderShellUser() {
    if ($('globalIelts')) $('globalIelts').value = state.ielts;
    const isAdv = state.user?.role === 'advisor';
    if ($('navAdvisorBtn')) $('navAdvisorBtn').style.display = isAdv ? 'flex' : 'none';
    if ($('railAdvisorBtn')) $('railAdvisorBtn').style.display = isAdv ? 'grid' : 'none';

    if (state.user) {
      const name = state.user.name || state.user.email.split('@')[0];
      const initials = name.slice(0,2).toUpperCase();
      if ($('sideUserName')) $('sideUserName').textContent = name;
      if ($('sideUserEmail')) $('sideUserEmail').textContent = state.user.email;
      if ($('sideAvatar')) $('sideAvatar').textContent = initials;
      if ($('railAvatar')) $('railAvatar').textContent = initials;
      if ($('sideRolePill')) {
        $('sideRolePill').textContent = isAdv ? 'GV' : 'SV';
        $('sideRolePill').className = `badge ${isAdv ? 'b-teal' : 'b-sky'}`;
      }
      if ($('advAccountBadge')) $('advAccountBadge').textContent = `${name} • ${state.user.email}`;
    }
  }

  // ==================== TAB 01: TỔNG QUAN ====================
  function renderOverview() {
    const pc = $('ovProfileCard');
    if (pc && state.user) {
      const sp = state.savedProfilePlan;
      const courses = sp.courses || [];
      const semCount = (sp.semesters && sp.semesters.length) ? sp.semesters.length : state.customSemesters.length;
      const totalSavedTC = courses.reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
      const passedTC = courses.filter(c => c.status === 'passed').reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
      const pct = Math.min(100, Math.round((totalSavedTC / 186) * 100));
      const savedTxt = sp.savedAt ? `Lưu lúc ${sp.savedAt}` : 'Chưa lưu lộ trình cá nhân';
      const isAdv = state.user.role === 'advisor';

      pc.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
          <div class="avatar" style="width:48px;height:48px;font-size:16px">${esc((state.user.name||state.user.email).slice(0,2).toUpperCase())}</div>
          <div style="min-width:0">
            <h2 style="font-size:var(--fs-lg);font-weight:700;color:var(--text)">${esc(state.user.name || 'Sinh viên EIU')}</h2>
            <div style="font-size:var(--fs-xs);color:var(--sky);font-weight:600">${esc(state.user.email)}</div>
            <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap">
              <span class="badge ${isAdv?'b-teal':'b-sky'}">${esc(roleLabel(state.user.role))}</span>
              <span class="badge b-slate mono">${isAdv?'Mã GV':'MSSV'}: ${esc(state.user.mssv || 'Chưa cập nhật')}</span>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-lbl">🌐 Trình độ Tiếng Anh hiện tại</label>
          <select id="ovIeltsSelect" class="select-sm" style="width:100%">
            <option value="none" ${state.ielts==='none'?'selected':''}>Chưa đạt IELTS 5.5</option>
            <option value="5.5" ${state.ielts==='5.5'?'selected':''}>Đạt IELTS 5.5 / Level 5</option>
            <option value="6.0" ${state.ielts==='6.0'?'selected':''}>Đạt IELTS 6.0+</option>
          </select>
        </div>

        <div class="card-elev" style="margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <span style="font-size:var(--fs-xs);font-weight:700;color:var(--text)">Tiến độ Hồ sơ cá nhân (Mục 03)</span>
            <span style="font-size:11px;color:var(--muted)">${esc(savedTxt)}</span>
          </div>
          <div class="mono" style="font-size:var(--fs-md);font-weight:700;color:var(--teal);margin-bottom:7px">${totalSavedTC} / 186 TC (${pct}%)</div>
          <div class="prog-bar"><div class="prog-fill" style="width:${pct}%;background:linear-gradient(90deg,var(--sky),var(--teal))"></div></div>
          <div style="font-size:var(--fs-xs);color:var(--muted);margin-top:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
            <span>Đã đạt: <strong style="color:var(--emerald)">${passedTC} TC</strong></span>
            <span>Đã xếp: <strong style="color:var(--text)">${courses.length} môn</strong> • <strong style="color:var(--text)">${semCount} HK</strong></span>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px">
          <button id="btnOvCopyAdvisorCode" class="btn btn-teal btn-sm btn-block">📤 Lấy mã lộ trình gửi Cố vấn (EIU26_...)</button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <button id="btnOvEditProf" class="btn btn-secondary btn-sm">✏️ Sửa hồ sơ</button>
            <button id="btnOvLogout" class="btn btn-rose btn-sm">🚪 Đăng xuất</button>
          </div>
        </div>
      `;

      $('ovIeltsSelect')?.addEventListener('change', e => {
        state.ielts = e.target.value;
        state.isDirty = true;
        persistAll();
        renderAll();
        showToast('Đã cập nhật trình độ Tiếng Anh!');
      });
      $('btnOvCopyAdvisorCode')?.addEventListener('click', () => {
        const list = state.customPlan.length ? state.customPlan : state.savedProfilePlan.courses;
        const sems = state.customPlan.length ? state.customSemesters : (state.savedProfilePlan.semesters?.length ? state.savedProfilePlan.semesters : DEFAULT_SEMESTERS_16);
        const code = encodePlanPayload(state.user, state.ielts, sems, list);
        copyText(code, '📤 Đã sao chép mã EIU26_... để gửi Cố vấn học tập!');
      });
      $('btnOvEditProf')?.addEventListener('click', openAccountModal);
      $('btnOvLogout')?.addEventListener('click', logoutUser);
    }
    renderOverviewSearch();
  }

  function renderOverviewSearch() {
    const res = $('ovSearchResults');
    if (!res) return;
    const all = getAllCatalogCourses();
    const q = state.ovSearch.trim().toLowerCase();
    const matches = all.filter(c => {
      if (!q) return true;
      return `${c.code} ${c.name} ${c.ielts} ${c.block} ${(c.prereq||[]).join(' ')} ${(c.coreq||[]).join(' ')} ${c.electiveGroup?'tự chọn':''}`.toLowerCase().includes(q);
    });

    const shown = matches.slice(0, 24);
    res.innerHTML = shown.length ? shown.map(c => {
      const bm = BLOCK_META[c.block] || BLOCK_META.DC;
      const inStd = state.stdCourses.some(x => x.code === c.code);
      return `
        <div class="sr-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
            <strong class="mono" style="font-size:var(--fs-sm);color:var(--text)">${esc(c.code)}</strong>
            <span class="badge ${bm.cls}">${bm.short} • ${c.credits} TC (${c.lt}/${c.th})</span>
          </div>
          <div style="font-size:var(--fs-sm);color:var(--text-sec)">${esc(c.name)}</div>
          <div class="c-badges">
            ${c.ielts ? `<span class="badge b-amber">${esc(c.ielts)}</span>` : ''}
            ${(c.prereq||[]).length ? `<span class="badge b-rose mono">TQ: ${c.prereq.join(', ')}</span>` : '<span class="badge b-slate">Không có TQ</span>'}
            ${(c.coreq||[]).length ? `<span class="badge b-indigo mono">SH: ${c.coreq.join(', ')}</span>` : ''}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
            ${inStd ? `<button class="btn btn-primary btn-xs" data-ov-std="${esc(c.code)}">🗺️ Xem ở Mục 02</button>` : ''}
            <button class="btn btn-secondary btn-xs" data-ov-custom="${esc(c.code)}">＋ Xếp ở Mục 03</button>
          </div>
        </div>
      `;
    }).join('') : `<div style="grid-column:1/-1;text-align:center;padding:28px;color:var(--muted)">Không tìm thấy môn học nào khớp với "${esc(state.ovSearch)}".</div>`;

    res.querySelectorAll('[data-ov-std]').forEach(b => b.addEventListener('click', () => {
      state.stdSelected = b.dataset.ovStd;
      state.stdSubTab = 'grid';
      renderStandardView(evaluateAll(state.stdCourses, '6.0'));
      switchTab('standard');
    }));
    res.querySelectorAll('[data-ov-custom]').forEach(b => b.addEventListener('click', () => {
      state.bankSearch = b.dataset.ovCustom;
      state.bankFilter = 'all';
      if ($('bankSearch')) $('bankSearch').value = b.dataset.ovCustom;
      if ($('bankFilter')) $('bankFilter').value = 'all';
      renderCustomView();
      switchTab('custom');
    }));
  }

  // ==================== TAB 02: LỘ TRÌNH CHUẨN & TỰ CHỌN ====================
  function renderStandardView(stdEval) {
    const bSum = {DC:0,CSN:0,NGANH:0,CN:0,TN:0};
    state.stdCourses.forEach(c => { if (bSum[c.block] !== undefined) bSum[c.block] += Number(c.credits)||0; });
    if ($('stdBlockStrip')) {
      $('stdBlockStrip').innerHTML = ['DC','CSN','NGANH','CN','TN'].map(k => {
        const m = BLOCK_META[k];
        return `<div class="block-chip"><span style="color:var(--muted)">${m.short}</span><strong class="mono" style="color:${m.color}">${bSum[k]}/${m.target} TC</strong></div>`;
      }).join('');
    }

    document.querySelectorAll('.subtab-btn').forEach(b => b.classList.toggle('active', b.dataset.subtab === state.stdSubTab));
    if ($('std-sub-grid')) $('std-sub-grid').style.display = state.stdSubTab === 'grid' ? 'block' : 'none';
    if ($('std-sub-electives')) $('std-sub-electives').style.display = state.stdSubTab === 'electives' ? 'block' : 'none';

    if (state.stdSubTab === 'grid') {
      renderStandardGrid(stdEval);
      renderStandardInspector(stdEval);
    } else {
      renderStandardElectives();
    }
  }

  function renderStandardGrid(stdEval) {
    const grid = $('stdSemesterGrid');
    if (!grid) return;
    const q = state.stdSearch.trim().toLowerCase();
    let html = '';

    DEFAULT_SEMESTERS_16.forEach(sem => {
      if (sem.id === 16) return;
      if (sem.isSummer && !state.stdShowSummer) return;
      if (state.stdYear !== 'all' && String(sem.y) !== state.stdYear) return;

      const allInSem = state.stdCourses.filter(c => c.slot === sem.id);
      const totalTC = allInSem.reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
      const visible = allInSem.filter(c => {
        const ev = stdEval[c.code] || defaultEval(c);
        if (state.stdBlock !== 'all' && c.block !== state.stdBlock) return false;
        if (state.stdBottleneckOnly && !ev.isBottleneck) return false;
        if (q && !`${c.code} ${c.name} ${c.ielts}`.toLowerCase().includes(q)) return false;
        return true;
      });

      html += `
        <div class="sem-col ${sem.isSummer?'summer':''}" data-stdslot="${sem.id}">
          <div class="sem-head">
            <div class="sem-title-row">
              <span class="sem-title">${semFullLabel(sem)}</span>
              <span class="badge ${sem.isSummer?'b-amber':'b-slate'}">${sem.weeks}</span>
            </div>
            <div class="sem-meta">
              <span>${allInSem.length} môn • <strong class="mono" style="color:var(--teal)">${totalTC} TC</strong></span>
              <span class="badge b-teal">✓ Đạt</span>
            </div>
          </div>
          <div class="sem-body">
            ${visible.length ? visible.map(c => buildStandardCard(c, stdEval[c.code] || defaultEval(c))).join('')
              : `<div style="padding:16px 8px;text-align:center;font-size:var(--fs-xs);color:var(--muted);border:1px dashed var(--border2);border-radius:10px">${sem.isSummer?'HK Hè (trống / GDQP)':'Không có môn khớp bộ lọc'}</div>`}
          </div>
        </div>
      `;
      if (sem.breakAfter && state.stdYear === 'all') {
        html += `<div class="break-sep"><span>🌴 Nghỉ hè 3–6 tuần</span></div>`;
      }
    });

    grid.innerHTML = html;

    grid.querySelectorAll('.c-card').forEach(el => {
      const code = el.dataset.code;
      el.addEventListener('mouseenter', () => applyChainHighlights(code));
      el.addEventListener('mouseleave', () => applyChainHighlights(null));
      el.addEventListener('dragstart', () => { dragCode = code; dragSource = 'std'; });
      el.addEventListener('click', e => {
        if (e.target.tagName === 'SELECT' || e.target.tagName === 'OPTION') return;
        state.stdSelected = code;
        applyChainHighlights(null);
        renderStandardInspector(evaluateAll(state.stdCourses, '6.0'));
      });
    });

    grid.querySelectorAll('[data-stdslot]').forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', e => {
        e.preventDefault(); col.classList.remove('drag-over');
        if (dragSource !== 'std' || !dragCode) return;
        const c = state.stdCourses.find(x => x.code === dragCode);
        if (c) {
          c.slot = Number(col.dataset.stdslot);
          persistAll();
          renderAll();
          showToast(`Đã chuyển ${c.code} sang ${slotLabel(c.slot)}`);
        }
        dragCode = null; dragSource = null;
      });
    });

    grid.querySelectorAll('[data-inline-swap]').forEach(sel => {
      sel.addEventListener('change', e => swapStandardElective(sel.dataset.inlineSwap, e.target.value));
    });
  }

  function buildStandardCard(c, ev) {
    const bm = BLOCK_META[c.block] || BLOCK_META.DC;
    const grp = c.electiveGroup ? ELECTIVE_GROUPS.find(g => g.id === c.electiveGroup) : null;
    const isSel = c.code === state.stdSelected;
    const stMap = { passed:['✅ Đã đạt','b-teal'], studying:['📘 Đang học','b-sky'], planned:['🗓️ Dự kiến','b-slate'], failed:['❌ Chưa đạt','b-rose'] };
    const [sLbl, sCls] = stMap[ev.readiness] || stMap.passed;
    return `
      <div class="c-card st-${ev.readiness} ${isSel?'hl-selected':''}" draggable="true" data-code="${esc(c.code)}">
        <div class="c-top">
          <span class="c-code">${esc(c.code)}</span>
          <span class="badge ${sCls}">${sLbl}</span>
        </div>
        <div class="c-name">${esc(c.name)}</div>
        <div class="c-badges">
          <span class="badge b-slate mono">${c.credits} TC (${c.lt}/${c.th})</span>
          <span class="badge ${bm.cls}">${bm.short}</span>
          ${c.ielts ? `<span class="badge b-amber">${esc(c.ielts)}</span>` : ''}
          ${ev.isBottleneck ? `<span class="badge b-amber">🔥 Mở ${ev.directUnlocks.length}</span>` : ''}
        </div>
        ${grp ? `
          <select class="inline-swap" data-inline-swap="${esc(grp.id)}" title="Đổi môn tự chọn trong nhóm">
            ${grp.options.map(o => `<option value="${esc(o.code)}" ${o.code===c.code?'selected':''}>🔄 ${esc(o.code)} — ${esc(o.name)}</option>`).join('')}
          </select>
        ` : ''}
      </div>
    `;
  }

  function renderStandardInspector(stdEval) {
    const panel = $('stdInspector');
    if (!panel) return;
    const c = state.stdCourses.find(x => x.code === state.stdSelected);
    if (!c) {
      panel.innerHTML = `<div style="text-align:center;padding:24px;color:var(--muted)">👆 Chọn 1 môn học để soi chuỗi điều kiện 4 chiều.</div>`;
      return;
    }
    const ev = stdEval[c.code] || defaultEval(c);
    const ch = getChain(state.stdCourses, c.code);
    const grp = c.electiveGroup ? ELECTIVE_GROUPS.find(g => g.id === c.electiveGroup) : null;
    const chips = arr => arr.length
      ? arr.map(code => `<button class="dep-chip" data-std-jump="${esc(code)}">${esc(code)}</button>`).join('')
      : `<span style="font-size:var(--fs-xs);color:var(--muted)">Không có</span>`;

    panel.innerHTML = `
      <span class="badge ${(BLOCK_META[c.block]||BLOCK_META.DC).cls}">${(BLOCK_META[c.block]||BLOCK_META.DC).label} • ${c.credits} TC (${c.lt}/${c.th})</span>
      <h3 class="mono" style="font-size:var(--fs-lg);font-weight:700;color:var(--text);margin-top:7px">${esc(c.code)}</h3>
      <p style="font-size:var(--fs-sm);color:var(--text-sec);margin-top:3px">${esc(c.name)}</p>

      <div class="card-elev" style="margin-top:10px;font-size:var(--fs-xs)">
        <div>📅 Học kỳ chuẩn: <strong style="color:var(--sky)">${slotLabel(c.slot)}</strong></div>
        <div style="margin-top:4px">🌐 Tiếng Anh: <strong style="color:var(--amber)">${c.ielts || 'Không yêu cầu'}</strong></div>
        ${(c.equiv||[]).length ? `<div style="margin-top:4px">🔁 Tương đương: <strong class="mono">${c.equiv.join(', ')}</strong></div>` : ''}
      </div>

      ${grp ? `
        <div class="insp-sec">
          <div class="insp-lbl">🔄 Đổi môn Tự chọn (${esc(grp.title)})</div>
          <select id="inspStdSwap" class="select-sm" style="width:100%">
            ${grp.options.map(o => `<option value="${esc(o.code)}" ${o.code===c.code?'selected':''}>${esc(o.code)} — ${esc(o.name)}</option>`).join('')}
          </select>
        </div>
      ` : ''}

      <div class="insp-sec">
        <div class="insp-lbl">🟠 Tiên quyết</div>
        <div class="chip-wrap">${chips(c.prereq||[])}</div>
      </div>
      <div class="insp-sec">
        <div class="insp-lbl">🟣 Song hành</div>
        <div class="chip-wrap">${chips(c.coreq||[])}</div>
      </div>
      <div class="insp-sec">
        <div class="insp-lbl">🟢 Mở khóa trực tiếp (${ev.directUnlocks.length}) • Toàn chuỗi (${ch.unlocks.size})</div>
        <div class="chip-wrap">${chips(ev.directUnlocks)}</div>
      </div>

      <div class="insp-sec" style="display:flex;gap:6px">
        <button id="btnInspEdit" class="btn btn-secondary btn-sm" style="flex:1">✏️ Sửa môn</button>
        <button id="btnInspDel" class="btn btn-rose btn-sm">🗑️ Xóa</button>
      </div>
    `;

    $('inspStdSwap')?.addEventListener('change', e => swapStandardElective(grp.id, e.target.value));
    $('btnInspEdit')?.addEventListener('click', () => openCourseModal('edit-std', c));
    $('btnInspDel')?.addEventListener('click', () => {
      state.stdCourses = state.stdCourses.filter(x => x.code !== c.code);
      state.stdSelected = state.stdCourses[0]?.code || '';
      persistAll(); renderAll(); showToast(`Đã xóa ${c.code} khỏi Lộ trình chuẩn.`);
    });
    panel.querySelectorAll('[data-std-jump]').forEach(b => b.addEventListener('click', () => {
      if (state.stdCourses.some(x => x.code === b.dataset.stdJump)) {
        state.stdSelected = b.dataset.stdJump;
        applyChainHighlights(null);
        renderStandardInspector(evaluateAll(state.stdCourses, '6.0'));
      }
    }));
  }

  function swapStandardElective(groupId, newCode) {
    const grp = ELECTIVE_GROUPS.find(g => g.id === groupId);
    if (!grp) return;
    const opt = grp.options.find(o => o.code === newCode);
    const idx = state.stdCourses.findIndex(c => c.electiveGroup === groupId);
    if (!opt || idx === -1) return;
    const old = state.stdCourses[idx];
    state.stdCourses[idx] = {
      code:opt.code, name:opt.name, credits:opt.credits, lt:opt.lt, th:opt.th,
      slot:old.slot, block:grp.block, prereq:clone(opt.prereq), coreq:[], prevStudy:[], equiv:clone(opt.equiv), ielts:opt.ielts,
      electiveGroup:groupId, status:old.status || 'passed'
    };
    if (state.stdSelected === old.code) state.stdSelected = opt.code;
    persistAll();
    renderAll();
    showToast(`Đã hoán đổi ${grp.title} → ${opt.code}`);
  }

  function renderStandardElectives() {
    const grid = $('stdElectiveGrid');
    if (!grid) return;
    const q = state.stdElecSearch.trim().toLowerCase();
    grid.innerHTML = ELECTIVE_GROUPS.map(g => {
      const active = state.stdCourses.find(c => c.electiveGroup === g.id);
      const opts = g.options.filter(o => !q || `${o.code} ${o.name} ${g.title}`.toLowerCase().includes(q));
      if (!opts.length) return '';
      return `
        <div class="card" style="display:flex;flex-direction:column;gap:9px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 style="font-size:var(--fs-md);font-weight:700;color:var(--sky)">${esc(g.title)}</h3>
            ${active ? `<span class="badge b-indigo mono">Đang chọn: ${esc(active.code)}</span>` : ''}
          </div>
          ${opts.map(o => {
            const isAct = active && active.code === o.code;
            return `
              <div class="elec-opt ${isAct?'active-opt':''}">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong class="mono" style="font-size:var(--fs-sm);color:var(--text)">${esc(o.code)}</strong>
                    <span class="badge b-slate mono">${o.credits} TC (${o.lt}/${o.th})</span>
                    ${o.ielts ? `<span class="badge b-amber">${esc(o.ielts)}</span>` : ''}
                    ${o.prereq.length ? `<span class="badge b-rose mono">TQ: ${o.prereq.join(', ')}</span>` : ''}
                  </div>
                  <div style="font-size:var(--fs-xs);color:var(--text-sec);margin-top:4px">${esc(o.name)}</div>
                </div>
                <button class="btn btn-xs ${isAct?'btn-teal':'btn-primary'}" data-apply-elec-g="${esc(g.id)}" data-apply-elec-c="${esc(o.code)}" ${isAct?'disabled':''}>
                  ${isAct ? '✓ Đang dùng' : 'Chọn'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-apply-elec-g]').forEach(b => b.addEventListener('click', () => {
      swapStandardElective(b.dataset.applyElecG, b.dataset.applyElecC);
    }));
  }

  // ==================== TAB 03: TỰ THIẾT KẾ LỘ TRÌNH ====================
  function suggestNextSemester() {
    const nextId = state.customSemesters.length ? Math.max(...state.customSemesters.map(s => s.id)) + 1 : 1;
    const y = Math.floor((nextId - 1) / 4) + 1;
    const t = ((nextId - 1) % 4) + 1;
    const isSummer = t === 4;
    return {
      id: nextId, y, yearLabel: `Năm ${y}`, isSummer,
      label: isSummer ? `HK HÈ N${y}` : `HK ${y}.${t}`
    };
  }

  function addCustomSemester(labelInput, yearInput, isSummer) {
    const sug = suggestNextSemester();
    const label = (labelInput || '').trim() || sug.label;
    const yearLabel = (yearInput || '').trim() || sug.yearLabel;
    const yNumMatch = yearLabel.match(/\d+/);
    const yNum = yNumMatch ? Number(yNumMatch[0]) : sug.y;
    const newSem = {
      id: sug.id, y: yNum, yearLabel, label,
      weeks: isSummer ? '8+2w' : '10+2w',
      max: isSummer ? 10 : 18,
      isSummer: !!isSummer, isCustom: true, breakAfter: !!isSummer
    };
    state.customSemesters.push(newSem);
    state.bankTargetSem = newSem.id;
    state.isDirty = true;
    persistAll();
    renderAll();
    showToast(`＋ Đã tạo thêm học kỳ: ${semFullLabel(newSem)}`);
  }

  function addCourseToCustomPlan(code, targetSlot) {
    if (state.customPlan.some(c => c.code === code)) {
      showToast(`Môn ${code} đã có trong lộ trình cá nhân!`);
      return;
    }
    const src = getAllCatalogCourses().find(c => c.code === code);
    if (!src) return;
    state.customPlan.push({...clone(src), slot: Number(targetSlot) || state.customSemesters[0]?.id || 1, status: 'planned'});
    state.isDirty = true;
    persistAll();
    renderAll();
    showToast(`Đã xếp ${code} vào ${slotLabel(Number(targetSlot), state.customSemesters)}`);
  }

  function saveCustomToProfile() {
    state.savedProfilePlan = {
      courses: clone(state.customPlan),
      semesters: clone(state.customSemesters),
      ielts: state.ielts,
      savedAt: new Date().toLocaleString('vi-VN')
    };
    state.isDirty = false;
    persistAll();
    renderAll();
    showToast('💾 Đã lưu lộ trình cá nhân vào Hồ sơ sinh viên!');
  }

  function renderCustomView() {
    const cEval = evaluateAll(state.customPlan, state.ielts);

    let totalTC = 0, passedTC = 0, studyingTC = 0, conflictCount = 0;
    state.customPlan.forEach(c => {
      const tc = c.block === 'COND' ? 0 : (Number(c.credits) || 0);
      totalTC += tc;
      if (c.status === 'passed') passedTC += tc;
      else if (c.status === 'studying') studyingTC += tc;
      if ((cEval[c.code] || defaultEval(c)).conflicts.length) conflictCount++;
    });

    if ($('customStatsStrip')) {
      $('customStatsStrip').innerHTML = `
        <span class="badge b-sky mono">Đã xếp: ${totalTC} / 186 TC (${state.customPlan.length} môn)</span>
        <span class="badge b-teal mono">Đã đạt: ${passedTC} TC</span>
        <span class="badge b-indigo mono">Đang học: ${studyingTC} TC</span>
        <span class="badge b-slate">${state.customSemesters.length} học kỳ</span>
        <span class="badge ${conflictCount?'b-rose':'b-teal'}">Xung đột: ${conflictCount}</span>
      `;
    }
    if ($('customDirtyBadge')) {
      $('customDirtyBadge').innerHTML = state.isDirty
        ? `<span class="badge b-amber">● Có thay đổi chưa lưu vào hồ sơ</span>`
        : (state.savedProfilePlan.savedAt ? `<span class="badge b-teal">✓ Đã lưu hồ sơ (${esc(state.savedProfilePlan.savedAt)})</span>` : `<span class="badge b-slate">Chưa lưu hồ sơ</span>`);
    }

    const yearLabels = [...new Set(state.customSemesters.map(s => s.yearLabel || ('Năm ' + s.y)))];
    const yf = $('customYearFilter');
    if (yf) {
      yf.innerHTML = `<option value="all" ${state.customYearFilter==='all'?'selected':''}>Tất cả (${state.customSemesters.length} HK)</option>` +
        yearLabels.map(yl => `<option value="${esc(yl)}" ${yl===state.customYearFilter?'selected':''}>${esc(yl)}</option>`).join('');
    }

    const tSel = $('bankTargetSem');
    if (tSel) {
      if (!state.customSemesters.some(s => s.id === Number(state.bankTargetSem))) {
        state.bankTargetSem = state.customSemesters[0]?.id || 1;
      }
      tSel.innerHTML = state.customSemesters.map(s => `<option value="${s.id}" ${s.id===Number(state.bankTargetSem)?'selected':''}>Xếp vào: ${esc(semFullLabel(s))}</option>`).join('');
    }

    const bank = $('customBankList');
    if (bank) {
      const placedSet = new Set(state.customPlan.map(c => c.code));
      const q = state.bankSearch.trim().toLowerCase();
      const catalog = getAllCatalogCourses().filter(c => {
        if (state.bankFilter === 'unplaced' && placedSet.has(c.code)) return false;
        if (state.bankFilter === 'placed' && !placedSet.has(c.code)) return false;
        if (state.bankBlock !== 'all' && c.block !== state.bankBlock) return false;
        if (q && !`${c.code} ${c.name}`.toLowerCase().includes(q)) return false;
        return true;
      });

      bank.innerHTML = catalog.length ? catalog.map(c => {
        const isP = placedSet.has(c.code);
        return `
          <div class="bank-item ${isP?'is-placed':''}" draggable="${!isP}" data-bank-code="${esc(c.code)}">
            <div style="min-width:0">
              <div class="mono" style="font-weight:600;font-size:var(--fs-xs);color:var(--text)">${esc(c.code)} <span class="badge b-slate">${c.credits} TC</span></div>
              <div style="font-size:11.5px;color:var(--muted)">${esc(c.name)}</div>
            </div>
            <button class="btn ${isP?'btn-teal':'btn-primary'} btn-xs" data-bank-add="${esc(c.code)}" ${isP?'disabled':''}>${isP?'✓ Đã xếp':'＋ Xếp'}</button>
          </div>
        `;
      }).join('') : `<div style="text-align:center;padding:18px;font-size:var(--fs-xs);color:var(--muted)">Không còn môn nào khớp bộ lọc.</div>`;

      bank.querySelectorAll('[data-bank-add]').forEach(b => b.addEventListener('click', () => {
        addCourseToCustomPlan(b.dataset.bankAdd, state.bankTargetSem);
      }));
      bank.querySelectorAll('.bank-item[draggable="true"]').forEach(el => {
        el.addEventListener('dragstart', () => { dragCode = el.dataset.bankCode; dragSource = 'bank'; });
      });
    }

    const grid = $('customSemGrid');
    if (!grid) return;

    let html = '';
    state.customSemesters.forEach(sem => {
      const yLbl = sem.yearLabel || ('Năm ' + sem.y);
      if (state.customYearFilter !== 'all' && yLbl !== state.customYearFilter) return;
      const items = state.customPlan.filter(c => c.slot === sem.id);
      const semTC = items.reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
      const over = semTC > sem.max;

      html += `
        <div class="sem-col ${sem.isSummer?'summer':''}" data-cslot="${sem.id}">
          <div class="sem-head">
            <div class="sem-title-row">
              <span class="sem-title">${esc(semFullLabel(sem))}</span>
              <div style="display:flex;gap:3px;align-items:center">
                ${sem.isCustom ? `
                  <button class="btn btn-secondary btn-xs" data-rename-sem="${sem.id}" title="Đổi tên">✏️</button>
                  <button class="btn btn-secondary btn-xs" data-toggle-semtype="${sem.id}" title="Chuyển HK Chính ↔ HK Hè">⇄</button>
                  <button class="btn btn-rose btn-xs" data-del-sem="${sem.id}" title="Xóa học kỳ">✕</button>
                ` : `<span class="badge ${sem.isSummer?'b-amber':'b-slate'}">${sem.weeks}</span>`}
              </div>
            </div>
            <div class="sem-meta">
              <span>${items.length} môn • <strong class="mono" style="color:${over?'var(--rose)':'var(--text)'}">${semTC} / ${sem.max} TC</strong></span>
              ${over ? `<span class="badge b-rose">⚠️ Vượt tải</span>` : (sem.isCustom ? `<span class="badge ${sem.isSummer?'b-amber':'b-sky'}">${sem.weeks}</span>` : '')}
            </div>
          </div>
          <div class="sem-body">
            ${items.length ? items.map(c => {
              const ev = cEval[c.code] || defaultEval(c);
              return `
                <div class="c-card st-${ev.readiness}" draggable="true" data-ccode="${esc(c.code)}">
                  <div class="c-top">
                    <span class="c-code">${esc(c.code)} <span style="font-weight:500;color:var(--muted)">(${c.credits} TC)</span></span>
                    <select class="select-sm" style="padding:2px 6px;min-height:26px;font-size:11px" data-st-code="${esc(c.code)}">
                      <option value="passed" ${c.status==='passed'?'selected':''}>✅ Đã đạt</option>
                      <option value="studying" ${c.status==='studying'?'selected':''}>📘 Đang học</option>
                      <option value="planned" ${c.status==='planned'?'selected':''}>🗓️ Dự kiến</option>
                      <option value="failed" ${c.status==='failed'?'selected':''}>❌ Chưa đạt</option>
                    </select>
                  </div>
                  <div class="c-name">${esc(c.name)}</div>
                  <div class="c-badges">
                    ${ev.conflicts.map(msg => `<span class="badge b-rose">⚠️ ${esc(msg)}</span>`).join('')}
                  </div>
                  <div class="custom-card-actions">
                    <select class="select-sm" style="flex:1;padding:4px 6px;min-height:30px;font-size:11px" data-move-code="${esc(c.code)}">
                      ${state.customSemesters.map(s => `<option value="${s.id}" ${s.id===c.slot?'selected':''}>${esc(semFullLabel(s))}</option>`).join('')}
                    </select>
                    <button class="btn btn-rose btn-xs" data-del-custom="${esc(c.code)}" title="Trả về kho">✕</button>
                  </div>
                </div>
              `;
            }).join('') : `<div style="padding:18px 8px;text-align:center;font-size:var(--fs-xs);color:var(--muted);border:1px dashed var(--border2);border-radius:10px">Kéo thả môn vào ${esc(sem.label)}</div>`}
          </div>
        </div>
      `;
      if (sem.breakAfter && state.customYearFilter === 'all') {
        html += `<div class="break-sep"><span>🌴 Nghỉ hè 3–6 tuần</span></div>`;
      }
    });

    const sug = suggestNextSemester();
    html += `
      <div class="add-sem-box" id="addSemBox">
        <div class="add-sem-head">＋ Tạo thêm học kỳ</div>
        <div style="font-size:var(--fs-xs);color:var(--muted)">Mở rộng thêm học kỳ học cải thiện, học lại hoặc kéo dài lộ trình.</div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-lbl">Tên học kỳ</label>
          <input id="newSemLabel" class="input" value="${esc(sug.label)}" placeholder="VD: HK 5.1">
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-lbl">Năm học</label>
          <select id="newSemYear" class="select-sm" style="width:100%">
            <option value="Năm 5" ${sug.y===5?'selected':''}>Năm 5</option>
            <option value="Năm 6" ${sug.y===6?'selected':''}>Năm 6</option>
            <option value="Năm 7" ${sug.y>=7?'selected':''}>Năm 7+</option>
            <option value="Bổ sung">Bổ sung</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-lbl">Loại học kỳ</label>
          <select id="newSemType" class="select-sm" style="width:100%">
            <option value="main" ${!sug.isSummer?'selected':''}>HK Chính • 10+2w • ≤18 TC</option>
            <option value="summer" ${sug.isSummer?'selected':''}>HK Hè • 8+2w • ≤10 TC</option>
          </select>
        </div>
        <button id="btnConfirmAddSem" class="btn btn-primary btn-block" style="margin-top:4px">＋ Tạo thêm học kỳ</button>
      </div>
    `;

    grid.innerHTML = html;

    $('btnConfirmAddSem')?.addEventListener('click', () => {
      addCustomSemester($('newSemLabel')?.value, $('newSemYear')?.value, $('newSemType')?.value === 'summer');
    });

    grid.querySelectorAll('[data-rename-sem]').forEach(b => b.addEventListener('click', () => {
      const s = state.customSemesters.find(x => x.id === Number(b.dataset.renameSem));
      if (!s) return;
      const head = b.closest('.sem-title-row');
      if (!head) return;
      head.innerHTML = `
        <input class="input" style="padding:4px 7px;min-height:30px;font-size:12px" id="renameInput-${s.id}" value="${esc(s.label)}">
        <button class="btn btn-primary btn-xs" id="renameSave-${s.id}">Lưu</button>
      `;
      $(`renameInput-${s.id}`)?.focus();
      $(`renameSave-${s.id}`)?.addEventListener('click', () => {
        const val = $(`renameInput-${s.id}`)?.value.trim();
        if (val) s.label = val;
        state.isDirty = true; persistAll(); renderAll();
      });
    }));

    grid.querySelectorAll('[data-toggle-semtype]').forEach(b => b.addEventListener('click', () => {
      const s = state.customSemesters.find(x => x.id === Number(b.dataset.toggleSemtype));
      if (s) {
        s.isSummer = !s.isSummer;
        s.weeks = s.isSummer ? '8+2w' : '10+2w';
        s.max = s.isSummer ? 10 : 18;
        s.breakAfter = s.isSummer;
        state.isDirty = true; persistAll(); renderCustomView();
      }
    }));

    grid.querySelectorAll('[data-del-sem]').forEach(b => b.addEventListener('click', () => {
      const id = Number(b.dataset.delSem);
      state.customPlan = state.customPlan.filter(c => c.slot !== id);
      state.customSemesters = state.customSemesters.filter(s => s.id !== id);
      state.isDirty = true; persistAll(); renderAll();
      showToast('Đã xóa học kỳ mở rộng và trả các môn về kho.');
    }));

    grid.querySelectorAll('[data-st-code]').forEach(sel => sel.addEventListener('change', e => {
      const c = state.customPlan.find(x => x.code === sel.dataset.stCode);
      if (c) { c.status = e.target.value; state.isDirty = true; persistAll(); renderCustomView(); }
    }));
    grid.querySelectorAll('[data-move-code]').forEach(sel => sel.addEventListener('change', e => {
      const c = state.customPlan.find(x => x.code === sel.dataset.moveCode);
      if (c) { c.slot = Number(e.target.value); state.isDirty = true; persistAll(); renderCustomView(); }
    }));
    grid.querySelectorAll('[data-del-custom]').forEach(b => b.addEventListener('click', () => {
      state.customPlan = state.customPlan.filter(x => x.code !== b.dataset.delCustom);
      state.isDirty = true; persistAll(); renderAll();
    }));
    grid.querySelectorAll('[data-ccode]').forEach(el => {
      el.addEventListener('dragstart', () => { dragCode = el.dataset.ccode; dragSource = 'custom'; });
    });
    grid.querySelectorAll('[data-cslot]').forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', e => {
        e.preventDefault(); col.classList.remove('drag-over');
        if (!dragCode) return;
        const targetSlot = Number(col.dataset.cslot);
        const existing = state.customPlan.find(x => x.code === dragCode);
        if (existing) {
          existing.slot = targetSlot;
          state.isDirty = true; persistAll(); renderCustomView();
        } else {
          addCourseToCustomPlan(dragCode, targetSlot);
        }
        dragCode = null; dragSource = null;
      });
    });
  }

  // ==================== TAB 04: MÔ PHỎNG TRỄ TIẾN ĐỘ ====================
  function advanceMainTerms(slot, count) {
    let cur = slot, left = count;
    while (left > 0) {
      cur++;
      if (((cur - 1) % 4) + 1 !== 4) left--;
    }
    return cur;
  }

  function renderSimView() {
    const sp = state.savedProfilePlan;
    const hasSaved = (sp.courses || []).length > 0;
    const courses = hasSaved ? sp.courses : state.stdCourses;
    const semList = hasSaved && sp.semesters?.length ? sp.semesters : DEFAULT_SEMESTERS_16;
    const totalTC = courses.reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);

    if ($('simProfileStrip')) {
      $('simProfileStrip').innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:var(--fs-md);font-weight:700;color:var(--text)">⚡ Mô phỏng trễ tiến độ DAG</span>
              <span class="badge ${hasSaved?'b-teal':'b-amber'}">${hasSaved ? `Đang dùng Hồ sơ đã lưu (${courses.length} môn / ${totalTC} TC)` : 'Chưa lưu Mục 03 • Đang mô phỏng trên Lộ trình chuẩn 186 TC'}</span>
            </div>
            <div style="font-size:var(--fs-xs);color:var(--muted);margin-top:3px">
              Tài khoản: <strong style="color:var(--sky)">${esc(state.user?.name || '')} (${esc(state.user?.email || '')})</strong>
              ${sp.savedAt ? ` • Lưu lúc ${esc(sp.savedAt)}` : ''}
            </div>
          </div>
          <button id="btnSimGoCustom" class="btn btn-secondary btn-sm">✍️ Mở Mục 03 để chỉnh & lưu</button>
        </div>
      `;
      $('btnSimGoCustom')?.addEventListener('click', () => switchTab('custom'));
    }

    const body = $('simBody');
    if (!body) return;

    const simEval = evaluateAll(courses, sp.ielts || state.ielts);
    const bottlenecks = courses.filter(c => (simEval[c.code] || defaultEval(c)).isBottleneck);
    if (!state.simCourseCode || !courses.some(c => c.code === state.simCourseCode)) {
      state.simCourseCode = bottlenecks[0]?.code || courses[0]?.code || '';
    }

    const newSlots = {};
    const reasons = {};
    courses.forEach(c => { newSlots[c.code] = c.slot; });

    if (state.simScenario === 'course') {
      const target = courses.find(c => c.code === state.simCourseCode);
      if (target) {
        newSlots[target.code] = advanceMainTerms(target.slot, state.simDelayTerms);
        reasons[target.code] = `Trượt / hoãn +${state.simDelayTerms} HK chính`;
      }
    } else {
      const targetIelts = ieltsNum(state.simIeltsTarget);
      courses.forEach(c => {
        if (c.ielts && ieltsNum(c.ielts) >= targetIelts && (!hasSaved || c.status !== 'passed')) {
          newSlots[c.code] = advanceMainTerms(c.slot, state.simIeltsDelay);
          reasons[c.code] = `Chờ chứng chỉ IELTS ${state.simIeltsTarget} (+${state.simIeltsDelay} HK)`;
        }
      });
    }

    for (let pass = 0; pass < 16; pass++) {
      let changed = false;
      courses.forEach(c => {
        (c.prereq || []).forEach(p => {
          if (newSlots[p] !== undefined && newSlots[p] >= newSlots[c.code]) {
            newSlots[c.code] = advanceMainTerms(newSlots[p], 1);
            reasons[c.code] = `Đẩy lùi dây chuyền do tiên quyết ${p}`;
            changed = true;
          }
        });
        (c.coreq || []).forEach(p => {
          if (newSlots[p] !== undefined && newSlots[p] > newSlots[c.code]) {
            newSlots[c.code] = newSlots[p];
            reasons[c.code] = `Đẩy lùi theo môn song hành ${p}`;
            changed = true;
          }
        });
      });
      if (!changed) break;
    }

    const impacted = courses.filter(c => newSlots[c.code] > c.slot).sort((a,b) => newSlots[a.code] - newSlots[b.code]);
    const oldGradSlot = courses.length ? Math.max(...courses.map(c => c.slot)) : 15;
    const newGradSlot = courses.length ? Math.max(...courses.map(c => newSlots[c.code])) : 15;

    let delayTerms = 0, delayWeeks = 0;
    for (let s = oldGradSlot + 1; s <= newGradSlot; s++) {
      const isSum = ((s - 1) % 4) + 1 === 4;
      delayTerms++;
      delayWeeks += isSum ? 10 : 12;
    }

    body.innerHTML = `
      <div class="sim-grid">
        <div class="card">
          <h3 style="font-size:var(--fs-md);font-weight:700;color:var(--text);margin-bottom:10px">🎛️ Thiết lập kịch bản</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px">
            <button class="btn btn-sm ${state.simScenario==='course'?'btn-primary':'btn-secondary'}" id="btnScenCourse">A. Trượt / Hoãn môn</button>
            <button class="btn btn-sm ${state.simScenario==='ielts'?'btn-primary':'btn-secondary'}" id="btnScenIelts">B. Trễ IELTS</button>
          </div>

          ${state.simScenario === 'course' ? `
            <div class="form-group">
              <label class="form-lbl">Chọn môn học</label>
              <select id="simCourseSel" class="input">
                ${courses.map(c => `<option value="${esc(c.code)}" ${c.code===state.simCourseCode?'selected':''}>${esc(c.code)} — ${esc(c.name)} (${slotLabel(c.slot, semList)})</option>`).join('')}
              </select>
            </div>
            ${bottlenecks.length ? `
              <div class="form-group">
                <div class="form-lbl">🔥 Chọn nhanh môn nút cổ chai (${bottlenecks.length}):</div>
                <div class="chip-wrap">
                  ${bottlenecks.map(c => `<button class="dep-chip" data-sim-pick="${esc(c.code)}">${esc(c.code)}</button>`).join('')}
                </div>
              </div>
            ` : ''}
            <div class="form-group">
              <label class="form-lbl">Số học kỳ chính bị trễ</label>
              <select id="simDelaySel" class="input">
                <option value="1" ${state.simDelayTerms===1?'selected':''}>Trễ +1 học kỳ chính (+12 tuần)</option>
                <option value="2" ${state.simDelayTerms===2?'selected':''}>Trễ +2 học kỳ chính (+24 tuần)</option>
                <option value="3" ${state.simDelayTerms===3?'selected':''}>Trễ +3 học kỳ chính (+36 tuần)</option>
              </select>
            </div>
          ` : `
            <div class="form-group">
              <label class="form-lbl">Mốc chứng chỉ bị trễ</label>
              <select id="simIeltsTargetSel" class="input">
                <option value="5.5" ${state.simIeltsTarget==='5.5'?'selected':''}>IELTS 5.5 / Level 5</option>
                <option value="6.0" ${state.simIeltsTarget==='6.0'?'selected':''}>IELTS 6.0</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-lbl">Số học kỳ bị trễ</label>
              <select id="simIeltsDelaySel" class="input">
                <option value="1" ${state.simIeltsDelay===1?'selected':''}>Trễ +1 học kỳ</option>
                <option value="2" ${state.simIeltsDelay===2?'selected':''}>Trễ +2 học kỳ</option>
                <option value="3" ${state.simIeltsDelay===3?'selected':''}>Trễ +3 học kỳ</option>
              </select>
            </div>
          `}
        </div>

        <div class="card">
          <div class="sim-kpi">
            <div class="card-elev">
              <div style="font-size:var(--fs-xs);color:var(--muted)">Ảnh hưởng Domino</div>
              <div class="mono" style="font-size:var(--fs-xl);font-weight:700;color:var(--amber)">${impacted.length} môn</div>
            </div>
            <div class="card-elev">
              <div style="font-size:var(--fs-xs);color:var(--muted)">Số học kỳ trễ</div>
              <div class="mono" style="font-size:var(--fs-xl);font-weight:700;color:${delayTerms?'var(--rose)':'var(--teal)'}">+${delayTerms} HK</div>
            </div>
            <div class="card-elev">
              <div style="font-size:var(--fs-xs);color:var(--muted)">Số tuần ước tính trễ</div>
              <div class="mono" style="font-size:var(--fs-xl);font-weight:700;color:${delayWeeks?'var(--rose)':'var(--teal)'}">≈${delayWeeks}w</div>
            </div>
            <div class="card-elev">
              <div style="font-size:var(--fs-xs);color:var(--muted)">Mốc tốt nghiệp mới</div>
              <div style="font-size:var(--fs-sm);font-weight:700;margin-top:4px;color:${delayTerms?'var(--rose)':'var(--teal)'}">${slotLabel(newGradSlot, semList)}</div>
            </div>
          </div>

          <div class="sim-table-wrap">
            <table class="sim-table">
              <thead><tr><th>Mã môn</th><th>Tên môn</th><th>Học kỳ cũ → Học kỳ mới</th><th>Lý do đẩy lùi</th></tr></thead>
              <tbody>
                ${impacted.length ? impacted.map(c => `
                  <tr>
                    <td><strong class="mono">${esc(c.code)}</strong></td>
                    <td>${esc(c.name)}</td>
                    <td><span class="badge b-slate">${slotLabel(c.slot, semList)}</span> → <span class="badge b-rose">${slotLabel(newSlots[c.code], semList)}</span></td>
                    <td style="color:var(--rose)">${esc(reasons[c.code] || '')}</td>
                  </tr>
                `).join('') : `<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:18px">Không có môn nào bị đẩy lùi trong kịch bản này.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    $('btnScenCourse')?.addEventListener('click', () => { state.simScenario = 'course'; renderSimView(); });
    $('btnScenIelts')?.addEventListener('click', () => { state.simScenario = 'ielts'; renderSimView(); });
    $('simCourseSel')?.addEventListener('change', e => { state.simCourseCode = e.target.value; renderSimView(); });
    $('simDelaySel')?.addEventListener('change', e => { state.simDelayTerms = Number(e.target.value); renderSimView(); });
    $('simIeltsTargetSel')?.addEventListener('change', e => { state.simIeltsTarget = e.target.value; renderSimView(); });
    $('simIeltsDelaySel')?.addEventListener('change', e => { state.simIeltsDelay = Number(e.target.value); renderSimView(); });
    body.querySelectorAll('[data-sim-pick]').forEach(b => b.addEventListener('click', () => {
      state.simCourseCode = b.dataset.simPick; renderSimView();
    }));
  }

  // ==================== TAB 05: ADVISOR / LECTURER WORKSPACE ====================
  function buildDemoStudentCode(variant) {
    if (variant === 1) {
      // SV mẫu 1: Nguyễn Thùy Linh — Đúng tiến độ (~88 TC passed, 18 TC studying), IELTS 5.5, chờ IELTS 6.0 mở lớp Năm 3
      const courses = DEFAULT_COURSES.map(c => {
        const copy = clone(c);
        if (c.slot <= 6) copy.status = 'passed';
        else if (c.slot === 7) copy.status = c.code === 'NUR 320' ? 'planned' : 'studying';
        else copy.status = 'planned';
        return copy;
      });
      return encodePlanPayload(
        { name: 'Nguyễn Thùy Linh', mssv: '2677203018', email: 'linh.nguyen.nur26@eiu.edu.vn' },
        '5.5', DEFAULT_SEMESTERS_16, courses
      );
    }
    // SV mẫu 2: Trần Minh Khoa — Rớt NUR 313, NUR 323/324 xung đột ở HK 3.2, quá tải 20 TC ở HK 3.2
    const courses = DEFAULT_COURSES.map(c => {
      const copy = clone(c);
      if (c.slot <= 7) copy.status = 'passed';
      else if (c.slot === 9) copy.status = c.code === 'NUR 313' ? 'failed' : 'passed';
      else if (c.slot === 10) copy.status = 'studying';
      else copy.status = 'planned';
      if (c.code === 'NUR 340' || c.code === 'NUR 331') copy.slot = 10; // tạo quá tải 20 TC ở HK 3.2
      return copy;
    });
    return encodePlanPayload(
      { name: 'Trần Minh Khoa', mssv: '2677203042', email: 'khoa.tran.nur26@eiu.edu.vn' },
      '6.0', DEFAULT_SEMESTERS_16, courses
    );
  }

  function auditStudentPlan(rec) {
    const courses = rec.courses || [];
    const sems = rec.semesters?.length ? rec.semesters : DEFAULT_SEMESTERS_16;
    const evMap = evaluateAll(courses, rec.ielts || '5.5');

    let passedTC = 0, studyingTC = 0, plannedTC = 0;
    const prereqViolations = [], ieltsBlocked = [], failedCourses = [];
    const blockStats = {
      DC:{passed:0,studying:0,planned:0,target:52},
      CSN:{passed:0,studying:0,planned:0,target:48},
      NGANH:{passed:0,studying:0,planned:0,target:64},
      CN:{passed:0,studying:0,planned:0,target:16},
      TN:{passed:0,studying:0,planned:0,target:6}
    };

    courses.forEach(c => {
      const ev = evMap[c.code] || defaultEval(c);
      const tc = c.block === 'COND' ? 0 : (Number(c.credits) || 0);
      if (c.status === 'passed') passedTC += tc;
      else if (c.status === 'studying') studyingTC += tc;
      else if (c.status === 'planned') plannedTC += tc;
      else if (c.status === 'failed') failedCourses.push(c);

      if (blockStats[c.block]) {
        if (c.status === 'passed') blockStats[c.block].passed += tc;
        else if (c.status === 'studying') blockStats[c.block].studying += tc;
        else if (c.status === 'planned') blockStats[c.block].planned += tc;
      }

      const nonIelts = ev.conflicts.filter(m => !m.startsWith('Thiếu IELTS'));
      if (nonIelts.length) prereqViolations.push({ course: c, reasons: nonIelts });
      if (!ev.ieltsOk) ieltsBlocked.push({ course: c, req: c.ielts });
    });

    const overloadedSems = [];
    sems.forEach(s => {
      const inSem = courses.filter(c => c.slot === s.id);
      const tc = inSem.reduce((sum, c) => sum + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
      const max = s.isSummer ? 10 : 18;
      if (tc > max) overloadedSems.push({ sem: s, tc, max });
    });

    const bottleneckCodes = ['NUR 313', 'NUR 314', 'NUR 324', 'NUR 410'];
    const bottlenecks = bottleneckCodes.map(code => {
      const found = courses.find(c => c.code === code);
      return { code, status: found ? found.status : 'unplaced', slot: found ? found.slot : null };
    });

    const placedCodes = new Set(courses.map(c => c.code));
    const missingMandatory = DEFAULT_COURSES.filter(c => !c.electiveGroup && !placedCodes.has(c.code));

    const conflictTotal = prereqViolations.length + overloadedSems.length + failedCourses.length;
    const risk = conflictTotal > 0 ? 'high' : (ieltsBlocked.length > 0 || ieltsNum(rec.ielts) < 6.0 ? 'warn' : 'ok');
    const gradSlot = courses.length ? Math.max(...courses.map(c => c.slot)) : 15;

    return {
      evMap, passedTC, studyingTC, plannedTC,
      prereqViolations, ieltsBlocked, overloadedSems, failedCourses,
      bottlenecks, missingMandatory, blockStats, conflictTotal, risk, gradSlot
    };
  }

  function upsertRosterStudent(decoded, sourceTag = 'Mã EIU26') {
    const id = (decoded.profile.email || decoded.profile.mssv || decoded.profile.name || ('sv_' + Date.now())).toLowerCase();
    const existing = state.advisorRoster.find(x => x.id === id);
    const entry = {
      id,
      profile: decoded.profile,
      ielts: decoded.ielts,
      semesters: decoded.semesters,
      courses: decoded.courses,
      advisingStatus: existing?.advisingStatus || 'pending',
      notes: existing?.notes || '',
      updatedAt: new Date().toLocaleString('vi-VN'),
      sourceTag
    };
    if (existing) Object.assign(existing, entry);
    else state.advisorRoster.unshift(entry);
    state.advSelectedId = id;
    state.advSelectedCourse = null;
    persistAdvisorRoster();
    renderAdvisorView();
  }

  function scanLocalBrowserStudents() {
    let found = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(STORAGE_KEY + '_')) continue;
        const email = key.slice((STORAGE_KEY + '_').length);
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const d = JSON.parse(raw);
        const courses = (d.savedProfilePlan?.courses?.length ? d.savedProfilePlan.courses : d.customPlan) || [];
        if (!courses.length) continue;
        const sems = (d.savedProfilePlan?.semesters?.length ? d.savedProfilePlan.semesters : d.customSemesters) || clone(DEFAULT_SEMESTERS_16);
        const prof = d.profile || { name: email.split('@')[0], mssv: '', email };
        upsertRosterStudent({
          profile: { name: prof.name || email.split('@')[0], mssv: prof.mssv || '', email },
          ielts: d.savedProfilePlan?.ielts || d.ielts || '5.5',
          semesters: sems,
          courses
        }, 'Trình duyệt');
        found++;
      }
    } catch (e) { console.warn(e); }
    showToast(found ? `💻 Đã quét và đồng bộ ${found} hồ sơ SV trên trình duyệt này!` : 'Không tìm thấy hồ sơ SV nào đã xếp môn trên trình duyệt này.');
  }

  function renderAdvisorView() {
    const roster = state.advisorRoster;
    const auditedMap = {};
    let conflictSv = 0, missingIeltsSv = 0, sumTC = 0;

    roster.forEach(r => {
      const a = auditStudentPlan(r);
      auditedMap[r.id] = a;
      if (a.conflictTotal > 0) conflictSv++;
      if (ieltsNum(r.ielts) < 6.0) missingIeltsSv++;
      sumTC += (a.passedTC + a.studyingTC);
    });
    const avgTC = roster.length ? Math.round(sumTC / roster.length) : 0;

    if ($('advKpiGrid')) {
      $('advKpiGrid').innerHTML = `
        <div class="card">
          <div style="font-size:var(--fs-xs);color:var(--muted)">Tổng SV đang theo dõi</div>
          <div class="mono" style="font-size:var(--fs-xl);font-weight:700;color:var(--sky)">${roster.length} SV</div>
        </div>
        <div class="card">
          <div style="font-size:var(--fs-xs);color:var(--muted)">SV có xung đột / cảnh báo</div>
          <div class="mono" style="font-size:var(--fs-xl);font-weight:700;color:${conflictSv?'var(--rose)':'var(--teal)'}">${conflictSv} SV</div>
        </div>
        <div class="card">
          <div style="font-size:var(--fs-xs);color:var(--muted)">SV chưa đạt IELTS 6.0</div>
          <div class="mono" style="font-size:var(--fs-xl);font-weight:700;color:${missingIeltsSv?'var(--amber)':'var(--teal)'}">${missingIeltsSv} SV</div>
        </div>
        <div class="card">
          <div style="font-size:var(--fs-xs);color:var(--muted)">Tiến độ TB (Đạt + Đang học)</div>
          <div class="mono" style="font-size:var(--fs-xl);font-weight:700;color:var(--teal)">${avgTC} / 186 TC</div>
        </div>
      `;
    }

    document.querySelectorAll('[data-adv-filter]').forEach(b => {
      b.className = `btn btn-xs ${b.dataset.advFilter === state.advFilter ? 'btn-primary' : 'btn-secondary'}`;
    });

    const q = state.advSearch.trim().toLowerCase();
    const filtered = roster.filter(r => {
      const a = auditedMap[r.id];
      if (state.advFilter === 'conflict' && a.conflictTotal === 0) return false;
      if (state.advFilter === 'ielts' && ieltsNum(r.ielts) >= 6.0) return false;
      if (state.advFilter === 'ok' && a.risk !== 'ok') return false;
      if (q && !`${r.profile.name} ${r.profile.mssv} ${r.profile.email}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const rList = $('advRosterList');
    if (rList) {
      const riskMap = { ok:['✅ Ổn định','b-teal'], warn:['⚠️ Cần lưu ý','b-amber'], high:['🚨 Nguy cơ trễ','b-rose'] };
      const advStMap = { pending:'Chưa duyệt', approved:'✅ Đã duyệt', meeting:'⚠️ Cần gặp', warning:'🚨 Cảnh báo HV' };

      rList.innerHTML = filtered.length ? filtered.map(r => {
        const a = auditedMap[r.id];
        const [rLbl, rCls] = riskMap[a.risk];
        const pct = Math.min(100, Math.round(((a.passedTC + a.studyingTC) / 186) * 100));
        return `
          <div class="roster-card ${r.id===state.advSelectedId?'selected':''}" data-adv-pick="${esc(r.id)}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
              <div style="min-width:0">
                <div style="font-weight:700;font-size:var(--fs-sm);color:var(--text)">${esc(r.profile.name)}</div>
                <div style="font-size:11px;color:var(--sky)">${esc(r.profile.email || 'Chưa có email')}</div>
              </div>
              <button class="btn btn-rose btn-xs" data-adv-del="${esc(r.id)}" title="Xóa khỏi danh sách">✕</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:4px">
              <span class="badge b-slate mono">${esc(r.profile.mssv || 'N/A')}</span>
              <span class="badge ${ieltsNum(r.ielts)>=6?'b-teal':'b-amber'}">IELTS ${esc(r.ielts==='none'?'<5.5':r.ielts)}</span>
              <span class="badge ${rCls}">${rLbl}</span>
              <span class="badge b-indigo">${advStMap[r.advisingStatus] || 'Chưa duyệt'}</span>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:3px">
                <span class="mono">Đạt ${a.passedTC} + Học ${a.studyingTC} / 186 TC</span>
                <span>Xung đột: <strong style="color:${a.conflictTotal?'var(--rose)':'var(--teal)'}">${a.conflictTotal}</strong></span>
              </div>
              <div class="prog-bar"><div class="prog-fill" style="width:${pct}%;background:linear-gradient(90deg,var(--sky),var(--teal))"></div></div>
            </div>
          </div>
        `;
      }).join('') : `<div style="text-align:center;padding:24px 10px;font-size:var(--fs-xs);color:var(--muted);border:1px dashed var(--border2);border-radius:10px">Chưa có sinh viên nào. Hãy dán mã <strong>EIU26_...</strong> hoặc bấm nút <strong>Nạp SV mẫu</strong> ở trên.</div>`;

      rList.querySelectorAll('[data-adv-pick]').forEach(el => el.addEventListener('click', e => {
        if (e.target.closest('[data-adv-del]')) return;
        state.advSelectedId = el.dataset.advPick;
        state.advSelectedCourse = null;
        renderAdvisorView();
      }));
      rList.querySelectorAll('[data-adv-del]').forEach(b => b.addEventListener('click', () => {
        state.advisorRoster = state.advisorRoster.filter(x => x.id !== b.dataset.advDel);
        if (state.advSelectedId === b.dataset.advDel) state.advSelectedId = state.advisorRoster[0]?.id || null;
        persistAdvisorRoster();
        renderAdvisorView();
      }));
    }

    const panel = $('advAuditPanel');
    if (!panel) return;
    const rec = roster.find(x => x.id === state.advSelectedId);
    if (!rec) {
      panel.innerHTML = `
        <div class="card" style="text-align:center;padding:42px 20px">
          <div style="font-size:38px;margin-bottom:8px">🎓</div>
          <h3 style="font-size:var(--fs-lg);font-weight:700;color:var(--text);margin-bottom:6px">Chọn hoặc nhập mã Sinh viên để Kiểm toán Lộ trình</h3>
          <p style="font-size:var(--fs-sm);color:var(--muted);max-width:500px;margin:0 auto">
            Hệ thống sẽ tự động kiểm tra vi phạm tiên quyết/song hành, môn bị chặn do thiếu IELTS, học kỳ vượt tải tín chỉ, 4 môn nút cổ chai và tiến độ 5 khối kiến thức CTĐT 2026.
          </p>
        </div>
      `;
      return;
    }

    const a = auditedMap[rec.id];
    const sems = rec.semesters?.length ? rec.semesters : DEFAULT_SEMESTERS_16;
    const stText = { passed:'✅ Đạt', studying:'📘 Đang học', planned:'🗓️ Dự kiến', failed:'❌ Chưa đạt', unplaced:'⬜ Chưa xếp' };
    const stCls = { passed:'b-teal', studying:'b-sky', planned:'b-slate', failed:'b-rose', unplaced:'b-slate' };

    panel.innerHTML = `
      <div class="card" style="display:flex;flex-direction:column;gap:14px">
        <!-- Audit Header -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;padding-bottom:12px;border-bottom:1px solid var(--border)">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <h3 style="font-size:var(--fs-lg);font-weight:700;color:var(--text)">${esc(rec.profile.name)}</h3>
              <span class="badge b-slate mono">${esc(rec.profile.mssv || 'N/A')}</span>
              <span class="badge ${ieltsNum(rec.ielts)>=6?'b-teal':'b-amber'}">🌐 IELTS ${esc(rec.ielts==='none'?'Chưa đạt 5.5':rec.ielts)}</span>
            </div>
            <div style="font-size:var(--fs-xs);color:var(--muted);margin-top:4px">
              ${esc(rec.profile.email || '')} • Dự kiến tốt nghiệp: <strong style="color:var(--sky)">${slotLabel(a.gradSlot, sems)}</strong> • Cập nhật: ${esc(rec.updatedAt)}
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center">
            <select id="advStatusSel" class="select-sm">
              <option value="pending" ${rec.advisingStatus==='pending'?'selected':''}>Chưa duyệt</option>
              <option value="approved" ${rec.advisingStatus==='approved'?'selected':''}>✅ Đã duyệt lộ trình</option>
              <option value="meeting" ${rec.advisingStatus==='meeting'?'selected':''}>⚠️ Cần gặp tư vấn</option>
              <option value="warning" ${rec.advisingStatus==='warning'?'selected':''}>🚨 Cảnh báo học vụ</option>
            </select>
            <button id="btnAdvCopyFeedback" class="btn btn-teal btn-sm">📋 Sao chép nhận xét gửi SV</button>
            <button id="btnAdvExportCsv" class="btn btn-secondary btn-sm">⬇️ Xuất CSV SV</button>
          </div>
        </div>

        <!-- 5-Block Credit Breakdown -->
        <div>
          <div style="font-size:var(--fs-xs);font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:7px">Tiến độ 5 khối kiến thức CTĐT 2026 (Đạt + Đang học / Yêu cầu)</div>
          <div class="block-strip" style="margin-top:0">
            ${['DC','CSN','NGANH','CN','TN'].map(k => {
              const bs = a.blockStats[k];
              const m = BLOCK_META[k];
              const pct = Math.min(100, Math.round(((bs.passed + bs.studying) / bs.target) * 100));
              return `
                <div class="card-elev" style="padding:8px 10px">
                  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px">
                    <span style="color:var(--muted)">${m.short}</span>
                    <strong class="mono" style="color:${m.color}">${bs.passed}+${bs.studying}/${bs.target}</strong>
                  </div>
                  <div class="prog-bar" style="height:6px"><div class="prog-fill" style="width:${pct}%;background:${m.color}"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Automated 5-Point Audit Report -->
        <div class="audit-grid">
          <div class="audit-box">
            <div class="audit-title">
              <span>1. Vi phạm Tiên quyết / Song hành</span>
              <span class="badge ${a.prereqViolations.length?'b-rose':'b-teal'}">${a.prereqViolations.length}</span>
            </div>
            <div class="audit-list">
              ${a.prereqViolations.length ? a.prereqViolations.map(v => `
                <div class="audit-row"><strong class="mono" style="color:var(--rose)">${esc(v.course.code)}</strong> (${slotLabel(v.course.slot, sems)}): ${esc(v.reasons.join(' • '))}</div>
              `).join('') : `<div style="color:var(--teal)">✅ Không có vi phạm tiên quyết/song hành.</div>`}
            </div>
          </div>

          <div class="audit-box">
            <div class="audit-title">
              <span>2. Môn bị chặn do thiếu IELTS</span>
              <span class="badge ${a.ieltsBlocked.length?'b-amber':'b-teal'}">${a.ieltsBlocked.length}</span>
            </div>
            <div class="audit-list">
              ${a.ieltsBlocked.length ? a.ieltsBlocked.map(x => `
                <div class="audit-row"><strong class="mono" style="color:var(--amber)">${esc(x.course.code)}</strong> — ${esc(x.course.name)} <span class="badge b-amber">${esc(x.req)}</span></div>
              `).join('') : `<div style="color:var(--teal)">✅ Đáp ứng đủ điều kiện Tiếng Anh cho các môn đã xếp.</div>`}
            </div>
          </div>

          <div class="audit-box">
            <div class="audit-title">
              <span>3. Học kỳ vượt tải tín chỉ</span>
              <span class="badge ${a.overloadedSems.length?'b-rose':'b-teal'}">${a.overloadedSems.length}</span>
            </div>
            <div class="audit-list">
              ${a.overloadedSems.length ? a.overloadedSems.map(o => `
                <div class="audit-row"><strong style="color:var(--rose)">${esc(semFullLabel(o.sem))}</strong>: <span class="mono">${o.tc} / ${o.max} TC</span> (vượt ${o.tc - o.max} TC)</div>
              `).join('') : `<div style="color:var(--teal)">✅ Tất cả học kỳ đều trong giới hạn tín chỉ.</div>`}
            </div>
          </div>

          <div class="audit-box">
            <div class="audit-title">
              <span>4. 4 Môn nút cổ chai & Môn chưa đạt</span>
              <span class="badge ${a.failedCourses.length?'b-rose':'b-sky'}">${a.failedCourses.length} chưa đạt</span>
            </div>
            <div class="chip-wrap" style="margin-bottom:8px">
              ${a.bottlenecks.map(b => `<span class="badge ${stCls[b.status]} mono">${b.code}: ${stText[b.status]}</span>`).join('')}
            </div>
            ${a.failedCourses.length ? `<div style="font-size:var(--fs-xs);color:var(--rose)">Cần học lại: ${a.failedCourses.map(c => `<strong class="mono">${esc(c.code)}</strong>`).join(', ')}</div>` : `<div style="font-size:var(--fs-xs);color:var(--teal)">✅ Không có môn nào đang ở trạng thái Chưa đạt.</div>`}
          </div>
        </div>

        <!-- Section 5: Missing Mandatory Courses -->
        <details class="card-elev">
          <summary style="cursor:pointer;font-size:var(--fs-xs);font-weight:700;color:var(--text)">5. Môn bắt buộc CTĐT 2026 chưa xếp vào lộ trình (${a.missingMandatory.length} môn)</summary>
          <div class="chip-wrap" style="margin-top:8px">
            ${a.missingMandatory.length ? a.missingMandatory.map(c => `<span class="badge b-slate mono">${esc(c.code)} (${c.credits} TC)</span>`).join('') : `<span style="font-size:var(--fs-xs);color:var(--teal)">✅ Sinh viên đã xếp đủ toàn bộ môn bắt buộc.</span>`}
          </div>
        </details>

        <!-- Read-only Visual Semester Grid -->
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px">
            <div style="font-size:var(--fs-sm);font-weight:700;color:var(--text)">🗓️ Lưới Lộ trình Học kỳ của Sinh viên (Nhấp thẻ môn để xem tiên quyết & mở khóa)</div>
          </div>
          <div id="advInlineCourseInfo" style="margin-bottom:8px"></div>
          <div class="sem-grid">
            ${sems.map(sem => {
              const items = rec.courses.filter(c => c.slot === sem.id);
              if (!items.length) return '';
              const tc = items.reduce((s, c) => s + (c.block === 'COND' ? 0 : Number(c.credits)||0), 0);
              const max = sem.isSummer ? 10 : 18;
              const over = tc > max;
              return `
                <div class="sem-col ${sem.isSummer?'summer':''}" style="min-width:236px;width:236px">
                  <div class="sem-head">
                    <div class="sem-title-row">
                      <span class="sem-title">${esc(semFullLabel(sem))}</span>
                      <span class="badge ${over?'b-rose':(sem.isSummer?'b-amber':'b-slate')} mono">${tc}/${max} TC</span>
                    </div>
                  </div>
                  <div class="sem-body">
                    ${items.map(c => {
                      const ev = a.evMap[c.code] || defaultEval(c);
                      return `
                        <div class="c-card st-${ev.readiness} ${state.advSelectedCourse===c.code?'hl-selected':''}" data-adv-course="${esc(c.code)}">
                          <div class="c-top">
                            <span class="c-code">${esc(c.code)}</span>
                            <span class="badge ${stCls[ev.readiness]}">${stText[ev.readiness]}</span>
                          </div>
                          <div class="c-name">${esc(c.name)}</div>
                          <div class="c-badges">
                            <span class="badge b-slate mono">${c.credits} TC</span>
                            ${ev.conflicts.map(m => `<span class="badge b-rose">⚠️ ${esc(m)}</span>`).join('')}
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Advisor Notes -->
        <div>
          <label class="form-lbl" for="advNotesInput">📝 Ghi chú Cố vấn học tập (tự động lưu theo tài khoản cố vấn)</label>
          <textarea id="advNotesInput" class="input" placeholder="Nhập nhận xét, khuyến nghị điều chỉnh học kỳ hoặc nhắc nhở chứng chỉ IELTS cho sinh viên...">${esc(rec.notes || '')}</textarea>
        </div>
      </div>
    `;

    $('advStatusSel')?.addEventListener('change', e => {
      rec.advisingStatus = e.target.value;
      persistAdvisorRoster();
      renderAdvisorView();
      showToast('Đã cập nhật trạng thái duyệt cố vấn!');
    });
    $('advNotesInput')?.addEventListener('input', e => {
      rec.notes = e.target.value;
      persistAdvisorRoster();
    });
    $('btnAdvExportCsv')?.addEventListener('click', () => exportCsv(rec.courses, sems, `Audit_${rec.profile.mssv || rec.profile.name}`));
    $('btnAdvCopyFeedback')?.addEventListener('click', () => {
      const lines = [
        `[EIU NurPath 2026 - NHẬN XÉT CỐ VẤN HỌC TẬP]`,
        `Sinh viên: ${rec.profile.name} (${rec.profile.mssv || 'N/A'}) - ${rec.profile.email || ''}`,
        `Tiến độ: Đã đạt ${a.passedTC} TC | Đang học ${a.studyingTC} TC | Dự kiến ${a.plannedTC} TC (Tổng/186 TC)`,
        `Trình độ Tiếng Anh: IELTS ${rec.ielts === 'none' ? 'Chưa đạt 5.5' : rec.ielts}`,
        `Dự kiến tốt nghiệp: ${slotLabel(a.gradSlot, sems)}`,
        `- Vi phạm tiên quyết/song hành: ${a.prereqViolations.length ? a.prereqViolations.map(v => `${v.course.code} (${v.reasons.join(', ')})`).join('; ') : 'Không có'}`,
        `- Môn bị chặn do thiếu IELTS: ${a.ieltsBlocked.length ? a.ieltsBlocked.map(x => `${x.course.code} (${x.req})`).join(', ') : 'Không có'}`,
        `- Học kỳ vượt tải: ${a.overloadedSems.length ? a.overloadedSems.map(o => `${semFullLabel(o.sem)} (${o.tc}/${o.max} TC)`).join(', ') : 'Không có'}`,
        `- Ghi chú của Cố vấn (${state.user?.name || 'GV'}): ${rec.notes || 'Lộ trình hợp lý, tiếp tục phát huy.'}`
      ];
      copyText(lines.join('\n'), '📋 Đã sao chép nhận xét cố vấn để gửi cho sinh viên!');
    });

    panel.querySelectorAll('[data-adv-course]').forEach(el => el.addEventListener('click', () => {
      const code = el.dataset.advCourse;
      state.advSelectedCourse = code;
      const c = rec.courses.find(x => x.code === code);
      const ev = a.evMap[code] || defaultEval(c);
      const info = $('advInlineCourseInfo');
      if (info && c) {
        info.innerHTML = `
          <div class="card-elev" style="font-size:var(--fs-xs);display:flex;flex-wrap:wrap;gap:10px;align-items:center;border-color:var(--sky)">
            <strong class="mono" style="color:var(--sky)">${esc(c.code)} — ${esc(c.name)}</strong>
            <span>🟠 Tiên quyết: <strong class="mono">${(c.prereq||[]).join(', ') || 'Không'}</strong></span>
            <span>🟣 Song hành: <strong class="mono">${(c.coreq||[]).join(', ') || 'Không'}</strong></span>
            <span>🟢 Mở khóa: <strong class="mono">${ev.directUnlocks.join(', ') || 'Không'}</strong></span>
          </div>
        `;
      }
      panel.querySelectorAll('[data-adv-course]').forEach(x => x.classList.toggle('hl-selected', x.dataset.advCourse === code));
    }));
  }

  // ==================== MODALS, SHARE, CSV, AUTH ====================
  const openModal = id => $(id)?.classList.add('open');
  const closeModal = id => $(id)?.classList.remove('open');

  function openCourseModal(mode, course = null) {
    $('cfMode').value = mode;
    $('cfOrigCode').value = course ? course.code : '';
    $('courseModalTitle').textContent = mode === 'edit-std' ? `✏️ Sửa môn ${course.code}` : (mode === 'add-custom' ? '＋ Tạo môn mới (Lộ trình cá nhân)' : '＋ Thêm môn vào Lộ trình chuẩn');
    const semList = mode === 'add-custom' ? state.customSemesters : DEFAULT_SEMESTERS_16.filter(s => s.id !== 16);
    $('cfSlot').innerHTML = semList.map(s => `<option value="${s.id}">${esc(semFullLabel(s))}</option>`).join('');
    $('cfCode').value = course ? course.code : '';
    $('cfName').value = course ? course.name : '';
    $('cfCredits').value = course ? course.credits : 3;
    $('cfBlock').value = course ? course.block : 'NGANH';
    $('cfSlot').value = course ? course.slot : semList[0].id;
    $('cfIelts').value = course ? course.ielts : '';
    $('cfPrereq').value = course ? (course.prereq || []).join(', ') : '';
    $('courseFormErr').classList.remove('show');
    openModal('courseModal');
  }

  function openAccountModal() {
    if (!state.user) return;
    $('accEmail').value = state.user.email;
    $('accName').value = state.user.name || '';
    $('accMssv').value = state.user.mssv || '';
    $('accRole').value = state.user.role || 'student';
    $('accErr').classList.remove('show');
    openModal('accountModal');
  }

  function openShareModal() {
    const courses = state.customPlan.length ? state.customPlan : state.savedProfilePlan.courses;
    const sems = state.customPlan.length ? state.customSemesters : (state.savedProfilePlan.semesters?.length ? state.savedProfilePlan.semesters : DEFAULT_SEMESTERS_16);
    const code = encodePlanPayload(state.user, state.ielts, sems, courses);
    $('shareCodeOut').value = code;
    $('shareLinkOut').value = `${location.origin}${location.pathname}#plan=${encodeURIComponent(code)}`;
    $('shareCodeIn').value = '';
    openModal('shareModal');
  }

  function applyShareCodeToCustom(raw) {
    try {
      const dec = decodePlanPayload(raw);
      state.ielts = dec.ielts;
      state.customSemesters = dec.semesters;
      state.customPlan = dec.courses;
      state.isDirty = true;
      persistAll();
      renderAll();
      closeModal('shareModal');
      switchTab('custom');
      showToast(`🔗 Đã nạp lộ trình (${dec.courses.length} môn) vào Mục 03!`);
    } catch {
      showToast('⚠️ Mã chia sẻ không hợp lệ.');
    }
  }

  function exportCsv(list, semList, suffix) {
    const rows = [['Học kỳ','Mã môn','Tên môn','Tín chỉ','Khối','Trạng thái','IELTS']];
    [...list].sort((a,b) => a.slot - b.slot).forEach(c => {
      rows.push([slotLabel(c.slot, semList), c.code, c.name, c.credits, c.block, c.status, c.ielts]);
    });
    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8;'}));
    a.download = `EIU_NurPath_2026_${suffix}.csv`;
    a.click();
    showToast('⬇️ Đã xuất tệp CSV!');
  }

  function logoutUser() {
    localStorage.removeItem(SESSION_KEY);
    state.user = null;
    closeModal('accountModal');
    $('loginOverlay')?.classList.add('open');
  }

  function completeLogin(email, name, mssv, role) {
    const normRole = (role === 'advisor' || role === 'Cố vấn học tập') ? 'advisor' : 'student';
    state.user = {
      email: email.trim().toLowerCase(),
      name: (name || '').trim() || email.split('@')[0],
      mssv: (mssv || '').trim(),
      role: normRole
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(state.user));
    $('loginOverlay')?.classList.remove('open');
    loadAccountData();
    if (location.hash.startsWith('#plan=')) {
      const code = decodeURIComponent(location.hash.slice(6));
      if (normRole === 'advisor') {
        try {
          upsertRosterStudent(decodePlanPayload(code), 'URL #plan');
          switchTab('advisor');
        } catch {}
      } else {
        applyShareCodeToCustom(code);
      }
      history.replaceState(null, '', location.pathname);
    } else {
      renderAll();
      switchTab(normRole === 'advisor' ? 'advisor' : 'overview');
    }
    showToast(`Chào mừng ${state.user.name} (${roleLabel(normRole)})!`);
  }

  // ==================== BIND EVENTS ====================
  function bindEvents() {
    const toggleLeftMenu = () => {
      if (window.innerWidth <= 960) document.body.classList.toggle('mobile-menu-open');
      else document.body.classList.toggle('menu-collapsed');
    };
    $('btnSidebarToggle')?.addEventListener('click', toggleLeftMenu);
    $('btnRailExpand')?.addEventListener('click', toggleLeftMenu);
    $('btnMobileMenu')?.addEventListener('click', toggleLeftMenu);
    $('sidebarBackdrop')?.addEventListener('click', () => document.body.classList.remove('mobile-menu-open'));

    const toggleTheme = () => applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    $('btnSideTheme')?.addEventListener('click', toggleTheme);
    $('btnRailTheme')?.addEventListener('click', toggleTheme);
    $('btnMobileTheme')?.addEventListener('click', toggleTheme);

    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('btnSideAccount')?.addEventListener('click', openAccountModal);
    $('btnRailAccount')?.addEventListener('click', openAccountModal);
    $('btnSideCsv')?.addEventListener('click', () => {
      if (state.activeTab === 'custom' && state.customPlan.length) exportCsv(state.customPlan, state.customSemesters, 'CaNhan');
      else exportCsv(state.stdCourses, DEFAULT_SEMESTERS_16, 'Chuan186TC');
    });
    $('btnSideShare')?.addEventListener('click', openShareModal);
    $('btnSideReset')?.addEventListener('click', () => {
      if ($('resetKeyLbl')) $('resetKeyLbl').textContent = getActiveStorageKey();
      openModal('resetModal');
    });

    $('globalIelts')?.addEventListener('change', e => {
      state.ielts = e.target.value;
      state.isDirty = true;
      persistAll();
      renderAll();
      showToast('Đã cập nhật trình độ Tiếng Anh!');
    });

    // Login Form
    $('loginEmail')?.addEventListener('input', e => {
      const v = e.target.value.trim();
      const h = $('loginDomainHint');
      if (!h) return;
      if (!v) { h.className = ''; h.textContent = 'Nhập email có đuôi @eiu.edu.vn để xác thực.'; }
      else if (EIU_EMAIL_RE.test(v)) { h.className = 'hint-ok'; h.textContent = '✓ Hợp lệ — Email thuộc miền @eiu.edu.vn'; }
      else { h.className = 'hint-bad'; h.textContent = '✕ Chỉ chấp nhận tài khoản có đuôi @eiu.edu.vn'; }
    });
    $('loginForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const email = $('loginEmail').value.trim();
      const err = $('loginErr');
      if (!EIU_EMAIL_RE.test(email)) {
        err.textContent = '🚫 Từ chối truy cập: Hệ thống chỉ chấp nhận email có đuôi miền @eiu.edu.vn (không chấp nhận @gmail.com hoặc miền ngoài).';
        err.classList.add('show');
        return;
      }
      err.classList.remove('show');
      completeLogin(email, $('loginName').value, $('loginMssv').value, $('loginRole').value);
    });
    $('btnDemoSv')?.addEventListener('click', () => completeLogin('linh.nguyen.nur26@eiu.edu.vn', 'Nguyễn Thùy Linh', '2677203018', 'student'));
    $('btnDemoAdvisor')?.addEventListener('click', () => completeLogin('covan.khsk@eiu.edu.vn', 'ThS. Trần Minh Khoa', 'GV-KHSK-01', 'advisor'));
    $('btnTestBlockGmail')?.addEventListener('click', () => {
      $('loginEmail').value = 'sinhvien@gmail.com';
      $('loginEmail').dispatchEvent(new Event('input'));
      $('loginForm').dispatchEvent(new Event('submit'));
    });

    // Overview
    $('ovSearchInput')?.addEventListener('input', e => { state.ovSearch = e.target.value; renderOverviewSearch(); });

    // Standard
    document.querySelectorAll('.subtab-btn').forEach(b => b.addEventListener('click', () => {
      state.stdSubTab = b.dataset.subtab;
      renderStandardView(evaluateAll(state.stdCourses, '6.0'));
    }));
    $('stdSearch')?.addEventListener('input', e => { state.stdSearch = e.target.value; renderStandardGrid(evaluateAll(state.stdCourses, '6.0')); });
    $('stdYear')?.addEventListener('change', e => { state.stdYear = e.target.value; renderStandardGrid(evaluateAll(state.stdCourses, '6.0')); });
    $('stdBlock')?.addEventListener('change', e => { state.stdBlock = e.target.value; renderStandardGrid(evaluateAll(state.stdCourses, '6.0')); });
    $('chkStdSummer')?.addEventListener('change', e => { state.stdShowSummer = e.target.checked; renderStandardGrid(evaluateAll(state.stdCourses, '6.0')); });
    $('btnStdBottleneck')?.addEventListener('click', e => {
      state.stdBottleneckOnly = !state.stdBottleneckOnly;
      e.currentTarget.style.boxShadow = state.stdBottleneckOnly ? '0 0 0 2px var(--amber)' : 'none';
      renderStandardGrid(evaluateAll(state.stdCourses, '6.0'));
    });
    $('btnStdAddCourse')?.addEventListener('click', () => openCourseModal('add-std'));
    $('stdElecSearch')?.addEventListener('input', e => { state.stdElecSearch = e.target.value; renderStandardElectives(); });

    // Custom Planner
    $('customYearFilter')?.addEventListener('change', e => { state.customYearFilter = e.target.value; renderCustomView(); });
    $('bankSearch')?.addEventListener('input', e => { state.bankSearch = e.target.value; renderCustomView(); });
    $('bankFilter')?.addEventListener('change', e => { state.bankFilter = e.target.value; renderCustomView(); });
    $('bankBlock')?.addEventListener('change', e => { state.bankBlock = e.target.value; renderCustomView(); });
    $('bankTargetSem')?.addEventListener('change', e => { state.bankTargetSem = Number(e.target.value); });
    $('btnSaveProfile')?.addEventListener('click', saveCustomToProfile);
    $('btnSendAdvisorCode')?.addEventListener('click', openShareModal);
    $('btnBatchImport')?.addEventListener('click', () => { $('batchCodes').value = ''; openModal('batchModal'); });
    $('btnApplyBatch')?.addEventListener('click', () => {
      const st = $('batchStatus').value;
      const codes = $('batchCodes').value.split(/[\n,;]+/).map(x => x.trim().toUpperCase()).filter(Boolean);
      const catalog = getAllCatalogCourses();
      let cnt = 0;
      codes.forEach(code => {
        const ex = state.customPlan.find(c => c.code === code);
        if (ex) { ex.status = st; cnt++; }
        else {
          const ref = catalog.find(c => c.code === code);
          if (ref) { state.customPlan.push({...clone(ref), status: st}); cnt++; }
        }
      });
      state.isDirty = true; persistAll(); closeModal('batchModal'); renderAll();
      showToast(`📋 Đã cập nhật ${cnt} môn học!`);
    });
    $('btnLoadTemplate')?.addEventListener('click', () => {
      state.customPlan = state.stdCourses.map(c => ({...clone(c), status: c.slot <= 4 ? 'passed' : (c.slot === 5 ? 'studying' : 'planned')}));
      state.isDirty = true; persistAll(); renderAll();
      showToast('📥 Đã nạp khung mẫu 186 TC (bấm "Lưu vào hồ sơ sinh viên" để đồng bộ).');
    });
    $('btnCustomClear')?.addEventListener('click', () => {
      state.customPlan = []; state.isDirty = true; persistAll(); renderAll();
      showToast('🗑️ Đã xóa trống bảng tự thiết kế.');
    });
    $('btnCustomCsv')?.addEventListener('click', () => exportCsv(state.customPlan, state.customSemesters, 'CaNhan'));
    $('btnCustomAddCourse')?.addEventListener('click', () => openCourseModal('add-custom'));

    // Advisor Workspace Events
    $('btnAdvCheckCode')?.addEventListener('click', () => {
      const raw = $('advCodeInput').value;
      const err = $('advCodeErr');
      try {
        const dec = decodePlanPayload(raw);
        err.classList.remove('show');
        upsertRosterStudent(dec, 'Mã EIU26');
        $('advCodeInput').value = '';
        showToast(`✅ Đã kiểm toán & lưu SV ${dec.profile.name} vào danh sách!`);
      } catch (ex) {
        err.textContent = `⚠️ ${ex.message || 'Mã chia sẻ không hợp lệ. Vui lòng dán mã bắt đầu bằng EIU26_...'}`;
        err.classList.add('show');
      }
    });
    $('btnAdvDemo1')?.addEventListener('click', () => {
      const code = buildDemoStudentCode(1);
      upsertRosterStudent(decodePlanPayload(code), 'SV Mẫu 1');
      showToast('👩‍🎓 Đã nạp SV mẫu 1 (Nguyễn Thùy Linh)!');
    });
    $('btnAdvDemo2')?.addEventListener('click', () => {
      const code = buildDemoStudentCode(2);
      upsertRosterStudent(decodePlanPayload(code), 'SV Mẫu 2');
      showToast('👨‍🎓 Đã nạp SV mẫu 2 (Trần Minh Khoa)!');
    });
    $('btnAdvScanLocal')?.addEventListener('click', scanLocalBrowserStudents);
    $('advRosterSearch')?.addEventListener('input', e => { state.advSearch = e.target.value; renderAdvisorView(); });
    document.querySelectorAll('[data-adv-filter]').forEach(b => b.addEventListener('click', () => {
      state.advFilter = b.dataset.advFilter;
      renderAdvisorView();
    }));

    // Course Form (Strict validation)
    $('courseForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const mode = $('cfMode').value;
      const orig = $('cfOrigCode').value;
      const code = $('cfCode').value.trim().toUpperCase();
      const name = $('cfName').value.trim();
      const err = $('courseFormErr');
      if (!code || !name) {
        err.textContent = '⚠️ Vui lòng nhập đầy đủ Mã môn và Tên môn học (không được để trống).';
        err.classList.add('show');
        showToast('⚠️ Mã môn và Tên môn không được để trống!');
        return;
      }
      const targetArr = mode === 'add-custom' ? state.customPlan : state.stdCourses;
      const isDup = targetArr.some(c => c.code === code && (mode !== 'edit-std' || code !== orig));
      if (isDup) {
        err.textContent = `⚠️ Mã môn ${code} đã tồn tại.`;
        err.classList.add('show');
        showToast(`⚠️ Trùng mã môn ${code}!`);
        return;
      }
      err.classList.remove('show');
      const prereq = $('cfPrereq').value.split(',').map(x => x.trim().toUpperCase()).filter(Boolean);
      const tc = Math.max(0, Number($('cfCredits').value) || 0);
      const obj = {
        code, name, credits: tc, lt: tc, th: 0,
        slot: Number($('cfSlot').value) || 1,
        block: $('cfBlock').value, prereq, coreq: [], prevStudy: [], equiv: [],
        ielts: $('cfIelts').value, status: mode === 'add-custom' ? 'planned' : 'passed'
      };
      if (mode === 'edit-std') {
        const idx = state.stdCourses.findIndex(x => x.code === orig);
        if (idx !== -1) state.stdCourses[idx] = {...state.stdCourses[idx], ...obj};
        state.stdSelected = code;
      } else if (mode === 'add-custom') {
        state.customPlan.push(obj);
        state.isDirty = true;
      } else {
        state.stdCourses.push(obj);
        state.stdSelected = code;
      }
      persistAll(); closeModal('courseModal'); renderAll();
      showToast(`💾 Đã lưu môn học ${code}`);
    });

    // Account, Share & Reset Modals
    $('accountForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const email = $('accEmail').value.trim();
      if (!EIU_EMAIL_RE.test(email)) {
        $('accErr').textContent = '🚫 Email phải có đuôi miền @eiu.edu.vn.';
        $('accErr').classList.add('show');
        return;
      }
      completeLogin(email, $('accName').value, $('accMssv').value, $('accRole').value);
      closeModal('accountModal');
    });
    $('btnLogout')?.addEventListener('click', logoutUser);
    $('btnCopyCode')?.addEventListener('click', () => copyText($('shareCodeOut').value));
    $('btnCopyLink')?.addEventListener('click', () => copyText($('shareLinkOut').value));
    $('btnApplyShare')?.addEventListener('click', () => applyShareCodeToCustom($('shareCodeIn').value));
    $('btnConfirmReset')?.addEventListener('click', () => {
      localStorage.removeItem(getActiveStorageKey());
      loadAccountData();
      closeModal('resetModal');
      renderAll();
      showToast('↺ Đã khôi phục dữ liệu gốc cho tài khoản hiện tại!');
    });

    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
    document.querySelectorAll('.modal-overlay').forEach(ov => ov.addEventListener('click', e => {
      if (e.target === ov) ov.classList.remove('open');
    }));
  }

  function init() {
    try { applyTheme(localStorage.getItem(THEME_KEY) || 'dark'); } catch { applyTheme('dark'); }
    bindEvents();
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const u = JSON.parse(raw);
        if (u && EIU_EMAIL_RE.test(u.email || '')) {
          u.role = (u.role === 'advisor' || u.role === 'Cố vấn học tập') ? 'advisor' : 'student';
          state.user = u;
          loadAccountData();
          renderAll();
          if (u.role === 'advisor') switchTab('advisor');
          return;
        }
      }
    } catch {}
    $('loginOverlay')?.classList.add('open');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();