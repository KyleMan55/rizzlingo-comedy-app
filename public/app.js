const app = document.getElementById('app');
const homeTemplate = document.getElementById('home-template');
const practiceTemplate = document.getElementById('practice-template');
const lessonTemplate = document.getElementById('lesson-template');
const modelPill = document.getElementById('modelPill');

const state = {
  lessons: [],
  currentRoundId: null,
  currentRound: null,
  lives: 3,
  currentExplanation: null,
  completedLessons: new Set(),
  aiEnabled: false,
  adsenseClientId: '',
  adsenseSlotId: '',
  difficulty: 'easy',
  roundMode: 'hybrid'
};

const exampleMap = {
  setup_punchline: '“I joined a gym, but mostly as a witness.”',
  rule_of_three: '“I like three things: coffee, silence, and not being perceived.”',
  misdirection: '“I thought I was late, but it turns out I was just emotionally early.”',
  tags: '“That is a bad sign. Really bad. Like, sell-the-house bad.”',
  callbacks: '“Same energy as that first line — I am still recovering.”',
  observational_specificity: '“The coffee shop has the kind of lighting that makes every bad decision feel cinematic.”',
  act_outs: '“He looked at the fridge like it owed him money.”',
  persona: '“I am not dramatic; I am just very committed to the bit.”',
  premise_selection: '“The weirdest part is how normal everyone acts about it.”',
  yes_and: '“Yes, and now we both have to deal with the consequences.”',
  strong_offers: '“What if we pretend this was all your idea and I just showed up?”',
  platform: '“Okay, we are in a mall parking lot at 11:40 p.m., got it.”',
  heightening: '“Fine, but now the lie has a manager.”',
  game_of_scene: '“Every time you say ‘quick question,’ I lose ten years.”',
  justification: '“That actually tracks for him, unfortunately.”',
  emotional_commitment: '“No, because this is devastating and I need everyone to know.”',
  status: '“You can tell he is the intern because he apologized to a chair.”',
  object_work: '“I opened the invisible drawer and immediately regretted it.”',
  editing: '“And scene. That one should not be allowed to continue.”',
  absurdism: '“I am pretty sure the moon is just doing freelancing now.”',
  wordplay: '“I tried to write a pun, but it was too meta-phorical.”'
};

const useCaseMap = {
  setup_punchline: 'Best for short jokes and clean stage bits.',
  rule_of_three: 'Best for list jokes and escalation.',
  misdirection: 'Best when the audience thinks they know where it is going.',
  tags: 'Best for adding extra laughs after the main punch.',
  callbacks: 'Best for tying a set together.',
  observational_specificity: 'Best for grounded stand-up details.',
  act_outs: 'Best for physical emphasis and performance.',
  persona: 'Best for making a set sound like one comic voice.',
  premise_selection: 'Best for choosing the right angle before writing.',
  yes_and: 'Best for accepting and advancing a scene.',
  strong_offers: 'Best for giving a scene partner a useful gift.',
  platform: 'Best for getting the scene grounded fast.',
  heightening: 'Best for raising stakes without resetting.',
  game_of_scene: 'Best for finding the repeating funny pattern.',
  justification: 'Best for making weird choices feel real.',
  emotional_commitment: 'Best for selling absurd scenes honestly.',
  status: 'Best for power dynamics and relationship comedy.',
  object_work: 'Best for physical realism in improv.',
  editing: 'Best for ending the scene at the right time.',
  absurdism: 'Best for short surreal bits.',
  wordplay: 'Best for compact language-based jokes.'
};

async function loadConfig() {
  const res = await fetch('/api/config');
  const data = await res.json();
  state.aiEnabled = !!data.aiEnabled;
  state.adsenseClientId = data.adsenseClientId || '';
  state.adsenseSlotId = data.adsenseSlotId || '';
  state.difficulty = data.defaultDifficulty || 'easy';
  state.roundMode = data.defaultMode || 'hybrid';
  modelPill.textContent = state.aiEnabled ? `AI: ${data.model || 'GPT-5 mini'}` : 'AI: offline';
}

async function loadLessons() {
  const res = await fetch('/api/lessons');
  const data = await res.json();
  state.lessons = data.lessons || [];
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function exampleForLesson(id) {
  return exampleMap[id] || 'Try a short, specific line with a clear comic turn.';
}

function drawLives(container) {
  container.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const span = document.createElement('span');
    span.className = `heart ${i < state.lives ? '' : 'off'}`;
    container.appendChild(span);
  }
}

function roundLabel(roundType) {
  const labels = {
    improv: 'Improv scene',
    standup: 'Stand-up bit',
    one_liner: 'One-liner challenge'
  };
  return labels[roundType] || 'Comedy prompt';
}

