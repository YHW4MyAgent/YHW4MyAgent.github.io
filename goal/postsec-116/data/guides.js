// 中華郵政 專業職(一) 資訊與資安類 — 全科精編講義（12 篇高頻必考精華）

export const STUDY_GUIDES = [
  // ==================== 1. 資訊系統安全管理概要 (3 篇) ====================
  {
    id: 'syssec-1',
    subject: 'syssec',
    title: 'ISO/IEC 27001:2022 (ISMS)、風險管理與營運持續 (BCP / RTO / RPO)',
    stars: 3,
    tags: ['專業科目一必考', '中華郵政核心'],
    summary: '中華郵政為關鍵基礎設施 (CI) 金融機構，ISMS、風險評鑑公式與 RTO/RPO 幾乎年年必考！',
    sections: [
      {
        heading: '1. ISO/IEC 27001:2022 核心變革與 PDCA',
        points: [
          '<strong>四大循環 (PDCA)</strong>：Plan（建立 ISMS 範疇與風險評鑑）→ Do（實施控制措施）→ Check（內部稽核與管理審查）→ Act（矯正措施與持續改善）。',
          '<strong>2022 新版四大控制主題（共 93 項）</strong>：① 組織控制 (37)、② 人員控制 (8)、③ 實體控制 (14)、④ 技術控制 (34)；新增「威脅情資、雲端服務資安、ICT 營運持續準備、資料遮罩、防資料外洩 (DLP)」。',
        ],
      },
      {
        heading: '2. 風險評鑑與 BCP / DRP 指標',
        points: [
          '<strong>風險公式</strong>：<code>風險 = 資產價值 × 威脅 × 弱點</code>（或 <code>發生機率 × 衝擊程度</code>）；四種處置策略：<strong>規避、減輕、移轉、接受</strong>。',
          '<strong>RTO（復原時間目標）</strong>：系統中斷後「最長可容忍停機多久」（如郵政核心帳務須 < 2 小時，須建熱備援）。',
          '<strong>RPO（復原點目標）</strong>：災難發生時「最多可容忍遺失多久的資料」（決定即時同步備份 vs 每日備份）。',
        ],
      },
    ],
    mnemonic: '💡 2022 新版四大類：「組、人、實、技」（93項）；RTO 看停機時間 (Time)、RPO 看資料回溯點 (Point)！',
  },
  {
    id: 'syssec-2',
    subject: 'syssec',
    title: '資通安全管理法、防護需求等級與個人資料保護法實務',
    stars: 3,
    tags: ['法規必考', '郵政關鍵基礎設施'],
    summary: '中華郵政屬於特定非公務機關／關鍵基礎設施提供者，資安法通報時限、防護基準與個資法第 6 條特種個資是必拿分題。',
    sections: [
      {
        heading: '1. 資通安全管理法核心考點',
        points: [
          '<strong>通報時限</strong>：知悉資安事件後「<strong>1 小時內</strong>」完成通報；3、4 級重大事件應於 <strong>36 小時內</strong>完成損害控制或復原（1、2 級為 72 小時）。',
          '<strong>資通系統防護基準（普／中／高三級）</strong>：存取控制（最小權限、禁共用帳號、定期清查）、識別與鑑別（強密碼、錯誤鎖定、遠端與特權 <strong>MFA</strong>、加鹽雜湊儲存）、稽核日誌留存（至少 6 個月）。',
        ],
      },
      {
        heading: '2. 個人資料保護法重點',
        points: [
          '<strong>第 6 條特種（敏感）個資</strong>：病歷、醫療、基因、性生活、健康檢查、犯罪前科（口訣：病醫基性健犯），原則不得蒐集處理利用。',
          '<strong>當事人五大權利（第 3 條）</strong>：查詢閱覽、製給複製本、補充更正、停止蒐集處理利用、請求刪除（不得預先拋棄或以特約限制）。',
        ],
      },
    ],
    mnemonic: '💡 資安法時限口訣：「知悉 1 小時通報、重大 36 小時復原、一般 72 小時、日誌留半年」！',
  },
  {
    id: 'syssec-3',
    subject: 'syssec',
    title: 'SSDLC、DevSecOps、資安事件應變 (IRP) 與雲端責任共擔',
    stars: 3,
    tags: ['前端工程師優勢', '實務必考'],
    summary: '郵局積極推動行動郵局與系統上雲，安全軟體開發生命週期 (SSDLC) 與事前/事中/事後應變幾乎每屆必考！',
    sections: [
      {
        heading: '1. SSDLC 與 DevSecOps 安全左移 (Shift-Left)',
        points: [
          '<strong>需求與設計階段</strong>：進行威脅建模（<strong>STRIDE 模型</strong>：偽造、竄改、否認、資訊洩漏、阻斷服務、權限提升）。',
          '<strong>開發與測試階段</strong>：整合 <strong>SAST（靜態原始碼掃描）</strong>、<strong>DAST（動態黑箱測試）</strong>、<strong>SCA（開源套件漏洞分析 / SBOM）</strong> 與弱點修補。',
          '<strong>維運階段</strong>：持續監控 SIEM/EDR、定期滲透測試與紅藍軍演練。',
        ],
      },
      {
        heading: '2. NIST SP 800-61 事件應變四階段',
        points: [
          '① <strong>準備 (Preparation)</strong>：制定 IRP、3-2-1 離線備份、演練。',
          '② <strong>偵測與分析 (Detection & Analysis)</strong>：SIEM/EDR 告警判讀、確認影響範圍與 1 小時內通報。',
          '③ <strong>遏止、根除與復原 (Containment, Eradication & Recovery)</strong>：斷網隔離、保全證據、清除後門、從乾淨備份還原。',
          '④ <strong>事後檢討 (Post-Incident Activity)</strong>：根因分析 (RCA) 與防禦規則更新。',
        ],
      },
    ],
    mnemonic: '💡 威脅建模 STRIDE 口訣：「偽、竄、否、洩、阻、提」（Spoofing, Tampering, Repudiation, Info Disclosure, DoS, Elevation）。',
  },

  // ==================== 2. 通訊與網路安全概要 (3 篇) ====================
  {
    id: 'netsec-1',
    subject: 'netsec',
    title: 'TCP/IP、IPv4 子網路切割實戰、NAT 限制與 SDN 軟體定義網路',
    stars: 3,
    tags: ['專業科目二必考', '計算＋申論'],
    summary: '掌握 OSI/TCP-IP 分層、CIDR 子網路手算、NAT 外部化解法與 SDN 三層架構，穩拿通訊網路基本盤。',
    sections: [
      {
        heading: '1. SDN 三層架構與 NAT 限制解法',
        points: [
          '<strong>SDN 核心</strong>：控制平面與資料平面分離；三層由上而下為「應用層（北向 REST API）→ 控制層（控制器，南向 OpenFlow）→ 資料層（流表轉發）」。',
          '<strong>NAT 外部化限制與解法</strong>：① 外部無法主動連線內部私有 IP → 採 <strong>靜態 NAT / Port Forwarding / Reverse Proxy + DMZ</strong>；② 破壞 IPsec VPN 與 FTP → 採 <strong>NAT-T (UDP 4500)</strong>、<strong>ALG</strong> 或升級 <strong>IPv6</strong>。',
        ],
      },
      {
        heading: '2. TCP 三向交握與 SYN Flood 防禦',
        points: [
          '<strong>三向交握</strong>：Client 送 SYN → Server 回 SYN-ACK → Client 回 ACK 建立連線。',
          '<strong>SYN Flood DDoS 防禦</strong>：啟用 <strong>SYN Cookies</strong>（不預先配置半開連線記憶體）、縮短 SYN Timeout、前端部署 DDoS 清洗/CDN。',
        ],
      },
    ],
    workedExample: {
      title: '郵局分行 IPv4 VLSM 子網路切割（192.168.50.0/24 切給 3 單位）',
      steps: `需求：儲匯櫃檯 100 台、郵務處理 50 台、機房管理 20 台（由大到小切！）
1. 儲匯 (100台)：2^7 - 2 = 126 ≥ 100 → /25 → 192.168.50.0/25（可用 .1 ~ .126）
2. 郵務 (50台) ：2^6 - 2 = 62 ≥ 50  → /26 → 192.168.50.128/26（可用 .129 ~ .190）
3. 機房 (20台) ：2^5 - 2 = 30 ≥ 20  → /27 → 192.168.50.192/27（可用 .193 ~ .222）`,
    },
    mnemonic: '💡 SDN：「應控資，北 REST 南 OpenFlow」；SYN Flood 必答「SYN Cookies」！',
  },
  {
    id: 'netsec-2',
    subject: 'netsec',
    title: '密碼學、PKI 憑證、TLS 1.3 與後量子密碼 (PQC)',
    stars: 3,
    tags: ['金融資安核心', '必考比較表'],
    summary: '郵政金融交易高度仰賴加密與憑證！務必熟記對稱/非對稱/雜湊差異、數位簽章流程與 TLS 1.3 前向保密。',
    sections: [
      {
        heading: '1. 密碼學三大類比較',
        table: {
          headers: ['類型', '代表演算法', '核心特性與金融用途'],
          rows: [
            ['對稱式加密', 'AES-256, ChaCha20', '加解密同金鑰、速度快，適合大量交易資料加密'],
            ['非對稱加密', 'RSA, ECC (橢圓曲線)', '公鑰加密保機密；私鑰簽章保「完整性、鑑別、不可否認」'],
            ['單向雜湊', 'SHA-256, SHA-3', '不可逆、防碰撞，驗證檔案完整性與密碼加鹽儲存'],
          ],
        },
      },
      {
        heading: '2. TLS 1.3 與後量子密碼 (PQC)',
        points: [
          '<strong>TLS 1.3 優勢</strong>：交握縮短至 <strong>1-RTT</strong>（速度更快）、強制全面採用 <strong>ECDHE 前向保密 (PFS)</strong>（即使未來伺服器私鑰外洩，過去攔截的密文也無法解密）、移除不安全的 SHA-1/RC4/靜態 RSA。',
          '<strong>後量子密碼 (PQC)</strong>：防範 Shor 演算法破解 RSA/ECC 與「先竊取、後解密」，NIST 已標準化 <strong>ML-KEM / ML-DSA</strong>，金融機構須建立密碼盤點 (CBOM) 與密碼敏捷性。',
        ],
      },
    ],
    mnemonic: '💡 數位簽章三保證：「完、鑑、不」（完整性、身分鑑別、不可否認性，但「不」保證機密性！）。',
  },
  {
    id: 'netsec-3',
    subject: 'netsec',
    title: 'WAF/NGFW/CDN、EDR/MDR、零信任架構 (ZTA) 與 OWASP Top 10',
    stars: 3,
    tags: ['實務必考', '前端最易拿分'],
    summary: '企業級網路縱深防禦與網頁/API 安全攻防，直接對應行動郵局與網路郵局實務！',
    sections: [
      {
        heading: '1. 縱深防禦設備分工',
        points: [
          '<strong>WAF (L7)</strong>：專擋 SQLi、XSS、CSRF、API 濫用；搭 <strong>CDN</strong> 可隱藏源站 IP 並於邊緣吸收 DDoS。',
          '<strong>NGFW (L3~L7)</strong>：狀態封包過濾＋DPI 深度檢測＋IPS 入侵防禦＋內網微分段。',
          '<strong>EDR vs MDR</strong>：EDR 為端點行為監控與隔離工具；MDR 為 7×24 專業資安團隊託管偵測與威脅獵捕服務。',
          '<strong>零信任架構 (ZTA)</strong>：「永不信任，一律驗證」，三大核心：<strong>身分鑑別（MFA/FIDO2）、設備鑑別、信任推斷（動態最小權限）</strong>。',
        ],
      },
      {
        heading: '2. OWASP Top 10 網頁與 API 弱點修補',
        points: [
          '<strong>SQLi</strong> → 參數化查詢 (Prepared Statements)。',
          '<strong>XSS</strong> → 輸出編碼 (Output Encoding)＋CSP＋Cookie <code>HttpOnly</code>。',
          '<strong>CSRF</strong> → CSRF Token＋Cookie <code>SameSite=Strict/Lax</code>。',
          '<strong>BOLA / IDOR（API 越權存取）</strong> → 後端每次請求必檢核 Token 與資源擁有權，絕不信任前端傳入 ID。',
        ],
      },
    ],
    mnemonic: '💡 零信任三核心：「身、設、信」；OWASP 修補：「SQLi 參數化、XSS 編碼 CSP、CSRF Token SameSite」！',
  },

  // ==================== 3. 郵政三法＋金融科技 (4 篇) ====================
  {
    id: 'postlaw-1',
    subject: 'postlaw',
    title: '郵政法必背核心：專營權、資費、補償請求與免責事由',
    stars: 3,
    tags: ['共同科目二必考', '全單選搶分'],
    summary: '郵政法條文精簡、數字題重複率極高！背熟「500 公克專營權、6 個月請求權時效、補償與免責」直接秒殺單選題。',
    sections: [
      {
        heading: '1. 郵政法超常考關鍵條文',
        table: {
          headers: ['考點', '必背法條規定（單選題直接送分）'],
          rows: [
            ['主管機關', '交通部（中華郵政公司為國營公司）'],
            ['郵政專營權（第 6 條）', '除中華郵政外，任何人不得遞送「明信片、郵簡、信函」；但單件重量超過「500 公克」或單件資費不低於基礎郵資「13 倍」者，開放民間遞送！'],
            ['優先通行權（第 12 條）', '郵政人員與郵件運送工具遇道路、橋梁、渡口有優先通行權，並免納通行費'],
            ['補償請求權時效（第 32 條）', '寄件人或收件人請求補償，自郵件交寄之日起逾「6 個月」不行使而消滅'],
            ['免責事由（第 29 條）', '因郵件性質/瑕疵、不可抗力、外國不負補償責任、違禁品遭沒入、收件人無異議收受，中華郵政免負補償責任'],
          ],
        },
      },
    ],
    mnemonic: '💡 郵政法必背三數字：「專營界線 500 克 / 13 倍郵資、補償時效 6 個月」！',
  },
  {
    id: 'postlaw-2',
    subject: 'postlaw',
    title: '郵政儲金匯兌法 ＆ 簡易人壽保險法必背數字總表',
    stars: 3,
    tags: ['共同科目二必考', '超高頻數字題'],
    summary: '把儲金種類、免稅額度（100萬）、簡易壽險免體檢、2 年解除契約與 5 年請求權背起來，單選題穩拿 90 分！',
    sections: [
      {
        heading: '1. 郵政儲金匯兌法核心',
        points: [
          '<strong>儲金三種類（第 11 條）</strong>：存簿儲金、定期儲金、劃撥儲金。',
          '<strong>存簿儲金利息免稅上限（第 20 條）</strong>：每一人及每一團體僅得為一戶，最高存款限額由中華郵政定之（現行 <strong>新臺幣 100 萬元</strong>以下利息免扣所得稅）。',
          '<strong>無行為能力／限制行為能力人（第 15 條）</strong>：關於郵政儲金及匯兌事務，對中華郵政所為之行為，「<strong>視為有行為能力人之行為</strong>」（超級常考！）。',
          '<strong>免稅與監督</strong>：郵政儲金利率由中華郵政以年率為準並公告；金融業務受<strong>金管會</strong>監督，但郵政儲金匯兌法主管機關為<strong>交通部</strong>。',
        ],
      },
      {
        heading: '2. 簡易人壽保險法核心',
        points: [
          '<strong>特色（第 7 條）</strong>：非中華民國國民不得為被保險人；<strong>免施以健康檢查</strong>；保額有最高上限（由交通部會同金管會定之）。',
          '<strong>猶豫期／撤銷權</strong>：無特別規定時依保單條款，但重點必考「<strong>寬限期 1 個月</strong>」、「<strong>停效後 2 年內得申請復效</strong>」。',
          '<strong>保險給付請求權時效（第 25 條）</strong>：自得為請求之日起，經過「<strong>5 年</strong>」不行使而消滅（注意：一般保險法為 2 年，簡易人壽保險法為 <strong>5 年</strong>，幾乎年年必考！）。',
          '<strong>據實說明義務解除權（第 15 條）</strong>：知悉解除原因後 <strong>1 個月</strong>內不行使，或契約訂立/復效經過 <strong>2 年</strong>，即不得解除契約。',
        ],
      },
    ],
    mnemonic: '💡 儲匯壽險必殺數字：「存簿免稅 100 萬、未成年視為有行為能力、簡易壽險免體檢、請求權 5 年（跟一般保險法 2 年不同）！」',
  },
  {
    id: 'fintech-1',
    subject: 'postlaw',
    title: '金融科技知識 (上)：開放銀行 (Open Banking)、純網銀、行動支付與 CBDC',
    stars: 3,
    tags: ['共同科目二必考', '資訊人送分題'],
    summary: '金融科技知識對資訊背景考生來說幾乎是白送分！背熟開放銀行三階段、純網銀三家、感應支付技術與區塊鏈特性。',
    sections: [
      {
        heading: '1. 台灣開放銀行 (Open Banking) 三階段（超級必考）',
        table: {
          headers: ['階段', '開放內容', '代表應用'],
          rows: [
            ['第一階段：公開資料查詢', '銀行利率、匯率、ATM 據點、信用卡優惠（不涉個資）', '利率比較 App'],
            ['第二階段：消費者資訊查詢', '經消費者同意後，TSP 業者透過 Open API 查詢帳戶餘額與明細', '跨行記帳與資產整合 App'],
            ['第三階段：交易面資訊', '透過 Open API 直接執行跨行轉帳、扣款、申貸與下單', '一站式金融交易平台'],
          ],
        },
      },
      {
        heading: '2. 必考金融科技名詞速記',
        points: [
          '<strong>台灣三家純網銀</strong>：樂天國際銀行、連線商業銀行 (LINE Bank)、將來銀行 (NEXT Bank — 中華電信/兆豐等合資)。',
          '<strong>行動支付技術</strong>：NFC（近場通訊，如 Apple Pay 採 <strong>Tokenization 代碼化</strong>保護真實卡號）、QR Code（如台灣 Pay / TWQR 共通標準）。',
          '<strong>區塊鏈與 CBDC</strong>：去中心化、不可竄改、智能合約 (Smart Contract)；<strong>CBDC（央行數位貨幣）</strong>分批發型（銀行間清算）與零售型（一般民眾日常支付）。',
        ],
      },
    ],
    mnemonic: '💡 開放銀行三階段：「1 公開 → 2 查個資 → 3 做交易」；純網銀三家：「樂天、LINE、將來」！',
  },
  {
    id: 'fintech-2',
    subject: 'postlaw',
    title: '金融科技知識 (下)：RegTech、SupTech、AI 風控防詐與金融監理沙盒',
    stars: 3,
    tags: ['共同科目二必考', '最新考點'],
    summary: '這幾年金融科技最愛考「法遵科技 vs 監理科技」、「金融監理沙盒實驗期間」以及「AI 與大數據防詐 (AML/KYC)」。',
    sections: [
      {
        heading: '1. RegTech vs SupTech vs 監理沙盒',
        points: [
          '<strong>RegTech（法遵科技）</strong>：給「<strong>金融機構</strong>」使用，運用 AI/自動化降低法規遵循、KYC（認識客戶）與 AML（防制洗錢）成本。',
          '<strong>SupTech（監理科技）</strong>：給「<strong>金融監理機關（如金管會）</strong>」使用，提升即時稽核、風險預警與報表分析效率。',
          '<strong>金融監理沙盒（金融科技發展與創新實驗條例）</strong>：創新實驗期間以「<strong>1 年</strong>」為限，得申請延長一次最長「<strong>6 個月</strong>」（若有涉及修法最長得延至 3 年）。',
        ],
      },
      {
        heading: '2. 金融防詐與數位身分 (eKYC / FIDO)',
        points: [
          '<strong>FIDO 生物辨識</strong>：私鑰安全保存於使用者手機硬體安全晶片 (Secure Element)，僅傳送簽章驗證，不傳送原始生物特徵至伺服器。',
          '<strong>AI 反洗錢與防詐</strong>：透過圖神經網路 (GNN) 與異常交易偵測模型，即時識別警示帳戶與車手異常提領行為。',
        ],
      },
    ],
    mnemonic: '💡 RegTech = 銀行做「法遵」；SupTech = 金管會做「監理」；監理沙盒「1 年＋延長 6 個月」！',
  },

  // ==================== 4. 國文短文＋郵政英文 (2 篇) ====================
  {
    id: 'cneng-1',
    subject: 'cneng',
    title: '郵局國文「短文寫作」三段式 30 分鐘快寫模板（目標 450～600 字）',
    stars: 3,
    tags: ['共同科目一', '限時配速關鍵'],
    summary: '注意！郵局「國文＋英文」合計只考 60 分鐘，所以短文寫作切忌長篇大論，必須在 30 分鐘內精準寫出 450～600 字的三段式好文章！',
    sections: [
      {
        heading: '1. 郵局 60 分鐘黃金配速＆三段快寫法',
        points: [
          '<strong>考場配速</strong>：英文單選＋國文閱讀測驗合計限時 <strong>25 分鐘</strong> → 留 <strong>35 分鐘</strong>從容寫出 500 字短文。',
          '<strong>第一段（破題立論，100 字）</strong>：開門見山回應題意，點出關鍵字與中心立場。',
          '<strong>第二段（實例論述，250 字）</strong>：直接套用你的資訊/服務案例（例如：數位轉型兼顧高齡長輩需求、防詐守護民眾血汗錢）。',
          '<strong>第三段（反思昇華，150 字）</strong>：連結中華郵政「可靠、親切、效率、創新」核心價值收尾！',
        ],
      },
    ],
    mnemonic: '💡 郵局短文四個萬用加分詞：「可靠、親切、效率、創新」（中華郵政官方核心價值！）',
  },
  {
    id: 'cneng-2',
    subject: 'cneng',
    title: '郵政＆金融高頻英文：核心單字表與 4 大必考文法公式',
    stars: 3,
    tags: ['國高中底子救星', '共同科目一'],
    summary: '郵局英文難度約高中程度，非常偏愛郵政服務、金融交易、資安防詐與商業書信單字！',
    sections: [
      {
        heading: '1. 郵局超高頻 12 個郵政／金融核心字',
        table: {
          headers: ['單字', '中文', '考題常見搭配'],
          rows: [
            ['parcel / postage', '包裹 / 郵資', 'deliver a parcel（投遞包裹）'],
            ['transaction', '交易', 'online financial transaction'],
            ['deposit / withdraw', '存款 / 提款', 'withdraw cash from an ATM'],
            ['fraud / phishing', '詐騙 / 釣魚', 'prevent financial fraud（防範金融詐騙）'],
            ['authenticate / verify', '驗證 / 核實', 'verify user identity'],
            ['comply / mandatory', '遵守 / 強制的', 'comply with security regulations'],
          ],
        },
      },
      {
        heading: '2. 必考四大文法公式',
        points: [
          '<code>Despite + 名詞片語</code> vs <code>Although + 完整子句</code>。',
          '<code>Not only + 助動詞 (did/does) + S + 原形動詞</code>（否定詞句首倒裝）。',
          '<code>逗號 , 後面絕不用 that</code>（非限定關代用 which / who）。',
          '<code>Neither A nor B</code> 動詞單複數看靠近動詞的 B。',
        ],
      },
    ],
    mnemonic: '💡 郵局英文保底心法：背熟「存款 deposit、提款 withdraw、詐騙 fraud、包裹 parcel、交易 transaction」這組字，閱讀測驗立刻看得懂一半！',
  },

  // ==================== 5. 第二試口試攻略 (1 篇) ====================
  {
    id: 'interview-1',
    subject: 'interview',
    title: '第二試口試 (30%) 必勝攻略：前端＋資管人 1 分鐘自介與高頻 5 問',
    stars: 3,
    tags: ['占總分30%', '筆試後決勝'],
    summary: '中華郵政口試僅約 10 分鐘（含 1 分鐘自介），評審最看重「穩定度、誠信、資安意識、團隊合作與對郵政數位服務的了解」！',
    sections: [
      {
        heading: '1. 報考檢核與 1 分鐘自我介紹公式',
        points: [
          '<strong>報名時間提醒</strong>：<strong>2027/01/20 ～ 2027/02/02</strong>（務必備妥畢業證書影本、資管系學歷證明與 2 吋證件照電子檔）。',
          '<strong>1 分鐘自介三段式</strong>：① 背景亮點（資管系＋前端工程師實戰經驗，熟悉 Web 安全與系統開發流程）→ ② 為什麼想進中華郵政（認同郵政深入全台每個角落的公益與數位轉型使命，希望用技術守護民眾儲匯與資安）→ ③ 未來期許（考取相關資安證照如 ISO 27001 LA / Security+，協助強化行動郵局與防詐系統）。',
        ],
      },
      {
        heading: '2. 郵局資訊／資安類口試高頻必考 5 問',
        points: [
          '<strong>Q1：你原本是前端工程師，為什麼想轉來中華郵政做資安／資訊？</strong> → 強調開發經驗讓你「更懂攻擊者如何找前端/API 漏洞（XSS/CSRF/IDOR）」，能在 SSDLC 左移階段就幫郵局擋掉弱點！',
          '<strong>Q2：你用過「行動郵局 App」或「i郵箱」嗎？覺得有什麼可以優化？</strong> → 考前務必實際下載體驗！從「無障礙高齡友善介面」與「FIDO 生物辨識防詐提示」切入，超加分！',
          '<strong>Q3：如果半夜系統發生勒索軟體或異常告警，你的處理步驟？</strong> → 秒答：先斷網隔離遏止擴散 → 1 小時內依資安法通報主管 → 保全日誌證據 → 啟動 3-2-1 乾淨備份還原。',
          '<strong>Q4：如果業務單位為了趕上線，要求你先跳過資安弱點掃描怎麼辦？</strong> → 展現溝通彈性＋底線思維：先釐清風險等級，若屬高風險漏洞堅持不可放行，但主動提供「WAF 虛擬修補」或協助加班修復，兼顧進度與安全！',
        ],
      },
    ],
    mnemonic: '💡 郵局口試萬用態度：「技術專業＋謙虛穩定＋以民眾資產安全為優先」＝ 90 分錄取密碼！',
  },
];
