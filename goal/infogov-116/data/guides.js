// 全科精編講義（免買磚頭書 22 篇完整高頻必考核心精華）

export const STUDY_GUIDES = [
  // ==================== 1. 資料結構 (4 篇) ====================
  {
    id: 'ds-1',
    subject: 'ds',
    title: '陣列位址計算、堆疊 (Stack) 與佇列 (Queue / Deque)',
    stars: 3,
    tags: ['113真題', '114真題', '必拿計算題'],
    summary: '國考最愛出「三維陣列 Row/Column-Major 位址計算」與「Stack/Deque 合法輸出排列」。公式背熟就能穩拿 20～25 分。',
    sections: [
      {
        heading: '1. 三維陣列 A[D1][D2][D3] 位址公式（0-based，元素大小 s bytes）',
        points: [
          '<strong>Row-Major（以列為主，C/Java/Python）</strong>：最右邊維度變化最快。<br/><code>Addr(A[i][j][k]) = Base + ((i × D2 × D3) + (j × D3) + k) × s</code>',
          '<strong>Column-Major（以行為主，Fortran/MATLAB）</strong>：最左邊維度變化最快。<br/><code>Addr(A[i][j][k]) = Base + ((k × D1 × D2) + (j × D1) + i) × s</code>',
          '<strong>判別技巧（114高考考法）</strong>：給你兩點位址，算「位址差 ÷ s = 元素索引差」，代入兩種公式驗證哪一個吻合即可！',
        ],
      },
      {
        heading: '2. Stack 合法輸出序列與卡特蘭數 (Catalan Number)',
        points: [
          '依序 Push <code>1, 2, ..., n</code>，任意時機 Pop，總共有 <code>C(n) = (1/(n+1)) × C(2n, n)</code> 種合法輸出（n=3 有 5 種；n=4 有 14 種，113高考直接考列出這 14 種）。',
          '<strong>快速判斷不合法規則</strong>：若輸出中出現「大 → 最小 → 次小」（如 <code>3, 1, 2</code>），一定不合法！',
          '<strong>中序轉後序 (Infix → Postfix)</strong>：運算元直接輸出；運算子進 Stack，遇到優先權 ≥ 自己者先 Pop 出來；遇到 <code>)</code> 則一路 Pop 到 <code>(</code>。',
        ],
      },
    ],
    mnemonic: '💡 速記口訣：Row-Major 看右邊（k 係數為 1）；Stack 不合法看「3-1-2 模式」；Catalan 數背前五個：1, 2, 5, 14, 42。',
  },
  {
    id: 'ds-2',
    subject: 'ds',
    title: '二元樹、AVL 樹、B-Tree 與 Heap 完整比較',
    stars: 3,
    tags: ['年年必考', '113真題', '114真題'],
    summary: '樹結構占資料結構 35% 以上配分！必考：前後序還原樹、AVL 四種旋轉、B-Tree (Order m) 插入分裂與刪除合併。',
    sections: [
      {
        heading: '1. 二元樹追蹤與唯一性判斷',
        points: [
          '<strong>中序 (Inorder) ＋ 前序 (Preorder)</strong> 或 <strong>中序 ＋ 後序 (Postorder)</strong> → 可<strong>唯一</strong>還原一棵二元樹。',
          '<strong>前序 ＋ 後序</strong> → 一般二元樹<strong>不唯一</strong>；但若是「<strong>嚴格/完滿二元樹（每個非葉節點必有 2 個子節點）</strong>」則唯一！（113高考真題）',
          '<strong>完滿二元樹性質</strong>：若葉節點數為 n₀、分支度為 2 的節點數為 n₂，必滿足 <code>n₀ = n₂ + 1</code>。',
        ],
      },
      {
        heading: '2. 平衡搜尋樹核心比較表',
        table: {
          headers: ['結構', '高度 / 搜尋時間', '核心維持規則', '常見考題'],
          rows: [
            ['BST（二元搜尋樹）', '最壞 O(n)，平均 O(log n)', '左 < 根 < 右', '建立、刪除（找左最大或右最小替代）'],
            ['AVL Tree', '嚴格 O(log n)', '任一節點左右子樹高差 |BF| ≤ 1', '插入後 LL / RR / LR / RL 旋轉步驟'],
            ['B-Tree (Order m)', 'O(log_m n)，適合磁碟 I/O', '每節點最多 m-1 個 key、最少 ⌈m/2⌉-1 個；所有葉同高', 'Order 3 或 Order 5 依序插入分裂過程（114真題）'],
            ['B+ Tree', 'O(log_m n)，範圍查詢極快', '所有資料皆存於葉節點，且葉節點以鏈結串列相連', '資料庫索引必考！比較 B-Tree vs B+ Tree'],
            ['Max/Min Heap', '建堆 O(n)、插入刪除 O(log n)', '完全二元樹，父節點 ≥ (或 ≤) 子節點', 'Heapify、Heap Sort、Priority Queue'],
          ],
        },
      },
    ],
    workedExample: {
      title: 'B-Tree (Order 3) 插入 10, 80, 2, 9, 45, 30 完整分裂步驟 + AVL 旋轉速查',
      steps: `【一、B-Tree Order m = 3 規則】
每節點最多 m-1 = 2 個鍵值；達到 3 個鍵值即「溢位 (Overflow)」，取中間值往上推，左右分裂！

1. 插入 10, 80 → [10, 80]（合法，未滿）
2. 插入 2     → [2, 10, 80] 溢位！中位數 10 往上提：
         [10]
        /    \\
      [2]    [80]
3. 插入 9     → 比 10 小進左子節點 → [2, 9]
4. 插入 45    → 比 10 大進右子節點 → [45, 80]
5. 插入 30    → 比 10 大進右子節點 → [30, 45, 80] 溢位！中位數 45 往上提：
         [10, 45]
        /    |    \\
    [2, 9]  [30]  [80]   ← 所有葉節點保持同一高度！

【二、AVL Tree 四種旋轉（由上往下看失衡節點 A）】
• LL 型（插在左子樹之左）→ 對 A 做「右旋」
• RR 型（插在右子樹之右）→ 對 A 做「左旋」
• LR 型（插在左子樹之右）→ 先對 A.left「左旋」，再對 A「右旋」
• RL 型（插在右子樹之左）→ 先對 A.right「右旋」，再對 A「左旋」`,
    },
    mnemonic: '💡 B-Tree Order m 口訣：「最多 m 個小孩、m-1 個鍵值；滿了（達到 m 個鍵）就取中間值往上推，左右一分為二！」',
  },
  {
    id: 'ds-3',
    subject: 'ds',
    title: '圖論演算法（BFS/DFS、Dijkstra、MST）與排序複雜度',
    stars: 3,
    tags: ['113真題', '時間複雜度推導'],
    summary: '排序法的時間/空間/穩定性總表與 Quick Sort 最壞情況遞迴式推導幾乎必考；圖論重點在最短路徑與最小生成樹。',
    sections: [
      {
        heading: '1. 必背排序演算法總表',
        table: {
          headers: ['演算法', '最佳', '平均', '最壞', '空間', '穩定性'],
          rows: [
            ['Insertion Sort', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', '穩定'],
            ['Quick Sort', 'O(n log n)', 'O(n log n)', 'O(n²)', 'O(log n)', '不穩定'],
            ['Merge Sort', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', '穩定'],
            ['Heap Sort', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(1)', '不穩定'],
            ['Radix Sort', 'O(d(n+k))', 'O(d(n+k))', 'O(d(n+k))', 'O(n+k)', '穩定'],
          ],
        },
      },
      {
        heading: '2. 圖論五大經典演算法',
        points: [
          '<strong>BFS（廣度優先，Queue）</strong>：無權重圖最短路徑，時間 O(V+E)。',
          '<strong>DFS（深度優先，Stack/遞迴）</strong>：拓樸排序 (Topological Sort)、強連通分量 (SCC)、偵測環，時間 O(V+E)。',
          '<strong>Dijkstra（單源最短路徑）</strong>：Greedy，<strong>不可有負權重邊</strong>；Min-Heap 時間 O((V+E) log V)。若有負邊改用 <strong>Bellman-Ford</strong> O(VE)。',
          '<strong>Floyd-Warshall（全點對最短路徑）</strong>：Dynamic Programming，可處理負邊（不可有負環），時間 O(V³)。',
          '<strong>最小生成樹 MST</strong>：<strong>Kruskal</strong>（按邊權重由小到大挑＋Union-Find，適合稀疏圖） vs <strong>Prim</strong>（從一點往外擴張，適合稠密圖）。',
        ],
      },
    ],
    workedExample: {
      title: 'Dijkstra 單源最短路徑手算填表法（從起點 A 到各點）',
      steps: `假設有向圖邊權重：A→B(4), A→C(2), C→B(1), B→D(5), C→D(8), C→E(10), D→E(2)

步驟 | 選出最小未訪點 | dist[A] | dist[B] | dist[C] | dist[D] | dist[E] | 鬆弛更新說明
-----|----------------|---------|---------|---------|---------|---------|----------------
初始 | -              | 0       | ∞       | ∞       | ∞       | ∞       | 起點距離設為 0
 1   | A (0)          | [0]     | 4       | 2       | ∞       | ∞       | 更新 B=4, C=2
 2   | C (2)          | [0]     | 3 (↓)   | [2]     | 10      | 12      | C→B: 2+1=3 < 4 更新!
 3   | B (3)          | [0]     | [3]     | [2]     | 8 (↓)   | 12      | B→D: 3+5=8 < 10 更新!
 4   | D (8)          | [0]     | [3]     | [2]     | [8]     | 10 (↓)  | D→E: 8+2=10 < 12 更新!
 5   | E (10)         | [0]     | [3]     | [2]     | [8]     | [10]    | 全部完成！

▶ 考場作答心法：只要畫出這張「逐步鬆弛表」，即使最後一行手誤算錯，閱卷老師也會給 85% 以上步驟分！`,
    },
    mnemonic: '💡 排序穩定性口訣：「快選希堆不穩定」（Quick, Selection, Shell, Heap 不穩定；其他 Merge, Insertion, Bubble, Radix 皆穩定）。',
  },
  {
    id: 'ds-4',
    subject: 'ds',
    title: '雜湊表 (Hashing)、碰撞處理與動態規劃 (DP) / 貪婪法',
    stars: 3,
    tags: ['高頻必考', '演算法策略'],
    summary: '雜湊碰撞解決方法（開放定址 vs 鏈結法）是資料結構最常考的手算題之一；DP 與 Greedy 的差異也是常考申論。',
    sections: [
      {
        heading: '1. 雜湊碰撞 (Collision) 四大解決方案比較',
        table: {
          headers: ['方法', '探測公式 / 機制', '優缺點與考點'],
          rows: [
            ['線性探測 (Linear Probing)', '(h(k) + i) mod m', '實作簡單，但容易產生嚴重「一次群集 (Primary Clustering)」'],
            ['二次探測 (Quadratic Probing)', '(h(k) + c₁i + c₂i²) mod m', '消除一次群集，但仍有「二次群集」，且未必能探測所有槽位'],
            ['雙重雜湊 (Double Hashing)', '(h₁(k) + i · h₂(k)) mod m', '分布最均勻，注意 h₂(k) 不可為 0 且須與表長 m 互質'],
            ['鏈結法 (Separate Chaining)', '每個槽位接一條 Linked List', '裝載因子 α = n/m 可大於 1，刪除容易，平均搜尋 O(1 + α)'],
          ],
        },
      },
      {
        heading: '2. 動態規劃 (DP) vs 貪婪法 (Greedy) vs 分治法 (Divide & Conquer)',
        points: [
          '<strong>分治法 (D&C)</strong>：將問題拆為「獨立無重疊」子問題（如 Merge Sort、Quick Sort）。',
          '<strong>動態規劃 (DP)</strong>：具備「<strong>最佳子結構</strong>」＋「<strong>重疊子問題</strong>」，透過記憶化/表格自底向上求解。必考經典：<strong>0/1 背包問題</strong>、<strong>最長共同子序列 (LCS)</strong>、<strong>矩陣鏈乘</strong>。',
          '<strong>貪婪法 (Greedy)</strong>：每步做當下局部最佳選擇（無須回溯），具備貪婪選擇性質。必考經典：<strong>分數背包問題</strong>、<strong>Huffman 編碼</strong>、<strong>Dijkstra / Prim / Kruskal</strong>。',
        ],
      },
    ],
    workedExample: {
      title: '雜湊表大小 m = 7，h(k) = k mod 7，依序插入 10, 17, 24, 3（線性探測）',
      steps: `1. 插入 10：10 mod 7 = 3 → 放入槽位 [3]
2. 插入 17：17 mod 7 = 3（碰撞！）→ 線性往後找 (3+1) mod 7 = 4 → 放入 [4]
3. 插入 24：24 mod 7 = 3（碰撞！）→ 試 [4] (滿) → 試 [5] (空) → 放入 [5]
4. 插入 3 ：3  mod 7 = 3（碰撞！）→ 試 [4],[5] (滿) → 試 [6] (空) → 放入 [6]

最終雜湊表：[0:空] [1:空] [2:空] [3:10] [4:17] [5:24] [6:3]
▶ 觀察：3,4,5,6 連成一整塊，這就是「一次群集 (Primary Clustering)」現象！
▶ 若改用雙重雜湊 h2(k) = 5 - (k mod 5)，可讓步長分散，大幅降低碰撞次數。`,
    },
    mnemonic: '💡 背包問題區分：「0/1 背包不可切 → 用 DP；分數背包可切 → 用 Greedy（依 CP 值 價值/重量 排序）！」',
  },

  // ==================== 2. 資通網路與安全 (4 篇) ====================
  {
    id: 'netsec-1',
    subject: 'netsec',
    title: '網路核心：TCP/IP、NAT 限制與 SDN 軟體定義網路架構',
    stars: 3,
    tags: ['114真題', '高普雙吃'],
    summary: '114年高考直接考了 SDN 三層架構與 NAT 限制解法！這塊是網路篇最核心的送分題。',
    sections: [
      {
        heading: '1. SDN（軟體定義網路）三層架構與核心理念',
        points: [
          '<strong>核心理念</strong>：將「<strong>控制平面 (Control Plane)</strong>」與「<strong>資料平面 (Data Plane)</strong>」分離，實現集中式控制與可程式化。',
          '<strong>應用層</strong>：防火牆、負載平衡、流量工程，透過 <strong>北向介面 (Northbound API, RESTful)</strong> 與控制層溝通。',
          '<strong>控制層</strong>：SDN 控制器（網路大腦），透過 <strong>南向介面 (Southbound API, OpenFlow)</strong> 下發流表 (Flow Table)。',
          '<strong>基礎設施層（資料層）</strong>：交換器單純依流表高速轉發封包。',
        ],
      },
      {
        heading: '2. NAT（網路位址轉譯）對內部服務外部化的限制與解法',
        points: [
          '<strong>限制 1：無法主動由外向內建立連線</strong> → 解法：設定 <strong>靜態 NAT / Port Forwarding</strong> 或改用 <strong>反向代理 (Reverse Proxy) / DMZ</strong>。',
          '<strong>限制 2：破壞端對端協定與內嵌 IP 的應用（FTP、SIP、IPsec AH）</strong> → 解法：啟用 <strong>ALG</strong>、使用 <strong>NAT-T (UDP 4500)</strong>、或升級 <strong>IPv6</strong>。',
        ],
      },
      {
        heading: '3. TCP 擁塞控制四大階段',
        points: [
          '<strong>慢啟動 (Slow Start)</strong>：cwnd 每次 RTT 指數成長（1, 2, 4, 8...）直到達 ssthresh。',
          '<strong>擁塞避免 (Congestion Avoidance)</strong>：超過 ssthresh 後線性成長（每次 +1 MSS）。',
          '<strong>快速重傳 (Fast Retransmit)</strong>：收到 3 個重複 ACK 立即重傳，不等 Timeout。',
          '<strong>快速恢復 (Fast Recovery)</strong>：ssthresh 減半，cwnd 設為新 ssthresh 繼續線性成長（若 Timeout 則 cwnd 歸 1）。',
        ],
      },
    ],
    mnemonic: '💡 SDN 口訣：「應控資，北 REST 南 OpenFlow，控制資料要分離！」',
  },
  {
    id: 'netsec-2',
    subject: 'netsec',
    title: '現代資安防禦：EDR/MDR、WAF/NGFW/CDN 與零信任 (ZTA)',
    stars: 3,
    tags: ['113真題', '114真題', '必背比較表'],
    summary: '這兩年國考非常偏好「現代企業與政府實戰防禦架構」，把這些縮寫的定義、差異與協作效益背起來，幾乎年年派上用場！',
    sections: [
      {
        heading: '1. 防禦工具黃金比較表',
        table: {
          headers: ['技術', '防護層級 / 對象', '核心機制', '關鍵效益'],
          rows: [
            ['EDR（端點偵測與回應）', '端點主機（PC/Server）', '持續監控程序行為、檔案異動、端點隔離與取證', '防禦無檔案攻擊、勒索軟體橫向移動'],
            ['MDR（託管偵測與回應）', '委外資安服務（人＋工具）', '由 7×24 專業資安團隊結合 EDR/SIEM 進行威脅獵捕與應變', '解決機關資安人力與專業不足問題'],
            ['WAF（網頁應用防火牆）', 'OSI 第 7 層 (HTTP/HTTPS)', '深度解析網頁封包，阻擋 SQLi、XSS、CSRF 等 OWASP 攻擊', '專精保護 Web 應用程式與 API'],
            ['NGFW（次世代防火牆）', 'OSI 第 3～7 層', '封包過濾＋IPS＋深度封包檢測 (DPI)＋應用程式識別', '保護整體內外網邊界與內網分段'],
            ['CDN + WAF 整合', '全球邊緣節點', '邊緣快取加速＋吸收大流量 DDoS＋在邊緣過濾惡意網頁請求', '隱藏源站真實 IP、大幅減輕源站負載'],
          ],
        },
      },
      {
        heading: '2. 零信任架構 (Zero Trust Architecture, ZTA) 三大核心（數位發展部標準）',
        points: [
          '<strong>原則</strong>：「永不信任，一律驗證（Never Trust, Always Verify）」，打破傳統內網安全假設。',
          '<strong>三大核心機制</strong>：① <strong>身分鑑別</strong>（MFA/FIDO2 強驗證）、② <strong>設備鑑別</strong>（確認端點健康與合規）、③ <strong>信任推斷</strong>（依情境風險動態授權最小權限）。',
        ],
      },
    ],
    mnemonic: '💡 政府零信任三支柱口訣：「身、設、信」（身分鑑別、設備鑑別、信任推斷）！',
  },
  {
    id: 'netsec-3',
    subject: 'netsec',
    title: '密碼學、PKI、資安事件應變 (IRP) 與資通安全管理法',
    stars: 3,
    tags: ['113真題', '114真題', '法規必考'],
    summary: '掌握密碼學五大安全目標（CIA＋不可否認＋鑑別），以及 NIST 資安事件應變生命週期與台灣資安等級分級辦法。',
    sections: [
      {
        heading: '1. 密碼學與數位簽章核心',
        points: [
          '<strong>對稱加密（AES-256）</strong>：加解密同金鑰、速度快，適合大量資料，缺點是金鑰配送困難。',
          '<strong>非對稱加密（RSA / ECC）</strong>：公鑰加密私鑰解（保機密性）；私鑰簽章公鑰驗（保<strong>完整性、身分鑑別、不可否認性</strong>）。',
          '<strong>混合式加密（TLS 1.3）</strong>：用非對稱（ECDHE）安全交換對稱金鑰（具備前向保密 PFS），再用 AES-GCM 高速加密資料。',
          '<strong>PKI（公開金鑰基礎建設）</strong>：由憑證授權中心 (CA) 簽發 X.509 數位憑證，將「公鑰」與「實體身分」綁定，防止中間人攻擊 (MITM)；透過 CRL 或 OCSP 驗證憑證是否撤銷。',
        ],
      },
      {
        heading: '2. 資安事件應變（事前、事中、事後 / NIST SP 800-61）',
        points: [
          '<strong>事前（準備與預防）</strong>：資產盤點、風險評估、弱點掃描/滲透測試、3-2-1 離線備份、社交工程演練、制定 IRP 與 BCP。',
          '<strong>事中（偵測、遏止、根除）</strong>：SIEM/SOC 告警、網路隔離阻斷橫向移動、<strong>知悉後 1 小時內通報</strong>、保留數位證據並清除惡意程式。',
          '<strong>事後（復原與檢討）</strong>：從乾淨備份還原並驗證、修補漏洞、根因分析報告 (RCA)、更新防禦規則。',
        ],
      },
    ],
    mnemonic: '💡 資安法通報時限：「知悉起 1 小時內通報」；重大（3、4級）應於 36 小時內完成損害控制或復原！',
  },
  {
    id: 'netsec-4',
    subject: 'netsec',
    title: 'IPv4 子網路切割實戰、路由協定與 OWASP Top 10 Web 弱點攻防',
    stars: 3,
    tags: ['前端優勢科', '高頻實務題'],
    summary: 'CIDR 子網路切割常出在計概與資通網路；OWASP Top 10 網頁弱點則是前端工程師最容易寫出高深度實務防禦的拿分題！',
    sections: [
      {
        heading: '1. IPv4 CIDR 子網路切割 3 步驟 SOP',
        points: [
          '<strong>步驟 1（算主機位元 h）</strong>：若需容納 N 台主機，找最小 h 使 <code>2^h - 2 ≥ N</code>（扣掉全 0 網路位址與全 1 廣播位址）。',
          '<strong>步驟 2（算前綴長度）</strong>：新遮罩為 <code>/(32 - h)</code>，每段網段區塊大小為 <code>2^h</code>。',
          '<strong>範例</strong>：將 <code>192.168.1.0/24</code> 切給 4 個部門，每部門最多 60 台 → 需 h=6（2⁶-2=62≥60），遮罩為 <code>/26</code>（255.255.255.192），四段分別為 .0、.64、.128、.192。',
        ],
      },
      {
        heading: '2. 路由協定比較：RIP vs OSPF vs BGP',
        table: {
          headers: ['協定', '分類', '演算法 / 度量值', '適用範圍'],
          rows: [
            ['RIP', '內部 (IGP) / 距離向量', 'Bellman-Ford / 跳數 (Hop Count, 上限 15)', '小型單純網路'],
            ['OSPF', '內部 (IGP) / 鏈路狀態', 'Dijkstra (SPF) / 頻寬成本 (Cost)', '中大型企業與政府自治系統內部'],
            ['BGP', '外部 (EGP) / 路徑向量', 'AS-Path 屬性與商業政策', '網際網路不同自治系統 (AS) 間骨幹路由'],
          ],
        },
      },
      {
        heading: '3. OWASP Top 10 必考四大 Web 弱點與修補',
        points: [
          '<strong>SQL Injection</strong>：攻擊者注入惡意 SQL 片段 → 防禦：<strong>參數化查詢 (Prepared Statements)</strong>、最小權限 DB 帳號、輸入白名單驗證。',
          '<strong>XSS（跨站腳本）</strong>：注入惡意 JS 竊取 Cookie/Session → 防禦：<strong>輸出編碼 (Output Encoding)</strong>、設定 <strong>CSP (Content-Security-Policy)</strong>、Cookie 加 <code>HttpOnly</code>。',
          '<strong>CSRF（跨站請求偽造）</strong>：誘騙已登入使用者在不知情下送出請求 → 防禦：<strong>CSRF Token (Synchronizer Token)</strong>、Cookie 設定 <code>SameSite=Strict/Lax</code>、驗證 Origin/Referer。',
          '<strong>Broken Access Control / IDOR</strong>：修改 URL 參數（如 <code>?userId=102</code>）越權存取他人資料 → 防禦：<strong>後端每次請求皆須驗證身分與物件擁有權 (RBAC/ABAC)</strong>，絕不信任前端傳入之權限欄位。',
        ],
      },
    ],
    workedExample: {
      title: 'IPv4 VLSM 可變長度子網路切割實戰（192.168.10.0/24 切給 3 部門）',
      steps: `需求：研發部 100 台、業務部 50 台、人資部 20 台（口訣：一定要「由大到小」切！）

1. 研發部 (100台)：2^7 - 2 = 126 ≥ 100 → h = 7 → 遮罩 /25 (區塊 128)
   • 網段：192.168.10.0/25（可用 .1 ~ .126，廣播 .127）

2. 業務部 (50台) ：2^6 - 2 = 62 ≥ 50  → h = 6 → 遮罩 /26 (區塊 64)
   • 網段：192.168.10.128/26（可用 .129 ~ .190，廣播 .191）

3. 人資部 (20台) ：2^5 - 2 = 30 ≥ 20  → h = 5 → 遮罩 /27 (區塊 32)
   • 網段：192.168.10.192/27（可用 .193 ~ .222，廣播 .223）

▶ 剩餘未分配空間：192.168.10.224 ~ .255（還剩 32 個位址可留待未來擴充）`,
    },
    mnemonic: '💡 OWASP 黃金修補四對應：「SQLi → 參數化查詢；XSS → 輸出編碼＋CSP＋HttpOnly；CSRF → Token＋SameSite；IDOR → 後端權限驗證」。',
  },

  // ==================== 3. 資料庫應用 (4 篇) ====================
  {
    id: 'db-1',
    subject: 'db',
    title: 'EER 模型塑模與正規化（1NF → 2NF → 3NF → BCNF）',
    stars: 3,
    tags: ['113真題', '114真題', '連兩年必考'],
    summary: '113 與 114 年高考連續兩年考了「EER 模型四要素」與「BCNF 設計」！這題投資報酬率超高，一定要滾瓜爛熟。',
    sections: [
      {
        heading: '1. EER 模型四大塑模要素',
        points: [
          '<strong>個體 (Entity)</strong>：真實世界中可獨立辨識的物件（分強個體與弱個體）。',
          '<strong>屬性 (Attribute)</strong>：簡單/複合、單值/多值、儲存/衍生屬性。',
          '<strong>關係 (Relationship)</strong>：須標註基數比 (1:1, 1:N, M:N) 與參與限制 (min..max)。',
          '<strong>父子型態關係 (Supertype/Subtype)</strong>：繼承概念，標註互斥/重疊 (Disjoint/Overlap) 與完全/部分 (Total/Partial)。',
        ],
      },
      {
        heading: '2. 正規化逐階檢核表',
        table: {
          headers: ['階級', '消除的異常 / 相依', '白話判斷標準'],
          rows: [
            ['1NF', '重複群組、多值屬性', '每個欄位皆為不可再分的單一原子值 (Atomic)'],
            ['2NF', '部分函數相依 (Partial FD)', '非鍵屬性不可只依賴「複合主鍵的一部分」'],
            ['3NF', '遞移函數相依 (Transitive FD)', '非鍵屬性不可依賴另一個非鍵屬性（A→B→C）'],
            ['BCNF', '所有非平凡相依決定子皆為超鍵', '比 3NF 更嚴格：連主鍵屬性都不能依賴非超鍵欄位'],
          ],
        },
      },
    ],
    workedExample: {
      title: '汽車保修紀錄拆解至 BCNF 完整步驟（113 高考真題同型）',
      steps: `原始未正規化表格：
Repair(OrderID, Date, PlateNo, OwnerName, OwnerPhone, TechID, TechName, [PartID, PartName, Qty, UnitPrice])

• 1NF（消除重複群組 [Part...]，拆出明細表）：
  RepairOrder(OrderID [PK], Date, PlateNo, OwnerName, OwnerPhone, TechID, TechName)
  RepairDetail(OrderID [PK,FK], PartID [PK], PartName, Qty, UnitPrice)

• 2NF（消除部分相依：PartName, UnitPrice 只依賴 PartID，不依賴 OrderID）：
  Part(PartID [PK], PartName, UnitPrice)
  RepairDetail(OrderID [PK,FK], PartID [PK,FK], Qty)

• 3NF / BCNF（消除遞移相依：OrderID→PlateNo→OwnerName/Phone；OrderID→TechID→TechName）：
  CustomerCar(PlateNo [PK], OwnerName, OwnerPhone)
  Technician(TechID [PK], TechName)
  RepairOrder(OrderID [PK], Date, PlateNo [FK], TechID [FK])
  Part(PartID [PK], PartName, UnitPrice)
  RepairDetail(OrderID [PK,FK], PartID [PK,FK], Qty)

▶ 檢查：每張表的所有決定子皆為超鍵，完全符合 BCNF 且無冗餘更新異常！`,
    },
    mnemonic: '💡 正規化必殺口訣：「1 原、2 全、3 不遞、BC 決定子必超鍵！」',
  },
  {
    id: 'db-2',
    subject: 'db',
    title: '交易管理 (ACID)、隔離級別與並行控制 (2PL / MVCC)',
    stars: 3,
    tags: ['114真題', '高頻觀念題'],
    summary: '114年高考直接考「Read Committed vs Repeatable Read」及為何預設不用 Serializable！',
    sections: [
      {
        heading: '1. ACID 四大特性與維護機制',
        points: [
          '<strong>Atomicity（單元性）</strong>：全做或全不做（Recovery Manager + Undo Log）。',
          '<strong>Consistency（一致性）</strong>：交易前後維持完整性約束。',
          '<strong>Isolation（隔離性）</strong>：並行交易互不干擾（2PL 鎖定 / MVCC）。',
          '<strong>Durability（永久性）</strong>：Commit 後當機資料也不遺失（WAL + Redo Log）。',
        ],
      },
      {
        heading: '2. ANSI SQL 四種隔離級別對照表',
        table: {
          headers: ['隔離級別', 'Dirty Read (髒讀)', 'Non-Repeatable Read (不可重複讀)', 'Phantom Read (幻讀)'],
          rows: [
            ['Read Uncommitted', '可能發生', '可能發生', '可能發生'],
            ['Read Committed (多數預設)', '防止', '可能發生', '可能發生'],
            ['Repeatable Read (InnoDB預設)', '防止', '防止', '可能發生'],
            ['Serializable', '防止', '防止', '防止'],
          ],
        },
      },
      {
        heading: '3. 兩階段鎖定協定 (2PL) 與嚴格 2PL (Strict 2PL)',
        points: [
          '<strong>成長階段 (Growing)</strong>：只能取得鎖，不能釋放鎖；<strong>萎縮階段 (Shrinking)</strong>：只能釋放鎖，不能再取得新鎖 → 保證衝突可序列化 (Conflict Serializable)。',
          '<strong>嚴格 2PL (Strict 2PL)</strong>：所有排他鎖 (X-Lock) 必須等到交易 Commit/Abort 才釋放，可額外防止「連鎖回復 (Cascading Rollback)」。',
        ],
      },
    ],
    mnemonic: '💡 異常記憶順序：「髒 → 不重 → 幻」，隔離等級每升一階就消滅一個！',
  },
  {
    id: 'db-3',
    subject: 'db',
    title: 'SQL 進階查詢語法寶典、B+ Tree 索引最佳化與 WAL 復原機制',
    stars: 3,
    tags: ['114真題', '實作必拿分'],
    summary: 'SQL 手寫題每年必占 20～30 分！掌握執行順序、CTE、Window Functions、索引失效陷阱與當機復原 Log。',
    sections: [
      {
        heading: '1. SQL 邏輯執行順序與避坑指南',
        points: [
          '<strong>執行順序</strong>：<code>FROM / JOIN</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <code>SELECT</code> → <code>DISTINCT</code> → <code>ORDER BY</code> → <code>LIMIT</code>。',
          '<strong>WHERE vs HAVING</strong>：WHERE 在分組前過濾單筆資料（不可用 SUM/COUNT）；HAVING 在 GROUP BY 後過濾彙總結果。',
          '<strong>多表聚合防膨脹（114真題必殺技）</strong>：若同時 JOIN 兩張 1:N 子表（如 Orders 與 Payments），直接 SUM 會造成重複加總，務必先用 <strong>CTE (WITH ...)</strong> 分別彙總再 JOIN，並用 <code>COALESCE(val, 0)</code> 處理 NULL！',
        ],
      },
      {
        heading: '2. 索引最佳化與當機復原 (ARIES / WAL)',
        points: [
          '<strong>聚簇索引 (Clustered Index)</strong>：葉節點直接存實際資料列（每表僅能有一個，通常是主鍵）；<strong>非聚簇索引</strong>葉節點存主鍵/指標（需回表查詢，除非達成覆蓋索引 Covering Index）。',
          '<strong>索引失效常見原因</strong>：在索引欄位上套用函式（如 <code>YEAR(OrderDate) = 2025</code>）、<code>LIKE \'%abc\'</code> 前導萬用字元、複合索引違反最左前綴原則。',
          '<strong>預寫式日誌 (WAL, Write-Ahead Logging)</strong>：修改磁碟資料頁之前，必須先將 Log 寫入磁碟。當機復原時：<strong>已 Commit 但未寫回磁碟者做 Redo；未 Commit 已寫入磁碟者做 Undo</strong>。',
        ],
      },
    ],
    mnemonic: '💡 WAL 當機復原口訣：「有 Commit 做 Redo（重做保永久）；沒 Commit 做 Undo（回復保單元）！」',
  },
  {
    id: 'db-4',
    subject: 'db',
    title: '分散式資料庫、CAP 定理、NoSQL 四大類型與 JSON/XML 交換',
    stars: 3,
    tags: ['113真題', '現代架構必考'],
    summary: '113年高考直接要求將正規化資料表轉成 JSON 與 XML！同時 CAP 定理與 NoSQL 四大分類幾乎每兩年考一次。',
    sections: [
      {
        heading: '1. CAP 定理與 BASE 原則',
        points: [
          '<strong>CAP 定理</strong>：分散式系統在網路分區 (Partition Tolerance, P) 必然發生時，只能在 <strong>一致性 (Consistency, C)</strong> 與 <strong>可用性 (Availability, A)</strong> 之間二選一（CP 如 HBase/ZooKeeper；AP 如 Cassandra/DynamoDB）。',
          '<strong>ACID vs BASE</strong>：傳統 RDB 強調 ACID 強一致性；大型分散式 NoSQL 常採 BASE（Basically Available 基本可用、Soft state 軟狀態、Eventual consistency 最終一致性）。',
        ],
      },
      {
        heading: '2. NoSQL 四大類型比較',
        table: {
          headers: ['類型', '代表產品', '資料結構與適用情境'],
          rows: [
            ['Key-Value（鍵值）', 'Redis, DynamoDB', '極速記憶體讀寫；適合快取、Session、排行榜'],
            ['Document（文件）', 'MongoDB', 'JSON/BSON 彈性綱要；適合電商商品目錄、CMS、日誌'],
            ['Column-Family（寬欄）', 'Cassandra, HBase', '高寫入吞吐、水平擴展；適合 IoT 時序資料、大數據分析'],
            ['Graph（圖形）', 'Neo4j', '節點與邊關聯遍歷；適合社群推薦、金融反洗錢、知識圖譜'],
          ],
        },
      },
      {
        heading: '3. JSON vs XML 比較（113真題延伸）',
        points: [
          '<strong>JSON</strong>：輕量、語法簡潔、原生支援陣列與數值布林型別、解析快，現代 RESTful API 主流。',
          '<strong>XML</strong>：標籤嚴謹、支援命名空間 (Namespace)、XSD 嚴格綱要驗證與 XSLT 轉換，政府公文交換與金融傳統系統仍廣泛使用。',
        ],
      },
    ],
    mnemonic: '💡 NoSQL 四大類口訣：「鍵、文、欄、圖」（Redis, MongoDB, Cassandra, Neo4j）。',
  },

  // ==================== 4. 資訊管理 (3 篇) ====================
  {
    id: 'mis-1',
    subject: 'mis',
    title: '企業策略分析模型（Porter 價值鏈、五力、交易成本、網路效應）',
    stars: 3,
    tags: ['114真題', '資管萬用框架'],
    summary: '114年資訊管理第 1、2 題直接考 Porter 價值鏈與交易成本／網路效應！資管申論的核心秘訣就是「用經典模型當骨架，套入題目情境」。',
    sections: [
      {
        heading: '1. Michael Porter 價值鏈與五力分析',
        points: [
          '<strong>價值鏈主要活動</strong>：進料後勤 → 營運生產 → 出貨後勤 → 行銷與銷售 → 售後服務。',
          '<strong>價值鏈支援活動</strong>：企業基礎設施、人力資源、技術開發、採購。',
          '<strong>五力分析</strong>：現有競爭者威脅、新進入者威脅、替代品威脅、買方議價力、供應商議價力（搭配三大競爭策略：成本領導、差異化、集中化）。',
        ],
      },
      {
        heading: '2. 平台經濟與數位轉型四大理論工具',
        points: [
          '<strong>資訊系統策略角色</strong>：營運卓越、新產品/服務、顧客親密度、提升決策品質、競爭優勢、生存必要。',
          '<strong>交易成本理論 (TCT)</strong>：IT 大幅降低「搜尋、議價、簽約、監督」四類交易成本。',
          '<strong>網路效應 (Network Effect)</strong>：雙邊平台用戶越多，對店家價值越大，形成正向飛輪。',
          '<strong>資料導向決策 (Data-Driven)</strong>：透過後台數據分析熱銷品項與客群，精準備料與行銷。',
        ],
      },
    ],
    mnemonic: '💡 資管申論萬用結構：遇到情境題拉出「策略面（價值鏈/五力）→ 營運面（效率/成本）→ 資料面（數據決策）→ 風險面（資安/隱私）」四維展開！',
  },
  {
    id: 'mis-2',
    subject: 'mis',
    title: '軟體開發流程 (SDLC)、風險管理與公部門資安防護分級',
    stars: 3,
    tags: ['113真題', '政府專案必考'],
    summary: '113年資訊管理前 3 題全考這個區塊：軟體開發模式選擇、風險管理四步驟、資通系統防護需求等級！',
    sections: [
      {
        heading: '1. 常見軟體開發模式比較',
        table: {
          headers: ['模式', '特色', '適用情境'],
          rows: [
            ['瀑布式 (Waterfall)', '線性階段、文件嚴謹、完成一階段才進下一階段', '需求極度明確穩定、法規嚴格的大型專案'],
            ['漸增式 (Incremental)', '分批交付核心功能，每版皆可上線運作並收集回饋', '需求會演進、需快速上線核心功能（如交通大數據系統）'],
            ['敏捷 / DevOps', '短衝迭代 (Sprint)、跨職能協作、CI/CD 自動化', '高度變動、追求快速試錯與持續交付'],
            ['再用客製化', '以既有套裝/開源元件為基底修改整合', '預算/時間有限、通用型業務流程'],
          ],
        },
      },
      {
        heading: '2. 專案風險管理四步驟 & 四大處置策略',
        points: [
          '<strong>四步驟</strong>：風險辨識（腦力激盪、德菲法、檢查表、SWOT）→ 風險分析（機率 × 衝擊矩陣）→ 風險排序 → 風險處置。',
          '<strong>四策略</strong>：① <strong>規避 (Avoid)</strong>、② <strong>減輕 (Mitigate)</strong>、③ <strong>移轉 (Transfer)</strong>（買保險/委外 SLA）、④ <strong>接受 (Accept)</strong>。',
        ],
      },
      {
        heading: '3. 資通安全責任等級分級辦法：資通系統防護需求等級',
        points: [
          '分為 <strong>普、中、高</strong> 三級。',
          '<strong>中級「帳號管理」</strong>：最小權限、定期審查、離職即時停用、禁止共用帳號、預設帳號停用或改密。',
          '<strong>中級「身分驗證管理」</strong>：密碼複雜度與防暴力鎖定、遠端/特權存取採 <strong>MFA</strong>、驗證資訊加密傳輸與加鹽雜湊儲存。',
        ],
      },
    ],
    mnemonic: '💡 風險處置四招：「規、減、移、受」；防護等級分「普、中、高」。',
  },
  {
    id: 'mis-3',
    subject: 'mis',
    title: 'IT 委外管理 (SLA)、ISO 27001 (ISMS)、雲端治理與 BCP (RTO/RPO)',
    stars: 3,
    tags: ['公部門實務必考', '跨科萬用'],
    summary: '政府機關大量資訊系統採委外建置與上雲，這篇涵蓋 SLA、ISO 27001、IaaS/PaaS/SaaS 責任共擔模型與營運持續計畫 (BCP)。',
    sections: [
      {
        heading: '1. 雲端服務模式與「責任共擔模型 (Shared Responsibility)」',
        table: {
          headers: ['模式', '雲端供應商負責', '機關（客戶）負責', '代表範例'],
          rows: [
            ['IaaS（基礎設施）', '機房、實體主機、虛擬化層', '作業系統修補、資料庫、應用程式、資料與權限', 'AWS EC2, GCP Compute Engine'],
            ['PaaS（平台）', '底層硬體＋OS＋執行環境', '應用程式程式碼安全、設定與資料保護', 'Cloud Run, Heroku, RDS'],
            ['SaaS（軟體）', '幾乎全部軟硬體與維運', '帳號權限管理、資料分類與合規使用', 'Microsoft 365, Google Workspace'],
          ],
        },
      },
      {
        heading: '2. 營運持續計畫 (BCP) 與災難復原 (DRP) 兩大核心指標',
        points: [
          '<strong>RTO（復原時間目標, Recovery Time Objective）</strong>：災難發生後，系統「<strong>最長可容忍停機多久</strong>」必須恢復運作（決定備援架構等級：熱備援/溫備援/冷備援）。',
          '<strong>RPO（復原點目標, Recovery Point Objective）</strong>：系統可容忍「<strong>最多遺失多久的資料</strong>」（決定備份與同步頻率：即時同步 vs 每日備份）。',
        ],
      },
      {
        heading: '3. IT 委外管理與 ISO 27001 (PDCA)',
        points: [
          '<strong>委外關鍵控制</strong>：訂定明確 <strong>SLA（服務水準協議，如可用性 99.9%、故障回應時間與罰則）</strong>、避免廠商鎖定 (Vendor Lock-in)、要求原始碼與文件移轉、資安條款與保密協定 (NDA)。',
          '<strong>ISO/IEC 27001:2022</strong>：以 PDCA（規劃、執行、查核、行動）持續改善資訊安全管理系統 (ISMS)，新版將控制措施整合為四大主題（組織、人員、實體、技術，共 93 項）。',
        ],
      },
    ],
    mnemonic: '💡 RTO vs RPO 秒辨：「T = Time（停機時間能忍多久）；P = Point（資料回溯點能忍丟多久）」！',
  },

  // ==================== 5. 普考：計算機概要 (2 篇) ====================
  {
    id: 'cs-1',
    subject: 'cs',
    title: '數位表示法（2的補數、IEEE 754）與作業系統核心 (排程/死結/虛擬記憶體)',
    stars: 3,
    tags: ['普考選擇必考', '高頻計算'],
    summary: '計算機概要全選擇題（40題），最常考補數運算、IEEE 754 浮點數、作業系統排程、死結與分頁置換。',
    sections: [
      {
        heading: '1. 數字系統與 IEEE 754 單精度 (32-bit)',
        points: [
          '<strong>2 的補數</strong>：負數 = 1 的補數 + 1；n 位元範圍 <code>-2^(n-1) ~ 2^(n-1)-1</code>（8-bit 為 -128 ~ +127）。',
          '<strong>IEEE 754 (32-bit)</strong>：<strong>1 bit 符號 (S) ＋ 8 bits 指數 (E, Bias=127) ＋ 23 bits 尾數 (M)</strong>。',
          '<strong>布林代數</strong>：狄摩根定律 <code>(A+B)\' = A\'·B\'</code>；NAND 與 NOR 皆為通用閘 (Universal Gate)。',
        ],
      },
      {
        heading: '2. 作業系統 (OS) 必考核心',
        points: [
          '<strong>CPU 排程</strong>：SJF（平均等待時間最短，可能饑餓）、Round-Robin（分時系統）、FCFS（護衛效應）。',
          '<strong>死結四必要條件</strong>：① 互斥、② 持有並等待、③ 不可搶奪、④ 循環等待。',
          '<strong>分頁置換</strong>：LRU 效能佳無 Belady 異常；FIFO 可能出現 <strong>Belady\'s Anomaly</strong>（頁框變多，Page Fault 反而變多）。',
        ],
      },
    ],
    workedExample: {
      title: 'IEEE 754 單精度 (32-bit) 手算範例：將十進位 -13.25 轉為十六進位',
      steps: `1. 決定符號位元 S：負數 → S = 1
2. 轉二進位：
   • 整數 13 = 8 + 4 + 1 = 1101₂
   • 小數 0.25 = 1/4 = 0.01₂
   • 合併：13.25 = 1101.01₂
3. 正規化為 1.xxxx × 2^e：
   • 1101.01₂ = 1.10101₂ × 2^3  → 真實指數 e = 3，尾數 M = 10101000...0 (補滿23 bits)
4. 計算偏移指數 E (Bias = 127)：
   • E = 3 + 127 = 130 = 10000010₂ (8 bits)
5. 組合 32 bits 並每 4 bits 轉十六進位：
   S(1) | E(10000010) | M(10101000000000000000000)
   = 1100 0001 0101 0100 0000 0000 0000 0000
   = 0xC1540000  ← 普考選擇題直接秒選！`,
    },
    mnemonic: '💡 死結四條件：「互、持、不、循」；IEEE 754：「1-8-23，偏移 127」。',
  },
  {
    id: 'cs-2',
    subject: 'cs',
    title: '計算機組織（CPU 管線、RISC vs CISC、快取映射）與磁碟排程',
    stars: 3,
    tags: ['普考計算題', '觀念秒殺'],
    summary: '普考計算機概要必出 5～8 題硬體架構與快取/磁碟排程選擇題，看懂這張表就能直接秒殺！',
    sections: [
      {
        heading: '1. RISC vs CISC 與 CPU 管線 (Pipelining)',
        points: [
          '<strong>RISC（精簡指令集，如 ARM/RISC-V）</strong>：指令長度固定、大量暫存器、Load/Store 架構、單週期執行，極適合管線化與低功耗。',
          '<strong>CISC（複雜指令集，如 x86）</strong>：指令長度不固定、單一指令可完成複雜運算、微程式控制。',
          '<strong>管線三大危障 (Hazards)</strong>：結構危障 (Structural)、資料危障 (Data — 解法：Forwarding/Stall)、控制危障 (Control — 解法：分支預測 Branch Prediction)。',
        ],
      },
      {
        heading: '2. 快取記憶體 (Cache) 映射與平均存取時間 (EMAT)',
        points: [
          '<strong>三種映射</strong>：直接映射 (Direct Mapped，硬體最簡單但衝突高)、全關聯 (Fully Associative，衝突最低但比較器貴)、組關聯 (Set-Associative，實務折衷主流)。',
          '<strong>平均存取時間公式</strong>：<code>EMAT = HitRate × CacheTime + (1 - HitRate) × (CacheTime + MemTime)</code>（若同時存取則 miss 僅算 MemTime）。',
          '<strong>寫入策略</strong>：Write-Through（同時寫入 Cache 與主記憶體，一致性高） vs Write-Back（僅寫 Cache 並標記 Dirty Bit，替換時才寫回，速度最快）。',
        ],
      },
      {
        heading: '3. 磁碟排程演算法',
        points: [
          '<strong>FCFS</strong>（先到先服務）、<strong>SSTF</strong>（最短搜尋時間優先，可能饑餓）、<strong>SCAN（電梯演算法）</strong>（來回掃描頭尾）、<strong>C-SCAN</strong>（單向掃描提供更均勻等待時間）。',
        ],
      },
    ],
    mnemonic: '💡 管線三危障：「結、資、控」（結構加硬體、資料用 Forwarding、控制用分支預測）。',
  },

  // ==================== 6. 普考：程式設計概要 (2 篇) ====================
  {
    id: 'prog-1',
    subject: 'prog',
    title: 'OOP 物件導向核心、建構子執行順序與傳值/傳址',
    stars: 3,
    tags: ['113真題', '前端工程師必拿'],
    summary: '前端工程師對 JS/TS 很熟，但普考常考 Java/C++/Python 的繼承建構子順序、指標傳址、以及禁止 import 的手寫演算法。',
    sections: [
      {
        heading: '1. OOP 四大特性與 Java/C++ 執行順序',
        points: [
          '<strong>封裝 (Encapsulation)</strong>、<strong>繼承 (Inheritance)</strong>、<strong>多型 (Overloading 編譯期多載 vs Overriding 執行期覆寫)</strong>、<strong>抽象 (Abstraction)</strong>。',
          '<strong>建構子執行順序（113普考真題）</strong>：建立子類別物件時，一定先執行「<strong>父類別靜態區塊 → 子類別靜態區塊 → 父類別建構子 → 子類別建構子</strong>」。',
        ],
      },
      {
        heading: '2. 參數傳遞機制（Call by Value / Reference / Sharing）',
        points: [
          '<strong>Call by Value（傳值）</strong>：複製一份值，函式內重新賦值不影響外部變數（C/Java 基本型別）。',
          '<strong>Call by Reference（傳址 / C++ &）</strong>：傳遞記憶體位址，函式內修改直接改變外部變數。',
          '<strong>Python / JS 物件傳遞 (Call by Object Reference)</strong>：傳入物件參照副本；修改物件內部屬性/陣列元素（如 <code>arr.append()</code>）會影響外部，但直接重新指向新物件（<code>arr = []</code>）不影響外部！',
        ],
      },
    ],
    mnemonic: '💡 Overloading 看「參數列不同（同類別編譯期）」；Overriding 看「父子繼承簽章相同（執行期動態繫結）」！',
  },
  {
    id: 'prog-2',
    subject: 'prog',
    title: '國考高頻手寫程式模板與程式碼追蹤防雷指南',
    stars: 3,
    tags: ['普考申論必考', '手寫不失分'],
    summary: '整理普考最愛考的手寫題型（進位轉換、遞迴追蹤、質數/費氏、例外處理）與評分防扣分清單。',
    sections: [
      {
        heading: '1. 普考最常考的五大程式碼追蹤陷阱',
        points: [
          '<strong>整數除法陷阱</strong>：C/Java 中 <code>5 / 2 = 2</code>；Python 中 <code>5 / 2 = 2.5</code>、<code>5 // 2 = 2</code>。',
          '<strong>前置 vs 後置遞增</strong>：<code>++i</code> 先加再取值；<code>i++</code> 先取值再加。',
          '<strong>短路求值 (Short-Circuit)</strong>：<code>A && B</code> 若 A 為 false 則不執行 B；<code>A || B</code> 若 A 為 true 則不執行 B（常結合 <code>++x</code> 考副作用！）。',
          '<strong>Python 可變預設參數陷阱</strong>：<code>def f(a, L=[]):</code> 預設串列只在定義時建立一次，多次呼叫會共用同一串列！',
          '<strong>例外處理順序</strong>：<code>try → except (抓到才跑) → else (沒錯才跑) → finally (不管有沒有錯、甚至 return 前都必跑！)</code>。',
        ],
      },
      {
        heading: '2. 手寫演算法四個拿滿分檢查點',
        points: [
          '① 檢查邊界輸入（<code>n = 0</code>、負數、空陣列、非整數輸入）。',
          '② 嚴守題目限制（是否禁止 <code>import</code>、禁止內建函式、禁止遞迴）。',
          '③ 寫出清楚的函式簽章與回傳型別，並附上 1～2 行關鍵註解說明邏輯。',
          '④ 最後用題目給的測資自己「人腦 Dry Run」一行一行追蹤驗證！',
        ],
      },
    ],
    mnemonic: '💡 追蹤題防雷：「遇到 finally 必執行；遇到 && / || 先看左邊會不會短路！」',
  },

  // ==================== 7. 共同科目 (3 篇) ====================
  {
    id: 'common-1',
    subject: 'common',
    title: '國文作文四段式萬用高分結構（占國文 80%）',
    stars: 2,
    tags: ['占總分22%', '保底不失血'],
    summary: '國文不用花大量時間死背古文，重點在作文寫滿 800～1000 字、結構工整、緊扣現代數位治理與人文關懷。',
    sections: [
      {
        heading: '1. 四段式萬用高分結構',
        points: [
          '<strong>起（破題點題，約 150 字）</strong>：開門見山回應題旨，用對比或名言切入（如：「數位浪潮奔湧，唯有秉持人文初心與專業韌性，方能行穩致遠」）。',
          '<strong>承（正面闡述＋舉例，約 250 字）</strong>：結合個人職場/科技服務案例，展現正向視野與解決問題的能力。',
          '<strong>轉（反面思辨＋反思，約 200 字）</strong>：指出過度依賴工具或缺乏同理心的弊端，拉高文章層次。',
          '<strong>合（總結昇華，約 150 字）</strong>：呼應首段，提出具體實踐願景，收尾有力。',
        ],
      },
    ],
    mnemonic: '💡 國文考場配速：選擇題（20%）限時 15 分鐘寫完，留足 95 分鐘從容寫出工整的 900 字作文！',
  },
  {
    id: 'common-2',
    subject: 'common',
    title: '憲法必背數字與法學緒論高頻法條速記表',
    stars: 3,
    tags: ['選擇題狂拿分', '通勤必背'],
    summary: '法學知識（憲法＋法緒）占法英 40%，因為英文底子較弱，這塊就是你最強的「保底提款機」，目標刷到 85% 正確率！',
    sections: [
      {
        heading: '1. 憲法＆法緒超常考「必背數字」總整理',
        table: {
          headers: ['考點', '必背法條數字 / 規定', '出題頻率'],
          rows: [
            ['緊急命令追認', '總統發布後「10 日內」提交立法院追認', '★★★'],
            ['人身自由提審', '逮捕拘禁至遲「24 小時內」移送法院審問（憲法第8條）', '★★★'],
            ['立法院不信任案', '全體立委「1/3 以上」連署，72小時後於48小時內投票，「1/2 以上」贊成通過', '★★★'],
            ['司法院大法官', '共「15 人」，任期「8 年」，不得連任', '★★★'],
            ['中央法規標準法生效', '自公布或發布之日起算至「第 3 日」起發生效力', '★★★'],
            ['民法成年年齡', '滿「18 歲」為成年（112年起施行）；滿 7 歲未滿 18 歲為限制行為能力人', '★★★'],
            ['行政處分未告知救濟期間', '自送達後「1 年內」聲明不服，視為於法定期間內所為', '★★☆'],
            ['資安法通報時限', '公務機關知悉資安事件後「1 小時內」通報', '★★★'],
          ],
        },
      },
      {
        heading: '2. 必考法律原則三大天王',
        points: [
          '<strong>比例原則（憲法第 23 條）</strong>：適當性（有助目的）→ 必要性（侵害最小）→ 衡量性（利益大於損害）。',
          '<strong>罪刑法定主義（刑法第 1 條）</strong>：禁止不利行為人之類推適用、禁止溯及既往、禁止習慣法入罪、明確性原則。',
          '<strong>法律位階與適用</strong>：憲法 > 法律 > 命令；「特別法優於普通法」、「後法優於前法」。',
        ],
      },
    ],
    mnemonic: '💡 憲法數字口訣：「緊急 10 天、提審 24、大法官 15 人 8 年、中標 3 日生效、民法 18 成年」！',
  },
  {
    id: 'common-3',
    subject: 'common',
    title: '公職英文（國高中底子救星）：高頻字根與必考文法公式',
    stars: 3,
    tags: ['英文保底攻略', '占法英60%'],
    summary: '國高中程度不用怕英文！高普考英文重複率極高，專背這份「公職政策與科技高頻字＋4大必考文法」，搭配閱讀定位法就能穩穩保底！',
    sections: [
      {
        heading: '1. 公職英文 4 大必考文法公式（幾乎年年出題）',
        points: [
          '<strong>① 儘管（介系詞 vs 連接詞）</strong>：<code>Despite / In spite of + 名詞片語</code>；<code>Although / Though + 主詞 + 動詞</code>。',
          '<strong>② 否定詞放句首倒裝</strong>：<code>Not only / Never / Seldom / Rarely + 助動詞 (did/does/has) + 主詞 + 原形動詞</code>。',
          '<strong>③ 與過去/現在事實相反（假設語氣）</strong>：與現在相反用 <code>If + 過去式 (were), S + would + V</code>；與過去相反用 <code>If + had p.p., S + would have p.p.</code>。',
          '<strong>④ 關代 that 限制</strong>：逗號 <code>,</code> 後面與介系詞後面「<strong>絕對不能用 that</strong>」（要用 which / whom）。',
        ],
      },
      {
        heading: '2. 高普考最高頻 16 個必背政策/科技核心字',
        table: {
          headers: ['單字', '中文意思', '記憶字根 / 常考搭配'],
          rows: [
            ['implement (v.)', '實施、執行', 'implement a policy（實施政策）'],
            ['mandatory (adj.)', '強制的、法定的', 'mand = 命令（相反詞 optional 選填的）'],
            ['mitigate (v.)', '減輕、緩和', 'mitigate risks（減輕風險）'],
            ['vulnerable (adj.)', '脆弱的、易受攻擊的', 'be vulnerable to cyberattacks（資安必考字）'],
            ['sustainable (adj.)', '永續的', 'sustainable development（永續發展）'],
            ['confidential (adj.)', '機密的', 'confidential documents（機密文件）'],
            ['prohibit (v.)', '禁止', 'prohibit A from B（禁止 A 做 B）'],
            ['deteriorate (v.)', '惡化', 'deteriorating environment（惡化的環境）'],
          ],
        },
      },
    ],
    mnemonic: '💡 閱讀測驗偷吃步：先讀題目找「大寫名詞 / 數字 / 轉折詞 (However, Therefore)」，直接去文章定位那一段的前後兩句找同義字！',
  },
];
