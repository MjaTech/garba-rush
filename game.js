/* ============================================================
   GARBA RUSH — Logique du jeu v2.1 (sécurisé, anti-attaques)
   ============================================================ */
window.GARBA_CONFIG = {
  TOKEN_NAME: "GARBA",
  TOKEN_LAUNCH_DATE: "2027-02-22T00:00:00Z",
  EARLY_PLAYER_DEADLINE: "2027-02-22T00:00:00Z",
  BOT_USERNAME: "GarbaRushGame_bot",
  APP_NAME: "GarbaRush",
  TELEGRAM_CHANNEL: "https://t.me/GarbaCoinChat"
};

const SUPABASE_URL = "https://sjdthcbbtmicjurrwbwi.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNqZHRoY2JidG1pY2p1cnJ3YndpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NjU1NzIsImV4cCI6MjExMzQ0MTU3Mn0.XJo4Z_InJccf08owqMWH-7T0QSmqRD9kcoVF-pM5eqs";
const supabaseClient = (typeof supabase !== 'undefined')
  ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  try { tg.setHeaderColor('#140d07'); tg.setBackgroundColor('#0d0805'); } catch (_) {}
}

/* ===== SÉCURITÉ : Échappement HTML robuste ===== */
function escapeHTML(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[&<>"']/g, function(m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m];
  });
}

function sanitizeInput(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>]/g, '').trim().substring(0, 200);
}

function isSupabaseReady() { return !!supabaseClient; }

/* ===== SÉCURITÉ : Validation des données ===== */
function isValidTelegramId(id) {
  return typeof id === 'number' && id > 0 && id < 999999999999;
}

function isValidScore(score) {
  return typeof score === 'number' && score >= 0 && score < 1000000;
}

/* ===== ÉTAT GLOBAL ===== */
let currentLang = 'fr';
let garbaSessionId = null;
let garbaSessionToken = null;
let sessionStartTime = 0;
let sessionStartPromise = null;
let isStartingGame = false;
let soundOn = true;
let rafId = null;
let lastHudScore = -1;
let telegramUserIdNum = (tg?.initDataUnsafe?.user?.id) || 0;
let playerName = sanitizeInput(tg?.initDataUnsafe?.user?.first_name || 'Abidjan');
let isStartingSession = false;
let isSubmittingScore = false;

/* ===== SÉCURITÉ : Validation initData ===== */
function validateInitData() {
  if (!tg || !tg.initData) return false;
  if (!tg.initDataUnsafe?.user?.id) return false;
  if (!isValidTelegramId(tg.initDataUnsafe.user.id)) return false;
  return true;
}

/* ===== TRADUCTIONS ===== */
const i18n = {
  fr: {
    subtitle: "Le Garbadrome d'Abidjan",
    tagline: "Compose le garba de chaque client avant la fin du temps !",
    disclaimer: "Points et FCFA fictifs, sans valeur en argent.",
    play: "▶ Jouer", daily: "🔥 Défi du jour",
    invite: "🎁 Inviter (+500 pts)", leaderboard: "🏆 Classement mondial",
    bestScore: "Record FCFA :", pointsLabel: "🪙 Solde Points :", friendsLabel: "👥 Amis invités :",
    rushBanner: "🔥 HEURE DE POINTE — GARBA SHOW x2 🔥",
    hudDistrict: "QUARTIER", hudScore: "SCORE", hudCombo: "COMBO", hudClients: "CLIENTS",
    emptyPlate: "🍽️ Assiette vide", yourPlate: "TON PLAT", trash: "🗑️ Vider",
    conqueredTitle: "🎉 QUARTIER CONQUIS !", pointsEarned: "🪙 Gains points",
    clientsServed: "Clients servis", bestCombo: "Meilleur combo",
    chooseBonus: "🎁 Choisis un bonus pour la suite",
    bonusPatience: "❤️ +2s patience client", bonusTips: "💰 +25% pourboires FCFA", bonusAuto: "🍚 Attiéké déjà servi",
    nextDistrict: "Quartier suivant →", shareScore: "📸 Partager mon score",
    gameOverTitle: "💀 C'EST GÂTÉ !", gameOverSub: "Les clients ont fui le Garbadrome...",
    districtReached: "Quartier atteint", replay: "↻ Rejouer", backHome: "🏠 Accueil",
    lbTitle: "🏆 CLASSEMENT MONDIAL", lbSub: "Top Garba-Men (points)", back: "← Retour",
    toast_early: "🏅 Badge Early Player débloqué !", toast_referred: "🎁 Tu as été invité ! Bienvenue.",
    toast_copied: "📋 Lien copié !",
    countdown_live: "🪙 Token {t} LIVE !", countdown_days: "🪙 Token {t} dans {n} jour{s}",
    countdown_hours: "🪙 Token {t} dans {n} h", countdown_min: "🪙 Token {t} dans {n} min",
    countdown_soon: "🪙 Token {t} bientôt",
    achievementsTitle: "🏆 SUCCÈS", achievementsSub: "Débloque des succès et gagne des points GARBA",
    storeTitle: "🛒 BOUTIQUE", storeBalance: "Solde :",
    tutorialNext: "Suivant →", tutorialStart: "C'est parti ! 🚀"
  },
  en: {
    subtitle: "Abidjan's Street Garbadrome",
    tagline: "Build each customer's garba before time runs out!",
    disclaimer: "Points and FCFA are fictional, with no cash value.",
    play: "▶ Play", daily: "🔥 Daily Challenge",
    invite: "🎁 Invite (+500 pts)", leaderboard: "🏆 World Leaderboard",
    bestScore: "High Score:", pointsLabel: "🪙 Points balance:", friendsLabel: "👥 Invited friends:",
    rushBanner: "🔥 RUSH HOUR — GARBA SHOW x2 🔥",
    hudDistrict: "DISTRICT", hudScore: "SCORE", hudCombo: "COMBO", hudClients: "CLIENTS",
    emptyPlate: "🍽️ Empty plate", yourPlate: "YOUR PLATE", trash: "🗑️ Clear",
    conqueredTitle: "🎉 DISTRICT CONQUERED!", pointsEarned: "🪙 Points earned",
    clientsServed: "Clients Served", bestCombo: "Best Combo",
    chooseBonus: "🎁 Pick a bonus for next district",
    bonusPatience: "❤️ +2s customer patience", bonusTips: "💰 +25% FCFA tips", bonusAuto: "🍚 Auto-served Attiéké",
    nextDistrict: "Next District →", shareScore: "📸 Share My Score",
    gameOverTitle: "💀 IT'S SPOILED!", gameOverSub: "Customers ran away from the Garbadrome...",
    districtReached: "District Reached", replay: "↻ Play Again", backHome: "🏠 Home",
    lbTitle: "🏆 WORLD LEADERBOARD", lbSub: "Top Garba-Men (points)", back: "← Back",
    toast_early: "🏅 Early Player badge unlocked!", toast_referred: "🎁 You were invited! Welcome.",
    toast_copied: "📋 Link copied!",
    countdown_live: "🪙 {t} token LIVE!", countdown_days: "🪙 {t} token in {n} day{s}",
    countdown_hours: "🪙 {t} token in {n} h", countdown_min: "🪙 {t} token in {n} min",
    countdown_soon: "🪙 {t} token soon",
    achievementsTitle: "🏆 ACHIEVEMENTS", achievementsSub: "Unlock achievements and earn GARBA points",
    storeTitle: "🛒 STORE", storeBalance: "Balance:",
    tutorialNext: "Next →", tutorialStart: "Let's go! 🚀"
  }
};

