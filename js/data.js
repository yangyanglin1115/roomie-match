(function (global) {
  'use strict';

  const QUIZ_QUESTIONS = [
    {
      id: 'sleep',
      step: 1,
      category: '作息節奏',
      title: '你的平日睡眠作息偏向哪一種？',
      subtitle: '室友合拍度最關鍵的第一步，睡覺時間對了就成功一半！',
      type: 'single',
      options: [
        { value: 'early', icon: '🌅', label: '早睡早起派', desc: '23:00 前熄燈就寢，早上 7–8 點起床' },
        { value: 'normal', icon: '🌙', label: '規律正常派', desc: '23:30–01:00 左右睡，白天上課或工作' },
        { value: 'night', icon: '🦉', label: '夜貓創作派', desc: '01:00 後才睡，深夜最有效率但會輕手輕腳' },
        { value: 'flexible', icon: '✨', label: '彈性配合派', desc: '看課表與報告彈性調整，戴耳機不吵人' }
      ]
    },
    {
      id: 'cleanliness',
      step: 2,
      category: '生活整潔',
      title: '你對公共空間整潔度的要求是？',
      subtitle: '客廳、流理台、浴室垃圾與鞋子擺放，誠實選最真實的自己。',
      type: 'single',
      options: [
        { value: 'neat', icon: '✨', label: '整齊潔癖控', desc: '垃圾不過夜、桌面清空、每週固定輪流打掃' },
        { value: 'tidy', icon: '🧹', label: '順手乾淨派', desc: '公共區維持清爽順眼，用完廚具當天洗好' },
        { value: 'chill', icon: '🛋️', label: '隨性生活派', desc: '偶爾忙碌晚一點收沒關係，互不給壓力為主' }
      ]
    },
    {
      id: 'social',
      step: 3,
      category: '室友界線',
      title: '關於朋友來訪與室友互動距離？',
      subtitle: '先說好界線，同居才不會尷尬！',
      type: 'single',
      options: [
        { value: 'open', icon: '🍲', label: '歡迎來聚型', desc: '偶爾可以煮火鍋、看電影，客廳熱鬧很有家的感覺' },
        { value: 'occasional', icon: '💬', label: '提前報備型', desc: '平常各自安靜，帶朋友或另一半來提前說一聲就好' },
        { value: 'private', icon: '🔐', label: '純休息隱私型', desc: '宿舍是徹底充電的地方，希望不要帶外人過夜' }
      ]
    },
    {
      id: 'environment',
      step: 4,
      category: '空間體感',
      title: '冷氣溫度與室內安靜度的習慣？',
      subtitle: '台灣夏天電費跟通話音量，是合租最常討論的兩件事。',
      type: 'single',
      options: [
        { value: 'quiet_ac', icon: '❄️', label: '怕熱愛安靜', desc: '夏天 25–26°C 常開冷氣，希望房內保持安靜少通話' },
        { value: 'moderate', icon: '🎧', label: '適度彈性派', desc: '冷氣 27°C 配電扇，白天可正常講電話，深夜轉小聲' },
        { value: 'easygoing', icon: '🌿', label: '超好相處派', desc: '冷氣與音量都很好配合，戴耳機做事完全沒問題' }
      ]
    },
    {
      id: 'housing',
      step: 5,
      category: '預算與區域',
      title: '你的月租預算與想住的學區生活圈？',
      subtitle: '可先選單人分攤月租預算，再多選你有興趣的捷運／學區。',
      type: 'compound_housing',
      budgetOptions: [
        { value: 'under7k', label: '$7,000 以下', min: 4500, max: 7000 },
        { value: '7k_10k', label: '$7,000 – $10,000', min: 7000, max: 10000 },
        { value: '10k_13k', label: '$10,000 – $13,000', min: 10000, max: 13000 },
        { value: 'over13k', label: '$13,000 以上', min: 13000, max: 18000 }
      ],
      areaOptions: [
        '公館／台大',
        '古亭／師大',
        '木柵／政大',
        '大安／科技大樓',
        '永和／景美',
        '信義／北醫'
      ]
    },
    {
      id: 'dealbreakers',
      step: 6,
      category: '找房狀態與底線',
      title: '目前的找房狀態與室友條件偏好？',
      subtitle: '儲存後系統將即時為你排序最適合的真實註冊室友！',
      type: 'compound_final',
      statusOptions: [
        { value: 'either', icon: '🤝', label: '都可以（有房／一起找皆可）' },
        { value: 'has_room', icon: '🔑', label: '我已有房，想找室友分租' },
        { value: 'looking', icon: '🗺️', label: '想找人一起看房合租' }
      ],
      genderOptions: [
        { value: 'any', label: '性別不限' },
        { value: 'female', label: '限女生室友' },
        { value: 'male', label: '限男生室友' }
      ],
      mustTags: ['不抽菸', '可養寵物', '會下廚開伙', '安靜讀書派', '接受電費均分']
    }
  ];

  const LABELS = {
    sleep: {
      early: '23:00 前早睡',
      normal: '23:30–01:00 正常作息',
      night: '01:00 後夜貓',
      flexible: '彈性作息'
    },
    cleanliness: {
      neat: '潔癖整齊控',
      tidy: '公共區保持乾淨',
      chill: '隨性不拘小節'
    },
    social: {
      open: '歡迎朋友來聚',
      occasional: '帶朋友提前講',
      private: '純休息不帶外人'
    },
    environment: {
      quiet_ac: '愛安靜＋冷氣常開',
      moderate: '冷氣適中＋音量彈性',
      easygoing: '極好配合＋戴耳機'
    },
    budget: {
      under7k: '$7,000 以下',
      '7k_10k': '$7,000–$10,000',
      '10k_13k': '$10,000–$13,000',
      over13k: '$13,000 以上'
    },
    status: {
      has_room: '已有房徵室友',
      looking: '一起找房中',
      either: '彈性皆可'
    },
    gender: {
      any: '不限',
      female: '女生',
      male: '男生',
      other: '不透漏'
    }
  };

  const BUDGET_RANGE_MAP = {
    under7k: { min: 4500, max: 7000 },
    '7k_10k': { min: 7000, max: 10000 },
    '10k_13k': { min: 10000, max: 13000 },
    over13k: { min: 13000, max: 18000 }
  };

  const AREA_OPTIONS = [
    '公館／台大',
    '古亭／師大',
    '木柵／政大',
    '大安／科技大樓',
    '永和／景美',
    '信義／北醫'
  ];

  // Live multi-user mode: no hardcoded virtual roommates in the deck.
  const PROFILES = [];

  const DEFAULT_USER_PROFILE = {
    name: '新室友',
    age: 20,
    gender: 'other',
    school: '臺灣大學',
    major: '未填寫系級',
    tagline: '',
    bio: '',
    area: '公館／台大',
    areas: ['公館／台大'],
    budgetMin: 7000,
    budgetMax: 10000,
    moveInDate: '彈性入住',
    status: 'looking',
    verified: false,
    isVisible: true,
    photo: '',
    photoPosition: 'center 20%',
    roomInfo: {
      title: '目標房型：兩至三房合租',
      rent: '目標每人 $7,000 – $10,000',
      commute: '捷運沿線／學校附近皆可',
      highlights: ['歡迎先聊聊生活習慣', '可一起約週末看房'],
      utilitiesSplit: '台水台電依帳單均分'
    },
    houseRules: [
      '有生活習慣差異直接溫柔溝通',
      '公共空間用完當天順手整理',
      '帶朋友來訪提前通知一聲'
    ],
    tags: ['不抽菸'],
    avatar: '',
    avatarInitial: 'R'
  };

  const DEFAULT_USER_PREFS = {
    sleep: 'normal',
    cleanliness: 'tidy',
    social: 'occasional',
    environment: 'moderate',
    budgetTier: '7k_10k',
    areas: ['公館／台大', '古亭／師大'],
    status: 'either',
    genderPref: 'any',
    mustTags: ['不抽菸', '接受電費均分']
  };

  function buildDynamicIcebreakers(peer) {
    const area = (peer && peer.area) || '這區';
    const budget = peer && peer.budgetMin
      ? `$${Number(peer.budgetMin).toLocaleString()}–$${Number(peer.budgetMax || peer.budgetMin).toLocaleString()}`
      : '預算';
    if (peer && peer.status === 'has_room') {
      return [
        `嗨！看到你在 ${area} 有現成房源，想問房間採光跟目前空缺狀況～`,
        `你好呀！我們的作息好像蠻合的，這週方便約看看房或先聊聊細節嗎？`,
        `想問一下 ${budget} 的部分有沒有含管理費跟網路，水電是台電嗎？`
      ];
    }
    return [
      `嗨！我也正在看 ${area} 一帶的房子，你有先存好喜歡的清單嗎？`,
      `哈囉！覺得我們生活習慣蠻靠近的，預計什麼時候要起租呢？`,
      `你好～如果預算都在 ${budget} 左右，週末要不要先約聊聊找房方向？`
    ];
  }

  global.RoomieData = {
    QUIZ_QUESTIONS,
    LABELS,
    BUDGET_RANGE_MAP,
    AREA_OPTIONS,
    PROFILES,
    DEFAULT_USER_PROFILE,
    DEFAULT_USER_PREFS,
    buildDynamicIcebreakers
  };
})(window);
