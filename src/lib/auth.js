const USERS_KEY = "taskmasters-users";
const SESSION_KEY = "taskmasters-session";
const DATA_KEY = "taskmasters-data";

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

export function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSession() {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    return getUsers().find((u) => u.id === id) || null;
  } catch {
    return null;
  }
}

export function setSession(id) {
  localStorage.setItem(SESSION_KEY, id);
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function getData() {
  try {
    const d = JSON.parse(localStorage.getItem(DATA_KEY));
    return {
      classes: d?.classes || [],
      assignments: d?.assignments || [],
    };
  } catch {
    return { classes: [], assignments: [] };
  }
}

export function saveData(data) {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

export function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatSchedule(c) {
  const days = (c.days || []).join(", ");
  if (!c.start) return days || "No schedule";
  return `${days} · ${formatTime(c.start)} – ${formatTime(c.end)}`;
}