function t(key, vars) {
  vars = vars || {};
  var s = (i18n[currentLang] && i18n[currentLang][key]) || (i18n.fr && i18n.fr[key]) || key;
  for (var k in vars) {
    if (vars.hasOwnProperty(k)) {
      s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k] !== undefined ? vars[k] : '');
    }
  }
  return s;
}

function setLang(lang) {
  if (lang !== 'fr' && lang !== 'en') return;
  currentLang = lang;
  document.getElementById('btn-fr').classList.toggle('active', lang === 'fr');
  document.getElementById('btn-en').classList.toggle('active', lang === 'en');
  document.querySelectorAll('[data-i18n]').forEach(function(el) {
    var key = el.getAttribute('data-i18n');
    if (i18n[lang] && i18n[lang][key]) el.textContent = i18n[lang][key];
  });
  renderIngredientsGrid();
  renderHomePreview();
  renderCountdown();
}

/* ===== HAPTIC ===== */
function haptic(type) {
  if (!soundOn) return;
  try {
    var hf = tg && tg.HapticFeedback;
    if (!hf) return;
    var map = {
      'light': 'impactOccurred', 'medium': 'impactOccurred', 'heavy': 'impactOccurred',
      'success': 'notificationOccurred', 'error': 'notificationOccurred', 'warning': 'notificationOccurred'
    };
    if (map[type]) hf[map[type]](type);
  } catch (e) {}
}

/* ===== AUDIO ===== */
var GarbaAudio = {
  ctx: null,
  ensure: function() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    return this.ctx;
  },
  beep: function(freq, dur, type, vol) {
    if (!soundOn) return;
    type = type || 'sine';
    vol = vol || 0.15;
    var c = this.ensure(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  },
  pop: function() { this.beep(600, 0.1, 'triangle'); },
  sizzle: function() { this.beep(200, 0.2, 'sawtooth', 0.08); },
  cash: function() { this.beep(880, 0.15); var self = this; setTimeout(function() { self.beep(1320, 0.2); }, 100); },
  error: function() { this.beep(180, 0.25, 'square', 0.1); },
  victory: function() {
    var self = this;
    [523, 659, 784, 1047].forEach(function(f, i) {
      setTimeout(function() { self.beep(f, 0.2); }, i * 120);
    });
  }
};

function toggleSound() {
  soundOn = !soundOn;
  document.getElementById('sound-toggle').textContent = soundOn ? '🔊' : '🔇';
  if (tg && tg.HapticFeedback && soundOn) tg.HapticFeedback.selectionChanged();
}

/* ===== DONNÉES ===== */
var INGREDIENTS = [
  { id: 'attieke', nameFr: 'ATTIÉKÉ', nameEn: 'ATTIÉKÉ', img: 'attieke.png' },
  { id: 'poisson', nameFr: 'THON', nameEn: 'TUNA', img: 'poisson.png' },
  { id: 'piment', nameFr: 'PIMENT', nameEn: 'CHILI', img: 'piment.png' },
  { id: 'oignon', nameFr: 'OIGNON', nameEn: 'ONION', img: 'oignon.png' },
  { id: 'tomate', nameFr: 'TOMATE', nameEn: 'TOMATO', img: 'tomate.png' },
  { id: 'maggi', nameFr: 'CUBE MAGGI', nameEn: 'SEASONING', img: 'maggi.png' }
];

var DISTRICTS = [
  { name: 'Yopougon', target: 8, baseTime: 13 },
  { name: 'Adjamé', target: 10, baseTime: 11.5 },
  { name: 'Treichville', target: 12, baseTime: 10 },
  { name: 'Marcory', target: 14, baseTime: 9 },
  { name: 'Cocody', target: 16, baseTime: 8 }
];

var CLIENTS = [
  { name: 'Diarra', avatar: '🧑🏾', vip: false, quote: '« Un garba bien chaud ! »' },
  { name: 'Yaya', avatar: '😀', vip: false, quote: '« C\'est comment ? »' },
  { name: 'Awa', avatar: '👩🏾‍🦱', vip: false, quote: '« Mets bien pimenté hein ! »' },
  { name: 'Koffi', avatar: '😎', vip: true, quote: '« Fais-moi un garba de Boss ! »' },
  { name: 'Fatou', avatar: '🧕🏾', vip: false, quote: '« Je suis pressée, envoie ! »' },
  { name: 'Le Djai', avatar: '🤑', vip: true, quote: '« Double thon, y\'a l\'argent ! »' }
];

var FCFA_TO_GARBA_RATE = 0.1;
var bestScore = parseInt(localStorage.getItem('garba_best_score') || '0', 10);
var garbaPoints = parseInt(localStorage.getItem('garba_airdrop_points') || '0', 10);

/* ===== SÉCURITÉ : Rate limiting côté client ===== */
var lastActionTime = 0;
function clientRateLimit(ms) {
  ms = ms || 100;
  var now = Date.now();
  if (now - lastActionTime < ms) return false;
  lastActionTime = now;
  return true;
}

/* ===== UTILITAIRES ===== */
function showFloatingText(text, color, duration) {
  color = color || '#ffbe0b';
  var el = document.createElement('div');
  el.className = 'float-msg';
  el.style.color = color;
  el.textContent = escapeHTML(text);
  if (duration) {
    el.style.animation = 'none';
    el.style.width = '85%';
    el.style.textAlign = 'center';
    el.style.background = 'rgba(0,0,0,0.85)';
    el.style.padding = '12px';
    el.style.borderRadius = '12px';
  }
  document.body.appendChild(el);
  setTimeout(function() { if (el.parentNode) el.remove(); }, duration || 800);
}

