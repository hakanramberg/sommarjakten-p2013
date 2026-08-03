const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyS04CFxA-98pigIeGQjnTCISZmx_hNFqVfZr_7Du4gc-8p90ROX4BQovyyoyD9qoc/exec";

const DEFAULT_TEAM_GOAL = 20000;
const FETCH_TIMEOUT_MS = 8000;
const STORAGE_KEYS = {
  appConfig: "sommarjaktenP2013.appConfig",
  adminPinHash: "sommarjaktenP2013.adminPinHash",
  cachedLeaderboard: "sommarjaktenP2013.cachedLeaderboard",
  latestSessions: "sommarjaktenP2013.latestSessions",
  lastPlayer: "sommarjaktenP2013.lastPlayer"
};

const DEFAULT_BRAND = {
  appName: "Sommarjakten",
  clubName: "HK Ankaret",
  teamName: "P2013",
  tagline: "TRÄNA • UTVECKLAS • HA KUL",
  primaryColor: "#e30613",
  darkColor: "#9d0010",
  logoUrl: "assets/hk-ankaret-logo.png",
  teamGoal: DEFAULT_TEAM_GOAL
};

const DEFAULT_PLAYERS = [
  "Albin Ericsson",
  "Alexander Leufstedt",
  "Alexander Ramberg",
  "Alvar Wetterstedt",
  "August Flodell",
  "Carl Lundin",
  "Carl Tiensuu",
  "Charlie Lundqvist",
  "Erik Andersson",
  "Erik Sigfrid",
  "Kasper Karlsson",
  "Love Slorafoss",
  "Lowe Segergren",
  "Nils Wångklev Jönsson",
  "Oscar Lind",
  "Oscar Siekermann",
  "Otto Petersson",
  "Pelle Wasseng",
  "Valter Jonasson",
  "Victor Bako",
  "Vidar Haraldsson",
  "Wilhelm Nelson"
];

const DEFAULT_EXERCISES = [
  {
    id: "skater",
    name: "Skridskohopp",
    points: 25,
    category: "Sidled",
    reps: "3 x 8 per sida",
    description: "Hoppa kraftfullt i sidled från ena benet till det andra. Landa mjukt, håll knäet stabilt och hitta balansen innan nästa hopp.",
    bonusTags: ["defense", "jump"]
  },
  {
    id: "line-jumps",
    name: "Linjehopp",
    points: 20,
    category: "Fotarbete",
    reps: "3 x 20 sek",
    description: "Ställ dig vid en linje och hoppa snabbt över den fram och tillbaka. Jobba med lätta fötter och så kort markkontakt som möjligt.",
    bonusTags: ["jump"]
  },
  {
    id: "vertical-jumps",
    name: "Upphopp",
    points: 25,
    category: "Spänst",
    reps: "3 x 6",
    description: "Böj knäna, skjut ifrån explosivt rakt upp och landa kontrollerat. Håll knäna över tårna och spänn bålen.",
    bonusTags: ["jump"]
  },
  {
    id: "defense-steps",
    name: "Försvarssteg",
    points: 20,
    category: "Handboll",
    reps: "4 x 20 sek",
    description: "Stå lågt som i försvar och förflytta dig snabbt i sidled utan att korsa fötterna. Håll armarna aktiva och blicken framåt.",
    bonusTags: ["defense"]
  },
  {
    id: "explosive-starts",
    name: "Explosiva starter",
    points: 20,
    category: "Snabbhet",
    reps: "6 x 10 m",
    description: "Starta från stillastående och accelerera maximalt de första stegen. Vila ordentligt mellan loppen så varje start blir snabb.",
    bonusTags: ["speed"]
  },
  {
    id: "single-leg-jumps",
    name: "Enbenshopp",
    points: 30,
    category: "Balans",
    reps: "3 x 5 per ben",
    description: "Hoppa framåt på ett ben och frys landningen i två sekunder. Byt ben mellan seten och fokusera på stabil fot, knä och höft.",
    bonusTags: ["jump"]
  },
  {
    id: "pushups",
    name: "Armhävningar",
    points: 25,
    category: "Styrka",
    reps: "Minst 20 totalt",
    description: "Gör armhävningar med rak kropp och stark bål. Gå ner kontrollerat, pressa upp kraftfullt och dela upp i set vid behov.",
    bonusTags: ["strength"]
  },
  {
    id: "situps",
    name: "Situps",
    points: 20,
    category: "Bål",
    reps: "Minst 30 totalt",
    description: "Ligg på rygg med böjda knän. Rulla upp med magen, nudda knän eller lår och gå långsamt tillbaka ner.",
    bonusTags: ["strength"]
  },
  {
    id: "running",
    name: "Löpning",
    points: 30,
    category: "Kondition",
    reps: "Minst 15 minuter",
    description: "Spring i ett jämnt tempo där du kan hålla igång hela tiden. Välj gärna intervaller, lugn jogg eller en backig runda.",
    bonusTags: ["speed"]
  }
];

let appConfig = buildDefaultConfig();
let dynamicManifestUrl = "";
let players = [...DEFAULT_PLAYERS];
let exercises = cloneConfigValue(DEFAULT_EXERCISES);

const levels = [
  { name: "Rookie", min: 0, next: 200 },
  { name: "Brons", min: 200, next: 500 },
  { name: "Silver", min: 500, next: 1000 },
  { name: "Guld", min: 1000, next: 2000 },
  { name: "Legend", min: 2000, next: null }
];

const state = {
  adminUnlocked: false,
  exerciseUsage: [],
  exerciseUsageSource: "Lokala pass",
  selectedExercises: new Set(),
  leaderboard: [],
  weeklyLeaderboard: [],
  dataSource: "Lokal data"
};

const el = {};

document.addEventListener("DOMContentLoaded", () => {
  cacheElements();
  loadAppConfig();
  applyBranding();
  populatePlayerSelects();
  renderDailyMission();
  renderExercises();
  wireEvents();
  restoreLastPlayer();
  updateSessionSummary();
  loadLeaderboard();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
});

function buildDefaultConfig() {
  return {
    brand: cloneConfigValue(DEFAULT_BRAND),
    players: [...DEFAULT_PLAYERS],
    exercises: cloneConfigValue(DEFAULT_EXERCISES)
  };
}

function cloneConfigValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadAppConfig() {
  appConfig = mergeConfig(readJson(STORAGE_KEYS.appConfig, null));
  players = normalizePlayers(appConfig.players);
  exercises = normalizeExercises(appConfig.exercises);
  state.selectedExercises = new Set([...state.selectedExercises].filter((id) => exercises.some((exercise) => exercise.id === id)));
}

function mergeConfig(stored) {
  const defaults = buildDefaultConfig();
  if (!stored || typeof stored !== "object") return defaults;
  const storedPlayers = normalizePlayers(stored.players);
  const storedExercises = normalizeExercises(stored.exercises);
  return {
    brand: {
      ...defaults.brand,
      ...(stored.brand && typeof stored.brand === "object" ? stored.brand : {})
    },
    players: storedPlayers.length ? storedPlayers : defaults.players,
    exercises: storedExercises.length ? storedExercises : defaults.exercises
  };
}

