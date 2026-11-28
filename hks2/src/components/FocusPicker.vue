<script setup>
import { ref } from 'vue';

const props = defineProps({
  focusOptions: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: Object, default: null }
});

const emit = defineEmits(['choose', 'back', 'retry']);

const custom = ref('');
const selected = ref(null);

function chooseOption(option) {
  selected.value = option.id;
  emit('choose', option.label);
}

function submitCustom() {
  const text = custom.value.trim();
  if (!text || props.loading) return;
  selected.value = null;
  emit('choose', text);
}
</script>

<template>
  <section class="focus" aria-labelledby="focus-title">
    <header class="focus__head">
      <h1 id="focus-title" data-stage-title tabindex="-1">先挑一个切口</h1>
      <p class="hint">从你最想观察的一件事开始。</p>
    </header>

    <div class="focus__options" aria-label="切口建议" role="group">
      <button
        v-for="opt in focusOptions"
        :key="opt.id"
        class="focus-card"
        :class="{ 'is-selected': selected === opt.id }"
        :disabled="loading"
        @click="chooseOption(opt)"
      >
        <span class="focus-card__label">{{ opt.label }}</span>
        <span class="focus-card__hook">{{ opt.hook }}</span>
        <span class="focus-card__arrow" aria-hidden="true">↗</span>
      </button>
    </div>

    <form class="focus__custom" @submit.prevent="submitCustom">
      <label for="focus-custom">写一个自己的切口</label>
      <input
        id="focus-custom"
        v-model="custom"
        class="field__input"
        maxlength="200"
        placeholder="具体到一个现象、一次经历或一个例子"
      />
      <button type="submit" class="btn btn--ghost" :disabled="!custom.trim() || loading">
        用这个切口 <span aria-hidden="true">→</span>
      </button>
    </form>

    <p v-if="loading" class="hint" role="status">正在准备这个切口…</p>

    <button class="btn btn--quiet focus__back" :disabled="loading" @click="emit('back')">
      ← 重新写我的兴趣
    </button>

    <div v-if="error" class="err" role="alert">
      <p class="err__msg">{{ error.message }}</p>
      <div class="err__actions">
        <button class="btn btn--ghost" @click="emit('retry')">重试</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.focus { max-width: 1050px; margin-inline: auto; }
.focus__head { margin-bottom: clamp(1.2rem, 4vw, 2.7rem); }
.focus__head .hint { margin: .65rem 0 0; }

.focus__options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 315px), 1fr));
  gap: clamp(.85rem, 3vw, 2.2rem);
  margin-bottom: clamp(1.15rem, 3vw, 2rem);
}

.focus-card {
  --option-tint: #2a4956;
  --option-shadow: #24334a;
  position: relative;
  display: grid;
  gap: .65em;
  align-content: start;
  justify-items: start;
  text-align: left;
  background: linear-gradient(140deg, var(--option-tint), var(--option-shadow) 83%);
  border: 1px solid var(--line);
  min-height: clamp(10rem, 19vw, 15rem);
  padding: clamp(1.15rem, 2.6vw, 2rem) clamp(1.05rem, 3vw, 2.4rem) 3rem;
  color: var(--ink);
  box-shadow: 6px 7px 0 #10192380;
  overflow-wrap: anywhere;
  transition: transform .2s var(--ease), border-color .2s var(--ease), box-shadow .2s var(--ease);
}

.focus-card:nth-child(even) { --option-tint: #294743; --option-shadow: #1d343a; }

.focus-card::before {
  content: '';
  position: absolute;
  inset: auto 0 0 auto;
  width: 1.1rem;
  aspect-ratio: 1;
  background: linear-gradient(135deg, #d1e6dd4d 50%, #13242e 50%);
  pointer-events: none;
}

.focus-card:hover:not(:disabled), .focus-card.is-selected {
  border-color: var(--accent);
  box-shadow: 8px 9px 0 #101923a5;
}

.focus-card:hover:not(:disabled) { transform: translateY(-3px); }
.focus-card:active:not(:disabled), .focus-card.is-selected { transform: translateY(1px); }

.focus-card__label {
  font: 700 clamp(1.3rem, 3vw, 2rem)/1.35 var(--font-reading);
}

.focus-card__arrow {
  position: absolute;
  bottom: .72rem;
  left: clamp(1.05rem, 3vw, 2.4rem);
  width: 1.7rem;
  height: 1.45rem;
  text-align: center;
  color: var(--accent);
  line-height: 1.45rem;
}

.focus-card.is-selected .focus-card__arrow::after {
  content: '';
  position: absolute;
  inset: 0 -.08rem;
  border: 1.5px solid currentColor;
  border-radius: 54% 48% 54% 41%;
  rotate: -14deg;
  animation: ink-circle .28s var(--ease) both;
}

@keyframes ink-circle {
  from { clip-path: inset(0 100% 0 0); }
  to { clip-path: inset(0); }
}

.focus-card__hook {
  color: var(--ink-soft);
  font-size: 0.92rem;
  line-height: 1.6;
}

.focus__custom {
  display: grid;
  max-width: 42rem;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: .35rem .65rem;
  align-items: stretch;
}

.focus__custom label { grid-column: 1 / -1; font-size: .88rem; }
.focus__custom .field__input, .focus__custom .btn { font-size: .86rem; }

.focus__back {
  margin-top: 0.4rem;
}

@media (max-width: 600px) {
  .focus-card { min-height: 7.8rem; }
  .focus__custom { grid-template-columns: 1fr; justify-items: start; }
}
</style>