function getFriendsCountLocal() {
  try { return parseInt(localStorage.getItem('garba_friends_count') || '0', 10); } catch (e) { return 0; }
}

function getMyReferralCode() {
  if (telegramUserIdNum && telegramUserIdNum !== 0) return 'u' + telegramUserIdNum;
  var c = localStorage.getItem('garba_ref_code');
  if (!c) {
    c = 'l' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem('garba_ref_code', c);
  }
  return c;
}

function buildReferralLink() {
  var bot = window.GARBA_CONFIG.BOT_USERNAME;
  var app = window.GARBA_CONFIG.APP_NAME;
  var base = app ? 'https://t.me/' + bot + '/' + app : 'https://t.me/' + bot;
  return base + '?startapp=' + encodeURIComponent(getMyReferralCode());
}

async function syncReferralRewards() {
  if (!isSupabaseReady() || !tg || !tg.initData) return;
  try {
    var result = await supabaseClient.functions.invoke('submit-score', {
      body: { action: 'referral-sync', initData: tg.initData }
    });
    if (result.error || !result.data || !result.data.success) { console.warn('syncRef', result.error || result.data); return; }
    localStorage.setItem('garba_friends_count', String(result.data.count));
    if (result.data.bonusPoints > 0) {
      garbaPoints += result.data.bonusPoints;
      saveProgress();
    }
    refreshWalletUI();
  } catch (e) { console.warn('syncRef', e); }
}

function captureReferral() {
  try {
    var param = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || '';
    if (!param || !/^[ul][a-zA-Z0-9]{1,19}$/.test(param)) return;
    if (param === getMyReferralCode()) return;
    if (isSupabaseReady() && tg && tg.initData) {
      supabaseClient.functions.invoke('submit-score', {
        body: {
          action: 'register-referral',
          initData: tg.initData,
          sessionId: 'ref_' + Date.now(),
          referrerCode: param
        }
      }).catch(function(e) { console.warn('referral', e); });
    }
    if (localStorage.getItem('garba_referred_by')) return;
    localStorage.setItem('garba_referred_by', param);
    localStorage.setItem('garba_referred_at', new Date().toISOString());
    garbaPoints += 500;
    saveProgress();
    refreshWalletUI();
    setTimeout(function() { showFloatingText(t('toast_referred'), '#4ade80'); }, 900);
  } catch (e) { console.warn('referral', e); }
}

function isEarlyPlayer() {
  try { return localStorage.getItem('garba_early_player') === '1'; } catch (e) { return false; }
}

function checkEarlyPlayer() {
  try {
    var deadline = new Date(window.GARBA_CONFIG.EARLY_PLAYER_DEADLINE).getTime();
    if (Date.now() < deadline && !isEarlyPlayer()) {
      localStorage.setItem('garba_early_player', '1');
      setTimeout(function() { showFloatingText(t('toast_early'), '#FFD700'); }, 800);
    }
    var early = isEarlyPlayer();
    document.getElementById('early-badge').classList.toggle('hidden', !early);
    document.getElementById('early-wallet-label').classList.toggle('hidden', !early);
  } catch (e) {}
}

function renderCountdown() {
  var el = document.getElementById('countdown-box'); if (!el) return;
  var tokenName = window.GARBA_CONFIG.TOKEN_NAME;
  try {
    var launch = new Date(window.GARBA_CONFIG.TOKEN_LAUNCH_DATE).getTime();
    if (isNaN(launch)) { el.textContent = t('countdown_soon', { t: tokenName }); return; }
    var diff = launch - Date.now();
    if (diff <= 0) el.textContent = t('countdown_live', { t: tokenName });
    else if (diff < 3600000) el.textContent = t('countdown_min', { t: tokenName, n: Math.floor(diff / 60000) });
    else if (diff < 86400000) el.textContent = t('countdown_hours', { t: tokenName, n: Math.floor(diff / 3600000) });
    else {
      var d = Math.floor(diff / 86400000);
      el.textContent = t('countdown_days', { t: tokenName, n: d, s: d > 1 ? 's' : '' });
    }
  } catch (e) { el.textContent = t('countdown_soon', { t: tokenName }); }
}

/* ===== NAVIGATION & RENDU ===== */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });
  var target = document.getElementById(id);
  if (target) target.classList.add('active');
  var hud = document.getElementById('hud-inline');
  if (hud) hud.classList.toggle('active', id === 'screen-game');
  if (id === 'screen-home') refreshWalletUI();
}

function renderHomePreview() {
  var p = document.getElementById('home-preview'); if (!p) return;
  p.innerHTML = '';
  INGREDIENTS.forEach(function(ing) {
    var d = document.createElement('div');
    d.className = 'ing-circle';
    d.innerHTML = '<img src="' + ing.img + '" alt="' + escapeHTML(ing.nameFr) + '" loading="eager">';
    p.appendChild(d);
  });
}

function renderIngredientsGrid() {
  var grid = document.getElementById('ingredients-grid'); if (!grid) return;
  grid.innerHTML = '';
  INGREDIENTS.forEach(function(ing) {
    var btn = document.createElement('button');
    btn.className = 'ing-card';
    btn.setAttribute('aria-label', 'Ajouter ' + (currentLang === 'fr' ? ing.nameFr : ing.nameEn));
    btn.onclick = function() { addIngredient(ing.id); };
    btn.innerHTML = '<div class="ing-circle"><img src="' + ing.img + '" alt="' + escapeHTML(ing.nameFr) + '" loading="lazy"></div><span>' + escapeHTML(currentLang === 'fr' ? ing.nameFr : ing.nameEn) + '</span>';
    grid.appendChild(btn);
  });
}

