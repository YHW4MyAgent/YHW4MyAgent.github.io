// 科目定義與 6 個月必上學習計畫（專為資管系＋前端工程師背景量身打造）

export const SUBJECTS = [
  {
    id: 'ds',
    name: '資料結構',
    exam: '高考三級',
    type: '全申論',
    weight: '核心決勝科',
    color: '#7dd3fc',
    tip: '答案最客觀，對就是滿分！前端工程師需補強：樹的旋轉/B-Tree、圖論演算法、陣列位址計算、雜湊碰撞與時間複雜度推導。',
  },
  {
    id: 'netsec',
    name: '資通網路與安全',
    exam: '高普考共通',
    type: '全申論',
    weight: '高普雙吃王牌',
    color: '#38bdf8',
    tip: '同時考在高考與普考（概要），CP值最高！重點：SDN/NAT/子網路、EDR/MDR/WAF/NGFW、零信任、資安法、OWASP 與 LLM 資安。',
  },
  {
    id: 'db',
    name: '資料庫應用',
    exam: '高考三級',
    type: '全申論',
    weight: '資管優勢科',
    color: '#5eead4',
    tip: '資管系與工程師相對好拿分！必拿滿分題：EER 繪製、BCNF 正規化、複雜 SQL、交易隔離級別、NoSQL/JSON 與向量資料庫。',
  },
  {
    id: 'mis',
    name: '資訊管理',
    exam: '高考三級',
    type: '全申論',
    weight: 'AI時事拉分科',
    color: '#93c5fd',
    tip: '資管系本命科！擅長用框架（Porter價值鏈、交易成本、SDLC、風險管理、ISO 27001）結合生成式 AI、Deepfake 與公部門數位轉型作答。',
  },
  {
    id: 'cs',
    name: '計算機概要',
    exam: '普考四等',
    type: '全選擇 (40題)',
    weight: '普考拉分科',
    color: '#67e8f9',
    tip: '全選擇題適合通勤狂刷！重點補強：二進位補數/IEEE 754、CPU管線與快取映射、作業系統排程與死結、數位邏輯。',
  },
  {
    id: 'prog',
    name: '程式設計概要',
    exam: '普考四等',
    type: '全申論',
    weight: '前端優勢科',
    color: '#bae6fd',
    tip: '前端工程師主場！但國考常考 Java/Python/C 的 OOP 建構子順序、傳值/傳址、不准用內建函式的手寫演算法與追蹤題。',
  },
  {
    id: 'common',
    name: '共同科目',
    exam: '高普共通 (22%)',
    type: '作文＋選擇',
    weight: '守門底線科',
    color: '#94a3b8',
    tip: '策略「保底不失血」：國文背萬用結構；憲法/法緒靠通勤刷考古題；英文（國高中程度）靠高頻核心字根與閱讀定位拿基本分。',
  },
];