function renderLessonDetail(lesson) {
  app.innerHTML = '';
  const node = lessonTemplate.content.cloneNode(true);
  node.getElementById('backBtn').addEventListener('click', () => renderHome());
  node.getElementById('lessonTitle').textContent = lesson.title;
  node.getElementById('lessonFormula').textContent = lesson.formula;
  node.getElementById('lessonExplanation').textContent = lesson.explanation;
  node.getElementById('lessonSource').textContent = `Source basis: ${lesson.sourceBasis}`;
  node.getElementById('lessonExample').textContent = exampleForLesson(lesson.id);
  node.getElementById('lessonUseCase').textContent = useCaseMap[lesson.id] || 'General comedy use.';
  app.appendChild(node);
}

function renderHomeError(message) {
  const error = document.getElementById('systemError');
  if (!error) return;
  if (message) {
    error.textContent = message;
    error.classList.remove('hidden');
  } else {
    error.textContent = '';
    error.classList.add('hidden');
  }
}

function renderHome() {
  app.innerHTML = '';
  const node = homeTemplate.content.cloneNode(true);
  const grid = node.getElementById('lessonGrid');
  const beginBtn = node.getElementById('beginBtn');
  const difficultySelect = node.getElementById('difficultySelect');
  const errorBox = node.getElementById('systemError');

  difficultySelect.value = state.difficulty;

  difficultySelect.addEventListener('change', (e) => {
    state.difficulty = e.target.value;
  });

  beginBtn.addEventListener('click', () => startPractice());

  if (!state.aiEnabled) {
    errorBox.textContent = 'AI is offline right now. Add OPENAI_API_KEY to enable rounds.';
    errorBox.classList.remove('hidden');
    beginBtn.disabled = true;
  }

  grid.innerHTML = '';
  state.lessons.forEach((lesson) => {
    const div = document.createElement('div');
    div.className = 'lesson-tile card';
    div.innerHTML = `
      <div class="eyebrow">${lesson.category}</div>
      <h3>${lesson.title}</h3>
      <p>${lesson.formula}</p>
      <p>${lesson.explanation}</p>
    `;
    div.addEventListener('click', () => renderLessonDetail(lesson));
    grid.appendChild(div);
  });

  app.appendChild(node);
}

