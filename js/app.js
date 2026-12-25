(function () {
  const S = window.PomoStorage;
  const CIRC = 2 * Math.PI * 106;

  let settings = S.getSettings();
  let tasks = S.getTasks();
  let sessions = S.getSessions();
  let mode = "focus";
  let activeTaskId = tasks.find((t) => !t.done)?.id || null;

  const ringEl = document.getElementById("ring-progress");
  const clockEl = document.getElementById("clock");
  const toggleBtn = document.getElementById("btn-toggle");
  const activeLabel = document.getElementById("active-task-label");
  ringEl.style.strokeDasharray = String(CIRC);

  if (S.getTheme() === "light") document.body.classList.add("light");

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function dayKey(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function updateRing({ remainingSeconds, totalSeconds, running }) {
    clockEl.textContent = fmtTime(remainingSeconds);
    document.title = `${fmtTime(remainingSeconds)} — Pomodoro`;
    const frac = totalSeconds > 0 ? remainingSeconds / totalSeconds : 1;
    ringEl.style.strokeDashoffset = String(CIRC * (1 - frac));
    toggleBtn.textContent = running ? "Pause" : "Start";
  }

  function switchMode(nextMode, autoStart = false) {
    mode = nextMode;
    document.querySelectorAll(".tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === mode);
    });
    const mins = mode === "focus" ? settings.focus : mode === "shortBreak" ? settings.shortBreak : settings.longBreak;
    timer.setDuration(mins);
    if (autoStart) timer.start();
  }

  function onSessionComplete() {
    if (settings.sound) window.PomoAudio.playChime();
    if (mode === "focus") {
      sessions.push({
        date: dayKey(0),
        minutes: settings.focus,
        taskId: activeTaskId,
        completedAt: new Date().toISOString(),
      });
      S.saveSessions(sessions);
      const t = tasks.find((x) => x.id === activeTaskId);
      if (t) {
        t.pomos = (t.pomos || 0) + 1;
        S.saveTasks(tasks);
      }
      renderStats();
      renderTasks();
      const todayCount = sessions.filter((s) => s.date === dayKey(0)).length;
      const next = todayCount % 4 === 0 ? "longBreak" : "shortBreak";
      switchMode(next, settings.autoStart);
    } else {
      switchMode("focus", settings.autoStart);
    }
  }

  const timer = window.PomoTimer({ onTick: updateRing, onComplete: onSessionComplete });

  function renderStats() {
    const today = dayKey(0);
    const todaySessions = sessions.filter((s) => s.date === today);
    const todayMins = todaySessions.reduce((sum, s) => sum + s.minutes, 0);
    const totalMins = sessions.reduce((sum, s) => sum + s.minutes, 0);

    document.getElementById("stats-summary").innerHTML = `
      <div class="mini-stat"><span>Today</span><strong>${todaySessions.length}/${settings.dailyGoal}</strong></div>
      <div class="mini-stat"><span>Today (min)</span><strong>${todayMins}</strong></div>
      <div class="mini-stat"><span>All-time (min)</span><strong>${totalMins}</strong></div>
    `;

    const chart = document.getElementById("week-chart");
    chart.innerHTML = "";
    const days = [];
    for (let i = -6; i <= 0; i++) {
      const k = dayKey(i);
      const mins = sessions.filter((s) => s.date === k).reduce((sum, s) => sum + s.minutes, 0);
      const label = new Date(k + "T12:00:00").toLocaleDateString("en-US", { weekday: "short" });
      days.push({ label, mins, k });
    }
    const maxMins = Math.max(25, ...days.map((d) => d.mins));
    days.forEach((d) => {
      const col = document.createElement("div");
      col.className = "bar-col";
      col.title = `${d.k}: ${d.mins} min`;
      const bar = document.createElement("div");
      bar.className = "bar";
      bar.style.height = `${Math.round((d.mins / maxMins) * 76) + 4}px`;
      const lbl = document.createElement("span");
      lbl.textContent = d.label;
      col.appendChild(bar);
      col.appendChild(lbl);
      chart.appendChild(col);
    });
  }

  function renderTasks() {
    const list = document.getElementById("task-list");
    const active = tasks.find((t) => t.id === activeTaskId);
    activeLabel.textContent = active ? active.title : "No task selected";
    list.innerHTML = "";
    tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item" + (task.id === activeTaskId ? " active" : "") + (task.done ? " done" : "");

      const left = document.createElement("div");
      left.className = "task-left";
      left.addEventListener("click", () => {
        activeTaskId = task.id;
        renderTasks();
      });

      const title = document.createElement("span");
      title.className = "task-title";
      title.textContent = `${task.title} (${task.pomos || 0})`;
      left.appendChild(title);

      const actions = document.createElement("div");
      actions.className = "task-actions";
      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.textContent = task.done ? "Undo" : "Done";
      doneBtn.addEventListener("click", () => {
        task.done = !task.done;
        S.saveTasks(tasks);
        renderTasks();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "×";
      delBtn.addEventListener("click", () => {
        tasks = tasks.filter((t) => t.id !== task.id);
        if (activeTaskId === task.id) activeTaskId = tasks[0]?.id || null;
        S.saveTasks(tasks);
        renderTasks();
      });

      actions.appendChild(doneBtn);
      actions.appendChild(delBtn);
      li.appendChild(left);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  function syncSettingsInputs() {
    document.getElementById("set-focus").value = settings.focus;
    document.getElementById("set-short").value = settings.shortBreak;
    document.getElementById("set-long").value = settings.longBreak;
    document.getElementById("set-sound").checked = settings.sound;
    document.getElementById("set-auto").checked = settings.autoStart;
  }

  ["set-focus", "set-short", "set-long", "set-sound", "set-auto"].forEach((id) => {
    document.getElementById(id).addEventListener("change", () => {
      settings.focus = Math.max(1, Number(document.getElementById("set-focus").value) || 25);
      settings.shortBreak = Math.max(1, Number(document.getElementById("set-short").value) || 5);
      settings.longBreak = Math.max(1, Number(document.getElementById("set-long").value) || 15);
      settings.sound = document.getElementById("set-sound").checked;
      settings.autoStart = document.getElementById("set-auto").checked;
      S.saveSettings(settings);
      if (!timer.isRunning()) switchMode(mode, false);
    });
  });

  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => switchMode(btn.dataset.mode, false));
  });

  toggleBtn.addEventListener("click", () => timer.toggle());
  document.getElementById("btn-reset").addEventListener("click", () => timer.reset());
  document.getElementById("btn-skip").addEventListener("click", () => onSessionComplete());

  document.getElementById("task-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("task-input");
    const title = input.value.trim();
    if (!title) return;
    const task = { id: String(Date.now()), title, pomos: 0, done: false };
    tasks.push(task);
    if (!activeTaskId) activeTaskId = task.id;
    input.value = "";
    S.saveTasks(tasks);
    renderTasks();
  });

  document.getElementById("btn-theme").addEventListener("click", () => {
    document.body.classList.toggle("light");
    S.saveTheme(document.body.classList.contains("light") ? "light" : "dark");
  });

  document.getElementById("btn-export").addEventListener("click", () => {
    const payload = { settings, tasks, sessions };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pomodoro-data.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space") { e.preventDefault(); timer.toggle(); }
    if (e.code === "KeyR") timer.reset();
    if (e.key === "1") switchMode("focus", false);
    if (e.key === "2") switchMode("shortBreak", false);
    if (e.key === "3") switchMode("longBreak", false);
  });

  syncSettingsInputs();
  renderTasks();
  renderStats();
  switchMode("focus", false);
})();
