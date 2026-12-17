(function (global) {
  'use strict';

  const STORAGE_KEY = 'roomie_match_v1';
  const { QUIZ_QUESTIONS, LABELS, PROFILES, DEFAULT_USER_PROFILE, DEFAULT_USER_PREFS } = global.RoomieData;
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

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          quizCompleted: Boolean(parsed.quizCompleted),
          userProfile: Object.assign(deepClone(DEFAULT_USER_PROFILE), parsed.userProfile || {}),
          userPrefs: Object.assign(deepClone(DEFAULT_USER_PREFS), parsed.userPrefs || {}),
          filters: Object.assign(deepClone(DEFAULT_FILTERS), parsed.filters || {}),
          swiped: parsed.swiped || {},
          history: Array.isArray(parsed.history) ? parsed.history : [],
          matches: Array.isArray(parsed.matches) ? parsed.matches : [],
          messages: parsed.messages || {},
          unread: parsed.unread || {},
          activeChatId: parsed.activeChatId || null
        };
      }
    } catch (e) {
      console.warn('Failed to parse saved state:', e);
    }
    return {
      quizCompleted: false,
      userProfile: deepClone(DEFAULT_USER_PROFILE),
      userPrefs: deepClone(DEFAULT_USER_PREFS),
      filters: deepClone(DEFAULT_FILTERS),
      swiped: {},
      history: [],
      matches: [],
      messages: {},
      unread: {},
      activeChatId: null
    };
  }

  let state = loadState();
  let quizStepIndex = 0;
  let draftPrefs = deepClone(state.userPrefs);
  let draftFilters = deepClone(state.filters);
  let activeDetailId = null;
  let activeMatchId = null;
  let activeSideTab = 'matches';
  let mobileTab = 'discover';
  let currentDeck = [];
  let isAnimatingSwipe = false;

  const el = {};

  function cacheElements() {
    el.appShell = document.getElementById('app');
    el.cardStack = document.getElementById('cardStack');
    el.emptyDeckCard = document.getElementById('emptyDeckCard');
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
    el.chatMessages = document.getElementById('chatMessages');
    el.chatIcebreakers = document.getElementById('chatIcebreakers');
    el.chatForm = document.getElementById('chatForm');
    el.chatInput = document.getElementById('chatInput');
    el.sendInviteCardBtn = document.getElementById('sendInviteCardBtn');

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
    el.matchUserInitial = document.getElementById('matchUserInitial');
    el.matchScorePercent = document.getElementById('matchScorePercent');
    el.matchPeerImg = document.getElementById('matchPeerImg');
    el.matchHighlights = document.getElementById('matchHighlights');
    el.matchQuickForm = document.getElementById('matchQuickForm');
    el.matchQuickInput = document.getElementById('matchQuickInput');
    el.matchContinueBtn = document.getElementById('matchContinueBtn');

    el.demoLauncher = document.getElementById('demoLauncher');
    el.launcherUserImg = document.getElementById('launcherUserImg');
    el.launcherUserName = document.getElementById('launcherUserName');
    el.launcherUserMeta = document.getElementById('launcherUserMeta');

    el.filterModal = document.getElementById('filterModal');
    el.filterAreaChips = document.getElementById('filterAreaChips');
    el.filterBudgetRange = document.getElementById('filterBudgetRange');
    el.filterBudgetVal = document.getElementById('filterBudgetVal');
    el.filterMinScoreRange = document.getElementById('filterMinScoreRange');
    el.filterMinScoreVal = document.getElementById('filterMinScoreVal');

    el.myProfileModal = document.getElementById('myProfileModal');
    el.myProfileModalBody = document.getElementById('myProfileModalBody');
    el.mobileProfileView = document.getElementById('mobileProfileView');
    el.toastContainer = document.getElementById('toastContainer');
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Could not save state:', e);
    }
  }

  function escapeHtml(str) {
    return String(str)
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
    }, 2200);
  }

  function getProfileById(id) {
    return PROFILES.find((p) => p.id === id) || null;
  }

  function getInitial(name) {
    return (name || 'R').trim().charAt(0).toUpperCase();
  }

  function getBudgetLabel(val) {
    if (Number(val) >= 15000) return '不限 ($15,000+)';
    return `$${Number(val).toLocaleString()} 以下`;
  }

  function formatTimeNow() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  /* ============================================================
     QUIZ LOGIC
     ============================================================ */
  function openQuiz(startStep) {
    quizStepIndex = typeof startStep === 'number' ? startStep : 0;
    draftPrefs = deepClone(state.userPrefs);
    renderQuizStep();
    el.quizModal.classList.remove('hidden');
  }

  function closeQuiz(markDone) {
    if (markDone) {
      state.userPrefs = deepClone(draftPrefs);
      state.quizCompleted = true;
      saveState();
      refreshAll();
    } else if (!state.quizCompleted) {
      state.quizCompleted = true;
      saveState();
      refreshAll();
    }
    el.quizModal.classList.add('hidden');
  }

  function renderQuizStep() {
    const q = QUIZ_QUESTIONS[quizStepIndex];
    const total = QUIZ_QUESTIONS.length;
    el.quizStepCounter.textContent = `${quizStepIndex + 1} / ${total}`;
    el.quizProgressFill.style.width = `${((quizStepIndex + 1) / total) * 100}%`;
    el.quizPrevBtn.classList.toggle('hidden', quizStepIndex === 0);
    el.quizNextBtn.textContent = quizStepIndex === total - 1 ? '完成並開始配對 ✨' : '下一步';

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
            <span class="quiz-option-icon">${opt.icon}</span>
            <span class="quiz-option-text">
              <strong>${escapeHtml(opt.label)}</strong>
              <span>${escapeHtml(opt.desc)}</span>
            </span>
          </button>
        `;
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
    } else if (q.type === 'compound_final') {
      html += '<div class="quiz-subblock"><span class="quiz-subblock-label">租屋狀態偏好</span><div class="quiz-options-list">';
      q.statusOptions.forEach((opt) => {
        const selected = draftPrefs.status === opt.value ? 'selected' : '';
        html += `
          <button type="button" class="quiz-option-card ${selected}" data-quiz-status="${opt.value}">
            <span class="quiz-option-icon">${opt.icon}</span>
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

      html += '<div class="quiz-subblock"><span class="quiz-subblock-label">重視的生活底線（可複選）</span><div class="chip-select-row">';
      q.mustTags.forEach((tag) => {
        const selected = (draftPrefs.mustTags || []).includes(tag) ? 'selected' : '';
        html += `<button type="button" class="select-chip ${selected}" data-quiz-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
      });
      html += '</div></div>';
    }

    el.quizBody.innerHTML = html;
  }

  function handleQuizClick(e) {
    const singleBtn = e.target.closest('[data-quiz-single]');
    if (singleBtn) {
      const key = singleBtn.getAttribute('data-quiz-single');
      const val = singleBtn.getAttribute('data-value');
      draftPrefs[key] = val;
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

    const tagBtn = e.target.closest('[data-quiz-tag]');
    if (tagBtn) {
      const tag = tagBtn.getAttribute('data-quiz-tag');
      const list = draftPrefs.mustTags || [];
      const idx = list.indexOf(tag);
      if (idx >= 0) list.splice(idx, 1);
      else list.push(tag);
      draftPrefs.mustTags = list;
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

    const statusText = profile.status === 'has_room' ? '🔑 已有房徵室友' : '🗺️ 想一起找房';
    const statusClass = profile.status === 'has_room' ? 'has-room' : 'looking';
    const budgetText = `$${profile.budgetMin.toLocaleString()}–$${profile.budgetMax.toLocaleString()}`;

    const highlightsHtml = match.highlights
      .map((h) => `<span class="highlight-chip">✓ ${escapeHtml(h)}</span>`)
      .join('');

    const barsHtml = match.breakdown.slice(0, 4).map((b) => `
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

    const rulesHtml = profile.houseRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('');
    const roomBulletsHtml = profile.roomInfo.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('');

    return `
      <article class="roomie-card ${layerClass}" data-id="${profile.id}" data-slide="0" style="${isTop ? 'z-index:5;' : layerIndex === 1 ? 'z-index:4;' : 'z-index:3;'}">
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
          ${profile.verified ? '<div class="verified-pill">✓ 學生認證</div>' : ''}
        </div>

        <div class="swipe-stamp like">想合租</div>
        <div class="swipe-stamp nope">先略過</div>
        <div class="swipe-stamp super">★ 超合拍</div>

        <!-- Slide 1: Portrait Hero -->
        <div class="card-slide active" data-slide-index="0">
          <div class="slide-photo-bg" style="background:${profile.fallbackGradient}">
            <div class="photo-fallback-initials">${escapeHtml(getInitial(profile.name))}</div>
            <img src="${escapeHtml(profile.photo)}" alt="${escapeHtml(profile.name)} 的生活照" loading="eager" style="object-position:${escapeHtml(profile.photoPosition || 'center 20%')}" onload="if(this.previousElementSibling) this.previousElementSibling.style.display='none'" onerror="this.style.display='none'" />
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
              <button class="info-circle-btn" type="button" data-action="open-detail" data-id="${profile.id}" aria-label="查看完整室友資料">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              </button>
            </div>
            <p class="card-tagline">${escapeHtml(profile.tagline)}</p>
            <div class="card-highlights-row">${highlightsHtml}</div>
          </div>
        </div>

        <!-- Slide 2: Lifestyle Compatibility -->
        <div class="card-slide" data-slide-index="1">
          <div class="card-studio-slide">
            <div>
              <div class="slide-section-eyebrow">生活習慣合拍分析</div>
              <h3 class="slide-heading">${escapeHtml(profile.name)} × 你的生活節奏</h3>
              <div class="compat-bars-list">${barsHtml}</div>
              <div class="rules-box">
                <h4>📝 ${escapeHtml(profile.name)} 的合租小公約</h4>
                <ol class="rules-list">${rulesHtml}</ol>
              </div>
            </div>
            <div class="slide-hint-footer">
              <span>← 點左側回照片</span>
              <span>點右側看房源情報 →</span>
            </div>
          </div>
        </div>

        <!-- Slide 3: Housing & Bio -->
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
                <p class="housing-commute">🚇 ${escapeHtml(profile.roomInfo.commute)}</p>
                <ul class="housing-bullets">${roomBulletsHtml}</ul>
              </div>
              <div class="bio-card-box">
                <h4>💬 自我介紹</h4>
                <p>${escapeHtml(profile.bio)}</p>
              </div>
            </div>
            <div class="slide-hint-footer">
              <span>← 點左側回作息分析</span>
              <button type="button" class="ghost-mini-btn" data-action="open-detail" data-id="${profile.id}">看完整對比 ↗</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderDeck() {
    currentDeck = filterAndSortProfiles(PROFILES, state.userPrefs, state.filters, state.swiped);
    el.deckRemainingCount.textContent = `剩餘 ${currentDeck.length} 位`;
    el.btnRewind.disabled = state.history.length === 0;

    const hasCards = currentDeck.length > 0;
    el.emptyDeckCard.classList.toggle('hidden', hasCards);
    el.btnNope.disabled = !hasCards;
    el.btnLike.disabled = !hasCards;
    el.btnSuperLike.disabled = !hasCards;

    if (!hasCards) {
      el.cardStack.innerHTML = '';
      return;
    }

    const visibleSlice = currentDeck.slice(0, 3);
    el.cardStack.innerHTML = visibleSlice
      .map((item, idx) => buildCardHtml(item, idx))
      .reverse()
      .join('');

    const topCard = el.cardStack.querySelector('.roomie-card.is-top');
    if (topCard) {
      attachCardPointerHandlers(topCard);
    }
  }

  function switchCardSlide(cardEl, delta) {
    const current = Number(cardEl.getAttribute('data-slide') || '0');
    const next = Math.max(0, Math.min(2, current + delta));
    if (next === current) return;

    cardEl.setAttribute('data-slide', String(next));
    cardEl.querySelectorAll('.card-slide').forEach((s, idx) => {
      s.classList.toggle('active', idx === next);
    });
    cardEl.querySelectorAll('.slide-bar').forEach((b, idx) => {
      b.classList.toggle('active', idx === next);
    });
  }

  /* ============================================================
     POINTER SWIPE PHYSICS
     ============================================================ */
  function attachCardPointerHandlers(cardEl) {
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let currentY = 0;
    let isPointerDown = false;
    let hasDragged = false;

    const likeStamp = cardEl.querySelector('.swipe-stamp.like');
    const nopeStamp = cardEl.querySelector('.swipe-stamp.nope');
    const superStamp = cardEl.querySelector('.swipe-stamp.super');

    cardEl.addEventListener('pointerdown', (e) => {
      if (isAnimatingSwipe) return;
      if (e.target.closest('button')) return;
      isPointerDown = true;
      hasDragged = false;
      startX = e.clientX;
      startY = e.clientY;
      currentX = 0;
      currentY = 0;
      cardEl.setPointerCapture(e.pointerId);
    });

    cardEl.addEventListener('pointermove', (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!hasDragged && Math.hypot(dx, dy) > 9) {
        hasDragged = true;
        cardEl.classList.add('is-dragging');
      }

      if (!hasDragged) return;

      currentX = dx;
      currentY = dy;
      const rotate = dx * 0.055;
      cardEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rotate}deg)`;

      const likeOpacity = Math.max(0, Math.min(1, (dx - 24) / 95));
      const nopeOpacity = Math.max(0, Math.min(1, (-dx - 24) / 95));
      const superOpacity = (dy < -30 && Math.abs(dx) < 85)
        ? Math.max(0, Math.min(1, (-dy - 30) / 85))
        : 0;

      if (likeStamp) likeStamp.style.opacity = String(likeOpacity);
      if (nopeStamp) nopeStamp.style.opacity = String(nopeOpacity);
      if (superStamp) superStamp.style.opacity = String(superOpacity);
    });

    function finishPointer(e) {
      if (!isPointerDown) return;
      isPointerDown = false;
      cardEl.classList.remove('is-dragging');
      if (cardEl.hasPointerCapture(e.pointerId)) {
        cardEl.releasePointerCapture(e.pointerId);
      }

      if (!hasDragged) {
        const rect = cardEl.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        if (relX < 0.35) switchCardSlide(cardEl, -1);
        else switchCardSlide(cardEl, 1);
        return;
      }

      if (currentX > 105) {
        commitSwipe('like');
      } else if (currentX < -105) {
        commitSwipe('nope');
      } else if (currentY < -105 && Math.abs(currentX) < 95) {
        commitSwipe('superlike');
      } else {
        cardEl.style.transform = '';
        if (likeStamp) likeStamp.style.opacity = '0';
        if (nopeStamp) nopeStamp.style.opacity = '0';
        if (superStamp) superStamp.style.opacity = '0';
      }
    }

    cardEl.addEventListener('pointerup', finishPointer);
    cardEl.addEventListener('pointercancel', finishPointer);
  }

  function commitSwipe(action) {
    if (isAnimatingSwipe || currentDeck.length === 0) return;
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

    setTimeout(() => {
      state.swiped[profile.id] = action;
      const didMatch = (action === 'like' && profile.likesYou) || action === 'superlike';
      state.history.push({ id: profile.id, action, didMatch });

      if (didMatch && !state.matches.includes(profile.id)) {
        state.matches.unshift(profile.id);
        state.unread[profile.id] = true;
        if (!state.messages[profile.id]) {
          state.messages[profile.id] = [];
        }
      }

      saveState();
      isAnimatingSwipe = false;
      renderDeck();
      renderSidebar();

      if (didMatch) {
        openMatchModal(profile, matchInfo);
      } else if (action === 'like') {
        showToast(`已送出喜歡給 ${profile.name}，等待對方回應 💌`);
      }
    }, 300);
  }

  function handleRewind() {
    if (isAnimatingSwipe || state.history.length === 0) return;
    const last = state.history.pop();
    delete state.swiped[last.id];

    if (last.didMatch) {
      state.matches = state.matches.filter((mId) => mId !== last.id);
      delete state.unread[last.id];
      if (state.activeChatId === last.id) {
        state.activeChatId = null;
      }
    }

    saveState();
    renderDeck();
    renderSidebar();

    const newTop = el.cardStack.querySelector('.roomie-card.is-top');
    if (newTop) newTop.classList.add('is-entering');
    showToast('已反悔上一步，卡片已回到最上方 ↺');
  }

  /* ============================================================
     FILTER BAR & FILTER MODAL
     ============================================================ */
  function renderActiveFilterPills() {
    const f = state.filters;
    const sortMap = {
      match: '✨ 合拍度排序',
      has_room: '🔑 有房優先',
      budget_asc: '💰 預算由低到高'
    };

    const pills = [];
    pills.push(`<span class="active-pill accent">${sortMap[f.sortBy] || sortMap.match}</span>`);
    if (f.area && f.area !== 'all') pills.push(`<span class="active-pill">📍 ${escapeHtml(f.area)}</span>`);
    if (Number(f.maxBudget) < 15000) pills.push(`<span class="active-pill">💵 ≤ $${Number(f.maxBudget).toLocaleString()}</span>`);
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
    const areas = ['all', '公館／台大', '古亭／師大', '木柵／政大', '大安／科技大樓', '永和／景美', '信義／北醫'];
    el.filterAreaChips.innerHTML = areas.map((a) => {
      const label = a === 'all' ? '全部學區' : a;
      const sel = draftFilters.area === a ? 'selected' : '';
      return `<button type="button" class="select-chip ${sel}" data-filter-area="${escapeHtml(a)}">${escapeHtml(label)}</button>`;
    }).join('');

    document.querySelectorAll('[data-filter-sort]').forEach((btn) => {
      btn.classList.toggle('selected', btn.getAttribute('data-filter-sort') === draftFilters.sortBy);
    });
    document.querySelectorAll('[data-filter-status]').forEach((btn) => {
      btn.classList.toggle('selected', btn.getAttribute('data-filter-status') === draftFilters.status);
    });
    document.querySelectorAll('[data-filter-gender]').forEach((btn) => {
      btn.classList.toggle('selected', btn.getAttribute('data-filter-gender') === draftFilters.gender);
    });

    el.filterBudgetRange.value = String(draftFilters.maxBudget);
    el.filterBudgetVal.textContent = getBudgetLabel(draftFilters.maxBudget);
    el.filterMinScoreRange.value = String(draftFilters.minScore);
    el.filterMinScoreVal.textContent = Number(draftFilters.minScore) <= 45 ? '不限 (45%+)' : `${draftFilters.minScore}% 以上`;
  }

  /* ============================================================
     PROFILE DETAIL MODAL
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

    const tagsHtml = profile.tags.map((t) => `<span class="summary-tag">#${escapeHtml(t)}</span>`).join('');
    const rulesHtml = profile.houseRules.map((r) => `<li>${escapeHtml(r)}</li>`).join('');
    const roomBulletsHtml = profile.roomInfo.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('');

    el.detailContent.innerHTML = `
      <div class="detail-hero" style="background:${profile.fallbackGradient}">
        <img src="${escapeHtml(profile.photo)}" alt="${escapeHtml(profile.name)}" style="object-position:${escapeHtml(profile.photoPosition || 'center 20%')}" onerror="this.style.display='none'" />
        <div class="detail-hero-overlay">
          <div class="card-status-row">
            <span class="compat-pill"><span>合拍指數</span><span class="score-num">${match.score}%</span></span>
            <span class="status-badge ${profile.status === 'has_room' ? 'has-room' : 'looking'}">
              ${profile.status === 'has_room' ? '🔑 已有房徵室友' : '🗺️ 想一起找房'}
            </span>
          </div>
          <h2 id="detailName" class="card-name">${escapeHtml(profile.name)}<span class="age">${profile.age}</span></h2>
          <p class="card-school" style="margin-bottom:0">${escapeHtml(profile.school)} · ${escapeHtml(profile.major)} ｜ ${escapeHtml(profile.area)}</p>
        </div>
      </div>

      <div class="detail-body">
        <div class="detail-section">
          <h4>💬 關於 ${escapeHtml(profile.name)}</h4>
          <p class="detail-bio">${escapeHtml(profile.bio)}</p>
        </div>

        <div class="detail-section">
          <h4>🔍 六大生活維度對比（你 vs 對方）</h4>
          <div class="compare-grid">${compareHtml}</div>
        </div>

        <div class="detail-section">
          <h4>🏠 ${profile.status === 'has_room' ? '現有房源條件' : '理想合租目標'}</h4>
          <div class="housing-hero-box" style="margin-bottom:0">
            <h4 class="housing-title">${escapeHtml(profile.roomInfo.title)}</h4>
            <div class="housing-rent-row">
              <span class="housing-rent">${escapeHtml(profile.roomInfo.rent)}</span>
              <span class="housing-movein">${escapeHtml(profile.moveInDate)}</span>
            </div>
            <p class="housing-commute">🚇 ${escapeHtml(profile.roomInfo.commute)}</p>
            <ul class="housing-bullets">${roomBulletsHtml}</ul>
            <p class="housing-commute" style="margin:8px 0 0">💡 ${escapeHtml(profile.roomInfo.utilitiesSplit)}</p>
          </div>
        </div>

        <div class="detail-section">
          <h4>📝 合租生活公約</h4>
          <ol class="rules-list" style="color:var(--text-secondary)">${rulesHtml}</ol>
        </div>

        <div class="detail-section">
          <h4>🏷️ 個人關鍵字</h4>
          <div class="profile-summary-tags">${tagsHtml}</div>
        </div>
      </div>
    `;

    const alreadySwiped = Boolean(state.swiped[profileId]) || Boolean(hideActions);
    el.detailActionBar.classList.toggle('hidden', alreadySwiped);
    el.detailModal.classList.remove('hidden');
  }

  /* ============================================================
     MATCH CELEBRATION MODAL
     ============================================================ */
  function openMatchModal(profile, matchInfo) {
    activeMatchId = profile.id;
    el.matchSubtext.textContent = `你和 ${profile.name}（${profile.school}）彼此都覺得對方是不錯的室友人選！`;
    if (state.userProfile.avatar && profile.id !== 'p_ray') {
      el.matchUserAvatarCircle.innerHTML = `<img src="${escapeHtml(state.userProfile.avatar)}" alt="${escapeHtml(state.userProfile.name)}" style="object-position:center 15%" />`;
    } else {
      el.matchUserAvatarCircle.innerHTML = `<span id="matchUserInitial">${escapeHtml(profile.id === 'p_ray' ? '你' : getInitial(state.userProfile.name))}</span>`;
    }
    el.matchScorePercent.textContent = `${matchInfo.score}%`;
    el.matchPeerImg.src = profile.photo;
    el.matchPeerImg.alt = profile.name;
    el.matchPeerImg.style.objectPosition = profile.photoPosition || 'center 20%';
    el.matchHighlights.innerHTML = matchInfo.highlights
      .map((h) => `<span class="highlight-chip">✓ ${escapeHtml(h)}</span>`)
      .join('');
    el.matchQuickInput.value = '';
    el.matchQuickInput.placeholder = profile.icebreakers[0] || '打個招呼開始聊租屋吧...';
    el.matchModal.classList.remove('hidden');
  }

  function openLauncher() {
    el.launcherUserName.textContent = state.userProfile.name;
    el.launcherUserMeta.textContent = `${state.userProfile.school} · ${state.userProfile.major}（已加入展示名單與個人檔案）`;
    if (state.userProfile.avatar) {
      el.launcherUserImg.src = state.userProfile.avatar;
      el.launcherUserImg.style.display = 'block';
    }
    el.demoLauncher.classList.remove('hidden');
  }

  function closeLauncher() {
    el.demoLauncher.classList.add('hidden');
  }

  /* ============================================================
     SIDEBAR, MATCHES & INTERACTIVE CHAT
     ============================================================ */
  function renderSidebar() {
    if (state.userProfile.avatar) {
      el.sidebarAvatarWrap.innerHTML = `<img src="${escapeHtml(state.userProfile.avatar)}" alt="${escapeHtml(state.userProfile.name)}" />`;
    } else {
      el.sidebarAvatarWrap.textContent = getInitial(state.userProfile.name);
    }
    el.sidebarUserName.textContent = state.userProfile.name;

    const matchCount = state.matches.length;
    const unreadCount = Object.keys(state.unread).filter((id) => state.unread[id] && state.matches.includes(id)).length;
    el.matchesCountBadge.textContent = String(matchCount);
    el.chatsCountBadge.textContent = String(matchCount);
    el.mobileUnreadDot.textContent = String(unreadCount || matchCount);
    el.mobileUnreadDot.classList.toggle('hidden', matchCount === 0);

    el.matchesEmptyState.classList.toggle('hidden', matchCount > 0);
    el.chatsEmptyState.classList.toggle('hidden', matchCount > 0);

    el.matchesGrid.innerHTML = state.matches.map((id) => {
      const p = getProfileById(id);
      if (!p) return '';
      const m = computeMatch(state.userPrefs, p);
      const isUnread = state.unread[id];
      return `
        <button type="button" class="match-tile" data-open-chat="${p.id}" style="background:${p.fallbackGradient}">
          <img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" onerror="this.style.display='none'" />
          <div class="match-tile-scrim">
            <div class="match-tile-top">
              <span class="match-tile-score">${m.score}% 合拍</span>
              ${isUnread ? '<span class="match-tile-new" title="新配對"></span>' : ''}
            </div>
            <div class="match-tile-bottom">
              <span class="match-tile-name">${escapeHtml(p.name)}</span>
              <span class="match-tile-sub">${escapeHtml(p.area)} · $${p.budgetMin.toLocaleString()}+</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    el.chatsList.innerHTML = state.matches.map((id) => {
      const p = getProfileById(id);
      if (!p) return '';
      const m = computeMatch(state.userPrefs, p);
      const msgs = state.messages[id] || [];
      const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
      const preview = lastMsg
        ? (lastMsg.type === 'invite' ? '📅 已傳送約看房／聊聊邀請' : lastMsg.text)
        : '配對成功！點擊開始破冰聊天 ✨';
      return `
        <button type="button" class="chat-row" data-open-chat="${p.id}">
          <img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" onerror="this.style.display='none'" />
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

    if (state.activeChatId && state.matches.includes(state.activeChatId)) {
      renderActiveChat();
    } else {
      el.activeChatView.classList.add('hidden');
    }
  }

  function openChatWith(profileId) {
    const p = getProfileById(profileId);
    if (!p) return;
    state.activeChatId = profileId;
    delete state.unread[profileId];
    saveState();
    if (window.innerWidth < 860) {
      setMobileTab('matches');
    }
    renderSidebar();
    renderActiveChat();
    el.chatInput.focus();
  }

  function renderActiveChat() {
    const p = getProfileById(state.activeChatId);
    if (!p) {
      el.activeChatView.classList.add('hidden');
      return;
    }

    const match = computeMatch(state.userPrefs, p);
    el.activeChatView.classList.remove('hidden');
    el.chatPeerAvatar.src = p.photo;
    el.chatPeerAvatar.alt = p.name;
    el.chatPeerName.textContent = p.name;
    el.chatPeerScore.textContent = `${match.score}% 合拍`;
    el.chatPeerSub.textContent = `${p.school} · ${p.area}`;

    const msgs = state.messages[p.id] || [];
    let html = `
      <div class="chat-system-banner">
        🎉 你與 ${escapeHtml(p.name)} 合拍度高達 ${match.score}%（${escapeHtml(match.highlights.join(' · ') || '生活習慣相近')}）
      </div>
    `;

    msgs.forEach((m) => {
      if (m.type === 'invite') {
        html += `
          <div class="msg-row ${m.sender}">
            <div class="msg-invite-card">
              <div class="msg-invite-title">📅 約看房／喝咖啡聊聊室友細節</div>
              <div class="msg-invite-desc">我想邀請你約這週空檔一起看房，或先在公館／學校附近喝杯咖啡確認生活公約！</div>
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

    const askedTexts = new Set(
      msgs.filter((m) => m.sender === 'me' && m.type !== 'invite').map((m) => (m.text || '').trim())
    );
    el.chatIcebreakers.innerHTML = p.icebreakers
      .map((txt) => {
        const usedClass = askedTexts.has(txt.trim()) ? ' used' : '';
        return `<button type="button" class="icebreaker-chip${usedClass}" data-icebreaker="${escapeHtml(txt)}">${escapeHtml(txt)}</button>`;
      })
      .join('');
  }

  function pickPersonaReply(profile, userText) {
    const raw = (userText || '').trim();
    const icebreakers = Array.isArray(profile.icebreakers) ? profile.icebreakers : [];
    const icebreakerReplies = Array.isArray(profile.icebreakerReplies) ? profile.icebreakerReplies : [];
    const exactIdx = icebreakers.findIndex((q) => q.trim() === raw);
    if (exactIdx !== -1 && icebreakerReplies[exactIdx]) {
      return icebreakerReplies[exactIdx];
    }

    const t = raw.toLowerCase();
    const bank = profile.replyBank || {};
    if (/房|看|照|巷|電梯|幾樓|空間|房間|坪|採光|陽台/.test(t) && bank.room) return bank.room;
    if (/錢|租|預算|電費|台電|水電|管理費|補助/.test(t) && bank.budget) return bank.budget;
    if (/睡|作息|晚|早|幾點|吵|安靜/.test(t) && bank.sleep) return bank.sleep;
    if (/貓|狗|寵物|毛/.test(t) && bank.pet) return bank.pet;
    if (/煮|廚|開伙|吃|料理/.test(t) && bank.cook) return bank.cook;
    if (/咖啡|喝/.test(t) && bank.coffee) return bank.coffee;
    if (/電影|片|吉他/.test(t) && bank.movie) return bank.movie;

    const msgs = state.messages[profile.id] || [];
    const lastPeerMsg = [...msgs].reverse().find((m) => m.sender === 'peer');
    const lastPeerText = lastPeerMsg ? lastPeerMsg.text : '';
    const pool = [bank.default, ...(Array.isArray(bank.defaults) ? bank.defaults : [])].filter(Boolean);
    const freshChoices = pool.filter((reply) => reply !== lastPeerText);
    if (freshChoices.length > 0) {
      return freshChoices[msgs.length % freshChoices.length];
    }
    return bank.default || '嗨！我目前也在找作息與整潔度合拍的室友，我們可以約時間詳細聊聊看房計畫～';
  }

  function sendChatMessage(profileId, text, type) {
    const p = getProfileById(profileId);
    if (!p) return;
    if (!state.messages[profileId]) state.messages[profileId] = [];

    const msgObj = {
      sender: 'me',
      type: type || 'text',
      text: text,
      time: formatTimeNow()
    };
    state.messages[profileId].push(msgObj);
    saveState();

    if (state.activeChatId === profileId) {
      renderActiveChat();
      const typing = document.createElement('div');
      typing.className = 'typing-indicator';
      typing.textContent = `${p.name} 正在輸入...`;
      el.chatMessages.appendChild(typing);
      el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
    }

    setTimeout(() => {
      const replyText = type === 'invite'
        ? (p.inviteReply || `好呀！我很樂意約看房或先見面聊聊彼此的生活習慣～這週五傍晚或週末下午你方便嗎？`)
        : pickPersonaReply(p, text);
      state.messages[profileId].push({
        sender: 'peer',
        type: 'text',
        text: replyText,
        time: formatTimeNow()
      });
      saveState();
      if (state.activeChatId === profileId) {
        renderActiveChat();
      } else {
        renderSidebar();
      }
    }, 750);
  }

  /* ============================================================
     MY PROFILE EDITOR (MODAL & MOBILE VIEW)
     ============================================================ */
  function buildProfileEditorHtml(prefix) {
    const u = state.userProfile;
    const p = state.userPrefs;
    const summaryTags = [
      `作息：${(LABELS.sleep && LABELS.sleep[p.sleep]) || ''}`,
      `整潔：${(LABELS.cleanliness && LABELS.cleanliness[p.cleanliness]) || ''}`,
      `訪客：${(LABELS.social && LABELS.social[p.social]) || ''}`,
      `預算：${(LABELS.budget && LABELS.budget[p.budgetTier]) || ''}`,
      `學區：${(p.areas || []).join('、') || '不限'}`
    ];

    return `
      <div class="profile-header-card">
        <div class="profile-header-avatar">
          ${u.avatar ? `<img src="${escapeHtml(u.avatar)}" alt="${escapeHtml(u.name)}" />` : escapeHtml(getInitial(u.name))}
        </div>
        <div>
          <strong style="font-size:16px;display:block;">${escapeHtml(u.name)}</strong>
          <span style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(u.school)} · ${escapeHtml(u.major)}</span>
        </div>
      </div>

      <div class="profile-summary-box">
        <h4>✨ 我的室友配對條件</h4>
        <div class="profile-summary-tags">
          ${summaryTags.map((t) => `<span class="summary-tag">${escapeHtml(t)}</span>`).join('')}
        </div>
        <div style="margin-top:12px;">
          <button type="button" class="pill-btn-outline sm" data-action="retake-quiz">重新填寫 6 題合拍測驗</button>
        </div>
      </div>

      <form id="${prefix}ProfileForm" style="display:flex;flex-direction:column;gap:12px;margin-top:14px;">
        <div class="profile-form-field">
          <label for="${prefix}NameInput">顯示暱稱</label>
          <input id="${prefix}NameInput" type="text" value="${escapeHtml(u.name)}" maxlength="30" required />
        </div>
        <div class="profile-form-field">
          <label for="${prefix}SchoolInput">學校</label>
          <input id="${prefix}SchoolInput" type="text" value="${escapeHtml(u.school)}" maxlength="30" required />
        </div>
        <div class="profile-form-field">
          <label for="${prefix}MajorInput">系級</label>
          <input id="${prefix}MajorInput" type="text" value="${escapeHtml(u.major)}" maxlength="40" required />
        </div>
        <div class="profile-form-field">
          <label for="${prefix}BioInput">自我介紹</label>
          <textarea id="${prefix}BioInput" rows="3" maxlength="200">${escapeHtml(u.bio)}</textarea>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px;">
          <button type="button" class="pill-btn-outline danger sm" data-action="reset-demo">重置示範資料</button>
          <button type="submit" class="pill-btn-primary">儲存個人資料</button>
        </div>
      </form>
    `;
  }

  function renderProfileContainers() {
    el.myProfileModalBody.innerHTML = buildProfileEditorHtml('modal');
    el.mobileProfileView.innerHTML = `
      <div class="modal-card" style="padding:20px;box-shadow:var(--shadow-soft);">
        <h3 style="margin:0 0 14px;font-size:18px;font-weight:800;">我的室友檔案</h3>
        ${buildProfileEditorHtml('mobile')}
      </div>
    `;
  }

  function handleProfileFormSubmit(prefix) {
    const nameEl = document.getElementById(`${prefix}NameInput`);
    const schoolEl = document.getElementById(`${prefix}SchoolInput`);
    const majorEl = document.getElementById(`${prefix}MajorInput`);
    const bioEl = document.getElementById(`${prefix}BioInput`);
    if (!nameEl) return;

    state.userProfile.name = nameEl.value.trim() || DEFAULT_USER_PROFILE.name;
    state.userProfile.school = schoolEl.value.trim() || DEFAULT_USER_PROFILE.school;
    state.userProfile.major = majorEl.value.trim() || DEFAULT_USER_PROFILE.major;
    state.userProfile.bio = bioEl.value.trim();
    saveState();
    refreshAll();
    el.myProfileModal.classList.add('hidden');
    showToast('已更新個人室友檔案 ✓');
  }

  function resetAllDemoData() {
    localStorage.removeItem(STORAGE_KEY);
    state = loadState();
    refreshAll();
    el.myProfileModal.classList.add('hidden');
    openQuiz(0);
    showToast('已重置所有配對與測驗示範資料');
  }

  /* ============================================================
     NAVIGATION & EVENTS
     ============================================================ */
  function setMobileTab(tab) {
    mobileTab = tab;
    el.appShell.classList.remove('mobile-tab-discover', 'mobile-tab-matches', 'mobile-tab-profile');
    el.appShell.classList.add(`mobile-tab-${tab}`);
    document.querySelectorAll('.bottom-nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-mobile-tab') === tab);
    });
  }

  function refreshAll() {
    renderActiveFilterPills();
    renderDeck();
    renderSidebar();
    renderProfileContainers();
  }

  function bindEvents() {
    // Action Dock
    el.btnNope.addEventListener('click', () => commitSwipe('nope'));
    el.btnLike.addEventListener('click', () => commitSwipe('like'));
    el.btnSuperLike.addEventListener('click', () => commitSwipe('superlike'));
    el.btnRewind.addEventListener('click', handleRewind);
    el.btnBoostInfo.addEventListener('click', openFilterModal);

    // Filter triggers
    document.getElementById('openFilterBtn').addEventListener('click', openFilterModal);
    document.getElementById('mobileFilterBtn').addEventListener('click', openFilterModal);
    document.getElementById('closeFilterBtn').addEventListener('click', () => el.filterModal.classList.add('hidden'));
    document.getElementById('resetFiltersDeckBtn').addEventListener('click', () => {
      state.filters = deepClone(DEFAULT_FILTERS);
      saveState();
      refreshAll();
      showToast('已重設篩選條件');
    });
    document.getElementById('reloadDeckBtn').addEventListener('click', () => {
      state.swiped = {};
      state.history = [];
      saveState();
      refreshAll();
      showToast('已重新載入全部推薦室友 ✨');
    });

    // Filter modal interactions
    el.filterModal.addEventListener('click', (e) => {
      const sortBtn = e.target.closest('[data-filter-sort]');
      if (sortBtn) {
        draftFilters.sortBy = sortBtn.getAttribute('data-filter-sort');
        syncFilterModalUI();
        return;
      }
      const areaBtn = e.target.closest('[data-filter-area]');
      if (areaBtn) {
        draftFilters.area = areaBtn.getAttribute('data-filter-area');
        syncFilterModalUI();
        return;
      }
      const statusBtn = e.target.closest('[data-filter-status]');
      if (statusBtn) {
        draftFilters.status = statusBtn.getAttribute('data-filter-status');
        syncFilterModalUI();
        return;
      }
      const genderBtn = e.target.closest('[data-filter-gender]');
      if (genderBtn) {
        draftFilters.gender = genderBtn.getAttribute('data-filter-gender');
        syncFilterModalUI();
      }
    });

    el.filterBudgetRange.addEventListener('input', () => {
      draftFilters.maxBudget = Number(el.filterBudgetRange.value);
      el.filterBudgetVal.textContent = getBudgetLabel(draftFilters.maxBudget);
    });

    el.filterMinScoreRange.addEventListener('input', () => {
      draftFilters.minScore = Number(el.filterMinScoreRange.value);
      el.filterMinScoreVal.textContent = draftFilters.minScore <= 45 ? '不限 (45%+)' : `${draftFilters.minScore}% 以上`;
    });

    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
      draftFilters = deepClone(DEFAULT_FILTERS);
      syncFilterModalUI();
    });

    document.getElementById('applyFiltersBtn').addEventListener('click', () => {
      state.filters = deepClone(draftFilters);
      saveState();
      el.filterModal.classList.add('hidden');
      refreshAll();
      showToast('已套用篩選條件 ✓');
    });

    // Quiz events
    el.quizBody.addEventListener('click', handleQuizClick);
    el.quizSkipBtn.addEventListener('click', () => closeQuiz(false));
    el.quizPrevBtn.addEventListener('click', () => {
      if (quizStepIndex > 0) {
        quizStepIndex -= 1;
        renderQuizStep();
      }
    });
    el.quizNextBtn.addEventListener('click', () => {
      if (quizStepIndex < QUIZ_QUESTIONS.length - 1) {
        quizStepIndex += 1;
        renderQuizStep();
      } else {
        closeQuiz(true);
        showToast('已完成 6 題生活測驗，已依合拍度排序推薦！');
      }
    });

    document.getElementById('retakeQuizSidebarBtn').addEventListener('click', () => openQuiz(0));
    document.getElementById('mobileQuizBtn').addEventListener('click', () => openQuiz(0));

    // Demo Launcher & Home triggers
    document.getElementById('launchQuizBtn').addEventListener('click', () => {
      closeLauncher();
      openQuiz(0);
    });
    document.getElementById('launchSwipeBtn').addEventListener('click', () => {
      state.quizCompleted = true;
      saveState();
      closeLauncher();
      setMobileTab('discover');
      refreshAll();
    });
    document.getElementById('launchProfileBtn').addEventListener('click', () => {
      closeLauncher();
      renderProfileContainers();
      el.myProfileModal.classList.remove('hidden');
    });
    document.getElementById('launchResetBtn').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      state = loadState();
      refreshAll();
      openLauncher();
      showToast('已重置所有配對與測驗示範紀錄');
    });
    document.getElementById('desktopHomeBtn').addEventListener('click', openLauncher);
    document.getElementById('mobileHomeBtn').addEventListener('click', openLauncher);
    document.getElementById('mobileLauncherBtn').addEventListener('click', openLauncher);
    document.getElementById('openLauncherTopBtn').addEventListener('click', openLauncher);

    // Card open detail button delegation
    el.cardStack.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="open-detail"]');
      if (btn) {
        e.stopPropagation();
        openDetailModal(btn.getAttribute('data-id'), false);
      }
    });

    // Detail modal
    el.closeDetailBtn.addEventListener('click', () => el.detailModal.classList.add('hidden'));
    el.detailNopeBtn.addEventListener('click', () => {
      el.detailModal.classList.add('hidden');
      commitSwipe('nope');
    });
    el.detailSuperBtn.addEventListener('click', () => {
      el.detailModal.classList.add('hidden');
      commitSwipe('superlike');
    });
    el.detailLikeBtn.addEventListener('click', () => {
      el.detailModal.classList.add('hidden');
      commitSwipe('like');
    });

    // Match modal
    el.matchContinueBtn.addEventListener('click', () => {
      el.matchModal.classList.add('hidden');
    });
    el.matchQuickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeMatchId) return;
      const p = getProfileById(activeMatchId);
      const val = el.matchQuickInput.value.trim() || (p && p.icebreakers[0]) || '嗨！很高興跟你配對成功～';
      el.matchModal.classList.add('hidden');
      openChatWith(activeMatchId);
      sendChatMessage(activeMatchId, val, 'text');
    });

    // Sidebar tabs & chats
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
      if (tile) {
        openChatWith(tile.getAttribute('data-open-chat'));
      }
    });

    el.chatBackBtn.addEventListener('click', () => {
      state.activeChatId = null;
      saveState();
      el.activeChatView.classList.add('hidden');
      renderSidebar();
    });

    el.chatPeerTrigger.addEventListener('click', () => {
      if (state.activeChatId) openDetailModal(state.activeChatId, true);
    });
    el.chatViewProfileBtn.addEventListener('click', () => {
      if (state.activeChatId) openDetailModal(state.activeChatId, true);
    });

    el.chatIcebreakers.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-icebreaker]');
      if (chip && state.activeChatId) {
        sendChatMessage(state.activeChatId, chip.getAttribute('data-icebreaker'), 'text');
      }
    });

    el.sendInviteCardBtn.addEventListener('click', () => {
      if (state.activeChatId) {
        sendChatMessage(state.activeChatId, '約看房邀請', 'invite');
      }
    });

    el.chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = el.chatInput.value.trim();
      if (!val || !state.activeChatId) return;
      el.chatInput.value = '';
      sendChatMessage(state.activeChatId, val, 'text');
    });

    // My Profile modal & mobile profile actions
    document.getElementById('openProfileBtn').addEventListener('click', () => {
      renderProfileContainers();
      el.myProfileModal.classList.remove('hidden');
    });
    document.getElementById('closeMyProfileBtn').addEventListener('click', () => {
      el.myProfileModal.classList.add('hidden');
    });

    document.body.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action="retake-quiz"]');
      if (actionBtn) {
        el.myProfileModal.classList.add('hidden');
        openQuiz(0);
        return;
      }
      const resetBtn = e.target.closest('[data-action="reset-demo"]');
      if (resetBtn) {
        resetAllDemoData();
      }
    });

    document.body.addEventListener('submit', (e) => {
      if (e.target.id === 'modalProfileForm') {
        e.preventDefault();
        handleProfileFormSubmit('modal');
      } else if (e.target.id === 'mobileProfileForm') {
        e.preventDefault();
        handleProfileFormSubmit('mobile');
      }
    });

    // Mobile Bottom Nav
    document.querySelectorAll('[data-mobile-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setMobileTab(btn.getAttribute('data-mobile-tab')));
    });

    document.getElementById('goSwipeFromEmptyBtn').addEventListener('click', () => setMobileTab('discover'));

    // Backdrop click-to-close for modals
    [el.detailModal, el.filterModal, el.myProfileModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    // Keyboard shortcuts on desktop
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const anyModalOpen = [el.demoLauncher, el.quizModal, el.detailModal, el.matchModal, el.filterModal, el.myProfileModal]
        .some((m) => !m.classList.contains('hidden'));
      if (anyModalOpen) {
        if (e.key === 'Escape') {
          el.demoLauncher.classList.add('hidden');
          el.detailModal.classList.add('hidden');
          el.filterModal.classList.add('hidden');
          el.myProfileModal.classList.add('hidden');
          el.matchModal.classList.add('hidden');
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        commitSwipe('nope');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        commitSwipe('like');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        commitSwipe('superlike');
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        handleRewind();
      } else if (e.key === ' ') {
        e.preventDefault();
        const topCard = el.cardStack.querySelector('.roomie-card.is-top');
        if (topCard) {
          const cur = Number(topCard.getAttribute('data-slide') || '0');
          switchCardSlide(topCard, cur === 2 ? -2 : 1);
        }
      }
    });
  }

  function init() {
    cacheElements();
    bindEvents();
    setMobileTab('discover');
    refreshAll();
    openLauncher();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