function persistAppConfig() {
  players = normalizePlayers(players);
  appConfig.players = [...players];
  appConfig.exercises = cloneConfigValue(exercises);
  localStorage.setItem(STORAGE_KEYS.appConfig, JSON.stringify(appConfig));
}

function applyBranding() {
  const brand = appConfig.brand;
  const root = document.documentElement;
  root.style.setProperty("--ankaret-red", brand.primaryColor);
  root.style.setProperty("--ankaret-dark", brand.darkColor);
  root.style.setProperty("--theme-soft", hexToRgba(brand.primaryColor, 0.1));
  root.style.setProperty("--theme-shadow", hexToRgba(brand.primaryColor, 0.22));

  document.title = `${brand.appName} ${brand.teamName}`.trim();
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute("content", brand.primaryColor);
  const appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appleTitleMeta) appleTitleMeta.setAttribute("content", brand.appName);

  const logoUrl = brand.logoUrl || DEFAULT_BRAND.logoUrl;
  if (el.clubLogo) {
    el.clubLogo.src = logoUrl;
    el.clubLogo.alt = brand.clubName;
  }
  updateBrowserIcons(brand, logoUrl);
  if (el.brandEyebrow) {
    el.brandEyebrow.textContent = `${brand.clubName} ${brand.teamName}`.trim();
    el.brandEyebrow.dataset.tagline = brand.tagline;
  }
  if (el.appTitle) {
    el.appTitle.textContent = brand.appName;
    el.appTitle.dataset.team = brand.teamName;
  }
  renderGoalLabels();
}

function renderGoalLabels() {
  const goal = formatNumber(getTeamGoal());
  if (el.passTeamGoalHeading) el.passTeamGoalHeading.textContent = `${goal} lagpoäng`;
  if (el.leaderboardTeamGoalHeading) el.leaderboardTeamGoalHeading.textContent = `${goal} poäng`;
}

function getTeamGoal() {
  return Number(appConfig.brand.teamGoal) || DEFAULT_TEAM_GOAL;
}

function updateBrowserIcons(brand, logoUrl) {
  const iconHref = resolveAssetUrl(logoUrl);
  const iconType = getIconMimeType(iconHref);

  const favicon = document.getElementById("appIcon") || document.querySelector('link[rel="icon"]');
  if (favicon) {
    favicon.href = iconHref;
    favicon.type = iconType;
  }

  const appleIcon = document.getElementById("appleTouchIcon") || document.querySelector('link[rel="apple-touch-icon"]');
  if (appleIcon) {
    appleIcon.href = iconHref;
  }

  updateDynamicManifest(brand, iconHref, iconType);
}

function updateDynamicManifest(brand, iconHref, iconType) {
  const manifestLink = document.getElementById("appManifest") || document.querySelector('link[rel="manifest"]');
  if (!manifestLink || typeof URL.createObjectURL !== "function") return;
  if (dynamicManifestUrl) URL.revokeObjectURL(dynamicManifestUrl);

  const appName = `${brand.appName} ${brand.teamName}`.trim();
  const manifest = {
    name: appName,
    short_name: brand.appName || "Sommarjakten",
    start_url: "./",
    scope: "./",
    display: "standalone",
    theme_color: brand.primaryColor,
    background_color: "#ffffff",
    icons: [
      { src: iconHref, sizes: "192x192", type: iconType, purpose: "any" },
      { src: iconHref, sizes: "512x512", type: iconType, purpose: "any maskable" }
    ]
  };
  dynamicManifestUrl = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" }));
  manifestLink.href = dynamicManifestUrl;
}

function resolveAssetUrl(value) {
  const url = value || DEFAULT_BRAND.logoUrl;
  if (url.startsWith("data:") || url.startsWith("blob:")) return url;
  try {
    return new URL(url, window.location.href).href;
  } catch (error) {
    return DEFAULT_BRAND.logoUrl;
  }
}

function getIconMimeType(url) {
  const lower = url.toLowerCase();
  if (lower.startsWith("data:")) {
    return lower.slice(5, lower.indexOf(";") > -1 ? lower.indexOf(";") : lower.indexOf(","));
  }
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "image/png";
}

function cacheElements() {
  [
    "activePlayersCount",
    "adminAppName",
    "adminClubName",
    "adminExerciseCategory",
    "adminExerciseDescription",
    "adminExerciseId",
    "adminExerciseList",
    "adminExerciseName",
    "adminExercisePoints",
    "adminExerciseReps",
    "adminPanel",
    "adminPlayerList",
    "adminPlayerName",
    "adminStatus",
    "adminTagline",
    "adminTeamGoal",
    "adminTeamName",
    "adminThemeColor",
    "adminThemeDark",
    "adminLogoFile",
    "adminLogoUrl",
    "adminUnlock",
    "appTitle",
    "brandEyebrow",
    "brandForm",
    "clearExerciseForm",
    "clubLogo",
    "coachRecentSessions",
    "coachTeamScore",
    "dailyMission",
    "exerciseChoiceHeading",
    "exerciseGrid",
    "exerciseForm",
    "exerciseUsageList",
    "exerciseUsageSource",
    "exportCsv",
    "exportConfig",
    "heroTeamScore",
    "importConfigButton",
    "importConfigFile",
    "leaderboardList",
    "leaderboardSource",
    "leaderboardTeamGoalHeading",
    "passMission",
    "passRecentSessions",
    "passTeamGoalHeading",
    "passTeamGoalProgress",
    "passTeamGoalText",
    "passTeamScoreLine",
    "passWeeklySpotlight",
    "profilePlayer",
    "playerRecentSessions",
    "playerForm",
    "playerSummary",
    "quickRegistration",
    "refreshLeaderboard",
    "resetConfig",
    "saveStatus",
    "selectedExerciseCount",
    "sessionBadges",
    "sessionExerciseSummary",
    "sessionForm",
    "sessionNotes",
    "sessionPlayer",
    "sessionBonusSummary",
    "sessionScore",
    "sideBadgeStrip",
    "sideProfileCard",
    "sideTeamGoalProgress",
    "sideTeamGoalText",
    "sideTeamScore",
    "developmentChart",
    "teamGoalProgress",
    "teamGoalText",
    "weeklySpotlight",
    "zeroScorePlayers"
  ].forEach((id) => {
    el[id] = document.getElementById(id);
  });
}

function wireEvents() {
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.view));
  });

  el.sessionForm.addEventListener("submit", saveSession);
  el.refreshLeaderboard.addEventListener("click", loadLeaderboard);
  el.exportCsv.addEventListener("click", exportVisibleCsv);
  el.quickRegistration.addEventListener("click", () => {
    showView("passView");
    el.sessionPlayer.focus();
  });
  el.profilePlayer.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.lastPlayer, el.profilePlayer.value);
    renderPlayerView();
  });
  el.sessionPlayer.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.lastPlayer, el.sessionPlayer.value);
    el.profilePlayer.value = el.sessionPlayer.value;
    renderPlayerView();
  });

  if (el.adminUnlock) el.adminUnlock.addEventListener("click", unlockAdmin);
  if (el.brandForm) el.brandForm.addEventListener("submit", saveBrandSettings);
  if (el.adminLogoFile) el.adminLogoFile.addEventListener("change", handleLogoUpload);
  if (el.playerForm) el.playerForm.addEventListener("submit", addAdminPlayer);
  if (el.exerciseForm) el.exerciseForm.addEventListener("submit", saveAdminExercise);
  if (el.clearExerciseForm) el.clearExerciseForm.addEventListener("click", clearExerciseForm);
  if (el.exportConfig) el.exportConfig.addEventListener("click", exportAppConfig);
  if (el.importConfigButton) el.importConfigButton.addEventListener("click", () => el.importConfigFile.click());
  if (el.importConfigFile) el.importConfigFile.addEventListener("change", importAppConfig);
  if (el.resetConfig) el.resetConfig.addEventListener("click", resetAppConfig);
}