function refreshWalletUI() {
  var set = function(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
  set('home-best-score', bestScore.toLocaleString('fr-FR') + ' FCFA');
  set('home-garba-points', garbaPoints.toLocaleString('fr-FR') + ' pts');
  set('home-friends-count', getFriendsCountLocal());
  set('player-name-display', escapeHTML(playerName));
}

/* ===== GAME LOOP ===== */
var state = {
  score: 0, runGarbaEarned: 0, combo: 1, maxCombo: 1, lives: 3,
  districtIdx: 0, clientsInDistrict: 0, totalClientsServed: 0,
  isDaily: false, selectedBonus: 'patience',
  bonusPatience: 0, bonusTipMult: 1, autoAttieke: false,
  currentOrder: [], currentPlate: [], currentClient: null,
  timeLeft: 13, maxTime: 13, orderStart: 0
};

async function startGameSession(isDaily) {
  if (!tg || !tg.initData) return null;
  if (isStartingSession) return sessionStartPromise;
  isStartingSession = true;
  garbaSessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  garbaSessionToken = null;
  sessionStartTime = Date.now();
  sessionStartPromise = (async function() {
    if (!isSupabaseReady()) return null;
    try {
      var result = await supabaseClient.functions.invoke('submit-score', {
        body: {
          action: 'start',
          initData: tg.initData,
          sessionId: garbaSessionId,
          isDaily: !!isDaily
        }
      });
      if (result.error) {
        console.warn('start session error:', result.error);
      } else if (result.data && result.data.success) {
        garbaSessionToken = result.data.sessionToken || null;
        console.log('Session start OK:', result.data);
      }
    } catch (e) {
      console.warn('start session exception:', e);
    } finally {
      isStartingSession = false;
    }
    return garbaSessionToken;
  })();
  return sessionStartPromise;
}

async function startGame(isDaily) {
  if (isStartingGame) return;
  if (!clientRateLimit(500)) return;
  isStartingGame = true;
  if (rafId) cancelAnimationFrame(rafId);
  isSubmittingScore = false;
  state = {
    score: 0, runGarbaEarned: 0, combo: 1, maxCombo: 1, lives: 3,
    districtIdx: 0, clientsInDistrict: 0, totalClientsServed: 0,
    isDaily: !!isDaily, selectedBonus: 'patience', bonusPatience: 0, bonusTipMult: 1, autoAttieke: false,
    currentOrder: [], currentPlate: [], currentClient: null,
    timeLeft: 13, maxTime: 13, orderStart: 0
  };
  lastHudScore = -1;
  renderIngredientsGrid();
  showScreen('screen-game');
  updateHUD();
  try {
    await startGameSession(isDaily);
  } catch (_) {}
  isStartingGame = false;
  spawnNextClient();
}

function updateHUD() {
  var dist = DISTRICTS[state.districtIdx % DISTRICTS.length];
  var set = function(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
  set('hud-district', state.isDaily ? '🔥 DÉFI' : dist.name);
  set('hud-clients', state.clientsInDistrict + '/' + dist.target);
  set('hud-lives', '❤️'.repeat(state.lives) + '🖤'.repeat(Math.max(0, 3 - state.lives)));
  var rush = document.getElementById('rush-banner');
  if (rush) rush.classList.toggle('active', state.combo >= 4);
  var scoreEl = document.getElementById('hud-score');
  if (scoreEl && state.score !== lastHudScore) {
    scoreEl.textContent = state.score.toLocaleString('fr-FR') + ' F';
    if (lastHudScore >= 0) {
      scoreEl.classList.remove('score-pulse');
      void scoreEl.offsetWidth;
      scoreEl.classList.add('score-pulse');
    }
    lastHudScore = state.score;
  }
  var comboEl = document.getElementById('hud-combo');
  if (comboEl) {
    var newText = 'x' + state.combo;
    if (comboEl.textContent !== newText) {
      comboEl.textContent = newText;
      comboEl.classList.remove('combo-pop');
      void comboEl.offsetWidth;
      comboEl.classList.add('combo-pop');
    }
  }
}

function generateOrder() {
  var order = ['attieke', 'poisson'];
  var extras = ['piment', 'oignon', 'tomate', 'maggi'];
  var count = Math.min(3, 1 + Math.floor(Math.random() * (2 + Math.floor(state.districtIdx / 2))));
  var shuffled = extras.slice().sort(function() { return 0.5 - Math.random(); });
  for (var i = 0; i < count; i++) order.push(shuffled[i]);
  return order;
}

function spawnNextClient() {
  if (rafId) cancelAnimationFrame(rafId);
  var dist = DISTRICTS[state.districtIdx % DISTRICTS.length];
  state.currentClient = CLIENTS[Math.floor(Math.random() * CLIENTS.length)];
  state.currentOrder = generateOrder();
  state.currentPlate = state.autoAttieke ? ['attieke'] : [];
  document.getElementById('client-avatar').textContent = state.currentClient.avatar;
  document.getElementById('client-name').textContent = state.currentClient.name;
  document.getElementById('client-vip').classList.toggle('hidden', !state.currentClient.vip);
  document.getElementById('client-quote').textContent = state.currentClient.quote;
  var zone = document.getElementById('client-zone');
  zone.classList.remove('enter');
  void zone.offsetWidth;
  zone.classList.add('enter');
  state.maxTime = dist.baseTime + state.bonusPatience - (state.currentClient.vip ? 1 : 0);
  renderOrderAndPlate(false);
  startClientTimer();
}

function startClientTimer() {
  if (rafId) cancelAnimationFrame(rafId);
  var fill = document.getElementById('timer-fill');
  fill.classList.remove('urgent');
  state.orderStart = Date.now();
  state.timeLeft = state.maxTime;
  function loop() {
    var elapsed = (Date.now() - state.orderStart) / 1000;
    state.timeLeft = state.maxTime - elapsed;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      fill.style.width = '0%';
      handleClientFail();
      return;
    }
    var pct = Math.max(0, (state.timeLeft / state.maxTime) * 100);
    fill.style.width = pct + '%';
    if (pct < 20) {
      if (!fill.classList.contains('urgent')) {
        fill.classList.add('urgent');
        haptic('warning');
      }
    } else {
      fill.classList.remove('urgent');
      fill.style.background = pct > 50 ? 'var(--accent-green)' : 'var(--accent-gold)';
    }
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);
}

function renderOrderAndPlate(animateLast) {
  var orderEl = document.getElementById('order-items');
  orderEl.innerHTML = '';
  var plateCopy = state.currentPlate.slice();
  state.currentOrder.forEach(function(ingId) {
    var ing = INGREDIENTS.find(function(i) { return i.id === ingId; });
    var idx = plateCopy.indexOf(ingId);
    var isDone = idx !== -1;
    if (isDone) plateCopy.splice(idx, 1);
    var chip = document.createElement('div');
    chip.className = 'bubble-item' + (isDone ? ' done' : '');
    chip.innerHTML = '<img src="' + ing.img + '" alt="' + escapeHTML(ing.nameFr) + '">';
    orderEl.appendChild(chip);
  });
  var plateEl = document.getElementById('plate-contents');
  var ph = document.getElementById('plate-contents-placeholder');
  plateEl.innerHTML = '';
  if (state.currentPlate.length === 0) {
    ph.style.display = 'inline';
    return;
  }
  ph.style.display = 'none';
  state.currentPlate.forEach(function(ingId, i) {
    var ing = INGREDIENTS.find(function(x) { return x.id === ingId; });
    var item = document.createElement('div');
    item.className = 'plate-mini' + (animateLast && i === state.currentPlate.length - 1 ? ' pop-in' : '');
    item.innerHTML = '<img src="' + ing.img + '" alt="' + escapeHTML(ing.nameFr) + '">';
    plateEl.appendChild(item);
  });
}

function addIngredient(ingId) {
  if (!clientRateLimit(50)) return;
  var needed = state.currentOrder.filter(function(x) { return x === ingId; }).length;
  var have = state.currentPlate.filter(function(x) { return x === ingId; }).length;
  if (needed === 0 || have >= needed) {
    GarbaAudio.error();
    haptic('error');
    state.combo = 1;
    state.orderStart -= 2000;
    showFloatingText('❌ -2s', '#e63946');
    updateHUD();
    return;
  }
  if (ingId === 'poisson') GarbaAudio.sizzle(); else GarbaAudio.pop();
  haptic('light');
  state.currentPlate.push(ingId);
  renderOrderAndPlate(true);
  if (state.currentPlate.length === state.currentOrder.length) completeOrder();
}

function clearPlate() {
  if (!clientRateLimit(200)) return;
  GarbaAudio.pop();
  haptic('light');
  state.currentPlate = state.autoAttieke ? ['attieke'] : [];
  renderOrderAndPlate(false);
}

function completeOrder() {
  if (rafId) cancelAnimationFrame(rafId);
  GarbaAudio.cash();
  var timeSpent = state.maxTime - state.timeLeft;
  if (timeSpent < 1.2) {
    state.orderStart -= 1500;
    showFloatingText('⚠️ Trop rapide !', '#ffbe0b');
    startClientTimer();
    return;
  }
  var rushMult = state.combo >= 4 ? 2 : 1;
  var vipMult = state.currentClient.vip ? 1.5 : 1;
  var earnedFCFA = Math.round((500 + state.combo * 100) * vipMult * rushMult * state.bonusTipMult);
  var earnedTokens = Math.round(earnedFCFA * FCFA_TO_GARBA_RATE);
  state.score += earnedFCFA;
  state.runGarbaEarned += earnedTokens;
  garbaPoints += earnedTokens;
  state.combo += 1;
  if (state.combo > state.maxCombo) state.maxCombo = state.combo;
  state.clientsInDistrict += 1;
  state.totalClientsServed += 1;
  saveProgress();
  showFloatingText('+' + earnedFCFA + ' F (+' + earnedTokens + ' pts)', '#4ade80');
  updateHUD();
  haptic('medium');
  if (state.combo >= 4) haptic('heavy');
  var dist = DISTRICTS[state.districtIdx % DISTRICTS.length];
  if (state.clientsInDistrict >= dist.target) setTimeout(triggerDistrictVictory, 450);
  else setTimeout(spawnNextClient, 350);
}

function handleClientFail() {
  if (rafId) cancelAnimationFrame(rafId);
  GarbaAudio.error();
  haptic('error');
  state.lives -= 1;
  state.combo = 1;
  updateHUD();
  showFloatingText('😡 Trop lent !', '#e63946');
  if (state.lives <= 0) setTimeout(triggerGameOver, 500);
  else setTimeout(spawnNextClient, 450);
}

function saveProgress() {
  if (state.score > bestScore) {
    bestScore = state.score;
    localStorage.setItem('garba_best_score', bestScore.toString());
  }
  localStorage.setItem('garba_airdrop_points', garbaPoints.toString());
}

/* ===== VICTOIRE / GAMEOVER ===== */
function triggerDistrictVictory() {
  GarbaAudio.victory();
  haptic('success');
  var dist = DISTRICTS[state.districtIdx % DISTRICTS.length];
  document.getElementById('vic-sub').textContent = currentLang === 'fr' ? 'Tu as conquis ' + dist.name : 'You conquered ' + dist.name;
  document.getElementById('vic-score').textContent = state.score.toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('vic-garba').textContent = '+' + state.runGarbaEarned.toLocaleString('fr-FR') + ' pts';
  document.getElementById('vic-combo').textContent = 'x' + state.maxCombo;
  showScreen('screen-victory');
}

function selectBonus(type) {
  if (!clientRateLimit(300)) return;
  state.selectedBonus = type;
  document.querySelectorAll('.bonus-btn').forEach(function(b) { b.classList.remove('selected'); });
  var el = document.getElementById('bonus-' + type);
  if (el) el.classList.add('selected');
  haptic('light');
}

function nextDistrict() {
  if (!clientRateLimit(500)) return;
  if (state.selectedBonus === 'patience') state.bonusPatience += 2;
  if (state.selectedBonus === 'tips') state.bonusTipMult += 0.25;
  if (state.selectedBonus === 'auto') state.autoAttieke = true;
  state.districtIdx += 1;
  state.clientsInDistrict = 0;
  state.lives = Math.min(3, state.lives + 1);
  showScreen('screen-game');
  updateHUD();
  spawnNextClient();
}

function triggerGameOver() {
  haptic('error');
  var dist = DISTRICTS[state.districtIdx % DISTRICTS.length];
  document.getElementById('go-score').textContent = state.score.toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('go-garba').textContent = '+' + state.runGarbaEarned.toLocaleString('fr-FR') + ' pts';
  document.getElementById('go-district').textContent = dist.name;
  document.getElementById('go-clients').textContent = state.totalClientsServed;
  showScreen('screen-gameover');
  submitScoreToSupabase();
}

/* ===== SÉCURITÉ : Hash client anti-triche ===== */
async function computeClientHash(sessionId) {
  try {
    var raw = [
      telegramUserIdNum,
      navigator.platform || '',
      navigator.language || '',
      (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || '',
      sessionId
    ].join('|');
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(buf)).map(function(b) { return b.toString(16).padStart(2, '0'); }).join('');
  } catch (_) {
    return 'nohash';
  }
}

/* ===== SÉCURITÉ : Soumission score avec validations ===== */
async function submitScoreToSupabase() {
  if (isSubmittingScore) return;
  if (!isSupabaseReady() || !tg || !tg.initData) return;
  if (!validateInitData()) {
    console.warn('InitData invalide — soumission annulée');
    return;
  }
  isSubmittingScore = true;
  var sessionToSend = garbaSessionId;
  try {
    if (sessionStartPromise) {
      try { await sessionStartPromise; } catch (_) {}
    }
    if (!sessionToSend) {
      console.warn('Soumission ignorée : aucune session.');
      return;
    }
    if (!isValidScore(state.score)) {
      console.warn('Score invalide détecté :', state.score);
      return;
    }
    var dist = DISTRICTS[state.districtIdx % DISTRICTS.length];
    var referrerId = localStorage.getItem('garba_referred_by') || null;
    var durationMs = Math.max(0, Date.now() - sessionStartTime);
    var clientHash = await computeClientHash(sessionToSend);
      var gains = state.runGarbaEarned;
      var result = await supabaseClient.functions.invoke('submit-score', {
      body: {
        action: 'submit',
        initData: tg.initData,
        sessionId: sessionToSend,
        sessionToken: garbaSessionToken || '',
        score: Math.round(state.score),
        pointsEarned: state.runGarbaEarned,
        districts_conquered: state.districtIdx + 1,
        clientsServed: state.totalClientsServed,
        bestCombo: state.maxCombo,
        quartierReached: dist.name,
        earlyPlayer: isEarlyPlayer(),
        referrerId: referrerId,
        sessionDurationMs: durationMs,
        clientHash: clientHash
      }
    });
    if (result.error) {
      var status = (result.error && result.error.context && result.error.context.status) || (result.error && result.error.status) || null;
           if (status === 409 || status === 429) {
        garbaPoints = Math.max(0, garbaPoints - gains);
        saveProgress();
        refreshWalletUI();
        showFloatingText(status === 429
          ? : 'Partie non comptée : une autre partie a été jouée en même temps', '#ff6b6b', 3000);
            : 'Partie non comptée : une autre partie a été jouée en même temps', '#ff6b6b', 3000);
      } else {
        console.error('submit error', result.error);
      }
    } else {
      console.log('Score soumis ✅', result.data);
      if (result.data && result.data.newAchievements && result.data.newAchievements.length) {
        result.data.newAchievements.forEach(function(a, i) {
          setTimeout(function() {
            showFloatingText(a.icon + ' ' + a.title + ' +' + a.rewardPoints + ' pts', '#FFD700');
          }, 900 + i * 900);
        });
      }
      if (result.data && result.data.bonusPoints) {
        garbaPoints += result.data.bonusPoints;
        localStorage.setItem('garba_airdrop_points', String(garbaPoints));
        refreshWalletUI();
      }
    }
  } catch (e) {
    var msg = String((e && e.message) || e);
    if (msg.indexOf('409') !== -1 || msg.indexOf('déjà soumise') !== -1) {
      console.warn('Session déjà soumise (409) — ignoré.');
    } else {
      console.error('submit exception', e);
    }
  } finally {
    garbaSessionId = null;
    garbaSessionToken = null;
    isSubmittingScore = false;
  }
}

