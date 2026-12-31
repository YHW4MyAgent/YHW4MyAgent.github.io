// 中華郵政 專業職(一) 資訊與資安類 — 科目定義與 80 天必上衝刺計畫 (2027/01/01 ~ 2027/03/21)

export const SUBJECTS = [
  {
    id: 'syssec',
    name: '資訊系統安全管理概要',
    exam: '專業科目一 (30%)',
    type: '非選擇題',
    weight: '筆試核心王牌',
    color: '#5eead4',
    tip: '與高考「資訊管理＋資安法規」高度重疊！必考：ISO 27001 (ISMS)、資通安全管理法、個資法、風險評鑑、BCP (RTO/RPO)、SSDLC / DevSecOps 與 AI 治理。',
  },
  {
    id: 'netsec',
    name: '通訊與網路安全概要',
    exam: '專業科目二 (30%)',
    type: '非選擇題',
    weight: '筆試核心王牌',
    color: '#38bdf8',
    tip: '與高考「資通網路與安全」幾乎完全重疊！必考：TCP/IP、子網路切割、NAT/SDN、加密/PKI/TLS 1.3、WAF/NGFW/EDR/MDR、OWASP Top 10、零信任 (ZTA) 與後量子密碼。',
  },
  {
    id: 'postlaw',
    name: '郵政三法＋金融科技',
    exam: '共同科目二 (20%)',
    type: '全單選題',
    weight: '短期搶分提款機',
    color: '#7dd3fc',
    tip: '80 天衝刺 CP 值最高！郵政三法條文少且固定，靠通勤刷題目標拿 85～95 分；金融科技（Open Banking、純網銀、RegTech、區塊鏈、AI 防詐）對資訊人超好拿分！',
  },
  {
    id: 'cneng',
    name: '國文(短文)＋英文',
    exam: '共同科目一 (20%)',
    type: '短文＋單選',
    weight: '穩健保底科',
    color: '#93c5fd',
    tip: '郵局國文考「400～600 字精鍊短文」（時間僅 1 小時含英文！），務必套用三段式快寫模板；英文刷金融/郵政/科技高頻字與四大文法公式保底。',
  },
  {
    id: 'interview',
    name: '第二試口試與自傳',
    exam: '複試 (占總分 30%)',
    type: '口試 10 分鐘',
    weight: '上榜臨門一腳',
    color: '#bae6fd',
    tip: '筆試過關後 30% 口試決勝！前端＋資管背景超吃香，重點準備「行動郵局資安、金融防詐、為何選擇中華郵政」與 1 分鐘精準自我介紹。',
  },
];