function populatePlayerSelects() {
  [el.sessionPlayer, el.profilePlayer].forEach((select) => {
    const current = select.value;
    select.innerHTML = '<option value="">Välj spelare</option>';
    players.forEach((player) => {
      const option = document.createElement("option");
      option.value = player;
      option.textContent = player;
      select.append(option);
    });
    if (players.includes(current)) select.value = current;
  });
}

function restoreLastPlayer() {
  const lastPlayer = localStorage.getItem(STORAGE_KEYS.lastPlayer);
  if (players.includes(lastPlayer)) {
    el.sessionPlayer.value = lastPlayer;
    el.profilePlayer.value = lastPlayer;
  }
}

function renderDailyMission() {
  const fullPottText = `Kör alla ${exercises.length} övningar för Full pott och ett rejält kliv på topplistan.`;
  const missions = [
    "Välj minst tre övningar och jaga bonusen Bra pass.",
    "Kombinera Skridskohopp och Försvarssteg för att bli Försvarsgeneral.",
    "Satsa på hoppstyrka: två hoppövningar låter dig låsa upp Jump Master.",
    fullPottText,
    "Avsluta med armhävningar och situps för en starkare handbollskropp.",
    "Ta en löprunda på minst 15 minuter och bygg sommarkondition.",
    "Kort och smart slår långt och aldrig: välj en övning och håll rutinen."
  ];
  const seed = new Date().toISOString().slice(0, 10).split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const mission = missions[seed % missions.length];
  if (el.dailyMission) el.dailyMission.textContent = mission;
  if (el.passMission) el.passMission.textContent = mission;
}

function renderExercises() {
  if (el.exerciseChoiceHeading) el.exerciseChoiceHeading.textContent = `Välj 1-${exercises.length} övningar`;
  el.exerciseGrid.innerHTML = "";
  exercises.forEach((exercise) => {
    const button = document.createElement("button");
    button.className = "exercise-card";
    button.type = "button";
    button.dataset.exerciseId = exercise.id;
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
      <div class="exercise-card__header">
        <span class="tag">${exercise.category}</span>
        <span class="exercise-card__points">${exercise.points} p</span>
      </div>
      <div class="exercise-card__body">
        <h3>${exercise.name}</h3>
        <p>${exercise.description}</p>
      </div>
      <div class="exercise-card__meta">
        <span class="exercise-card__target"><strong>Mål:</strong> ${exercise.reps}</span>
      </div>
    `;
    button.addEventListener("click", () => toggleExercise(exercise.id));
    el.exerciseGrid.append(button);
  });
}

function showView(viewId) {
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === viewId);
  });
  document.querySelectorAll(".view").forEach((view) => {
    view.classList.toggle("is-active", view.id === viewId);
  });

  if (viewId === "playerView") renderPlayerView();
  if (viewId === "coachView") renderCoachView();
}

function toggleExercise(exerciseId) {
  if (state.selectedExercises.has(exerciseId)) {
    state.selectedExercises.delete(exerciseId);
  } else {
    state.selectedExercises.add(exerciseId);
  }
  updateSessionSummary();
}

function calculateSession() {
  const selected = exercises.filter((exercise) => state.selectedExercises.has(exercise.id));
  const exercisePoints = selected.reduce((sum, exercise) => sum + exercise.points, 0);
  const defenseCount = selected.filter((exercise) => exercise.bonusTags.includes("defense")).length;
  const jumpCount = selected.filter((exercise) => exercise.bonusTags.includes("jump")).length;
  const badges = [];
  let bonus = 0;

  if (selected.length >= 3) {
    bonus += 10;
    badges.push("Bra pass");
  }
  if (selected.length >= 5) {
    bonus += 20;
    badges.push("Stort pass");
  }
  if (defenseCount >= 2) {
    bonus += 15;
    badges.push("Försvarsgeneral");
  }
  if (jumpCount >= 2) {
    bonus += 15;
    badges.push("Jump Master");
  }
  if (selected.length === exercises.length) {
    bonus += 25;
    badges.push("Full pott");
  }

  return {
    badges,
    bonus,
    exerciseCount: selected.length,
    exercises: selected.map((exercise) => exercise.name),
    score: exercisePoints + bonus
  };
}

function updateSessionSummary() {
  const result = calculateSession();

  document.querySelectorAll(".exercise-card").forEach((card) => {
    const selected = state.selectedExercises.has(card.dataset.exerciseId);
    card.classList.toggle("is-selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  });

  el.selectedExerciseCount.textContent = `${result.exerciseCount} valda`;
  el.sessionScore.textContent = result.score;
  el.sessionExerciseSummary.textContent = result.exerciseCount
    ? `${result.exerciseCount} övningar`
    : "Inga övningar valda";
  el.sessionBonusSummary.textContent = result.badges.length
    ? `Bonus: ${result.badges.join(", ")}`
    : "Bonusbadges visas här.";
  el.sessionBadges.innerHTML = result.badges.length
    ? result.badges.map(renderBadgeChip).join("")
    : '<span class="compact-pill">Inga bonusbadges ännu</span>';
}

async function saveSession(event) {
  event.preventDefault();
  const playerName = el.sessionPlayer.value;
  const notes = el.sessionNotes.value.trim();
  const result = calculateSession();

  if (!playerName) {
    el.saveStatus.textContent = "Välj spelare innan du sparar.";
    el.sessionPlayer.focus();
    return;
  }
  if (result.exerciseCount < 1) {
    el.saveStatus.textContent = "Välj minst en övning.";
    return;
  }

  const estimatedTotal = getPlayerScore(playerName) + result.score;
  const payload = {
    playerName,
    score: result.score,
    exerciseCount: result.exerciseCount,
    exercises: result.exercises,
    badges: uniqueList([...result.badges, ...getMilestoneBadges(estimatedTotal)]),
    notes,
    clientTimestamp: new Date().toISOString()
  };

  setSaving(true);
  saveLocalSession(payload);
  if (state.exerciseUsageSource !== "Google Sheets") {
    state.exerciseUsage = buildExerciseUsageFromSessions(getLocalSessions());
    state.exerciseUsageSource = "Lokal fallback";
  }

  try {
    await fetchWithTimeout(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });
    el.saveStatus.textContent = "Passet är sparat lokalt och skickat till Google Sheets. Topplistan uppdateras när Google Sheets har tagit emot det.";
  } catch (error) {
    el.saveStatus.textContent = "Kunde inte nå Google Sheets. Passet finns sparat lokalt på den här enheten.";
  } finally {
    setSaving(false);
  }

  state.selectedExercises.clear();
  el.sessionNotes.value = "";
  updateSessionSummary();
  burstConfetti();
  renderAllViews();
  loadLeaderboard();
}

function setSaving(isSaving) {
  const button = el.sessionForm.querySelector(".primary-action");
  button.disabled = isSaving;
  button.textContent = isSaving ? "Sparar..." : "Spara pass";
}

function saveLocalSession(session) {
  const sessions = getLocalSessions();
  sessions.unshift(session);
  localStorage.setItem(STORAGE_KEYS.latestSessions, JSON.stringify(sessions.slice(0, 80)));
}

function getLocalSessions() {
  const sessions = readJson(STORAGE_KEYS.latestSessions, []);
  return Array.isArray(sessions) ? sessions : [];
}

async function loadLeaderboard() {
  el.refreshLeaderboard.disabled = true;
  try {
    const response = await fetchWithTimeout(`${APPS_SCRIPT_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data || data.ok !== true || !Array.isArray(data.leaderboard)) {
      throw new Error("Unexpected leaderboard response");
    }

    state.leaderboard = normalizeLeaderboard(data.leaderboard);
    state.weeklyLeaderboard = normalizeLeaderboard(data.weeklyLeaderboard || data.leaderboard);
    const remoteExerciseUsage = getExerciseUsageFromResponse(data);
    state.exerciseUsage = remoteExerciseUsage.length ? remoteExerciseUsage : buildExerciseUsageFromSessions(getLocalSessions());
    state.exerciseUsageSource = remoteExerciseUsage.length ? "Google Sheets" : "Lokal fallback";
    state.dataSource = "Google Sheets";
    localStorage.setItem(STORAGE_KEYS.cachedLeaderboard, JSON.stringify({
      leaderboard: state.leaderboard,
      weeklyLeaderboard: state.weeklyLeaderboard,
      exerciseUsage: state.exerciseUsage,
      exerciseUsageSource: state.exerciseUsageSource,
      savedAt: new Date().toISOString()
    }));
  } catch (error) {
    const fallback = getFallbackLeaderboard();
    state.leaderboard = fallback.leaderboard;
    state.weeklyLeaderboard = fallback.weeklyLeaderboard.length ? fallback.weeklyLeaderboard : fallback.leaderboard;
    state.exerciseUsage = fallback.exerciseUsage;
    state.exerciseUsageSource = fallback.exerciseUsageSource;
    state.dataSource = fallback.source;
  } finally {
    el.refreshLeaderboard.disabled = false;
    renderAllViews();
  }
}

function normalizeLeaderboard(rows) {
  return rows
    .map((row) => ({
      name: String(row.name || "").trim(),
      score: Number(row.score) || 0
    }))
    .filter((row) => players.includes(row.name))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "sv"));
}

