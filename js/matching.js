(function (global) {
  'use strict';

  const SLEEP_MATRIX = {
    early: { early: 100, normal: 78, flexible: 72, night: 36 },
    normal: { early: 78, normal: 100, flexible: 90, night: 64 },
    night: { early: 36, normal: 64, flexible: 84, night: 100 },
    flexible: { early: 72, normal: 90, flexible: 96, night: 84 }
  };

  const CLEAN_MATRIX = {
    neat: { neat: 100, tidy: 82, chill: 42 },
    tidy: { neat: 82, tidy: 100, chill: 70 },
    chill: { neat: 42, tidy: 70, chill: 100 }
  };

  const SOCIAL_MATRIX = {
    open: { open: 100, occasional: 80, private: 45 },
    occasional: { open: 80, occasional: 100, private: 78 },
    private: { open: 45, occasional: 78, private: 100 }
  };

  const ENV_MATRIX = {
    quiet_ac: { quiet_ac: 100, moderate: 78, easygoing: 90 },
    moderate: { quiet_ac: 78, moderate: 100, easygoing: 94 },
    easygoing: { quiet_ac: 90, moderate: 94, easygoing: 100 }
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

  function computeBudgetAndAreaScore(userPrefs, profile) {
    const range = BUDGET_RANGES[userPrefs.budgetTier] || [7000, 10200];
    const uMin = range[0];
    const uMax = range[1];
    const pMin = profile.budgetMin;
    const pMax = profile.budgetMax;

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

    let areaScore = 70;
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

  function computeStatusAndDealbreakers(userPrefs, profile) {
    let score = 78;
    if (userPrefs.status === 'either' || userPrefs.status === profile.status) {
      score += 12;
    } else {
      score -= 8;
    }

    const userTags = Array.isArray(userPrefs.mustTags) ? userPrefs.mustTags : [];
    const peerTags = Array.isArray(profile.prefs && profile.prefs.mustTags) ? profile.prefs.mustTags : [];
    const matchedTags = userTags.filter((t) => peerTags.includes(t));

    if (userTags.length > 0) {
      const ratio = matchedTags.length / userTags.length;
      score = Math.round(score * 0.5 + (ratio * 100) * 0.5);
    }

    if (userPrefs.genderPref && userPrefs.genderPref !== 'any' && userPrefs.genderPref !== profile.gender) {
      score = Math.min(score, 40);
    }

    return {
      score: Math.max(35, Math.min(100, score)),
      matchedTags
    };
  }

  function statusTag(val) {
    if (val >= 86) return 'great';
    if (val >= 68) return 'ok';
    return 'diff';
  }

  function computeMatch(userPrefs, profile) {
    const labels = getLabels();
    const prefs = userPrefs || {};
    const p = profile.prefs || {};

    const sleepScore = (SLEEP_MATRIX[prefs.sleep] && SLEEP_MATRIX[prefs.sleep][p.sleep]) || 75;
    const cleanScore = (CLEAN_MATRIX[prefs.cleanliness] && CLEAN_MATRIX[prefs.cleanliness][p.cleanliness]) || 75;
    const socialScore = (SOCIAL_MATRIX[prefs.social] && SOCIAL_MATRIX[prefs.social][p.social]) || 75;
    const envScore = (ENV_MATRIX[prefs.environment] && ENV_MATRIX[prefs.environment][p.environment]) || 80;
    const housingRes = computeBudgetAndAreaScore(prefs, profile);
    const dealRes = computeStatusAndDealbreakers(prefs, profile);

    const rawScore =
      sleepScore * 0.22 +
      cleanScore * 0.20 +
      socialScore * 0.16 +
      envScore * 0.14 +
      housingRes.score * 0.18 +
      dealRes.score * 0.10;

    const score = Math.max(45, Math.min(99, Math.round(rawScore)));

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
        key: 'environment',
        label: '冷氣音量',
        score: envScore,
        userText: (labels.environment && labels.environment[prefs.environment]) || '適度彈性',
        peerText: (labels.environment && labels.environment[p.environment]) || '適度彈性',
        status: statusTag(envScore)
      },
      {
        key: 'housing',
        label: '預算學區',
        score: housingRes.score,
        userText: (labels.budget && labels.budget[prefs.budgetTier]) || '$7k–10k',
        peerText: `$${profile.budgetMin.toLocaleString()}–$${profile.budgetMax.toLocaleString()}`,
        status: statusTag(housingRes.score)
      },
      {
        key: 'dealbreakers',
        label: '條件底線',
        score: dealRes.score,
        userText: (labels.status && labels.status[prefs.status]) || '彈性皆可',
        peerText: (labels.status && labels.status[profile.status]) || '找房中',
        status: statusTag(dealRes.score)
      }
    ];

    const highlights = [];
    if (sleepScore >= 88) highlights.push('作息高度同步');
    if (cleanScore >= 82) highlights.push('整潔理念一致');
    if (housingRes.commonAreas.length > 0) highlights.push(`同看 ${housingRes.commonAreas[0]}`);
    if (housingRes.budgetScore >= 90) highlights.push('預算區間吻合');
    if (socialScore >= 88) highlights.push('訪客界線合拍');
    if (profile.status === 'has_room') highlights.push('已有成屋可入住');
    if (dealRes.matchedTags.includes('不抽菸')) highlights.push('皆不抽菸');

    const cautions = [];
    if (sleepScore < 65) {
      cautions.push(`作息略不同：對方${(labels.sleep && labels.sleep[p.sleep]) || ''}`);
    } else if (cleanScore < 65) {
      cautions.push(`整潔期待差異：對方${(labels.cleanliness && labels.cleanliness[p.cleanliness]) || ''}`);
    } else if (socialScore < 65) {
      cautions.push(`訪客偏好差異：對方${(labels.social && labels.social[p.social]) || ''}`);
    } else if (housingRes.budgetScore < 65) {
      cautions.push('預算區間稍有落差');
    }

    return {
      score,
      breakdown,
      highlights: highlights.slice(0, 3),
      cautions: cautions.slice(0, 1)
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
        if (f.maxBudget && profile.budgetMin > Number(f.maxBudget)) {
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