async function showLeaderboard() {
  if (!clientRateLimit(1000)) return;
  var list = document.getElementById('lb-list');
  list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Chargement...</div>';
  showScreen('screen-leaderboard');
  if (!isSupabaseReady()) {
    list.innerHTML = '<div class="lb-row me"><span>🏅 ' + escapeHTML(playerName) + ' (toi)</span><span class="score">' + garbaPoints.toLocaleString('fr-FR') + ' pts</span></div><p style="font-size:11px; color:#d4bfa8; margin-top:12px; text-align:center;">Classement mondial bientôt disponible.</p>';
    return;
  }
  try {
    var result = await supabaseClient.from('leaderboard').select('*').order('total_score', { ascending: false }).limit(50);
    if (result.error || !result.data || !result.data.length) {
      list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Aucun score encore. Sois le premier !</div>';
      return;
    }
    var best = {};
    result.data.forEach(function(r) {
      if (!best[r.telegram_id] || r.total_score > best[r.telegram_id].total_score) {
        best[r.telegram_id] = r;
      }
    });
    var top = Object.values(best).sort(function(a, b) { return b.total_score - a.total_score; }).slice(0, 20);
    list.innerHTML = '';
    top.forEach(function(r, idx) {
      var medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '#' + (idx + 1);
      var isMe = r.telegram_id === telegramUserIdNum;
      var name = escapeHTML(String(r.first_name || r.username || 'Anonyme'));
      var early = r.early_player ? ' 🏅' : '';
      var row = document.createElement('div');
      row.className = 'lb-row' + (isMe ? ' me' : '');
      row.innerHTML = '<span><strong>' + medal + '</strong> ' + name + early + (isMe ? ' (toi)' : '') + '</span><span class="score">' + Number(r.total_score).toLocaleString('fr-FR') + ' F</span>';
      list.appendChild(row);
    });
  } catch (e) {
    list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Erreur de chargement.</div>';
  }
}