function getFallbackLeaderboard() {
  const cached = readJson(STORAGE_KEYS.cachedLeaderboard, null);
  if (cached && Array.isArray(cached.leaderboard) && cached.leaderboard.length) {
    const cachedExerciseUsage = normalizeExerciseUsage(cached.exerciseUsage || []);
    const localExerciseUsage = buildExerciseUsageFromSessions(getLocalSessions());
    return {
      leaderboard: normalizeLeaderboard(cached.leaderboard),
      weeklyLeaderboard: normalizeLeaderboard(cached.weeklyLeaderboard || cached.leaderboard),
      exerciseUsage: cachedExerciseUsage.length ? cachedExerciseUsage : localExerciseUsage,
      exerciseUsageSource: cachedExerciseUsage.length ? (cached.exerciseUsageSource || "Senast sparad lokal data") : "Lokala pass",
      source: "Senast sparad lokal data"
    };
  }

  const fromSessions = buildLeaderboardFromSessions(getLocalSessions());
  const localExerciseUsage = buildExerciseUsageFromSessions(getLocalSessions());
  return {
    leaderboard: fromSessions,
    weeklyLeaderboard: fromSessions,
    exerciseUsage: localExerciseUsage,
    exerciseUsageSource: "Lokala pass",
    source: "Lokala pass"
  };
}

function buildLeaderboardFromSessions(sessions) {
  const totals = new Map(players.map((player) => [player, 0]));
  sessions.forEach((session) => {
    if (totals.has(session.playerName)) {
      totals.set(session.playerName, totals.get(session.playerName) + (Number(session.score) || 0));
    }
  });
  return [...totals.entries()]
    .filter(([, score]) => score > 0)
    .map(([name, score]) => ({ name, score }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "sv"));
}

function renderAllViews() {
  renderPassDashboard();
  renderLeaderboardView();
  renderPlayerView();
  renderCoachView();
}

function renderPassDashboard() {
  const teamScore = getTeamScore();
  const teamGoal = getTeamGoal();
  const progress = Math.min(100, Math.round((teamScore / teamGoal) * 100));
  const weeklyWinner = state.weeklyLeaderboard[0] || state.leaderboard[0];

  if (el.passTeamGoalText) el.passTeamGoalText.textContent = `${progress}%`;
  if (el.passTeamGoalProgress) el.passTeamGoalProgress.style.width = `${progress}%`;
  if (el.passTeamScoreLine) {
    el.passTeamScoreLine.innerHTML = `<strong>${formatNumber(teamScore)}</strong> / ${formatNumber(teamGoal)} poäng`;
  }
  if (el.sideTeamScore) el.sideTeamScore.textContent = `${formatNumber(teamScore)} / ${formatNumber(teamGoal)} poäng`;
  if (el.sideTeamGoalText) el.sideTeamGoalText.textContent = `${progress}%`;
  if (el.sideTeamGoalProgress) el.sideTeamGoalProgress.style.width = `${progress}%`;

  if (el.passWeeklySpotlight) {
    el.passWeeklySpotlight.innerHTML = weeklyWinner
      ? `
        <div class="weekly-card__inner">
          <div class="avatar-bubble">${getInitials(weeklyWinner.name)}</div>
          <div>
            <p class="section-kicker">Veckans spelare</p>
            <h2>${weeklyWinner.name}</h2>
            <p>${weeklyWinner.score} poäng den här veckan</p>
          </div>
          <div class="rank-medal">1</div>
        </div>
      `
      : `
        <div class="weekly-card__inner">
          <div class="avatar-bubble">HK</div>
          <div>
            <p class="section-kicker">Veckans spelare</p>
            <h2>Första passet väntar</h2>
            <p>Registrera ett pass och ta ledningen.</p>
          </div>
          <div class="rank-medal">1</div>
        </div>
      `;
  }

  if (el.passRecentSessions) {
    el.passRecentSessions.innerHTML = renderSessionRows(getLocalSessions().slice(0, 3));
  }
}