function renderAdUnit(host) {
  if (!host) return;
  host.innerHTML = '';

  if (!state.adsenseClientId || !state.adsenseSlotId || !state.aiEnabled) {
    const fallback = document.createElement('div');
    fallback.className = 'ad-placeholder';
    fallback.textContent = 'Configure AdSense IDs to show an ad here.';
    host.appendChild(fallback);
    return;
  }

  const scriptExists = Array.from(document.scripts).some((s) =>
    s.src && s.src.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js')
  );

  if (!scriptExists) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(state.adsenseClientId)}`;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }

  const ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';
  ins.setAttribute('data-ad-client', state.adsenseClientId);
  ins.setAttribute('data-ad-slot', state.adsenseSlotId);
  ins.setAttribute('data-ad-format', 'auto');
  ins.setAttribute('data-full-width-responsive', 'true');

  host.appendChild(ins);

  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.push({});
}

async function startPractice() {
  if (!state.aiEnabled) {
    renderHomeError('AI is offline right now. Add OPENAI_API_KEY to enable rounds.');
    return;
  }

  const res = await fetch('/api/new-round', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: state.roundMode,
      difficulty: state.difficulty
    })
  });

  if (!res.ok) {
    renderHomeError('Could not start a round right now.');
    return;
  }

  const data = await res.json();
  state.currentRoundId = data.roundId;
  state.currentRound = data;
  renderPractice();
}

function renderPractice() {
  app.innerHTML = '';
  const node = practiceTemplate.content.cloneNode(true);

  const livesEl = node.getElementById('lives');
  const progressText = node.getElementById('progressText');
  const roundTypeLabel = node.getElementById('roundTypeLabel');
  const scenarioText = node.getElementById('scenarioText');
  const scenarioContext = node.getElementById('scenarioContext');
  const constraintList = node.getElementById('constraintList');
  const replyInput = node.getElementById('replyInput');
  const submitBtn = node.getElementById('submitBtn');
  const skipBtn = node.getElementById('skipBtn');
  const feedbackCard = node.getElementById('feedbackCard');
  const resultTitle = node.getElementById('resultTitle');
  const scoreBadge = node.getElementById('scoreBadge');
  const resultBody = node.getElementById('resultBody');
  const benchGrid = node.getElementById('benchGrid');
  const continueBtn = node.getElementById('continueBtn');
  const explainBtn = node.getElementById('explainBtn');
  const explainModal = node.getElementById('explainModal');
  const closeExplainBtn = node.getElementById('closeExplainBtn');
  const explainLessons = node.getElementById('explainLessons');
  const explainBenchGrid = node.getElementById('explainBenchGrid');
  const homeBtn = node.getElementById('homeBtn');
  const adBreak = node.getElementById('adBreak');
  const adUnitHost = node.getElementById('adUnitHost');
  const adNote = node.getElementById('adNote');

  drawLives(livesEl);
  progressText.textContent = 'Practice round';
  roundTypeLabel.textContent = roundLabel(state.currentRound?.round_type);

  scenarioText.textContent = state.currentRound?.prompt || 'Loading...';
  scenarioContext.textContent = state.currentRound?.context || 'The AI chooses a comedy technique behind the scenes.';

  const constraints = Array.isArray(state.currentRound?.tech_constraints) ? state.currentRound.tech_constraints : [];
  if (constraints.length) {
    constraintList.classList.remove('hidden');
    constraintList.innerHTML = `
      <div class="eyebrow">Easy-mode technique constraints</div>
      <ul>${constraints.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    `;
  } else {
    constraintList.classList.add('hidden');
  }

  homeBtn.addEventListener('click', () => renderHome());

  const submitRound = async () => {
    const reply = replyInput.value.trim();
    if (!reply) return;
    submitBtn.disabled = true;
    skipBtn.disabled = true;

    const res = await fetch('/api/judge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roundId: state.currentRoundId, reply })
    });

    if (!res.ok) {
      resultTitle.textContent = 'AI unavailable';
      scoreBadge.textContent = '—';
      resultBody.textContent = 'The judge is offline right now.';
      feedbackCard.classList.remove('hidden');
      continueBtn.textContent = 'Back to Home';
      continueBtn.onclick = () => renderHome();
      return;
    }

    const result = await res.json();
    state.currentExplanation = result;

    feedbackCard.classList.remove('hidden');
    resultTitle.textContent = result.pass ? 'Nice — you passed' : 'Not enough yet';
    scoreBadge.textContent = `${Number(result.score ?? 0).toFixed(1)}/10`;
    resultBody.textContent = result.explanation || '';

    benchGrid.innerHTML = `
      <div class="mini-card"><span class="tag">Weak</span><p>${escapeHtml(result.benchmarks?.weak || '')}</p></div>
      <div class="mini-card"><span class="tag">Average</span><p>${escapeHtml(result.benchmarks?.average || '')}</p></div>
      <div class="mini-card"><span class="tag">Elite</span><p>${escapeHtml(result.benchmarks?.elite || '')}</p></div>
    `;

    explainLessons.innerHTML = `
      <div class="mini-card">
        <span class="tag">Lessons used</span>
        <p>${(result.selectedLessons || []).map(escapeHtml).join(', ')}</p>
      </div>
      <div class="mini-card">
        <span class="tag">Better reply</span>
        <p>${escapeHtml(result.betterReply || '')}</p>
      </div>
    `;
    explainBenchGrid.innerHTML = `
      <div class="mini-card"><span class="tag">Weak</span><p>${escapeHtml(result.benchmarks?.weak || '')}</p></div>
      <div class="mini-card"><span class="tag">Average</span><p>${escapeHtml(result.benchmarks?.average || '')}</p></div>
      <div class="mini-card"><span class="tag">Elite</span><p>${escapeHtml(result.benchmarks?.elite || '')}</p></div>
    `;

    if (!result.pass) {
      state.lives = Math.max(0, state.lives - 1);
      drawLives(livesEl);
      explainBtn.classList.remove('hidden');
      continueBtn.textContent = state.lives === 0 ? 'Back to Home' : 'Continue';
    } else {
      explainBtn.classList.add('hidden');
      continueBtn.textContent = 'Continue';
    }

    adBreak.classList.remove('hidden');
    if (state.aiEnabled) {
      renderAdUnit(adUnitHost);
      adNote.textContent = state.adsenseClientId && state.adsenseSlotId
        ? 'Sponsored break.'
        : 'Configure AdSense IDs to activate this ad slot.';
    }

    explainBtn.onclick = () => explainModal.classList.remove('hidden');
    closeExplainBtn.onclick = () => explainModal.classList.add('hidden');

    continueBtn.onclick = async () => {
      if (state.lives === 0) {
        state.lives = 3;
        renderHome();
        return;
      }
      await startPractice();
    };
  };

  submitBtn.addEventListener('click', submitRound);
  skipBtn.addEventListener('click', () => {
    replyInput.value = '';
    replyInput.focus();
  });

  replyInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      submitRound();
    }
  });

  app.appendChild(node);
  replyInput.focus();
}

(async function init() {
  await loadConfig();
  await loadLessons();
  renderHome();
})();