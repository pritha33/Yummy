const TAB_ID_KEY = "yummyAuthTabId";
const TOKEN_KEY = "yummyToken";
const USER_KEY = "yummyUser";
let currentTabId;

function getTabId() {
  if (currentTabId) return currentTabId;

  let tabId = sessionStorage.getItem(TAB_ID_KEY);
  const navigationType = globalThis.performance?.getEntriesByType?.("navigation")?.[0]?.type;
  if (tabId && navigationType === "navigate") tabId = null;

  if (!tabId) {
    tabId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(TAB_ID_KEY, tabId);
  }
  currentTabId = tabId;
  return currentTabId;
}

function getScopedKey(key) {
  return `${key}:${getTabId()}`;
}

function migrateLegacyAuth() {
  const tokenKey = getScopedKey(TOKEN_KEY);
  const userKey = getScopedKey(USER_KEY);
  if (localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey)) return;

  const legacyToken = localStorage.getItem(TOKEN_KEY);
  const legacyUser = localStorage.getItem(USER_KEY);
  if (legacyToken && legacyUser) {
    sessionStorage.setItem(tokenKey, legacyToken);
    sessionStorage.setItem(userKey, legacyUser);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

export function getAuthToken() {
  migrateLegacyAuth();
  const key = getScopedKey(TOKEN_KEY);
  return localStorage.getItem(key) || sessionStorage.getItem(key);
}

export function getAuthUser() {
  migrateLegacyAuth();
  const key = getScopedKey(USER_KEY);
  const serializedUser = localStorage.getItem(key) || sessionStorage.getItem(key);
  if (!serializedUser) return null;

  try {
    return JSON.parse(serializedUser);
  } catch {
    return null;
  }
}

export function saveAuth(data, remember = true) {
  const tokenKey = getScopedKey(TOKEN_KEY);
  const userKey = getScopedKey(USER_KEY);
  const storage = remember ? localStorage : sessionStorage;
  const otherStorage = remember ? sessionStorage : localStorage;

  storage.setItem(tokenKey, data.token);
  storage.setItem(userKey, JSON.stringify(data.user));
  otherStorage.removeItem(tokenKey);
  otherStorage.removeItem(userKey);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function updateAuth(data) {
  const tokenKey = getScopedKey(TOKEN_KEY);
  const userKey = getScopedKey(USER_KEY);
  const storage = localStorage.getItem(tokenKey) ? localStorage : sessionStorage;
  storage.setItem(tokenKey, data.token);
  storage.setItem(userKey, JSON.stringify(data.user));
}

export function clearAuth() {
  const tokenKey = getScopedKey(TOKEN_KEY);
  const userKey = getScopedKey(USER_KEY);
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userKey);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