function renderLeaderboardView() {
  const teamScore = getTeamScore();
  const teamGoal = getTeamGoal();
  const progress = Math.min(100, Math.round((teamScore / teamGoal) * 100));
  const weeklyWinner = state.weeklyLeaderboard[0] || state.leaderboard[0];

  el.heroTeamScore.textContent = formatNumber(teamScore);
  el.teamGoalText.textContent = `${progress}%`;
  el.teamGoalProgress.style.width = `${progress}%`;
  el.leaderboardSource.textContent = state.dataSource;

  el.weeklySpotlight.innerHTML = weeklyWinner
    ? `<div><p class="section-kicker">Veckans spelare</p><strong>${weeklyWinner.name}</strong><p class="row-subtitle">${getLevel(weeklyWinner.score).name}</p></div><span>${weeklyWinner.score} p</span>`
    : '<div><p class="section-kicker">Veckans spelare</p><strong>Ingen poäng ännu</strong><p class="row-subtitle">Första passet tar ledningen.</p></div><span>0 p</span>';

  el.leaderboardList.innerHTML = state.leaderboard.length
    ? state.leaderboard.map((row, index) => `
      <div class="leaderboard-row">
        <span class="rank ${index < 3 ? "is-top" : ""}">${index + 1}</span>
        <div>
          <div class="row-title">${row.name}</div>
          <p class="row-subtitle">${getLevel(row.score).name}</p>
        </div>
        <div class="row-points">${row.score} p</div>
      </div>
    `).join("")
    : '<p class="empty-state">Ingen registrerad poäng ännu.</p>';
}

function renderPlayerView() {
  const selectedPlayer = el.profilePlayer.value || el.sessionPlayer.value || players[0];
  el.profilePlayer.value = selectedPlayer;
  const score = getPlayerScore(selectedPlayer);
  const level = getLevel(score);
  const nextText = level.next
    ? `${Math.max(0, level.next - score)} p till ${getLevel(level.next).name}`
    : "Maxnivå uppnådd";
  const progress = getLevelProgress(score, level);
  const badges = getPlayerBadges(selectedPlayer, score);

  el.playerSummary.innerHTML = `
    <div class="player-score">
      <div>
        <strong>${score}</strong>
        <span>totalpoäng</span>
      </div>
      <div class="level-chip">${level.name}</div>
    </div>
    <div>
      <div class="progress-track" aria-label="Progress till nästa nivå">
        <span style="width:${progress}%"></span>
      </div>
      <p class="row-subtitle">${nextText}</p>
    </div>
    <div class="badge-strip">
      ${badges.length ? badges.map(renderBadgeChip).join("") : '<span class="compact-pill">Inga badges ännu</span>'}
    </div>
  `;

  const sessions = getLocalSessions().filter((session) => session.playerName === selectedPlayer).slice(0, 5);
  el.playerRecentSessions.innerHTML = renderSessionRows(sessions);

  renderSideProfile(selectedPlayer, score, level, progress, badges);
}

function renderSideProfile(playerName, score, level, progress, badges) {
  const sessions = getLocalSessions().filter((session) => session.playerName === playerName);
  const passCount = sessions.length;
  const minutesPerPass = passCount ? 30 : 0;
  const streak = getLocalStreak(sessions);

  if (el.sideProfileCard) {
    el.sideProfileCard.innerHTML = `
      <div class="profile-card__top">
        <div class="avatar-bubble">${getInitials(playerName)}</div>
        <div>
          <h2>${playerName}</h2>
          <p class="row-subtitle">${level.name} · ${level.next ? `${score} / ${level.next} XP` : `${score} XP`}</p>
          <div class="progress-track" aria-label="Profilprogress">
            <span style="width:${progress}%"></span>
          </div>
        </div>
        <div class="level-badge">${level.name === "Legend" ? "L" : Math.max(1, levels.findIndex((item) => item.name === level.name) + 1)}</div>
      </div>
      <div class="profile-stats">
        <div class="profile-stat"><strong>${passCount}</strong><span>Pass</span></div>
        <div class="profile-stat"><strong>${formatNumber(score)}</strong><span>Poäng</span></div>
        <div class="profile-stat"><strong>${minutesPerPass}</strong><span>Min/pass</span></div>
        <div class="profile-stat"><strong>${streak}</strong><span>Streak</span></div>
      </div>
    `;
  }

  if (el.sideBadgeStrip) {
    const badgeCatalog = ["Jump Master", "Speedster", "Full pott", "Försvarsgeneral", "Summer Hero", "Legend"];
    el.sideBadgeStrip.innerHTML = badgeCatalog.map((badge, index) => renderShieldBadge(badge, badges.includes(badge), index)).join("");
  }

  if (el.developmentChart) {
    el.developmentChart.innerHTML = renderDevelopmentChart(playerName);
  }
}

function renderCoachView() {
  const teamScore = getTeamScore();
  const playersWithScore = new Set(state.leaderboard.filter((row) => row.score > 0).map((row) => row.name));
  const zeroScore = players.filter((player) => !playersWithScore.has(player));

  el.activePlayersCount.textContent = playersWithScore.size;
  el.coachTeamScore.textContent = formatNumber(teamScore);
  el.zeroScorePlayers.innerHTML = zeroScore.length
    ? zeroScore.map((player) => `<span class="compact-pill">${player}</span>`).join("")
    : '<p class="empty-state">Alla spelare har registrerad poäng.</p>';
  el.coachRecentSessions.innerHTML = renderSessionRows(getLocalSessions().slice(0, 8));
  if (el.exerciseUsageSource) el.exerciseUsageSource.textContent = state.exerciseUsageSource;
  if (el.exerciseUsageList) el.exerciseUsageList.innerHTML = renderExerciseUsage();
  renderAdminPanel();
}

function renderExerciseUsage() {
  const usage = state.exerciseUsage.length ? state.exerciseUsage : buildExerciseUsageFromSessions(getLocalSessions());
  if (!usage.length) {
    return '<p class="empty-state">Ingen övningsstatistik ännu.</p>';
  }
  const max = Math.max(...usage.map((item) => item.count), 1);
  return usage.map((item) => `
    <div class="usage-row">
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <span>${item.count} gånger</span>
      </div>
      <div class="usage-track" aria-label="${escapeHtml(item.name)} använd ${item.count} gånger">
        <span style="width:${Math.round((item.count / max) * 100)}%"></span>
      </div>
    </div>
  `).join("");
}

function getExerciseUsageFromResponse(data) {
  const usageRows = data.exerciseUsage || data.exerciseStats || data.exerciseLeaderboard;
  const normalizedUsage = normalizeExerciseUsage(usageRows);
  if (normalizedUsage.length) return normalizedUsage;

  const sessionRows = data.sessions || data.recentSessions || data.entries || data.registrations;
  return Array.isArray(sessionRows) ? buildExerciseUsageFromSessions(sessionRows) : [];
}

function normalizeExerciseUsage(rows) {
  if (!rows) return [];
  if (!Array.isArray(rows) && typeof rows === "object") {
    return mergeExerciseUsage(Object.entries(rows).map(([name, count]) => ({ name, count })));
  }
  if (!Array.isArray(rows)) return [];
  return mergeExerciseUsage(rows.map((row) => ({
    name: String(row.name || row.exercise || row.exerciseName || "").trim(),
    count: Number(row.count ?? row.uses ?? row.times ?? row.total) || 0
  })));
}