/* ===== INVITATION / PARTAGE ===== */
function inviteFriend() {
  if (!clientRateLimit(2000)) return;
  var link = buildReferralLink();
  var shareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent('🔥 Viens gérer ton Garbadrome sur GARBA RUSH ! 🍽️🇨🇮');
  if (tg && tg.openTelegramLink) tg.openTelegramLink(shareUrl);
  else if (navigator.share) navigator.share({ title: 'GARBA RUSH', text: '🔥 Rejoins GARBA RUSH à Abidjan !', url: link });
  else if (navigator.clipboard) navigator.clipboard.writeText(link).then(function() { showFloatingText(t('toast_copied'), '#4ade80'); });
  haptic('light');
}

function shareScoreCard() {
  if (!clientRateLimit(3000)) return;
  var dist = DISTRICTS[state.districtIdx % DISTRICTS.length].name;
  var canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 900;
  var ctx = canvas.getContext('2d');
  var bg = ctx.createLinearGradient(0, 0, 0, 900);
  bg.addColorStop(0, '#ff7e00');
  bg.addColorStop(0.55, '#2b1a0e');
  bg.addColorStop(1, '#140d07');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 720, 900);
  ctx.strokeStyle = '#ffbe0b';
  ctx.lineWidth = 12;
  ctx.strokeRect(24, 24, 672, 852);
  var grade = "APPRENTI GARBA-MAN 🥄";
  if (state.score >= 15000) grade = "PDG NATIONAL DU GARBA 👑";
  else if (state.score >= 7500) grade = "MAÎTRE DU GARBADROME 🔥";
  else if (state.score >= 2500) grade = "CHEF DE YOPOUGON 💪";
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 50px sans-serif';
  ctx.fillText('GARBA RUSH 🇨🇮', 360, 115);
  ctx.font = '26px sans-serif';
  ctx.fillText("Le Garbadrome d'Abidjan", 360, 160);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(grade, 360, 240);
  ctx.fillStyle = '#ffbe0b';
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText(state.score.toLocaleString('fr-FR') + ' FCFA', 360, 355);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('+' + state.runGarbaEarned.toLocaleString('fr-FR') + ' points gagnés', 360, 415);
  ctx.fillStyle = '#fff8f0';
  ctx.font = '28px sans-serif';
  ctx.fillText('👤 Joueur : ' + playerName, 360, 495);
  ctx.fillText('📍 Quartier : ' + dist, 360, 545);
  ctx.fillText('🍽️ Clients : ' + state.totalClientsServed + ' • Combo x' + state.maxCombo, 360, 595);
  ctx.fillStyle = '#ffbe0b';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Peux-tu battre mon record au Garbadrome ?', 360, 745);
  ctx.fillStyle = '#cbb6a2';
  ctx.font = '22px sans-serif';
  ctx.fillText('GarbaCoin ($GARBA) • Abidjan', 360, 795);
  canvas.toBlob(function(blob) {
    if (!blob) {
      showFloatingText('❌ Erreur de génération', '#e63946');
      return;
    }
    var file = new File([blob], 'score-garba-rush.png', { type: 'image/png' });
    var text = '🔥 J\'ai encaissé ' + state.score + ' FCFA (+' + state.runGarbaEarned + ' pts) sur GARBA RUSH à ' + dist + ' ! 🇨🇮🍽️';
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ title: 'Mon score GARBA RUSH', text: text, files: [file] }).catch(function() {});
      return;
    }
    var a = document.createElement('a');
    a.download = 'score-garba-rush.png';
    a.href = URL.createObjectURL(blob);
    a.click();
    showFloatingText('Image téléchargée ! 📸');
  }, 'image/png');
}

