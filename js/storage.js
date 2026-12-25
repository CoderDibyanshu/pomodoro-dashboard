window.PomoStorage = (function () {
  const KEYS = {
    settings: "pomo_settings_v1",
    tasks: "pomo_tasks_v1",
    sessions: "pomo_sessions_v1",
    theme: "pomo_theme_v1",
  };

  const DEFAULT_SETTINGS = {
    focus: 25,
    shortBreak: 5,
    longBreak: 15,
    autoStart: false,
    sound: true,
    dailyGoal: 4,
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  return {
    getSettings: () => ({ ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) }),
    saveSettings: (s) => write(KEYS.settings, s),
    getTasks: () => read(KEYS.tasks, []),
    saveTasks: (t) => write(KEYS.tasks, t),
    getSessions: () => read(KEYS.sessions, []),
    saveSessions: (s) => write(KEYS.sessions, s),
    getTheme: () => localStorage.getItem(KEYS.theme) || "dark",
    saveTheme: (v) => localStorage.setItem(KEYS.theme, v),
  };
})();
