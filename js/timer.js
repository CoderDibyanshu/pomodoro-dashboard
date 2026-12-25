window.PomoTimer = function createTimer({ onTick, onComplete }) {
  let intervalId = null;
  let totalSeconds = 25 * 60;
  let remainingSeconds = totalSeconds;
  let running = false;

  function clear() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function setDuration(minutes) {
    clear();
    running = false;
    totalSeconds = Math.max(60, Math.round(minutes * 60));
    remainingSeconds = totalSeconds;
    onTick({ remainingSeconds, totalSeconds, running });
  }

  function start() {
    if (running) return;
    running = true;
    onTick({ remainingSeconds, totalSeconds, running });
    intervalId = setInterval(() => {
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        remainingSeconds = 0;
        clear();
        running = false;
        onTick({ remainingSeconds, totalSeconds, running });
        onComplete();
        return;
      }
      onTick({ remainingSeconds, totalSeconds, running });
    }, 1000);
  }

  function pause() {
    if (!running) return;
    clear();
    running = false;
    onTick({ remainingSeconds, totalSeconds, running });
  }

  function toggle() {
    if (running) pause();
    else start();
  }

  function reset() {
    clear();
    running = false;
    remainingSeconds = totalSeconds;
    onTick({ remainingSeconds, totalSeconds, running });
  }

  return { setDuration, start, pause, toggle, reset, isRunning: () => running };
};
