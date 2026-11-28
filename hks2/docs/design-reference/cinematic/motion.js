const experiment = document.querySelector('#experiment');
const choices = document.querySelector('#choices');
const radios = Array.from(choices.querySelectorAll('input'));
const steps = Array.from(document.querySelectorAll('.steps li'));
const motionControl = document.querySelector('#motion-toggle');
const action = document.querySelector('#action');
const actionLabel = action.querySelector('span');
const replay = document.querySelector('#replay');
const reset = document.querySelector('#reset');
const trace = document.querySelector('#trace');
const guessLabel = document.querySelector('#guess-label');
const result = document.querySelector('#result');
const writing = document.querySelector('#writing');
const question = document.querySelector('#question');
const paper = document.querySelector('#paper');
const paperText = document.querySelector('#paper-text');
const saved = document.querySelector('#saved');
const announcer = document.querySelector('#announcer');
const timeA = document.querySelector('#time-a');
const timeB = document.querySelector('#time-b');
const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const latencyA = 80;
const latencyB = 25;
const slowdown = 16;
const anticipation = 130;
const guessNames = { A: 'A 先到', B: 'B 先到', unsure: '我还拿不准' };
let guess = '';
let reduceOnPage = false;
let finishB;
let finishA;

function changePhase(phase) {
  experiment.dataset.phase = phase;
  const step = phase === 'guess' ? 0 : phase === 'running' || phase === 'revealed' ? 1 : 2;
  steps.forEach((item, index) => {
    if (index === step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  choices.hidden = phase !== 'guess';
  trace.hidden = !guess || phase === 'guess';
  result.hidden = phase !== 'revealed';
  writing.hidden = phase !== 'write';
  paper.hidden = phase !== 'write' && phase !== 'saved';
  saved.hidden = phase !== 'saved';
  replay.hidden = phase !== 'revealed';
  reset.hidden = phase === 'guess' || phase === 'running';
  action.hidden = phase === 'saved';
  action.disabled = phase === 'running' || (phase === 'guess' && !guess) || (phase === 'write' && !question.value.trim());
  actionLabel.textContent = {
    guess: '翻开结果', running: '正在赛跑…', revealed: '写下第一问', write: '写进手记', saved: '写进手记'
  }[phase];
}

function syncMotion() {
  const reduced = systemMotion.matches || reduceOnPage;
  document.documentElement.dataset.reduce = String(reduced);
  motionControl.setAttribute('aria-pressed', String(reduced));
  motionControl.disabled = systemMotion.matches;
  if (reduced && experiment.dataset.phase === 'running') showResult();
}

function showResult() {
  clearTimeout(finishB);
  clearTimeout(finishA);
  timeA.textContent = `${latencyA} ms`;
  timeB.textContent = `${latencyB} ms`;
  changePhase('revealed');
  announcer.textContent = '揭晓。B 先认出了照片，用时 25 毫秒。A 用时 80 毫秒。';
  if (document.activeElement === document.body) action.focus({ preventScroll: true });
}

function race() {
  delete experiment.dataset.first;
  timeA.textContent = '—';
  timeB.textContent = '—';
  if (document.documentElement.dataset.reduce === 'true') {
    showResult();
    return;
  }
  changePhase('running');
  announcer.textContent = '两款模型同时出发。';
  finishB = setTimeout(() => {
    timeB.textContent = `${latencyB} ms`;
    experiment.dataset.first = 'B';
  }, anticipation + latencyB * slowdown);
  finishA = setTimeout(showResult, anticipation + latencyA * slowdown);
}

radios.forEach(radio => radio.addEventListener('change', () => {
  guess = radio.value;
  experiment.dataset.guess = guess;
  guessLabel.textContent = guessNames[guess];
  action.disabled = false;
}));

action.addEventListener('click', () => {
  switch (experiment.dataset.phase) {
    case 'guess':
      race();
      break;
    case 'revealed':
      changePhase('write');
      question.focus();
      break;
    case 'write':
      if (!question.value.trim()) return;
      changePhase('saved');
      announcer.textContent = saved.textContent;
      reset.focus({ preventScroll: true });
      break;
  }
});

question.addEventListener('input', () => {
  paperText.textContent = question.value.trim() || '我想查清什么？';
  action.disabled = !question.value.trim();
});

replay.addEventListener('click', race);
reset.addEventListener('click', () => {
  guess = '';
  delete experiment.dataset.guess;
  delete experiment.dataset.first;
  radios.forEach(radio => { radio.checked = false; });
  question.value = '';
  paperText.textContent = '我想查清什么？';
  timeA.textContent = '—';
  timeB.textContent = '—';
  announcer.textContent = '回到猜想。';
  changePhase('guess');
  radios[0].focus({ preventScroll: true });
});

motionControl.addEventListener('click', () => {
  reduceOnPage = !reduceOnPage;
  syncMotion();
});
systemMotion.addEventListener('change', syncMotion);
experiment.style.setProperty('--anticipation', `${anticipation}ms`);
experiment.style.setProperty('--duration-a', `${latencyA * slowdown}ms`);
experiment.style.setProperty('--duration-b', `${latencyB * slowdown}ms`);
syncMotion();
changePhase('guess');