function buildExerciseUsageFromSessions(sessions) {
  const counts = new Map(exercises.map((exercise) => [exercise.name, 0]));
  sessions.forEach((session) => {
    getSessionExerciseNames(session).forEach((exerciseName) => {
      counts.set(exerciseName, (counts.get(exerciseName) || 0) + 1);
    });
  });
  return sortExerciseUsage([...counts.entries()].map(([name, count]) => ({ name, count })));
}

function mergeExerciseUsage(rows) {
  const counts = new Map(exercises.map((exercise) => [exercise.name, 0]));
  rows.forEach((row) => {
    if (!row.name) return;
    counts.set(row.name, (counts.get(row.name) || 0) + row.count);
  });
  return sortExerciseUsage([...counts.entries()].map(([name, count]) => ({ name, count })));
}

function sortExerciseUsage(rows) {
  return rows
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "sv"));
}

function getSessionExerciseNames(session) {
  const value = session.exercises ?? session.exerciseNames ?? session.exerciseList ?? session.exercise;
  if (Array.isArray(value)) return value.map((name) => String(name || "").trim()).filter(Boolean);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map((name) => String(name || "").trim()).filter(Boolean);
    } catch (error) {
      // Plain text from a sheet cell, such as "Löpning, Situps" or "Löpning + Situps".
    }
    return trimmed.split(/\s*(?:,|\+|\|)\s*/).map((name) => name.trim()).filter(Boolean);
  }
  return [];
}

async function unlockAdmin() {
  const existingHash = localStorage.getItem(STORAGE_KEYS.adminPinHash);
  if (!existingHash) {
    const pin = window.prompt("Skapa en admin-PIN för den här enheten:");
    if (!pin || pin.length < 4) {
      setAdminStatus("PIN behöver vara minst 4 tecken.");
      return;
    }
    const confirmPin = window.prompt("Upprepa admin-PIN:");
    if (pin !== confirmPin) {
      setAdminStatus("PIN matchade inte. Försök igen.");
      return;
    }
    localStorage.setItem(STORAGE_KEYS.adminPinHash, await hashPin(pin));
    state.adminUnlocked = true;
    setAdminStatus("Admin är upplåst på den här enheten.");
    renderAdminPanel();
    return;
  }

  const pin = window.prompt("Ange admin-PIN:");
  if (!pin) return;
  if (await hashPin(pin) === existingHash) {
    state.adminUnlocked = true;
    setAdminStatus("Admin är upplåst på den här enheten.");
  } else {
    setAdminStatus("Fel PIN.");
  }
  renderAdminPanel();
}

function renderAdminPanel() {
  if (!el.adminPanel) return;
  el.adminPanel.hidden = !state.adminUnlocked;
  if (el.adminUnlock) el.adminUnlock.textContent = state.adminUnlocked ? "Upplåst" : "Lås upp";
  if (!state.adminUnlocked) return;
  fillAdminForms();
  renderAdminPlayerList();
  renderAdminExerciseList();
}

function fillAdminForms() {
  const brand = appConfig.brand;
  setValue(el.adminClubName, brand.clubName);
  setValue(el.adminTeamName, brand.teamName);
  setValue(el.adminAppName, brand.appName);
  setValue(el.adminTagline, brand.tagline);
  setValue(el.adminThemeColor, brand.primaryColor);
  setValue(el.adminThemeDark, brand.darkColor);
  setValue(el.adminTeamGoal, brand.teamGoal);
  setValue(el.adminLogoUrl, brand.logoUrl);
}

function saveBrandSettings(event) {
  event.preventDefault();
  appConfig.brand = {
    appName: getInputValue(el.adminAppName) || DEFAULT_BRAND.appName,
    clubName: getInputValue(el.adminClubName) || DEFAULT_BRAND.clubName,
    teamName: getInputValue(el.adminTeamName) || DEFAULT_BRAND.teamName,
    tagline: getInputValue(el.adminTagline) || DEFAULT_BRAND.tagline,
    primaryColor: normalizeHexColor(getInputValue(el.adminThemeColor), DEFAULT_BRAND.primaryColor),
    darkColor: normalizeHexColor(getInputValue(el.adminThemeDark), DEFAULT_BRAND.darkColor),
    logoUrl: getInputValue(el.adminLogoUrl) || DEFAULT_BRAND.logoUrl,
    teamGoal: Math.max(1000, Number(el.adminTeamGoal.value) || DEFAULT_TEAM_GOAL)
  };
  persistAppConfig();
  applyBranding();
  renderAllViews();
  setAdminStatus("Site-valen är sparade lokalt.");
}

function handleLogoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    setValue(el.adminLogoUrl, String(reader.result || ""));
    setAdminStatus("Loggan är inläst. Klicka på Spara site för att använda den.");
  });
  reader.readAsDataURL(file);
}

function addAdminPlayer(event) {
  event.preventDefault();
  const playerName = getInputValue(el.adminPlayerName);
  if (!playerName) return;
  if (!players.includes(playerName)) {
    players = normalizePlayers([...players, playerName]);
    persistAppConfig();
    refreshConfigDrivenUi();
    setAdminStatus(`${playerName} är tillagd.`);
  }
  el.adminPlayerName.value = "";
}

function renderAdminPlayerList() {
  if (!el.adminPlayerList) return;
  el.adminPlayerList.innerHTML = players.map((player) => `
    <div class="admin-list-row">
      <span>${escapeHtml(player)}</span>
      <button class="small-action" type="button" data-remove-player="${escapeHtml(player)}">Ta bort</button>
    </div>
  `).join("");
  el.adminPlayerList.querySelectorAll("[data-remove-player]").forEach((button) => {
    button.addEventListener("click", () => removeAdminPlayer(button.dataset.removePlayer));
  });
}

function removeAdminPlayer(playerName) {
  if (!window.confirm(`Ta bort ${playerName} från spelarlistan?`)) return;
  players = players.filter((player) => player !== playerName);
  if (el.sessionPlayer.value === playerName) el.sessionPlayer.value = "";
  if (el.profilePlayer.value === playerName) el.profilePlayer.value = "";
  persistAppConfig();
  refreshConfigDrivenUi();
  setAdminStatus(`${playerName} är borttagen lokalt.`);
}

function saveAdminExercise(event) {
  event.preventDefault();
  const name = getInputValue(el.adminExerciseName);
  if (!name) {
    setAdminStatus("Övningen behöver ett namn.");
    return;
  }
  const existingId = getInputValue(el.adminExerciseId);
  const exercise = {
    id: existingId || uniqueExerciseId(name),
    name,
    points: Math.max(1, Number(el.adminExercisePoints.value) || 10),
    category: getInputValue(el.adminExerciseCategory) || "Träning",
    reps: getInputValue(el.adminExerciseReps) || "Valfritt upplägg",
    description: getInputValue(el.adminExerciseDescription) || "Beskriv övningen i adminläget.",
    bonusTags: getSelectedBonusTags()
  };

  const index = exercises.findIndex((item) => item.id === exercise.id);
  if (index >= 0) {
    exercises[index] = exercise;
  } else {
    exercises.push(exercise);
  }
  persistAppConfig();
  clearExerciseForm();
  refreshConfigDrivenUi();
  setAdminStatus(`${exercise.name} är sparad.`);
}

