// 中華郵政 專業職(一) 資訊與資安類 — 專業雙科非選申論真題與高分擬答

export const POST_EXAM_LINKS = [
  {
    title: '台灣金融研訓院 — 中華郵政職階人員甄試歷屆試題專區（免費下載）',
    url: 'https://www.tabf.org.tw/',
    note: '報名期間：2027/01/20 ～ 2027/02/02｜第一試（筆試）：2027/03/21。可至金融研訓院甄試專區下載歷屆簡章與考古題！',
  },
];

export const PAST_ESSAYS = [
  {
    id: 'pe-sys-1',
    year: '專業科目一・高頻必考',
    subject: 'syssec',
    score: '25分',
    title: 'ISO/IEC 27001:2022 導入流程與金融核心系統 RTO / RPO 備援設計',
    question: `中華郵政儲匯系統屬於國家關鍵基礎設施。請說明：
(1) ISO/IEC 27001:2022 新版將資安控制措施歸納為哪四大主題？並說明 PDCA 持續改善循環。（12分）
(2) 請定義營運持續計畫 (BCP) 中的 RTO 與 RPO，並針對「儲匯即時帳務系統」提出具體的備援架構與 3-2-1 備份策略。（13分）`,
    strategy: '必寫關鍵字：組織/人員/實體/技術 (93項)、PDCA、RTO (復原時間目標)、RPO (復原點目標)、異地熱備援 (Hot Site / Active-Active)、3-2-1 離線不可竄改備份。',
    keywords: ['組織/人員/實體/技術 (93項)', 'PDCA 循環', 'RTO (復原時間目標)', 'RPO (復原點目標)', '異地熱備援 (Active-Active)', '3-2-1 離線備份'],
    answer: `【(1) ISO/IEC 27001:2022 四大控制主題與 PDCA 循環】
1. 四大控制主題（共 93 項控制措施）：
   • 組織控制 (Organizational, 37項)：資安政策、角色職責、威脅情資、雲端資安治理。
   • 人員控制 (People, 8項)：任用前查核、保密協定、資安教育訓練、離職權限撤銷。
   • 實體控制 (Physical, 14項)：機房門禁、環境防災、設備報廢銷毀。
   • 技術控制 (Technological, 34項)：存取控制、MFA、資料遮罩、DLP、安全編碼與日誌監控。
2. PDCA 持續改善循環：
   • Plan（規劃）：界定 ISMS 範疇、盤點資產並執行風險評鑑，制定風險處置計畫。
   • Do（執行）：落實選定之控制措施與員工教育訓練。
   • Check（查核）：透過定期內部稽核、弱點掃描與監控指標檢視執行成效。
   • Act（行動）：針對稽核缺失採取矯正措施，持續優化資安防護水位。

【(2) RTO / RPO 定義與儲匯核心系統備援策略】
1. 指標定義：
   • RTO（復原時間目標）：災難中斷後，系統「最長可容忍停機時間」；儲匯交易服務須極短（如 < 1～2 小時）。
   • RPO（復原點目標）：系統復原時「最多可容忍遺失之資料時間點」；金融帳務須趨近於零（RPO ≈ 0）。
2. 備援與備份策略：
   • 建置異地雙活／熱備援 (Active-Active / Hot Site) 機房，透過同步資料複製 (Synchronous Replication) 達成 RPO ≈ 0 與秒級/分鐘級 RTO。
   • 落實 3-2-1 備份原則（3 份複本、2 種不同儲存媒體、1 份異地離線/不可竄改 Immutable 備份），防範勒索軟體加密備份，並每半年執行實兵災難復原演練 (DR Drill)。`,
  },
  {
    id: 'pe-sys-2',
    year: '專業科目一・高頻必考',
    subject: 'syssec',
    score: '25分',
    title: '郵政資安事件應變四階段（NIST SP 800-61）與個資外洩法定處置',
    question: `假設某郵政對外查詢系統疑似遭到 SQL Injection 入侵並導致部分客戶個資外洩。請依 NIST SP 800-61 資安事件應變流程，結合我國《資通安全管理法》與《個人資料保護法》，說明事件發生後的標準處置步驟。（25分）`,
    strategy: '架構必寫：準備 → 偵測分析（1小時內通報！）→ 遏止根除復原（斷網/WAF虛擬修補/保全證據）→ 事後檢討（RCA＋依個資法查明後以適當方式通知當事人）。',
    keywords: ['NIST SP 800-61 四階段', '資安法 1 小時內通報', '36 小時內重大損害控制', '斷網隔離與數位證據保全', 'WAF 虛擬修補＋參數化查詢', '個資法第 12 條通知當事人'],
    answer: `【一、偵測與分析 (Detection & Analysis)】
1. 確認告警與影響範疇：透過 SIEM、WAF 與資料庫稽核日誌確認攻擊手法（SQLi）、受影響資料表與外洩筆數，清查是否涉及個資法第 6 條特種個資。
2. 依法定時限通報：依《資通安全管理法》規定，於知悉資安事件起「1 小時內」完成通報主管機關，並啟動危機應變小組 (CSIRT)。

【二、遏止、根除與復原 (Containment, Eradication & Recovery)】
1. 短期遏止與證據保全：立即將受駭主機隔離至隔離區或於 WAF 啟用「虛擬修補 (Virtual Patching)」阻斷攻擊路徑；同步製作記憶體與磁碟映像檔保全數位證據，切勿直接重開機。
2. 根除漏洞：修改程式碼全面改用「參數化查詢 (Prepared Statements)」根除 SQLi，清查是否遭植入 Web Shell 後門，並強制更換資料庫與特權帳號金鑰。
3. 驗證復原：由乾淨備份還原系統，通過滲透測試與弱點掃描驗證無誤後恢復上線（3、4 級重大事件須於 36 小時內完成損害控制或復原）。

【三、個資外洩法定通知與事後檢討 (Post-Incident Activity)】
1. 通知當事人與防詐提醒：依《個人資料保護法》第 12 條，查明外洩事實後以適當方式通知受影響客戶，並提醒防範後續假冒郵局之釣魚或電話詐騙。
2. 根因分析 (RCA) 與改善：撰寫結案報告，檢討 SSDLC 程式碼審查與 SAST 掃描缺口，更新防禦規則並納入下次演練。`,
  },
  {
    id: 'pe-sys-3',
    year: '專業科目一・實務必考',
    subject: 'syssec',
    score: '25分',
    title: '安全軟體開發生命週期 (SSDLC) 與 STRIDE 威脅建模在行動郵局的應用',
    question: `中華郵政持續迭代開發「行動郵局 App」與線上金融服務。請說明如何導入安全軟體開發生命週期 (SSDLC) 與 DevSecOps「安全左移 (Shift-Left)」理念，並說明微軟 STRIDE 威脅建模六大威脅與對應防禦控制。（25分）`,
    strategy: '前端與系統開發工程師主場！把 SSDLC 五階段（需求→設計→開發→測試→維運）結合 SAST/DAST/SCA，再加上 STRIDE 六項完整對照表，必拿高分！',
    keywords: ['安全左移 (Shift-Left)', 'STRIDE（偽/竄/否/洩/阻/提）', 'SAST 靜態分析', 'DAST 動態測試', 'SCA 開源成分分析 / SBOM', 'CI/CD 自動化安全閘門'],
    answer: `【一、SSDLC 與 DevSecOps 安全左移五階段實作】
1. 需求階段：訂定資安合規需求（如行動應用 App 基本資安檢測基準 MAS、個資保護與 MFA 規範）。
2. 設計階段：執行 STRIDE 威脅建模與安全架構審查（零信任、API 授權設計）。
3. 開發階段：遵循安全編碼規範，於 IDE 與 CI 管線整合 SAST（靜態原始碼掃描）、SCA（第三方套件漏洞檢查與 SBOM 產出）及機密掃描 (Secret Scanning)。
4. 測試階段：部署至測試環境執行 DAST（動態弱點掃描）、API 滲透測試與行動 App 逆向防護檢測。
5. 維運與回饋：上線後透過 WAF、SIEM 持續監控，將線上發現之弱點回饋至開發團隊安全檢查清單。

【二、STRIDE 威脅建模六大威脅與行動郵局對策】
1. 偽造身分 (Spoofing) → 導入 FIDO2 生物辨識與多因子驗證 (MFA)。
2. 竄改資料 (Tampering) → 全程 TLS 1.3 加密傳輸、交易數位簽章與 App 完整性校驗。
3. 否認行為 (Repudiation) → 留存不可竄改之交易稽核日誌與數位簽章軌跡。
4. 資訊洩漏 (Information Disclosure) → 敏感個資資料庫加密 (AES-256)、去識別化遮罩與禁止明碼記錄 Log。
5. 阻斷服務 (Denial of Service) → CDN + WAF 邊緣清洗、API 速率限制 (Rate Limiting) 與自動擴展。
6. 權限提升 (Elevation of Privilege) → 落實最小權限原則、後端強制檢核物件擁有權 (防 BOLA/IDOR)。`,
  },
  {
    id: 'pe-net-1',
    year: '專業科目二・高頻必考',
    subject: 'netsec',
    score: '25分',
    title: 'SDN 三層架構與 NAT 內部服務外部化限制及解法',
    question: `(1) 請說明軟體定義網路 (SDN) 的核心理念與三層架構（含南北向介面），並分析其對企業資安微隔離之助益與潛在風險。（15分）
(2) 企業使用 NAT 隱藏內部私有 IP，當欲將內部 Web 與 IPsec VPN 服務外部化時會遭遇哪些限制？請提出具體解決方案。（10分）`,
    strategy: '與高考完全重疊的王牌題！寫出「控制與資料平面分離、北向 REST、南向 OpenFlow、單點故障風險」與「靜態 NAT/Reverse Proxy + DMZ、NAT-T (UDP 4500)」。',
    keywords: ['控制平面與資料平面分離', '北向 RESTful API / 南向 OpenFlow', '動態微隔離', '控制器單點故障 (HA 叢集)', '靜態 NAT / Reverse Proxy + DMZ', 'NAT-T (UDP 4500)'],
    answer: `【(1) SDN 核心理念、三層架構與資安影響】
• 核心理念：將網路設備的「控制平面」與「資料平面」分離，實現邏輯集中控制與網路可程式化。
• 三層架構：
  1. 應用層：承載防火牆、負載平衡等應用，經「北向介面 (RESTful API)」向控制器請求策略。
  2. 控制層：SDN 控制器（大腦），掌握全網拓樸，經「南向介面 (OpenFlow)」下發流表。
  3. 基礎設施層（資料層）：交換器依流表高速轉發封包。
• 資安助益：偵測內網異常橫向移動時，控制器可秒級下發規則隔離受駭主機，落實動態微隔離與零信任。
• 潛在風險：SDN 控制器成為單點故障與高價值攻擊目標，須建置高可用性 (HA) 叢集與 API 強驗證加密。

【(2) NAT 外部化限制與解法】
1. 外部無法主動建立連線至內部私有 IP：
   • 解法：設定靜態 NAT / Port Forwarding，或於 DMZ 架設反向代理 (Reverse Proxy / WAF) 統一轉發請求。
2. 破壞 IPsec VPN (AH/ESP) 或內嵌 IP 協定之完整性：
   • 解法：啟用 NAT-T (NAT Traversal) 將 IPsec ESP 封裝於 UDP 4500 傳輸、啟用 ALG，或改採 SSL/TLS VPN (TCP 443) 並長遠規劃升級 IPv6。`,
  },
  {
    id: 'pe-net-2',
    year: '專業科目二・高頻必考',
    subject: 'netsec',
    score: '25分',
    title: 'WAF、NGFW、CDN 聯防架構與 EDR / MDR 機制比較',
    question: `面對金融機構常見的 DDoS、網頁攻擊與勒索軟體威脅：
(1) 請比較 WAF 與 NGFW 在防護層級與防禦機制上的差異，並說明 CDN 與 WAF 整合之效益。（13分）
(2) 請說明 EDR 與 MDR 的定義與差異，以及兩者在資安威脅偵測與回應上的分工。（12分）`,
    strategy: '縱深防禦經典組合題！把 OSI 層級（WAF=L7、NGFW=L3~L7）、CDN 隱藏源站 IP、EDR（端點工具）vs MDR（7×24 專業託管服務）條列清楚即可滿分！',
    keywords: ['WAF (OSI L7)', 'NGFW (OSI L3~L7 + DPI + IPS)', 'CDN 隱藏源站 IP 與邊緣清洗', 'EDR 端點行為監控隔離', 'MDR 7×24 威脅獵捕與委外應變'],
    answer: `【(1) WAF vs NGFW 差異與 CDN + WAF 效益】
1. WAF（網頁應用防火牆）：運作於 OSI 第 7 層 (HTTP/HTTPS)，專精解析網頁參數與 API 內容，阻擋 SQLi、XSS、CSRF、CC 攻擊，並提供虛擬修補。
2. NGFW（次世代防火牆）：運作於 OSI 第 3～7 層，整合狀態檢測、深度封包檢測 (DPI)、應用程式識別與 IPS 入侵防禦，負責內外網邊界與網段隔離。
3. CDN + WAF 整合效益：
   • 隱藏源站真實 IP，防止駭客繞過 WAF 直接攻擊。
   • 利用全球邊緣節點吸收大流量 L3/L4 DDoS，再由 WAF 精準過濾 L7 惡意網頁流量。
   • 快取靜態資源加速民眾存取，大幅減輕機房主機負載。

【(2) EDR 與 MDR 比較與分工】
• EDR（端點偵測與回應）：部署於終端主機的安全工具，持續收集程序樹與檔案異動，透過行為分析偵測無檔案攻擊與勒索軟體，並執行一鍵斷網隔離與數位取證。
• MDR（託管偵測與回應）：由外部專業資安團隊提供的「7×24 託管服務」，結合 EDR/SIEM 工具與分析師人力，負責全天候告警降噪、主動威脅獵捕 (Threat Hunting)、遠端介入遏止與根因分析報告，補足機關專職 SOC 人力缺口。`,
  },
  {
    id: 'pe-net-3',
    year: '專業科目二・實務必考',
    subject: 'netsec',
    score: '25分',
    title: '零信任架構 (ZTA) 三大核心機制與 OWASP Top 10 網頁／API 修補',
    question: `(1) 請說明零信任架構 (Zero Trust Architecture, ZTA) 的核心精神與數位發展部推動之三大核心機制。（10分）
(2) 請列舉並說明三種常見網頁／API 弱點（如 SQL Injection、XSS、CSRF 或 BOLA/IDOR）之攻擊原理與具體修補方式。（15分）`,
    strategy: '零信任必背「永不信任、一律驗證」＋「身分鑑別、設備鑑別、信任推斷」；OWASP 弱點寫出具體工程修補參數（Prepared Statements、CSP + HttpOnly、SameSite + CSRF Token、後端權限檢核）最能展現前端＋資安實戰力！',
    keywords: ['永不信任，一律驗證', '身分鑑別 (MFA/FIDO2)', '設備鑑別', '信任推斷 (動態最小權限)', 'SQLi → 參數化查詢', 'XSS → Output Encoding + CSP + HttpOnly', 'CSRF → Token + SameSite'],
    answer: `【(1) 零信任架構 (ZTA) 核心精神與三大機制】
• 核心精神：「永不信任，一律驗證 (Never Trust, Always Verify)」，不再假設進入內網或連上 VPN 即安全，每次資源存取皆須動態驗證並賦予最小權限。
• 三大核心機制：
  1. 身分鑑別：導入多因子驗證 (MFA) 與 FIDO2 無密碼驗證，確認「是誰在存取」。
  2. 設備鑑別：持續檢查終端裝置健康狀態（作業系統修補、防毒/EDR 狀態、憑證合規），確認「用什麼裝置存取」。
  3. 信任推斷：結合地點、時段、行為異常分數等風險情境，透過政策引擎即時動態核准或限縮存取權限。

【(2) 三大常見 Web / API 弱點原理與修補】
1. SQL Injection（SQL 注入）：
   • 原理：程式將使用者輸入直接字串拼接進 SQL 指令，使攻擊者注入惡意語法竊取或竄改資料庫。
   • 修補：全面採用參數化查詢 (Prepared Statements) 或 ORM 綁定參數、實施 DB 最小權限帳號。
2. XSS（跨站腳本攻擊）：
   • 原理：將惡意 JavaScript 注入網頁並於受害者瀏覽器執行，竊取 Session Cookie 或竄改畫面。
   • 修補：對所有不可信輸出執行脈絡敏感之輸出編碼 (Output Encoding)、啟用嚴格 CSP (Content-Security-Policy) 標頭、敏感 Cookie 加上 HttpOnly 與 Secure 屬性。
3. BOLA / IDOR（API 物件層級授權失效）：
   • 原理：攻擊者竄改 API 請求中的帳戶或訂單 ID（如 /api/account/1002），越權存取他人金融資料。
   • 修補：後端每次存取物件皆須由已驗證之 JWT/Session 身分核對資源擁有權，並避免使用可預測之連續流水號（改採 UUID）。`,
  },
];
