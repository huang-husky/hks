<script setup>
import { reactive, ref, watch } from 'vue';
import EntryStage from './components/EntryStage.vue';
import FocusPicker from './components/FocusPicker.vue';
import CardStage from './components/CardStage.vue';
import ReflectStage from './components/ReflectStage.vue';
import QuestionCardView from './components/QuestionCardView.vue';
import { callTutor, TutorError } from './api.js';
import { builtinCase, offlineReflect, BUILTIN_CASE_ID } from '../shared/builtInCase.js';

// 用户可选衬线字体，localStorage 持久化
const SERIF_OPTIONS = [
  { key: 'cushuti', label: '粗隶体', css: "'Cushu Ti', 'KaiTi', 'STKaiti', serif" },
  { key: 'zhushiti', label: '篆书体', css: "'Zhushi Ti', 'KaiTi', 'STKaiti', serif" }
];
const serifStyle = reactive({
  key: localStorage.getItem('serifStyle') || 'cushuti'
});
watch(
  () => serifStyle.key,
  (k) => {
    localStorage.setItem('serifStyle', k);
    const opt = SERIF_OPTIONS.find((o) => o.key === k) || SERIF_OPTIONS[0];
    document.documentElement.style.setProperty('--font-serif', opt.css);
  },
  { immediate: true }
);

const S = reactive({
  stage: 'entry', // entry | focus | card | reflect | qcard
  interest: '',
  materialText: '',
  focus: '',
  focusOptions: [],
  card: null,
  guess: null,
  revealed: false,
  observation: '',
  draft: '',
  reflect: null,
  question: null,
  loading: false,
  error: null,
  lastRequest: null
});

const stageRegion = ref(null);
const chapters = [
  { key: 'entry', label: '好奇', stages: ['entry'] },
  { key: 'observe', label: '探索', stages: ['focus', 'card'] },
  { key: 'reflect', label: '手记', stages: ['reflect'] },
  { key: 'qcard', label: '问题卡', stages: ['qcard'] }
];

watch(() => S.stage, () => {
  stageRegion.value?.querySelector('[data-stage-title]')?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}, { flush: 'post' });

// 迟到的旧请求直接忽略：切换主题或离开步骤后 seq 不再匹配
let seq = 0;

function materialPayload() {
  return S.materialText.trim() ? { text: S.materialText.trim() } : null;
}

function activityForModel() {
  const a = S.card.activity;
  return {
    question: a.question,
    options: a.options.map((o) => ({ id: o.id, label: o.label })),
    reveal: a.reveal,
    lesson: a.lesson,
    source: S.card.source,
    materialId: S.card.materialId ?? null
  };
}

function applyIntro(data) {
  if (data.kind === 'focus') {
    S.focusOptions = data.options;
    S.stage = 'focus';
    return;
  }
  S.card = data;
  resetAfterCard();
  S.stage = 'card';
}

function applyReflect(data) {
  S.reflect = { ...data, source: 'ai' };
}

async function dispatch(payload) {
  const mySeq = ++seq;
  S.loading = true;
  S.error = null;
  S.lastRequest = payload;
  try {
    const data = await callTutor(payload);
    if (mySeq !== seq) return;
    S.loading = false;
    if (payload.stage === 'intro') applyIntro(data);
    else applyReflect(data);
  } catch (e) {
    if (mySeq !== seq) return;
    S.loading = false;
    S.error = {
      code: e instanceof TutorError ? e.code : 'network',
      message: e.message || '出了点问题，可以重试。'
    };
  }
}

function submitEntry() {
  const interest = S.interest.trim();
  if (!interest || S.loading) return;
  dispatch({ stage: 'intro', interest, focus: '', material: materialPayload() });
}

function chooseFocus(text) {
  const focus = text.trim();
  if (!focus || S.loading) return;
  dispatch({ stage: 'intro', interest: S.interest.trim(), focus, material: materialPayload() });
}

// 内置案例：固定 ID、固定数字、完全离线；让迟到的旧请求失效
function loadBuiltin() {
  seq++;
  S.loading = false;
  S.error = null;
  S.interest = builtinCase.entryInterest;
  S.focus = '';
  S.card = builtinCase.card;
  resetAfterCard();
  S.stage = 'card';
}

