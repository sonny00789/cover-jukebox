export type UiLang = 'ZH' | 'EN' | 'JP' | 'ID';

export const UI_LANGS: { code: UiLang; label: string }[] = [
  { code: 'ZH', label: 'ZH' },
  { code: 'EN', label: 'EN' },
  { code: 'JP', label: 'JP' },
  { code: 'ID', label: 'ID' },
];

export interface UiStrings {
  guide: string;
  aiConnected: string;
  aiTriviaBtn: string;
  about: string;
  soloMode: string;
  partyMode: string;
  brandStep: string;
  poolCount: (n: number) => string;
  brandAllSub: string;
  brandHoloSub: string;
  brandStarsSub: string;
  typeStep: string;
  typeAll: string;
  typeOrig: string;
  typeCover: string;
  includeCollabs: string;
  includeCollabsShort: string;
  oshiStep: string;
  oshiAllPlaceholder: string;
  oshiAllShort: string;
  groupLabel: string;
  allGroups: string;
  countLabel: string;
  questionsUnit: string;
  timeLabel: string;
  unlimited: string;
  secondsUnit: string;
  yearLabel: string;
  allYears: string;
  offsetLabel: string;
  offsetVocal: string;
  offsetVerse: string;
  offsetIntro: string;
  startBtn: (n: number) => string;
  notEnoughSongs: string;
  nicknamePlaceholder: string;
  createRoom: string;
  joinCodePlaceholder: string;
  joinRoom: string;
  nowSpinning: string;
  tapToSpin: string;
  nextTrack: string;
  pauseTrack: string;
  playTrack: string;
  originalBadge: string;
  coverBadge: string;
  originalArtistPrefix: string;
  youtubeMv: string;
  aiSongTrivia: string;
  aiLoading: string;
  aiCardTitle: string;
  aiRefOnly: string;
  aiDisclaimer: string;
  replayClip: string;
  extendClip: (sec: number) => string;
  maxClipReached: string;
  giveUpReveal: string;
  vocalPos: (ts: string) => string;
  ptsForCorrect: (pts: number) => string;
  bufferingAudio: string;
  playingStage: (label: string) => string;
  readyStage: (label: string) => string;
  nextQuestion: (next: number, total: number) => string;
  viewResults: string;
  exit: string;
  comboLabel: (n: number) => string;
  totalScore: string;
  accuracy: string;
  maxCombo: string;
  downloadCard: string;
  playAgain: string;
  backLobby: string;
  reviewTitle: string;
  rankTitles: {
    sss: string;
    s: string;
    a: string;
    b: string;
    c: string;
  };
  cardSubtitle: string;
  cardChamberTag: string;
  cardFastestBadge: string;
  cardSessionPickBadge: string;
  cardClipUnit: (sec: number) => string;
  cardPtsSuffix: string;
  cardAccShort: string;
  cardComboShort: string;
  cardQrTitle: string;
  cardQrSub: string;
  talentPickerTitle: string;
  talentPickerSub: string;
  talentSearchPlaceholder: string;
  talentAllOption: string;
  songsUnit: string;
  partyRoomTitle: string;
  leaveRoom: string;
  copyLink: string;
  copied: string;
  playersJoined: (n: number, max: number) => string;
  maxPlayersLabel: string;
  playersUnit: string;
  roomFullTitle: (max: number) => string;
  roomFullDesc: string;
  roomFullBackBtn: string;
  partyEntryJoinTitle: string;
  partyEntryHostTitle: string;
  partyEntryRoomCodeLabel: string;
  partyEntryNameLabel: string;
  partyEntryConfirmJoin: string;
  partyEntryConfirmHost: string;
  partyEntryCancel: string;
  partyEntryChecking: string;
  partyEntryOccupied: (n: number, max: number) => string;
  partyEntryNoHostYet: string;
  partyEntryEmptyError: string;
  partyEntryDuplicateError: (name: string) => string;
  partyEntryNameOk: string;
  partyEntryUseSuggestion: (name: string) => string;
  partyEntryInRoomLabel: string;
  introSkip: string;
  startPartySync: string;
  waitingHost: string;
  waitingHostNext: string;
  waitingHostResults: string;
  partyStandingsTab: string;
  partySetlistTab: string;
  partyRankBanner: (rank: number, total: number) => string;
  partyChampionTag: string;
  partyCardSubtitle: (roomCode: string, total: number) => string;
  partyCardStandingsTitle: (roomCode: string) => string;
  partyDownloadCard: string;
  partyYouTag: string;
  shareCard: string;
  partyShareCard: string;
  shareModalHeading: string;
  shareModalSub: string;
  shareSaveCard: string;
  shareNativeBtn: string;
  shareCopyText: string;
  shareCopiedText: string;
  shareIgHint: string;
  shareGenerating: string;
  lbSubmitBtn: string;
  lbViewBtn: string;
  lbModalTitle: string;
  lbLiveBadge: string;
  lbLocalBadge: string;
  lbNicknamePlaceholder: string;
  lbSubmitAction: string;
  lbSubmitting: string;
  lbSubmittedBadge: (rank: number, total: number) => string;
  lbFilterAll: string;
  lbFilterAny: string;
  lbExactPreset: string;
  lbAllPreset: string;
  lbBrandLabel: string;
  lbTypeLabel: string;
  lbCollabLabel: string;
  lbSoloOnly: string;
  lbOshiLabel: string;
  lbEmpty: string;
  lbLoading: string;
  lbNameRequired: string;
  lbTotalEntries: (n: number) => string;
  shareSummarySolo: (params: {
    filterTag: string;
    score: number;
    correct: number;
    total: number;
    accuracy: number;
    rankTitle: string;
    fastestTitle?: string;
  }) => string;
  shareSummaryParty: (params: {
    filterTag: string;
    rank: number;
    totalPlayers: number;
    score: number;
    correct: number;
    total: number;
    accuracy: number;
    rankTitle: string;
  }) => string;
  unlockMobileAudioBtn: string;
  mobileAudioReady: string;
  autoplayBlockedTapHint: string;
  geminiModalTitle: string;
  geminiModalDesc: string;
  geminiGetKey: string;
  saveKey: string;
  saved: string;
  aboutDisclaimer: string;
  moreWorks: string;
  aboutWorks: {
    gts: string;
    gacha: string;
    wipesub: string;
  };
  contactHeading: string;
  contactCopyBtn: string;
  contactCopiedBtn: string;
  // 6-step Interactive Spotlight Walkthrough
  tourBadge: string;
  tourPrev: string;
  tourNext: string;
  tourSkip: string;
  tourStart: string;
  tourSteps: {
    targetId: string;
    pill: string;
    title: string;
    desc: string;
  }[];
}

export function localizeDisplayTalent(raw: string, lang: UiLang): string {
  if (!raw || lang === 'ZH') return raw;
  // Pattern 1: "hololive 合唱（43 位成員）" / "HOLOSTARS 合唱（12 位成員）"
  const m1 = raw.match(/^(.+?)\s*合唱[（(]\s*(\d+)\s*位成員\s*[）)]$/);
  if (m1) {
    const [, prefix, count] = m1;
    if (lang === 'EN') return `${prefix} Chorus (${count} Members)`;
    if (lang === 'JP') return `${prefix} 合唱（${count}名）`;
    return `${prefix} Kolaborasi (${count} Talent)`;
  }
  // Pattern 2: "Gen 0（5 位合唱）"
  const m2 = raw.match(/^(.+?)[（(]\s*(\d+)\s*位合唱\s*[）)]$/);
  if (m2) {
    const [, unit, count] = m2;
    if (lang === 'EN') return `${unit} (${count}-Member Collab)`;
    if (lang === 'JP') return `${unit}（${count}名コラボ）`;
    return `${unit} (Kolaborasi ${count} Talent)`;
  }
  return raw;
}

