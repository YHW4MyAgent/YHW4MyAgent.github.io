// UI strings + language picker (v0.11.0). Pure data/logic, shared by
// the game page and Node tests. Language follows the browser.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GameI18n = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var STRINGS = {
    "zh-Hant": {
      title: "蒙娜麗莎不能笑",
      play: "開始玩",
      modalTitle: "開啟前置鏡頭",
      modalBody: "這場一分鐘挑戰需要開啟你的前置鏡頭來偵測表情。\n遊戲完全在你的瀏覽器裡執行，影像不會送到任何後端、不上傳、不錄影。\n影像辨識使用 Google MediaPipe Face Landmarker，在你的裝置上以 WASM 本機運算。\n笑超過 0.3 秒，或鏡頭五秒偵測不到你的臉，就算輸喔。",
      exit: "退出", start: "開始",
      exitHint: "瀏覽器不讓我關分頁，請手動關閉這個分頁。",
      loading: "正在開啟相機與載入偵測模型…",
      calibrating: "校準中：請面無表情看著鏡頭… {s} 秒",
      remain: "剩 {s} 秒",
      survived: "你撐了 {s} 秒",
      playAgain: "再玩一次",
      loseSmile: "你笑了。蒙娜麗莎早就料到了。",
      loseNoFace: "躲起來不算贏喔，臉呢？",
      winText: "哼……五百年來第一次。算你厲害，但我不服。",
      taunts: [
        "五秒都撐不住？她連熱身都還沒開始。",
        "就這樣？她的顏藝才剛上菜呢。",
        "還不錯，可惜笑點比她的眉毛還低。",
        "差一點了，但「差一點」也是輸喔。",
        "幾乎要贏了，她剛剛真的有點緊張。"
      ],
      errDenied: "相機權限被拒絕了。請到瀏覽器設定允許相機，再按一次開始。",
      errNoCam: "找不到相機裝置。",
      noCamera: "這台裝置沒有鏡頭，無法遊玩。請換有前置鏡頭的手機或平板。",
      errGeneric: "啟動失敗，請再試一次。",
      errUnsupported: "這個瀏覽器不支援相機，請用 Safari 或 Chrome 開啟。",
      showcase: "表情秀模式",
      credit: "原畫：Leonardo da Vinci《蒙娜麗莎》（公有領域）"
    },
    "zh-Hans": {
      title: "蒙娜丽莎不能笑",
      play: "开始玩",
      modalTitle: "开启前置摄像头",
      modalBody: "这场一分钟挑战需要开启你的前置摄像头来侦测表情。\n游戏完全在你的浏览器里执行，影像不会送到任何后端、不上传、不录影。\n影像辨识使用 Google MediaPipe Face Landmarker，在你的装置上以 WASM 本机运算。\n笑超过 0.3 秒，或摄像头五秒侦测不到你的脸，就算输哦。",
      exit: "退出", start: "开始",
      exitHint: "浏览器不让我关分页，请手动关闭这个分页。",
      loading: "正在开启相机与载入侦测模型…",
      calibrating: "校准中：请面无表情看着镜头… {s} 秒",
      remain: "剩 {s} 秒",
      survived: "你撑了 {s} 秒",
      playAgain: "再玩一次",
      loseSmile: "你笑了。蒙娜丽莎早就料到了。",
      loseNoFace: "躲起来不算赢哦，脸呢？",
      winText: "哼……五百年来第一次。算你厉害，但我不服。",
      taunts: [
        "五秒都撑不住？她连热身都还没开始。",
        "就这样？她的颜艺才刚上菜呢。",
        "还不错，可惜笑点比她的眉毛还低。",
        "差一点了，但「差一点」也是输哦。",
        "几乎要赢了，她刚刚真的有点紧张。"
      ],
      errDenied: "相机权限被拒绝了。请到浏览器设定允许相机，再按一次开始。",
      errNoCam: "找不到相机装置。",
      noCamera: "这台装置没有摄像头，无法游玩。请换有前置摄像头的手机或平板。",
      errGeneric: "启动失败，请再试一次。",
      errUnsupported: "这个浏览器不支持相机，请用 Safari 或 Chrome 开启。",
      showcase: "表情秀模式",
      credit: "原画：Leonardo da Vinci《蒙娜丽莎》（公有领域）"
    },
    en: {
      title: "Mona Lisa Can't Laugh",
      play: "Play",
      modalTitle: "Turn On Your Front Camera",
      modalBody: "This one-minute challenge needs your front camera to detect your expression.\nThe game runs entirely in your browser. Your image is never sent to any server, uploaded, or recorded.\nFace detection uses Google MediaPipe Face Landmarker, running locally on your device via WASM.\nSmile for more than 0.3 seconds, or hide from the camera for five, and you lose.",
      exit: "Exit", start: "Start",
      exitHint: "The browser won't let me close this tab — please close it yourself.",
      loading: "Opening camera and loading the detection model…",
      calibrating: "Calibrating: keep a straight face… {s}s",
      remain: "{s}s left",
      survived: "You lasted {s} seconds",
      playAgain: "Play Again",
      loseSmile: "You laughed. She knew you would.",
      loseNoFace: "Hiding doesn't count. Where did your face go?",
      winText: "Hmph… the first time in five hundred years. Fine, you win. I don't accept it, though.",
      taunts: [
        "Not even five seconds? She hadn't even warmed up.",
        "That's it? Her act was just getting started.",
        "Not bad — shame your funny bone is lower than her eyebrows.",
        "So close. But \"so close\" still loses.",
        "Almost! She was genuinely nervous for a second there."
      ],
      errDenied: "Camera permission was denied. Allow the camera in your browser settings and press Start again.",
      errNoCam: "No camera found.",
      noCamera: "This device has no camera, so the game can't be played. Please use a phone or tablet with a front camera.",
      errGeneric: "Couldn't start. Please try again.",
      errUnsupported: "This browser doesn't support cameras. Please use Safari or Chrome.",
      showcase: "Showcase mode",
      credit: "Painting: Leonardo da Vinci, Mona Lisa (public domain)"
    },
    ja: {
      title: "モナ・リザは笑えない",
      play: "プレイ",
      modalTitle: "フロントカメラをオンに",
      modalBody: "この1分間チャレンジでは、表情を検出するためにフロントカメラが必要です。\nゲームはすべてブラウザ内で動作し、映像がサーバーへ送られたり、アップロード・録画されたりすることはありません。\n顔検出には Google MediaPipe Face Landmarker を使用し、WASM で端末上ローカル実行されます。\n0.3秒以上笑うか、5秒間顔が検出できないと負けです。",
      exit: "退出", start: "開始",
      exitHint: "ブラウザがタブを閉じさせてくれません。手動で閉じてください。",
      loading: "カメラを開いて検出モデルを読み込んでいます…",
      calibrating: "校正中：無表情でカメラを見てください… {s}秒",
      remain: "残り {s} 秒",
      survived: "{s} 秒耐えました",
      playAgain: "もう一度",
      loseSmile: "笑いましたね。彼女は分かっていました。",
      loseNoFace: "隠れても勝ちにはなりません。顔はどこですか？",
      winText: "ふん……五百年で初めて。あなたの勝ちです。でも納得していません。",
      taunts: [
        "5秒も持たない？彼女はまだ準備運動すらしていません。",
        "それだけ？彼女の顔芸はこれからでした。",
        "なかなか。でも笑いの沸点が彼女の眉より低いですね。",
        "あと少し。でも「あと少し」も負けです。",
        "ほぼ勝ちでした。彼女、本当に少し焦っていましたよ。"
      ],
      errDenied: "カメラの許可が拒否されました。ブラウザ設定で許可して、もう一度開始してください。",
      errNoCam: "カメラが見つかりません。",
      noCamera: "この端末にはカメラがないため遊べません。フロントカメラのあるスマホやタブレットでお試しください。",
      errGeneric: "開始できませんでした。もう一度お試しください。",
      errUnsupported: "このブラウザはカメラに対応していません。Safari か Chrome で開いてください。",
      showcase: "表情ショーモード",
      credit: "原画：Leonardo da Vinci『モナ・リザ』（パブリックドメイン）"
    },
    ko: {
      title: "모나리자는 웃을 수 없다",
      play: "플레이",
      modalTitle: "전면 카메라 켜기",
      modalBody: "이 1분 챌린지는 표정을 감지하기 위해 전면 카메라가 필요합니다.\n게임은 전적으로 브라우저 안에서 실행되며, 영상은 어떤 서버로도 전송·업로드·녹화되지 않습니다.\n얼굴 인식은 Google MediaPipe Face Landmarker를 사용해 WASM으로 기기에서 로컬 실행됩니다.\n0.3초 넘게 웃거나, 5초 동안 얼굴이 감지되지 않으면 패배입니다.",
      exit: "나가기", start: "시작",
      exitHint: "브라우저가 탭을 닫지 못하게 합니다. 직접 닫아 주세요.",
      loading: "카메라를 열고 감지 모델을 불러오는 중…",
      calibrating: "보정 중: 무표정으로 카메라를 보세요… {s}초",
      remain: "{s}초 남음",
      survived: "{s}초 버텼습니다",
      playAgain: "다시 하기",
      loseSmile: "웃었네요. 그녀는 이미 알고 있었습니다.",
      loseNoFace: "숨는 건 승리가 아니에요. 얼굴은 어디 갔죠?",
      winText: "흥… 오백 년 만에 처음이네요. 당신의 승리입니다. 하지만 인정 못 해요.",
      taunts: [
        "5초도 못 버텨요? 그녀는 몸풀기도 안 했는데요.",
        "겨우 그 정도? 그녀의 표정 연기는 이제 시작이었어요.",
        "나쁘지 않네요. 웃음 문턱이 그녀의 눈썹보다 낮아서 아쉽지만요.",
        "아깝네요. 하지만 \"아깝다\"도 패배입니다.",
        "거의 이길 뻔했어요. 그녀가 정말 잠깐 긴장했거든요."
      ],
      errDenied: "카메라 권한이 거부되었습니다. 브라우저 설정에서 허용한 뒤 다시 시작해 주세요.",
      errNoCam: "카메라를 찾을 수 없습니다.",
      noCamera: "이 기기에는 카메라가 없어 플레이할 수 없습니다. 전면 카메라가 있는 휴대폰이나 태블릿을 사용해 주세요.",
      errGeneric: "시작하지 못했습니다. 다시 시도해 주세요.",
      errUnsupported: "이 브라우저는 카메라를 지원하지 않습니다. Safari나 Chrome으로 열어 주세요.",
      showcase: "표정 쇼 모드",
      credit: "원화: Leonardo da Vinci 《모나리자》 (퍼블릭 도메인)"
    }
  };

  function pickLang(languages) {
    var list = Array.isArray(languages) ? languages : [languages];
    for (var i = 0; i < list.length; i++) {
      var raw = String(list[i] || "").toLowerCase();
      if (!raw) continue;
      if (raw.indexOf("zh") === 0) {
        if (/hant|tw|hk|mo/.test(raw)) return "zh-Hant";
        if (/hans|cn|sg|my/.test(raw)) return "zh-Hans";
        return "zh-Hant";
      }
      if (raw.indexOf("ja") === 0) return "ja";
      if (raw.indexOf("ko") === 0) return "ko";
      if (raw.indexOf("en") === 0) return "en";
    }
    return "en";
  }
  function tauntFor(lang, seconds) {
    var t = (STRINGS[lang] || STRINGS.en).taunts;
    var idx = seconds < 5 ? 0 : seconds < 15 ? 1 : seconds < 30 ? 2 : seconds < 45 ? 3 : 4;
    return t[idx];
  }
  function fmt(template, s) { return String(template).replace("{s}", s); }
  return { STRINGS: STRINGS, pickLang: pickLang, tauntFor: tauntFor, fmt: fmt };
});
