export type UiLang = 'ZH' | 'EN' | 'JP' | 'ID';

export const UI_LANGS: { code: UiLang; label: string }[] = [
  { code: 'ZH', label: 'ZH' },
  { code: 'EN', label: 'EN' },
  { code: 'JP', label: 'JP' },
  { code: 'ID', label: 'ID' },
];

export const UI_LANG_HTML_CODES: Record<UiLang, string> = {
  ZH: 'zh-Hant',
  EN: 'en',
  JP: 'ja',
  ID: 'id',
};

export function parseUiLangTag(raw: string | null | undefined): UiLang | null {
  if (!raw) return null;
  const norm = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!norm) return null;
  if (norm === 'zh' || norm.startsWith('zh-')) return 'ZH';
  if (norm === 'ja' || norm === 'jp' || norm.startsWith('ja-') || norm.startsWith('jp-')) return 'JP';
  if (norm === 'id' || norm === 'in' || norm.startsWith('id-') || norm.startsWith('in-')) return 'ID';
  if (norm === 'en' || norm.startsWith('en-')) {
    if (norm.endsWith('-tw') || norm.endsWith('-hk') || norm.endsWith('-mo')) return 'ZH';
    if (norm.endsWith('-jp')) return 'JP';
    if (norm.endsWith('-id')) return 'ID';
    return 'EN';
  }
  return null;
}

export function mapCountryToUiLang(country: string | null | undefined): UiLang | null {
  if (!country) return null;
  const cc = country.trim().toUpperCase();
  if (!cc || cc === 'XX' || cc === 'T1') return null;
  if (cc === 'JP') return 'JP';
  if (cc === 'ID') return 'ID';
  if (cc === 'TW' || cc === 'HK' || cc === 'MO' || cc === 'CN') return 'ZH';
  return 'EN';
}

function mapTimezoneToUiLang(tz: string | null | undefined): UiLang | null {
  if (!tz) return null;
  const norm = tz.trim();
  if (norm === 'Asia/Tokyo') return 'JP';
  if (
    norm === 'Asia/Jakarta' ||
    norm === 'Asia/Makassar' ||
    norm === 'Asia/Jayapura' ||
    norm === 'Asia/Pontianak'
  ) {
    return 'ID';
  }
  if (
    norm === 'Asia/Taipei' ||
    norm === 'Asia/Hong_Kong' ||
    norm === 'Asia/Macau' ||
    norm === 'Asia/Shanghai' ||
    norm === 'Asia/Chongqing'
  ) {
    return 'ZH';
  }
  return null;
}

export interface DetectedLangResult {
  lang: UiLang;
  /** True when explicitly chosen by URL ?lang=, manual saved choice, or non-English browser locale (zh/ja/id). */
  isExplicit: boolean;
}

/**
 * Multi-signal automatic UI language detection (0ms synchronous before first paint):
 *  1. URL query `?lang=zh|en|jp|ja|id`
 *  2. Explicit manual choice saved in localStorage (`manualStorageKey`)
 *  3. Browser `navigator.languages` / `navigator.language` (ja -> JP, id -> ID, zh -> ZH, en/others -> EN)
 *  4. Timezone fallback (`Intl.DateTimeFormat().resolvedOptions().timeZone`) when browser is generic `en`
 *  5. Safe international default: `'EN'` (never forces Traditional Chinese on non-Chinese visitors!)
 */
