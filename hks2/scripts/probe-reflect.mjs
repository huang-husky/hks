// reflect 多场景探针：同一张 AI 生成的卡片，换不同观察，验证追问是否变化
const card = {
  question: '同一座馆，空场和坐满观众时，拍手的回声会一样明显吗？',
  options: [{ id: 'A', label: '差不多，回声由场馆结构和大小决定' }, { id: 'B', label: '不一样，人和座椅会吸走并打散声音' }],
  reveal: '这是思想实验。设想座椅软、观众多，反射变弱，回声容易被吸收；场馆越大越空，返回的声音越可能清楚。',
  lesson: '回声强弱不只看空间大小，还和里面有什么东西有关。',
  source: 'ai',
  materialId: null
};

const scenarios = [
  { guess: 'A', observation: '我原本选 A，觉得回声就是场馆决定的，和里面坐不坐人没关系。' },
  { guess: 'B', observation: '我猜 B，揭晓里说"座椅软、观众多"，那换成硬座椅呢？' },
  { guess: 'unsure', observation: '' }
];

async function run(s, i) {
  const payload = {
    stage: 'reflect',
    interest: '雨天的体育馆里，为什么拍手回声明显？',
    focus: '',
    activity: card,
    caseId: null,
    guess: s.guess,
    observation: s.observation,
    draft: '',
    material: null
  };
  const t0 = Date.now();
  const r = await fetch('http://localhost:8787/api/tutor', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const j = await r.json();
  console.log(`--- 场景 ${i + 1} guess=${s.guess} obs=${s.observation.slice(0, 25)} --- ${Date.now() - t0} ms`);
  if (j.error) { console.log('ERROR:', j.error); return; }
  console.log('reaction :', j.data.reaction);
  console.log('followUp :', j.data.followUp);
  console.log('hint     :', j.data.hint);
  console.log('nextStep :', j.data.nextStep);
}

for (let i = 0; i < scenarios.length; i++) {
  await run(scenarios[i], i);
}
