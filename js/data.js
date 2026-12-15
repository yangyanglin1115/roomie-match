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
      subtitle: '最後一步！我們將立刻為你計算專屬室友合拍指數。',
      type: 'compound_final',
      statusOptions: [
        { value: 'either', icon: '🤝', label: '都可以（有房／一起找皆可）' },
        { value: 'has_room', icon: '🔑', label: '想看「已有房徵室友」優先' },
        { value: 'looking', icon: '🗺️', label: '想找人「一起看房合租」' }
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
      male: '男生'
    }
  };

  const PROFILES = [
    {
      id: 'p_ray',
      name: '林睿洋 Ray',
      age: 20,
      gender: 'male',
      school: '臺灣大學',
      major: '地理環境資源學系 大二',
      verified: true,
      photo: 'assets/profiles/ray.jpg',
      photoPosition: 'center 15%',
      fallbackGradient: 'linear-gradient(135deg, #FF5864 0%, #FF7854 100%)',
      tagline: '台大地理系｜注重共識與生活節奏，找作息規律、好溝通的室友！',
      bio: '目前就讀台大地理環境資源學系，習慣量化與邏輯並重，也重視達成共識、不給彼此壓力。作息大約晚上 12 點到 1 點睡、公共區域保持清爽，平常喜歡去咖啡廳讀書或研究空間資料。希望能找習慣靠近的好室友一起租兩房或三房！',
      area: '公館／台大',
      areas: ['公館／台大', '古亭／師大', '大安／科技大樓'],
      budgetMin: 8000,
      budgetMax: 10000,
      moveInDate: '隨時至下學期開學前皆可',
      status: 'looking',
      roomInfo: {
        title: '目標房型：公館／古亭／科技大樓 採光兩至三房',
        rent: '目標每人 $8,000 – $10,000',
        commute: '騎 YouBike 或步行 10 分鐘內可達台大校總區',
        highlights: ['優先鎖定台電計費與對外採光窗', '公共區乾淨清爽、電費與耗材記帳透明', '歡迎先約咖啡廳聊聊或一起週末看房'],
        utilitiesSplit: '台水台電帳單均分，公共日用品一起記錄分攤'
      },
      prefs: {
        sleep: 'normal',
        cleanliness: 'tidy',
        social: 'occasional',
        environment: 'moderate',
        budgetTier: '7k_10k',
        mustTags: ['不抽菸', '接受電費均分']
      },
      tags: ['台大地理', '好溝通共識派', '作息規律', '乾淨不抽菸', '咖啡廳讀書'],
      houseRules: [
        '有生活習慣差異直接溫柔溝通，不累積情緒',
        '公共空間與流理台用完當天順手整理',
        '朋友來訪提前通知一聲，深夜降低音量'
      ],
      likesYou: true,
      icebreakers: [
        '同看公館跟古亭也太剛好！你有先鎖定哪幾條巷子嗎？',
        '好溝通＋帳單透明這點超讚，週末要不要先一起看房？',
        '台大地理聽起來好酷！平常有在跑公館哪幾間咖啡廳嗎？'
      ],
      replyBank: {
        room: '我目前有整理幾個公館溫州街跟古亭站周邊的兩房清單，採光都不錯，這週五或週末都可以一起約看！',
        budget: '預算一人 $8,500–$9,500 最理想，如果物件地段跟採光很好，到一萬左右也能接受～',
        sleep: '我通常 12 點半左右睡，平常白天上課或寫專題，作息算是蠻穩定的！',
        default: '嗨嗨！我是 Ray～很高興配對成功！我覺得合租最重要就是彼此好溝通、住起來輕鬆自在，你目前比較傾向哪一區呢？'
      }
    },
    {
      id: 'p1',
      name: '林宥辰',
      age: 22,
      gender: 'male',
      school: '臺灣大學',
      major: '電機工程研究所 碩一',
      verified: true,
      photo: 'assets/profiles/p1.svg',
      fallbackGradient: 'linear-gradient(135deg, #2B5876 0%, #4E4376 100%)',
      tagline: '已租到公館靜巷三房兩廳，差一位作息正常的好室友！',
      bio: '平常白天泡在博理館寫程式、做實驗，晚上 11 點半左右回家洗洗睡。已經跟房東簽下溫州街安靜巷弄的三房兩廳（台電計費），客廳採光超好還有陽台可以曬衣服，另外一位室友也是台大資工碩一，生活單純不抽菸。',
      area: '公館／台大',
      areas: ['公館／台大', '大安／科技大樓'],
      budgetMin: 9000,
      budgetMax: 9800,
      moveInDate: '隨時可入住（最晚 1 月初）',
      status: 'has_room',
      roomInfo: {
        title: '溫州街靜巷｜採光三房兩廳雅房（缺 1）',
        rent: '$9,500 / 月',
        commute: '步行至台大辛亥門 5 分鐘、公館站 7 分鐘',
        highlights: ['台電台水帳單均分', '有前陽台＋洗脫烘洗衣機', '可開伙、全室變頻冷氣'],
        utilitiesSplit: '水電瓦斯依帳單 3 人均分，無額外管理費'
      },
      prefs: {
        sleep: 'normal',
        cleanliness: 'tidy',
        social: 'occasional',
        environment: 'moderate',
        budgetTier: '7k_10k',
        mustTags: ['不抽菸', '會下廚開伙', '接受電費均分']
      },
      tags: ['台大碩一', '已有溫州街好房', '台電計費', '不抽菸', '偶爾下廚'],
      houseRules: [
        '凌晨 12:30 後在公共空間講電話會放低音量',
        '垃圾輪流倒，廚餘不留過夜',
        '帶朋友來提前在群組說一聲即可'
      ],
      likesYou: true,
      icebreakers: [
        '溫州街三房還有陽台好讚！想看房間照片或約看房～',
        '我也是作息算正常派，想問另一位室友平常習慣怎樣？',
        '你們可開伙好加分，平常都各自煮還是會一起吃？'
      ],
      replyBank: {
        room: '房間在四樓（公寓但樓梯很緩），大窗戶採光超棒！這週三或週五傍晚五點半後都可以約來看房喔！',
        budget: '房租就是實付 $9,500，台水台電照帳單三個人分，夏天冷氣開比較多大概多 600–800 左右。',
        sleep: '我們兩位大概都 12 點多到 1 點睡，早上九點出門進實驗室，作息應該超好對得上！',
        default: '嗨！很高興配對到～這間我跟另一位台大室友找了兩週才搶到，對我們兩個的作息跟整潔度很有信心，想多聊哪部分都可以問我！'
      }
    },
    {
      id: 'p2',
      name: '陳品妤',
      age: 20,
      gender: 'female',
      school: '臺灣大學',
      major: '外國語文學系 大三',
      verified: true,
      photo: 'assets/profiles/p2.jpg',
      fallbackGradient: 'linear-gradient(135deg, #FF758C 0%, #FF7EB3 100%)',
      tagline: '早睡手沖咖啡控，想找女生一起合租古亭／公館兩房！',
      bio: '大三想從宿舍搬出來住有客廳的兩房一廳！習慣晚上 11 點前睡、早上 7 點半手沖咖啡配播客。很重視浴室乾爽跟廚房用完馬上清，假日偶爾喜歡做肉桂捲分室友吃。希望找同樣不抽菸、喜歡乾淨明亮空間的女生室友。',
      area: '古亭／師大',
      areas: ['古亭／師大', '公館／台大'],
      budgetMin: 8500,
      budgetMax: 10500,
      moveInDate: '下學期開學前（1 月底 – 2 月中）',
      status: 'looking',
      roomInfo: {
        title: '目標房型：古亭／台電大樓站 電梯兩房一廳',
        rent: '目標每人 $8,500 – $10,500',
        commute: '距捷運站步行 8 分鐘內，綠線通勤超方便',
        highlights: ['已經存好 6 間 591 精選物件', '一定要有對外窗與乾濕分離', '歡迎一起週末看房'],
        utilitiesSplit: '希望台水台電或一度 5 元以下，帳單透明均分'
      },
      prefs: {
        sleep: 'early',
        cleanliness: 'neat',
        social: 'occasional',
        environment: 'quiet_ac',
        budgetTier: '7k_10k',
        mustTags: ['不抽菸', '會下廚開伙', '安靜讀書派', '接受電費均分']
      },
      tags: ['早睡早起', '潔癖友善', '手沖咖啡', '已有看房清單', '不抽菸'],
      houseRules: [
        '晚上 23:00 後進房門與吹頭髮輕聲，尊重彼此睡眠',
        '浴室排水孔每次洗完順手清頭髮',
        '不帶異性過夜，女生朋友白天來喝咖啡超歡迎'
      ],
      likesYou: true,
      icebreakers: [
        '早睡＋潔癖控完全是夢中情室友！你 591 存了哪幾區呀？',
        '我也想看古亭或台電大樓附近！可以一起約週末去看房嗎？',
        '會做肉桂捲也太幸福，我剛好很會洗碗可以分工哈哈'
      ],
      replyBank: {
        room: '我目前鎖定羅斯福路二段跟師大路尾那幾間，有一間採光超美、兩間房大小幾乎一樣，這週六下午要不要一起去看？',
        sleep: '真的！遇過太晚睡的室友會超痛苦，如果我們作息差不多，住在同一個屋簷下會舒服很多～',
        budget: '我希望每人落在 9,500 上下最理想，如果是電梯兩房一廳加上管理費大約 10,000 出頭我也可以接受！',
        default: '嗨嗨！太開心能配對到～我對清潔跟作息算蠻有原則，但也很好溝通，妳預計什麼時候要起租呢？'
      }
    },
    {
      id: 'p3',
      name: '許庭豪',
      age: 21,
      gender: 'male',
      school: '臺灣科技大學',
      major: '設計系工業設計組 大四',
      verified: true,
      photo: 'assets/profiles/p3.jpg',
      fallbackGradient: 'linear-gradient(135deg, #2C3E50 0%, #4CA1AF 100%)',
      tagline: '畢製夜貓但不吵人，全程降噪耳機＋隨和好溝通！',
      bio: '大四在做畢業設計，有時凌晨一兩點還在趕建模和渲染，但我戴 Sony 降噪耳機而且鍵盤是靜音軸，絕對不會吵到室友睡覺！平常性格超隨和，不計較小細節，只希望室友也別在房內抽菸，如果有陽台能曬鞋或噴漆（會去頂樓）更好。',
      area: '公館／台大',
      areas: ['公館／台大', '永和／景美'],
      budgetMin: 7000,
      budgetMax: 9000,
      moveInDate: '1 月中旬起皆可',
      status: 'looking',
      roomInfo: {
        title: '目標房型：公館／景美／萬隆 兩房或三房公寓',
        rent: '目標每人 $7,000 – $9,000',
        commute: '騎機車到台科大 10 分鐘內，最好附近有停車格',
        highlights: ['可接受公寓 3–4 樓省預算', '有客廳大桌子可以各自工作很棒', '可一起去 IKEA 挑軟裝佈置'],
        utilitiesSplit: '水電瓦斯網路均分，不斤斤計較零頭'
      },
      prefs: {
        sleep: 'night',
        cleanliness: 'chill',
        social: 'open',
        environment: 'easygoing',
        budgetTier: '7k_10k',
        mustTags: ['不抽菸', '接受電費均分']
      },
      tags: ['台科設計', '夜貓戴耳機', '超隨和', '空間佈置擔當', '可騎車通勤'],
      houseRules: [
        '深夜趕圖全程耳機＋開桌燈，絕不開大燈吵公共區',
        '垃圾桶滿了看到就順手綁起來拿去丟',
        '朋友來聊天吃宵夜 OK，別超過半夜兩點太嗨就好'
      ],
      likesYou: false,
      icebreakers: [
        '設計系超強！住一起感覺家裡會被你佈置得像咖啡廳',
        '萬隆跟景美 CP 值真的高，你有看到什麼不錯的三房嗎？',
        '好奇靜音鍵盤＋耳機真的不會吵嗎哈哈，我也偏晚睡！'
      ],
      replyBank: {
        room: '萬隆跟景美巷子裡很多翻新公寓，客廳超寬敞每人只要八千初，有興趣我們可以拉一個看房表單！',
        sleep: '完全不吵！我跟現在室友住兩年他完全不知道我幾點睡，因為我都直接關門開小夜燈用耳機。',
        default: 'Yo！我是庭豪，平常都在趕設計案子比較少待在客廳煩人，很好相處的～你目前有鎖定哪幾站嗎？'
      }
    },
    {
      id: 'p4',
      name: '蘇映彤',
      age: 20,
      gender: 'female',
      school: '臺灣師範大學',
      major: '教育心理與輔導學系 大三',
      verified: true,
      photo: 'assets/profiles/p4.jpg',
      fallbackGradient: 'linear-gradient(135deg, #F093FB 0%, #F5576C 100%)',
      tagline: '古亭站電梯兩房＋附一隻超黏人的親人橘貓 🍊',
      bio: '目前住在古亭站步行 4 分鐘的電梯大樓兩房一廳，現任室友交換出國所以急徵接替！家裡有一隻 3 歲已結紮橘貓「麻糬」，超乖不抓沙發不半夜跑酷。我平常作息規律、喜歡把客廳弄得香香暖暖的，晚上喜歡窩沙發追劇。',
      area: '古亭／師大',
      areas: ['古亭／師大', '公館／台大', '大安／科技大樓'],
      budgetMin: 10000,
      budgetMax: 11200,
      moveInDate: '1 月 1 日即可入住',
      status: 'has_room',
      roomInfo: {
        title: '古亭捷運 4 分鐘｜有貓的日光電梯兩房（徵 1 女生）',
        rent: '$10,800 / 月（含管理費）',
        commute: '步行至古亭站 4 分鐘、師大本部 10 分鐘',
        highlights: ['可免費擼親人橘貓麻糬', '24 小時管理員代收包裹＋免追垃圾車', '對外大窗＋雙人床＋變頻冷暖氣'],
        utilitiesSplit: '台水台電均分，貓砂飼料費用我自己全額負擔'
      },
      prefs: {
        sleep: 'normal',
        cleanliness: 'tidy',
        social: 'occasional',
        environment: 'moderate',
        budgetTier: '10k_13k',
        mustTags: ['不抽菸', '可養寵物', '接受電費均分']
      },
      tags: ['已有古亭電梯房', '親人橘貓室友', '代收包裹', '免追垃圾車', '師大心輔'],
      houseRules: [
        '出大門記得確認麻糬沒有偷溜出去（會附防貓門簾）',
        '公共區每天我會開掃地機器人吸貓毛，不沾毛才舒服',
        '限女生室友，對貓不過敏且喜歡動物者大歡迎'
      ],
      likesYou: true,
      icebreakers: [
        '天啊有親人橘貓＋免追垃圾車也太夢幻！！房租含管嗎？',
        '我想看麻糬的照片跟空房間的照片！什麼時候方便看房？',
        '我超愛貓而且作息正常，想問房間有沒有書桌跟衣櫃？'
      ],
      replyBank: {
        room: '房間有現成雙人床、大衣櫃跟靠窗書桌！因為有管理員收包裹跟集中垃圾場，不用追垃圾車真的救命，這週都有空看房喔！',
        budget: '$10,800 已經包含大樓管理費跟網路費囉，水電台電帳單我們兩人對半，貓咪的所有開銷我自己出。',
        pet: '麻糬超天使，你回家會在玄關翻肚肚迎賓那種，而且晚上牠跟我一起睡我房間，不會半夜吵你！',
        default: '嗨！看到你喜歡貓（或對這間有興趣）好開心～古亭這間地段跟採光真的很難得，想看房間細節照我可以直接傳給你看！'
      }
    },
    {
      id: 'p5',
      name: '張凱翔',
      age: 19,
      gender: 'male',
      school: '政治大學',
      major: '金融學系 大二',
      verified: true,
      photo: 'assets/profiles/p5.jpg',
      fallbackGradient: 'linear-gradient(135deg, #11998E 0%, #38EF7D 100%)',
      tagline: '早睡重訓＋自煮雞胸肉派，找木柵／景美乾淨好相處室友！',
      bio: '大二想搬出山腰宿舍到山下方便一點的地方，平日七點半起來去健身房，晚上 11 點前上床睡覺。每天會簡單用氣炸鍋或電鍋煮高蛋白餐，每次煮完必擦流理台和洗鍋子。找同樣愛乾淨、生活單純的男生或女生一起合租三房！',
      area: '木柵／政大',
      areas: ['木柵／政大', '永和／景美'],
      budgetMin: 6500,
      budgetMax: 8500,
      moveInDate: '下學期開學前（2 月中）',
      status: 'looking',
      roomInfo: {
        title: '目標房型：政大校門口／萬芳醫院／景美 兩至三房',
        rent: '目標每人 $6,500 – $8,500',
        commute: '公車或捷運 15 分鐘內可達政大校門',
        highlights: ['廚房一定要能開火（明火或電磁爐）', '附近有全聯或健身房加分', '偏好整層家庭式，CP值高'],
        utilitiesSplit: '水電瓦斯均分，公共耗材（衛生紙洗碗精）設公費'
      },
      prefs: {
        sleep: 'early',
        cleanliness: 'neat',
        social: 'private',
        environment: 'moderate',
        budgetTier: '7k_10k',
        mustTags: ['不抽菸', '會下廚開伙', '接受電費均分']
      },
      tags: ['政大金融', '早睡早起', '重訓自煮', '流理台必擦派', '高CP預算'],
      houseRules: [
        '廚房使用完 30 分鐘內洗淨歸位，保持無油煙味',
        '平日 23:00 後盡量不帶訪客，維持彼此睡眠品質',
        '公費採記帳 App 透明結算，月初結一次'
      ],
      likesYou: true,
      icebreakers: [
        '看到「流理台必擦」直接給 100 分！政大山下你比較偏向哪一帶？',
        '我也常自己煮簡單料理，萬芳醫院跟景美之間好像很多不錯的三房！',
        '早睡派＋記帳公費超有條理，你現在有找到第三位室友了嗎？'
      ],
      replyBank: {
        room: '萬芳醫院捷運附近有三房兩廳才兩萬三，平均一人七千多還帶陽台廚房！我們可以湊滿兩人或三人直接約仲介看。',
        sleep: '對啊，早睡精神真的差很多，隔天早八也不會痛苦！如果你也是 11–12 點睡，我們一定超級合拍。',
        default: '哈囉！我平常興趣就是重訓跟研究食譜，不會在房間吵鬧，如果你也在找政大／景美一帶的乾淨室友，歡迎一起看房！'
      }
    },
    {
      id: 'p6',
      name: '黃子芸',
      age: 20,
      gender: 'female',
      school: '臺灣大學',
      major: '地理環境資源學系 大三',
      verified: true,
      photo: 'assets/profiles/p6.jpg',
      fallbackGradient: 'linear-gradient(135deg, #E65C00 0%, #F9D423 100%)',
      tagline: '跑咖與空間美學控，找公館／科技大樓附近有陽光的好室友！',
      bio: '台大地理大三，超在意採光和生活感！平常喜歡把小窩維持得像質感選物店（但不強迫別人跟我一樣，只要公共區乾淨不堆雜物就好）。白天常去咖啡廳寫報告或出田野，晚上喜歡放輕音樂配香氛蠟燭看書。希望找好聊、尊重邊界感的室友。',
      area: '公館／台大',
      areas: ['公館／台大', '大安／科技大樓', '古亭／師大'],
      budgetMin: 8000,
      budgetMax: 10000,
      moveInDate: '隨時至 2 月底前皆可',
      status: 'looking',
      roomInfo: {
        title: '目標房型：科技大樓／溫州街／公館 採光兩房',
        rent: '目標每人 $8,000 – $10,000',
        commute: '騎 YouBike 到台大 10 分鐘內',
        highlights: ['超重視客廳採光與對外窗', '希望有小陽台可種幾盆龜背芋', '不介意老屋翻新但廁所要乾淨'],
        utilitiesSplit: '台水台電均分，網路費各自或均分皆可'
      },
      prefs: {
        sleep: 'normal',
        cleanliness: 'tidy',
        social: 'occasional',
        environment: 'quiet_ac',
        budgetTier: '7k_10k',
        mustTags: ['不抽菸', '安靜讀書派', '接受電費均分']
      },
      tags: ['台大地理', '植栽採光控', '跑咖同好', '邊界感滿分', '安靜讀書'],
      houseRules: [
        '公共區維持美觀整潔，包裹紙箱當週拆完回收',
        '深夜 12 點後放音樂一定戴耳機',
        '有事直說不冷戰，每個月可以一起吃頓飯聊近況'
      ],
      likesYou: true,
      icebreakers: [
        '「有事直說不冷戰」超重要！我也很在意房間採光～',
        '科技大樓跟溫州街我也超想住！有看過哪間覺得不錯的嗎？',
        '植栽採光控＋咖啡廳寫報告感覺生活質感超高，想聊聊租屋計畫！'
      ],
      replyBank: {
        room: '科技大樓和平東路巷子裡超靜謐，上次看過一間有落地窗陽台的兩房 $19,500，只差一位合拍室友就能一起簽了！',
        budget: '理想是一人九千到一萬之間，如果有陽台和好採光，多幾百塊投資生活品質我覺得很值得。',
        default: '嗨嗨！謝謝喜歡～我覺得好室友就是「生活習慣靠近＋溝通直接輕鬆」，妳目前比較想先看哪一區的房子呢？'
      }
    },
    {
      id: 'p7',
      name: '吳柏翰',
      age: 23,
      gender: 'male',
      school: '陽明交通大學',
      major: '生醫工程研究所 碩二',
      verified: true,
      photo: 'assets/profiles/p7.jpg',
      fallbackGradient: 'linear-gradient(135deg, #434343 0%, #000000 100%)',
      tagline: '大安站質感電梯兩房徵 1 位室友｜全室無印風、極安靜好寫論文',
      bio: '目前在大安站旁實習＋遠距寫碩論，租了一間屋況極佳的電梯兩房兩廳，因為原室友去新竹園區報到，誠徵一位愛乾淨、安靜不吵鬧的室友。客廳有 55 吋電視與大餐桌，冷氣是日立一級省電。我作息彈性但非常安靜，極少帶人回家。',
      area: '大安／科技大樓',
      areas: ['大安／科技大樓', '信義／北醫', '公館／台大'],
      budgetMin: 11500,
      budgetMax: 12500,
      moveInDate: '1 月中旬可入住',
      status: 'has_room',
      roomInfo: {
        title: '大安站步行 3 分｜無印風電梯兩房（徵次臥室友）',
        rent: '$12,000 / 月（含網路與管理費）',
        commute: '紅線／棕線交會大安站 3 分鐘，到北醫／台大都超快',
        highlights: ['一級變頻省電冷氣＋洗脫烘＋免治馬桶', '大樓磁扣門禁安全度極高', '公共空間超寬敞，可當居家辦公區'],
        utilitiesSplit: '台水台電依帳單均分（實測一期一人約 $500）'
      },
      prefs: {
        sleep: 'flexible',
        cleanliness: 'neat',
        social: 'private',
        environment: 'quiet_ac',
        budgetTier: '10k_13k',
        mustTags: ['不抽菸', '安靜讀書派', '接受電費均分']
      },
      tags: ['已有大安質感房', '電梯大樓', '極安靜', '洗脫烘免治', '台大北醫皆近'],
      houseRules: [
        '室內全面禁菸（含電子菸），保持空氣清新',
        '不帶外人過夜，親友白天來訪提前一天告知',
        '餐桌與洗手台用完隨手擦拭乾淨'
      ],
      likesYou: true,
      icebreakers: [
        '大安站 3 分鐘＋洗脫烘只要 $12,000 也太划算！想預約看房～',
        '我是安靜讀書派完全符合你的要求！想問次臥的採光跟大小如何？',
        '一級變頻冷氣夏天超省！請問租期是至少一年嗎？'
      ],
      replyBank: {
        room: '次臥大概 4 坪多，有對外氣密窗，放單人加大床＋大書桌還有很多空間！屋況真的很新，歡迎預約來看實體。',
        budget: '$12,000 已含管理費與中華電信 300M 光世代網路，電費夏天大概兩人各 600 元左右，在台北市中心算極佛。',
        default: '你好，我是柏翰！這間的隔音跟大樓管理真的沒話說，非常適合需要專心寫論文或讀書的人，有問題隨時問我！'
      }
    },
    {
      id: 'p8',
      name: '蔡佳穎',
      age: 21,
      gender: 'female',
      school: '臺北醫學大學',
      major: '藥學系 大四',
      verified: true,
      photo: 'assets/profiles/p8.jpg',
      fallbackGradient: 'linear-gradient(135deg, #3A7BD5 0%, #3A6073 100%)',
      tagline: '藥學國考衝刺中，找信義／大安安靜早睡、不帶外人的好室友',
      bio: '大四準備實習與國考，生活非常規律：早上 7:30 起床、晚上 11:00 前熄燈休息。平常不是在圖書館就是在家泡花草茶念書，不開派對也不帶朋友回家過夜。希望找同樣重視隱私、作息早睡、乾淨不抽菸的女生一起合租兩房。',
      area: '信義／北醫',
      areas: ['信義／北醫', '大安／科技大樓', '古亭／師大'],
      budgetMin: 9000,
      budgetMax: 11500,
      moveInDate: '1 月底 – 2 月初',
      status: 'looking',
      roomInfo: {
        title: '目標房型：六張犁／信義安和／北醫周邊 靜巷兩房',
        rent: '目標每人 $9,000 – $11,500',
        commute: '步行或 YouBike 到北醫 10 分鐘內',
        highlights: ['離捷運站近、夜晚巷道明亮安全', '偏好靜巷住家，避開大馬路車流噪音', '可租補更佳'],
        utilitiesSplit: '水電均分，各自生活單純不互相打擾'
      },
      prefs: {
        sleep: 'early',
        cleanliness: 'neat',
        social: 'private',
        environment: 'quiet_ac',
        budgetTier: '10k_13k',
        mustTags: ['不抽菸', '安靜讀書派', '接受電費均分']
      },
      tags: ['北醫藥學', '早睡不帶人', '國考戰友', '重視隱私安全', '可租補優先'],
      houseRules: [
        '宿舍以安靜休息為主，非必要不帶外人進屋',
        '23:00 後調暗客廳燈光與降低聲響',
        '各人垃圾桶每週定期清空，共用區維持整潔'
      ],
      likesYou: false,
      icebreakers: [
        '早睡＋完全不帶外人這點好安心！六張犁那邊生活機能很不錯耶',
        '我也是需要安靜念書的類型，我們要不要一起找可租補的兩房？',
        '加油國考！請問妳對公寓爬樓梯（例如三樓）有排斥嗎？'
      ],
      replyBank: {
        room: '六張犁跟吳興街中間蠻多安靜巷子的兩房！公寓三樓以內我可以接受，最重要是晚上睡覺要夠安靜安全。',
        sleep: '對！睡眠品質對讀書效率影響超大，找到一樣早睡的室友真的可遇不可求。',
        default: '你好呀～我是佳穎，因為接下來要準備國考與實習，希望生活環境單純安靜，妳目前預計什麼時候看房呢？'
      }
    },
    {
      id: 'p9',
      name: '鄭宇軒',
      age: 20,
      gender: 'male',
      school: '政治大學',
      major: '傳播學院廣電系 大三',
      verified: true,
      photo: 'assets/profiles/p9.jpg',
      fallbackGradient: 'linear-gradient(135deg, #4B79A1 0%, #283E51 100%)',
      tagline: '政大後山景觀三房缺一！週末常聚餐看片、客廳有木吉他 🎸',
      bio: '跟系上另一位男生合租政大指南路山景三房，景觀超好還有一大片客廳和投影機！偶爾週末會邀系上朋友來吃水餃看電影（11 點前散會），平日我們也很安靜剪片各自忙。希望找好聊天、不排斥偶爾小聚、晚上稍微晚睡也 OK 的幽默室友。',
      area: '木柵／政大',
      areas: ['木柵／政大', '永和／景美'],
      budgetMin: 6800,
      budgetMax: 7600,
      moveInDate: '隨時可入住',
      status: 'has_room',
      roomInfo: {
        title: '指南路景觀三房｜大客廳＋100吋投影機（徵 1 位）',
        rent: '$7,200 / 月',
        commute: '步行至政大側門 6 分鐘，門口有公車站',
        highlights: ['客廳有 100 吋布幕投影機免費共享', '獨立大陽台可以看山景喝啤酒', '房東人超好，冷氣去年剛換新'],
        utilitiesSplit: '台水台電三人均分，一個月雜費大約 400 元'
      },
      prefs: {
        sleep: 'night',
        cleanliness: 'chill',
        social: 'open',
        environment: 'easygoing',
        budgetTier: 'under7k',
        mustTags: ['不抽菸', '會下廚開伙', '接受電費均分']
      },
      tags: ['已有政大景觀房', '100吋投影機', '木吉他電影控', '超省預算', '溫暖大家庭'],
      houseRules: [
        '屋內禁止抽菸（抽菸請去社區外一樓）',
        '聚餐完當天晚上就把碗盤餐桌清乾淨',
        '半夜剪片或彈吉他一定進房關門不插音箱'
      ],
      likesYou: true,
      icebreakers: [
        '100 吋投影機＋山景陽台才 $7,200？！這是什麼神仙物件！',
        '我是超愛看電影的類型，假日一起在客廳看片好像很 chill～',
        '想問另外那位室友平常作息大概幾點睡？我也偏晚睡派！'
      ],
      replyBank: {
        room: '真的超划算！原本住一年的學長畢業去當兵才空出這間，房間有雙人床架跟書櫃，這週隨時都可以約來看看投影機有多爽哈哈。',
        budget: '就是實收 $7,200 喔！這裡沒管理費，水電台電照表分，冬天兩個人分下來一期才兩百多。',
        default: '哈囉！歡迎來到政大後山俱樂部哈哈～我們這邊氣氛很溫暖像美劇客廳，但該安靜休息時也絕對互相尊重，有興趣看房隨時敲我！'
      }
    },
    {
      id: 'p10',
      name: '廖怡安',
      age: 19,
      gender: 'female',
      school: '臺灣大學',
      major: '經濟學系 大二',
      verified: true,
      photo: 'assets/profiles/p10.jpg',
      fallbackGradient: 'linear-gradient(135deg, #A18CD1 0%, #FBC2EB 100%)',
      tagline: '隨和好溝通＋極高配合度，想找公館／永和 CP 值兩房！',
      bio: '大二想搬離學校宿舍體驗獨立生活～性格屬於隨和好溝通派，冷氣要開 25 度還是 27 度、開不開伙我都好配合！平常晚上 12 點半左右睡覺，週末喜歡去華山逛市集或跟朋友吃早午餐。希望找一位好聊天、付款爽快、生活習慣不極端的女生室友！',
      area: '永和／景美',
      areas: ['永和／景美', '公館／台大', '古亭／師大'],
      budgetMin: 7500,
      budgetMax: 9500,
      moveInDate: '2 月開學前皆可',
      status: 'looking',
      roomInfo: {
        title: '目標房型：頂溪／永安市場／公館 交通方便兩房',
        rent: '目標每人 $7,500 – $9,500',
        commute: '過福和橋／永福橋騎車 10 分鐘到台大，或橘線轉乘',
        highlights: ['永和周邊吃超多又便宜，兩人兩房一萬七很好找', '重視安全門鎖與採光通風', '可一起慢慢看房挑到滿意為止'],
        utilitiesSplit: '電費水費均分，公共用品一起分攤'
      },
      prefs: {
        sleep: 'normal',
        cleanliness: 'tidy',
        social: 'occasional',
        environment: 'easygoing',
        budgetTier: '7k_10k',
        mustTags: ['不抽菸', '接受電費均分']
      },
      tags: ['台大經濟', '配合度 100%', '頂溪永和CP王', '逛市集吃早午餐', '付款爽快'],
      houseRules: [
        '有不習慣的地方溫柔溝通，絕對不擺臉色',
        '垃圾與回收分好，公區保持清爽走道暢通',
        '房租水電收到通知三天內轉帳完成'
      ],
      likesYou: true,
      icebreakers: [
        '永和真的超便宜又好多宵夜！過個橋就到公館超方便～',
        '隨和好溝通完全是理想室友條件！妳看房習慣看哪幾個平台呀？',
        '我作息也大概 12 點多睡，我們好像可以一起找永安市場那帶！'
      ],
      replyBank: {
        room: '頂溪跟永安市場超多整修漂亮的兩房兩廳，平均一人八千五就住超好，過福和橋騎 YouBike 到台大才 12 分鐘！',
        budget: '如果可以控制在 8,500–9,000 左右最完美，這樣生活費比較充裕還能偶爾吃大餐哈哈。',
        default: '嗨嗨！好開心配對成功～我覺得合租最重要就是彼此好說話、不用每天戰戰兢兢，妳最近有空先線上聊聊租屋需求嗎？'
      }
    }
  ];

  const DEFAULT_USER_PROFILE = {
    name: '林睿洋 Ray',
    age: 20,
    gender: 'male',
    school: '臺灣大學',
    major: '地理環境資源學系',
    bio: '作息規律、重視公共區清潔與溝通共識。正在找願意一起維持舒適生活空間的好室友！',
    avatar: 'assets/profiles/ray.jpg',
    avatarInitial: 'R'
  };

  const DEFAULT_USER_PREFS = {
    sleep: 'normal',
    cleanliness: 'tidy',
    social: 'occasional',
    environment: 'moderate',
    budgetTier: '7k_10k',
    areas: ['公館／台大', '古亭／師大', '大安／科技大樓'],
    status: 'either',
    genderPref: 'any',
    mustTags: ['不抽菸', '接受電費均分']
  };

  global.RoomieData = {
    QUIZ_QUESTIONS,
    LABELS,
    PROFILES,
    DEFAULT_USER_PROFILE,
    DEFAULT_USER_PREFS
  };
})(window);