function renderAdminExerciseList() {
  if (!el.adminExerciseList) return;
  el.adminExerciseList.innerHTML = exercises.map((exercise) => `
    <div class="admin-list-row admin-list-row--stacked">
      <div>
        <strong>${escapeHtml(exercise.name)}</strong>
        <span>${escapeHtml(exercise.category)} · ${exercise.points} p · ${escapeHtml(exercise.reps)}</span>
      </div>
      <div class="admin-actions">
        <button class="small-action" type="button" data-edit-exercise="${exercise.id}">Ändra</button>
        <button class="small-action" type="button" data-remove-exercise="${exercise.id}">Ta bort</button>
      </div>
    </div>
  `).join("");
  el.adminExerciseList.querySelectorAll("[data-edit-exercise]").forEach((button) => {
    button.addEventListener("click", () => editAdminExercise(button.dataset.editExercise));
  });
  el.adminExerciseList.querySelectorAll("[data-remove-exercise]").forEach((button) => {
    button.addEventListener("click", () => removeAdminExercise(button.dataset.removeExercise));
  });
}

function editAdminExercise(exerciseId) {
  const exercise = exercises.find((item) => item.id === exerciseId);
  if (!exercise) return;
  setValue(el.adminExerciseId, exercise.id);
  setValue(el.adminExerciseName, exercise.name);
  setValue(el.adminExerciseCategory, exercise.category);
  setValue(el.adminExercisePoints, exercise.points);
  setValue(el.adminExerciseReps, exercise.reps);
  setValue(el.adminExerciseDescription, exercise.description);
  document.querySelectorAll('[name="bonusTag"]').forEach((input) => {
    input.checked = exercise.bonusTags.includes(input.value);
  });
  el.adminExerciseName.focus();
}

function removeAdminExercise(exerciseId) {
  const exercise = exercises.find((item) => item.id === exerciseId);
  if (!exercise || !window.confirm(`Ta bort övningen ${exercise.name}?`)) return;
  exercises = exercises.filter((item) => item.id !== exerciseId);
  state.selectedExercises.delete(exerciseId);
  persistAppConfig();
  refreshConfigDrivenUi();
  setAdminStatus(`${exercise.name} är borttagen lokalt.`);
}

function clearExerciseForm() {
  el.exerciseForm.reset();
  el.adminExerciseId.value = "";
}

function exportAppConfig() {
  persistAppConfig();
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    config: appConfig
  };
  downloadText(
    `${getConfigSlug()}-sommarjakten-config.json`,
    JSON.stringify(payload, null, 2),
    "application/json;charset=utf-8"
  );
  setAdminStatus("Konfigurationen är exporterad.");
}

function importAppConfig(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      appConfig = mergeConfig(parsed.config || parsed);
      players = normalizePlayers(appConfig.players);
      exercises = normalizeExercises(appConfig.exercises);
      persistAppConfig();
      refreshConfigDrivenUi();
      setAdminStatus("Konfigurationen är importerad.");
    } catch (error) {
      setAdminStatus("Kunde inte läsa JSON-filen.");
    } finally {
      el.importConfigFile.value = "";
    }
  });
  reader.readAsText(file);
}

function resetAppConfig() {
  if (!window.confirm("Återställ klubb, spelare och övningar till standard?")) return;
  localStorage.removeItem(STORAGE_KEYS.appConfig);
  loadAppConfig();
  refreshConfigDrivenUi();
  setAdminStatus("Standardkonfigurationen är återställd.");
}

function refreshConfigDrivenUi() {
  applyBranding();
  populatePlayerSelects();
  restoreLastPlayer();
  renderDailyMission();
  renderExercises();
  updateSessionSummary();
  renderAllViews();
}

function renderSessionRows(sessions) {
  if (!sessions.length) {
    return '<p class="empty-state">Inga lokala pass på den här enheten.</p>';
  }
  return sessions.map((session) => `
    <div class="session-row">
      <div>
        <div class="row-title">${escapeHtml(session.playerName)}</div>
        <p class="row-subtitle">${formatDate(session.clientTimestamp)} · ${Number(session.exerciseCount) || normalizeSessionExercises(session).length} övningar · ${normalizeSessionExercises(session).map(escapeHtml).join(", ")}</p>
        ${session.notes ? `<p class="row-subtitle">${escapeHtml(session.notes)}</p>` : ""}
      </div>
      <div class="row-points">${session.score} p</div>
    </div>
  `).join("");
}

function getTeamScore() {
  return state.leaderboard.reduce((sum, row) => sum + row.score, 0);
}

function getPlayerScore(playerName) {
  const row = state.leaderboard.find((entry) => entry.name === playerName);
  return row ? row.score : 0;
}

function getLevel(score) {
  return [...levels].reverse().find((level) => score >= level.min) || levels[0];
}

function getLevelProgress(score, level) {
  if (!level.next) return 100;
  const span = level.next - level.min;
  return Math.max(0, Math.min(100, Math.round(((score - level.min) / span) * 100)));
}

function getMilestoneBadges(score) {
  const badges = [];
  if (score >= 100) badges.push("Speedster");
  if (score >= 250) badges.push("Jump Master");
  if (score >= 500) badges.push("Summer Hero");
  if (score >= 1000) badges.push("Legend");
  return badges;
}

function getPlayerBadges(playerName, score) {
  const localBadges = getLocalSessions()
    .filter((session) => session.playerName === playerName)
    .flatMap((session) => session.badges || []);
  return uniqueList([...getMilestoneBadges(score), ...localBadges])
    .filter((badge) => ["Speedster", "Jump Master", "Summer Hero", "Legend", "Försvarsgeneral", "Full pott", "Bra pass", "Stort pass"].includes(badge));
}

function getInitials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getBadgeColor(badge, index) {
  const colors = {
    "Jump Master": "#6d35d8",
    Speedster: "#0573d8",
    "Försvarsgeneral": "#0b7b2a",
    "Full pott": "#f25216",
    "Summer Hero": "#7b818a",
    Legend: "#151515",
    "Bra pass": appConfig.brand.primaryColor,
    "Stort pass": "#f7b731"
  };
  return colors[badge] || ["#6d35d8", "#0573d8", "#f25216", "#0b7b2a", "#7b818a"][index % 5];
}

function renderBadgeChip(badge, index = 0) {
  return `
    <span class="badge badge--${getBadgeKey(badge)}" style="--badge-color:${getBadgeColor(badge, index)}">
      <span class="badge__icon">${getBadgeIcon(badge)}</span>
      <span>${badge}</span>
    </span>
  `;
}

function renderShieldBadge(badge, isUnlocked, index) {
  return `
    <div class="shield-badge ${isUnlocked ? "" : "is-locked"}">
      <span class="shield shield--${getBadgeKey(badge)}" style="--shield-color:${getBadgeColor(badge, index)}">
        ${getBadgeIcon(badge)}
      </span>
      <span>${badge}</span>
    </div>
  `;
}