function makeGuess(id) {
  if (S.revealed) return;
  S.guess = id;
}

function flipCard() {
  if (!S.guess || S.revealed) return;
  S.revealed = true;
}

function askFollowUp() {
  if (S.loading) return;
  dispatch({
    stage: 'reflect',
    interest: S.interest.trim(),
    focus: S.focus,
    caseId: S.card.source === 'builtin' ? BUILTIN_CASE_ID : null,
    activity: S.card.source === 'builtin' ? null : activityForModel(),
    guess: S.guess,
    observation: S.observation.trim(),
    draft: S.draft.trim(),
    material: materialPayload()
  });
}

function useOfflineReflect() {
  S.reflect = offlineReflect(S.guess);
  S.error = null;
}

function markStuck() {
  if (!S.draft.trim()) {
    S.draft = '我还说不清要问什么。我现在缺的信息是：';
  }
  if (!S.reflect) {
    S.reflect = offlineReflect(S.guess);
  }
}

function confirmQuestion() {
  const text = S.draft.trim();
  if (!text) return;
  S.question = {
    interest: S.interest.trim(),
    observation: S.observation.trim(),
    question: text,
    nextStep: S.reflect ? S.reflect.nextStep : '',
    nextStepSource: S.reflect ? S.reflect.source : 'none'
  };
  S.stage = 'qcard';
}

// 从已完成的问题卡继续：预填确认的问题，等用户提交再发请求
function nextRound() {
  const seed = S.question.question;
  resetAll();
  S.interest = seed;
  S.stage = 'entry';
}

function restart() {
  resetAll();
  S.stage = 'entry';
}

// 返回修改主题：清空后续内容
function backToEntry() {
  seq++;
  S.loading = false;
  S.error = null;
  S.focus = '';
  S.focusOptions = [];
  S.card = null;
  resetAfterCard();
  S.stage = 'entry';
}

function backToCard() {
  S.error = null;
  S.stage = 'card';
}

function resetAfterCard() {
  S.guess = null;
  S.revealed = false;
  S.observation = '';
  S.draft = '';
  S.reflect = null;
  S.question = null;
}

function resetAll() {
  S.interest = '';
  S.materialText = '';
  S.focus = '';
  S.focusOptions = [];
  S.card = null;
  S.error = null;
  S.lastRequest = null;
  resetAfterCard();
}

function retry() {
  if (S.lastRequest) dispatch(S.lastRequest);
}
</script>

<template>
  <div class="page" :data-stage="S.stage">
    <header class="topbar">
      <div class="topbar__brand">
        <span class="topbar__title">第一问</span><span class="topbar__mark" aria-hidden="true"></span>
      </div>
      <ol class="topbar__chapters" aria-label="探索进度">
        <li v-for="chapter in chapters" :key="chapter.key" :aria-current="chapter.stages.includes(S.stage) ? 'step' : undefined">
          {{ chapter.label }}
        </li>
      </ol>
      <div class="topbar__font-switch" role="group" aria-label="衬线字体选择">
        <span class="hint">衬线：</span>
        <button
          v-for="opt in SERIF_OPTIONS"
          :key="opt.key"
          class="font-btn"
          :class="{ 'is-active': serifStyle.key === opt.key }"
          :style="`font-family: ${opt.css}`"
          :aria-pressed="serifStyle.key === opt.key"
          @click="serifStyle.key = opt.key"
        >
          {{ opt.label }}
        </button>
      </div>
      <!-- 保留一行可返回的原始好奇心 -->
      <div v-if="S.stage !== 'entry'" class="topbar__crumb">
        <span class="topbar__crumb-label">原始好奇心</span>
        <b>{{ S.interest }}</b>
        <button class="btn btn--ghost topbar__back" :disabled="S.loading" @click="backToEntry">
          改一改
        </button>
      </div>
    </header>

    <main ref="stageRegion" class="stage">
      <EntryStage
        v-if="S.stage === 'entry'"
        v-model:interest="S.interest"
        v-model:material-text="S.materialText"
        :loading="S.loading"
        :error="S.error"
        :example-label="builtinCase.entryLabel"
        @submit="submitEntry"
        @builtin="loadBuiltin"
        @retry="retry"
      />

      <FocusPicker
        v-else-if="S.stage === 'focus'"
        :focus-options="S.focusOptions"
        :loading="S.loading"
        :error="S.error"
        @choose="chooseFocus"
        @back="backToEntry"
        @retry="retry"
      />

      <CardStage
        v-else-if="S.stage === 'card'"
        :card="S.card"
        :demo-table="S.card.source === 'builtin' ? builtinCase.demoTable : null"
        :guess="S.guess"
        :revealed="S.revealed"
        :material-text="S.materialText"
        @guess="makeGuess"
        @flip="flipCard"
        @to-reflect="S.stage = 'reflect'"
        @back="backToEntry"
      />

      <ReflectStage
        v-else-if="S.stage === 'reflect'"
        v-model:observation="S.observation"
        v-model:draft="S.draft"
        :reflect="S.reflect"
        :loading="S.loading"
        :error="S.error"
        :offline-available="S.card.source === 'builtin'"
        @ask="askFollowUp"
        @stuck="markStuck"
        @confirm="confirmQuestion"
        @retry="retry"
        @use-offline="useOfflineReflect"
        @back="backToCard"
      />

      <QuestionCardView
        v-else-if="S.stage === 'qcard'"
        :question="S.question"
        @next-round="nextRound"
        @restart="restart"
      />
    </main>
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
  background: var(--chapter-ground);
  color: var(--ink);
  padding: 0 var(--chapter-gutter) clamp(2.5rem, 6vw, 5.5rem);
}