/* ===== BOUTIQUE : Rejoindre le canal ===== */
function joinChannelFromStore() {
  if (!clientRateLimit(5000)) return;
  var channelUrl = window.GARBA_CONFIG.TELEGRAM_CHANNEL || 'https://t.me/GarbaCoinChat';
  if (tg && tg.openTelegramLink) {
    tg.openTelegramLink(channelUrl);
  } else {
    window.open(channelUrl, '_blank');
  }
  localStorage.setItem('garba_channel_joined', '1');
  garbaPoints += 200;
  localStorage.setItem('garba_airdrop_points', String(garbaPoints));
  saveProgress();
  refreshWalletUI();
  haptic('success');
  showFloatingText('🎉 +200 pts ! Canal rejoint', '#4ade80');
  setTimeout(function() { showStore(); }, 1000);
}

/* ===== ACHIEVEMENTS ===== */
async function showAchievements() {
  if (!clientRateLimit(1000)) return;
  showScreen('screen-achievements');
  var list = document.getElementById('achievements-list');
  list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Chargement...</div>';
  if (!isSupabaseReady() || !tg || !tg.initData) {
    list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Indisponible.</div>';
    return;
  }
  try {
    var results = await Promise.all([
      supabaseClient.from('achievements_catalog').select('*'),
      supabaseClient.from('player_achievements').select('code').eq('telegram_id', telegramUserIdNum)
    ]);
    var catalog = results[0].data;
    var unlocked = results[1].data;
    var unlockedSet = new Set((unlocked || []).map(function(u) { return u.code; }));
    if (!catalog || !catalog.length) {
      list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Aucun succès configuré.</div>';
      return;
    }
    list.innerHTML = catalog.map(function(a) {
      var isUnlocked = unlockedSet.has(a.code);
      var title = currentLang === 'fr' ? a.title_fr : a.title_en;
      var desc = currentLang === 'fr' ? a.desc_fr : a.desc_en;
      return '<div class="ach-row ' + (isUnlocked ? 'unlocked' : 'locked') + '">' +
        '<div class="ach-icon">' + a.icon + '</div>' +
        '<div class="ach-info"><div class="ach-title">' + escapeHTML(title) + '</div><div class="ach-desc">' + escapeHTML(desc) + '</div></div>' +
        '<div class="ach-reward">' + (isUnlocked ? '✅' : '+' + a.reward_points + ' pts') + '</div>' +
        '</div>';
    }).join('');
  } catch (e) {
    console.error(e);
    list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Erreur de chargement.</div>';
  }
}

/* ===== BOUTIQUE ===== */
var currentShopItems = [];
var currentInventoryCodes = new Set();

async function callShop(op, extra) {
  extra = extra || {};
  var body = Object.assign({ action: 'shop', op: op, initData: tg.initData }, extra);
  var result = await supabaseClient.functions.invoke('submit-score', { body: body });
  if (result.error) throw result.error;
  return result.data;
}

async function showStore() {
  if (!clientRateLimit(1000)) return;
  showScreen('screen-store');
  var list = document.getElementById('store-list');
  var pointsEl = document.getElementById('store-points');
  list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Chargement...</div>';
  if (!isSupabaseReady() || !tg || !tg.initData) {
    list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Indisponible.</div>';
    return;
  }
  try {
    var data = await callShop('list');
    currentShopItems = data.items || [];
    currentInventoryCodes = new Set((data.inventory || []).map(function(i) { return i.item_code; }));
    var totalPoints = data.totalPoints || 0;
    pointsEl.textContent = totalPoints.toLocaleString('fr-FR') + ' pts';

    var channelJoined = localStorage.getItem('garba_channel_joined') === '1';
    var socialActions = '<div style="margin-top:20px; margin-bottom:12px;">' +
      '<h3 style="color:var(--accent-gold); font-size:16px; margin:0 0 12px 0;">🎁 Actions gratuites</h3>' +
      '<div class="store-row">' +
        '<div class="store-icon">📢</div>' +
        '<div class="store-info">' +
          '<div class="store-title">Rejoindre le canal Telegram</div>' +
          '<div class="store-desc">Reste informé des nouveautés et événements</div>' +
        '</div>' +
        (channelJoined
          ? '<button class="store-buy owned" disabled>✅ Rejoint</button>'
          : '<button class="store-buy" onclick="joinChannelFromStore()">+200 pts</button>') +
      '</div></div>';

    if (!currentShopItems.length) {
      list.innerHTML = socialActions + '<div style="text-align:center; padding:20px; color:#d4bfa8;">Boutique vide pour l\'instant.</div>';
      return;
    }

    var shopHTML = currentShopItems.map(function(item) {
      var owned = currentInventoryCodes.has(item.code);
      var canBuy = !owned && totalPoints >= item.price_points;
      var title = currentLang === 'fr' ? item.title_fr : item.title_en;
      var desc = currentLang === 'fr' ? item.desc_fr : item.desc_en;
      return '<div class="store-row">' +
        '<div class="store-icon">' + item.icon + '</div>' +
        '<div class="store-info">' +
          '<div class="store-title">' + escapeHTML(title) + '</div>' +
          '<div class="store-desc">' + escapeHTML(desc) + '</div>' +
        '</div>' +
        (owned
          ? '<button class="store-buy owned" disabled>✅ Possédé</button>'
          : '<button class="store-buy" ' + (canBuy ? '' : 'disabled') + ' onclick="buyStoreItem(\'' + item.code + '\')">' + item.price_points.toLocaleString('fr-FR') + ' pts</button>') +
      '</div>';
    }).join('');

    list.innerHTML = shopHTML + socialActions;
  } catch (e) {
    console.error(e);
    list.innerHTML = '<div style="text-align:center; padding:20px; color:#d4bfa8;">Erreur de chargement.</div>';
  }
}

