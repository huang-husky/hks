<script setup>
import { computed } from 'vue';
import coverArt from '../assets/first-question-cover.webp';

const props = defineProps({
  interest: { type: String, default: '' },
  materialText: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  error: { type: Object, default: null },
  exampleLabel: { type: String, default: '' }
});

const emit = defineEmits(['update:interest', 'update:materialText', 'submit', 'builtin', 'retry']);

const canSubmit = computed(() => props.interest.trim().length > 0 && !props.loading);
</script>

<template>
  <section class="entry">
    <div class="entry__page">
      <h1 data-stage-title tabindex="-1">从一句好奇<br />开始</h1>
      <p class="entry__sub">有什么事，你一直想弄明白？</p>

      <div class="entry__field">
        <label class="field" for="entry-interest">
          <span class="field__label">我好奇的是……</span>
          <textarea
            id="entry-interest"
            class="field__input"
            rows="3"
            maxlength="200"
            :value="interest"
            placeholder="例如：为什么湿纸比干纸更容易透光？"
            @input="emit('update:interest', $event.target.value)"
          ></textarea>
        </label>
        <span class="field__count" aria-hidden="true">{{ interest.length }}/200</span>
      </div>

      <details class="entry__material">
        <summary>添加摘录或笔记 <span class="hint">（可选）</span></summary>
        <label class="field paper-fold">
          <span class="field__label">贴一段你已有的文字（不超过 1200 字）</span>
          <textarea
            class="field__input"
            rows="4"
            maxlength="1200"
            :value="materialText"
            placeholder="一段论文摘录、笔记或实验现象都可以"
            @input="emit('update:materialText', $event.target.value)"
          ></textarea>
        </label>
      </details>

      <div class="entry__actions">
        <button class="btn btn--primary" :disabled="!canSubmit" @click="emit('submit')">
          {{ loading ? '正在准备…' : '开始探索' }} <span v-if="!loading" aria-hidden="true">↗</span>
        </button>
        <span v-if="loading" class="visually-hidden" role="status">正在准备探索</span>
      </div>

      <div class="entry__demo">
        <span>内置案例</span>
        <button class="btn btn--quiet" :disabled="loading" @click="emit('builtin')">
          {{ exampleLabel }} <span aria-hidden="true">→</span>
        </button>
      </div>

      <div v-if="error" class="err" role="alert">
        <p class="err__msg">{{ error.message }}</p>
        <div class="err__actions">
          <button class="btn btn--ghost" @click="emit('retry')">重试</button>
          <button class="btn btn--ghost" @click="emit('builtin')">先用内置案例走一遍</button>
        </div>
      </div>
    </div>
    <div class="entry__art" aria-hidden="true">
      <img :src="coverArt" alt="" width="1024" height="1280" fetchpriority="high" />
    </div>
  </section>
</template>

<style scoped>
.entry {
  display: grid;
  grid-template-columns: minmax(0, .88fr) minmax(0, 1.12fr);
  gap: clamp(1.4rem, 6vw, 6.25rem);
  align-items: start;
}

.entry__page { padding-block: clamp(.5rem, 2.4vw, 2.35rem) 0; }
.entry h1 { font-size: clamp(2.75rem, 7vw, 6.15rem); line-height: 1.05; }
.entry__sub { margin: .85rem 0 clamp(1rem, 3vw, 2rem); color: var(--ink-soft); }

.entry__field { position: relative; }
.entry__field .field { margin: 0; }
.entry__field .field__input {
  display: block;
  padding: .7em .85em 1.65rem;
  background: linear-gradient(120deg, #422e31, var(--field-paper));
  border-color: var(--line-strong);
}
.entry__field .field__count {
  position: absolute;
  bottom: .35em;
  right: .8em;
  pointer-events: none;
  background: var(--field-paper);
}

.entry__material {
  margin: .25rem 0;
}

.entry__material summary {
  cursor: pointer;
  color: var(--ink-soft);
  min-height: var(--touch-size);
  padding-block: .5rem;
  font-size: .86rem;
}

.entry__actions {
  display: flex;
  align-items: center;
  margin-top: .45rem;
}

.entry__demo {
  display: flex;
  gap: .3rem .75rem;
  align-items: baseline;
  flex-wrap: wrap;
  margin-top: clamp(.9rem, 2.4vw, 1.9rem);
  padding-top: .25rem;
  border-top: 1px solid var(--line);
  font-size: .84rem;
  color: var(--accent-deep);
}

.entry__demo .btn { padding-inline: .2rem; font-size: .87rem; color: var(--ink); }

.entry__art {
  position: relative;
  min-width: 0;
  height: clamp(470px, 51vw, 705px);
  isolation: isolate;
  background: #623628;
  box-shadow: 0 22px 55px #130b10a0;
}

.entry__art::after {
  content: '';
  position: absolute;
  inset: 12px;
  border: 1px solid #ffe4bd57;
  pointer-events: none;
}

.entry__art img { width: 100%; height: 100%; object-fit: cover; object-position: 57% 55%; display: block; }

@media (max-width: 700px) {
  .entry { grid-template-columns: minmax(0, 1fr); gap: .9rem; }
  .entry h1 br { display: none; }
  .entry__page { padding-top: 0; }
  .entry__art { height: clamp(200px, 62vw, 390px); }
  .entry__art img { object-position: 55% 57%; }
  .entry__art::after { inset: 7px; }
}
</style>