export const TRANSLATIONS: Record<UiLang, UiStrings> = {
  ZH: {
    guide: '導覽',
    aiConnected: 'AI 已連線',
    aiTriviaBtn: 'AI 冷知識',
    about: '關於',
    soloMode: '單人挑戰',
    partyMode: '派對同樂（2–20 人）',
    brandStep: '01 · 品牌',
    poolCount: (n) => `題庫 ${n.toLocaleString()} 首`,
    brandAllSub: '全體 110 位成員',
    brandHoloSub: '統一品牌 82 位',
    brandStarsSub: '28 位成員',
    typeStep: '02 · 曲風',
    typeAll: '原創＋翻唱',
    typeOrig: '原創曲',
    typeCover: '翻唱曲',
    includeCollabs: '含多人合唱（選配）',
    includeCollabsShort: '含多人合唱',
    oshiStep: '03 · 推角專場',
    oshiAllPlaceholder: '全體隨機（點此指定成員）',
    oshiAllShort: '全部成員',
    groupLabel: '組合',
    allGroups: '全部組合',
    countLabel: '題數',
    questionsUnit: '題',
    timeLabel: '限時',
    unlimited: '無限制',
    secondsUnit: '秒',
    yearLabel: '年份',
    allYears: '全部年份',
    offsetLabel: '片段定位',
    offsetVocal: '人聲精華（推薦）',
    offsetVerse: '主歌開口',
    offsetIntro: '0 秒純前奏',
    startBtn: (n) => `START · 開始挑戰（${n.toLocaleString()} 首）`,
    notEnoughSongs: '此條件不足 4 首，請放寬篩選',
    nicknamePlaceholder: '你的暱稱',
    createRoom: '建立包廂',
    joinCodePlaceholder: '6 碼房號',
    joinRoom: '加入包廂',
    nowSpinning: 'JUKEBOX NOW PLAYING',
    tapToSpin: '點此啟動點唱機播放',
    nextTrack: '換一首',
    pauseTrack: '暫停',
    playTrack: '播放',
    originalBadge: '原創曲',
    coverBadge: '翻唱曲',
    originalArtistPrefix: '原唱：',
    youtubeMv: 'YouTube MV',
    aiSongTrivia: 'AI 歌曲冷知識',
    aiLoading: '查詢中…',
    aiCardTitle: 'Gemini 歌曲冷知識',
    aiRefOnly: 'AI 生成・僅供參考',
    aiDisclaimer: '※ 以上內容由 AI 自動生成，廠牌、詞曲作者或細節可能有誤，請以官方資訊為準。',
    replayClip: '重播片段',
    extendClip: (sec) => `延長至 ${sec} 秒`,
    maxClipReached: '已達 15 秒',
    giveUpReveal: '聽不出來，直接揭曉',
    vocalPos: (ts) => `人聲定位 ${ts} 起`,
    ptsForCorrect: (pts) => `答對 +${pts} 分`,
    bufferingAudio: '載入人聲片段中…',
    playingStage: (l) => `播放中：${l}`,
    readyStage: (l) => `就緒：${l}`,
    nextQuestion: (n, t) => `下一題（${n} / ${t}）→`,
    viewResults: '查看成績卡 →',
    exit: '退出',
    comboLabel: (n) => `${n} 連擊`,
    totalScore: '總分',
    accuracy: '命中率',
    maxCombo: '最高連擊',
    downloadCard: '下載成績卡 (PNG)',
    playAgain: '再玩一局',
    backLobby: '回點唱機大廳',
    reviewTitle: '本場歌單回顧（點擊直連 YouTube MV）',
    rankTitles: {
      sss: 'COVER 傳說級樂評',
      s: '箱推全通大師',
      a: '資深前奏殺手',
      b: '點唱機常客',
      c: '見習點唱新星',
    },
    cardSubtitle: '45 RPM OSHI RECORD CARD',
    cardChamberTag: '45 RPM SINGLE PULL-OUT · 本場最速神曲',
    cardFastestBadge: '⚡ 本場最速秒殺',
    cardSessionPickBadge: '♪ 本場推薦重聽曲',
    cardClipUnit: (sec) => `${sec}秒片段`,
    cardPtsSuffix: '分',
    cardAccShort: '命中率',
    cardComboShort: '連擊',
    cardQrTitle: '掃碼挑戰',
    cardQrSub: 'hololive & HOLOSTARS 復古點唱猜歌',
    talentPickerTitle: '選擇指定成員（推角專場）',
    talentPickerSub: '搜尋 hololive / HOLOSTARS 全體 110 位成員',
    talentSearchPlaceholder: '輸入成員名或組合（例：Suisei, Gura, Astel, Bettel）',
    talentAllOption: '✦ 不指定（全體隨機出題）',
    songsUnit: '首',
    partyRoomTitle: '派對點唱包廂',
    leaveRoom: '離開',
    copyLink: '複製邀請連結',
    copied: '已複製！',
    playersJoined: (n, m) => `已加入玩家（${n} / ${m}）`,
    maxPlayersLabel: '上限',
    playersUnit: '人',
    roomFullTitle: (m) => `此包廂人數已滿（上限 ${m} 人）`,
    roomFullDesc: '你可以返回大廳自行建立新包廂，或稍後再試。',
    roomFullBackBtn: '返回大廳 / 自己開新包廂',
    partyEntryJoinTitle: '輸入暱稱進入派對包廂',
    partyEntryHostTitle: '輸入房主暱稱並建立包廂',
    partyEntryRoomCodeLabel: '包廂房號',
    partyEntryNameLabel: '玩家暱稱（不可與包廂內成員重複）',
    partyEntryConfirmJoin: '進入包廂',
    partyEntryConfirmHost: '建立並進入包廂',
    partyEntryCancel: '返回大廳',
    partyEntryChecking: '正在同步包廂成員名單…',
    partyEntryOccupied: (n, m) => `包廂內目前 ${n} / ${m} 人`,
    partyEntryNoHostYet: '尚未偵測到房主，可先輸入暱稱入場等候',
    partyEntryEmptyError: '請先輸入你的暱稱才能進入包廂',
    partyEntryDuplicateError: (name) => `「${name}」已被包廂內其他玩家使用，請換一個暱稱`,
    partyEntryNameOk: '✓ 此暱稱可以使用',
    partyEntryUseSuggestion: (name) => `改用「${name}」`,
    partyEntryInRoomLabel: '目前包廂成員',
    introSkip: '跳過 Skip →',
    startPartySync: '全員同步開戰！',
    waitingHost: '等待房主按下開始…',
    waitingHostNext: '等待房主切換下一題…',
    waitingHostResults: '等待房主公開成績卡…',
    partyStandingsTab: '包廂排行',
    partySetlistTab: '本場歌單',
    partyRankBanner: (r, n) => `派對第 ${r} 名 / 共 ${n} 人`,
    partyChampionTag: '本場冠軍',
    partyCardSubtitle: (code, n) => `PARTY BATTLE · 房號 #${code} · ${n} 人同樂`,
    partyCardStandingsTitle: (code) => `包廂最終排行 · #${code}`,
    partyDownloadCard: '下載派對成績卡 (PNG)',
    partyYouTag: '你',
    shareCard: '分享成績卡',
    partyShareCard: '分享派對成績卡',
    shareModalHeading: '一鍵分享成績到社群',
    shareModalSub: '自動帶入個人分數、稱號與專屬成績卡連結',
    shareSaveCard: '儲存成績圖卡',
    shareNativeBtn: 'IG / 原生分享',
    shareCopyText: '複製成績文字與連結',
    shareCopiedText: '已複製成績文字與連結',
    shareIgHint: '已儲存圖卡並複製文案，可於 IG 上傳限動或貼文',
    shareGenerating: '正在壓製 45 RPM 成績卡…',
    lbSubmitBtn: '登錄排行',
    lbViewBtn: '排行榜',
    lbModalTitle: 'HALL OF FAME · 排行榜',
    lbLiveBadge: 'GLOBAL LIVE',
    lbLocalBadge: 'LOCAL PREVIEW',
    lbNicknamePlaceholder: '輸入登錄暱稱（最多 20 字）',
    lbSubmitAction: '送出登錄',
    lbSubmitting: '登錄中…',
    lbSubmittedBadge: (r, total) => `已登錄 · 第 ${r} / ${total} 名`,
    lbFilterAll: '全部',
    lbFilterAny: '不限',
    lbExactPreset: '本場組合',
    lbAllPreset: '全部排行',
    lbBrandLabel: '品牌',
    lbTypeLabel: '曲種',
    lbCollabLabel: '合唱',
    lbSoloOnly: '純獨唱',
    lbOshiLabel: 'Oshi',
    lbEmpty: '此組合尚未有登錄紀錄，馬上登錄搶下第 1 名！',
    lbLoading: '載入排行榜中…',
    lbNameRequired: '請先輸入暱稱再登錄',
    lbTotalEntries: (n) => `共 ${n.toLocaleString()} 筆紀錄`,
    shareSummarySolo: ({ filterTag, score, correct, total, accuracy, rankTitle, fastestTitle }) =>
      `我在《Who's COVER?》【${filterTag}】拿下 ${score.toLocaleString()} 分（${rankTitle}），答對 ${correct}/${total} 題（命中率 ${accuracy}%）${fastestTitle ? `，最速秒殺《${fastestTitle}》` : ''}！快來挑戰你能聽出幾首 hololive & HOLOSTARS 歌曲 #WhosCOVER #hololive #HOLOSTARS`,
    shareSummaryParty: ({ filterTag, rank, totalPlayers, score, correct, total, accuracy, rankTitle }) =>
      `我在《Who's COVER?》派對包廂【${filterTag}】奪得第 ${rank} 名（共 ${totalPlayers} 人）！拿下 ${score.toLocaleString()} 分（${rankTitle}），答對 ${correct}/${total} 題（${accuracy}%）！快來一起點唱挑戰 #WhosCOVER #hololive #HOLOSTARS`,
    unlockMobileAudioBtn: '點此解鎖手機音效（開局自動播歌）',
    mobileAudioReady: '音效已就緒 · 等待房主按下開始…',
    autoplayBlockedTapHint: '瀏覽器攔截自動播放 — 點此播放本題音訊',
    geminiModalTitle: 'Google AI Studio 金鑰設定',
    geminiModalDesc: '接上你自己的免費 Google AI Studio 金鑰，即可在點唱機與答題揭曉時查詢「AI 歌曲冷知識」。金鑰僅存於瀏覽器本機，不填也能完整遊玩。',
    geminiGetKey: '前往 AI Studio 免費取得',
    saveKey: '儲存金鑰',
    saved: '已儲存！',
    aboutDisclaimer: '本專案為非官方粉絲向互動點唱猜歌遊戲，遵循 COVER 株式會社二次創作規範製作。所有音樂透過 YouTube 官方嵌入播放，版權歸 COVER Corp. 及各原著作權人所有。',
    moreWorks: '曜映數位科技更多作品',
    aboutWorks: {
      gts: '猜歌大挑戰｜前奏搶答＆派對同樂',
      gacha: '幸運扭蛋機｜抽籤靈感＆直播贊助抽獎',
      wipesub: 'WipeSub 隨聲字幕｜唱到哪亮到哪 KTV 逐字字幕',
    },
    contactHeading: '品牌聯名 / 遊戲化合作 / 聯繫我們',
    contactCopyBtn: '複製',
    contactCopiedBtn: '已複製',
    tourBadge: '機台功能導覽',
    tourPrev: '上一步',
    tourNext: '下一步',
    tourSkip: '跳過',
    tourStart: '開始體驗！',
    tourSteps: [
      {
        targetId: 'marquee',
        pill: '封面滾筒＆播歌區',
        title: '隨機輪播原創＆翻唱曲',
        desc: '進入大廳即自動挑歌播放，可按 PAUSE／NEXT 切換滾筒換曲，播畢也會自動播下一首；點擊右下頻譜區可直連官方 YouTube MV。',
      },
      {
        targetId: 'mode-brand',
        pill: '模式與品牌選擇',
        title: '切換單人／派對與官方品牌題庫',
        desc: '左側金屬撥桿切換 Solo 單人挑戰或 Party 派對包廂（最多 20 人掃碼同樂）；右側選擇 hololive production、hololive 或 HOLOSTARS。',
      },
      {
        targetId: 'filters',
        pill: '曲風・合唱・推角專場',
        title: '篩選曲種、合唱選配與指定藝人',
        desc: '推桿切換原創／全部／翻唱，中間按鍵可選配加入多人合唱曲，右側 Oshi 可鎖定單一成員專場。',
      },
      {
        targetId: 'knobs',
        pill: '5 顆精密旋鈕',
        title: '微調組合、題數、限時與人聲定位',
        desc: '點擊旋鈕調整期數、組合、題數、限時與發行年份；「人聲定位」預設直切人聲精華段，避免同首翻唱曲前奏雷同難以辨識。',
      },
      {
        targetId: 'start',
        pill: '啟動猜歌挑戰',
        title: '按下 START 開始並收藏成績卡',
        desc: '答題時右上切換為翻頁倒數時鐘、支援鍵盤 A–D／1–4 快答。可下載專屬成績卡。',
      },
    ],
  },
  EN: {
    guide: 'Guide',
    aiConnected: 'AI Ready',
    aiTriviaBtn: 'AI Trivia',
    about: 'About',
    soloMode: 'Solo Battle',
    partyMode: 'Party Room (2–20)',
    brandStep: '01 · Brand',
    poolCount: (n) => `${n.toLocaleString()} tracks`,
    brandAllSub: 'All 110 talents',
    brandHoloSub: 'Unified 82 talents',
    brandStarsSub: '28 talents',
    typeStep: '02 · Song Type',
    typeAll: 'Orig + Cover',
    typeOrig: 'Original',
    typeCover: 'Cover',
    includeCollabs: 'Include collabs (opt)',
    includeCollabsShort: 'Collabs',
    oshiStep: '03 · Oshi Solo Mode',
    oshiAllPlaceholder: 'All talents (click to pick Oshi)',
    oshiAllShort: 'All Talents',
    groupLabel: 'Unit',
    allGroups: 'All Units',
    countLabel: 'Rounds',
    questionsUnit: '',
    timeLabel: 'Timer',
    unlimited: 'No limit',
    secondsUnit: 's',
    yearLabel: 'Year',
    allYears: 'All Years',
    offsetLabel: 'Clip Cue',
    offsetVocal: 'Vocal Hook (Rec)',
    offsetVerse: 'Opening Verse',
    offsetIntro: '0s Intro (Hard)',
    startBtn: (n) => `START BATTLE (${n.toLocaleString()} TRACKS)`,
    notEnoughSongs: 'Need at least 4 tracks — widen filters',
    nicknamePlaceholder: 'Your nickname',
    createRoom: 'Host Room',
    joinCodePlaceholder: 'Room Code',
    joinRoom: 'Join Room',
    nowSpinning: 'JUKEBOX NOW PLAYING',
    tapToSpin: 'Tap to Spin Jukebox',
    nextTrack: 'Next Track',
    pauseTrack: 'Pause',
    playTrack: 'Play',
    originalBadge: 'Original',
    coverBadge: 'Cover',
    originalArtistPrefix: 'Orig: ',
    youtubeMv: 'YouTube MV',
    aiSongTrivia: 'AI Song Trivia',
    aiLoading: 'Thinking…',
    aiCardTitle: 'Gemini Song Trivia',
    aiRefOnly: 'AI · May Inaccurate',
    aiDisclaimer: '※ AI-generated trivia may contain inaccurate labels, credits, or details. Always verify with official sources.',
    replayClip: 'Replay Clip',
    extendClip: (sec) => `Extend to ${sec}s`,
    maxClipReached: 'Max 15s',
    giveUpReveal: 'Skip & Reveal Answer',
    vocalPos: (ts) => `Vocal cue @ ${ts}`,
    ptsForCorrect: (pts) => `+${pts} pts`,
    bufferingAudio: 'Cueing vocal clip…',
    playingStage: (l) => `Spinning: ${l}`,
    readyStage: (l) => `Ready: ${l}`,
    nextQuestion: (n, t) => `Next Track (${n} / ${t}) →`,
    viewResults: 'View Score Card →',
    exit: 'Exit',
    comboLabel: (n) => `${n} Combo`,
    totalScore: 'Score',
    accuracy: 'Accuracy',
    maxCombo: 'Max Combo',
    downloadCard: 'Save Score Card (PNG)',
    playAgain: 'Play Again',
    backLobby: 'Back to Jukebox',
    reviewTitle: 'Session Setlist (click to open YouTube MV)',
    rankTitles: {
      sss: 'COVER Legend Maestro',
      s: 'DD All-Track Master',
      a: 'Veteran Intro Sniper',
      b: 'Jukebox Regular',
      c: 'Rookie Vinyl Spinner',
    },
    cardSubtitle: '45 RPM OSHI RECORD CARD',
    cardChamberTag: '45 RPM SINGLE PULL-OUT · FASTEST HIT',
    cardFastestBadge: '⚡ FASTEST HIT',
    cardSessionPickBadge: '♪ SESSION PICK',
    cardClipUnit: (sec) => `${sec}s CLIP`,
    cardPtsSuffix: 'PTS',
    cardAccShort: 'ACC',
    cardComboShort: 'COMBO',
    cardQrTitle: 'SCAN TO PLAY',
    cardQrSub: 'hololive & HOLOSTARS Song Challenge',
    talentPickerTitle: 'Pick Your Oshi (Solo Quiz)',
    talentPickerSub: 'Search all 110 hololive & HOLOSTARS talents',
    talentSearchPlaceholder: 'Search talent or unit (e.g. Suisei, Gura, Astel, Bettel)',
    talentAllOption: '✦ All Talents (Random)',
    songsUnit: 'songs',
    partyRoomTitle: 'Party Jukebox Room',
    leaveRoom: 'Leave',
    copyLink: 'Copy Invite Link',
    copied: 'Copied!',
    playersJoined: (n, m) => `Players (${n} / ${m})`,
    maxPlayersLabel: 'Max',
    playersUnit: 'P',
    roomFullTitle: (m) => `Room is Full (Max ${m} Players)`,
    roomFullDesc: 'Return to the jukebox lobby to host a new room, or try again later.',
    roomFullBackBtn: 'Back to Lobby / Host New Room',
    partyEntryJoinTitle: 'Enter Nickname to Join Party',
    partyEntryHostTitle: 'Enter Host Nickname',
    partyEntryRoomCodeLabel: 'ROOM',
    partyEntryNameLabel: 'Player Nickname (must be unique in room)',
    partyEntryConfirmJoin: 'Enter Room',
    partyEntryConfirmHost: 'Create & Enter Room',
    partyEntryCancel: 'Back to Lobby',
    partyEntryChecking: 'Checking players currently in room…',
    partyEntryOccupied: (n, m) => `${n} / ${m} players in room`,
    partyEntryNoHostYet: 'No host detected yet — enter nickname to join & wait',
    partyEntryEmptyError: 'Please enter a nickname before joining',
    partyEntryDuplicateError: (name) => `"${name}" is already taken in this room. Please choose another name.`,
    partyEntryNameOk: '✓ Nickname available',
    partyEntryUseSuggestion: (name) => `Use "${name}"`,
    partyEntryInRoomLabel: 'In Room',
    introSkip: 'Skip →',
    startPartySync: 'Start Synced Battle!',
    waitingHost: 'Waiting for host to start…',
    waitingHostNext: 'Waiting for host to advance…',
    waitingHostResults: 'Waiting for host to show score card…',
    partyStandingsTab: 'Standings',
    partySetlistTab: 'Setlist',
    partyRankBanner: (r, n) => `PARTY #${r} OF ${n}`,
    partyChampionTag: 'CHAMPION',
    partyCardSubtitle: (code, n) => `PARTY BATTLE · ROOM #${code} · ${n} PLAYERS`,
    partyCardStandingsTitle: (code) => `PARTY STANDINGS · #${code}`,
    partyDownloadCard: 'Save Party Card (PNG)',
    partyYouTag: 'YOU',
    shareCard: 'Share Score Card',
    partyShareCard: 'Share Party Card',
    shareModalHeading: 'Share Your Result to SNS',
    shareModalSub: 'Includes your score, rank title & play link — or save the PNG card',
    shareSaveCard: 'Save Card (PNG)',
    shareNativeBtn: 'IG / Native Share',
    shareCopyText: 'Copy Result Text & Link',
    shareCopiedText: 'Copied Text & Link!',
    shareIgHint: 'Card saved & caption copied — ready to post to IG Stories or Feed',
    shareGenerating: 'Pressing 45 RPM Score Card…',
    lbSubmitBtn: 'Submit',
    lbViewBtn: 'Rankings',
    lbModalTitle: 'HALL OF FAME · RANKINGS',
    lbLiveBadge: 'GLOBAL LIVE',
    lbLocalBadge: 'LOCAL PREVIEW',
    lbNicknamePlaceholder: 'Enter nickname (max 20)',
    lbSubmitAction: 'Submit Score',
    lbSubmitting: 'Saving…',
    lbSubmittedBadge: (r, total) => `Ranked #${r} / ${total}`,
    lbFilterAll: 'ALL',
    lbFilterAny: 'Any',
    lbExactPreset: 'This Ruleset',
    lbAllPreset: 'All Boards',
    lbBrandLabel: 'Brand',
    lbTypeLabel: 'Type',
    lbCollabLabel: 'Collabs',
    lbSoloOnly: 'Solo Only',
    lbOshiLabel: 'Oshi',
    lbEmpty: 'No scores in this ruleset yet — submit yours to claim #1!',
    lbLoading: 'Loading rankings…',
    lbNameRequired: 'Please enter a nickname first',
    lbTotalEntries: (n) => `${n.toLocaleString()} entries`,
    shareSummarySolo: ({ filterTag, score, correct, total, accuracy, rankTitle, fastestTitle }) =>
      `I scored ${score.toLocaleString()} pts (${rankTitle}) on Who's COVER? [${filterTag}] — ${correct}/${total} correct (${accuracy}%)${fastestTitle ? `, fastest hit: "${fastestTitle}"` : ''}! Can you guess more hololive & HOLOSTARS songs? #WhosCOVER #hololive #HOLOSTARS`,
    shareSummaryParty: ({ filterTag, rank, totalPlayers, score, correct, total, accuracy, rankTitle }) =>
      `I placed #${rank}/${totalPlayers} in a Who's COVER? Party Battle [${filterTag}] with ${score.toLocaleString()} pts (${rankTitle}, ${correct}/${total} · ${accuracy}%)! Challenge your oshi ears: #WhosCOVER #hololive #HOLOSTARS`,
    unlockMobileAudioBtn: 'Tap to Unlock Audio (Auto-Play)',
    mobileAudioReady: 'Audio Ready · Waiting for host…',
    autoplayBlockedTapHint: 'Autoplay blocked — Tap here to play clip',
    geminiModalTitle: 'Google AI Studio Key',
    geminiModalDesc: 'Connect your own free Google AI Studio key to unlock AI Song Trivia on both the Jukebox and quiz reveals. Stored locally only; optional to play.',
    geminiGetKey: 'Get free key at AI Studio',
    saveKey: 'Save Key',
    saved: 'Saved!',
    aboutDisclaimer: 'Unofficial fan-made interactive jukebox quiz created under COVER Corp. derivative work guidelines. All audio plays via official YouTube embeds; all rights belong to COVER Corp. and respective owners.',
    moreWorks: 'More by Caelora Digital',
    aboutWorks: {
      gts: 'Guess The Song｜Intro Quiz & Party Mode',
      gacha: 'Lucky Gacha｜Live Draw & Stream Giveaway',
      wipesub: 'WipeSub｜Auto-Synced Karaoke Subtitles',
    },
    contactHeading: 'Brand Collab / Gamification / Contact Us',
    contactCopyBtn: 'Copy',
    contactCopiedBtn: 'Copied',
    tourBadge: 'Jukebox Guide',
    tourPrev: 'Back',
    tourNext: 'Next',
    tourSkip: 'Skip',
    tourStart: "Let's Play!",
    tourSteps: [
      {
        targetId: 'marquee',
        pill: 'Cover Drum & Marquee',
        title: 'Auto-Spinning Original & Cover Songs',
        desc: 'Every visit spins a random track on the geared roller. Use PAUSE / NEXT to flip tracks, let songs auto-advance, or tap the spectrum bar to open the official YouTube MV.',
      },
      {
        targetId: 'mode-brand',
        pill: 'Mode & Brand Keys',
        title: 'Switch Solo / Party & Official Brand Pool',
        desc: 'Flip the metal toggle for Solo or QR Party rooms (up to 20 players), then pick hololive production, hololive, or HOLOSTARS.',
      },
      {
        targetId: 'filters',
        pill: 'Type · Collabs · Oshi',
        title: 'Filter Song Type, Collabs & Artist',
        desc: 'Slide between Original / All / Cover, toggle optional multi-talent Collabs, or click Oshi to focus exclusively on a single talent.',
      },
      {
        targetId: 'knobs',
        pill: '5 Precision Knobs',
        title: 'Dial Gen, Unit, Rounds, Timer & Vocal Cue',
        desc: 'Click knobs to adjust gen/unit, count, timer, year range, and Smart Vocal Cue—jumping straight to vocals so shared cover intros stay recognizable.',
      },
      {
        targetId: 'start',
        pill: 'Launch Challenge',
        title: 'Hit START & Save Your Score Card',
        desc: 'During rounds, the top-right switches to a flip countdown clock with A–D / 1–4 quick keys. Download your custom score card when finished.',
      },
    ],
  },
  JP: {
    guide: 'ガイド',
    aiConnected: 'AI 接続済',
    aiTriviaBtn: 'AI 豆知識',
    about: '概要',
    soloMode: 'ソロ挑戦',
    partyMode: 'パーティー（2–20人）',
    brandStep: '01 · ブランド',
    poolCount: (n) => `対象 ${n.toLocaleString()} 曲`,
    brandAllSub: '全 110 名',
    brandHoloSub: '統合ブランド 82 名',
    brandStarsSub: '28 名',
    typeStep: '02 · 楽曲タイプ',
    typeAll: 'オリ曲＋歌みた',
    typeOrig: 'オリジナル曲',
    typeCover: '歌ってみた',
    includeCollabs: 'コラボ曲を含む（任意）',
    includeCollabsShort: 'コラボ含む',
    oshiStep: '03 · 推し専属モード',
    oshiAllPlaceholder: '全員ランダム（タップで推し選択）',
    oshiAllShort: '全メンバー',
    groupLabel: 'ユニット',
    allGroups: '全ユニット',
    countLabel: '問題数',
    questionsUnit: '問',
    timeLabel: '制限時間',
    unlimited: '無制限',
    secondsUnit: '秒',
    yearLabel: '公開年',
    allYears: '全期間',
    offsetLabel: '再生位置',
    offsetVocal: 'ボーカルサビ（推奨）',
    offsetVerse: 'Aメロ歌い出し',
    offsetIntro: '0秒イントロ（難）',
    startBtn: (n) => `START・クイズ開始（${n.toLocaleString()} 曲）`,
    notEnoughSongs: '4曲未満です。条件を緩めてください',
    nicknamePlaceholder: 'ニックネーム',
    createRoom: 'ルーム作成',
    joinCodePlaceholder: 'ルームコード',
    joinRoom: '参加する',
    nowSpinning: 'JUKEBOX NOW PLAYING',
    tapToSpin: 'タップしてジュークボックス再生',
    nextTrack: '次の曲',
    pauseTrack: '一時停止',
    playTrack: '再生',
    originalBadge: 'オリ曲',
    coverBadge: '歌みた',
    originalArtistPrefix: '本家：',
    youtubeMv: 'YouTube MV',
    aiSongTrivia: 'AI 楽曲豆知識',
    aiLoading: '検索中…',
    aiCardTitle: 'Gemini 楽曲豆知識',
    aiRefOnly: 'AI生成・参考用',
    aiDisclaimer: '※ AIによる自動生成のため、レーベル名や制作クレジット等に誤りが含まれる場合があります。公式情報をご確認ください。',
    replayClip: 'もう一度聴く',
    extendClip: (sec) => `${sec}秒まで延長`,
    maxClipReached: '最大15秒',
    giveUpReveal: 'ギブアップして正解を見る',
    vocalPos: (ts) => `ボーカル位置 ${ts}〜`,
    ptsForCorrect: (pts) => `正解 +${pts} pt`,
    bufferingAudio: 'ボーカル部分を読み込み中…',
    playingStage: (l) => `再生中：${l}`,
    readyStage: (l) => `待機中：${l}`,
    nextQuestion: (n, t) => `次の曲へ（${n} / ${t}）→`,
    viewResults: '結果カードを見る →',
    exit: '終了',
    comboLabel: (n) => `${n} コンボ`,
    totalScore: 'スコア',
    accuracy: '正答率',
    maxCombo: '最大コンボ',
    downloadCard: '結果カード保存 (PNG)',
    playAgain: 'もう一度遊ぶ',
    backLobby: 'ロビーに戻る',
    reviewTitle: '今回のセットリスト（クリックでMV視聴）',
    rankTitles: {
      sss: 'COVER 伝説の音の達人',
      s: '箱推し全通マスター',
      a: '熟練イントロキラー',
      b: 'ジュークボックス常連',
      c: '見習いルーキー',
    },
    cardSubtitle: '45 RPM OSHI RECORD CARD',
    cardChamberTag: '45 RPM SINGLE PULL-OUT · 本場最速正解',
    cardFastestBadge: '⚡ 最速正解',
    cardSessionPickBadge: '♪ 今回のおすすめ曲',
    cardClipUnit: (sec) => `${sec}秒再生`,
    cardPtsSuffix: 'PT',
    cardAccShort: '正答率',
    cardComboShort: 'コンボ',
    cardQrTitle: 'QRで挑戦！',
    cardQrSub: 'hololive & HOLOSTARS 楽曲イントロクイズ',
    talentPickerTitle: '推しメンバーを選択',
    talentPickerSub: 'hololive / HOLOSTARS 全110名から検索',
    talentSearchPlaceholder: '名前やユニットで検索（例：Suisei, Gura, Astel）',
    talentAllOption: '✦ 指定なし（全員ランダム）',
    songsUnit: '曲',
    partyRoomTitle: 'パーティールーム',
    leaveRoom: '退出',
    copyLink: '招待リンクをコピー',
    copied: 'コピー済！',
    playersJoined: (n, m) => `参加中（${n} / ${m}）`,
    maxPlayersLabel: '上限',
    playersUnit: '人',
    roomFullTitle: (m) => `このルームは満員です（上限 ${m} 人）`,
    roomFullDesc: 'ロビーに戻って新しいルームを作成するか、しばらくしてからお試しください。',
    roomFullBackBtn: 'ロビーに戻る / 新規ルーム作成',
    partyEntryJoinTitle: 'ニックネームを入力して参加',
    partyEntryHostTitle: 'ホスト名を入力して作成',
    partyEntryRoomCodeLabel: 'ルーム',
    partyEntryNameLabel: 'プレイヤー名（ルーム内で重複不可）',
    partyEntryConfirmJoin: 'ルームに入る',
    partyEntryConfirmHost: '作成して入る',
    partyEntryCancel: 'ロビーへ戻る',
    partyEntryChecking: '参加中メンバーを確認中…',
    partyEntryOccupied: (n, m) => `現在 ${n} / ${m} 人が参加中`,
    partyEntryNoHostYet: 'ホスト未検出・ニックネーム入力で入室待機できます',
    partyEntryEmptyError: '参加する前にニックネームを入力してください',
    partyEntryDuplicateError: (name) => `「${name}」はすでに使用されています。別の名前にしてください`,
    partyEntryNameOk: '✓ このニックネームは使用可能です',
    partyEntryUseSuggestion: (name) => `「${name}」を使う`,
    partyEntryInRoomLabel: '現在のメンバー',
    introSkip: 'スキップ →',
    startPartySync: '全員で一斉スタート！',
    waitingHost: 'ホストの開始を待っています…',
    waitingHostNext: 'ホストが次の曲へ進むのを待っています…',
    waitingHostResults: 'ホストが結果カードを表示するのを待っています…',
    partyStandingsTab: '順位表',
    partySetlistTab: 'セットリスト',
    partyRankBanner: (r, n) => `パーティー ${r}位 / ${n}人`,
    partyChampionTag: 'チャンピオン',
    partyCardSubtitle: (code, n) => `PARTY BATTLE · ルーム #${code} · ${n}人対戦`,
    partyCardStandingsTitle: (code) => `ルーム順位表 · #${code}`,
    partyDownloadCard: 'パーティー結果カード保存 (PNG)',
    partyYouTag: 'YOU',
    shareCard: '結果カードをシェア',
    partyShareCard: 'パーティー結果をシェア',
    shareModalHeading: 'SNSにワンタップで結果をシェア',
    shareModalSub: 'スコア・称号・プレイURLを自動入力、画像保存にも対応',
    shareSaveCard: '結果画像を保存',
    shareNativeBtn: 'IG / 端末シェア',
    shareCopyText: '結果テキストとURLをコピー',
    shareCopiedText: 'テキストとURLをコピーしました',
    shareIgHint: '画像を保存＆文面コピー済・IGストーリーズや投稿にアップできます',
    shareGenerating: '45 RPM 結果カードを生成中…',
    lbSubmitBtn: 'スコア登録',
    lbViewBtn: 'ランキング',
    lbModalTitle: 'HALL OF FAME · ランキング',
    lbLiveBadge: 'GLOBAL LIVE',
    lbLocalBadge: 'LOCAL PREVIEW',
    lbNicknamePlaceholder: '登録名を入力（最大20文字）',
    lbSubmitAction: '登録する',
    lbSubmitting: '登録中…',
    lbSubmittedBadge: (r, total) => `登録済・${r}位 / ${total}件`,
    lbFilterAll: 'すべて',
    lbFilterAny: '指定なし',
    lbExactPreset: '今回の条件',
    lbAllPreset: '全ランキング',
    lbBrandLabel: 'ブランド',
    lbTypeLabel: '曲種',
    lbCollabLabel: 'コラボ',
    lbSoloOnly: 'ソロのみ',
    lbOshiLabel: 'Oshi',
    lbEmpty: 'この条件の記録はまだありません。最初の1位を登録しよう！',
    lbLoading: 'ランキング読込中…',
    lbNameRequired: 'ニックネームを入力してください',
    lbTotalEntries: (n) => `全 ${n.toLocaleString()} 件`,
    shareSummarySolo: ({ filterTag, score, correct, total, accuracy, rankTitle, fastestTitle }) =>
      `『Who's COVER?』【${filterTag}】で ${score.toLocaleString()} PT（${rankTitle}）を獲得！${correct}/${total} 問正解（正答率 ${accuracy}%）${fastestTitle ? `・最速正解「${fastestTitle}」` : ''}！hololive & HOLOSTARS 楽曲イントロクイズに挑戦しよう #WhosCOVER #hololive #HOLOSTARS`,
    shareSummaryParty: ({ filterTag, rank, totalPlayers, score, correct, total, accuracy, rankTitle }) =>
      `『Who's COVER?』パーティールーム【${filterTag}】で ${totalPlayers}人中 ${rank}位！（${score.toLocaleString()} PT・${rankTitle}・${correct}/${total}問正解 ${accuracy}%）一緒に挑戦しよう #WhosCOVER #hololive #HOLOSTARS`,
    unlockMobileAudioBtn: 'タップして音声を解放（自動再生）',
    mobileAudioReady: '音声準備OK · ホストの開始を待機中…',
    autoplayBlockedTapHint: '自動再生がブロックされました — タップして再生',
    geminiModalTitle: 'Google AI Studio キー設定',
    geminiModalDesc: '無料の Google AI Studio APIキーを設定すると楽曲の豆知識を表示できます。キーは端末内のみ保存され、未設定でも遊べます。',
    geminiGetKey: 'AI Studio で無料取得',
    saveKey: '保存する',
    saved: '保存しました！',
    aboutDisclaimer: '本サイトはカバー株式会社の二次創作ガイドラインに基づく非公式ファンメイド企画です。音源はYouTube公式埋め込みで再生されます。',
    moreWorks: 'Caelora Digital の他の作品',
    aboutWorks: {
      gts: 'Guess The Song｜イントロ早押し＆パーティー対戦',
      gacha: 'ラッキーガチャ｜オンライン抽選＆配信企画ツール',
      wipesub: 'WipeSub｜歌唱同期カラオケ字幕ツール',
    },
    contactHeading: 'コラボ / ゲーミフィケーション / お問い合わせ',
    contactCopyBtn: 'コピー',
    contactCopiedBtn: 'コピー済',
    tourBadge: '機能ガイド',
    tourPrev: '戻る',
    tourNext: '次へ',
    tourSkip: 'スキップ',
    tourStart: 'スタート！',
    tourSteps: [
      {
        targetId: 'marquee',
        pill: 'ジャケット＆再生エリア',
        title: 'オリ曲＆歌みたをランダム再生',
        desc: 'ロビーに入ると自動でランダム再生。PAUSE／NEXTで機械式ドラムを回転して曲替えでき、終了後は自動で次の曲へ進みます。右下のスペクトラムから公式YouTube MVへ直行できます。',
      },
      {
        targetId: 'mode-brand',
        pill: 'モード＆ブランド選択',
        title: 'ソロ／パーティーと公式ブランド切替',
        desc: '左のトグルでソロ挑戦・最大20人のQRパーティーを切替。右の電飾キーで hololive production・hololive・HOLOSTARS を選択できます。',
      },
      {
        targetId: 'filters',
        pill: '曲種・コラボ・推し専属',
        title: '曲種・コラボ・アーティスト指定',
        desc: 'スライダーでオリ曲／すべて／歌みたを切替。中央ボタンでコラボ曲を追加でき、右の Oshi から単一メンバー専属モードも遊べます。',
      },
      {
        targetId: 'knobs',
        pill: '5連ロータリーノブ',
        title: '期生・ユニット・問題数・制限時間・再生位置',
        desc: 'ノブをクリックして期生・ユニット・問題数・制限時間・公開年を調整。「再生位置」はボーカル付近へ自動頭出しし、人気カバー曲のイントロ被りを防ぎます。',
      },
      {
        targetId: 'start',
        pill: 'クイズ開始',
        title: 'STARTで開始＆専用スコアカードを保存',
        desc: '回答中は右上がパタパタ時計に切り替わり、キーボード A–D／1–4 にも対応。終了後は専用スコアカードをダウンロードできます。',
      },
    ],
  },
  ID: {
    guide: 'Panduan',
    aiConnected: 'AI Aktif',
    aiTriviaBtn: 'Trivia AI',
    about: 'Tentang',
    soloMode: 'Main Solo',
    partyMode: 'Mode Pesta (2–20)',
    brandStep: '01 · Brand',
    poolCount: (n) => `${n.toLocaleString()} lagu`,
    brandAllSub: 'Semua 110 talent',
    brandHoloSub: 'hololive 82 talent',
    brandStarsSub: '28 talent',
    typeStep: '02 · Jenis Lagu',
    typeAll: 'Orisinal + Cover',
    typeOrig: 'Orisinal',
    typeCover: 'Cover',
    includeCollabs: 'Sertakan kolab (opsional)',
    includeCollabsShort: 'Kolab',
    oshiStep: '03 · Mode Oshi',
    oshiAllPlaceholder: 'Semua talent (klik pilih Oshi)',
    oshiAllShort: 'Semua',
    groupLabel: 'Unit',
    allGroups: 'Semua Unit',
    countLabel: 'Soal',
    questionsUnit: '',
    timeLabel: 'Waktu',
    unlimited: 'Bebas',
    secondsUnit: 'd',
    yearLabel: 'Tahun',
    allYears: 'Semua Tahun',
    offsetLabel: 'Cue Audio',
    offsetVocal: 'Vokal Utama (Rek)',
    offsetVerse: 'Awal Bait',
    offsetIntro: 'Intro 0d (Sulit)',
    startBtn: (n) => `START · MULAI (${n.toLocaleString()} LAGU)`,
    notEnoughSongs: 'Minimal 4 lagu — longgarkan filter',
    nicknamePlaceholder: 'Nama panggilanmu',
    createRoom: 'Buat Ruang',
    joinCodePlaceholder: 'Kode Ruang',
    joinRoom: 'Gabung',
    nowSpinning: 'JUKEBOX NOW PLAYING',
    tapToSpin: 'Ketuk untuk Putar Jukebox',
    nextTrack: 'Lagu Lain',
    pauseTrack: 'Jeda',
    playTrack: 'Putar',
    originalBadge: 'Orisinal',
    coverBadge: 'Cover',
    originalArtistPrefix: 'Asli: ',
    youtubeMv: 'YouTube MV',
    aiSongTrivia: 'Trivia Lagu AI',
    aiLoading: 'Mencari…',
    aiCardTitle: 'Trivia Lagu Gemini',
    aiRefOnly: 'AI · Referensi',
    aiDisclaimer: '※ Konten dibuat oleh AI dan mungkin mengandung ketidakakuratan kredit atau detail. Harap rujuk sumber resmi.',
    replayClip: 'Putar Ulang',
    extendClip: (sec) => `Perpanjang ${sec}d`,
    maxClipReached: 'Maks 15d',
    giveUpReveal: 'Lewati & Lihat Jawaban',
    vocalPos: (ts) => `Cue vokal @ ${ts}`,
    ptsForCorrect: (pts) => `+${pts} poin`,
    bufferingAudio: 'Memuat klip vokal…',
    playingStage: (l) => `Diputar: ${l}`,
    readyStage: (l) => `Siap: ${l}`,
    nextQuestion: (n, t) => `Soal Berikutnya (${n} / ${t}) →`,
    viewResults: 'Lihat Kartu Skor →',
    exit: 'Keluar',
    comboLabel: (n) => `${n} Kombo`,
    totalScore: 'Skor',
    accuracy: 'Akurasi',
    maxCombo: 'Kombo Maks',
    downloadCard: 'Simpan Kartu Skor (PNG)',
    playAgain: 'Main Lagi',
    backLobby: 'Kembali ke Jukebox',
    reviewTitle: 'Daftar Lagu Sesi Ini (klik untuk MV YouTube)',
    rankTitles: {
      sss: 'Legenda Musik COVER',
      s: 'Master DD Semua Lagu',
      a: 'Penebak Intro Handal',
      b: 'Langganan Jukebox',
      c: 'Bintang Baru Jukebox',
    },
    cardSubtitle: '45 RPM OSHI RECORD CARD',
    cardChamberTag: '45 RPM SINGLE PULL-OUT · TEBAKAN TERCEPAT',
    cardFastestBadge: '⚡ TERCEPAT',
    cardSessionPickBadge: '♪ PILIHAN SESI',
    cardClipUnit: (sec) => `KLIP ${sec}d`,
    cardPtsSuffix: 'POIN',
    cardAccShort: 'AKURASI',
    cardComboShort: 'KOMBO',
    cardQrTitle: 'SCAN & MAIN',
    cardQrSub: 'Tantangan Lagu hololive & HOLOSTARS',
    talentPickerTitle: 'Pilih Oshi (Kuis Solo)',
    talentPickerSub: 'Cari dari 110 talent hololive & HOLOSTARS',
    talentSearchPlaceholder: 'Cari nama/unit (mis. Moona, Kobo, Suisei, Astel)',
    talentAllOption: '✦ Semua Talent (Acak)',
    songsUnit: 'lagu',
    partyRoomTitle: 'Ruang Pesta Jukebox',
    leaveRoom: 'Keluar',
    copyLink: 'Salin Tautan',
    copied: 'Tersalin!',
    playersJoined: (n, m) => `Pemain (${n} / ${m})`,
    maxPlayersLabel: 'Maks',
    playersUnit: 'P',
    roomFullTitle: (m) => `Ruang Penuh (Maks ${m} Pemain)`,
    roomFullDesc: 'Kembali ke lobi untuk membuat ruang baru atau coba lagi nanti.',
    roomFullBackBtn: 'Kembali ke Lobi / Buat Ruang',
    partyEntryJoinTitle: 'Masukkan Nama untuk Gabung',
    partyEntryHostTitle: 'Masukkan Nama Host',
    partyEntryRoomCodeLabel: 'RUANG',
    partyEntryNameLabel: 'Nama Pemain (harus unik di ruang)',
    partyEntryConfirmJoin: 'Masuk Ruang',
    partyEntryConfirmHost: 'Buat & Masuk',
    partyEntryCancel: 'Kembali',
    partyEntryChecking: 'Memeriksa daftar pemain di ruang…',
    partyEntryOccupied: (n, m) => `${n} / ${m} pemain di dalam ruang`,
    partyEntryNoHostYet: 'Host belum terdeteksi — masukkan nama untuk masuk',
    partyEntryEmptyError: 'Masukkan nama panggilan terlebih dahulu',
    partyEntryDuplicateError: (name) => `"${name}" sudah dipakai pemain lain di ruang ini. Pilih nama lain.`,
    partyEntryNameOk: '✓ Nama tersedia',
    partyEntryUseSuggestion: (name) => `Pakai "${name}"`,
    partyEntryInRoomLabel: 'Pemain Saat Ini',
    introSkip: 'Lewati →',
    startPartySync: 'Mulai Serentak!',
    waitingHost: 'Menunggu host memulai…',
    waitingHostNext: 'Menunggu host lanjut ke soal berikutnya…',
    waitingHostResults: 'Menunggu host membuka kartu skor…',
    partyStandingsTab: 'Peringkat',
    partySetlistTab: 'Daftar Lagu',
    partyRankBanner: (r, n) => `PESTA #${r} / ${n}`,
    partyChampionTag: 'JUARA',
    partyCardSubtitle: (code, n) => `PARTY BATTLE · RUANG #${code} · ${n} PEMAIN`,
    partyCardStandingsTitle: (code) => `KLASEMEN RUANG · #${code}`,
    partyDownloadCard: 'Simpan Kartu Pesta (PNG)',
    partyYouTag: 'KAMU',
    shareCard: 'Bagikan Kartu Skor',
    partyShareCard: 'Bagikan Kartu Pesta',
    shareModalHeading: 'Bagikan Skor ke Media Sosial',
    shareModalSub: 'Otomatis menyertakan skor, gelar & tautan main — atau simpan gambar PNG',
    shareSaveCard: 'Simpan Kartu PNG',
    shareNativeBtn: 'IG / Bagikan',
    shareCopyText: 'Salin Teks & Tautan',
    shareCopiedText: 'Teks & Tautan Tersalin!',
    shareIgHint: 'Kartu disimpan & teks disalin — siap unggah ke IG Story atau Feed',
    shareGenerating: 'Menyiapkan Kartu Skor 45 RPM…',
    lbSubmitBtn: 'Daftar',
    lbViewBtn: 'Peringkat',
    lbModalTitle: 'HALL OF FAME · PERINGKAT',
    lbLiveBadge: 'GLOBAL LIVE',
    lbLocalBadge: 'LOCAL PREVIEW',
    lbNicknamePlaceholder: 'Masukkan nama (maks 20)',
    lbSubmitAction: 'Kirim Skor',
    lbSubmitting: 'Menyimpan…',
    lbSubmittedBadge: (r, total) => `Terdaftar #${r} / ${total}`,
    lbFilterAll: 'Semua',
    lbFilterAny: 'Bebas',
    lbExactPreset: 'Setelan Ini',
    lbAllPreset: 'Semua Papan',
    lbBrandLabel: 'Brand',
    lbTypeLabel: 'Jenis',
    lbCollabLabel: 'Kolab',
    lbSoloOnly: 'Solo Saja',
    lbOshiLabel: 'Oshi',
    lbEmpty: 'Belum ada skor di kategori ini — jadilah #1 pertama!',
    lbLoading: 'Memuat peringkat…',
    lbNameRequired: 'Masukkan nama panggilan dahulu',
    lbTotalEntries: (n) => `${n.toLocaleString()} catatan`,
    shareSummarySolo: ({ filterTag, score, correct, total, accuracy, rankTitle, fastestTitle }) =>
      `Aku meraih ${score.toLocaleString()} poin (${rankTitle}) di Who's COVER? [${filterTag}] — benar ${correct}/${total} (${accuracy}%)${fastestTitle ? `, tebakan tercepat: "${fastestTitle}"` : ''}! Yuk adu telinga lagu hololive & HOLOSTARS #WhosCOVER #hololive #HOLOSTARS`,
    shareSummaryParty: ({ filterTag, rank, totalPlayers, score, correct, total, accuracy, rankTitle }) =>
      `Aku meraih peringkat #${rank}/${totalPlayers} di Ruang Pesta Who's COVER? [${filterTag}] dengan ${score.toLocaleString()} poin (${rankTitle}, ${correct}/${total} · ${accuracy}%)! Yuk ikut main #WhosCOVER #hololive #HOLOSTARS`,
    unlockMobileAudioBtn: 'Ketuk Buka Audio (Putar Otomatis)',
    mobileAudioReady: 'Audio Siap · Menunggu host…',
    autoplayBlockedTapHint: 'Putar otomatis diblokir — Ketuk untuk putar',
    geminiModalTitle: 'Kunci Google AI Studio',
    geminiModalDesc: 'Pasang kunci gratis Google AI Studio milikmu untuk membuka Trivia Lagu AI. Disimpan lokal di browser & opsional.',
    geminiGetKey: 'Ambil kunci gratis di AI Studio',
    saveKey: 'Simpan Kunci',
    saved: 'Tersimpan!',
    aboutDisclaimer: 'Proyek penggemar tidak resmi sesuai panduan karya turunan COVER Corp. Semua audio diputar melalui embed resmi YouTube.',
    moreWorks: 'Karya Lain Caelora Digital',
    aboutWorks: {
      gts: 'Guess The Song｜Kuis Intro & Mode Pesta',
      gacha: 'Lucky Gacha｜Undian Online & Giveaway Live',
      wipesub: 'WipeSub｜Subtitle Karaoke Sinkron Otomatis',
    },
    contactHeading: 'Kolaborasi / Gamifikasi / Hubungi Kami',
    contactCopyBtn: 'Salin',
    contactCopiedBtn: 'Tersalin',
    tourBadge: 'Panduan Panel',
    tourPrev: 'Kembali',
    tourNext: 'Lanjut',
    tourSkip: 'Lewati',
    tourStart: 'Mulai Main!',
    tourSteps: [
      {
        targetId: 'marquee',
        pill: 'Drum Sampul & Pemutar',
        title: 'Putar Acak Lagu Orisinal & Cover',
        desc: 'Setiap masuk, jukebox otomatis memutar lagu acak. Tekan PAUSE / NEXT untuk ganti lagu, otomatis lanjut saat selesai, atau klik bar spektrum untuk buka YouTube MV resmi.',
      },
      {
        targetId: 'mode-brand',
        pill: 'Mode & Brand Resmi',
        title: 'Pilih Solo / Pesta & Kategori Brand',
        desc: 'Sakelar kiri memilih mode Solo atau Pesta QR (hingga 20 pemain). Tombol kanan memilih hololive production, hololive, atau HOLOSTARS.',
      },
      {
        targetId: 'filters',
        pill: 'Tipe · Kolab · Oshi',
        title: 'Filter Jenis Lagu, Kolab & Artis',
        desc: 'Geser untuk memilih Orisinal / Semua / Cover, tombol tengah untuk opsi lagu kolab, dan Oshi di kanan untuk kuis khusus satu talent.',
      },
      {
        targetId: 'knobs',
        pill: '5 Kenop Presisi',
        title: 'Atur Generasi, Unit, Soal, Waktu & Cue Vokal',
        desc: 'Klik kenop untuk mengatur generasi/unit, jumlah soal, timer, tahun, dan Cue Vokal agar langsung masuk bagian vokal utama, menghindari intro cover yang sama.',
      },
      {
        targetId: 'start',
        pill: 'Mulai Tantangan',
        title: 'Tekan START & Simpan Kartu Skor',
        desc: 'Saat menjawab, kanan atas berubah menjadi jam flip hitung mundur dengan tombol cepat A–D / 1–4. Kartu skor eksklusif dapat diunduh setelah selesai.',
      },
    ],
  },
};