export const STUDY_PHASES = [
  {
    id: 'p1',
    title: '第一階段：專業雙科打底 ＋ 郵政三法速攻（1/1～1/28・第 1～4 週）',
    badge: '精準打底',
    dailyRule: '平日 1.5～2h（1h 專業講義＋0.5h 郵政三法刷題）／假日 2.5h',
    goal: '30 天內把專業雙科 80% 核心觀念＋郵政三法高頻數字全部建立起來，並準時完成 1/20～2/2 線上報名！',
    weeks: [
      {
        id: 'pw1',
        label: '第 1 週 (1/1～1/7)｜資安管理地基：ISO 27001、風險評鑑與資安法',
        tasks: [
          { id: 'pt1-1', text: '精讀【資訊系統安全管理】ISMS (ISO 27001:2022)、風險管理與 BCP (RTO/RPO)', meta: '平日 Day 1-3 · 1.5h/天', target: { tab: 'guides', subject: 'syssec', id: 'syssec-1', label: '前往講義' } },
          { id: 'pt1-2', text: '精讀【資訊系統安全管理】資通安全管理法、防護等級分級與個資法核心', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'syssec', id: 'syssec-2', label: '前往講義' } },
          { id: 'pt1-3', text: '週末刷題：【郵政三法】先刷 10 題熟悉考點＋聽 EP01 語音複習', meta: '假日 · 2h', target: { tab: 'quiz', mode: 'postlaw', label: '前往刷題' } },
        ],
      },
      {
        id: 'pw2',
        label: '第 2 週 (1/8～1/14)｜網路安全核心：TCP/IP、子網路、NAT 與 SDN',
        tasks: [
          { id: 'pt2-1', text: '精讀【通訊與網路安全】TCP/IP、CIDR 子網路切割實戰、NAT 限制與 SDN', meta: '平日 Day 1-3 · 1.5h/天', target: { tab: 'guides', subject: 'netsec', id: 'netsec-1', label: '前往講義' } },
          { id: 'pt2-2', text: '精讀【郵政三法】郵政法必考條文（專營權、補償、免責與時效）', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'postlaw', id: 'postlaw-1', label: '前往講義' } },
          { id: 'pt2-3', text: '週末演練：拆解【通訊與網路安全】SDN 與 NAT 經典非選申論題', meta: '假日 · 2h', target: { tab: 'essays', subject: 'netsec', id: 'pe-net-1', label: '前往申論' } },
        ],
      },
      {
        id: 'pw3',
        label: '第 3 週 (1/15～1/21)｜⚠️ 1/20 開放報名！密碼學、PKI 與現代資安防禦',
        tasks: [
          { id: 'pt3-1', text: '⚠️ 重要行政任務：1/20～2/2 至台灣金融研訓院完成郵局專業職(一)線上報名與繳費！', meta: '1/20 開放報名', target: { tab: 'guides', subject: 'interview', id: 'interview-1', label: '報考檢核' } },
          { id: 'pt3-2', text: '精讀【通訊與網路安全】對稱/非對稱加密、數位簽章、PKI 與 TLS 1.3', meta: '平日 Day 1-3 · 1.5h/天', target: { tab: 'guides', subject: 'netsec', id: 'netsec-2', label: '前往講義' } },
          { id: 'pt3-3', text: '精讀【郵政三法】郵政儲金匯兌法與簡易人壽保險法必背數字表', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'postlaw', id: 'postlaw-2', label: '前往講義' } },
        ],
      },
      {
        id: 'pw4',
        label: '第 4 週 (1/22～1/28)｜Web/API 攻防、EDR/MDR、零信任與 SSDLC',
        tasks: [
          { id: 'pt4-1', text: '精讀【通訊與網路安全】WAF/NGFW/CDN、EDR/MDR、零信任 (ZTA) 與 OWASP Top 10', meta: '平日 Day 1-3 · 1.5h/天', target: { tab: 'guides', subject: 'netsec', id: 'netsec-3', label: '前往講義' } },
          { id: 'pt4-2', text: '精讀【資訊系統安全管理】SSDLC、DevSecOps、事件應變 (IRP) 與雲端安全', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'syssec', id: 'syssec-3', label: '前往講義' } },
          { id: 'pt4-3', text: '週末總檢核：完成【郵政三法】20 題完整刷題，目標正確率 80%+', meta: '假日 · 2h', target: { tab: 'quiz', mode: 'postlaw', label: '前往刷題' } },
        ],
      },
    ],
  },
  {
    id: 'p2',
    title: '第二階段：金融科技搶分 ＋ 非選申論實戰 ＋ AI 資安押題（1/29～2/25・第 5～8 週）',
    badge: '實戰強化',
    dailyRule: '平日 1.5～2h（每天練 1 題專業非選＋刷 15 題共同科目）／假日計時演練',
    goal: '把金融科技知識刷到 90% 正確率，並將專業雙科申論模板＋金融 AI 資安預測題全部內化！',
    weeks: [
      {
        id: 'pw5',
        label: '第 5 週 (1/29～2/4)｜⚠️ 2/2 報名截止！金融科技知識全掃描',
        tasks: [
          { id: 'pt5-1', text: '精讀【金融科技知識】Open Banking、純網銀、行動支付、區塊鏈與 CBDC', meta: '平日 Day 1-3 · 1.5h/天', target: { tab: 'guides', subject: 'postlaw', id: 'fintech-1', label: '前往講義' } },
          { id: 'pt5-2', text: '精讀【金融科技知識】RegTech、SupTech、AI 防詐與金融資安聯防', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'postlaw', id: 'fintech-2', label: '前往講義' } },
          { id: 'pt5-3', text: '週末刷題：【金融科技知識】20 題完整實測＋錯題檢討', meta: '假日 · 2h', target: { tab: 'quiz', mode: 'fintech', label: '前往刷題' } },
        ],
      },
      {
        id: 'pw6',
        label: '第 6 週 (2/5～2/11)｜專業科目一非選實戰：ISMS、資安法與事件應變',
        tasks: [
          { id: 'pt6-1', text: '演練【資安管理申論】ISO 27001 導入與 RTO/RPO 備援設計題', meta: '平日 Day 1-3', target: { tab: 'essays', subject: 'syssec', id: 'pe-sys-1', label: '前往申論' } },
          { id: 'pt6-2', text: '演練【資安管理申論】資安事件事前/事中/事後應變與個資外洩處置', meta: '平日 Day 4-5', target: { tab: 'essays', subject: 'syssec', id: 'pe-sys-2', label: '前往申論' } },
          { id: 'pt6-3', text: '通勤刷題：【郵政英文】20 題高頻金融與科技字彙實測', meta: '每日通勤 · 20m', target: { tab: 'quiz', mode: 'eng', label: '前往刷題' } },
        ],
      },
      {
        id: 'pw7',
        label: '第 7 週 (2/12～2/18)｜專業科目二非選實戰：零信任、WAF/EDR 與子網路',
        tasks: [
          { id: 'pt7-1', text: '演練【網安申論】WAF vs NGFW vs CDN 與 EDR/MDR 聯防架構', meta: '平日 Day 1-3', target: { tab: 'essays', subject: 'netsec', id: 'pe-net-2', label: '前往申論' } },
          { id: 'pt7-2', text: '演練【網安申論】零信任架構 (ZTA) 與 OWASP API/Web 弱點修補', meta: '平日 Day 4-5', target: { tab: 'essays', subject: 'netsec', id: 'pe-net-3', label: '前往申論' } },
          { id: 'pt7-3', text: '週末練筆：【國文短文】用短文練筆器 30 分鐘寫完 1 篇 500 字短文', meta: '假日 · 1.5h', target: { tab: 'guides', subject: 'cneng', id: 'cneng-1', label: '前往短文' } },
        ],
      },
      {
        id: 'pw8',
        label: '第 8 週 (2/19～2/25)｜2027 金融 AI 資安必考押題總攻',
        tasks: [
          { id: 'pt8-1', text: '熟背【AI 押題】行動郵局 API 安全、OWASP Top 10 for LLM 與 AI 防詐', meta: '平日 Day 1-3', target: { tab: 'ai', id: 'pai-1', label: '前往押題' } },
          { id: 'pt8-2', text: '熟背【AI 押題】Deepfake 金融視訊核身攻防與後量子密碼 (PQC) 遷移', meta: '平日 Day 4-5', target: { tab: 'ai', id: 'pai-3', label: '前往押題' } },
          { id: 'pt8-3', text: '精讀【國文與英文】郵政高頻英文文法公式與字根總表', meta: '假日 · 1.5h', target: { tab: 'guides', subject: 'cneng', id: 'cneng-2', label: '前往講義' } },
        ],
      },
    ],
  },
  {
    id: 'p3',
    title: '第三階段：考前 24 天全真模擬 ＋ 3/21 上考場（2/26～3/21・第 9～11 週）',
    badge: '決戰 3/21',
    dailyRule: '平日 2h（只看錯題與申論關鍵字）／假日比照郵局考場 60～90 分鐘限時模擬',
    goal: '把郵政三法＋金融科技刷到 90%+，專業雙科每題都能在 15～20 分鐘內寫出工整高分架構！',
    weeks: [
      {
        id: 'pw9',
        label: '第 9 週 (2/26～3/4)｜全真限時模擬考週',
        tasks: [
          { id: 'pt9-1', text: '限時 60 分鐘模擬：國文短文 (500字) ＋ 英文單選配速演練', meta: '平日 · 1.5h', target: { tab: 'guides', subject: 'cneng', id: 'cneng-1', label: '前往短文' } },
          { id: 'pt9-2', text: '限時 90 分鐘手寫模擬：資訊系統安全管理概要＋通訊與網路安全概要', meta: '假日 · 3h', target: { tab: 'essays', subject: 'all', label: '前往申論' } },
        ],
      },
      {
        id: 'pw10',
        label: '第 10 週 (3/5～3/11)｜弱點清單與選擇題錯題 100% 清零',
        tasks: [
          { id: 'pt10-1', text: '清空【共同科目刷題】所有「錯題重練專區」，郵政三法與金融科技力拚滿分', meta: '平日 · 1.5h', target: { tab: 'quiz', mode: 'wrong', label: '清空錯題' } },
          { id: 'pt10-2', text: '掃描「⭐ 弱點標記」講義清單與 4 題金融 AI 資安押題關鍵字', meta: '假日 · 2h', target: { tab: 'guides', subject: 'weak', label: '前往弱點' } },
        ],
      },
      {
        id: 'pw11',
        label: '第 11 週 (3/12～3/21)｜終極倒數：口訣快背與 3/21 初試上陣！',
        tasks: [
          { id: 'pt11-1', text: '考前 7 天：每天聽 2 集 Podcast 複習口訣，絕不碰冷門新題', meta: '3/12～3/19', target: { tab: 'quiz', mode: 'random10', label: '維持手感' } },
          { id: 'pt11-2', text: '3/21 初試上考場！考後休息 3 天即可啟動「第二試口試 (30%)」自傳與擬答準備', meta: '3/21 決戰日', target: { tab: 'guides', subject: 'interview', id: 'interview-1', label: '口試攻略' } },
        ],
      },
    ],
  },
];

export const INTERVIEW_NOTE = {
  title: '🎯 考完 3/21 筆試後：無縫銜接第二試口試（占總成績 30%）＆ 7 月高考！',
  desc: '中華郵政專業職(一)的「資訊系統安全管理＋通訊與網路安全」跟 7 月高考「資通網路與安全＋資訊管理」高度重疊！3/21 先拿郵局當實戰暖身並拚直接上榜，就算進複試準備口試，底層資安實力同時也在幫你 7 月高考加分，一魚兩吃！',
};
