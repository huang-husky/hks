<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps({
  activity: { type: Object, required: true },
  demoTable: { type: Object, required: true },
  guess: { type: String, default: null },
  revealed: { type: Boolean, default: false }
});

const emit = defineEmits(['guess', 'flip', 'to-reflect']);

const latencyA = 80;
const latencyB = 25;
const slowdown = 16;
const anticipation = 130;

const phase = ref('guess'); // guess | running | revealed
const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const systemReduced = ref(systemMotion.matches);
const reduceOnPage = ref(false);
const reduced = computed(() => systemReduced.value || reduceOnPage.value);
const bArrived = ref(false);
const nextButton = ref(null);

// 让 CSS 直接读得到
const durationA = latencyA * slowdown;
const durationB = latencyB * slowdown;

let finishB = null;
let finishA = null;

function clearTimers() {
  if (finishB) { clearTimeout(finishB); finishB = null; }
  if (finishA) { clearTimeout(finishA); finishA = null; }
}

async function finishRace(moveFocus) {
  clearTimers();
  phase.value = 'revealed';
  emit('flip');
  if (moveFocus) {
    await nextTick();
    if (document.activeElement === document.body) nextButton.value?.focus({ preventScroll: true });
  }
}

function startRace(event) {
  clearTimers();
  const moveFocus = document.activeElement === event.currentTarget;
  bArrived.value = false;
  systemReduced.value = systemMotion.matches;
  if (reduced.value) {
    finishRace(moveFocus);
    return;
  }
  phase.value = 'running';
  finishB = setTimeout(() => { bArrived.value = true; }, anticipation + durationB);
  finishA = setTimeout(() => finishRace(moveFocus), anticipation + durationA);
}

function onChoice(id) {
  if (phase.value === 'revealed') return;
  emit('guess', id);
}

function flip(event) {
  if (phase.value !== 'guess') return;
  if (!props.guess) return;
  // 首次点：赛跑；后续 reveal 态下保持 revealed（返回后仍看得见）
  startRace(event);
}

// 外层 revealed 变化时把本地 phase 对齐（支持进入时已 revealed 的情况）
watch(
  () => props.revealed,
  (v) => {
    if (v && phase.value !== 'running') {
      clearTimers();
      phase.value = 'revealed';
    } else if (!v && phase.value === 'revealed') {
      phase.value = 'guess';
    }
  },
  { immediate: true }
);

// 外层 guess 变化：从 reset 回来时对齐
watch(
  () => props.guess,
  (g, prev) => {
    if (g === null && prev !== null && phase.value !== 'guess') {
      clearTimers();
      phase.value = 'guess';
    }
  }
);

function toggleReduce() {
  reduceOnPage.value = !reduceOnPage.value;
  if (reduced.value && phase.value === 'running') finishRace(false);
}

function systemMotionChange(event) {
  systemReduced.value = event.matches;
  if (reduced.value && phase.value === 'running') finishRace(false);
}
systemMotion.addEventListener('change', systemMotionChange);

onBeforeUnmount(() => {
  clearTimers();
  systemMotion.removeEventListener('change', systemMotionChange);
});

const choices = computed(() => [
  ...props.activity.options.map((o) => ({ id: o.id, label: o.label })),
  { id: 'unsure', label: '我还不知道' }
]);

const paramsByChoice = computed(() => Object.fromEntries(props.demoTable.rows.map(row => [row.id, row.params])));

const guessLabel = computed(() => {
  if (!props.guess) return '';
  const map = { A: 'A 先到', B: 'B 先到', unsure: '我还不知道' };
  return map[props.guess] || props.guess;
});
</script>