export const STUDY_PHASES = [
  {
    id: 'phase1',
    title: '第一階段：核心打底與知識樹建立（1月～2月・第1～8週）',
    badge: '建立架構',
    dailyRule: '平日 1.5 小時（1h 精編講義 + 0.5h 通勤刷選擇題）／假日 2 小時',
    goal: '把 4 科高考 + 2 科普考的 80% 高頻核心觀念掃過一輪，不追求死背，重在「看得懂考題在問什麼」。',
    weeks: [
      {
        id: 'w1',
        label: '第 1 週｜資料結構地基：陣列、堆疊、佇列、複雜度',
        tasks: [
          { id: 't1-1', text: '讀完【資料結構】陣列 Row/Column-Major 位址計算 + Stack/Deque', meta: '平日 Day 1-2 · 1.5h/天', target: { tab: 'guides', subject: 'ds', id: 'ds-1', label: '前往講義' } },
          { id: 't1-2', text: '讀完【資料結構】雜湊表 (Hashing)、碰撞處理與動態規劃 (DP)', meta: '平日 Day 3-4 · 1.5h/天', target: { tab: 'guides', subject: 'ds', id: 'ds-4', label: '前往講義' } },
          { id: 't1-3', text: '通勤刷題：【計算機概要】數位表示法與補數 + 【公職英文】高頻單字', meta: '每日通勤 · 20m', target: { tab: 'quiz', mode: 'cs', label: '前往刷題' } },
          { id: 't1-4', text: '週末演練：動手算 114 年高考資料結構「三維陣列位址」真題', meta: '假日 · 2h', target: { tab: 'essays', subject: 'ds', id: 'e-ds-114-2', label: '前往真題' } },
        ],
      },
      {
        id: 'w2',
        label: '第 2 週｜資料結構核心：二元樹、AVL、B-Tree、Heap 與圖論',
        tasks: [
          { id: 't2-1', text: '讀完【資料結構】二元樹追蹤、AVL 旋轉、B-Tree 分裂與 Heap', meta: '平日 Day 1-3 · 1.5h/天', target: { tab: 'guides', subject: 'ds', id: 'ds-2', label: '前往講義' } },
          { id: 't2-2', text: '讀完【資料結構】圖論（BFS/DFS/Dijkstra/MST）與排序複雜度總表', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'ds', id: 'ds-3', label: '前往講義' } },
          { id: 't2-3', text: '週末演練：精讀 113 年資料結構「Quick Sort 最壞推導」真題擬答', meta: '假日 · 2h', target: { tab: 'essays', subject: 'ds', id: 'e-ds-113-2', label: '前往真題' } },
        ],
      },
      {
        id: 'w3',
        label: '第 3 週｜資料庫應用核心：EER 模型與 BCNF 正規化',
        tasks: [
          { id: 't3-1', text: '讀完【資料庫】EER 模型四要素與 1NF → 2NF → 3NF → BCNF 拆解', meta: '平日 Day 1-3 · 1.5h/天', target: { tab: 'guides', subject: 'db', id: 'db-1', label: '前往講義' } },
          { id: 't3-2', text: '讀完【資料庫】分散式資料庫、CAP 定理、NoSQL 與 JSON/XML 交換', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'db', id: 'db-4', label: '前往講義' } },
          { id: 't3-3', text: '週末演練：精讀 114 年資料庫「事務隔離級別」真題擬答', meta: '假日 · 2h', target: { tab: 'essays', subject: 'db', id: 'e-db-114-2', label: '前往真題' } },
        ],
      },
      {
        id: 'w4',
        label: '第 4 週｜資料庫進階：SQL 聚合查詢、ACID、索引與復原',
        tasks: [
          { id: 't4-1', text: '讀完【資料庫】SQL 進階查詢語法寶典、B+ Tree 索引與 WAL 復原', meta: '平日 Day 1-2 · 1.5h/天', target: { tab: 'guides', subject: 'db', id: 'db-3', label: '前往講義' } },
          { id: 't4-2', text: '讀完【資料庫】ACID、4 種隔離級別（Read Committed vs Repeatable Read）與 2PL', meta: '平日 Day 3-5 · 1.5h/天', target: { tab: 'guides', subject: 'db', id: 'db-2', label: '前往講義' } },
          { id: 't4-3', text: '週末演練：手寫 114 年資料庫 SQL 訂單欠款查詢真題', meta: '假日 · 2h', target: { tab: 'essays', subject: 'db', id: 'e-db-114-3', label: '前往真題' } },
        ],
      },
      {
        id: 'w5',
        label: '第 5 週｜資通網路基礎：TCP/IP、子網路切割、NAT、SDN',
        tasks: [
          { id: 't5-1', text: '讀完【資通網路】TCP/IP、NAT 限制與解法、SDN 三層架構', meta: '平日 Day 1-2 · 1.5h/天', target: { tab: 'guides', subject: 'netsec', id: 'netsec-1', label: '前往講義' } },
          { id: 't5-2', text: '讀完【資通網路】IPv4 子網路切割實戰、路由協定與 OWASP Top 10 攻防', meta: '平日 Day 3-5 · 1.5h/天', target: { tab: 'guides', subject: 'netsec', id: 'netsec-4', label: '前往講義' } },
          { id: 't5-3', text: '週末演練：精讀 114 年資通網路「SDN 三層架構」真題擬答', meta: '假日 · 2h', target: { tab: 'essays', subject: 'netsec', id: 'e-netsec-114-1', label: '前往真題' } },
        ],
      },
      {
        id: 'w6',
        label: '第 6 週｜資訊安全核心：密碼學、防火牆、EDR/MDR、零信任',
        tasks: [
          { id: 't6-1', text: '讀完【資通安全】WAF vs NGFW vs CDN、EDR vs MDR、零信任架構 (ZTA)', meta: '平日 Day 1-2 · 1.5h/天', target: { tab: 'guides', subject: 'netsec', id: 'netsec-2', label: '前往講義' } },
          { id: 't6-2', text: '讀完【資通安全】密碼學、PKI、資安事件應變 (IRP) 與資通安全管理法', meta: '平日 Day 3-5 · 1.5h/天', target: { tab: 'guides', subject: 'netsec', id: 'netsec-3', label: '前往講義' } },
          { id: 't6-3', text: '週末演練：精讀 113 年資通安全「EDR 與 MDR」真題擬答', meta: '假日 · 2h', target: { tab: 'essays', subject: 'netsec', id: 'e-netsec-113-1', label: '前往真題' } },
        ],
      },
      {
        id: 'w7',
        label: '第 7 週｜資訊管理精華：策略模型、SDLC、風險管理與 ISO 27001',
        tasks: [
          { id: 't7-1', text: '讀完【資訊管理】Porter 價值鏈/五力、交易成本、網路效應', meta: '平日 Day 1-2 · 1.5h/天', target: { tab: 'guides', subject: 'mis', id: 'mis-1', label: '前往講義' } },
          { id: 't7-2', text: '讀完【資訊管理】SDLC、風險管理四步驟與資通系統防護分級', meta: '平日 Day 3-4 · 1.5h/天', target: { tab: 'guides', subject: 'mis', id: 'mis-2', label: '前往講義' } },
          { id: 't7-3', text: '讀完【資訊管理】委外管理 SLA、ISO 27001、雲端治理與 RTO/RPO', meta: '平日 Day 5 · 1.5h', target: { tab: 'guides', subject: 'mis', id: 'mis-3', label: '前往講義' } },
          { id: 't7-4', text: '週末演練：精讀 114 年資訊管理「Porter 價值鏈」真題擬答', meta: '假日 · 2h', target: { tab: 'essays', subject: 'mis', id: 'e-mis-114-1', label: '前往真題' } },
        ],
      },
      {
        id: 'w8',
        label: '第 8 週｜普考雙科補齊：計算機概要 & 程式設計概要',
        tasks: [
          { id: 't8-1', text: '讀完【計算機概要】補數、IEEE 754、OS 排程與死結四大條件', meta: '平日 Day 1-2 · 1.5h/天', target: { tab: 'guides', subject: 'cs', id: 'cs-1', label: '前往講義' } },
          { id: 't8-2', text: '讀完【計算機概要】CPU 管線、快取映射 (Cache Mapping) 與磁碟排程', meta: '平日 Day 3 · 1.5h', target: { tab: 'guides', subject: 'cs', id: 'cs-2', label: '前往講義' } },
          { id: 't8-3', text: '讀完【程式設計概要】OOP 建構子順序、傳值/傳址與手寫追蹤陷阱', meta: '平日 Day 4-5 · 1.5h/天', target: { tab: 'guides', subject: 'prog', id: 'prog-1', label: '前往講義' } },
          { id: 't8-4', text: '週末總檢核：完成第一輪全科隨機 10 題互動刷題', meta: '假日 · 2h', target: { tab: 'quiz', mode: 'random10', label: '前往刷題' } },
        ],
      },
    ],
  },
  {
    id: 'phase2',
    title: '第二階段：考古題實戰與申論模板化（3月～4月・第9～16週）',
    badge: '輸出訓練',
    dailyRule: '平日 1.5h（每天拆解 1 題歷屆申論＋背關鍵字）／通勤刷共同科目＆計概',
    goal: '從「看得懂」進化到「寫得出高分架構」。熟記四段式申論公式：破題定義 → 條列核心 → 比較表/圖解 → 實務結論。',
    weeks: [
      {
        id: 'w9-10',
        label: '第 9～10 週｜資料結構：圖論、排序推導與手寫演算法',
        tasks: [
          { id: 't9-1', text: '複習【資料結構】BFS/DFS、Dijkstra、Kruskal/Prim 與排序總表', meta: '第 9 週', target: { tab: 'guides', subject: 'ds', id: 'ds-3', label: '前往講義' } },
          { id: 't9-2', text: '蓋住答案手寫：二元搜尋遞迴/非遞迴程式＋複雜度推導（113真題）', meta: '第 10 週', target: { tab: 'essays', subject: 'ds', id: 'e-ds-113-3', label: '前往真題' } },
        ],
      },
      {
        id: 'w11-12',
        label: '第 11～12 週｜資料庫應用：情境建模與交易鎖定專題',
        tasks: [
          { id: 't11-1', text: '限時 30 分鐘練習：從商業需求畫出符合 BCNF 的 EER 圖並標註 PK/FK', meta: '第 11 週', target: { tab: 'guides', subject: 'db', id: 'db-1', label: '前往講義' } },
          { id: 't11-2', text: '複習【資料庫】SQL CTE 欠款查詢真題與 NoSQL/JSON 轉換', meta: '第 12 週', target: { tab: 'essays', subject: 'db', id: 'e-db-114-3', label: '前往真題' } },
        ],
      },
      {
        id: 'w13-14',
        label: '第 13～14 週｜資通網路與安全：事件應變、法規與防禦縱深',
        tasks: [
          { id: 't13-1', text: '熟背【資安】事前/事中/事後三階段控制措施＋重大資安事件應變計畫', meta: '第 13 週', target: { tab: 'guides', subject: 'netsec', id: 'netsec-3', label: '前往講義' } },
          { id: 't13-2', text: '演練【資安】EDR/MDR 與 OWASP Top 10 Web 弱點攻防', meta: '第 14 週', target: { tab: 'guides', subject: 'netsec', id: 'netsec-4', label: '前往講義' } },
        ],
      },
      {
        id: 'w15-16',
        label: '第 15～16 週｜資訊管理＋普考程式設計：跨科整合演練',
        tasks: [
          { id: 't15-1', text: '演練【資訊管理】114 年 Deepfake 對政府資安衝擊真題', meta: '第 15 週', target: { tab: 'essays', subject: 'mis', id: 'e-mis-114-3', label: '前往真題' } },
          { id: 't15-2', text: '計時手寫【普考程式設計】113 年無套件進位轉換真題＋複習追蹤陷阱', meta: '第 16 週', target: { tab: 'essays', subject: 'prog', id: 'e-prog-113-1', label: '前往真題' } },
        ],
      },
    ],
  },
  {
    id: 'phase3',
    title: '第三階段：AI 時代必考趨勢與弱點補強（5月～6月中・第17～22週）',
    badge: '必考押題',
    dailyRule: '平日 1.5～2h（專攻 AI 預測申論＋錯題本清空）／週末做 1 科完整 4 題模擬',
    goal: '把近 1～2 年最可能命題的生成式 AI、LLM 資安、RAG、Deepfake、後量子密碼全部內化成自己的萬用得分段落！',
    weeks: [
      {
        id: 'w17-18',
        label: '第 17～18 週｜AI × 資安 × 資管：公部門 AI 治理與 LLM 風險',
        tasks: [
          { id: 't17-1', text: '熟背【AI 預測】OWASP Top 10 for LLM（Prompt Injection、模型中毒、資料外洩）', meta: '第 17 週', target: { tab: 'ai', id: 'ai-1', label: '前往 AI 預測' } },
          { id: 't17-2', text: '熟背【AI 預測】行政院生成式 AI 參考指引與公部門治理規範', meta: '第 18 週', target: { tab: 'ai', id: 'ai-3', label: '前往 AI 預測' } },
        ],
      },
      {
        id: 'w19-20',
        label: '第 19～20 週｜AI × 資料庫 × 資安：RAG、Vector DB、PQC',
        tasks: [
          { id: 't19-1', text: '精讀【AI 預測】向量資料庫 (Vector DB) 與 RDB 比較＋RAG 架構', meta: '第 19 週', target: { tab: 'ai', id: 'ai-2', label: '前往 AI 預測' } },
          { id: 't19-2', text: '精讀【AI 預測】後量子密碼 (PQC) 與 AI 輔助開發 (SDLC) 治理', meta: '第 20 週', target: { tab: 'ai', id: 'ai-4', label: '前往 AI 預測' } },
        ],
      },
      {
        id: 'w21-22',
        label: '第 21～22 週｜共同科目拉分＋弱點清單總清倉',
        tasks: [
          { id: 't21-1', text: '精讀【共同科目】國文四段萬用模板＋憲法與法緒必背數字速記', meta: '第 21 週', target: { tab: 'guides', subject: 'common', id: 'common-2', label: '前往講義' } },
          { id: 't21-2', text: '精讀【共同科目】公職英文高頻字根文法公式＋清空「錯題重練專區」', meta: '第 22 週', target: { tab: 'guides', subject: 'common', id: 'common-3', label: '前往講義' } },
        ],
      },
    ],
  },
  {
    id: 'phase4',
    title: '第四階段：考前 30 天限時手寫模擬＆終極衝刺（6月中～7月初・第23～26週）',
    badge: '必上衝刺',
    dailyRule: '平日 2h（只看關鍵字與錯題）／假日完全比照考場 2 小時手寫 4 題申論',
    goal: '訓練配速（每題 25～30 分鐘、絕不留白）、手寫版面整齊度，以及考前 7 天高頻關鍵字快速掃描。',
    weeks: [
      {
        id: 'w23-24',
        label: '第 23～24 週｜全真模擬考（紙筆限時 120 分鐘）',
        tasks: [
          { id: 't23-1', text: '週末模擬：資料結構（2h）＋資料庫應用（2h）全紙筆限時作答', meta: '第 23 週', target: { tab: 'essays', subject: 'ds', label: '前往真題' } },
          { id: 't23-2', text: '週末模擬：資通網路與安全（2h）＋資訊管理（2h）全紙筆限時作答', meta: '第 24 週', target: { tab: 'essays', subject: 'netsec', label: '前往真題' } },
        ],
      },
      {
        id: 'w25-26',
        label: '第 25～26 週｜考前 14 天：關鍵字快背＆調整作息',
        tasks: [
          { id: 't25-1', text: '掃描「⭐ 弱點標記」講義清單與 AI 必考預測 5 大題關鍵字', meta: '第 25 週', target: { tab: 'guides', subject: 'weak', label: '前往弱點' } },
          { id: 't25-2', text: '清空選擇題錯題本，調整作息早睡早起，準備上考場！', meta: '第 26 週 · 7月初應試', target: { tab: 'quiz', mode: 'wrong', label: '前往錯題' } },
        ],
      },
    ],
  },
];

export const LOCAL_EXAM_NOTE = {
  title: '📌 12 月地方特考（雙重保險延伸策略）',
  desc: '7 月高普考結束後，休息 2 週即可無縫銜接 12 月地方特考三等／四等（考科完全相同！）。8～11 月把 7 月剛考完的 116 年高普考新題檢討完，針對弱科加強手寫演練，錄取率將大幅翻倍。',
};
