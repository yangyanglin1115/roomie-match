(function (global) {
  'use strict';

  const QUIZ_QUESTIONS = [
    {
      id: 'sleep',
      step: 1,
      category: '作息節奏',
      title: '你的平日睡眠作息偏向哪一種？',
      subtitle: '室友合拍度最關鍵的第一步，睡覺時間對了就成功一半。',
      type: 'single',
      options: [
        { value: 'early', icon: 'sunrise', label: '早睡早起派', desc: '23:00 前熄燈就寢，早上 7–8 點起床' },
        { value: 'normal', icon: 'moon', label: '規律正常派', desc: '23:30–01:00 左右睡，白天上課或工作' },
        { value: 'night', icon: 'moon-star', label: '夜貓創作派', desc: '01:00 後才睡，深夜最有效率但會輕手輕腳' },
        { value: 'flexible', icon: 'clock', label: '彈性配合派', desc: '看課表與報告彈性調整，戴耳機不吵人' }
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
        { value: 'neat', icon: 'sparkles', label: '整齊潔癖控', desc: '垃圾不過夜、桌面清空、每週固定輪流打掃' },
        { value: 'tidy', icon: 'droplets', label: '順手乾淨派', desc: '公共區維持清爽順眼，用完廚具當天洗好' },
        { value: 'chill', icon: 'sofa', label: '隨性生活派', desc: '偶爾忙碌晚一點收沒關係，互不給壓力為主' }
      ]
    },
    {
      id: 'social',
      step: 3,
      category: '室友界線',
      title: '關於朋友來訪與室友互動距離？',
      subtitle: '先說好界線，同居才不會尷尬。',
      type: 'single',
      options: [
        { value: 'open', icon: 'users', label: '歡迎來聚型', desc: '偶爾可以煮火鍋、看電影，客廳熱鬧有家的感覺' },
        { value: 'occasional', icon: 'message-circle', label: '提前報備型', desc: '平常各自安靜，帶朋友或另一半來提前告知即可' },
        { value: 'private', icon: 'lock', label: '純休息隱私型', desc: '住處是徹底充電的地方，希望不要帶外人過夜' }
      ]
    },
    {
      id: 'acTemp',
      step: 4,
      category: '冷氣溫度',
      title: '夏天睡覺與在家的冷氣習慣開幾度？',
      subtitle: '冷氣溫度與電費分攤是最常見的合租差異點之一。',
      type: 'single',
      options: [
        { value: 'cold_24', icon: 'snowflake', label: '24°C 以下（超怕熱）', desc: '夏天回家幾乎常開冷氣，偏好冰涼體感' },
        { value: 'cool_26', icon: 'thermometer', label: '25–26°C（涼爽舒適）', desc: '多數人最喜歡的溫度，晚上睡覺定時或微調' },
        { value: 'eco_27', icon: 'wind', label: '27–28°C 配電扇（省電派）', desc: '搭配循環扇吹就很涼，兼顧舒適與電費' },
        { value: 'no_ac', icon: 'sun', label: '盡量不開冷氣', desc: '偏好開窗通風與電扇，只有極熱時才開冷氣' }
      ]
    },
    {
      id: 'noise',
      step: 5,
      category: '室內音量',
      title: '在家通話、追劇與讀書的音量習慣？',
      subtitle: '提前確認彼此對聲音的敏感度，避免互相干擾。',
      type: 'single',
      options: [
        { value: 'silent', icon: 'volume-x', label: '極安靜環境派', desc: '希望房內少講電話，需要完全安靜讀書或休息' },
        { value: 'headphones', icon: 'headphones', label: '耳機與輕聲通話派', desc: '白天可輕聲開會或通話，聽音樂看片習慣戴耳機' },
        { value: 'lively', icon: 'volume-2', label: '自然聊天追劇派', desc: '白天客廳開喇叭看片或聊天都沒關係，深夜轉小聲' }
      ]
    },
    {
      id: 'cooking',
      step: 6,
      category: '開伙習慣',
      title: '你的開伙與廚房使用頻率？',
      subtitle: '是否有油煙味與冰箱空間分配，先說清楚最安心。',
      type: 'single',
      options: [
        { value: 'none', icon: 'utensils', label: '外食為主不開伙', desc: '頂多泡泡麵或微波加熱，不占廚房空間' },
        { value: 'light', icon: 'coffee', label: '輕食與簡單料理', desc: '偶爾用電鍋、氣炸鍋或電磁爐煮健康餐' },
        { value: 'frequent', icon: 'flame', label: '常開火下廚', desc: '一週煮 3–5 次以上，重視廚房設備與排油煙' }
      ]
    },
    {
      id: 'lifestyleLimits',
      step: 7,
      category: '菸酒與寵物',
      title: '關於抽菸、飲酒與寵物的接受度？',
      subtitle: '可複選最符合你真實立場的條件。',
      type: 'multi_limits',
      options: [
        '嚴格禁菸（含電子菸）',
        '可接受室外或陽台抽菸',
        '歡迎室友養寵物',
        '我自己有養寵物',
        '對貓狗毛髮過敏',
        '希望室內不飲酒'
      ]
    },
    {
      id: 'chores',
      step: 8,
      category: '水電與家務',
      title: '你偏好哪一種水電與家務分工模式？',
      subtitle: '講好分工規則，住久了也能維持好感情。',
      type: 'single',
      options: [
        { value: 'split_roster', icon: 'clipboard-list', label: '帳單均分＋固定排班', desc: '水電照帳單均分，垃圾與打掃每週輪流表執行' },
        { value: 'by_usage', icon: 'calculator', label: '依度數拆帳＋各自維護', desc: '冷氣按獨立電錶分算，各人空間與廚具各自負責' },
        { value: 'flexible_help', icon: 'handshake', label: '彈性互助不計較', desc: '看到垃圾滿了順手倒，偶爾一起分攤日用品費用' }
      ]
    },
    {
      id: 'housing',
      step: 9,
      category: '預算與區域',
      title: '你的月租預算與想住的學區生活圈？',
      subtitle: '先選單人分攤月租預算，再多選你有興趣的捷運／學區。',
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
      id: 'special',
      step: 10,
      category: '租屋狀態與特殊要求',
      title: '找房狀態、性別偏好與特殊要求／雷點',
      subtitle: '填完後將同步至雲端，並即時為你排序最合拍的真實室友。',
      type: 'compound_special',
      statusOptions: [
        { value: 'either', icon: 'handshake', label: '都可以（有房／一起找皆可）' },
        { value: 'has_room', icon: 'key', label: '我已有房，想找室友分租' },
        { value: 'looking', icon: 'map', label: '想找人一起看房合租' }
      ],
      genderOptions: [
        { value: 'any', label: '性別不限' },
        { value: 'female', label: '限女生室友' },
        { value: 'male', label: '限男生室友' }
      ],
      specialTags: [
        '不要頂加',
        '要有電梯',
        '免追垃圾車',
        '可申請租補',
        '一定要對外窗',
        '淺眠怕光',
        '怕蟲需常清潔',
        '不帶異性過夜'
      ]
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
    acTemp: {
      cold_24: '24°C 以下（偏冷）',
      cool_26: '25–26°C（涼爽）',
      eco_27: '27–28°C 配電扇',
      no_ac: '盡量不開冷氣'
    },
    noise: {
      silent: '極安靜環境派',
      headphones: '耳機與輕聲通話',
      lively: '可開喇叭追劇聊天'
    },
    cooking: {
      none: '外食不開伙',
      light: '輕食／電鍋氣炸',
      frequent: '常開火下廚'
    },
    chores: {
      split_roster: '均分＋固定排班',
      by_usage: '依度數拆帳',
      flexible_help: '彈性互助'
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
    tags: ['嚴格禁菸（含電子菸）'],
    avatar: '',
    avatarInitial: 'R'
  };

  const DEFAULT_USER_PREFS = {
    sleep: 'normal',
    cleanliness: 'tidy',
    social: 'occasional',
    acTemp: 'cool_26',
    noise: 'headphones',
    cooking: 'light',
    lifestyleLimits: ['嚴格禁菸（含電子菸）'],
    chores: 'split_roster',
    budgetTier: '7k_10k',
    areas: ['公館／台大', '古亭／師大'],
    status: 'either',
    genderPref: 'any',
    specialTags: ['不要頂加', '一定要對外窗'],
    specialNote: '',
    mustTags: ['嚴格禁菸（含電子菸）']
  };

  function buildDynamicIcebreakers(peer) {
    const area = (peer && peer.area) || '這區';
    const budget = peer && peer.budgetMin
      ? `$${Number(peer.budgetMin).toLocaleString()}–$${Number(peer.budgetMax || peer.budgetMin).toLocaleString()}`
      : '預算';
    if (peer && peer.status === 'has_room') {
      return [
        `嗨！看到你在 ${area} 有現成房源，想問房間採光跟目前空缺狀況。`,
        `你好呀！我們的作息與冷氣偏好蠻合的，這週方便約看房嗎？`,
        `想問一下 ${budget} 有沒有含管理費跟網路，水電是台電嗎？`
      ];
    }
    return [
      `嗨！我也正在看 ${area} 一帶的房子，你有先存好喜歡的清單嗎？`,
      `哈囉！覺得我們生活習慣蠻靠近的，預計什麼時候要起租呢？`,
      `你好，如果預算都在 ${budget} 左右，週末要不要先約聊聊找房方向？`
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