<template>
  <section
    class="pr"
    :data-phase="phase"
    :data-reduce="reduced ? 'true' : undefined"
    :data-guess="guess || ''"
    :style="{
      '--anticipation': `${anticipation}ms`,
      '--duration-a': `${durationA}ms`,
      '--duration-b': `${durationB}ms`
    }"
    aria-label="纸上赛跑"
  >
    <h3 class="pr__q">{{ activity.question }}</h3>

    <figure class="pr__world" aria-label="纸雕场景与 A、B 模型的演示赛道">
      <div class="pr__scene" aria-hidden="true"></div>
      <div class="pr__scrim" aria-hidden="true"></div>
      <div class="pr__caption" aria-hidden="true"><span>起跑线</span><span>终点</span></div>

      <div class="pr__track">
        <div class="pr__lane pr__lane-a">
          <b class="pr__lane-label">A</b>
          <div class="pr__rail">
            <i class="pr__progress"></i>
            <div class="pr__runner"><span class="pr__sprite"></span></div>
          </div>
          <b v-if="phase === 'revealed'" class="pr__time is-arrived">
            {{ latencyA }} ms
          </b>
          <b class="pr__time" v-else>—</b>
        </div>
        <div class="pr__lane pr__lane-b">
          <b class="pr__lane-label">B</b>
          <div class="pr__rail">
            <i class="pr__progress"></i>
            <div class="pr__runner"><span class="pr__sprite"></span></div>
          </div>
          <b v-if="phase === 'revealed' || bArrived" class="pr__time is-arrived">
            {{ latencyB }} ms
          </b>
          <b class="pr__time" v-else>—</b>
        </div>
      </div>
      <figcaption class="pr__world-caption">演示数据 · 赛跑按用时比例放慢</figcaption>
    </figure>

    <div class="pr__controls">
      <div class="pr__choices" role="group" aria-label="猜测选项">
        <button
          v-for="c in choices"
          :key="c.id"
          class="pr__choice"
          :class="{ 'is-selected': guess === c.id }"
          :disabled="phase === 'revealed' || phase === 'running'"
          :aria-pressed="guess === c.id"
          @click="onChoice(c.id)"
        >
          <span class="pr__choice-mark" v-if="guess === c.id" aria-hidden="true"></span>
          {{ c.label }}
          <small v-if="paramsByChoice[c.id]" class="pr__choice-params">{{ paramsByChoice[c.id] }}参数</small>
        </button>
      </div>

      <p v-if="guess && phase === 'guess'" class="hint">已记住你的选择，翻开前还可以换。</p>

      <div v-if="guess && phase !== 'guess'" class="pr__trace">
        <span class="pr__trace-label">原来的猜测</span>
        <b class="pr__trace-value">{{ guessLabel }}</b>
      </div>

      <button
        v-if="phase === 'guess'"
        class="btn btn--primary pr__flip"
        :disabled="!guess"
        @click="flip"
      >
        翻开结果
      </button>
      <button v-if="phase === 'running'" class="btn btn--primary pr__flip" disabled>
        正在赛跑…
      </button>

      <Transition name="pr-reveal">
        <div v-if="phase === 'revealed'" class="pr__reveal">
          <p class="pr__reveal-text">{{ activity.reveal }}</p>
          <dl class="pr__numbers">
            <div><dt>A 用时</dt><dd>{{ latencyA }}<small>ms</small></dd></div>
            <div><dt>B 用时</dt><dd>{{ latencyB }}<small>ms</small></dd></div>
          </dl>
          <p class="pr__lesson"><b>为什么值得留意：</b>{{ activity.lesson }}</p>
          <div class="pr__actions-inline">
            <button class="btn btn--quiet" @click="startRace">重播赛跑</button>
            <button ref="nextButton" class="btn btn--primary pr__next" @click="emit('to-reflect')">
              写下我的观察和第一问 →
            </button>
          </div>
        </div>
      </Transition>

      <button
        v-if="!systemReduced"
        class="pr__motion"
        :aria-pressed="reduceOnPage"
        @click="toggleReduce"
      >
        {{ reduceOnPage ? '恢复动效' : '减少动效' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
/* —— 手记底色 + 内嵌赛道，不引入原型里的深色世界主题 —— */

.pr {
  margin: 0.6rem 0 1rem;
  position: relative;
}

.pr__q {
  margin-bottom: 0.6em;
  font-size: 1.06rem;
}

/* World */
.pr__world {
  position: relative;
  margin: 0 0 1rem;
  padding: 0;
  border: 1.5px solid var(--line-strong);
  background: #233d44;
  overflow: hidden;
  min-height: clamp(440px, 49vw, 710px);
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.pr__scene,
.pr__scrim {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.pr__scene {
  background: #304f52 url('/paper-valley.png') center 45% / cover no-repeat;
  transform: scale(1.02);
  transition: transform 0.6s var(--ease, ease), filter 0.6s var(--ease, ease);
}

.pr__scrim {
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(180deg, #10151b00 40%, #0e1b2270 61%, #0a1722 100%);
}

.pr[data-phase='running'] .pr__scene {
  transform: scale(1.06);
}
.pr[data-phase='revealed'] .pr__scene {
  filter: saturate(1.15) brightness(1.06);
  transform: scale(1.06);
}

.pr__caption {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: space-between;
  padding: 10px 42px 0 20px;
  z-index: 2;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  color: #fff1d6;
}

/* Track */
.pr__track {
  position: relative;
  z-index: 2;
  margin-top: auto;
  padding: 8px 14px;
  border-top: 1px solid #fff1d65c;
  border-bottom: 1px solid #fff1d65c;
  background: #0d2026ba;
}

.pr__lane {
  --lane: #e99a6e;
  --duration: var(--duration-a);
  display: grid;
  align-items: center;
  grid-template-columns: 24px minmax(40px, 1fr) 70px;
  gap: 8px;
  min-height: 42px;
  color: var(--lane);
  font-variant-numeric: tabular-nums;
}

.pr__lane + .pr__lane {
  border-top: 1px solid #fff1d631;
}

.pr__lane-a {
  --lane: #e99a6e;
}

.pr__lane-b {
  --lane: #9bd8be;
  --duration: var(--duration-b);
}

.pr__lane-label {
  font-family: Georgia, serif;
  font-weight: 700;
  font-size: 1.05rem;
}

.pr__rail {
  position: relative;
  height: 2px;
  background: #fff1d644;
  margin-right: 56px;
}

.pr__progress {
  position: absolute;
  inset: 0;
  background: var(--lane);
  transform: scaleX(0);
  transform-origin: left;
}

.pr__runner {
  position: absolute;
  inset: 0;
  transform: translateX(0);
}

.pr__sprite {
  position: absolute;
  width: 71px;
  height: 64px;
  left: -7px;
  top: -47px;
  background: url('/paper-runners.png') left 79% / 250% auto no-repeat;
  transform-origin: center 69%;
  filter: drop-shadow(0 4px 2px #091318aa);
}

.pr__lane-b .pr__sprite {
  width: 69px;
  top: -50px;
  background-size: 175% auto;
  background-position: right 85%;
}

.pr__time {
  text-align: right;
  font-size: 0.82rem;
  font-family: Georgia, serif;
  opacity: 0.75;
  transition: opacity 0.2s;
}

.pr__time.is-arrived {
  opacity: 1;
}

.pr[data-phase='guess'][data-guess='A'] .pr__lane-a .pr__sprite,
.pr[data-phase='guess'][data-guess='B'] .pr__lane-b .pr__sprite {
  animation: pr-ready-hop 0.36s ease;
}

.pr[data-phase='running'] .pr__runner {
  animation: pr-run var(--duration) var(--anticipation) linear both;
}

.pr[data-phase='running'] .pr__progress {
  animation: pr-fill var(--duration) var(--anticipation) linear both;
}

.pr[data-phase='running'] .pr__sprite {
  animation: pr-run-hop 0.16s var(--anticipation) ease-in-out 2 alternate;
}

.pr[data-phase='revealed'] .pr__runner,
.pr[data-phase='revealed'] .pr__progress {
  /* 赛跑完成后留在终点 */
}

.pr[data-phase='revealed'] .pr__lane .pr__runner {
  transform: translateX(100%);
}
.pr[data-phase='revealed'] .pr__lane .pr__progress {
  transform: scaleX(1);
}

.pr__world-caption {
  position: relative;
  z-index: 2;
  margin: 6px 14px 12px;
  color: #cabfad;
  font-size: 0.72rem;
  text-align: right;
}

/* Controls */
.pr__controls {
  background: var(--paper-panel);
  border: 1px solid var(--line);
  padding: 0.9rem 1rem;
  border-radius: 6px;
}

.pr__choices {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin: 0.3rem 0 0.6rem;
}

.pr__choice {
  position: relative;
  min-width: 6em;
  padding: 0.45em 0.85em 0.45em 1.3em;
  border: 1.5px solid var(--ink);
  background: #fff;
  color: var(--ink);
  font-size: 0.98rem;
  border-radius: 0;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.pr__choice:hover:not(:disabled) {
  background: var(--paper-deep);
}

.pr__choice:hover:not(:disabled)::after {
  /* 圈线 hover preview */
}

.pr__choice.is-selected {
  border: 2px solid var(--accent);
  background: var(--accent-soft);
  color: var(--accent-deep);
}

.pr__choice.is-selected .pr__choice-mark {
  content: '';
  position: absolute;
  top: 6px;
  left: 6px;
  width: 14px;
  height: 12px;
  border: 1.5px solid var(--accent);
  border-radius: 54% 46% 52% 40%;
  transform: rotate(-14deg);
}

.pr__choice:disabled {
  cursor: default;
}

.pr__choice:disabled:not(.is-selected) {
  opacity: 0.55;
}

.pr__flip {
  margin: 0.2rem 0 0.6rem;
}

.pr__choice-params {
  display: block;
  font-size: .77rem;
  margin-top: .12rem;
  color: var(--ink-soft);
}

.pr__trace {
  display: flex;
  align-items: baseline;
  gap: 0.5em;
  margin: 0.5rem 0;
  font-size: 0.9rem;
}

.pr__trace-label {
  color: var(--ink-soft);
}

.pr__trace-value {
  color: var(--accent-deep);
  border-bottom: 1px solid var(--accent);
}

/* Reveal */
.pr__reveal {
  border-top: 1px dashed var(--line-strong);
  padding-top: 0.8rem;
  margin-top: 0.6rem;
}

.pr-reveal-enter-active,
.pr-reveal-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.pr-reveal-enter-from,
.pr-reveal-leave-to {
  opacity: 0;
  transform: translateY(5px);
}

.pr__reveal-text {
  font-size: 1.05rem;
  margin: 0 0 0.6em;
}

.pr__numbers {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
  padding-block: 0.5rem;
  margin: 0.4rem 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.pr__numbers div {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.pr__numbers div:nth-child(2) dd {
  color: #1d7f5a;
}

.pr__numbers dt {
  font-size: 0.75rem;
  color: var(--ink-soft);
}

.pr__numbers dd {
  margin: 0;
  font-family: Georgia, serif;
  font-size: 1.7rem;
  font-weight: 700;
  color: var(--ink);
}

.pr__numbers dd small {
  font-size: 0.82rem;
}

.pr__lesson {
  margin: 0.6em 0 0;
}

.pr__actions-inline {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 0.6rem;
}

.pr__motion {
  margin-top: 0.6rem;
  font-size: 0.82rem;
  text-decoration: underline;
  color: var(--ink-soft);
  background: transparent;
  border: 0;
  padding: 0;
}
.pr__motion:hover {
  color: var(--ink);
}
.pr__motion[aria-pressed='true'] {
  color: var(--accent-deep);
}

/* Keyframes */
@keyframes pr-run { to { transform: translateX(100%); } }
@keyframes pr-fill { to { transform: scaleX(1); } }
@keyframes pr-run-hop { to { transform: translateY(-4px) rotate(-3deg); } }
@keyframes pr-ready-hop {
  45% { transform: translateY(-7px) rotate(-5deg); }
}

.pr[data-reduce='true'] *,
.pr[data-reduce='true'] *::before,
.pr[data-reduce='true'] *::after {
  animation: none !important;
  transition: none !important;
}

/* 窄屏：赛道在表单之前，动画时长文字保留 */
@media (max-width: 540px) {
  .pr__lane {
    grid-template-columns: 20px minmax(40px, 1fr) 56px;
    gap: 6px;
    min-height: 38px;
  }
  .pr__rail {
    margin-right: 44px;
  }
  .pr__sprite {
    width: 55px;
    height: 48px;
    top: -35px;
    left: -5px;
  }
  .pr__lane-b .pr__sprite {
    width: 55px;
    top: -40px;
  }
  .pr__caption {
    padding-inline: 14px 36px;
    font-size: 0.68rem;
  }
  .pr__world {
    min-height: clamp(265px, 70vw, 405px);
  }
}
</style>
