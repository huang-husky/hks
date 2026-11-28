<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  question: { type: Object, required: true }
});

const emit = defineEmits(['next-round', 'restart']);

const copyState = ref('idle'); // idle | ok | fail

const plainText = computed(() => {
  const q = props.question;
  const lines = [
    '【第一问 · 问题卡】',
    `原始好奇心：${q.interest}`,
    q.observation ? `我记下的观察：${q.observation}` : '',
    `我确认的问题：${q.question}`,
    q.nextStep ? `第一件能做的小事：${q.nextStep}` : '第一件能做的小事：（待补）'
  ];
  return lines.filter(Boolean).join('\n');
});

async function copyCard() {
  try {
    await navigator.clipboard.writeText(plainText.value);
    copyState.value = 'ok';
  } catch {
    copyState.value = 'fail';
  }
}
</script>

<template>
  <section class="qcard" aria-label="问题卡">
    <article class="qcard__sheet paper-fold">
      <header class="qcard__head">
        <p class="qcard__label">你的问题卡</p>
        <h1 class="qcard__question" data-stage-title tabindex="-1">{{ question.question }}</h1>
      </header>

      <dl class="qcard__list">
        <div class="qcard__row">
          <dt>原始好奇心</dt>
          <dd><span class="user-words">{{ question.interest }}</span></dd>
        </div>
        <div v-if="question.observation" class="qcard__row">
          <dt>我记下的观察</dt>
          <dd>{{ question.observation }}</dd>
        </div>
        <div class="qcard__row">
          <dt>第一件能做的小事</dt>
          <dd>
            <template v-if="question.nextStep">
              {{ question.nextStep }}
              <span
                v-if="question.nextStepSource === 'ai' || question.nextStepSource === 'builtin'"
                class="tag"
                :class="question.nextStepSource === 'ai' ? 'tag--ai' : 'tag--builtin'"
              >
                {{ question.nextStepSource === 'ai' ? 'AI 建议' : '内置演示数据' }}
              </span>
            </template>
            <template v-else>
              <span class="hint">还没挑好，可以让引导员追问一句再确认；也可以下一轮再补。</span>
            </template>
          </dd>
        </div>
      </dl>
    </article>

    <div class="qcard__actions">
      <button class="btn btn--primary" @click="copyCard">复制问题卡</button>
      <span class="hint" role="status">
        {{ copyState === 'ok' ? '已复制到剪贴板。' : copyState === 'fail' ? '复制没成功，可以选中下方文字复制。' : '' }}
      </span>
    </div>
    <textarea v-if="copyState === 'fail'" class="qcard__plain field__input" aria-label="问题卡文本" readonly rows="6" :value="plainText"></textarea>

    <div class="qcard__next">
      <button class="btn btn--ghost" @click="emit('next-round')">
        用这个问题开启下一轮 <span aria-hidden="true">→</span>
      </button>
      <button class="btn btn--quiet" @click="emit('restart')">换个主题重新开始</button>
    </div>
  </section>
</template>

<style scoped>
.qcard { max-width: 950px; margin-inline: auto; }

.qcard__sheet {
  padding: clamp(1.15rem, 4.6vw, 4rem);
  background: repeating-linear-gradient(transparent 0 34px, #ac83531a 34px 35px), linear-gradient(130deg, #fff6db, #efddae);
  border: 1px solid #b18c61;
  box-shadow: 6px 7px 0 #b4916740, 0 20px 45px #6e492330;
  overflow-wrap: anywhere;
  animation-duration: .55s;
}

.qcard__label { margin: 0 0 .8rem; color: #703f30; font-size: .82rem; letter-spacing: .1em; }

.qcard__head {
  border-bottom: 1px solid var(--line);
  padding-bottom: clamp(1rem, 3.6vw, 2.7rem);
  margin-bottom: 0.8rem;
}

.qcard__list {
  margin: 0;
}

.qcard__row {
  display: grid;
  gap: 0.2em;
  padding: 0.7rem 0;
  border-bottom: 1px dashed var(--line);
}

@media (min-width: 720px) {
  .qcard__row {
    grid-template-columns: 10rem 1fr;
    align-items: baseline;
  }
}

.qcard__row dt {
  color: var(--ink-soft);
  font-weight: 700;
}

.qcard__row dd {
  margin: 0;
  font-size: 1.04rem;
}

.qcard__question {
  font-size: clamp(1.8rem, 5.25vw, 4.18rem);
  line-height: 1.2;
  color: #3f2b29;
  white-space: pre-wrap;
}

.qcard__actions {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  flex-wrap: wrap;
  margin: 1.1rem 0 0.6rem;
}

.qcard__next {
  display: flex;
  gap: 0.8rem;
  flex-wrap: wrap;
  margin-top: 1.2rem;
}
</style>
