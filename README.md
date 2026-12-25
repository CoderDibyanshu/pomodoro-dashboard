# pomodoro-dashboard

A responsive, zero-dependency Pomodoro focus timer and analytics dashboard.

## Features
- Focus, Short Break, and Long Break modes with customizable durations
- Animated SVG circular progress ring with dynamic tab title timer
- Web Audio API synthesized chime notification (no external audio files)
- Task queue tracking completed Pomodoros per task
- Daily progress cards and 7-day focus minutes bar chart
- Persistent `localStorage` storage and JSON export
- Dark and light themes
- Keyboard shortcuts: `Space` (Start/Pause), `R` (Reset), `1`/`2`/`3` (switch modes)

## Run Locally
Open `index.html` in any browser, or run:
```bash
python3 -m http.server 8002
```
