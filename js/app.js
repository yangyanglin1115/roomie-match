(function (global) {
  'use strict';

  const sb = global.RoomieSupabase;
  const { icon } = global.RoomieIcons;
  const {
    QUIZ_QUESTIONS,
    LABELS,
    BUDGET_RANGE_MAP,
    AREA_OPTIONS,
    DEFAULT_USER_PROFILE,
    DEFAULT_USER_PREFS,
    buildDynamicIcebreakers
  } = global.RoomieData;
  const { computeMatch, filterAndSortProfiles } = global.RoomieMatching;

  const DEFAULT_FILTERS = {
    sortBy: 'match',
    area: 'all',
    maxBudget: 15000,
    status: 'all',
    gender: 'all',
    minScore: 45
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function makeEmptyState() {
    return {
      user: null,
      quizCompleted: false,
      userProfile: deepClone(DEFAULT_USER_PROFILE),
      userPrefs: deepClone(DEFAULT_USER_PREFS),
      filters: deepClone(DEFAULT_FILTERS),
      profiles: [],
      profilesById: {},
      swiped: {},
      history: [],
      matches: [],
      messages: {},
      unread: {},
      activeChatId: null
    };
  }

  let state = makeEmptyState();
  let authMode = 'login';
  let quizStepIndex = 0;
  let draftPrefs = deepClone(state.userPrefs);
  let draftFilters = deepClone(state.filters);
  let activeDetailId = null;
  let activeMatchPeerId = null;
  let activeSafetyPeerId = null;
  let activeSideTab = 'matches';
  let mobileTab = 'discover';
  let currentDeck = [];
  let isAnimatingSwipe = false;
  let realtimeChannel = null;
  let lastHandledUserId = null;

  const el = {};

  function cacheElements() {
    el.appShell = document.getElementById('app');
    el.cardStack = document.getElementById('cardStack');
    el.emptyDeckCard = document.getElementById('emptyDeckCard');
    el.emptyDeckTitle = document.getElementById('emptyDeckTitle');
    el.emptyDeckDesc = document.getElementById('emptyDeckDesc');
    el.deckRemainingCount = document.getElementById('deckRemainingCount');
    el.activeFilterPills = document.getElementById('activeFilterPills');

    el.btnRewind = document.getElementById('btnRewind');
    el.btnNope = document.getElementById('btnNope');
    el.btnSuperLike = document.getElementById('btnSuperLike');
    el.btnLike = document.getElementById('btnLike');
    el.btnBoostInfo = document.getElementById('btnBoostInfo');

    el.sidebarAvatarWrap = document.getElementById('sidebarAvatarWrap');
    el.sidebarUserName = document.getElementById('sidebarUserName');
    el.matchesCountBadge = document.getElementById('matchesCountBadge');
    el.chatsCountBadge = document.getElementById('chatsCountBadge');
    el.mobileUnreadDot = document.getElementById('mobileUnreadDot');

    el.matchesListPane = document.getElementById('matchesListPane');
    el.chatsListPane = document.getElementById('chatsListPane');
    el.matchesGrid = document.getElementById('matchesGrid');
    el.matchesEmptyState = document.getElementById('matchesEmptyState');
    el.chatsList = document.getElementById('chatsList');
    el.chatsEmptyState = document.getElementById('chatsEmptyState');

    el.activeChatView = document.getElementById('activeChatView');
    el.chatBackBtn = document.getElementById('chatBackBtn');
    el.chatPeerTrigger = document.getElementById('chatPeerTrigger');
    el.chatPeerAvatar = document.getElementById('chatPeerAvatar');
    el.chatPeerName = document.getElementById('chatPeerName');
    el.chatPeerScore = document.getElementById('chatPeerScore');
    el.chatPeerSub = document.getElementById('chatPeerSub');
    el.chatViewProfileBtn = document.getElementById('chatViewProfileBtn');
    el.chatSafetyBtn = document.getElementById('chatSafetyBtn');
    el.chatMessages = document.getElementById('chatMessages');
    el.chatIcebreakers = document.getElementById('chatIcebreakers');
    el.chatForm = document.getElementById('chatForm');
    el.chatInput = document.getElementById('chatInput');
    el.sendInviteCardBtn = document.getElementById('sendInviteCardBtn');

    el.authModal = document.getElementById('authModal');
    el.authTabLogin = document.getElementById('authTabLogin');
    el.authTabSignup = document.getElementById('authTabSignup');
    el.authSignupFields = document.getElementById('authSignupFields');
    el.authAlert = document.getElementById('authAlert');
    el.authForm = document.getElementById('authForm');
    el.authNameInput = document.getElementById('authNameInput');
    el.authSchoolInput = document.getElementById('authSchoolInput');
    el.authEmailInput = document.getElementById('authEmailInput');
    el.authPasswordInput = document.getElementById('authPasswordInput');
    el.authSubmitBtn = document.getElementById('authSubmitBtn');

    el.verifyGuideModal = document.getElementById('verifyGuideModal');

    el.demoLauncher = document.getElementById('demoLauncher');
    el.launcherAvatarWrap = document.getElementById('launcherAvatarWrap');
    el.launcherUserName = document.getElementById('launcherUserName');
    el.launcherVerifiedPill = document.getElementById('launcherVerifiedPill');
    el.launcherUserMeta = document.getElementById('launcherUserMeta');

    el.quizModal = document.getElementById('quizModal');
    el.quizStepCounter = document.getElementById('quizStepCounter');
    el.quizProgressFill = document.getElementById('quizProgressFill');
    el.quizBody = document.getElementById('quizBody');
    el.quizSkipBtn = document.getElementById('quizSkipBtn');
    el.quizPrevBtn = document.getElementById('quizPrevBtn');
    el.quizNextBtn = document.getElementById('quizNextBtn');

    el.detailModal = document.getElementById('detailModal');
    el.detailContent = document.getElementById('detailContent');
    el.detailActionBar = document.getElementById('detailActionBar');
    el.closeDetailBtn = document.getElementById('closeDetailBtn');
    el.detailNopeBtn = document.getElementById('detailNopeBtn');
    el.detailSuperBtn = document.getElementById('detailSuperBtn');
    el.detailLikeBtn = document.getElementById('detailLikeBtn');

    el.matchModal = document.getElementById('matchModal');
    el.matchSubtext = document.getElementById('matchSubtext');
    el.matchUserAvatarCircle = document.getElementById('matchUserAvatarCircle');
    el.matchScorePercent = document.getElementById('matchScorePercent');
    el.matchPeerImg = document.getElementById('matchPeerImg');
    el.matchHighlights = document.getElementById('matchHighlights');
    el.matchQuickForm = document.getElementById('matchQuickForm');
    el.matchQuickInput = document.getElementById('matchQuickInput');
    el.matchContinueBtn = document.getElementById('matchContinueBtn');

    el.filterModal = document.getElementById('filterModal');
    el.filterAreaChips = document.getElementById('filterAreaChips');
    el.filterBudgetRange = document.getElementById('filterBudgetRange');
    el.filterBudgetVal = document.getElementById('filterBudgetVal');
    el.filterMinScoreRange = document.getElementById('filterMinScoreRange');
    el.filterMinScoreVal = document.getElementById('filterMinScoreVal');

    el.myProfileModal = document.getElementById('myProfileModal');
    el.myProfileModalBody = document.getElementById('myProfileModalBody');
    el.mobileProfileView = document.getElementById('mobileProfileView');

    el.safetyModal = document.getElementById('safetyModal');
    el.safetyReasonInput = document.getElementById('safetyReasonInput');
    el.submitReportBtn = document.getElementById('submitReportBtn');
    el.confirmBlockBtn = document.getElementById('confirmBlockBtn');

    el.toastContainer = document.getElementById('toastContainer');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    el.toastContainer.innerHTML = '';
    const node = document.createElement('div');
    node.className = 'toast-msg';
    node.textContent = msg;
    el.toastContainer.appendChild(node);
    setTimeout(() => {
      node.style.opacity = '0';
      node.style.transition = 'opacity 0.25s';
      setTimeout(() => node.remove(), 260);
    }, 2400);
  }

  function getInitial(name) {
    return (name || 'R').trim().charAt(0).toUpperCase();
  }

  function hashGradient(id) {
    const grads = [
      'linear-gradient(135deg, #2B5876 0%, #4E4376 100%)',
      'linear-gradient(135deg, #FF758C 0%, #FF7EB3 100%)',
      'linear-gradient(135deg, #11998E 0%, #38EF7D 100%)',
      'linear-gradient(135deg, #3A7BD5 0%, #3A6073 100%)',
      'linear-gradient(135deg, #E65C00 0%, #F9D423 100%)',
      'linear-gradient(135deg, #A18CD1 0%, #FBC2EB 100%)'
    ];
    let h = 0;
    const s = String(id || '');
    for (let i = 0; i < s.length; i += 1) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return grads[h % grads.length];
  }

  function formatTime(isoStr) {
    const d = isoStr ? new Date(isoStr) : new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function getBudgetLabel(val) {
    if (Number(val) >= 15000) return '不限 ($15,000+)';
    return `$${Number(val).toLocaleString()} 以下`;
  }

  function mapDbProfileToUi(row) {
    const roomInfo = row.room_info || DEFAULT_USER_PROFILE.roomInfo;
    const rawPrefs = row.prefs || {};
    const prefs = {
      ...deepClone(DEFAULT_USER_PREFS),
      ...rawPrefs
    };
    const ui = {
      id: row.id,
      name: row.name || '新室友',
      age: Number(row.age) || 20,
      gender: row.gender || 'other',
      school: row.school || '臺灣大學',
      major: row.major || '未填寫系級',
      verified: Boolean(row.verified),
      photo: row.photo_url || '',
      photoPosition: row.photo_position || 'center 20%',
      fallbackGradient: hashGradient(row.id),
      tagline: row.tagline || `${row.school || '大學'}學生｜歡迎聊聊生活習慣與租屋需求。`,
      bio: row.bio || '還沒填寫詳細自我介紹，配對後可以直接打招呼聊聊。',
      area: row.area || '公館／台大',
      areas: Array.isArray(row.areas) && row.areas.length > 0 ? row.areas : [row.area || '公館／台大'],
      budgetMin: Number(row.budget_min) || 7000,
      budgetMax: Number(row.budget_max) || 10000,
      moveInDate: row.move_in_date || '彈性入住',
      status: row.status === 'has_room' ? 'has_room' : 'looking',
      isVisible: row.is_visible !== false,
      quizCompleted: Boolean(row.quiz_completed),
      roomInfo: {
        title: roomInfo.title || '目標房型：兩至三房合租',
        rent: roomInfo.rent || `$${Number(row.budget_min || 7000).toLocaleString()} – $${Number(row.budget_max || 10000).toLocaleString()}`,
        commute: roomInfo.commute || '捷運沿線／學校附近皆可',
        highlights: Array.isArray(roomInfo.highlights) && roomInfo.highlights.length > 0
          ? roomInfo.highlights
          : ['歡迎先聊聊生活習慣'],
        utilitiesSplit: roomInfo.utilitiesSplit || '台水台電依帳單均分'
      },
      prefs,
      tags: Array.isArray(row.tags) && row.tags.length > 0 ? row.tags : ['嚴格禁菸（含電子菸）'],
      houseRules: Array.isArray(row.house_rules) && row.house_rules.length > 0
        ? row.house_rules
        : DEFAULT_USER_PROFILE.houseRules
    };
    ui.icebreakers = buildDynamicIcebreakers(ui);
    return ui;
  }

  function getProfileById(id) {
    return state.profilesById[id] || null;
  }

  function getMatchRecordByPeer(peerId) {
    return state.matches.find((m) => m.peerId === peerId) || null;
  }

  function openVerifyGuide() {
    el.verifyGuideModal.classList.remove('hidden');
  }

  function closeVerifyGuide() {
    el.verifyGuideModal.classList.add('hidden');
  }

  /* ============================================================
     AUTH FLOW (OPEN EMAIL + .EDU.TW AUTO VERIFIED)
     ============================================================ */
  function setAuthMode(mode) {
    authMode = mode;
    const isSignup = mode === 'signup';
    el.authTabLogin.classList.toggle('active', !isSignup);
    el.authTabSignup.classList.toggle('active', isSignup);
    el.authSignupFields.classList.toggle('hidden', !isSignup);
    el.authPasswordInput.setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    el.authSubmitBtn.textContent = isSignup ? '建立帳號並開始配對' : '登入開始找室友';
    hideAuthAlert();
    if (global.RoomieMotion) requestAnimationFrame(() => global.RoomieMotion.syncTabThumb(document.querySelector('.auth-tabs'), true));
  }

  function showAuthAlert(type, messageHtml) {
    el.authAlert.className = `auth-alert ${type}`;
    el.authAlert.innerHTML = messageHtml;
    el.authAlert.classList.remove('hidden');
  }

  function hideAuthAlert() {
    el.authAlert.classList.add('hidden');
  }

  function openAuthModal() {
    el.demoLauncher.classList.add('hidden');
    el.quizModal.classList.add('hidden');
    el.authModal.classList.remove('hidden');
    if (global.RoomieMotion) requestAnimationFrame(() => global.RoomieMotion.syncTabThumb(document.querySelector('.auth-tabs'), false));
  }

  function closeAuthModal() {
    el.authModal.classList.add('hidden');
  }

  function translateAuthError(msg) {
    const s = String(msg || '');
    if (/invalid login credentials/i.test(s)) return '帳號或密碼錯誤，請再確認一次。';
    if (/email not confirmed/i.test(s)) return '此信箱尚未完成驗證，請先開啟 Supabase Auth 驗證信並點擊連結。';
    if (/user already registered/i.test(s)) return '這個信箱已經註冊過了，請直接切換到「登入帳號」。';
    if (/password should be at least/i.test(s)) return '密碼長度至少需要 6 碼。';
    return escapeHtml(s || '操作失敗，請稍後再試。');
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    if (!sb) {
      showAuthAlert('error', '無法連線至雲端服務，請重新整理頁面。');
      return;
    }
    hideAuthAlert();

    const email = el.authEmailInput.value.trim();
    const password = el.authPasswordInput.value;
    if (!email || !password) return;

    el.authSubmitBtn.disabled = true;
    const origText = el.authSubmitBtn.textContent;
    el.authSubmitBtn.textContent = '處理中...';

    try {
      if (authMode === 'login') {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          const isUnconfirmed = /email not confirmed/i.test(error.message || '');
          const extra = isUnconfirmed ? ' <button type="button" class="link-inline-btn" data-action="open-verify-guide">查看驗證信範例</button>' : '';
          showAuthAlert('error', translateAuthError(error.message) + extra);
          return;
        }
        if (data && data.user) {
          await onAuthenticated(data.user, true);
        }
      } else {
        const name = el.authNameInput.value.trim() || email.split('@')[0];
        const school = el.authSchoolInput.value.trim() || '臺灣大學';
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: 'https://yangyanglin1115.github.io/roomie-match/',
            data: { name, school }
          }
        });
        if (error) {
          showAuthAlert('error', translateAuthError(error.message));
          return;
        }
        if (data && data.session && data.user) {
          showToast('註冊成功，歡迎加入宿配 Roomie');
          await onAuthenticated(data.user, true);
        } else {
          const isEdu = email.toLowerCase().endsWith('.edu.tw');
          showAuthAlert(
            'info',
            `已寄出驗證信至 ${escapeHtml(email)}（寄件者：Supabase Auth）。請點擊信中的 Confirm email address 完成認證${isEdu ? '，並自動獲得學生認證徽章' : ''}。<br><button type="button" class="link-inline-btn" data-action="open-verify-guide">查看驗證信截圖範例</button>`
          );
          setAuthMode('login');
          el.authEmailInput.value = email;
          el.authPasswordInput.value = '';
        }
      }
    } catch (err) {
      showAuthAlert('error', translateAuthError(err && err.message));
    } finally {
      el.authSubmitBtn.disabled = false;
      el.authSubmitBtn.textContent = origText;
    }
  }

  async function handleLogout() {
    if (!sb) return;
    teardownRealtime();
    await sb.auth.signOut();
    lastHandledUserId = null;
    state = makeEmptyState();
    refreshAll();
    openAuthModal();
    showToast('已登出帳號');
  }

  /* ============================================================
     SUPABASE DATA LOADING & REALTIME SYNC
     ============================================================ */
  async function onAuthenticated(user, showLauncherAfter) {
    if (!user) return;
    state.user = user;
    closeAuthModal();
    await loadAllUserData();
    setupRealtime();
    refreshAll();
    if (showLauncherAfter) openLauncher();
  }

  async function loadAllUserData() {
    if (!sb || !state.user) return;
    const uid = state.user.id;

    const { data: myRow, error: myErr } = await sb
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (myErr) {
      console.error('load my profile failed:', myErr);
      showToast('讀取個人資料失敗，請稍後重試');
      return;
    }

    if (myRow) {
      const ui = mapDbProfileToUi(myRow);
      state.userProfile = { ...ui, avatar: ui.photo, avatarInitial: getInitial(ui.name) };
      state.userPrefs = { ...deepClone(DEFAULT_USER_PREFS), ...ui.prefs };
      state.quizCompleted = Boolean(myRow.quiz_completed);
      state.profilesById[uid] = ui;
    } else {
      const fallbackName = (state.user.user_metadata && state.user.user_metadata.name) || (state.user.email || '新室友').split('@')[0];
      const fallbackSchool = (state.user.user_metadata && state.user.user_metadata.school) || '臺灣大學';
      await sb.from('profiles').insert({ id: uid, name: fallbackName, school: fallbackSchool });
      return loadAllUserData();
    }

    const [swipesRes, matchesRes, profilesRes] = await Promise.all([
      sb.from('swipes').select('target_id, action, created_at').eq('swiper_id', uid).order('created_at', { ascending: true }),
      sb.from('matches').select('id, user_a, user_b, created_at').order('created_at', { ascending: false }),
      sb.from('profiles').select('*').eq('is_visible', true).neq('id', uid).order('updated_at', { ascending: false })
    ]);

    state.swiped = {};
    if (swipesRes.data) {
      swipesRes.data.forEach((s) => { state.swiped[s.target_id] = s.action; });
    }

    const profilesById = { [uid]: state.profilesById[uid] };
    state.profiles = [];
    if (profilesRes.data) {
      profilesRes.data.forEach((row) => {
        const ui = mapDbProfileToUi(row);
        profilesById[ui.id] = ui;
        state.profiles.push(ui);
      });
    }

    const rawMatches = matchesRes.data || [];
    const peerIds = rawMatches.map((m) => (m.user_a === uid ? m.user_b : m.user_a));
    const missingPeerIds = peerIds.filter((pid) => !profilesById[pid]);
    if (missingPeerIds.length > 0) {
      const { data: extraPeers } = await sb.from('profiles').select('*').in('id', missingPeerIds);
      if (extraPeers) {
        extraPeers.forEach((row) => { profilesById[row.id] = mapDbProfileToUi(row); });
      }
    }

    state.profilesById = profilesById;
    state.matches = rawMatches
      .map((m) => ({
        id: m.id,
        peerId: m.user_a === uid ? m.user_b : m.user_a,
        createdAt: m.created_at
      }))
      .filter((m) => Boolean(profilesById[m.peerId]));

    state.messages = {};
    const matchIds = state.matches.map((m) => m.id);
    if (matchIds.length > 0) {
      const { data: msgRows } = await sb
        .from('messages')
        .select('id, match_id, sender_id, msg_type, content, created_at')
        .in('match_id', matchIds)
        .order('created_at', { ascending: true });

      const matchToPeer = {};
      state.matches.forEach((m) => { matchToPeer[m.id] = m.peerId; });
      if (msgRows) {
        msgRows.forEach((row) => {
          const peerId = matchToPeer[row.match_id];
          if (!peerId) return;
          if (!state.messages[peerId]) state.messages[peerId] = [];
          state.messages[peerId].push({
            id: row.id,
            sender: row.sender_id === uid ? 'me' : 'peer',
            type: row.msg_type || 'text',
            text: row.content,
            time: formatTime(row.created_at)
          });
        });
      }
    }
  }

  function setupRealtime() {
    if (!sb || !state.user) return;
    teardownRealtime();
    const uid = state.user.id;

    realtimeChannel = sb
      .channel(`roomie-live-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const row = payload.new;
        if (!row) return;
        const matchRec = state.matches.find((m) => String(m.id) === String(row.match_id));
        if (!matchRec) return;
        const peerId = matchRec.peerId;
        if (!state.messages[peerId]) state.messages[peerId] = [];
        if (state.messages[peerId].some((m) => String(m.id) === String(row.id))) return;

        state.messages[peerId].push({
          id: row.id,
          sender: row.sender_id === uid ? 'me' : 'peer',
          type: row.msg_type || 'text',
          text: row.content,
          time: formatTime(row.created_at)
        });
        if (row.sender_id !== uid && state.activeChatId !== peerId) {
          state.unread[peerId] = true;
          const peer = getProfileById(peerId);
          if (peer) showToast(`收到 ${peer.name} 的新訊息`);
        }
        renderSidebar();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches' }, async (payload) => {
        const row = payload.new;
        if (!row || (row.user_a !== uid && row.user_b !== uid)) return;
        const peerId = row.user_a === uid ? row.user_b : row.user_a;
        if (state.matches.some((m) => String(m.id) === String(row.id))) return;

        if (!state.profilesById[peerId]) {
          const { data: peerRow } = await sb.from('profiles').select('*').eq('id', peerId).maybeSingle();
          if (peerRow) state.profilesById[peerId] = mapDbProfileToUi(peerRow);
        }
        const peer = getProfileById(peerId);
        if (!peer) return;

        state.matches.unshift({ id: row.id, peerId, createdAt: row.created_at });
        state.unread[peerId] = true;
        renderSidebar();
        if (el.matchModal.classList.contains('hidden')) {
          openMatchModal(peer, computeMatch(state.userPrefs, peer));
        }
      })
      .subscribe();
  }

  function teardownRealtime() {
    if (realtimeChannel && sb) {
      sb.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
  }

  /* ============================================================
     10-QUESTION QUIZ LOGIC
     ============================================================ */
  function openQuiz(startStep) {
    quizStepIndex = typeof startStep === 'number' ? startStep : 0;
    draftPrefs = deepClone(state.userPrefs);
    renderQuizStep();
    el.quizModal.classList.remove('hidden');
  }

  async function saveQuizToSupabase() {
    if (!sb || !state.user) return false;
    const range = BUDGET_RANGE_MAP[draftPrefs.budgetTier] || { min: 7000, max: 10000 };
    const areas = Array.isArray(draftPrefs.areas) && draftPrefs.areas.length > 0
      ? draftPrefs.areas
      : [state.userProfile.area || '公館／台大'];
    const nextStatus = draftPrefs.status === 'has_room' ? 'has_room' : (draftPrefs.status === 'looking' ? 'looking' : state.userProfile.status);

    const updatedTags = Array.from(new Set([
      ...(draftPrefs.lifestyleLimits || []).slice(0, 2),
      ...(draftPrefs.specialTags || []).slice(0, 3)
    ])).slice(0, 6);

    const { error } = await sb
      .from('profiles')
      .update({
        prefs: draftPrefs,
        areas,
        area: areas[0],
        budget_min: range.min,
        budget_max: range.max,
        status: nextStatus,
        tags: updatedTags.length > 0 ? updatedTags : ['嚴格禁菸（含電子菸）'],
        quiz_completed: true
      })
      .eq('id', state.user.id);

    if (error) {
      console.error('save quiz failed:', error);
      showToast('儲存測驗結果失敗，請稍後再試');
      return false;
    }

    state.userPrefs = deepClone(draftPrefs);
    state.userProfile.areas = areas;
    state.userProfile.area = areas[0];
    state.userProfile.budgetMin = range.min;
    state.userProfile.budgetMax = range.max;
    state.userProfile.status = nextStatus;
    state.userProfile.tags = updatedTags;
    state.quizCompleted = true;
    return true;
  }

  function renderQuizStep() {
    const q = QUIZ_QUESTIONS[quizStepIndex];
    const total = QUIZ_QUESTIONS.length;
    el.quizStepCounter.textContent = `${quizStepIndex + 1} / ${total}`;
    el.quizProgressFill.style.width = `${((quizStepIndex + 1) / total) * 100}%`;
    el.quizPrevBtn.classList.toggle('hidden', quizStepIndex === 0);
    el.quizNextBtn.textContent = quizStepIndex === total - 1 ? '儲存並開始配對' : '下一步';

    let html = `
      <div class="quiz-category-eyebrow">${escapeHtml(q.category)}</div>
      <h2 id="quizTitle" class="quiz-question-title">${escapeHtml(q.title)}</h2>
      <p class="quiz-question-sub">${escapeHtml(q.subtitle)}</p>
    `;

    if (q.type === 'single') {
      const currentVal = draftPrefs[q.id];
      html += '<div class="quiz-options-list">';
      q.options.forEach((opt) => {
        const selected = currentVal === opt.value ? 'selected' : '';
        html += `
          <button type="button" class="quiz-option-card ${selected}" data-quiz-single="${q.id}" data-value="${opt.value}">
            <span class="quiz-option-icon-box">${icon(opt.icon, 20)}</span>
            <span class="quiz-option-text">
              <strong>${escapeHtml(opt.label)}</strong>
              <span>${escapeHtml(opt.desc)}</span>
            </span>
          </button>
        `;
      });
      html += '</div>';
    } else if (q.type === 'multi_limits') {
      html += '<div class="chip-select-row">';
      q.options.forEach((opt) => {
        const selected = (draftPrefs.lifestyleLimits || []).includes(opt) ? 'selected' : '';
        html += `<button type="button" class="select-chip ${selected}" data-quiz-limit="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`;
      });
      html += '</div>';
    } else if (q.type === 'compound_housing') {
      html += '<div class="quiz-subblock"><span class="quiz-subblock-label">單人月租預算區間</span><div class="chip-select-row">';
      q.budgetOptions.forEach((opt) => {
        const selected = draftPrefs.budgetTier === opt.value ? 'selected' : '';
        html += `<button type="button" class="select-chip ${selected}" data-quiz-budget="${opt.value}">${escapeHtml(opt.label)}</button>`;
      });
      html += '</div></div>';

      html += '<div class="quiz-subblock"><span class="quiz-subblock-label">想住的學區／捷運生活圈（可複選）</span><div class="chip-select-row">';
      q.areaOptions.forEach((area) => {
        const selected = (draftPrefs.areas || []).includes(area) ? 'selected' : '';
        html += `<button type="button" class="select-chip ${selected}" data-quiz-area="${escapeHtml(area)}">${escapeHtml(area)}</button>`;
      });
      html += '</div></div>';
    } else if (q.type === 'compound_special') {
      html += '<div class="quiz-subblock"><span class="quiz-subblock-label">租屋狀態偏好</span><div class="quiz-options-list">';
      q.statusOptions.forEach((opt) => {
        const selected = draftPrefs.status === opt.value ? 'selected' : '';
        html += `
          <button type="button" class="quiz-option-card ${selected}" data-quiz-status="${opt.value}">
            <span class="quiz-option-icon-box">${icon(opt.icon, 20)}</span>
            <span class="quiz-option-text"><strong>${escapeHtml(opt.label)}</strong></span>
          </button>
        `;
      });
      html += '</div></div>';

      html += '<div class="quiz-subblock"><span class="quiz-subblock-label">室友性別期待</span><div class="chip-select-row">';
      q.genderOptions.forEach((opt) => {
        const selected = draftPrefs.genderPref === opt.value ? 'selected' : '';
        html += `<button type="button" class="select-chip ${selected}" data-quiz-gender="${opt.value}">${escapeHtml(opt.label)}</button>`;
      });
      html += '</div></div>';

      html += '<div class="quiz-subblock"><span class="quiz-subblock-label">特殊要求標籤（可複選）</span><div class="chip-select-row">';
      q.specialTags.forEach((tag) => {
        const selected = (draftPrefs.specialTags || []).includes(tag) ? 'selected' : '';
        html += `<button type="button" class="select-chip ${selected}" data-quiz-special-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
      });
      html += '</div></div>';

      html += `
        <div class="quiz-subblock">
          <label class="quiz-subblock-label" for="quizSpecialNoteInput">其他特殊要求／生活雷點（選填）</label>
          <textarea id="quizSpecialNoteInput" rows="3" maxlength="200" style="width:100%;border:1.5px solid var(--border-strong);border-radius:12px;padding:10px 12px;font-size:13.5px;outline:none;" placeholder="例如：睡覺一定要全暗、對香氛過敏、希望有曬衣陽台...">${escapeHtml(draftPrefs.specialNote || '')}</textarea>
        </div>
      `;
    }

    el.quizBody.innerHTML = html;
  }

  function handleQuizClick(e) {
    const singleBtn = e.target.closest('[data-quiz-single]');
    if (singleBtn) {
      draftPrefs[singleBtn.getAttribute('data-quiz-single')] = singleBtn.getAttribute('data-value');
      renderQuizStep();
      return;
    }
    const limitBtn = e.target.closest('[data-quiz-limit]');
    if (limitBtn) {
      const val = limitBtn.getAttribute('data-quiz-limit');
      const list = draftPrefs.lifestyleLimits || [];
      const idx = list.indexOf(val);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(val);
      draftPrefs.lifestyleLimits = list;
      renderQuizStep();
      return;
    }
    const budgetBtn = e.target.closest('[data-quiz-budget]');
    if (budgetBtn) {
      draftPrefs.budgetTier = budgetBtn.getAttribute('data-quiz-budget');
      renderQuizStep();
      return;
    }
    const areaBtn = e.target.closest('[data-quiz-area]');
    if (areaBtn) {
      const area = areaBtn.getAttribute('data-quiz-area');
      const list = draftPrefs.areas || [];
      const idx = list.indexOf(area);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(area);
      draftPrefs.areas = list;
      renderQuizStep();
      return;
    }
    const statusBtn = e.target.closest('[data-quiz-status]');
    if (statusBtn) {
      draftPrefs.status = statusBtn.getAttribute('data-quiz-status');
      renderQuizStep();
      return;
    }
    const genderBtn = e.target.closest('[data-quiz-gender]');
    if (genderBtn) {
      draftPrefs.genderPref = genderBtn.getAttribute('data-quiz-gender');
      renderQuizStep();
      return;
    }
    const specialBtn = e.target.closest('[data-quiz-special-tag]');
    if (specialBtn) {
      const tag = specialBtn.getAttribute('data-quiz-special-tag');
      const list = draftPrefs.specialTags || [];
      const idx = list.indexOf(tag);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(tag);
      draftPrefs.specialTags = list;
      renderQuizStep();
    }
  }

  /* ============================================================
     DECK & CARD RENDERING
     ============================================================ */
  function buildCardHtml(item, layerIndex) {
    const { profile, match } = item;
    const isTop = layerIndex === 0;
    const layerClass = layerIndex === 0 ? 'is-top' : layerIndex === 1 ? 'is-behind' : 'is-deep';

    const statusText = profile.status === 'has_room' ? `${icon('key', 12)} 已有房徵室友` : `${icon('map', 12)} 想一起找房`;
    const statusClass = profile.status === 'has_room' ? 'has-room' : 'looking';
    const budgetText = `$${profile.budgetMin.toLocaleString()}–$${profile.budgetMax.toLocaleString()}`;

    const highlightsHtml = match.highlights
      .map((h) => `<span class="highlight-chip">${icon('check', 12)}${escapeHtml(h)}</span>`)
      .join('');

    const barsHtml = match.breakdown.slice(0, 5).map((b) => `
      <div class="compat-bar-item">
        <div class="compat-bar-head">
          <strong>${escapeHtml(b.label)} · ${b.score}%</strong>
          <span>${escapeHtml(b.peerText)}</span>
        </div>
        <div class="compat-track">
          <div class="compat-fill ${b.status}" style="width:${b.score}%"></div>
        </div>
      </div>
    `).join('');

    const specialTags = (profile.prefs && Array.isArray(profile.prefs.specialTags)) ? profile.prefs.specialTags : [];
    const specialNote = (profile.prefs && profile.prefs.specialNote) || '';
    const specialHtml = (specialTags.length > 0 || specialNote)
      ? `<div class="special-note-box">
          <strong>特殊要求與雷點</strong>
          ${specialTags.length > 0 ? `<div>${specialTags.map((t) => `#${escapeHtml(t)}`).join(' · ')}</div>` : ''}
          ${specialNote ? `<div style="margin-top:3px;">${escapeHtml(specialNote)}</div>` : ''}
        </div>`
      : '';

    const rulesHtml = profile.houseRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('');
    const roomBulletsHtml = profile.roomInfo.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('');
    const photoTag = profile.photo
      ? `<img src="${escapeHtml(profile.photo)}" alt="${escapeHtml(profile.name)} 的生活照" loading="eager" style="object-position:${escapeHtml(profile.photoPosition || 'center 20%')}" onload="if(this.previousElementSibling) this.previousElementSibling.style.display='none'" onerror="this.style.display='none'" />`
      : '';

    const isHighMatch = match.score >= 85;
    return `
      <article class="roomie-card ${layerClass}${isHighMatch ? ' high-match' : ''}" data-id="${escapeHtml(profile.id)}" data-slide="0" style="${isTop ? 'z-index:5;' : layerIndex === 1 ? 'z-index:4;' : 'z-index:3;'}">
        <span class="roomie-card-beam" aria-hidden="true"></span>
        <div class="card-slide-bars">
          <div class="slide-bar active"></div>
          <div class="slide-bar"></div>
          <div class="slide-bar"></div>
        </div>

        <div class="card-top-badges">
          <div class="compat-pill">
            <span>合拍度</span>
            <span class="score-num">${match.score}%</span>
          </div>
          ${profile.verified ? `<div class="verified-pill">${icon('shield-check', 13)}<span>學生認證</span></div>` : ''}
        </div>

        <div class="swipe-stamp like">想合租</div>
        <div class="swipe-stamp nope">先略過</div>
        <div class="swipe-stamp super">超合拍</div>

        <div class="card-slide active" data-slide-index="0">
          <div class="slide-photo-bg" style="background:${profile.fallbackGradient}">
            <div class="photo-fallback-initials">${escapeHtml(getInitial(profile.name))}</div>
            ${photoTag}
          </div>
          <div class="slide-hero-scrim">
            <div class="card-status-row">
              <span class="status-badge ${statusClass}">${statusText}</span>
              <span class="area-budget-badge">${escapeHtml(profile.area)} · ${budgetText}</span>
            </div>
            <div class="card-title-row">
              <div>
                <h2 class="card-name">${escapeHtml(profile.name)}<span class="age">${profile.age}</span></h2>
                <p class="card-school">${escapeHtml(profile.school)} · ${escapeHtml(profile.major)}</p>
              </div>
              <button class="info-circle-btn" type="button" data-action="open-detail" data-id="${escapeHtml(profile.id)}" aria-label="查看完整室友資料">
                ${icon('info', 18)}
              </button>
            </div>
            <p class="card-tagline">${escapeHtml(profile.tagline)}</p>
            <div class="card-highlights-row">${highlightsHtml}</div>
          </div>
        </div>

        <div class="card-slide" data-slide-index="1">
          <div class="card-studio-slide">
            <div>
              <div class="slide-section-eyebrow">生活習慣合拍分析</div>
              <h3 class="slide-heading">${escapeHtml(profile.name)} × 你的生活節奏</h3>
              <div class="compat-bars-list">${barsHtml}</div>
              <div class="rules-box">
                <h4 class="inline-flex-title">${icon('file-text', 14)}<span>${escapeHtml(profile.name)} 的合租小公約</span></h4>
                <ol class="rules-list">${rulesHtml}</ol>
              </div>
              ${specialHtml}
            </div>
            <div class="slide-hint-footer">
              <span>${icon('arrow-left', 12)} 點左側回照片</span>
              <span>點右側看房源情報 ${icon('arrow-right', 12)}</span>
            </div>
          </div>
        </div>

        <div class="card-slide" data-slide-index="2">
          <div class="card-studio-slide light-housing">
            <div>
              <div class="slide-section-eyebrow">${profile.status === 'has_room' ? '已承租房源細節' : '目標租屋與起租計畫'}</div>
              <h3 class="slide-heading">${escapeHtml(profile.area)} · 租屋情報</h3>
              <div class="housing-hero-box">
                <h4 class="housing-title">${escapeHtml(profile.roomInfo.title)}</h4>
                <div class="housing-rent-row">
                  <span class="housing-rent">${escapeHtml(profile.roomInfo.rent)}</span>
                  <span class="housing-movein">${escapeHtml(profile.moveInDate)}</span>
                </div>
                <p class="housing-commute inline-flex-title">${icon('train-front', 14)}<span>${escapeHtml(profile.roomInfo.commute)}</span></p>
                <ul class="housing-bullets">${roomBulletsHtml}</ul>
              </div>
              <div class="bio-card-box">
                <h4 class="inline-flex-title">${icon('message-circle', 14)}<span>自我介紹</span></h4>
                <p>${escapeHtml(profile.bio)}</p>
              </div>
            </div>
            <div class="slide-hint-footer">
              <span>${icon('arrow-left', 12)} 點左側回作息分析</span>
              <button type="button" class="ghost-mini-btn inline-flex-btn" data-action="open-detail" data-id="${escapeHtml(profile.id)}">
                <span>看完整對比</span>${icon('arrow-up-right', 13)}
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderDeck() {
    currentDeck = filterAndSortProfiles(state.profiles, state.userPrefs, state.filters, state.swiped);
    el.deckRemainingCount.textContent = `剩餘 ${currentDeck.length} 位`;
    el.btnRewind.disabled = state.history.length === 0;

    const hasCards = currentDeck.length > 0;
    el.emptyDeckCard.classList.toggle('hidden', hasCards);
    el.btnNope.disabled = !hasCards;
    el.btnLike.disabled = !hasCards;
    el.btnSuperLike.disabled = !hasCards;

    if (!hasCards) {
      el.cardStack.innerHTML = '';
      if (state.profiles.length === 0) {
        el.emptyDeckTitle.textContent = '你是第一批入住的新室友';
        el.emptyDeckDesc.textContent = '這裡只顯示真實註冊的同學。先把連結分享到台大交流版、Dcard 或社團，邀請正在找室友的朋友加入吧。';
      } else {
        el.emptyDeckTitle.textContent = '目前條件下的室友都滑完了';
        el.emptyDeckDesc.textContent = '可以試著放寬學區／預算篩選條件，或重新整理看看有沒有剛註冊的新同學。';
      }
      return;
    }

    el.cardStack.innerHTML = currentDeck.slice(0, 3).map((item, idx) => buildCardHtml(item, idx)).reverse().join('');
    if (global.RoomieMotion) global.RoomieMotion.enhanceImages(el.cardStack);
    const topCard = el.cardStack.querySelector('.roomie-card.is-top');
    if (topCard) attachCardPointerHandlers(topCard);
  }

  function switchCardSlide(cardEl, delta) {
    const current = Number(cardEl.getAttribute('data-slide') || '0');
    const next = Math.max(0, Math.min(2, current + delta));
    if (next === current) return;
    cardEl.setAttribute('data-slide', String(next));
    cardEl.querySelectorAll('.card-slide').forEach((s, idx) => s.classList.toggle('active', idx === next));
    cardEl.querySelectorAll('.slide-bar').forEach((b, idx) => b.classList.toggle('active', idx === next));
  }

  /* ============================================================
     POINTER SWIPE PHYSICS
     ============================================================ */
  function attachCardPointerHandlers(cardEl) {
    let startX = 0, startY = 0, currentX = 0, currentY = 0;
    let isPointerDown = false, hasDragged = false;
    const likeStamp = cardEl.querySelector('.swipe-stamp.like');
    const nopeStamp = cardEl.querySelector('.swipe-stamp.nope');
    const superStamp = cardEl.querySelector('.swipe-stamp.super');

    cardEl.addEventListener('pointerdown', (e) => {
      if (isAnimatingSwipe || e.target.closest('button')) return;
      isPointerDown = true; hasDragged = false;
      startX = e.clientX; startY = e.clientY;
      currentX = 0; currentY = 0;
      cardEl.setPointerCapture(e.pointerId);
    });

    cardEl.addEventListener('pointermove', (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!hasDragged && Math.hypot(dx, dy) > 9) {
        hasDragged = true;
        cardEl.classList.add('is-dragging');
      }
      if (!hasDragged) return;
      currentX = dx; currentY = dy;
      cardEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${dx * 0.055}deg)`;
      if (likeStamp) likeStamp.style.opacity = String(Math.max(0, Math.min(1, (dx - 24) / 95)));
      if (nopeStamp) nopeStamp.style.opacity = String(Math.max(0, Math.min(1, (-dx - 24) / 95)));
      if (superStamp) superStamp.style.opacity = String((dy < -30 && Math.abs(dx) < 85) ? Math.max(0, Math.min(1, (-dy - 30) / 85)) : 0);
      if (global.RoomieMotion) global.RoomieMotion.updateDockPull(dx, dy);
    });

    function finishPointer(e) {
      if (!isPointerDown) return;
      isPointerDown = false;
      cardEl.classList.remove('is-dragging');
      if (global.RoomieMotion) global.RoomieMotion.resetDockPull();
      if (cardEl.hasPointerCapture(e.pointerId)) cardEl.releasePointerCapture(e.pointerId);
      if (!hasDragged) {
        const rect = cardEl.getBoundingClientRect();
        switchCardSlide(cardEl, ((e.clientX - rect.left) / rect.width) < 0.35 ? -1 : 1);
        return;
      }
      if (currentX > 105) commitSwipe('like');
      else if (currentX < -105) commitSwipe('nope');
      else if (currentY < -105 && Math.abs(currentX) < 95) commitSwipe('superlike');
      else {
        cardEl.style.transform = '';
        if (likeStamp) likeStamp.style.opacity = '0';
        if (nopeStamp) nopeStamp.style.opacity = '0';
        if (superStamp) superStamp.style.opacity = '0';
      }
    }

    cardEl.addEventListener('pointerup', finishPointer);
    cardEl.addEventListener('pointercancel', finishPointer);
  }

  async function commitSwipe(action) {
    if (isAnimatingSwipe || currentDeck.length === 0 || !sb || !state.user) return;
    const topItem = currentDeck[0];
    const topCard = el.cardStack.querySelector('.roomie-card.is-top');
    if (!topItem || !topCard) return;

    isAnimatingSwipe = true;
    const likeStamp = topCard.querySelector('.swipe-stamp.like');
    const nopeStamp = topCard.querySelector('.swipe-stamp.nope');
    const superStamp = topCard.querySelector('.swipe-stamp.super');

    if (action === 'like') {
      if (likeStamp) likeStamp.style.opacity = '1';
      topCard.style.transform = 'translate3d(540px, 45px, 0) rotate(22deg)';
    } else if (action === 'nope') {
      if (nopeStamp) nopeStamp.style.opacity = '1';
      topCard.style.transform = 'translate3d(-540px, 45px, 0) rotate(-22deg)';
    } else {
      if (superStamp) superStamp.style.opacity = '1';
      topCard.style.transform = 'translate3d(0, -640px, 0) rotate(-4deg)';
    }
    topCard.style.opacity = '0';

    const profile = topItem.profile;
    const matchInfo = topItem.match;
    const uid = state.user.id;

    state.swiped[profile.id] = action;
    state.history.push({ id: profile.id, action });

    const { error: swipeErr } = await sb
      .from('swipes')
      .upsert({ swiper_id: uid, target_id: profile.id, action }, { onConflict: 'swiper_id,target_id' });

    if (swipeErr) {
      delete state.swiped[profile.id];
      state.history.pop();
      isAnimatingSwipe = false;
      renderDeck();
      showToast('滑卡儲存失敗，請檢查網路後重試');
      return;
    }

    let matchedRecord = null;
    if (action === 'like' || action === 'superlike') {
      const userA = uid < profile.id ? uid : profile.id;
      const userB = uid < profile.id ? profile.id : uid;
      const { data: matchRow } = await sb
        .from('matches')
        .select('id, user_a, user_b, created_at')
        .eq('user_a', userA)
        .eq('user_b', userB)
        .maybeSingle();

      if (matchRow) {
        matchedRecord = matchRow;
        if (!state.matches.some((m) => String(m.id) === String(matchRow.id))) {
          state.matches.unshift({ id: matchRow.id, peerId: profile.id, createdAt: matchRow.created_at });
          state.unread[profile.id] = true;
        }
      }
    }

    setTimeout(() => {
      isAnimatingSwipe = false;
      renderDeck();
      renderSidebar();
      if (matchedRecord) openMatchModal(profile, matchInfo);
      else if (action === 'like' || action === 'superlike') showToast(`已送出${action === 'superlike' ? '超合拍' : '喜歡'}給 ${profile.name}，等待對方回應`);
    }, 280);
  }

  async function handleRewind() {
    if (isAnimatingSwipe || state.history.length === 0 || !sb || !state.user) return;
    const last = state.history.pop();
    const { error } = await sb.from('swipes').delete().eq('swiper_id', state.user.id).eq('target_id', last.id);
    if (error) {
      state.history.push(last);
      showToast('反悔失敗，請稍後再試');
      return;
    }
    delete state.swiped[last.id];
    renderDeck();
    const newTop = el.cardStack.querySelector('.roomie-card.is-top');
    if (newTop) newTop.classList.add('is-entering');
    showToast('已反悔上一步，卡片已回到最上方');
  }

  /* ============================================================
     FILTER BAR & FILTER MODAL
     ============================================================ */
  function renderActiveFilterPills() {
    const f = state.filters;
    const sortMap = {
      match: `${icon('sparkles', 13)} 合拍度排序`,
      has_room: `${icon('key', 13)} 有房優先`,
      budget_asc: `${icon('wallet', 13)} 預算低到高`
    };
    const pills = [`<span class="active-pill accent">${sortMap[f.sortBy] || sortMap.match}</span>`];
    if (f.area && f.area !== 'all') pills.push(`<span class="active-pill">${icon('map-pin', 12)} ${escapeHtml(f.area)}</span>`);
    if (Number(f.maxBudget) < 15000) pills.push(`<span class="active-pill">${icon('wallet', 12)} ≤ $${Number(f.maxBudget).toLocaleString()}</span>`);
    if (f.status && f.status !== 'all') pills.push(`<span class="active-pill">${f.status === 'has_room' ? '已有房' : '一起找房'}</span>`);
    if (f.gender && f.gender !== 'all') pills.push(`<span class="active-pill">${f.gender === 'female' ? '限女生' : '限男生'}</span>`);
    if (Number(f.minScore) > 45) pills.push(`<span class="active-pill">合拍 ≥ ${f.minScore}%</span>`);
    el.activeFilterPills.innerHTML = pills.join('');
  }

  function openFilterModal() {
    draftFilters = deepClone(state.filters);
    syncFilterModalUI();
    el.filterModal.classList.remove('hidden');
  }

  function syncFilterModalUI() {
    const areas = ['all', ...AREA_OPTIONS];
    el.filterAreaChips.innerHTML = areas.map((a) => {
      const label = a === 'all' ? '全部學區' : a;
      return `<button type="button" class="select-chip ${draftFilters.area === a ? 'selected' : ''}" data-filter-area="${escapeHtml(a)}">${escapeHtml(label)}</button>`;
    }).join('');
    document.querySelectorAll('[data-filter-sort]').forEach((b) => b.classList.toggle('selected', b.getAttribute('data-filter-sort') === draftFilters.sortBy));
    document.querySelectorAll('[data-filter-status]').forEach((b) => b.classList.toggle('selected', b.getAttribute('data-filter-status') === draftFilters.status));
    document.querySelectorAll('[data-filter-gender]').forEach((b) => b.classList.toggle('selected', b.getAttribute('data-filter-gender') === draftFilters.gender));
    el.filterBudgetRange.value = String(draftFilters.maxBudget);
    el.filterBudgetVal.textContent = getBudgetLabel(draftFilters.maxBudget);
    el.filterMinScoreRange.value = String(draftFilters.minScore);
    el.filterMinScoreVal.textContent = Number(draftFilters.minScore) <= 45 ? '不限 (45%+)' : `${draftFilters.minScore}% 以上`;
  }

  /* ============================================================
     PROFILE DETAIL & SAFETY
     ============================================================ */
  function openDetailModal(profileId, hideActions) {
    const profile = getProfileById(profileId);
    if (!profile) return;
    activeDetailId = profileId;
    const match = computeMatch(state.userPrefs, profile);

    const compareHtml = match.breakdown.map((b) => {
      const badgeLabel = b.status === 'great' ? '超合拍' : b.status === 'ok' ? '可磨合' : '需溝通';
      return `
        <div class="compare-card">
          <div class="compare-card-top">
            <span>${escapeHtml(b.label)} (${b.score}%)</span>
            <span class="compare-badge ${b.status}">${badgeLabel}</span>
          </div>
          <div class="compare-lines">
            <div>你：${escapeHtml(b.userText)}</div>
            <div>對方：${escapeHtml(b.peerText)}</div>
          </div>
        </div>
      `;
    }).join('');

    const limits = (profile.prefs && Array.isArray(profile.prefs.lifestyleLimits)) ? profile.prefs.lifestyleLimits : [];
    const specialTags = (profile.prefs && Array.isArray(profile.prefs.specialTags)) ? profile.prefs.specialTags : [];
    const specialNote = (profile.prefs && profile.prefs.specialNote) || '';
    const allTags = Array.from(new Set([...limits, ...specialTags, ...(profile.tags || [])]));
    const tagsHtml = allTags.map((t) => `<span class="summary-tag">${escapeHtml(t)}</span>`).join('');
    const rulesHtml = profile.houseRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('');
    const roomBulletsHtml = profile.roomInfo.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('');

    el.detailContent.innerHTML = `
      <div class="detail-hero" style="background:${profile.fallbackGradient}">
        ${profile.photo ? `<img src="${escapeHtml(profile.photo)}" alt="${escapeHtml(profile.name)}" style="object-position:${escapeHtml(profile.photoPosition || 'center 20%')}" onerror="this.style.display='none'" />` : `<div class="photo-fallback-initials">${escapeHtml(getInitial(profile.name))}</div>`}
        <div class="detail-hero-overlay" style="z-index:5;">
          <div class="card-status-row">
            <span class="compat-pill"><span>合拍指數</span><span class="score-num">${match.score}%</span></span>
            <span class="status-badge ${profile.status === 'has_room' ? 'has-room' : 'looking'}">
              ${profile.status === 'has_room' ? `${icon('key', 12)} 已有房徵室友` : `${icon('map', 12)} 想一起找房`}
            </span>
          </div>
          <h2 id="detailName" class="card-name">${escapeHtml(profile.name)}<span class="age">${profile.age}</span></h2>
          <p class="card-school" style="margin-bottom:0">${escapeHtml(profile.school)} · ${escapeHtml(profile.major)} ｜ ${escapeHtml(profile.area)}</p>
        </div>
      </div>

      <div class="detail-body">
        <div class="detail-section">
          <h4 class="inline-flex-title">${icon('message-circle', 15)}<span>關於 ${escapeHtml(profile.name)}</span></h4>
          <p class="detail-bio">${escapeHtml(profile.bio)}</p>
        </div>

        <div class="detail-section">
          <h4 class="inline-flex-title">${icon('search', 15)}<span>八大生活維度對比（你 vs 對方）</span></h4>
          <div class="compare-grid">${compareHtml}</div>
        </div>

        ${specialNote ? `
        <div class="detail-section">
          <h4 class="inline-flex-title">${icon('clipboard-list', 15)}<span>其他特殊要求與雷點</span></h4>
          <div class="special-note-light">${escapeHtml(specialNote)}</div>
        </div>` : ''}

        <div class="detail-section">
          <h4 class="inline-flex-title">${icon('home', 15)}<span>${profile.status === 'has_room' ? '現有房源條件' : '理想合租目標'}</span></h4>
          <div class="housing-hero-box" style="margin-bottom:0">
            <h4 class="housing-title">${escapeHtml(profile.roomInfo.title)}</h4>
            <div class="housing-rent-row">
              <span class="housing-rent">${escapeHtml(profile.roomInfo.rent)}</span>
              <span class="housing-movein">${escapeHtml(profile.moveInDate)}</span>
            </div>
            <p class="housing-commute inline-flex-title">${icon('train-front', 14)}<span>${escapeHtml(profile.roomInfo.commute)}</span></p>
            <ul class="housing-bullets">${roomBulletsHtml}</ul>
            <p class="housing-commute inline-flex-title" style="margin:8px 0 0">${icon('info', 13)}<span>${escapeHtml(profile.roomInfo.utilitiesSplit)}</span></p>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="inline-flex-title">${icon('file-text', 15)}<span>合租生活公約</span></h4>
          <ol class="rules-list" style="color:var(--text-secondary)">${rulesHtml}</ol>
        </div>

        <div class="detail-section">
          <h4 class="inline-flex-title">${icon('tag', 15)}<span>生活條件與特殊標籤</span></h4>
          <div class="profile-summary-tags">${tagsHtml}</div>
        </div>

        <div class="detail-safety-row">
          <button type="button" class="ghost-mini-btn" data-action="open-safety" data-id="${escapeHtml(profile.id)}">檢舉或封鎖此帳號</button>
        </div>
      </div>
    `;

    el.detailActionBar.classList.toggle('hidden', Boolean(state.swiped[profileId]) || Boolean(hideActions));
    el.detailModal.classList.remove('hidden');
    if (global.RoomieMotion) global.RoomieMotion.enhanceImages(el.detailContent);
  }

  function openSafetyModal(peerId) {
    activeSafetyPeerId = peerId;
    el.safetyReasonInput.value = '';
    el.safetyModal.classList.remove('hidden');
  }

  async function handleSubmitReport() {
    if (!sb || !state.user || !activeSafetyPeerId) return;
    const reason = el.safetyReasonInput.value.trim() || '使用者回報不當內容';
    const { error } = await sb.from('reports').insert({ reporter_id: state.user.id, reported_id: activeSafetyPeerId, reason });
    if (error) { showToast('檢舉送出失敗，請稍後再試'); return; }
    el.safetyModal.classList.add('hidden');
    showToast('已收到檢舉回報，感謝協助維護安全社群');
  }

  async function handleConfirmBlock() {
    if (!sb || !state.user || !activeSafetyPeerId) return;
    const targetId = activeSafetyPeerId;
    const { error } = await sb.from('blocks').insert({ blocker_id: state.user.id, blocked_id: targetId });
    if (error) { showToast('封鎖失敗，請稍後再試'); return; }
    el.safetyModal.classList.add('hidden');
    el.detailModal.classList.add('hidden');
    state.profiles = state.profiles.filter((p) => p.id !== targetId);
    state.matches = state.matches.filter((m) => m.peerId !== targetId);
    if (state.activeChatId === targetId) state.activeChatId = null;
    refreshAll();
    showToast('已封鎖該帳號並解除配對');
  }

  /* ============================================================
     MATCH CELEBRATION MODAL & LAUNCHER
     ============================================================ */
  function openMatchModal(profile, matchInfo) {
    activeMatchPeerId = profile.id;
    el.matchSubtext.textContent = `你和 ${profile.name}（${profile.school}）彼此都覺得對方是不錯的室友人選。`;
    if (state.userProfile.photo) {
      el.matchUserAvatarCircle.innerHTML = `<img src="${escapeHtml(state.userProfile.photo)}" alt="${escapeHtml(state.userProfile.name)}" style="object-position:center 15%" />`;
    } else {
      el.matchUserAvatarCircle.innerHTML = `<span>${escapeHtml(getInitial(state.userProfile.name))}</span>`;
    }
    el.matchScorePercent.textContent = `${matchInfo.score}%`;
    if (profile.photo) {
      el.matchPeerImg.src = profile.photo;
      el.matchPeerImg.style.display = 'block';
    } else {
      el.matchPeerImg.style.display = 'none';
    }
    el.matchPeerImg.alt = profile.name;
    el.matchPeerImg.style.objectPosition = profile.photoPosition || 'center 20%';
    el.matchHighlights.innerHTML = matchInfo.highlights.map((h) => `<span class="highlight-chip">${icon('check', 12)}${escapeHtml(h)}</span>`).join('');
    el.matchQuickInput.value = '';
    el.matchQuickInput.placeholder = (profile.icebreakers && profile.icebreakers[0]) || '打個招呼開始聊租屋吧...';
    el.matchModal.classList.remove('hidden');
    if (global.RoomieMotion) global.RoomieMotion.triggerMatchWave();
  }

  function openLauncher() {
    if (!state.user) { openAuthModal(); return; }
    const u = state.userProfile;
    el.launcherUserName.textContent = u.name;
    el.launcherVerifiedPill.classList.toggle('hidden', !u.verified);
    el.launcherVerifiedPill.innerHTML = `${icon('shield-check', 12)}<span>學生認證</span>`;
    el.launcherUserMeta.textContent = `${u.school} · ${u.major}｜${u.isVisible ? '公開曝光中' : '已暫停曝光'}`;
    if (u.photo) el.launcherAvatarWrap.innerHTML = `<img src="${escapeHtml(u.photo)}" alt="${escapeHtml(u.name)}" />`;
    else el.launcherAvatarWrap.textContent = getInitial(u.name);
    el.demoLauncher.classList.remove('hidden');
  }

  function closeLauncher() {
    el.demoLauncher.classList.add('hidden');
  }

  /* ============================================================
     SIDEBAR, MATCHES & REALTIME CHAT
     ============================================================ */
  function renderSidebar() {
    if (state.userProfile.photo) el.sidebarAvatarWrap.innerHTML = `<img src="${escapeHtml(state.userProfile.photo)}" alt="${escapeHtml(state.userProfile.name)}" />`;
    else el.sidebarAvatarWrap.textContent = getInitial(state.userProfile.name);
    el.sidebarUserName.textContent = state.userProfile.name;

    const matchCount = state.matches.length;
    const unreadCount = Object.keys(state.unread).filter((id) => state.unread[id] && state.matches.some((m) => m.peerId === id)).length;
    el.matchesCountBadge.textContent = String(matchCount);
    el.chatsCountBadge.textContent = String(matchCount);
    el.mobileUnreadDot.textContent = String(unreadCount || matchCount);
    el.mobileUnreadDot.classList.toggle('hidden', matchCount === 0);

    el.matchesEmptyState.classList.toggle('hidden', matchCount > 0);
    el.chatsEmptyState.classList.toggle('hidden', matchCount > 0);

    el.matchesGrid.innerHTML = state.matches.map((rec) => {
      const p = getProfileById(rec.peerId);
      if (!p) return '';
      const m = computeMatch(state.userPrefs, p);
      return `
        <button type="button" class="match-tile" data-open-chat="${escapeHtml(p.id)}" style="background:${p.fallbackGradient}">
          ${p.photo ? `<img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" onerror="this.style.display='none'" />` : `<div class="photo-fallback-initials" style="font-size:44px">${escapeHtml(getInitial(p.name))}</div>`}
          <div class="match-tile-scrim" style="z-index:5;">
            <div class="match-tile-top">
              <span class="match-tile-score">${m.score}% 合拍</span>
              ${state.unread[p.id] ? '<span class="match-tile-new" title="新訊息"></span>' : ''}
            </div>
            <div class="match-tile-bottom">
              <span class="match-tile-name">${escapeHtml(p.name)}</span>
              <span class="match-tile-sub">${escapeHtml(p.area)} · $${p.budgetMin.toLocaleString()}+</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    el.chatsList.innerHTML = state.matches.map((rec) => {
      const p = getProfileById(rec.peerId);
      if (!p) return '';
      const m = computeMatch(state.userPrefs, p);
      const msgs = state.messages[p.id] || [];
      const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
      const preview = lastMsg ? (lastMsg.type === 'invite' ? '已傳送約看房／聊聊邀請卡片' : lastMsg.text) : '配對成功，點擊開始破冰聊天';
      const avatarHtml = p.photo
        ? `<img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" onerror="this.style.display='none'" />`
        : `<div class="chat-row-avatar-fallback" style="background:${p.fallbackGradient}">${escapeHtml(getInitial(p.name))}</div>`;
      return `
        <button type="button" class="chat-row" data-open-chat="${escapeHtml(p.id)}">
          ${avatarHtml}
          <div class="chat-row-body">
            <div class="chat-row-top">
              <span class="chat-row-name">${escapeHtml(p.name)} · ${escapeHtml(p.school)}</span>
              <span class="chat-row-score">${m.score}%</span>
            </div>
            <div class="chat-row-preview">${escapeHtml(preview)}</div>
          </div>
        </button>
      `;
    }).join('');

    if (state.activeChatId && getMatchRecordByPeer(state.activeChatId)) renderActiveChat();
    else el.activeChatView.classList.add('hidden');
    if (global.RoomieMotion) {
      global.RoomieMotion.enhanceImages(el.matchesGrid);
      requestAnimationFrame(() => global.RoomieMotion.syncTabThumb(document.querySelector('.sidebar-tabs'), false));
    }
  }

  function openChatWith(peerId) {
    const p = getProfileById(peerId);
    if (!p || !getMatchRecordByPeer(peerId)) return;
    state.activeChatId = peerId;
    delete state.unread[peerId];
    if (window.innerWidth < 860) setMobileTab('matches');
    renderSidebar();
    renderActiveChat();
    el.chatInput.focus();
  }

  function renderActiveChat() {
    const p = getProfileById(state.activeChatId);
    if (!p) { el.activeChatView.classList.add('hidden'); return; }
    const match = computeMatch(state.userPrefs, p);
    el.activeChatView.classList.remove('hidden');
    if (p.photo) { el.chatPeerAvatar.src = p.photo; el.chatPeerAvatar.style.display = 'block'; }
    else { el.chatPeerAvatar.style.display = 'none'; }
    el.chatPeerAvatar.alt = p.name;
    el.chatPeerName.textContent = p.name;
    el.chatPeerScore.textContent = `${match.score}% 合拍`;
    el.chatPeerSub.textContent = `${p.school} · ${p.area}`;

    const msgs = state.messages[p.id] || [];
    let html = `<div class="chat-system-banner">你與 ${escapeHtml(p.name)} 合拍度 ${match.score}%（看房請結伴同行，勿先匯款）</div>`;
    msgs.forEach((m) => {
      if (m.type === 'invite') {
        html += `
          <div class="msg-row ${m.sender}">
            <div class="msg-invite-card">
              <div class="msg-invite-title inline-flex-title">${icon('calendar', 14)}<span>約看房／喝咖啡聊聊室友細節</span></div>
              <div class="msg-invite-desc">我想邀請你約這週空檔一起看房，或先在學校附近喝杯咖啡確認生活公約。</div>
            </div>
            <span class="msg-time">${escapeHtml(m.time || '')}</span>
          </div>
        `;
      } else {
        html += `
          <div class="msg-row ${m.sender}">
            <div class="msg-bubble">${escapeHtml(m.text)}</div>
            <span class="msg-time">${escapeHtml(m.time || '')}</span>
          </div>
        `;
      }
    });
    el.chatMessages.innerHTML = html;
    el.chatMessages.scrollTop = el.chatMessages.scrollHeight;

    const askedTexts = new Set(msgs.filter((m) => m.sender === 'me' && m.type !== 'invite').map((m) => (m.text || '').trim()));
    const starters = p.icebreakers || buildDynamicIcebreakers(p);
    el.chatIcebreakers.innerHTML = starters
      .map((txt) => `<button type="button" class="icebreaker-chip${askedTexts.has(txt.trim()) ? ' used' : ''}" data-icebreaker="${escapeHtml(txt)}">${escapeHtml(txt)}</button>`)
      .join('');
  }

  async function sendChatMessage(peerId, text, type) {
    if (!sb || !state.user) return;
    const matchRec = getMatchRecordByPeer(peerId);
    if (!matchRec) return;

    const { data, error } = await sb
      .from('messages')
      .insert({ match_id: matchRec.id, sender_id: state.user.id, msg_type: type || 'text', content: text })
      .select('id, match_id, sender_id, msg_type, content, created_at')
      .single();

    if (error) { showToast('訊息傳送失敗，請稍後再試'); return; }
    if (!state.messages[peerId]) state.messages[peerId] = [];
    if (!state.messages[peerId].some((m) => String(m.id) === String(data.id))) {
      state.messages[peerId].push({ id: data.id, sender: 'me', type: data.msg_type, text: data.content, time: formatTime(data.created_at) });
    }
    renderSidebar();
  }

  /* ============================================================
     MY PROFILE EDITOR
     ============================================================ */
  function buildProfileEditorHtml(prefix) {
    const u = state.userProfile;
    const p = state.userPrefs;
    const summaryTags = [
      `作息：${(LABELS.sleep && LABELS.sleep[p.sleep]) || '正常作息'}`,
      `冷氣：${(LABELS.acTemp && LABELS.acTemp[p.acTemp]) || '25–26°C'}`,
      `音量：${(LABELS.noise && LABELS.noise[p.noise]) || '耳機輕聲'}`,
      `開伙：${(LABELS.cooking && LABELS.cooking[p.cooking]) || '輕食料理'}`,
      `預算：$${Number(u.budgetMin || 7000).toLocaleString()}–$${Number(u.budgetMax || 10000).toLocaleString()}`
    ];

    const areaOptionsHtml = AREA_OPTIONS.map((a) => `<option value="${escapeHtml(a)}"${u.area === a ? ' selected' : ''}>${escapeHtml(a)}</option>`).join('');
    const highlightsText = ((u.roomInfo && u.roomInfo.highlights) || []).join('\n');
    const rulesText = (u.houseRules || []).join('\n');

    return `
      <div class="profile-header-card">
        <div class="profile-header-avatar">
          ${u.photo ? `<img src="${escapeHtml(u.photo)}" alt="${escapeHtml(u.name)}" />` : escapeHtml(getInitial(u.name))}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="font-size:16px;">${escapeHtml(u.name)}</strong>
            ${u.verified ? `<span class="verified-mini-pill">${icon('shield-check', 12)}<span>學生認證</span></span>` : ''}
          </div>
          <span style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(u.school)} · ${escapeHtml(u.major)}</span>
          <div class="avatar-upload-row">
            <label class="upload-file-label">
              ${icon('camera', 14)}<span>上傳／更換照片</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" data-avatar-upload="${prefix}" hidden />
            </label>
            <button type="button" class="ghost-mini-btn" data-action="open-verify-guide">認證說明</button>
          </div>
        </div>
      </div>

      <div class="visibility-toggle-card">
        <div>
          <strong>公開顯示我的室友卡片</strong>
          <span>${u.isVisible ? '目前其他同學可在滑卡區看見你' : '已暫停曝光（找到室友後推薦關閉）'}</span>
        </div>
        <input id="${prefix}VisibleInput" class="switch-input" type="checkbox" ${u.isVisible ? 'checked' : ''} />
      </div>

      <div class="profile-summary-box">
        <h4 class="inline-flex-title">${icon('sliders', 14)}<span>我的室友配對條件（10 題）</span></h4>
        <div class="profile-summary-tags">
          ${summaryTags.map((t) => `<span class="summary-tag">${escapeHtml(t)}</span>`).join('')}
        </div>
        <div style="margin-top:12px;">
          <button type="button" class="pill-btn-outline sm" data-action="retake-quiz">更新 10 題合拍測驗</button>
        </div>
      </div>

      <form id="${prefix}ProfileForm" style="display:flex;flex-direction:column;gap:12px;">
        <div class="profile-grid-2">
          <div class="profile-form-field">
            <label for="${prefix}NameInput">顯示暱稱</label>
            <input id="${prefix}NameInput" type="text" value="${escapeHtml(u.name)}" maxlength="40" required />
          </div>
          <div class="profile-form-field">
            <label for="${prefix}AgeInput">年齡</label>
            <input id="${prefix}AgeInput" type="number" min="16" max="99" value="${escapeHtml(u.age)}" required />
          </div>
        </div>

        <div class="profile-grid-2">
          <div class="profile-form-field">
            <label for="${prefix}GenderInput">性別</label>
            <select id="${prefix}GenderInput">
              <option value="male"${u.gender === 'male' ? ' selected' : ''}>男生</option>
              <option value="female"${u.gender === 'female' ? ' selected' : ''}>女生</option>
              <option value="other"${u.gender === 'other' ? ' selected' : ''}>不透漏</option>
            </select>
          </div>
          <div class="profile-form-field">
            <label for="${prefix}StatusInput">租屋狀態</label>
            <select id="${prefix}StatusInput">
              <option value="looking"${u.status === 'looking' ? ' selected' : ''}>想一起找房</option>
              <option value="has_room"${u.status === 'has_room' ? ' selected' : ''}>已有房徵室友</option>
            </select>
          </div>
        </div>

        <div class="profile-grid-2">
          <div class="profile-form-field">
            <label for="${prefix}SchoolInput">學校</label>
            <input id="${prefix}SchoolInput" type="text" value="${escapeHtml(u.school)}" maxlength="60" required />
          </div>
          <div class="profile-form-field">
            <label for="${prefix}MajorInput">系級</label>
            <input id="${prefix}MajorInput" type="text" value="${escapeHtml(u.major)}" maxlength="60" />
          </div>
        </div>

        <div class="profile-grid-2">
          <div class="profile-form-field">
            <label for="${prefix}AreaInput">主要目標學區</label>
            <select id="${prefix}AreaInput">${areaOptionsHtml}</select>
          </div>
          <div class="profile-form-field">
            <label for="${prefix}MoveInInput">預計入住時間</label>
            <input id="${prefix}MoveInInput" type="text" value="${escapeHtml(u.moveInDate)}" maxlength="40" />
          </div>
        </div>

        <div class="profile-grid-2">
          <div class="profile-form-field">
            <label for="${prefix}BudgetMinInput">預算下限（元）</label>
            <input id="${prefix}BudgetMinInput" type="number" min="0" max="100000" step="500" value="${escapeHtml(u.budgetMin)}" />
          </div>
          <div class="profile-form-field">
            <label for="${prefix}BudgetMaxInput">預算上限（元）</label>
            <input id="${prefix}BudgetMaxInput" type="number" min="0" max="100000" step="500" value="${escapeHtml(u.budgetMax)}" />
          </div>
        </div>

        <div class="profile-form-field">
          <label for="${prefix}TaglineInput">卡片一句話標語</label>
          <input id="${prefix}TaglineInput" type="text" value="${escapeHtml(u.tagline)}" maxlength="120" placeholder="例如：作息正常愛乾淨，找公館兩房室友" />
        </div>

        <div class="profile-form-field">
          <label for="${prefix}BioInput">自我介紹</label>
          <textarea id="${prefix}BioInput" rows="3" maxlength="500">${escapeHtml(u.bio)}</textarea>
        </div>

        <div class="profile-form-field">
          <label for="${prefix}SpecialNoteInput">其他特殊要求／雷點</label>
          <textarea id="${prefix}SpecialNoteInput" rows="2" maxlength="200" placeholder="例如：睡覺一定要全暗、對香氛過敏、希望有曬衣陽台">${escapeHtml(p.specialNote || '')}</textarea>
        </div>

        <div class="profile-form-field">
          <label for="${prefix}RoomTitleInput">房源／理想房型標題</label>
          <input id="${prefix}RoomTitleInput" type="text" value="${escapeHtml((u.roomInfo && u.roomInfo.title) || '')}" maxlength="80" />
        </div>

        <div class="profile-form-field">
          <label for="${prefix}RoomHighlightsInput">房源亮點（每行一項）</label>
          <textarea id="${prefix}RoomHighlightsInput" rows="2" maxlength="300">${escapeHtml(highlightsText)}</textarea>
        </div>

        <div class="profile-form-field">
          <label for="${prefix}RulesInput">合租小公約（每行一項）</label>
          <textarea id="${prefix}RulesInput" rows="3" maxlength="300">${escapeHtml(rulesText)}</textarea>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px;">
          <button type="button" class="pill-btn-outline danger sm" data-action="logout">登出帳號</button>
          <button type="submit" class="pill-btn-primary">儲存並同步檔案</button>
        </div>
      </form>
    `;
  }

  function renderProfileContainers() {
    if (!state.user) return;
    el.myProfileModalBody.innerHTML = buildProfileEditorHtml('modal');
    el.mobileProfileView.innerHTML = `
      <div class="modal-card" style="padding:20px;box-shadow:var(--shadow-soft);">
        <h3 style="margin:0 0 14px;font-size:18px;font-weight:800;">我的室友檔案</h3>
        ${buildProfileEditorHtml('mobile')}
      </div>
    `;
  }

  async function handleAvatarUpload(file) {
    if (!file || !sb || !state.user) return;
    if (file.size > 5 * 1024 * 1024) { showToast('照片大小請小於 5 MB'); return; }
    const extRaw = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const ext = ['jpg', 'jpeg', 'png', 'webp'].includes(extRaw) ? extRaw : 'jpg';
    const path = `${state.user.id}/avatar.${ext}`;

    showToast('照片上傳中...');
    const { error: upErr } = await sb.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type || 'image/jpeg' });
    if (upErr) { showToast('照片上傳失敗，請確認格式為 JPG/PNG/WebP'); return; }

    const { data: pub } = sb.storage.from('avatars').getPublicUrl(path);
    const cacheBustedUrl = `${pub.publicUrl}?t=${Date.now()}`;
    const { error: updErr } = await sb.from('profiles').update({ photo_url: cacheBustedUrl, photo_position: 'center 20%' }).eq('id', state.user.id);
    if (updErr) { showToast('更新頭像網址失敗'); return; }

    state.userProfile.photo = cacheBustedUrl;
    state.userProfile.avatar = cacheBustedUrl;
    refreshAll();
    showToast('大頭貼已更新');
  }

  async function handleProfileFormSubmit(prefix) {
    if (!sb || !state.user) return;
    const name = document.getElementById(`${prefix}NameInput`).value.trim() || '新室友';
    const age = Math.max(16, Math.min(99, Number(document.getElementById(`${prefix}AgeInput`).value) || 20));
    const gender = document.getElementById(`${prefix}GenderInput`).value;
    const status = document.getElementById(`${prefix}StatusInput`).value;
    const school = document.getElementById(`${prefix}SchoolInput`).value.trim() || '臺灣大學';
    const major = document.getElementById(`${prefix}MajorInput`).value.trim() || '未填寫系級';
    const area = document.getElementById(`${prefix}AreaInput`).value;
    const moveInDate = document.getElementById(`${prefix}MoveInInput`).value.trim() || '彈性入住';
    const budgetMin = Math.max(0, Number(document.getElementById(`${prefix}BudgetMinInput`).value) || 7000);
    const budgetMax = Math.max(budgetMin, Number(document.getElementById(`${prefix}BudgetMaxInput`).value) || 10000);
    const tagline = document.getElementById(`${prefix}TaglineInput`).value.trim();
    const bio = document.getElementById(`${prefix}BioInput`).value.trim();
    const specialNote = document.getElementById(`${prefix}SpecialNoteInput`).value.trim();
    const isVisible = Boolean(document.getElementById(`${prefix}VisibleInput`).checked);
    const roomTitle = document.getElementById(`${prefix}RoomTitleInput`).value.trim() || '目標房型：兩至三房合租';
    const highlights = document.getElementById(`${prefix}RoomHighlightsInput`).value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 5);
    const houseRules = document.getElementById(`${prefix}RulesInput`).value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 5);

    const areas = Array.from(new Set([area, ...(state.userProfile.areas || [])])).slice(0, 6);
    const nextPrefs = { ...state.userPrefs, specialNote };
    const nextRoomInfo = {
      ...(state.userProfile.roomInfo || {}),
      title: roomTitle,
      rent: `${status === 'has_room' ? '' : '目標每人 '}$${budgetMin.toLocaleString()} – $${budgetMax.toLocaleString()}`,
      highlights: highlights.length > 0 ? highlights : ['歡迎先聊聊生活習慣']
    };

    const { error } = await sb
      .from('profiles')
      .update({
        name, age, gender, status, school, major, area, areas,
        move_in_date: moveInDate, budget_min: budgetMin, budget_max: budgetMax,
        tagline, bio, is_visible: isVisible, prefs: nextPrefs,
        room_info: nextRoomInfo,
        house_rules: houseRules.length > 0 ? houseRules : DEFAULT_USER_PROFILE.houseRules
      })
      .eq('id', state.user.id);

    if (error) { showToast('儲存失敗，請檢查欄位後再試'); return; }
    await loadAllUserData();
    refreshAll();
    el.myProfileModal.classList.add('hidden');
    showToast('已同步個人室友檔案');
  }

  /* ============================================================
     NAVIGATION & EVENTS
     ============================================================ */
  function setMobileTab(tab) {
    mobileTab = tab;
    el.appShell.classList.remove('mobile-tab-discover', 'mobile-tab-matches', 'mobile-tab-profile');
    el.appShell.classList.add(`mobile-tab-${tab}`);
    document.querySelectorAll('.bottom-nav-btn').forEach((btn) => btn.classList.toggle('active', btn.getAttribute('data-mobile-tab') === tab));
    if (tab === 'matches' && global.RoomieMotion) {
      requestAnimationFrame(() => global.RoomieMotion.syncTabThumb(document.querySelector('.sidebar-tabs'), false));
    }
  }

  function refreshAll() {
    renderActiveFilterPills();
    renderDeck();
    renderSidebar();
    renderProfileContainers();
  }

  async function refreshFromCloud() {
    if (!state.user) return;
    await loadAllUserData();
    refreshAll();
    showToast('已更新最新真實室友名單');
  }

  function copyShareLink() {
    const shareUrl = 'https://yangyanglin1115.github.io/roomie-match/';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl)
        .then(() => showToast('已複製網站連結，可分享給找室友的同學'))
        .catch(() => showToast(`分享連結：${shareUrl}`));
    } else {
      showToast(`分享連結：${shareUrl}`);
    }
  }

  function bindEvents() {
    el.authTabLogin.addEventListener('click', () => setAuthMode('login'));
    el.authTabSignup.addEventListener('click', () => setAuthMode('signup'));
    el.authForm.addEventListener('submit', handleAuthSubmit);

    document.getElementById('closeVerifyGuideBtn').addEventListener('click', closeVerifyGuide);
    document.getElementById('verifyGuideDoneBtn').addEventListener('click', closeVerifyGuide);

    document.getElementById('launchQuizBtn').addEventListener('click', () => { closeLauncher(); openQuiz(0); });
    document.getElementById('launchSwipeBtn').addEventListener('click', () => { closeLauncher(); setMobileTab('discover'); refreshAll(); });
    document.getElementById('launchProfileBtn').addEventListener('click', () => { closeLauncher(); renderProfileContainers(); el.myProfileModal.classList.remove('hidden'); });
    document.getElementById('launchLogoutBtn').addEventListener('click', handleLogout);
    document.getElementById('desktopHomeBtn').addEventListener('click', openLauncher);
    document.getElementById('mobileHomeBtn').addEventListener('click', openLauncher);
    document.getElementById('mobileLauncherBtn').addEventListener('click', openLauncher);
    document.getElementById('openLauncherTopBtn').addEventListener('click', openLauncher);

    el.btnNope.addEventListener('click', () => commitSwipe('nope'));
    el.btnLike.addEventListener('click', () => commitSwipe('like'));
    el.btnSuperLike.addEventListener('click', () => commitSwipe('superlike'));
    el.btnRewind.addEventListener('click', handleRewind);
    el.btnBoostInfo.addEventListener('click', openFilterModal);

    document.getElementById('refreshDeckTopBtn').addEventListener('click', refreshFromCloud);
    document.getElementById('reloadDeckBtn').addEventListener('click', refreshFromCloud);
    document.getElementById('copyShareLinkBtn').addEventListener('click', copyShareLink);

    document.getElementById('openFilterBtn').addEventListener('click', openFilterModal);
    document.getElementById('mobileFilterBtn').addEventListener('click', openFilterModal);
    document.getElementById('closeFilterBtn').addEventListener('click', () => el.filterModal.classList.add('hidden'));
    document.getElementById('resetFiltersDeckBtn').addEventListener('click', () => {
      state.filters = deepClone(DEFAULT_FILTERS);
      refreshAll();
      showToast('已重設篩選條件');
    });

    el.filterModal.addEventListener('click', (e) => {
      const s = e.target.closest('[data-filter-sort]');
      if (s) { draftFilters.sortBy = s.getAttribute('data-filter-sort'); syncFilterModalUI(); return; }
      const a = e.target.closest('[data-filter-area]');
      if (a) { draftFilters.area = a.getAttribute('data-filter-area'); syncFilterModalUI(); return; }
      const st = e.target.closest('[data-filter-status]');
      if (st) { draftFilters.status = st.getAttribute('data-filter-status'); syncFilterModalUI(); return; }
      const g = e.target.closest('[data-filter-gender]');
      if (g) { draftFilters.gender = g.getAttribute('data-filter-gender'); syncFilterModalUI(); }
    });
    el.filterBudgetRange.addEventListener('input', () => {
      draftFilters.maxBudget = Number(el.filterBudgetRange.value);
      el.filterBudgetVal.textContent = getBudgetLabel(draftFilters.maxBudget);
    });
    el.filterMinScoreRange.addEventListener('input', () => {
      draftFilters.minScore = Number(el.filterMinScoreRange.value);
      el.filterMinScoreVal.textContent = draftFilters.minScore <= 45 ? '不限 (45%+)' : `${draftFilters.minScore}% 以上`;
    });
    document.getElementById('resetFiltersBtn').addEventListener('click', () => { draftFilters = deepClone(DEFAULT_FILTERS); syncFilterModalUI(); });
    document.getElementById('applyFiltersBtn').addEventListener('click', () => {
      state.filters = deepClone(draftFilters);
      el.filterModal.classList.add('hidden');
      refreshAll();
      showToast('已套用篩選條件');
    });

    el.quizBody.addEventListener('click', handleQuizClick);
    el.quizBody.addEventListener('input', (e) => {
      if (e.target.id === 'quizSpecialNoteInput') draftPrefs.specialNote = e.target.value;
    });
    el.quizSkipBtn.addEventListener('click', () => el.quizModal.classList.add('hidden'));
    el.quizPrevBtn.addEventListener('click', () => {
      if (quizStepIndex > 0) { quizStepIndex -= 1; renderQuizStep(); }
    });
    el.quizNextBtn.addEventListener('click', async () => {
      const noteEl = document.getElementById('quizSpecialNoteInput');
      if (noteEl) draftPrefs.specialNote = noteEl.value.trim();
      if (quizStepIndex < QUIZ_QUESTIONS.length - 1) {
        quizStepIndex += 1;
        renderQuizStep();
      } else {
        const ok = await saveQuizToSupabase();
        if (ok) {
          el.quizModal.classList.add('hidden');
          if (global.RoomieMotion) await global.RoomieMotion.playMatchingOrb(950);
          refreshAll();
          showToast('10 題測驗已同步至雲端，推薦名單已更新');
        }
      }
    });
    document.getElementById('retakeQuizSidebarBtn').addEventListener('click', () => openQuiz(0));
    document.getElementById('mobileQuizBtn').addEventListener('click', () => openQuiz(0));

    el.cardStack.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="open-detail"]');
      if (btn) { e.stopPropagation(); openDetailModal(btn.getAttribute('data-id'), false); }
    });

    el.closeDetailBtn.addEventListener('click', () => el.detailModal.classList.add('hidden'));
    el.detailNopeBtn.addEventListener('click', () => { el.detailModal.classList.add('hidden'); commitSwipe('nope'); });
    el.detailSuperBtn.addEventListener('click', () => { el.detailModal.classList.add('hidden'); commitSwipe('superlike'); });
    el.detailLikeBtn.addEventListener('click', () => { el.detailModal.classList.add('hidden'); commitSwipe('like'); });

    el.matchContinueBtn.addEventListener('click', () => el.matchModal.classList.add('hidden'));
    el.matchQuickForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeMatchPeerId) return;
      const p = getProfileById(activeMatchPeerId);
      const val = el.matchQuickInput.value.trim() || (p && p.icebreakers && p.icebreakers[0]) || '嗨，很高興配對成功。';
      el.matchModal.classList.add('hidden');
      openChatWith(activeMatchPeerId);
      await sendChatMessage(activeMatchPeerId, val, 'text');
    });

    document.querySelectorAll('[data-side-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        activeSideTab = tabBtn.getAttribute('data-side-tab');
        document.querySelectorAll('[data-side-tab]').forEach((b) => {
          const act = b.getAttribute('data-side-tab') === activeSideTab;
          b.classList.toggle('active', act);
          b.setAttribute('aria-selected', String(act));
        });
        el.matchesListPane.classList.toggle('hidden', activeSideTab !== 'matches');
        el.chatsListPane.classList.toggle('hidden', activeSideTab !== 'chat');
      });
    });

    document.getElementById('sidebarPanel').addEventListener('click', (e) => {
      const tile = e.target.closest('[data-open-chat]');
      if (tile) openChatWith(tile.getAttribute('data-open-chat'));
    });

    el.chatBackBtn.addEventListener('click', () => { state.activeChatId = null; el.activeChatView.classList.add('hidden'); renderSidebar(); });
    el.chatPeerTrigger.addEventListener('click', () => { if (state.activeChatId) openDetailModal(state.activeChatId, true); });
    el.chatViewProfileBtn.addEventListener('click', () => { if (state.activeChatId) openDetailModal(state.activeChatId, true); });
    el.chatSafetyBtn.addEventListener('click', () => { if (state.activeChatId) openSafetyModal(state.activeChatId); });

    el.chatIcebreakers.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-icebreaker]');
      if (chip && state.activeChatId) sendChatMessage(state.activeChatId, chip.getAttribute('data-icebreaker'), 'text');
    });
    el.sendInviteCardBtn.addEventListener('click', () => {
      if (state.activeChatId) sendChatMessage(state.activeChatId, '約看房／聊聊邀請卡片', 'invite');
    });
    el.chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = el.chatInput.value.trim();
      if (!val || !state.activeChatId) return;
      el.chatInput.value = '';
      sendChatMessage(state.activeChatId, val, 'text');
    });

    document.getElementById('closeSafetyBtn').addEventListener('click', () => el.safetyModal.classList.add('hidden'));
    el.submitReportBtn.addEventListener('click', handleSubmitReport);
    el.confirmBlockBtn.addEventListener('click', handleConfirmBlock);

    document.getElementById('openProfileBtn').addEventListener('click', () => { renderProfileContainers(); el.myProfileModal.classList.remove('hidden'); });
    document.getElementById('closeMyProfileBtn').addEventListener('click', () => el.myProfileModal.classList.add('hidden'));

    document.body.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="open-verify-guide"]')) { openVerifyGuide(); return; }
      if (e.target.closest('[data-action="retake-quiz"]')) { el.myProfileModal.classList.add('hidden'); openQuiz(0); return; }
      if (e.target.closest('[data-action="logout"]')) { el.myProfileModal.classList.add('hidden'); handleLogout(); return; }
      const safety = e.target.closest('[data-action="open-safety"]');
      if (safety) openSafetyModal(safety.getAttribute('data-id'));
    });

    document.body.addEventListener('change', (e) => {
      if (e.target.matches('[data-avatar-upload]') && e.target.files && e.target.files[0]) handleAvatarUpload(e.target.files[0]);
    });

    document.body.addEventListener('submit', (e) => {
      if (e.target.id === 'modalProfileForm') { e.preventDefault(); handleProfileFormSubmit('modal'); }
      else if (e.target.id === 'mobileProfileForm') { e.preventDefault(); handleProfileFormSubmit('mobile'); }
    });

    document.querySelectorAll('[data-mobile-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setMobileTab(btn.getAttribute('data-mobile-tab')));
    });
    document.getElementById('goSwipeFromEmptyBtn').addEventListener('click', () => setMobileTab('discover'));

    [el.detailModal, el.filterModal, el.myProfileModal, el.safetyModal, el.verifyGuideModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.classList.add('hidden'); });
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      const anyModalOpen = [el.authModal, el.verifyGuideModal, el.demoLauncher, el.quizModal, el.detailModal, el.matchModal, el.filterModal, el.myProfileModal, el.safetyModal]
        .some((m) => !m.classList.contains('hidden'));
      if (anyModalOpen) {
        if (e.key === 'Escape') {
          el.verifyGuideModal.classList.add('hidden');
          if (el.authModal.classList.contains('hidden')) {
            el.demoLauncher.classList.add('hidden');
            el.detailModal.classList.add('hidden');
            el.filterModal.classList.add('hidden');
            el.myProfileModal.classList.add('hidden');
            el.matchModal.classList.add('hidden');
            el.safetyModal.classList.add('hidden');
          }
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); commitSwipe('nope'); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); commitSwipe('like'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); commitSwipe('superlike'); }
      else if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); handleRewind(); }
      else if (e.key === ' ') {
        e.preventDefault();
        const topCard = el.cardStack.querySelector('.roomie-card.is-top');
        if (topCard) {
          const cur = Number(topCard.getAttribute('data-slide') || '0');
          switchCardSlide(topCard, cur === 2 ? -2 : 1);
        }
      }
    });
  }

  async function init() {
    cacheElements();
    bindEvents();
    setMobileTab('discover');
    setAuthMode('login');
    refreshAll();

    if (!sb) {
      openAuthModal();
      showAuthAlert('error', 'Supabase 連線元件載入失敗，請確認網路連線後重新整理。');
      return;
    }

    sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        lastHandledUserId = null;
        teardownRealtime();
        openAuthModal();
      } else if (event === 'SIGNED_IN' && session && session.user && lastHandledUserId !== session.user.id) {
        lastHandledUserId = session.user.id;
        onAuthenticated(session.user, true);
      }
    });

    const { data: { session } } = await sb.auth.getSession();
    if (session && session.user) {
      lastHandledUserId = session.user.id;
      await onAuthenticated(session.user, true);
    } else {
      openAuthModal();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