.topbar,
.stage {
  max-width: 1280px;
  margin-inline: auto;
}

.topbar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: .15rem 1.4rem;
  padding: .75rem 0 .5rem;
  border-bottom: 1px solid var(--line);
}

.topbar__brand {
  display: flex;
  align-items: start;
  gap: .45rem;
  white-space: nowrap;
}

.topbar__title {
  font-family: var(--font-display);
  font-size: clamp(1.65rem, 3.1vw, 2.3rem);
  color: var(--ink);
  letter-spacing: .09em;
  line-height: 1.35;
}

.topbar__mark {
  width: .48rem;
  aspect-ratio: 1;
  margin-top: .65rem;
  background: var(--accent);
  transform: rotate(45deg);
}

.topbar__chapters {
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: .2rem clamp(.72rem, 2.4vw, 2rem);
  color: var(--ink-soft);
  padding: 0;
  margin: 0;
  list-style: none;
  font-size: .78rem;
}

.topbar__chapters [aria-current] {
  color: var(--ink);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: .38em;
  text-decoration-color: var(--accent);
}

.topbar__font-switch {
  display: flex;
  align-items: center;
  gap: .35rem;
  justify-self: end;
}

.topbar__font-switch .hint {
  font-size: 0.85rem;
  margin-right: 0.3rem;
}

.font-btn {
  min-height: var(--touch-size);
  padding: .12em .6em;
  white-space: nowrap;
  font-size: .82rem;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-soft);
  line-height: 1.8;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.font-btn:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.font-btn.is-active {
  border-color: var(--line-strong);
  color: var(--ink);
}

.topbar__crumb {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: .25rem .8rem;
  margin-top: .5rem;
  padding: .45rem 0 0;
  border-top: 1px solid var(--line);
  font-size: .86rem;
  overflow-wrap: anywhere;
}

.topbar__crumb-label {
  color: var(--ink-soft);
}

.topbar__back {
  justify-self: end;
  padding: .2em .65em;
  font-size: .82rem;
}

.stage {
  min-height: 50vh;
  padding-top: clamp(1.45rem, 4.4vw, 4.4rem);
}

@media (max-width: 660px) {
  .topbar { grid-template-columns: 1fr auto; gap: .3rem .55rem; }
  .topbar__font-switch { grid-column: 2; grid-row: 1; }
  .topbar__chapters { grid-column: 1 / -1; justify-content: start; margin-bottom: .25rem; }
  .topbar__crumb { grid-template-columns: minmax(0, 1fr) auto; }
  .topbar__crumb-label { grid-column: 1 / -1; }
}

@media (max-width: 360px) {
  .topbar__font-switch .hint { display: none; }
}
</style>