function getBadgeKey(badge) {
  return String(badge)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getBadgeIcon(badge) {
  if (badge === "Speedster") {
    return svgIcon('<path d="M13 2 4 14h7l-1 8 10-13h-7l1-7Z"></path>');
  }
  if (badge === "Försvarsgeneral") {
    return svgIcon('<path d="M12 3 5 6v5c0 4.5 2.7 7.5 7 9.5 4.3-2 7-5 7-9.5V6l-7-3Z"></path><path d="M9 12h6M12 9v6"></path>');
  }
  if (badge === "Full pott") {
    return svgIcon('<path d="M12 3 5 6v5c0 4.5 2.7 7.5 7 9.5 4.3-2 7-5 7-9.5V6l-7-3Z"></path><path d="m8.5 12.5 2.2 2.2 4.8-5.4"></path>');
  }
  if (badge === "Legend") {
    return svgIcon('<path d="m12 3 2.6 5.3 5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.9L12 3Z"></path>');
  }
  if (badge === "Summer Hero") {
    return svgIcon('<circle cx="12" cy="12" r="4"></circle><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"></path>');
  }
  if (badge === "Stort pass") {
    return svgIcon('<path d="M12 3c2.8 2.5 4.2 4.9 4.2 7.3A4.2 4.2 0 0 1 12 14.5a4.2 4.2 0 0 1-4.2-4.2C7.8 7.9 9.2 5.5 12 3Z"></path><path d="M7 18h10M9 21h6"></path>');
  }
  if (badge === "Bra pass") {
    return svgIcon('<circle cx="12" cy="12" r="8"></circle><path d="m8.5 12.5 2.2 2.2 4.8-5.4"></path>');
  }
  return svgIcon('<path d="M5 12h14M13 6l6 6-6 6"></path>');
}

function svgIcon(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
}

function getLocalStreak(sessions) {
  if (!sessions.length) return 0;
  const days = new Set(sessions
    .filter((session) => session.clientTimestamp)
    .map((session) => getIsoDateKey(session.clientTimestamp))
    .filter(Boolean));
  if (!days.size) return 0;
  let streak = 0;
  const cursor = new Date();

  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function renderDevelopmentChart(playerName) {
  const days = [];
  const now = new Date();
  const lineColor = appConfig.brand.primaryColor;
  const sessions = getLocalSessions().filter((session) => session.playerName === playerName);

  for (let index = 6; index >= 0; index -= 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - index);
    const key = date.toISOString().slice(0, 10);
    const score = sessions
      .filter((session) => getIsoDateKey(session.clientTimestamp) === key)
      .reduce((sum, session) => sum + (Number(session.score) || 0), 0);
    days.push({
      label: new Intl.DateTimeFormat("sv-SE", { weekday: "short" }).format(date),
      score
    });
  }

  const maxScore = Math.max(100, ...days.map((day) => day.score));
  const points = days.map((day, index) => {
    const x = 16 + index * 46;
    const y = 118 - (day.score / maxScore) * 92;
    return `${x},${y}`;
  }).join(" ");

  return `
    <svg viewBox="0 0 310 150" role="img" aria-label="Poäng senaste veckan">
      <g stroke="#e8e8ec" stroke-width="1">
        <line x1="16" y1="26" x2="292" y2="26"></line>
        <line x1="16" y1="72" x2="292" y2="72"></line>
        <line x1="16" y1="118" x2="292" y2="118"></line>
      </g>
      <polyline points="${points}" fill="none" stroke="${lineColor}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></polyline>
      ${days.map((day, index) => {
        const x = 16 + index * 46;
        const y = 118 - (day.score / maxScore) * 92;
        return `<circle cx="${x}" cy="${y}" r="5" fill="${lineColor}"></circle><text x="${x}" y="144" text-anchor="middle" font-size="11" fill="#676a72">${day.label}</text>`;
      }).join("")}
    </svg>
  `;
}

function burstConfetti() {
  const layer = document.getElementById("confettiLayer");
  const colors = [appConfig.brand.primaryColor, "#ffffff", "#f7b731", "#151515"];
  layer.innerHTML = "";

  for (let i = 0; i < 34; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 130}px`);
    piece.style.animationDelay = `${Math.random() * 140}ms`;
    layer.append(piece);
  }

  window.setTimeout(() => {
    layer.innerHTML = "";
  }, 1200);
}

function exportVisibleCsv() {
  const rows = [
    ["Sektion", "Namn", "Poang", "Detalj"],
    ...state.leaderboard.map((row) => ["Total topplista", row.name, row.score, getLevel(row.score).name]),
    ...players
      .filter((player) => getPlayerScore(player) === 0)
      .map((player) => ["Utan poäng", player, 0, ""]),
    ...getLocalSessions().slice(0, 20).map((session) => [
      "Lokalt pass",
      session.playerName,
      session.score,
      `${formatDate(session.clientTimestamp)} | ${session.exercises.join(" + ")}`
    ])
  ];
  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sommarjakten-p2013-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function normalizePlayers(value) {
  if (!Array.isArray(value)) return [];
  return uniqueList(value
    .map((player) => String(player || "").trim())
    .filter(Boolean))
    .sort((a, b) => a.localeCompare(b, "sv", { sensitivity: "base" }));
}

function normalizeExercises(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((exercise) => ({
      id: String(exercise.id || uniqueExerciseId(exercise.name || "övning")).trim(),
      name: String(exercise.name || "").trim(),
      points: Math.max(1, Number(exercise.points) || 10),
      category: String(exercise.category || "Träning").trim(),
      reps: String(exercise.reps || "Valfritt upplägg").trim(),
      description: String(exercise.description || "Beskriv övningen i adminläget.").trim(),
      bonusTags: Array.isArray(exercise.bonusTags) ? exercise.bonusTags.filter(Boolean) : []
    }))
    .filter((exercise) => exercise.name);
}

function normalizeSessionExercises(session) {
  return Array.isArray(session.exercises) ? session.exercises : [];
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getIsoDateKey(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function setAdminStatus(message) {
  if (el.adminStatus) el.adminStatus.textContent = message;
}

async function hashPin(pin) {
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(`sommarjakten-admin:${pin}`);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  return btoa(unescape(encodeURIComponent(`sommarjakten-admin:${pin}`)));
}

function setValue(input, value) {
  if (input) input.value = value ?? "";
}

function getInputValue(input) {
  return input ? input.value.trim() : "";
}

function getSelectedBonusTags() {
  return [...document.querySelectorAll('[name="bonusTag"]:checked')].map((input) => input.value);
}

function uniqueExerciseId(name) {
  const base = slugify(name) || `exercise-${Date.now()}`;
  let candidate = base;
  let suffix = 2;
  while (exercises.some((exercise) => exercise.id === candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeHexColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function hexToRgba(hex, alpha) {
  const safeHex = normalizeHexColor(hex, DEFAULT_BRAND.primaryColor);
  const value = safeHex.slice(1);
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function getConfigSlug() {
  return slugify(`${appConfig.brand.clubName}-${appConfig.brand.teamName}`) || "sommarjakten";
}

function downloadText(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => {
    window.clearTimeout(timeout);
  });
}

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function uniqueList(values) {
  return [...new Set(values.filter(Boolean))];
}

function formatNumber(number) {
  return new Intl.NumberFormat("sv-SE").format(number);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}
