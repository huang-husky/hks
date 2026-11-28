<script setup>
import { computed } from 'vue';

const props = defineProps({
  activity: { type: Object, required: true },
  demoTable: { type: Object, default: null },
  guess: { type: String, default: null },
  revealed: { type: Boolean, default: false },
  revealTags: { type: Array, default: () => [] }
});

const emit = defineEmits(['guess', 'flip', 'to-reflect']);

const guessLabels = computed(() => {
  const map = {};
  for (const o of props.activity.options) map[o.id] = o.label;
  map.unsure = '我还不知道';
  return map;
});

const pinText = computed(() => (props.guess ? guessLabels.value[props.guess] || props.guess : ''));

const choices = computed(() => [
  ...props.activity.options.map((o) => ({ id: o.id, label: o.label })),
  { id: 'unsure', label: '我还不知道' }
]);
</script>

<template>
  <section class="gr" aria-label="猜测与揭晓">
    <h3 class="gr__question">{{ activity.question }}</h3>

    <!-- 猜测前可见：只有参数量；延迟列翻开后才出现 -->
    <table v-if="demoTable" class="gr__table">
      <caption class="gr__caption">{{ demoTable.caption }}</caption>
      <thead>
        <tr>
          <th scope="col">模型</th>
          <th scope="col">参数量</th>
          <th scope="col">推理延迟</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in demoTable.rows" :key="row.id">
          <th scope="row">{{ row.name }}</th>
          <td class="gr__num">{{ row.params }}</td>
          <td class="gr__num">{{ revealed ? row.latency : '（翻开后可见）' }}</td>
        </tr>
      </tbody>
    </table>

    <div class="gr__choices" role="group" aria-label="猜测选项">
      <button
        v-for="c in choices"
        :key="c.id"
        class="choice"
        :class="{ 'is-selected': guess === c.id }"
        :disabled="revealed"
        :aria-pressed="guess === c.id"
        @click="emit('guess', c.id)"
      >
        <span class="choice__mark">{{ guess === c.id ? '✓ ' : '' }}</span>{{ c.label }}
      </button>
    </div>

    <p v-if="!guess && !revealed" class="hint">选一个判断，或者选「我还不知道」再揭晓。</p>
    <p v-if="guess && !revealed" class="hint">已记住你的选择，翻开前还可以换。</p>

    <button v-if="!revealed" class="btn btn--primary gr__flip" :disabled="!guess" @click="emit('flip')">
      翻开看
    </button>

    <!-- 钉在上方：揭晓后仍看得见 -->
    <div v-if="guess" class="gr__pin">
      <span class="gr__pin-label">你的猜测（已保留）</span>
      <b class="gr__pin-value">{{ pinText }}</b>
      <span v-if="revealed" class="hint gr__pin-lock">揭晓后不会再变</span>
    </div>

    <!-- 翻卡后：在下方原位展开 -->
    <Transition name="reveal">
      <div v-if="revealed" class="gr__reveal">
        <p class="gr__reveal-text">{{ activity.reveal }}</p>
        <p class="gr__lesson"><b>为什么值得留意：</b>{{ activity.lesson }}</p>
        <p class="gr__tags">
          <span v-for="t in revealTags" :key="t.text" class="tag" :class="`tag--${t.kind}`">{{ t.text }}</span>
        </p>
      </div>
    </Transition>

    <button v-if="revealed" class="btn btn--primary gr__next" @click="emit('to-reflect')">
      写下我的观察和第一问 →
    </button>
  </section>
</template>

<style scoped>
.gr__question {
  margin-bottom: 0.6em;
}

.gr__caption {
  caption-side: top;
  text-align: left;
  color: var(--ink-soft);
  font-size: 0.88rem;
  padding-bottom: 0.3em;
}

.gr__table {
  width: 100%;
  border-collapse: collapse;
  margin: 0.6rem 0 1rem;
  background: #fff;
  border: 1.5px solid var(--line-strong);
  border-radius: 8px;
  overflow: hidden;
}

.gr__table th,
.gr__table td {
  border: 1px solid var(--line);
  padding: 0.5em 0.8em;
  text-align: left;
}

.gr__table thead th {
  background: var(--paper-deep);
}

.gr__num {
  font-variant-numeric: tabular-nums;
}

.gr__choices {
  display: flex;
  gap: 0.7rem;
  flex-wrap: wrap;
  margin: 0.9rem 0;
}

.choice {
  min-width: 7.5em;
  padding: 0.6em 1.1em;
  border-radius: 8px;
  border: 1.5px solid var(--ink);
  background: #fff;
  color: var(--ink);
  font-size: 1.02rem;
}

.choice:hover:not(:disabled) {
  background: var(--paper-deep);
}

.choice.is-selected {
  border: 2.5px solid var(--accent);
  background: var(--accent-soft);
  color: var(--accent-deep);
  font-weight: 700;
}

.choice:disabled {
  cursor: default;
  opacity: 1;
}

.choice:disabled:not(.is-selected) {
  opacity: 0.55;
}

.gr__flip {
  margin: 0.3rem 0 1rem;
}

.gr__pin {
  display: flex;
  align-items: baseline;
  gap: 0.6em;
  flex-wrap: wrap;
  background: var(--paper-deep);
  border-left: 3px solid var(--accent);
  border-radius: 0;
  padding: 0.45em 0.9em;
  margin: 0.8rem 0;
}

.gr__pin-label {
  color: var(--ink-soft);
  font-size: 0.88rem;
}

.gr__pin-value {
  color: var(--accent-deep);
  font-size: 1.1rem;
  border-bottom: 2px solid var(--accent);
}

.gr__reveal {
  border-left: 4px solid var(--ink);
  border-radius: 0;
  background: #fff;
  padding: 0.9rem 1.2rem;
  margin: 0.6rem 0 1rem;
}

.gr__reveal-text {
  font-size: 1.05rem;
  margin: 0 0 0.5em;
}

.gr__lesson {
  margin: 0.4em 0;
}

.gr__tags {
  margin: 0.6em 0 0;
}

.gr__next {
  margin-top: 0.4rem;
}
</style>
