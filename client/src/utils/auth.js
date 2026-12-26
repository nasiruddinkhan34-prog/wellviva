const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export function getSession() {
  const token = sessionStorage.getItem("token");
  const rawUser = sessionStorage.getItem("user");
  const lastActivity = Number(sessionStorage.getItem("lastActivity") || 0);
  const expiresAt = Number(sessionStorage.getItem("expiresAt") || 0);

  if (!token || !rawUser) return null;

  const now = Date.now();
  if ((expiresAt && now > expiresAt) || (lastActivity && now - lastActivity > TWO_HOURS_MS)) {
    clearSession();
    return null;
  }

  sessionStorage.setItem("lastActivity", String(now));
  try {
    return { token, user: JSON.parse(rawUser) };
  } catch {
    clearSession();
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
  sessionStorage.removeItem("expiresAt");
  sessionStorage.removeItem("lastActivity");
}