(function (global) {
  'use strict';

  const SLEEP_MATRIX = {
    early: { early: 100, normal: 78, flexible: 74, night: 36 },
    normal: { early: 78, normal: 100, flexible: 92, night: 64 },
    night: { early: 36, normal: 64, flexible: 86, night: 100 },
    flexible: { early: 74, normal: 92, flexible: 96, night: 86 }
  };

  const CLEAN_MATRIX = {
    neat: { neat: 100, tidy: 82, chill: 42 },
    tidy: { neat: 82, tidy: 100, chill: 70 },
    chill: { neat: 42, tidy: 70, chill: 100 }
  };

  const SOCIAL_MATRIX = {
    open: { open: 100, occasional: 80, private: 44 },
    occasional: { open: 80, occasional: 100, private: 78 },
    private: { open: 44, occasional: 78, private: 100 }
  };

  const AC_MATRIX = {
    cold_24: { cold_24: 100, cool_26: 82, eco_27: 54, no_ac: 28 },
    cool_26: { cold_24: 82, cool_26: 100, eco_27: 84, no_ac: 52 },
    eco_27: { cold_24: 54, cool_26: 84, eco_27: 100, no_ac: 80 },
    no_ac: { cold_24: 28, cool_26: 52, eco_27: 80, no_ac: 100 }
  };

  const NOISE_MATRIX = {
    silent: { silent: 100, headphones: 84, lively: 38 },
    headphones: { silent: 84, headphones: 100, lively: 76 },
    lively: { silent: 38, headphones: 76, lively: 100 }
  };

  const COOK_MATRIX = {
    none: { none: 100, light: 84, frequent: 62 },
    light: { none: 84, light: 100, frequent: 86 },
    frequent: { none: 62, light: 86, frequent: 100 }
  };

  const CHORE_MATRIX = {
    split_roster: { split_roster: 100, by_usage: 82, flexible_help: 68 },
    by_usage: { split_roster: 82, by_usage: 100, flexible_help: 74 },
    flexible_help: { split_roster: 68, by_usage: 74, flexible_help: 100 }
  };

  const BUDGET_RANGES = {
    under7k: [4500, 7200],
    '7k_10k': [7000, 10200],
    '10k_13k': [9800, 13200],
    over13k: [12500, 18000]
  };

  function getLabels() {
    return (global.RoomieData && global.RoomieData.LABELS) || {};
  }

  function statusTag(val) {
    if (val >= 85) return 'great';
    if (val >= 66) return 'ok';
    return 'diff';
  }

  function computeBudgetAndAreaScore(userPrefs, profile) {
    const range = BUDGET_RANGES[userPrefs.budgetTier] || [7000, 10200];
    const uMin = range[0];
    const uMax = range[1];
    const pMin = Number(profile.budgetMin) || 7000;
    const pMax = Number(profile.budgetMax) || 10000;

    const overlapMin = Math.max(uMin, pMin);
    const overlapMax = Math.min(uMax, pMax);

    let budgetScore = 50;
    if (overlapMax >= overlapMin) {
      budgetScore = 100;
    } else {
      const gap = overlapMin - overlapMax;
      if (gap <= 1200) budgetScore = 82;
      else if (gap <= 2500) budgetScore = 64;
      else budgetScore = 44;
    }

    const userAreas = Array.isArray(userPrefs.areas) ? userPrefs.areas : [];
    const peerAreas = Array.isArray(profile.areas) ? profile.areas : [profile.area];
    const commonAreas = userAreas.filter((a) => peerAreas.includes(a));

    let areaScore = 72;
    if (userAreas.length === 0) {
      areaScore = 88;
    } else if (commonAreas.length >= 2) {
      areaScore = 100;
    } else if (commonAreas.length === 1) {
      areaScore = 92;
    } else {
      areaScore = 52;
    }

    return {
      score: Math.round(budgetScore * 0.55 + areaScore * 0.45),
      budgetScore,
      areaScore,
      commonAreas
    };
  }

  function computeLimitsScore(userPrefs, profile) {
    const uLimits = Array.isArray(userPrefs.lifestyleLimits) ? userPrefs.lifestyleLimits : [];
    const pLimits = Array.isArray(profile.prefs && profile.prefs.lifestyleLimits) ? profile.prefs.lifestyleLimits : [];
    let score = 84;
    const conflicts = [];
    const matches = [];

    const has = (arr, kw) => arr.some((s) => s.includes(kw));

    // Pet vs allergy hard conflict
    if ((has(uLimits, '我自己有養寵物') && has(pLimits, '過敏')) || (has(pLimits, '我自己有寵物') && has(uLimits, '過敏'))) {
      score -= 48;
      conflicts.push('寵物與過敏衝突');
    }
    // Smoking conflict
    if ((has(uLimits, '嚴格禁菸') && has(pLimits, '抽菸')) || (has(pLimits, '嚴格禁菸') && has(uLimits, '抽菸'))) {
      score -= 35;
      conflicts.push('抽菸習慣差異');
    }
    // Positive alignments
    if (has(uLimits, '嚴格禁菸') && has(pLimits, '嚴格禁菸')) {
      score += 12;
      matches.push('皆嚴格禁菸');
    }
    if (has(uLimits, '歡迎室友養寵物') && (has(pLimits, '歡迎室友養寵物') || has(pLimits, '我自己有養寵物'))) {
      score += 8;
      matches.push('寵物友善');
    }
    if (userPrefs.genderPref && userPrefs.genderPref !== 'any' && userPrefs.genderPref !== profile.gender) {
      score = Math.min(score, 38);
      conflicts.push('性別條件不符');
    }

    return {
      score: Math.max(25, Math.min(100, score)),
      conflicts,
      matches
    };
  }

  function computeMatch(userPrefs, profile) {
    const labels = getLabels();
    const prefs = userPrefs || {};
    const p = profile.prefs || {};

    const sleepScore = (SLEEP_MATRIX[prefs.sleep] && SLEEP_MATRIX[prefs.sleep][p.sleep]) || 76;
    const cleanScore = (CLEAN_MATRIX[prefs.cleanliness] && CLEAN_MATRIX[prefs.cleanliness][p.cleanliness]) || 76;
    const socialScore = (SOCIAL_MATRIX[prefs.social] && SOCIAL_MATRIX[prefs.social][p.social]) || 76;
    const acScore = (AC_MATRIX[prefs.acTemp] && AC_MATRIX[prefs.acTemp][p.acTemp]) || 80;
    const noiseScore = (NOISE_MATRIX[prefs.noise] && NOISE_MATRIX[prefs.noise][p.noise]) || 80;
    const cookScore = (COOK_MATRIX[prefs.cooking] && COOK_MATRIX[prefs.cooking][p.cooking]) || 82;
    const choreScore = (CHORE_MATRIX[prefs.chores] && CHORE_MATRIX[prefs.chores][p.chores]) || 80;
    const housingRes = computeBudgetAndAreaScore(prefs, profile);
    const limitRes = computeLimitsScore(prefs, profile);

    const rawScore =
      sleepScore * 0.16 +
      cleanScore * 0.14 +
      acScore * 0.14 +
      noiseScore * 0.12 +
      socialScore * 0.10 +
      cookScore * 0.08 +
      limitRes.score * 0.10 +
      choreScore * 0.06 +
      housingRes.score * 0.10;

    const score = Math.max(40, Math.min(99, Math.round(rawScore)));

    const breakdown = [
      {
        key: 'sleep',
        label: '作息同步',
        score: sleepScore,
        userText: (labels.sleep && labels.sleep[prefs.sleep]) || '正常作息',
        peerText: (labels.sleep && labels.sleep[p.sleep]) || '正常作息',
        status: statusTag(sleepScore)
      },
      {
        key: 'acTemp',
        label: '冷氣溫度',
        score: acScore,
        userText: (labels.acTemp && labels.acTemp[prefs.acTemp]) || '25–26°C',
        peerText: (labels.acTemp && labels.acTemp[p.acTemp]) || '25–26°C',
        status: statusTag(acScore)
      },
      {
        key: 'noise',
        label: '音量習慣',
        score: noiseScore,
        userText: (labels.noise && labels.noise[prefs.noise]) || '耳機輕聲',
        peerText: (labels.noise && labels.noise[p.noise]) || '耳機輕聲',
        status: statusTag(noiseScore)
      },
      {
        key: 'cleanliness',
        label: '整潔程度',
        score: cleanScore,
        userText: (labels.cleanliness && labels.cleanliness[prefs.cleanliness]) || '保持乾淨',
        peerText: (labels.cleanliness && labels.cleanliness[p.cleanliness]) || '保持乾淨',
        status: statusTag(cleanScore)
      },
      {
        key: 'social',
        label: '社交訪客',
        score: socialScore,
        userText: (labels.social && labels.social[prefs.social]) || '提前報備',
        peerText: (labels.social && labels.social[p.social]) || '提前報備',
        status: statusTag(socialScore)
      },
      {
        key: 'cooking',
        label: '開伙習慣',
        score: cookScore,
        userText: (labels.cooking && labels.cooking[prefs.cooking]) || '輕食料理',
        peerText: (labels.cooking && labels.cooking[p.cooking]) || '輕食料理',
        status: statusTag(cookScore)
      },
      {
        key: 'housing',
        label: '預算學區',
        score: housingRes.score,
        userText: (labels.budget && labels.budget[prefs.budgetTier]) || '$7k–10k',
        peerText: `$${Number(profile.budgetMin || 7000).toLocaleString()}–$${Number(profile.budgetMax || 10000).toLocaleString()}`,
        status: statusTag(housingRes.score)
      },
      {
        key: 'chores',
        label: '家務與底線',
        score: Math.round(choreScore * 0.45 + limitRes.score * 0.55),
        userText: (labels.chores && labels.chores[prefs.chores]) || '均分排班',
        peerText: (labels.chores && labels.chores[p.chores]) || '均分排班',
        status: statusTag(Math.round(choreScore * 0.45 + limitRes.score * 0.55))
      }
    ];

    const highlights = [];
    if (acScore >= 90 && labels.acTemp && labels.acTemp[p.acTemp]) {
      highlights.push(`冷氣 ${labels.acTemp[p.acTemp].split('（')[0]}`);
    }
    if (sleepScore >= 88) highlights.push('作息同步');
    if (noiseScore >= 88) highlights.push('音量合拍');
    if (cleanScore >= 82) highlights.push('整潔理念一致');
    if (housingRes.commonAreas.length > 0) highlights.push(`同看 ${housingRes.commonAreas[0]}`);
    if (profile.status === 'has_room') highlights.push('已有成屋');
    limitRes.matches.forEach((m) => highlights.push(m));

    const cautions = [...limitRes.conflicts];
    if (acScore < 55) cautions.push('冷氣溫度偏好差異大');
    if (sleepScore < 60) cautions.push('作息時間略不同');

    return {
      score,
      breakdown,
      highlights: Array.from(new Set(highlights)).slice(0, 3),
      cautions: cautions.slice(0, 2)
    };
  }

  function filterAndSortProfiles(profiles, userPrefs, filters, swipedMap) {
    const f = filters || {};
    const swiped = swipedMap || {};

    const enriched = profiles
      .filter((p) => !swiped[p.id])
      .map((p) => ({
        profile: p,
        match: computeMatch(userPrefs, p)
      }))
      .filter(({ profile, match }) => {
        if (f.area && f.area !== 'all') {
          const areas = Array.isArray(profile.areas) ? profile.areas : [profile.area];
          if (!areas.includes(f.area)) return false;
        }
        if (f.maxBudget && Number(profile.budgetMin) > Number(f.maxBudget)) {
          return false;
        }
        if (f.gender && f.gender !== 'all' && profile.gender !== f.gender) {
          return false;
        }
        if (f.status && f.status !== 'all' && profile.status !== f.status) {
          return false;
        }
        if (f.minScore && match.score < Number(f.minScore)) {
          return false;
        }
        return true;
      });

    const sortBy = f.sortBy || 'match';
    enriched.sort((a, b) => {
      if (sortBy === 'has_room') {
        if (a.profile.status !== b.profile.status) {
          return a.profile.status === 'has_room' ? -1 : 1;
        }
        return b.match.score - a.match.score;
      }
      if (sortBy === 'budget_asc') {
        if (a.profile.budgetMin !== b.profile.budgetMin) {
          return a.profile.budgetMin - b.profile.budgetMin;
        }
        return b.match.score - a.match.score;
      }
      return b.match.score - a.match.score;
    });

    return enriched;
  }

  global.RoomieMatching = {
    computeMatch,
    filterAndSortProfiles
  };
})(window);