export function detectInitialUiLang(manualStorageKey: string): DetectedLangResult {
  if (typeof window === 'undefined') {
    return { lang: 'EN', isExplicit: false };
  }

  // 1. Explicit URL parameter (?lang=en / ?lang=jp / ?lang=id / ?lang=zh)
  try {
    const urlLang = parseUiLangTag(new URLSearchParams(window.location.search).get('lang'));
    if (urlLang) return { lang: urlLang, isExplicit: true };
  } catch {
    // ignore
  }

  // 2. Explicit manual selection previously clicked by the user
  try {
    const saved = window.localStorage.getItem(manualStorageKey) as UiLang | null;
    if (saved && (saved === 'ZH' || saved === 'EN' || saved === 'JP' || saved === 'ID')) {
      return { lang: saved, isExplicit: true };
    }
  } catch {
    // ignore
  }

  // 3. Browser language preferences (`navigator.languages` ordered by user priority)
  const navList: string[] = [];
  if (Array.isArray(navigator.languages)) {
    for (const l of navigator.languages) {
      if (typeof l === 'string' && l) navList.push(l);
    }
  }
  if (navigator.language) navList.push(navigator.language);

  let firstMapped: UiLang | null = null;
  for (const raw of navList) {
    const mapped = parseUiLangTag(raw);
    if (!mapped) continue;
    if (!firstMapped) firstMapped = mapped;
    // Strong explicit non-English locale match (user actively configured ZH / JP / ID in browser!)
    if (mapped === 'ZH' || mapped === 'JP' || mapped === 'ID') {
      return { lang: mapped, isExplicit: true };
    }
  }

  // 4. Generic English or other international browser -> refine via local timezone before /api/geo responds
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tzLang = mapTimezoneToUiLang(tz);
    if (tzLang && (!firstMapped || firstMapped === 'EN')) {
      // Allow /api/geo IP country to further refine if needed (isExplicit: false)
      return { lang: tzLang, isExplicit: false };
    }
  } catch {
    // ignore
  }

  // 5. Default international fallback is English (so non-Chinese visitors NEVER face Chinese onboarding!)
  return { lang: firstMapped || 'EN', isExplicit: false };
}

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
    bullets?: { tag: string; text: string; tone?: 'cyan' | 'indigo' }[];
  }[];
  standbyTourSteps: {
    targetId: string;
    pill: string;
    title: string;
    desc: string;
    bullets?: { tag: string; text: string; tone?: 'cyan' | 'indigo' }[];
  }[];
  // 3-Screen Flow, Explicit Labels, DJ Turntable & Rules Modal
  stepPreviewLabel: string;
  stepSetupLabel: string;
  stepPlayingLabel: string;
  stepResultLabel: string;
  enterMainMenuBtn: string;
  backToPreviewBtn: string;
  backToSetupBtn: string;
  startGameBtn: string;
  rulesBtn: string;
  rulesBtnShort: string;
  previewPlayBtn: string;
  previewPauseBtn: string;
  previewNextBtn: string;
  previewSwappingBtn: string;
  previewVolumeLabel: string;
  previewBadgeHint: string;
  djPlayingHint: string;
  djPausedHint: string;
  djBlockedHint: string;
  djRevealedPlayingHint: string;
  djRevealedPausedHint: string;
  djCueSectionLabel: string;
  djExtendPrefix: string;
  djUnlockedTag: string;
  djReplayLabel: string;
  djSkipRevealLabel: string;
  djOutcomeCorrect: string;
  djOutcomeSkip: string;
  djOutcomeWrong: string;
  djOutcomeTimeout: string;
  djShortcutHint: string;
  partyTimerHint: string;
  // Digital Player Copy (Zero extra tags / Zero truncated labels)
  guideIntroTagline: string;
  guideVolumeShort: string;
  guideTapDiscTip: string;
  guideWrongCellLabel: string;
  digitalModeLabel: string;
  digitalBrandLabel: string;
  digitalTypeLabel: string;
  telemetryLiveLabel: string;
  telemetryReadyLabel: string;
  telemetryBufferingLabel: string;
  telemetryRevealedLabel: string;
  obsModal: {
    title: string;
    browserHeading: string;
    browserSource: (width: number, height: number) => string;
    interact: string;
    audio: string;
    windowHeading: string;
    windowCapture: string;
    openWindow: string;
    popupBlocked: string;
    url: string;
    copy: string;
    copied: string;
    copyFailed: string;
    close: string;
  };
  rulesModal: {
    modalTitle: string;
    flowHeading: string;
    flowStep1: string;
    flowStep2: string;
    flowStep3: string;
    flowStep4: string;
    flowStep5: string;
    scoringHeading: string;
    stage1Label: string;
    stage3Label: string;
    stage5Label: string;
    skipLabel: string;
    wrongTimeoutLabel: string;
    ptsUnit: string;
    gotItBtn: string;
  };
  welcomeModal: {
    title: string;
    quizTag: string;
    quizDesc: string;
    jukeboxTag: string;
    jukeboxDesc: string;
    playNowBtn: string;
    tourBtn: string;
    closeLabel: string;
  };
  lobbyTour3Steps: {
    targetId: string;
    pill: string;
    title: string;
    desc: string;
  }[];
  coachBubbles: {
    gotIt: string;
    quiz_q1_cue: { tag: string; message: string };
    quiz_q1_reveal: { tag: string; message: string };
    quiz_q2_controls: { tag: string; message: string };
    hesitate_extend: { tag: string; message: string };
    result_rank_share: { tag: string; message: string };
    first_arch_knock: { tag: string; message: string };
    lobby_setup_first: { tag: string; message: string };
  };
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
    obsModal: {
      title: 'OBS 直播設定',
      browserHeading: '方式一（建議，透明背景）',
      browserSource: (width, height) => `１．在 OBS 場景新增「瀏覽器」來源，貼上下面的網址，寬 ${width}、高 ${height}。`,
      interact: '２．在來源上按右鍵選「互動」，就能在跳出的視窗裡直接玩，觀眾會看到同樣的畫面。',
      audio: '３．聲音會從電腦播出，由 OBS 的「輸出音效」收音。',
      windowHeading: '方式二（繼續用目前的瀏覽器）',
      windowCapture: '開啟直播視窗後，在 OBS 用「視窗擷取」選它，再按住 Alt 拖曳來源邊緣，裁掉最上方的網址列。視窗不要縮到最小。',
      openWindow: '開啟直播視窗',
      popupBlocked: '直播視窗遭瀏覽器阻擋，請允許這個網站開啟彈出式視窗。',
      url: '直播網址',
      copy: '複製',
      copied: '已複製',
      copyFailed: '無法複製，請手動選取網址。',
      close: '關閉',
    },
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
    startBtn: (n) => `開始挑戰（${n.toLocaleString()} 首）`,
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
    maxClipReached: '已達 5 秒',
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
    contactHeading: '問題回報 / 歌曲勘誤 / 聯絡方式',
    contactCopyBtn: '複製',
    contactCopiedBtn: '已複製',
    tourBadge: '機台功能導覽',
    tourPrev: '上一步',
    tourNext: '下一步',
    tourSkip: '跳過',
    tourStart: '開始體驗！',
    tourSteps: [
      {
        targetId: '__overview__',
        pill: '頁面功能介紹',
        title: 'Who’s COVER?｜猜歌挑戰 × 隨機點唱機',
        desc: '專為 hololive production 粉絲打造的音樂網頁，想挑戰猜歌或單純聽歌都可以：',
        bullets: [
          {
            tag: '猜歌挑戰',
            tone: 'cyan',
            text: '聽 1 秒人聲精華／前奏猜 hololive 與 HOLOSTARS 原創及翻唱曲，支援單人衝分、推角專場、細分排行榜與 2–20 人派對。',
          },
          {
            tag: '隨機黑膠點唱機',
            tone: 'indigo',
            text: '當成 45 RPM 復古點唱機，隨機換片聽 2,000+ 首曲目，並一鍵直連原曲 YouTube MV。',
          },
        ],
      },
      {
        targetId: 'mode-brand',
        pill: '模式與品牌選擇',
        title: '切換單人／派對與官方品牌題庫',
        desc: '左側金屬撥桿切換 Solo 單人挑戰或 Party 派對包廂（2–20 人）；右側選擇 hololive production、hololive 或 HOLOSTARS。',
      },
      {
        targetId: 'filters',
        pill: '曲風・合唱・推角專場',
        title: '篩選曲種、合唱選配與指定藝人',
        desc: '推桿切換原創／全部／翻唱，中間按鍵可選配加入多人合唱曲，右側 Oshi 可鎖定單一成員專場。',
      },
      {
        targetId: 'knobs',
        pill: '點擊式條件設定',
        title: '一鍵選擇組合、題數、限時、年份與定位',
        desc: '直接點擊按鍵就能調整期數組合、題數、限時、發行年份與人聲定位；「人聲精華」會直切副歌人聲，避免翻唱前奏雷同。',
      },
      {
        targetId: 'start',
        pill: '開始猜歌挑戰',
        title: '按下開始遊戲進入 DJ 盤答題',
        desc: '底部隨時顯示目前題庫數量。進入答題後可點擊 DJ 唱片播放／暫停、在盤旁延長 3 秒／5 秒，並支援鍵盤快答。',
      },
    ],
    stepPreviewLabel: '01 玩法導覽',
    stepSetupLabel: '02 主選單設定',
    stepPlayingLabel: '03 作答中',
    stepResultLabel: '04 成績結算',
    enterMainMenuBtn: '進入主選單',
    backToPreviewBtn: '玩法導覽',
    backToSetupBtn: '主選單',
    startGameBtn: '開始遊戲',
    rulesBtn: '規則與計分',
    rulesBtnShort: '規則',
    previewPlayBtn: '播放展示曲',
    previewPauseBtn: '暫停播放',
    previewNextBtn: '換一首',
    previewSwappingBtn: '換片中…',
    previewVolumeLabel: '播放音量',
    previewBadgeHint: '點擊左側黑膠唱片可隨時播放或暫停 · 調整好音量即可開始設定',
    djPlayingHint: '播放中 · 點唱片暫停',
    djPausedHint: '已暫停 · 點唱片播放本題',
    djBlockedHint: '點唱片開始播放本題',
    djRevealedPlayingHint: '完整曲播放中 · 點唱片暫停',
    djRevealedPausedHint: '已暫停 · 點唱片續播',
    djCueSectionLabel: '本題片段長度（延長將降低得分）',
    djExtendPrefix: '延長 ',
    djUnlockedTag: '已解鎖',
    djReplayLabel: '重播本題片段',
    djSkipRevealLabel: '跳過揭曉',
    djOutcomeCorrect: '答對',
    djOutcomeSkip: '跳過',
    djOutcomeWrong: '答錯',
    djOutcomeTimeout: '超時',
    djShortcutHint: '快捷鍵：Space 播放/暫停 · → 延長片段 · Enter 跳過 · A–D 快答',
    partyTimerHint: '派對模式提供 15 秒 / 30 秒同步倒數',
    standbyTourSteps: [
      {
        targetId: '__overview__',
        pill: '頁面功能介紹',
        title: 'Who’s COVER?｜猜歌挑戰 × 隨機點唱機',
        desc: '專為 hololive production 粉絲打造的音樂網頁，想挑戰猜歌或單純聽歌都可以：',
        bullets: [
          {
            tag: '猜歌挑戰',
            tone: 'cyan',
            text: '聽 1 秒人聲精華／前奏猜 hololive 與 HOLOSTARS 原創及翻唱曲，支援單人衝分、推角專場、細分排行榜與 2–20 人派對。',
          },
          {
            tag: '隨機黑膠點唱機',
            tone: 'indigo',
            text: '當成 45 RPM 復古點唱機，隨機換片聽 2,000+ 首曲目，並一鍵直連原曲 YouTube MV。',
          },
        ],
      },
      {
        targetId: 'marquee',
        pill: 'MV 封面與頻譜窗',
        title: '展示曲目與即時音頻頻譜',
        desc: '上方展示 MV 封面、歌名與即時 LED 頻譜；可播放或換一首試聽，點擊下方 YouTube MV 可開啟原片。',
      },
      {
        targetId: 'changer',
        pill: '實體換片唱盤室',
        title: '點擊黑膠唱片即可播／停',
        desc: '機械唱盤會自動夾片並放針；待機或答題時直接點擊黑膠盤面就能切換播放與暫停。',
      },
      {
        targetId: 'guide-scoring',
        pill: '玩法流程與計分',
        title: '1 秒搶答拿滿分，先調好主音量',
        desc: '每題開場播 1 秒（+20 分），可延長至 3 秒（+10 分）或 5 秒（+3 分）；下方預設 60% 主音量可先調整。',
      },
      {
        targetId: 'guide-enter',
        pill: '進入主選單設定',
        title: '點此前往設定題庫並開局',
        desc: '下一頁可選擇單人或 2–20 人派對、品牌、曲風、推角、題數與限時，設定好就立即開猜！',
      },
    ],
    guideIntroTagline: '聽 1 秒前奏猜歌 · 單人／派對',
    guideVolumeShort: '主音量',
    guideTapDiscTip: '點唱片播／停 · 鍵盤 Space／→／Enter／A–D',
    guideWrongCellLabel: '答錯 / 超時',
    digitalModeLabel: '模式',
    digitalBrandLabel: '品牌',
    digitalTypeLabel: '曲風',
    telemetryLiveLabel: '播放中',
    telemetryReadyLabel: '待命中',
    telemetryBufferingLabel: '載入中…',
    telemetryRevealedLabel: '已揭曉',
    rulesModal: {
      modalTitle: '遊戲規則與計分方式',
      flowHeading: '玩法流程',
      flowStep1: '每題預設自動播放 1 秒隨機副歌或主歌片段（依人聲定位設定）。',
      flowStep2: '聽不出來可點 DJ 盤旁「延長」鍵解鎖至 3 秒或 5 秒（同一段起點往後延伸）。',
      flowStep3: '點擊 DJ 唱片本身即可播放／暫停，唱片轉動狀態同步反映播放狀態。',
      flowStep4: '電腦版快捷鍵：Space 播放／暫停、→ 延長片段、Enter 跳過本題（揭曉後進下一題）、A–D / 1–4 選擇答案。',
      flowStep5: '派對模式下作答限時提供 15 秒 / 30 秒，即時同步每位玩家作答狀態。',
      scoringHeading: '計分規則（每題最高 20 分）',
      stage1Label: '1 秒內',
      stage3Label: '3 秒內',
      stage5Label: '5 秒內',
      skipLabel: '跳過',
      wrongTimeoutLabel: '答錯選項 / 超過作答限時',
      ptsUnit: '分',
      gotItBtn: '知道了！',
    },
    welcomeModal: {
      title: 'Who’s COVER?｜猜歌挑戰 × 點唱機',
      quizTag: '1 秒猜歌挑戰',
      quizDesc: '聽 1 秒副歌猜 hololive & HOLOSTARS 原創與翻唱曲，支援單人與 2–20 人派對。',
      jukeboxTag: '隨機黑膠點唱機',
      jukeboxDesc: '當成復古點唱機隨機聽歌，隨時換片並直連官方 YouTube MV。',
      playNowBtn: '挑選題庫，開始猜歌',
      tourBtn: '3 步認識機台',
      closeLabel: '關閉',
    },
    lobbyTour3Steps: [
      {
        targetId: 'marquee',
        pill: '隨機黑膠點唱機',
        title: '待機就能試聽與看 MV',
        desc: '上方可隨時播／停、換片並直連原曲 YouTube MV；點擊下方黑膠唱盤也能即時控制播放。',
      },
      {
        targetId: 'setup-deck',
        pill: '模式與題庫設定',
        title: '切換單人／派對與推角題庫',
        desc: '可切 Solo 或 2–20 人派對房，自由篩選品牌、原創／翻唱、組合、Oshi 推角、題數與限時。',
      },
      {
        targetId: 'start',
        pill: '一鍵開戰',
        title: '按「開始遊戲」進 DJ 盤答題',
        desc: '首局前 3 題已安排高人氣經典名曲熱身，進場後還會於按鍵旁即時提示延長與快捷鍵用法。',
      },
    ],
    coachBubbles: {
      gotIt: '知道了',
      quiz_q1_cue: {
        tag: 'DJ 盤與延長',
        message: '點唱片重播；聽不出可點「延長」聽 3 秒 (+10)／5 秒 (+3)。',
      },
      quiz_q1_reveal: {
        tag: '揭曉與續播',
        message: '揭曉後會續播完整副歌並顯示 MV，按「下一題」或 Enter 繼續。',
      },
      quiz_q2_controls: {
        tag: '快答與跳過',
        message: '電腦可用 A–D 快答、Space 重播、→ 延長，或點跳過揭曉 (-5)。',
      },
      hesitate_extend: {
        tag: '延長片段提示',
        message: '聽不出來？點這裡延長至 3 秒更好猜。',
      },
      result_rank_share: {
        tag: '排行與分享卡',
        message: '可依目前條件登錄全球排行榜，或一鍵生成成績圖卡分享。',
      },
      lobby_setup_first: {
        tag: '選好再開始',
        message: '先在這裡挑題庫、題數與限時，選好就按開始。',
      },
      first_arch_knock: {
        tag: '隱藏機構',
        message: '連敲右上拱門 4 下可切換隱藏復古機械面板！',
      },
    },
  },
  EN: {
    obsModal: {
      title: 'OBS Streaming Setup',
      browserHeading: 'Option 1 (recommended, transparent background)',
      browserSource: (width, height) => `1. Add a Browser source to your OBS scene, paste the URL below, and set Width to ${width} and Height to ${height}.`,
      interact: '2. Right-click the source and select Interact. Play directly in the window that opens, and your viewers will see the same thing.',
      audio: '3. Sound plays through your computer and is captured by Desktop Audio in OBS.',
      windowHeading: 'Option 2 (keep using your current browser)',
      windowCapture: 'Open the streaming window and select it in OBS using Window Capture. Hold Alt and drag the top edge of the source to crop out the address bar. Keep the window open without minimizing it.',
      openWindow: 'Open Streaming Window',
      popupBlocked: 'Your browser blocked the streaming window. Allow pop-ups for this site.',
      url: 'Streaming URL',
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Could not copy. Select and copy the URL manually.',
      close: 'Close',
    },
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
    startBtn: (n) => `Start Game (${n.toLocaleString()} tracks)`,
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
    maxClipReached: 'Max 5s',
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
    contactHeading: 'Feedback / Song Corrections / Contact',
    contactCopyBtn: 'Copy',
    contactCopiedBtn: 'Copied',
    tourBadge: 'Jukebox Guide',
    tourPrev: 'Back',
    tourNext: 'Next',
    tourSkip: 'Skip',
    tourStart: "Let's Play!",
    tourSteps: [
      {
        targetId: '__overview__',
        pill: 'About This Page',
        title: 'Who’s COVER? — Song Quiz × Retro Jukebox',
        desc: 'A hololive production music page—challenge yourself to guess songs, or just kick back and listen:',
        bullets: [
          {
            tag: 'Song Guessing Game',
            tone: 'cyan',
            text: 'Guess hololive & HOLOSTARS originals and covers from 1s vocal clips—featuring Solo runs, Oshi mode, global rankings & 2–20P Party rooms.',
          },
          {
            tag: 'Random Vinyl Jukebox',
            tone: 'indigo',
            text: 'Use it as a 45 RPM vinyl jukebox: spin 2,000+ tracks at random and jump straight to official YouTube MVs.',
          },
        ],
      },
      {
        targetId: 'mode-brand',
        pill: 'Mode & Brand Keys',
        title: 'Switch Solo / Party & Official Brand Pool',
        desc: 'Flip the metal toggle for Solo or QR Party rooms (2–20 players), then pick hololive production, hololive, or HOLOSTARS.',
      },
      {
        targetId: 'filters',
        pill: 'Type · Collabs · Oshi',
        title: 'Filter Song Type, Collabs & Artist',
        desc: 'Slide between Original / All / Cover, toggle optional multi-talent Collabs, or pick a specific Oshi.',
      },
      {
        targetId: 'knobs',
        pill: '1-Click Game Options',
        title: 'Pick Unit, Rounds, Timer, Year & Cue',
        desc: 'Click directly to set unit, rounds, timer, year range, and Smart Vocal Cue—no knob-cycling needed.',
      },
      {
        targetId: 'start',
        pill: 'Start Challenge',
        title: 'Press Start Game to Enter DJ Turntable Quiz',
        desc: 'Your matched song count stays pinned at the bottom. In-game, tap the DJ platter to play/pause and unlock 3s/5s cues.',
      },
    ],
    stepPreviewLabel: '01 Guide',
    stepSetupLabel: '02 Main Menu',
    stepPlayingLabel: '03 Playing',
    stepResultLabel: '04 Results',
    enterMainMenuBtn: 'Open Setup',
    backToPreviewBtn: 'Guide',
    backToSetupBtn: 'Main Menu',
    startGameBtn: 'Start Game',
    rulesBtn: 'Rules & Scoring',
    rulesBtnShort: 'Rules',
    previewPlayBtn: 'Play Track',
    previewPauseBtn: 'Pause',
    previewNextBtn: 'Next Track',
    previewSwappingBtn: 'Swapping…',
    previewVolumeLabel: 'Volume',
    previewBadgeHint: 'Tap the vinyl disc to play/pause anytime · Tune volume then open setup',
    djPlayingHint: 'Spinning · Tap Disc to Pause',
    djPausedHint: 'Paused · Tap Disc to Play Clip',
    djBlockedHint: 'Tap Disc to Play Clip',
    djRevealedPlayingHint: 'Playing Full · Tap to Pause',
    djRevealedPausedHint: 'Paused · Tap Disc to Resume',
    djCueSectionLabel: 'Clip Length (Extending lowers points)',
    djExtendPrefix: '+',
    djUnlockedTag: 'Open',
    djReplayLabel: 'Replay Clip',
    djSkipRevealLabel: 'Skip',
    djOutcomeCorrect: 'CORRECT',
    djOutcomeSkip: 'SKIPPED',
    djOutcomeWrong: 'WRONG',
    djOutcomeTimeout: 'TIME UP',
    djShortcutHint: 'Keys: Space Play/Pause · → Extend · Enter Skip · A–D Pick',
    partyTimerHint: 'Party mode uses 15s / 30s synced timers',
    standbyTourSteps: [
      {
        targetId: '__overview__',
        pill: 'About This Page',
        title: 'Who’s COVER? — Song Quiz × Retro Jukebox',
        desc: 'A hololive production music page—challenge yourself to guess songs, or just kick back and listen:',
        bullets: [
          {
            tag: 'Song Guessing Game',
            tone: 'cyan',
            text: 'Guess hololive & HOLOSTARS originals and covers from 1s vocal clips—featuring Solo runs, Oshi mode, global rankings & 2–20P Party rooms.',
          },
          {
            tag: 'Random Vinyl Jukebox',
            tone: 'indigo',
            text: 'Use it as a 45 RPM vinyl jukebox: spin 2,000+ tracks at random and jump straight to official YouTube MVs.',
          },
        ],
      },
      {
        targetId: 'marquee',
        pill: 'MV Cover & Spectrum',
        title: 'Featured Track & Live Audio Spectrum',
        desc: 'Preview MV artwork, song title, and the live LED spectrum monitor. Tap Play/Next to audition tracks or open YouTube MV.',
      },
      {
        targetId: 'changer',
        pill: '45 RPM Vinyl Changer',
        title: 'Tap the Vinyl Disc to Play or Pause',
        desc: 'The mechanical changer loads discs automatically. Tap the turntable disc anytime to toggle playback.',
      },
      {
        targetId: 'guide-scoring',
        pill: 'Rules, Scoring & Volume',
        title: 'Guess Fast from 1s Clips & Set Volume',
        desc: 'Score +20 pts within 1s, +10 at 3s, or +3 at 5s. Master volume defaults to a comfortable 60% right here.',
      },
      {
        targetId: 'guide-enter',
        pill: 'Open Setup Console',
        title: 'Tap Open Setup to Configure Your Quiz',
        desc: 'Choose Solo or 2–20P Party mode, branch, song type, Oshi filter, question count, and timer to start playing!',
      },
    ],
    guideIntroTagline: 'Guess 1s clips · Solo & Party',
    guideVolumeShort: 'Volume',
    guideTapDiscTip: 'Tap disc to play/pause · Keys: Space / → / Enter / A–D',
    guideWrongCellLabel: 'Wrong / Time',
    digitalModeLabel: 'Mode',
    digitalBrandLabel: 'Brand',
    digitalTypeLabel: 'Type',
    telemetryLiveLabel: 'PLAYING',
    telemetryReadyLabel: 'READY',
    telemetryBufferingLabel: 'LOADING…',
    telemetryRevealedLabel: 'REVEALED',
    rulesModal: {
      modalTitle: 'Game Rules & Scoring',
      flowHeading: 'How to Play',
      flowStep1: 'Each round automatically plays a 1-second chorus or verse clip.',
      flowStep2: 'Need more? Press the DJ deck Extend pads to unlock 3s or 5s from the same start cue.',
      flowStep3: 'Tap the DJ vinyl platter itself to play or pause—its rotation mirrors live playback.',
      flowStep4: 'Keyboard: Space Play/Pause, → Extend clip, Enter Skip (or Next after reveal), A–D / 1–4 Answer.',
      flowStep5: 'Party Mode offers synced 15s / 30s countdowns with live player answer status.',
      scoringHeading: 'Scoring (Max 20 pts / round)',
      stage1Label: 'Within 1s',
      stage3Label: 'Within 3s',
      stage5Label: 'Within 5s',
      skipLabel: 'Skip',
      wrongTimeoutLabel: 'Wrong Answer / Time Out',
      ptsUnit: 'pts',
      gotItBtn: 'Got it!',
    },
    welcomeModal: {
      title: "Who's COVER?｜Song Quiz × Jukebox",
      quizTag: '1-Second Song Quiz',
      quizDesc: 'Guess hololive & HOLOSTARS originals and covers from 1s vocal clips—Solo or 2–20 player Party.',
      jukeboxTag: 'Random Vinyl Jukebox',
      jukeboxDesc: 'Spin random tracks on the 45 RPM deck and jump straight to official YouTube MVs.',
      playNowBtn: 'Choose Songs & Play',
      tourBtn: '3-Step Quick Tour',
      closeLabel: 'Close',
    },
    lobbyTour3Steps: [
      {
        targetId: 'marquee',
        pill: 'Random Jukebox',
        title: 'Preview Tracks & Open YouTube MVs',
        desc: 'Play, swap tracks, or open official MVs here anytime—tap the vinyl platter below to play or pause.',
      },
      {
        targetId: 'setup-deck',
        pill: 'Quiz & Party Setup',
        title: 'Customize Solo, Party & Oshi Filters',
        desc: 'Switch Solo or 2–20 player Party, and filter by brand, original/cover, unit, Oshi, count, and timer.',
      },
      {
        targetId: 'start',
        pill: 'Start Challenge',
        title: 'Hit Start to Launch the DJ Quiz',
        desc: 'Your first 3 tracks start with iconic hits, with quick inline pointers for extend pads and shortcuts.',
      },
    ],
    coachBubbles: {
      gotIt: 'Got it',
      quiz_q1_cue: {
        tag: 'DJ Disc & Extend',
        message: 'Tap disc to replay, or press Extend for 3s (+10) / 5s (+3).',
      },
      quiz_q1_reveal: {
        tag: 'Chorus & Next',
        message: 'Full chorus keeps playing on reveal—tap Next or Enter to continue.',
      },
      quiz_q2_controls: {
        tag: 'Shortcuts & Skip',
        message: 'Keys: A–D answer, Space replay, → extend, or Skip to reveal (-5).',
      },
      hesitate_extend: {
        tag: 'Need More?',
        message: 'Unsure? Tap here to extend the clip to 3s.',
      },
      result_rank_share: {
        tag: 'Rankings & Share',
        message: 'Post your score to global rankings or generate a shareable card.',
      },
      lobby_setup_first: {
        tag: 'Set Up First',
        message: 'Pick songs, count & timer here, then hit Start.',
      },
      first_arch_knock: {
        tag: 'Hidden Deck',
        message: 'Knock the top-right clamp 4x to toggle the retro analog deck!',
      },
    },
  },
  JP: {
    obsModal: {
      title: 'OBS 配信設定',
      browserHeading: '方法１（推奨、背景透過）',
      browserSource: (width, height) => `１．OBS のシーンに「ブラウザ」ソースを追加し、下の URL を貼り付けて、幅を ${width}、高さを ${height} に設定します。`,
      interact: '２．ソースを右クリックして「対話 (操作)」を選択します。開いたウィンドウでそのままプレイでき、視聴者にも同じ画面が表示されます。',
      audio: '３．音はパソコンから再生され、OBS の「デスクトップ音声」で取り込まれます。',
      windowHeading: '方法２（現在のブラウザを使う）',
      windowCapture: '配信用ウィンドウを開き、OBS の「ウィンドウキャプチャ」で選択します。Alt キーを押しながらソースの上端をドラッグし、アドレスバーを切り取ります。ウィンドウは最小化しないでください。',
      openWindow: '配信用ウィンドウを開く',
      popupBlocked: '配信用ウィンドウがブラウザにブロックされました。このサイトのポップアップを許可してください。',
      url: '配信用 URL',
      copy: 'コピー',
      copied: 'コピー済み',
      copyFailed: 'コピーできませんでした。URL を選択して手動でコピーしてください。',
      close: '閉じる',
    },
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
    startBtn: (n) => `ゲーム開始（${n.toLocaleString()} 曲）`,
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
    maxClipReached: '最大5秒',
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
    contactHeading: '不具合報告 / 楽曲修正 / お問い合わせ',
    contactCopyBtn: 'コピー',
    contactCopiedBtn: 'コピー済',
    tourBadge: '機能ガイド',
    tourPrev: '戻る',
    tourNext: '次へ',
    tourSkip: 'スキップ',
    tourStart: 'スタート！',
    tourSteps: [
      {
        targetId: '__overview__',
        pill: 'このページの紹介',
        title: 'Who’s COVER?｜楽曲クイズ × ランダム点唱機',
        desc: 'hololive production ファン向けの音楽ページ。イントロクイズに挑戦しても、聴くだけでもOK：',
        bullets: [
          {
            tag: '楽曲イントロクイズ',
            tone: 'cyan',
            text: '1秒のボーカルサビ・前奏からオリ曲＆歌みたを早押し回答！ソロ挑戦、推し専属、ランキング、最大20人のパーティー対戦に対応。',
          },
          {
            tag: 'ランダムジュークボックス',
            tone: 'indigo',
            text: '45 RPM レコード再生機として 2,000 曲以上をランダムに聴けて、公式 YouTube MV へも直結できます。',
          },
        ],
      },
      {
        targetId: 'mode-brand',
        pill: 'モード＆ブランド選択',
        title: 'ソロ／パーティーと公式ブランド切替',
        desc: '左のトグルでソロ挑戦・最大20人のQRパーティーを切替。右の電飾キーで対象ブランドを選択できます。',
      },
      {
        targetId: 'filters',
        pill: '曲種・コラボ・推し専属',
        title: '曲種・コラボ・アーティスト指定',
        desc: 'スライダーでオリ曲／すべて／歌みたを切替。中央ボタンでコラボ曲を追加、右の Oshi から単一メンバー専属も遊べます。',
      },
      {
        targetId: 'knobs',
        pill: 'ワンクリック詳細設定',
        title: 'ユニット・問題数・制限時間・公開年・位置',
        desc: '各ボタンをクリックして直接選択できます。「ボーカルサビ」はサビ付近から再生し、カバー曲のイントロ被りを防ぎます。',
      },
      {
        targetId: 'start',
        pill: 'クイズ開始',
        title: 'ゲーム開始でDJターンテーブル画面へ',
        desc: '下部バーに対象曲数を常時表示。回答画面ではDJ盤タップで再生／停止、横のパッドで3秒／5秒延長ができます。',
      },
    ],
    stepPreviewLabel: '01 ガイド',
    stepSetupLabel: '02 メイン設定',
    stepPlayingLabel: '03 クイズ中',
    stepResultLabel: '04 結果',
    enterMainMenuBtn: '設定へ進む',
    backToPreviewBtn: 'ガイド',
    backToSetupBtn: 'メイン設定',
    startGameBtn: 'ゲーム開始',
    rulesBtn: 'ルール・配点',
    rulesBtnShort: 'ルール',
    previewPlayBtn: '再生',
    previewPauseBtn: '一時停止',
    previewNextBtn: '次の曲',
    previewSwappingBtn: '交換中…',
    previewVolumeLabel: '音量',
    previewBadgeHint: '左のレコード盤をタップして再生・停止できます · 音量を調整して設定へ',
    djPlayingHint: '再生中・盤タップで停止',
    djPausedHint: '停止中・盤タップで本題再生',
    djBlockedHint: 'レコードをタップして再生',
    djRevealedPlayingHint: 'フル再生中・タップで停止',
    djRevealedPausedHint: '停止中・タップで再開',
    djCueSectionLabel: '本題クリップ長さ（延長すると得点減）',
    djExtendPrefix: '延長 ',
    djUnlockedTag: '解放済',
    djReplayLabel: '本題を再再生',
    djSkipRevealLabel: 'スキップ',
    djOutcomeCorrect: '正解',
    djOutcomeSkip: 'スキップ',
    djOutcomeWrong: '不正解',
    djOutcomeTimeout: '時間切れ',
    djShortcutHint: 'キー：Space 再生/停止 · → 延長 · Enter スキップ · A–D 回答',
    partyTimerHint: 'パーティーモードは 15秒 / 30秒 の同期タイマー対応',
    standbyTourSteps: [
      {
        targetId: '__overview__',
        pill: 'このページの紹介',
        title: 'Who’s COVER?｜楽曲クイズ × ランダム点唱機',
        desc: 'hololive production ファン向けの音楽ページ。イントロクイズに挑戦しても、聴くだけでもOK：',
        bullets: [
          {
            tag: '楽曲イントロクイズ',
            tone: 'cyan',
            text: '1秒のボーカルサビ・前奏からオリ曲＆歌みたを早押し回答！ソロ挑戦、推し専属、ランキング、最大20人のパーティー対戦に対応。',
          },
          {
            tag: 'ランダムジュークボックス',
            tone: 'indigo',
            text: '45 RPM レコード再生機として 2,000 曲以上をランダムに聴けて、公式 YouTube MV へも直結できます。',
          },
        ],
      },
      {
        targetId: 'marquee',
        pill: 'MVカバー＆スペクトラム',
        title: '展示トラック＆音域モニター',
        desc: '上部にMVジャケット・曲名・LEDスペクトラムを表示。再生／次の曲で試聴でき、YouTube MVへも移動できます。',
      },
      {
        targetId: 'changer',
        pill: '45 RPM レコード室',
        title: 'レコード盤タップで再生／停止',
        desc: '自動チェンジャーがレコードを装填します。盤面をタップしていつでも再生・一時停止を操作できます。',
      },
      {
        targetId: 'guide-scoring',
        pill: 'ルール・配点・音量',
        title: '1秒イントロで高得点＆音量を調整',
        desc: '1秒正解で+20pt、延長3秒で+10pt、5秒で+3pt。初期音量は聴きやすい60%に設定されています。',
      },
      {
        targetId: 'guide-enter',
        pill: '設定へ進む',
        title: '出題条件を選んでゲーム開始',
        desc: 'ソロ／最大20人パーティー、ブランド、曲種、推し絞り込み、問題数・制限時間を設定してスタート！',
      },
    ],
    guideIntroTagline: '1秒イントロクイズ · ソロ＆パーティー',
    guideVolumeShort: '音量',
    guideTapDiscTip: '盤タップで再生/停止 · キー：Space／→／Enter／A–D',
    guideWrongCellLabel: '不正解 / 時間切れ',
    digitalModeLabel: 'モード',
    digitalBrandLabel: 'ブランド',
    digitalTypeLabel: '曲種',
    telemetryLiveLabel: '再生中',
    telemetryReadyLabel: '待機中',
    telemetryBufferingLabel: '読込中…',
    telemetryRevealedLabel: '正解表示',
    rulesModal: {
      modalTitle: 'ゲームルールと配点',
      flowHeading: '遊び方',
      flowStep1: '各問題ではデフォルトで1秒のサビ・Aメロを自動再生します。',
      flowStep2: '分からない時はDJ盤横の延長パッドで3秒・5秒まで同じ位置から延長できます。',
      flowStep3: 'DJレコード盤をタップして再生／一時停止（回転が再生状態に連動します）。',
      flowStep4: 'PCショートカット：Space 再生／停止、→ 延長、Enter スキップ（正解表示後は次へ）、A–D / 1–4 回答。',
      flowStep5: 'パーティーモードは15秒／30秒の制限時間で全員の回答状況をリアルタイム同期します。',
      scoringHeading: '配点ルール（1問最大 20 pt）',
      stage1Label: '1秒以内',
      stage3Label: '3秒以内',
      stage5Label: '5秒以内',
      skipLabel: 'スキップ',
      wrongTimeoutLabel: '不正解 / 時間切れ',
      ptsUnit: 'pt',
      gotItBtn: 'わかった！',
    },
    welcomeModal: {
      title: 'Who’s COVER?｜イントロクイズ × ジュークボックス',
      quizTag: '1秒イントロクイズ',
      quizDesc: 'ホロライブ＆ホロスターズの原曲・歌ってみたを1秒で早当て。ソロも2〜20人パーティーも対応。',
      jukeboxTag: 'ランダムレコード試聴',
      jukeboxDesc: '45 RPMジュークボックスとしてランダム再生＆公式YouTube MVへ直リンク。',
      playNowBtn: '出題を選んでスタート',
      tourBtn: '3ステップ機台案内',
      closeLabel: '閉じる',
    },
    lobbyTour3Steps: [
      {
        targetId: 'marquee',
        pill: 'ランダム試聴＆MV',
        title: '待機中もランダム再生＆MV視聴',
        desc: '上で再生・曲変更・YouTube MV直リンクが可能。下のレコード盤タップでも再生／停止できます。',
      },
      {
        targetId: 'setup-deck',
        pill: '出題・パーティー設定',
        title: 'ソロ／パーティーや推し専属を設定',
        desc: 'ソロまたは2〜20人パーティーを選び、ブランド・原曲／カバー・期生・推し・問題数を調整できます。',
      },
      {
        targetId: 'start',
        pill: 'クイズ開始',
        title: 'スタートでDJ盤クイズへ',
        desc: '初回1〜3問目は有名曲からスタート。回答画面でも延長やショートカットをその場で案内します。',
      },
    ],
    coachBubbles: {
      gotIt: '了解',
      quiz_q1_cue: {
        tag: 'DJ盤と延長',
        message: '盤タップで再再生。迷ったら延長で3秒(+10)／5秒(+3)聴けます。',
      },
      quiz_q1_reveal: {
        tag: 'サビ再生と次へ',
        message: '正解後はサビをそのまま再生。「次へ」かEnterで次の問題へ。',
      },
      quiz_q2_controls: {
        tag: 'ショートカット',
        message: 'A–Dで回答、Spaceで再再生、→で延長、スキップ(-5)も使えます。',
      },
      hesitate_extend: {
        tag: '延長ヒント',
        message: '分からない時はここを押して3秒に延長できます。',
      },
      result_rank_share: {
        tag: 'ランキング＆シェア',
        message: 'この条件で世界ランキングに登録したり、成績カードを共有できます。',
      },
      lobby_setup_first: {
        tag: 'まずは設定',
        message: 'ここで出題・問題数・制限時間を選んでからスタート！',
      },
      first_arch_knock: {
        tag: '隠しパネル',
        message: '右上金具を4回ノックすると復古アナログ盤に切り替えられます！',
      },
    },
  },
  ID: {
    obsModal: {
      title: 'Pengaturan Siaran OBS',
      browserHeading: 'Cara 1 (disarankan, latar belakang transparan)',
      browserSource: (width, height) => `1. Tambahkan sumber "Peramban" ke adegan OBS, tempel URL di bawah, lalu atur Lebar ke ${width} dan Tinggi ke ${height}.`,
      interact: '2. Klik kanan sumber dan pilih "Interaksi". Anda bisa langsung bermain di jendela yang terbuka, dan penonton akan melihat tampilan yang sama.',
      audio: '3. Suara diputar melalui komputer dan ditangkap oleh "Audio Desktop" di OBS.',
      windowHeading: 'Cara 2 (tetap menggunakan peramban saat ini)',
      windowCapture: 'Buka jendela siaran, lalu pilih jendela itu di OBS melalui "Tangkapan Jendela". Tahan Alt sambil menyeret tepi atas sumber untuk memotong bilah alamat. Jangan minimalkan jendela.',
      openWindow: 'Buka Jendela Siaran',
      popupBlocked: 'Jendela siaran diblokir oleh peramban. Izinkan pop-up untuk situs ini.',
      url: 'URL siaran',
      copy: 'Salin',
      copied: 'Tersalin',
      copyFailed: 'URL gagal disalin. Pilih dan salin URL secara manual.',
      close: 'Tutup',
    },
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
    startBtn: (n) => `Mulai Game (${n.toLocaleString()} lagu)`,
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
    maxClipReached: 'Maks 5d',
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
    contactHeading: 'Masukan / Koreksi Lagu / Kontak',
    contactCopyBtn: 'Salin',
    contactCopiedBtn: 'Tersalin',
    tourBadge: 'Panduan Panel',
    tourPrev: 'Kembali',
    tourNext: 'Lanjut',
    tourSkip: 'Lewati',
    tourStart: 'Mulai Main!',
    tourSteps: [
      {
        targetId: '__overview__',
        pill: 'Tentang Halaman Ini',
        title: 'Who’s COVER? — Kuis Lagu × Jukebox Acak',
        desc: 'Halaman musik hololive production—tantang dirimu menebak lagu, atau cukup santai mendengarkan:',
        bullets: [
          {
            tag: 'Kuis Tebak Lagu',
            tone: 'cyan',
            text: 'Tebak lagu orisinal & cover hololive / HOLOSTARS dari klip 1 detik—mendukung Solo, mode Oshi, peringkat global & Pesta 2–20 pemain.',
          },
          {
            tag: 'Jukebox Piringan Acak',
            tone: 'indigo',
            text: 'Jadikan pemutar piringan 45 RPM: putar acak 2.000+ lagu dan langsung buka MV resmi YouTube.',
          },
        ],
      },
      {
        targetId: 'mode-brand',
        pill: 'Mode & Brand Resmi',
        title: 'Pilih Solo / Pesta & Kategori Brand',
        desc: 'Sakelar kiri memilih mode Solo atau Pesta QR (2–20 pemain). Tombol kanan memilih hololive production, hololive, atau HOLOSTARS.',
      },
      {
        targetId: 'filters',
        pill: 'Tipe · Kolab · Oshi',
        title: 'Filter Jenis Lagu, Kolab & Artis',
        desc: 'Geser untuk Orisinal / Semua / Cover, tombol tengah untuk kolab, dan Oshi di kanan untuk satu talent.',
      },
      {
        targetId: 'knobs',
        pill: 'Pilihan 1-Klik',
        title: 'Pilih Unit, Soal, Waktu, Tahun & Cue',
        desc: 'Klik langsung tombol pilihan untuk mengatur unit, jumlah soal, timer, tahun, dan Cue Vokal.',
      },
      {
        targetId: 'start',
        pill: 'Mulai Game',
        title: 'Tekan Mulai Game untuk Masuk Meja DJ',
        desc: 'Jumlah lagu yang cocok selalu tampil di bawah. Saat main, ketuk piringan DJ untuk putar/jeda dan perpanjang klip 3d/5d.',
      },
    ],
    stepPreviewLabel: '01 Panduan',
    stepSetupLabel: '02 Pengaturan',
    stepPlayingLabel: '03 Bermain',
    stepResultLabel: '04 Hasil',
    enterMainMenuBtn: 'Buka Pengaturan',
    backToPreviewBtn: 'Panduan',
    backToSetupBtn: 'Menu Utama',
    startGameBtn: 'Mulai Game',
    rulesBtn: 'Aturan & Skor',
    rulesBtnShort: 'Aturan',
    previewPlayBtn: 'Putar Lagu',
    previewPauseBtn: 'Jeda',
    previewNextBtn: 'Lagu Lain',
    previewSwappingBtn: 'Mengganti…',
    previewVolumeLabel: 'Volume',
    previewBadgeHint: 'Ketuk piringan hitam untuk putar/jeda kapan saja · Atur volume lalu lanjut',
    djPlayingHint: 'Diputar · Ketuk Piringan Jeda',
    djPausedHint: 'Jeda · Ketuk Piringan Putar',
    djBlockedHint: 'Ketuk Piringan untuk Putar',
    djRevealedPlayingHint: 'Lagu Penuh · Ketuk Jeda',
    djRevealedPausedHint: 'Jeda · Ketuk Piringan Lanjut',
    djCueSectionLabel: 'Durasi Klip (Perpanjang kurangi poin)',
    djExtendPrefix: '+',
    djUnlockedTag: 'Terbuka',
    djReplayLabel: 'Ulangi Klip',
    djSkipRevealLabel: 'Lewati',
    djOutcomeCorrect: 'BENAR',
    djOutcomeSkip: 'LEWATI',
    djOutcomeWrong: 'SALAH',
    djOutcomeTimeout: 'WAKTU HABIS',
    djShortcutHint: 'Tombol: Space Putar/Jeda · → Perpanjang · Enter Lewati · A–D Pilih',
    partyTimerHint: 'Mode pesta mendukung timer sinkron 15d / 30d',
    standbyTourSteps: [
      {
        targetId: '__overview__',
        pill: 'Tentang Halaman Ini',
        title: 'Who’s COVER? — Kuis Lagu × Jukebox Acak',
        desc: 'Halaman musik hololive production—tantang dirimu menebak lagu, atau cukup santai mendengarkan:',
        bullets: [
          {
            tag: 'Kuis Tebak Lagu',
            tone: 'cyan',
            text: 'Tebak lagu orisinal & cover hololive / HOLOSTARS dari klip 1 detik—mendukung Solo, mode Oshi, peringkat global & Pesta 2–20 pemain.',
          },
          {
            tag: 'Jukebox Piringan Acak',
            tone: 'indigo',
            text: 'Jadikan pemutar piringan 45 RPM: putar acak 2.000+ lagu dan langsung buka MV resmi YouTube.',
          },
        ],
      },
      {
        targetId: 'marquee',
        pill: 'Sampul MV & Spektrum',
        title: 'Pratinjau Lagu & Spektrum LED',
        desc: 'Menampilkan sampul MV, judul lagu, dan spektrum LED live. Tekan Putar/Lagu Lain atau buka YouTube MV langsung.',
      },
      {
        targetId: 'changer',
        pill: 'Piringan 45 RPM',
        title: 'Ketuk Piringan untuk Putar/Jeda',
        desc: 'Pemutar mekanis memuat piringan otomatis. Ketuk piringan kapan saja untuk memutar atau menjeda audio.',
      },
      {
        targetId: 'guide-scoring',
        pill: 'Aturan, Skor & Volume',
        title: 'Tebak Cepat 1d & Atur Volume',
        desc: 'Benar di 1d (+20), 3d (+10), atau 5d (+3). Volume awal disetel nyaman di 60% dan bisa diatur di sini.',
      },
      {
        targetId: 'guide-enter',
        pill: 'Buka Pengaturan',
        title: 'Atur Kuis & Mulai Bermain',
        desc: 'Pilih mode Solo atau Pesta 2–20 pemain, brand, jenis lagu, filter Oshi, jumlah soal, dan timer!',
      },
    ],
    guideIntroTagline: 'Tebak klip 1d · Solo & Pesta',
    guideVolumeShort: 'Volume',
    guideTapDiscTip: 'Ketuk piringan putar/jeda · Tombol: Space / → / Enter / A–D',
    guideWrongCellLabel: 'Salah / Habis',
    digitalModeLabel: 'Mode',
    digitalBrandLabel: 'Brand',
    digitalTypeLabel: 'Jenis',
    telemetryLiveLabel: 'MEMUTAR',
    telemetryReadyLabel: 'SIAP',
    telemetryBufferingLabel: 'MEMUAT…',
    telemetryRevealedLabel: 'TERBUKA',
    rulesModal: {
      modalTitle: 'Aturan Main & Skor',
      flowHeading: 'Cara Bermain',
      flowStep1: 'Setiap soal otomatis memutar klip 1 detik bagian reff atau bait.',
      flowStep2: 'Belum yakin? Tekan tombol Perpanjang di samping piringan DJ hingga 3d atau 5d.',
      flowStep3: 'Ketuk piringan DJ untuk putar/jeda — putaran piringan mengikuti status audio.',
      flowStep4: 'Shortcut PC: Space Putar/Jeda, → Perpanjang, Enter Lewati (atau Lanjut setelah terbuka), A–D / 1–4 Jawab.',
      flowStep5: 'Mode Pesta menyediakan timer sinkron 15d / 30d dengan status jawaban real-time.',
      scoringHeading: 'Aturan Skor (Maks 20 poin / soal)',
      stage1Label: 'Dalam 1d',
      stage3Label: 'Dalam 3d',
      stage5Label: 'Dalam 5d',
      skipLabel: 'Lewati',
      wrongTimeoutLabel: 'Jawaban Salah / Waktu Habis',
      ptsUnit: 'poin',
      gotItBtn: 'Mengerti!',
    },
    welcomeModal: {
      title: "Who's COVER?｜Kuis Lagu × Jukebox",
      quizTag: 'Kuis Tebak Lagu 1 Detik',
      quizDesc: 'Tebak lagu orisinal & cover hololive / HOLOSTARS dari klip 1d—Solo atau Pesta 2–20 pemain.',
      jukeboxTag: 'Jukebox Piringan Acak',
      jukeboxDesc: 'Putar lagu acak di pemutar 45 RPM kapan saja dan buka MV resmi YouTube langsung.',
      playNowBtn: 'Pilih Lagu & Main',
      tourBtn: 'Tur Cepat 3 Langkah',
      closeLabel: 'Tutup',
    },
    lobbyTour3Steps: [
      {
        targetId: 'marquee',
        pill: 'Jukebox Acak & MV',
        title: 'Putar Pratinjau & Buka YouTube MV',
        desc: 'Putar, ganti lagu, atau buka MV resmi di sini—ketuk piringan di bawah untuk putar/jeda cepat.',
      },
      {
        targetId: 'setup-deck',
        pill: 'Pengaturan Kuis',
        title: 'Atur Solo, Pesta & Filter Oshi',
        desc: 'Pilih Solo atau Pesta 2–20 pemain, lalu filter brand, orisinal/cover, unit, Oshi, soal, dan timer.',
      },
      {
        targetId: 'start',
        pill: 'Mulai Kuis',
        title: 'Tekan Mulai untuk Masuk Piringan DJ',
        desc: '3 soal pertama memakai lagu populer, lengkap dengan petunjuk singkat di sebelah tombol saat bermain.',
      },
    ],
    coachBubbles: {
      gotIt: 'Mengerti',
      quiz_q1_cue: {
        tag: 'Piringan & Perpanjang',
        message: 'Ketuk piringan untuk ulangi, atau Perpanjang ke 3d (+10) / 5d (+3).',
      },
      quiz_q1_reveal: {
        tag: 'Reff & Lanjut',
        message: 'Reff terus diputar saat terbuka—ketuk Lanjut atau Enter untuk soal berikutnya.',
      },
      quiz_q2_controls: {
        tag: 'Pintasan & Lewati',
        message: 'Keyboard: A–D jawab, Space ulangi, → perpanjang, atau Lewati (-5).',
      },
      hesitate_extend: {
        tag: 'Butuh Lebih Lama?',
        message: 'Ragu? Ketuk di sini untuk perpanjang klip ke 3d.',
      },
      result_rank_share: {
        tag: 'Peringkat & Kartu',
        message: 'Catat skormu ke papan peringkat global atau buat kartu skor untuk dibagikan.',
      },
      lobby_setup_first: {
        tag: 'Atur Dulu',
        message: 'Pilih lagu, jumlah soal & timer di sini, lalu tekan Mulai.',
      },
      first_arch_knock: {
        tag: 'Panel Rahasia',
        message: 'Ketuk penjepit kanan atas 4x untuk membuka panel analog retro!',
      },
    },
  },
};
