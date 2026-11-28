<script setup>
import { computed } from 'vue';
import GuessReveal from './GuessReveal.vue';
import PaperRace from './PaperRace.vue';
import { BUILTIN_CASE_ID } from '../../shared/builtInCase.js';

const props = defineProps({
  card: { type: Object, required: true },
  demoTable: { type: Object, default: null },
  guess: { type: String, default: null },
  revealed: { type: Boolean, default: false },
  materialText: { type: String, default: '' }
});

defineEmits(['guess', 'flip', 'to-reflect', 'back']);

const isPaperRaceCase = computed(() => props.card.id === BUILTIN_CASE_ID || props.card.source === 'builtin');

const sceneTags = computed(() =>
  props.card.source === 'builtin'
    ? [{ text: '内置演示数据', kind: 'builtin' }]
    : [{ text: 'AI 入门解释', kind: 'ai' }]
);

const revealTags = computed(() => {
  const tags = [];
  if (props.card.source === 'builtin') {
    tags.push({ text: '内置演示数据', kind: 'builtin' });
  } else {
    tags.push({ text: 'AI 思想实验', kind: 'ai' });
  }
  if (props.card.materialId) tags.push({ text: '你提供的摘录', kind: 'material' });
  return tags;
});
</script>

<template>
  <section class="card-stage" aria-labelledby="card-title">
    <div class="card-stage__intro">
      <header class="card-stage__head">
        <span v-for="t in sceneTags" :key="t.text" class="tag" :class="`tag--${t.kind}`">{{ t.text }}</span>
        <h1 id="card-title" data-stage-title tabindex="-1">{{ card.title }}</h1>
      </header>
      <p class="card-stage__scene">{{ card.scene }}</p>
    </div>

    <!-- 概念：第一个展开，第二个可展开 -->
    <div class="terms">
      <article v-if="card.terms[0]" class="term">
        <h3 class="term__name">{{ card.terms[0].name }}</h3>
        <p class="term__meaning">{{ card.terms[0].meaning }}</p>
        <p class="term__example">例：{{ card.terms[0].example }}</p>
      </article>

      <details v-if="card.terms[1]" class="term term--foldable">
        <summary class="term__toggle">
          <span class="term__flip-mark" aria-hidden="true"></span>
          <span><small>相关概念</small><strong>{{ card.terms[1].name }}</strong></span>
        </summary>
        <div class="term__leaf">
          <p class="term__meaning">{{ card.terms[1].meaning }}</p>
          <p class="term__example">例：{{ card.terms[1].example }}</p>
        </div>
      </details>
    </div>

    <!-- 用户提供的摘录：只打开原文 -->
    <details v-if="card.materialId && materialText" class="card-stage__material">
      <summary>
        <span class="tag tag--material">你提供的摘录</span> 展开查看原文
      </summary>
      <blockquote class="card-stage__quote paper-fold">{{ materialText }}</blockquote>
    </details>

    <PaperRace
      v-if="isPaperRaceCase && demoTable"
      :activity="card.activity"
      :demo-table="demoTable"
      :guess="guess"
      :revealed="revealed"
      @guess="$emit('guess', $event)"
      @flip="$emit('flip')"
      @to-reflect="$emit('to-reflect')"
    />
    <GuessReveal
      v-else
      :activity="card.activity"
      :demo-table="demoTable"
      :guess="guess"
      :revealed="revealed"
      :reveal-tags="revealTags"
      @guess="$emit('guess', $event)"
      @flip="$emit('flip')"
      @to-reflect="$emit('to-reflect')"
    />

    <button class="btn btn--quiet card-stage__back" @click="$emit('back')">← 换个主题</button>
  </section>
</template>

<style scoped>
.card-stage { overflow-wrap: anywhere; }

.card-stage__intro {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, .7fr);
  align-items: end;
  gap: .8rem clamp(1.2rem, 5vw, 5rem);
  padding-bottom: clamp(.9rem, 3vw, 2rem);
  border-bottom: 1px solid var(--line-strong);
}

.card-stage__head .tag { margin-bottom: .85rem; }
.card-stage__head h1 { font-size: clamp(2rem, 4.6vw, 4.35rem); }

.card-stage__scene {
  font-size: clamp(.95rem, 1.45vw, 1.13rem);
  color: var(--ink-soft);
  line-height: 1.75;
  margin: 0;
}

.terms {
  display: grid;
  gap: clamp(.65rem, 2vw, 1.6rem);
  grid-template-columns: minmax(0, 1.45fr) minmax(0, .8fr);
  align-items: start;
  margin: clamp(.9rem, 3vw, 1.7rem) 0 clamp(1.25rem, 4vw, 2.9rem);
}

.term {
  background: linear-gradient(145deg, #fffbef, #f5edd9);
  border: 1px solid #d2c4a6;
  border-left: 3px solid #7c8f74;
  padding: clamp(.85rem, 2.3vw, 1.6rem);
  box-shadow: 4px 5px 0 #798b6c1f;
}

.term__name {
  margin-bottom: .22em;
  font-size: clamp(1.5rem, 3.1vw, 2.15rem);
}

.term__meaning {
  margin: 0.2em 0;
}

.term__example {
  margin: 0.2em 0;
  color: var(--ink-soft);
  font-size: 0.95rem;
}

.term__toggle {
  position: relative;
  display: flex;
  gap: .75rem;
  align-items: center;
  list-style: none;
  min-height: var(--touch-size);
  padding: .65rem clamp(.75rem, 2vw, 1.25rem);
  cursor: pointer;
  color: var(--accent-deep);
}

.term__toggle::-webkit-details-marker { display: none; }
.term__toggle small, .term__toggle strong { display: block; }
.term__toggle small { font-size: .72rem; color: var(--ink-soft); }
.term__toggle strong { font: 700 clamp(1.16rem, 2.1vw, 1.55rem)/1.4 var(--font-serif); overflow-wrap: anywhere; }
.term--foldable { background: #dce8d6; padding: 0; border-color: #a6b69b; }
.term--foldable[open] { background: #ebf0df; }

.term__flip-mark {
  flex: 0 0 .52rem;
  aspect-ratio: 1;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: rotate(-45deg);
  transition: transform .18s var(--ease);
}

.term--foldable[open] .term__flip-mark { transform: rotate(45deg); }
.term__leaf { padding: .6rem clamp(.75rem, 2vw, 1.25rem) .9rem; border-top: 1px solid var(--line); }
.term--foldable[open] .term__leaf { animation: paper-unfold .36s var(--ease) both; transform-origin: top; }

.card-stage__material {
  margin: .8rem 0 1.2rem;
  border-block: 1px solid var(--line);
}

.card-stage__material summary {
  cursor: pointer;
  min-height: var(--touch-size);
  padding-block: .45rem;
}

.card-stage__quote {
  margin: 0.6em 0 0.2em;
  padding: 0.5em 0.9em;
  border-left: 4px solid var(--line-strong);
  background: var(--paper-panel);
  color: var(--ink-soft);
  white-space: pre-wrap;
}

.card-stage__back {
  margin-top: 1.2rem;
}

@media (max-width: 740px) {
  .card-stage__intro, .terms { grid-template-columns: minmax(0, 1fr); }
}
</style>