async function buyStoreItem(code) {
  if (!clientRateLimit(1000)) return;
  try {
    haptic('medium');
    var data = await callShop('buy', { itemCode: code });
    if (data && data.success) {
      showFloatingText('🎉 Achat réussi !', '#4ade80');
      await showStore();
    } else {
      showFloatingText('❌ ' + (data && data.error ? data.error : 'Erreur'), '#e63946');
    }
  } catch (e) {
    console.error(e);
    showFloatingText('❌ Achat impossible', '#e63946');
  }
}

/* ===== TUTORIAL ===== */
var TUTORIAL_STEPS = [
  { icon: '🍛', titleFr: 'Bienvenue au Garbadrome !', titleEn: 'Welcome to the Garbadrome!', textFr: 'Tu es le chef du garba à Abidjan. Sers les clients le plus vite possible pour gagner des FCFA et des points $GARBA.', textEn: 'You are Abidjan\'s garba chef. Serve customers fast to earn FCFA and $GARBA points.' },
  { icon: '🧾', titleFr: 'Lis la commande', titleEn: 'Read the order', textFr: 'Chaque client affiche les ingrédients voulus en haut. Clique sur les bons ingrédients pour remplir son assiette.', textEn: 'Each customer shows the wanted ingredients at the top. Tap the right ingredients to fill their plate.' },
  { icon: '⚡', titleFr: 'Combo & Rush', titleEn: 'Combo & Rush', textFr: 'Enchaîne les clients servis sans erreur pour monter ton combo. À partir de x4, tu passes en Heure de Pointe (x2 FCFA).', textEn: 'Serve customers without mistakes to build your combo. From x4, you enter Rush Hour (x2 FCFA).' },
  { icon: '🪙', titleFr: 'Gagne des $GARBA', titleEn: 'Earn $GARBA', textFr: 'Chaque FCFA gagné te rapporte 0,1 point $GARBA. Utilise-les dans la Boutique pour des bonus et cosmétiques !', textEn: 'Every FCFA earned gives you 0.1 $GARBA point. Spend them in the Store for boosts and cosmetics!' }
];
var tutorialStep = 0;

function maybeShowTutorial() {
  try {
    var doneLocal = localStorage.getItem('garba_tutorial_done') === '1';
    if (doneLocal) return;
    tutorialStep = 0;
    document.getElementById('tutorial-overlay').classList.remove('hidden');
    renderTutorialStep();
  } catch (_) {}
}

function renderTutorialStep() {
  var s = TUTORIAL_STEPS[tutorialStep];
  document.getElementById('tutorial-icon').textContent = s.icon;
  document.getElementById('tutorial-title').textContent = currentLang === 'fr' ? s.titleFr : s.titleEn;
  document.getElementById('tutorial-text').textContent = currentLang === 'fr' ? s.textFr : s.textEn;
  var dots = document.getElementById('tutorial-dots');
  dots.innerHTML = TUTORIAL_STEPS.map(function(_, i) {
    return '<div class="tutorial-dot ' + (i === tutorialStep ? 'active' : '') + '"></div>';
  }).join('');
  document.getElementById('tutorial-next').textContent =
    tutorialStep === TUTORIAL_STEPS.length - 1
      ? (currentLang === 'fr' ? "C'est parti ! 🚀" : "Let's go! 🚀")
      : (currentLang === 'fr' ? 'Suivant →' : 'Next →');
}

function nextTutorialStep() {
  if (!clientRateLimit(300)) return;
  tutorialStep += 1;
  if (tutorialStep >= TUTORIAL_STEPS.length) {
    finishTutorial();
  } else {
    renderTutorialStep();
  }
}

async function finishTutorial() {
  document.getElementById('tutorial-overlay').classList.add('hidden');
  localStorage.setItem('garba_tutorial_done', '1');
  if (!isSupabaseReady() || !tg || !tg.initData) return;
  try {
    var result = await supabaseClient.functions.invoke('submit-score', {
      body: { action: 'tutorial', initData: tg.initData }
    });
    if (!result.error && result.data && result.data.success && !result.data.alreadyDone) {
      garbaPoints += result.data.bonusPoints || 100;
      localStorage.setItem('garba_airdrop_points', String(garbaPoints));
      refreshWalletUI();
      showFloatingText('🎁 +100 pts tutoriel !', '#4ade80');
    }
  } catch (e) {
    console.warn('tutorial sync', e);
  }
}

/* ===== INITIALISATION ===== */
document.addEventListener('DOMContentLoaded', function() {
  var btn = document.getElementById('tutorial-next');
  if (btn) btn.addEventListener('click', nextTutorialStep);
  setTimeout(maybeShowTutorial, 600);
});

document.addEventListener('DOMContentLoaded', function() {
  console.log('🚀 Garba Rush init...');
  if (!tg) {
    document.body.innerHTML = '<h2 style="color:#e63946; text-align:center; padding:40px; font-family:sans-serif;">⚠️ Ouvre ce jeu depuis Telegram (@GarbaRushGame_bot)</h2>';
    return;
  }
  try {
    renderHomePreview();
    renderIngredientsGrid();
    setLang('fr');
    renderCountdown();
    setInterval(renderCountdown, 60000);
    checkEarlyPlayer();
    captureReferral();
    syncReferralRewards();
    refreshWalletUI();
    showScreen('screen-home');
    console.log('✅ Prêt !');
  } catch (e) {
    console.error('💥 Erreur init:', e);
    document.body.innerHTML = '<div style="color:#e63946; text-align:center; padding:40px;"><h3>💥 Erreur</h3><p>' + escapeHTML(e.message) + '</p></div>';
  }
});
