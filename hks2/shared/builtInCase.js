// 内置案例：固定 ID、固定演示数字，由程序控制，不依赖模型。
// 前端离线走完整流程时读这里；服务端在 reflect 阶段按同一 ID 装载给模型看的上下文。
export const BUILTIN_CASE_ID = 'model-speed-demo';

export const builtinCase = {
  id: BUILTIN_CASE_ID,
  entryLabel: '为什么有的 AI 模型跑得更快？',
  entryInterest: '我只听说过小模型，想知道它为什么有时会更快。',
  card: {
    title: '模型越小，识图就越快吗',
    scene: '设想同一部手机、同样大的一张照片、同一种计时方式，面前是两款虚构的识图模型 A 和 B。',
    terms: [
      {
        name: '参数量',
        meaning: '模型里可调整的数字有多少，常被拿来直觉地表示模型的大小。',
        example: 'A 有 200 万个参数，B 有 350 万个。只看这一列，B 更大。'
      },
      {
        name: '推理延迟',
        meaning: '模型处理一次输入、给出结果所用的时间。',
        example: '识别同一张照片，从开始到出结果的那段时间，就是这一次的延迟。'
      }
    ],
    activity: {
      question: '只看参数量，你猜哪一款在这台手机上处理得更快？',
      options: [
        { id: 'A', label: 'A' },
        { id: 'B', label: 'B' }
      ],
      reveal: '这组示例里 B 的参数更多，但一次识图用时更短。单看参数量，无法得出设备上的实际速度。',
      lesson: '参数量和推理延迟是两件事。哪种结构或实现造成了差异，需要进一步验证。'
    },
    materialId: null,
    source: 'builtin'
  },
  demoTable: {
    caption: '同一部手机 · 同样输入尺寸 · 同样计时方式（内置演示数据）',
    rows: [
      { id: 'A', name: '模型 A', params: '200 万', latency: '80 ms' },
      { id: 'B', name: '模型 B', params: '350 万', latency: '25 ms' }
    ]
  }
};

// 服务端把内置样例按固定 ID 装载给模型阅读的上下文（含揭晓数字）。
export const builtinModelActivity = {
  question: builtinCase.card.activity.question,
  options: builtinCase.card.activity.options,
  reveal: builtinCase.card.activity.reveal,
  lesson: builtinCase.card.activity.lesson,
  demoData: 'A：参数量 200 万，推理延迟 80 ms；B：参数量 350 万，推理延迟 25 ms（演示数字，同设备、同输入、同计时）',
  source: 'builtin',
  materialId: null
};

// 离线追问兜底：按猜测给出固定反馈，全部标注「内置演示数据」。
export function offlineReflect(guess) {
  const reaction =
    guess === 'B'
      ? '你猜 B 更快，和这组演示数字一致；值得留意的是 B 的参数更多。'
      : guess === 'A'
        ? '你原本猜 A 更快（参数更少），演示数字里 A 的用时反而更长。'
        : '你先选了“我还不知道”。揭晓后可以并排看两列数字：参数量和延迟并不一致。';
  return {
    stage: 'reflect',
    source: 'builtin',
    reaction,
    followUp: '换一台手机再看时，你希望两台手机都处理同一张图，还是各测自己的常用照片？',
    hint: '在两台不同的手机上，用同一张______进行识图，比较______是否仍然更快。',
    nextStep: '先找一份同时写清手机型号、输入尺寸和推理耗时的公开测试记录。',
    materialId: null
  };
}
