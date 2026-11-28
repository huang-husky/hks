<script setup>
const props = defineProps({
  observation: { type: String, default: '' },
  draft: { type: String, default: '' },
  reflect: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  error: { type: Object, default: null },
  offlineAvailable: { type: Boolean, default: false }
});

const emit = defineEmits([
  'update:observation',
  'update:draft',
  'ask',
  'stuck',
  'confirm',
  'retry',
  'use-offline',
  'back'
]);
</script>

<template>
  <section class="reflect" aria-labelledby="reflect-title">
    <header class="reflect__head">
      <h1 id="reflect-title" data-stage-title tabindex="-1">写下你的第一问</h1>
      <p class="hint">从刚才的观察出发，写一个你愿意亲自查证的问题。</p>
    </header>

    <div class="reflect__spread">
      <div class="reflect__sheet">
        <div class="reflect__field">
          <label class="field__label" for="reflect-observation">我观察到的 <span class="hint">（可选）</span></label>
          <textarea
            id="reflect-observation"
            class="field__input"
            rows="2"
            maxlength="400"
            :value="observation"
            placeholder="哪里和你的猜测一样，哪里不一样？"
            @input="emit('update:observation', $event.target.value)"
          ></textarea>
          <span class="field__count" aria-hidden="true">{{ observation.length }}/400</span>
        </div>

        <div class="reflect__field reflect__field--question">
          <label class="field__label" for="reflect-draft">我想查明的问题</label>
          <textarea
            id="reflect-draft"
            class="field__input"
            rows="3"
            maxlength="400"
            :value="draft"
            placeholder="例如：两款模型换到另一台手机上，谁更快会变吗？"
            @input="emit('update:draft', $event.target.value)"
          ></textarea>
          <span class="field__count" aria-hidden="true">{{ draft.length }}/400</span>
        </div>

        <button class="btn btn--primary" :disabled="!draft.trim() || loading" @click="emit('confirm')">
          确认问题卡 <span aria-hidden="true">↗</span>
        </button>
      </div>

      <aside class="reflect__margin" aria-label="写作提示">
        <div class="reflect__help">
          <button class="btn btn--quiet" @click="emit('stuck')">我还是不知道问什么</button>
          <button class="btn btn--ghost" :disabled="loading" @click="emit('ask')">
            {{ loading ? '引导员在想…' : '请引导员追问一句' }}
          </button>
        </div>
        <p class="visually-hidden" role="status">{{ loading ? '正在准备追问' : reflect ? '写作提示已显示' : '' }}</p>

        <div v-if="reflect" class="suggest paper-fold">
          <span class="tag" :class="reflect.source === 'builtin' ? 'tag--builtin' : 'tag--ai'">
            {{ reflect.source === 'builtin' ? '内置演示数据' : 'AI 建议' }}
          </span>
          <p class="suggest__reaction">{{ reflect.reaction }}</p>
          <p class="suggest__item"><b>追问一句</b>{{ reflect.followUp }}</p>
          <p class="suggest__item"><b>可以这样起笔</b>{{ reflect.hint }}</p>
          <p class="suggest__item"><b>下一步可以做</b>{{ reflect.nextStep }}</p>
        </div>

        <div v-if="error" class="err" role="alert">
          <p class="err__msg">{{ error.message }}</p>
          <p class="hint">你仍然可以写完并确认问题卡。</p>
          <div class="err__actions">
            <button class="btn btn--ghost" @click="emit('retry')">重试追问</button>
            <button v-if="offlineAvailable" class="btn btn--ghost" @click="emit('use-offline')">
              用内置演示的追问继续
            </button>
          </div>
        </div>
      </aside>
    </div>

    <button class="btn btn--quiet reflect__back" :disabled="loading" @click="emit('back')">← 回到卡片</button>
  </section>
</template>

<style scoped>
.reflect { max-width: 1130px; margin-inline: auto; }
.reflect__head { margin-bottom: clamp(1.05rem, 3vw, 2rem); }
.reflect__head .hint { margin: .65rem 0 0; }

.reflect__spread {
  display: grid;
  grid-template-columns: minmax(0, 1.95fr) minmax(0, 1fr);
  gap: clamp(.8rem, 3vw, 2.4rem);
  align-items: start;
}

.reflect__sheet {
  position: relative;
  padding: clamp(1rem, 3.2vw, 2.65rem);
  background: linear-gradient(125deg, #fffdf7, #fff9ec 80%);
  border: 1px solid var(--line);
  box-shadow: 5px 5px 0 #e5d6b9, 0 22px 36px #7a5b2f1a;
}

.reflect__sheet::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 .45rem;
  border-left: 1px solid #9a44324d;
  pointer-events: none;
}

.reflect__field { margin-bottom: 1rem; }
.reflect__field--question .field__label { font-size: 1.08rem; }
.reflect__field .field__input {
  display: block;
  line-height: 1.76rem;
  background-color: transparent;
  background-image: repeating-linear-gradient(transparent 0 calc(1.76rem - 1px), #ae9a773f calc(1.76rem - 1px) 1.76rem);
  background-origin: content-box;
  background-attachment: local;
}

.reflect__margin { min-width: 0; padding-top: .3rem; }
.reflect__help { display: grid; gap: .35rem; justify-items: start; }
.reflect__help .btn { font-size: .89rem; }
.reflect__back { margin-top: .9rem; }

.suggest {
  position: relative;
  overflow-wrap: anywhere;
  margin: 1rem 0 0;
  padding: 1rem 1.2rem;
  border-left: 2px solid #6d8d79;
  background: #e4ece0;
  box-shadow: 3px 4px 0 #80907824;
}

.suggest__reaction { font-weight: 600; }
.suggest__item { margin: .65rem 0 0; font-size: .9rem; }
.suggest__item b { display: block; color: #345c53; font-size: .78rem; }

@media (max-width: 760px) {
  .reflect__spread { grid-template-columns: minmax(0, 1fr); }
  .reflect__help { display: flex; flex-wrap: wrap; gap: .35rem 1rem; }
}
</style>
