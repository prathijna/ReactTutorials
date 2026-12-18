(function () {
  'use strict';
  const api = window.InterviewPrep;
  const $ = id => document.getElementById(id);
  const key = 'frontend-interview-prep:v1';
  let progress = {};
  try {
    const stored = localStorage.getItem(key);
    progress = api.sanitizeProgress(stored ? JSON.parse(stored) : {});
  } catch {
    $('storage-status').textContent = 'Saved progress could not be read. This session still works; use Export to keep a copy.';
  }
  let deck = [];
  let index = 0;
  let mockMode = false;
  let mockRatings = {};
  let seconds = 3600;
  let deadline = 0;
  let interval = null;

  function save() {
    try { localStorage.setItem(key, JSON.stringify(progress)); }
    catch { $('storage-status').textContent = 'Storage is unavailable. Progress is kept for this session only; export to save it.'; }
  }

  function updateMetrics() {
    const summary = api.summarize(progress);
    $('total').textContent = summary.total;
    $('reviewed').textContent = summary.reviewed;
    $('confident').textContent = summary.confident;
    $('needs-work').textContent = summary.total - summary.confident;
  }

  function criteria() {
    return { topic: $('topic').value, priority: $('priority').value, scope: $('scope').value, query: $('search').value };
  }

  function render(focus = false) {
    const card = deck[index];
    $('card').hidden = !card;
    $('empty').hidden = Boolean(card);
    $('previous').disabled = !card || index === 0;
    $('next').disabled = !card || (!mockMode && index === deck.length - 1);
    $('next').textContent = mockMode && index === deck.length - 1 ? 'Finish mock' : 'Next question →';
    $('mock').textContent = mockMode ? 'Exit mock' : 'Start 10-question mock';
    $('position').textContent = card
      ? `${mockMode ? 'Mock' : 'Review'} · Question ${index + 1} of ${deck.length}${mockMode ? ' · answer out loud before revealing' : ''}`
      : '0 matching questions';
    $('answer-panel').hidden = true;
    $('reveal').setAttribute('aria-expanded', 'false');
    $('reveal').textContent = 'Reveal answer';
    if (!card) return;
    $('question').textContent = card.question;
    $('card-priority').textContent = card.priority;
    $('card-topic').textContent = card.topic;
    $('card-rating').textContent = progress[card.id] ? `Last self-rating: ${progress[card.id].rating}` : 'Not reviewed';
    $('answer').textContent = card.answer;
    $('follow-up').textContent = card.followUp;
    if (focus) $('question').focus();
  }

  function rebuild() {
    mockMode = false;
    deck = api.selectCards(criteria(), progress);
    index = 0;
    $('feedback').textContent = '';
    render();
  }

  for (const topic of [...new Set(api.cards.map(card => card.topic))]) {
    const option = document.createElement('option');
    option.value = topic;
    option.textContent = topic;
    $('topic').append(option);
  }
  for (const id of ['topic', 'priority', 'scope']) $(id).addEventListener('change', rebuild);
  $('search').addEventListener('input', rebuild);
  $('reveal').addEventListener('click', () => {
    const showing = $('answer-panel').hidden;
    $('answer-panel').hidden = !showing;
    $('reveal').setAttribute('aria-expanded', String(showing));
    $('reveal').textContent = showing ? 'Hide answer' : 'Reveal answer';
  });

  document.querySelectorAll('[data-rating]').forEach(button => button.addEventListener('click', () => {
    const card = deck[index];
    if (!card || $('answer-panel').hidden) return;
    const rating = button.dataset.rating;
    progress[card.id] = { rating, reviewedAt: Date.now() };
    if (mockMode) mockRatings[card.id] = rating;
    save();
    updateMetrics();
    $('card-rating').textContent = `Last self-rating: ${rating}`;
    $('feedback').textContent = `Recorded: ${rating}. Continue when ready. The current deck stays fixed until you change filters or start another mock.`;
  }));

  $('previous').addEventListener('click', () => {
    if (index > 0) { index--; $('feedback').textContent = ''; render(true); }
  });
  $('next').addEventListener('click', () => {
    if (mockMode && index === deck.length - 1) {
      const rated = Object.keys(mockRatings).length;
      const confident = Object.values(mockRatings).filter(value => value === 'confident').length;
      const size = deck.length;
      rebuild();
      $('feedback').textContent = `Mock complete: ${rated}/${size} rated, ${confident} self-rated independent, ${size - rated} unrated. Self-ratings are not an accuracy score; verify with a human mock interviewer. The timer continues independently.`;
      $('feedback').scrollIntoView({ block: 'nearest' });
    } else if (index < deck.length - 1) {
      index++;
      $('feedback').textContent = '';
      render(true);
    }
  });

  $('mock').addEventListener('click', () => {
    if (mockMode) { rebuild(); return; }
    const candidates = api.selectCards(criteria(), progress);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    if (!candidates.length) {
      $('feedback').textContent = 'No questions match. Broaden your filters before starting a mock.';
      return;
    }
    deck = candidates.slice(0, 10);
    index = 0;
    mockMode = true;
    mockRatings = {};
    $('feedback').textContent = 'Mock uses the current filters. Rate after revealing each answer; unrated questions remain explicitly unrated.';
    render(true);
  });

  function drawClock() {
    $('clock').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function pause() {
    if (interval !== null) seconds = api.remainingSeconds(deadline);
    clearInterval(interval);
    interval = null;
    $('start-timer').textContent = seconds === 0 ? 'Restart timer' : 'Resume timer';
    drawClock();
  }

  function resetTimer() {
    pause();
    seconds = Number($('duration').value) * 60;
    $('start-timer').textContent = 'Start timer';
    $('timer-status').textContent = 'Timer reset. It runs independently of question mode.';
    drawClock();
  }

  $('start-timer').addEventListener('click', () => {
    if (interval !== null) {
      pause();
      $('timer-status').textContent = 'Timer paused.';
      return;
    }
    if (seconds === 0) seconds = Number($('duration').value) * 60;
    deadline = Date.now() + seconds * 1000;
    $('start-timer').textContent = 'Pause timer';
    $('timer-status').textContent = 'Timer running. Stop coding when it reaches zero, then review your gaps.';
    interval = setInterval(() => {
      seconds = api.remainingSeconds(deadline);
      drawClock();
      if (seconds === 0) {
        pause();
        $('timer-status').textContent = 'Time is up. Stop, demonstrate the working core, and record what remains.';
      }
    }, 250);
  });
  $('reset-timer').addEventListener('click', resetTimer);
  $('duration').addEventListener('change', resetTimer);
  window.addEventListener('pagehide', () => {
    if (interval !== null) {
      pause();
      $('timer-status').textContent = 'Timer paused while leaving this page. Resume when ready.';
    }
  });

  $('export').addEventListener('click', () => {
    const summary = api.summarize(progress);
    const blob = new Blob([JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), summary, progress }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'frontend-prep-progress.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('feedback').textContent = 'Progress export requested. The JSON contains self-ratings and timestamps, not an interview qualification score.';
  });

  $('clear').addEventListener('click', () => {
    if (!window.confirm('Clear all saved self-ratings in this browser? Export first if you want to keep a copy.')) return;
    progress = {};
    save();
    updateMetrics();
    rebuild();
    $('feedback').textContent = 'Saved self-ratings cleared.';
  });

  updateMetrics();
  rebuild();
  drawClock();
})();