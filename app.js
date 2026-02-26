// 领航员计划 · 前端主脚本

document.addEventListener('DOMContentLoaded', () => {
  setupOnboardingSteps();
  setupSoftSkillSliders();
  setupRadarChart();
  setupViewSwitching();
  setupTaskSupplyStation();
  setupEvidenceChain();
  setupAiToolbarPlaceholder();
});

function setupOnboardingSteps() {
  const steps = Array.from(document.querySelectorAll('.onboarding-step'));
  const indicator = document.getElementById('onboarding-step-indicator');
  const progressBar = document.getElementById('onboarding-progress-bar');
  const prevBtn = document.getElementById('onboarding-prev');
  const nextBtn = document.getElementById('onboarding-next');
  const submitBtn = document.getElementById('onboarding-submit');
  const form = document.getElementById('onboarding-form');
  const hint = document.getElementById('onboarding-hint');

  let currentStep = 1;
  const totalSteps = steps.length;

  function updateView() {
    steps.forEach(step => {
      const stepNum = Number(step.getAttribute('data-step'));
      step.classList.toggle('hidden', stepNum !== currentStep);
    });

    indicator.textContent = `步骤 ${currentStep} / ${totalSteps}`;
    progressBar.style.width = `${(currentStep / totalSteps) * 100}%`;
    prevBtn.disabled = currentStep === 1;

    if (currentStep === totalSteps) {
      nextBtn.classList.add('hidden');
      submitBtn.classList.remove('hidden');
      hint.textContent = '点击下方按钮，生成你的 8 维技能雷达图';
    } else {
      nextBtn.classList.remove('hidden');
      submitBtn.classList.add('hidden');
      hint.textContent = '填写完成后将自动生成 8 维技能雷达图';
    }
  }

  prevBtn.addEventListener('click', () => {
    if (currentStep > 1) {
      currentStep -= 1;
      updateView();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (currentStep < totalSteps) {
      currentStep += 1;
      updateView();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // 这里可以做简单的本地映射，先生成一组占位雷达数据
    const radarScores = deriveInitialRadarScores(data);
    updateRadarChart(radarScores);

    startSoftSkillInterview(data, radarScores);

    // 简单提示
    hint.textContent = '初始评估已完成，可在右侧查看雷达小地图。';
  });

  updateView();
}

function setupSoftSkillSliders() {
  const fields = ['soft_communication', 'soft_leadership', 'soft_execution'];
  fields.forEach((name) => {
    const input = document.querySelector(`input[name="${name}"]`);
    const valueEl = document.getElementById(`${name}_value`);
    if (!input || !valueEl) return;
    input.addEventListener('input', () => {
      valueEl.textContent = input.value;
    });
  });
}

// 占位的 8 维能力标签
const RADAR_DIMENSIONS = [
  '学术基础',
  '数字工具 / AI',
  '沟通表达',
  '领导协作',
  '自驱执行',
  '职业探索',
  '商业理解',
  '英语与表达'
];

let radarChartInstance = null;
let currentRadarScores = [4, 4, 4, 4, 4, 4, 4, 4];
let evidenceRecords = [];

function setupRadarChart() {
  const container = document.getElementById('radar-chart');
  if (!container || typeof echarts === 'undefined') return;

  radarChartInstance = echarts.init(container);

  const option = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    radar: {
      indicator: RADAR_DIMENSIONS.map((name) => ({
        name,
        max: 10
      })),
      center: ['50%', '55%'],
      radius: '70%',
      splitNumber: 5,
      axisName: {
        color: '#cbd5f5',
        fontSize: 10
      },
      splitLine: {
        lineStyle: {
          color: ['#1e293b', '#0f172a']
        }
      },
      splitArea: {
        areaStyle: {
          color: ['rgba(15,23,42,0.9)', 'rgba(15,23,42,0.6)']
        }
      },
      axisLine: {
        lineStyle: {
          color: '#1e293b'
        }
      }
    },
    series: [
      {
        name: '初始画像',
        type: 'radar',
        data: [
          {
            value: currentRadarScores,
            areaStyle: {
              color: 'rgba(56,189,248,0.35)'
            },
            lineStyle: {
              color: '#38bdf8'
            },
            itemStyle: {
              color: '#38bdf8'
            }
          }
        ]
      }
    ]
  };

  radarChartInstance.setOption(option);

  window.addEventListener('resize', () => {
    radarChartInstance && radarChartInstance.resize();
  });
}

function updateRadarChart(scores) {
  if (!radarChartInstance) return;
  const clamped = scores.map((v) => Math.max(0, Math.min(10, Number(v) || 0)));

  const currentOption = radarChartInstance.getOption();
  currentOption.series[0].data[0].value = clamped;
  radarChartInstance.setOption(currentOption);
  currentRadarScores = clamped;

  if (window._taskSupply && typeof window._taskSupply.refresh === 'function') {
    window._taskSupply.refresh();
  }
}

// 根据表单数据简单推导一组初始能力值（占位逻辑，可以后续接入 AI 调整）
function deriveInitialRadarScores(data) {
  const gpa = Number(data.gpa || 0) || 0;
  const gpaScore = Math.max(0, Math.min(10, (gpa / 4) * 10));

  let academicBase = gpaScore;
  let aiSkill = 4;
  let communication = 5;
  let leadership = 5;
  let execution = 5;
  let career = 4;
  let business = 4;
  let english = 4;

  const awardsRaw = data.awards;
  const awards = Array.isArray(awardsRaw) ? awardsRaw : awardsRaw ? [awardsRaw] : [];

  if (awards.includes('programming')) {
    aiSkill += 2;
    execution += 1;
  }
  if (awards.includes('math')) {
    academicBase += 1.5;
  }
  if (awards.includes('business') || awards.includes('finance')) {
    business += 2;
    career += 1;
  }
  if (awards.includes('english')) {
    english += 2;
    communication += 1;
  }

  const softCommunication = Number(data.soft_communication || 5);
  const softLeadership = Number(data.soft_leadership || 5);
  const softExecution = Number(data.soft_execution || 5);

  communication = (communication + softCommunication) / 2;
  leadership = (leadership + softLeadership) / 2;
  execution = (execution + softExecution) / 2;

  return [
    academicBase,
    aiSkill,
    communication,
    leadership,
    execution,
    career,
    business,
    english
  ];
}

function setupViewSwitching() {
  const buttons = Array.from(document.querySelectorAll('button[data-view]'));
  const taskList = document.getElementById('task-list');
  const progressLabel = document.getElementById('progress-label');
  const progressValue = document.getElementById('progress-value');
  const progressBar = document.getElementById('progress-bar');

  if (!buttons.length || !taskList) return;

  let currentView = 'daily';

  const mockTasksByView = {
    daily: [
      {
        id: 'daily-reflection-1',
        title: '5 分钟复盘今天课程收获',
        time: '5 分钟',
        done: false,
        skillEffects: []
      },
      {
        id: 'daily-resume-1',
        title: '整理 1 个竞赛/项目要点到简历草稿',
        time: '15 分钟',
        done: false,
        skillEffects: []
      },
      {
        id: 'daily-english-1',
        title: '阅读 2 页英文专业资料 / 公众号',
        time: '10 分钟',
        done: false,
        skillEffects: []
      }
    ],
    weekly: [
      {
        id: 'weekly-mock-interview-1',
        title: '完成一次模拟面试并记录复盘',
        time: '40 分钟',
        done: false,
        skillEffects: []
      },
      {
        id: 'weekly-portfolio-1',
        title: '搭建个人作品集文档雏形',
        time: '1-2 小时',
        done: false,
        skillEffects: []
      }
    ],
    monthly: [
      {
        id: 'monthly-competition-1',
        title: '完成 1 场高质量学科竞赛或项目实践',
        time: '半天+',
        done: false,
        skillEffects: []
      },
      {
        id: 'monthly-report-1',
        title: '输出 1 篇与目标行业相关的长文 / 报告',
        time: '半天+',
        done: false,
        skillEffects: []
      }
    ]
  };

  let currentTasks = mockTasksByView[currentView];

  function renderTasks() {
    taskList.innerHTML = '';

    if (!currentTasks.length) {
      const p = document.createElement('p');
      p.className = 'text-[11px] text-slate-500';
      p.textContent = '暂无任务。后续将根据雷达图短板为你自动生成微任务清单。';
      taskList.appendChild(p);
      updateProgress();
      return;
    }

    currentTasks.forEach((task, index) => {
      const item = document.createElement('label');
      item.className =
        'flex items-start gap-2 bg-brand-900/70 border border-slate-800 rounded-lg px-2.5 py-2 text-[11px] cursor-pointer hover:border-accent-500';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'mt-0.5 h-3 w-3';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => {
        currentTasks[index].done = checkbox.checked;
        updateProgress();
        handleTaskCompletionChange(currentTasks[index]);
      });

      const content = document.createElement('div');

      const title = document.createElement('div');
      title.className = 'text-slate-100';
      title.textContent = task.title;

      const meta = document.createElement('div');
      meta.className = 'text-[10px] text-slate-500 mt-0.5';
      meta.textContent = `预计时间：${task.time}`;

      content.appendChild(title);
      content.appendChild(meta);

      item.appendChild(checkbox);
      item.appendChild(content);
      taskList.appendChild(item);
    });

    updateProgress();
  }

  function updateProgress() {
    const total = currentTasks.length;
    const completed = currentTasks.filter((t) => t.done).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    let label = '今日执行进度';
    if (currentView === 'weekly') label = '本周里程碑进度';
    if (currentView === 'monthly') label = '本月目标进度';

    progressLabel.textContent = label;
    progressValue.textContent = `${completed} / ${total} · ${percentage}%`;
    progressBar.style.width = `${percentage}%`;
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.getAttribute('data-view');
      if (view === currentView) return;
      currentView = view;

      buttons.forEach((b) => {
        if (b.getAttribute('data-view') === view) {
          b.classList.add('bg-accent-500', 'text-brand-900', 'font-semibold');
        } else {
          b.classList.remove('bg-accent-500', 'text-brand-900', 'font-semibold');
        }
      });

      currentTasks = mockTasksByView[view] || [];
      renderTasks();
    });
  });

  renderTasks();

  window._growthWarRoom = {
    addTaskToDailyFromSupplyStation(task) {
      const dailyTasks = mockTasksByView.daily;
      const exists = dailyTasks.some((t) => t.id === task.id);
      if (!exists) {
        dailyTasks.push({
          id: task.id,
          title: task.title,
          time: task.time,
          done: false,
          skillEffects: task.skills || []
        });
      }

      if (currentView === 'daily') {
        currentTasks = dailyTasks;
        renderTasks();
      }
    }
  };
}

function handleTaskCompletionChange(task) {
  if (!task.done || !Array.isArray(task.skillEffects) || !task.skillEffects.length) return;

  const timestamp = new Date();

  task.skillEffects.forEach((effect) => {
    evidenceRecords.push({
      dimension: effect.dimension,
      delta: effect.delta,
      label: effect.label,
      taskTitle: task.title,
      at: timestamp
    });
  });

  if (window._evidenceChain && typeof window._evidenceChain.refresh === 'function') {
    window._evidenceChain.refresh();
  }
}

const TASK_LIBRARY = [
  {
    id: 'ai-notes-obsidian-1',
    category: 'ai',
    title: '用 Obsidian/Notion 建立 1 个课程知识库',
    time: '20 分钟',
    skills: [
      { dimension: '数字工具 / AI', delta: 3, label: '数字工具 +3' },
      { dimension: '自驱执行', delta: 1, label: '自驱执行 +1' }
    ],
    deliverable: '提交一个包含至少 3 门课程的知识库截图或链接。'
  },
  {
    id: 'ai-prompt-note-1',
    category: 'ai',
    title: '为 1 门课程设计 3 条高质量学习 Prompt',
    time: '25 分钟',
    skills: [
      { dimension: '数字工具 / AI', delta: 3, label: 'Prompt 设计 +3' },
      { dimension: '职业探索', delta: 1, label: '职业探索 +1' }
    ],
    deliverable: '整理 3 条 Prompt 及对应 AI 输出截图，存入你的学习文档。'
  },
  {
    id: 'academic-accounting-1',
    category: 'academic',
    title: '完成 5 道基础会计分录练习',
    time: '30 分钟',
    skills: [
      { dimension: '商业理解', delta: 3, label: '会计基础 +3' },
      { dimension: '学术基础', delta: 1, label: '学术基础 +1' }
    ],
    deliverable: '完成题目并拍照/截图，记录常见错误与修正。'
  },
  {
    id: 'academic-math-inequality-1',
    category: 'academic',
    title: '推导 3 个常见不等式并写出应用例子',
    time: '30 分钟',
    skills: [
      { dimension: '学术基础', delta: 3, label: '数学思维 +3' },
      { dimension: '自驱执行', delta: 1, label: '自驱执行 +1' }
    ],
    deliverable: '整理推导过程和 1 个真实应用场景到学习笔记。'
  },
  {
    id: 'english-shadowing-1',
    category: 'academic',
    title: '跟读 5 分钟英文演讲并录音对比',
    time: '15 分钟',
    skills: [
      { dimension: '英语与表达', delta: 3, label: '口语表达 +3' },
      { dimension: '沟通表达', delta: 1, label: '沟通表达 +1' }
    ],
    deliverable: '保留原音频与自己录音，写 3 句反思。'
  },
  {
    id: 'career-info-interview-1',
    category: 'career',
    title: '设计 5 个信息访谈问题并询问 1 位学长/前辈',
    time: '40 分钟',
    skills: [
      { dimension: '职业探索', delta: 3, label: '职业探索 +3' },
      { dimension: '沟通表达', delta: 2, label: '沟通表达 +2' }
    ],
    deliverable: '记录访谈要点和 3 条行动启发。'
  },
  {
    id: 'leadership-retro-1',
    category: 'soft',
    title: '复盘一次团队协作经历并写出改进方案',
    time: '25 分钟',
    skills: [
      { dimension: '领导协作', delta: 3, label: '领导协作 +3' },
      { dimension: '自驱执行', delta: 1, label: '自驱执行 +1' }
    ],
    deliverable: '输出 1 页 A4 的复盘文档，包含问题-原因-改进方案。'
  }
];

function recommendTasksByRadar(scores, count = 4) {
  const maxScore = 10;
  const gaps = scores.map((score, index) => ({
    index,
    name: RADAR_DIMENSIONS[index],
    gap: maxScore - (Number(score) || 0)
  }));

  gaps.sort((a, b) => b.gap - a.gap);
  const topDimensions = gaps.slice(0, 3);
  const weakNames = new Set(topDimensions.map((d) => d.name));

  const scored = TASK_LIBRARY.map((task) => {
    let impact = 0;
    task.skills.forEach((effect) => {
      if (weakNames.has(effect.dimension)) {
        impact += effect.delta;
      }
    });
    return { task, impact };
  }).filter((entry) => entry.impact > 0);

  scored.sort((a, b) => b.impact - a.impact);

  return scored.slice(0, count).map((entry) => entry.task);
}

function setupTaskSupplyStation() {
  const listEl = document.getElementById('task-supply-list');
  const refreshBtn = document.getElementById('refresh-recommendations');
  if (!listEl) return;

  function renderFromCurrentScores() {
    listEl.innerHTML = '';

    const candidates = recommendTasksByRadar(currentRadarScores, 4);

    if (!candidates.length) {
      const p = document.createElement('p');
      p.className = 'text-[11px] text-slate-500';
      p.textContent = '当前还没有可推荐的任务，请先完成上方的初始评估。';
      listEl.appendChild(p);
      return;
    }

    candidates.forEach((task) => {
      const card = document.createElement('div');
      card.className =
        'bg-brand-900/70 border border-slate-800 rounded-lg px-2.5 py-2 text-[11px] space-y-1.5';

      const header = document.createElement('div');
      header.className = 'flex items-center justify-between gap-2';

      const title = document.createElement('div');
      title.className = 'text-slate-100';
      title.textContent = task.title;

      const time = document.createElement('span');
      time.className =
        'px-1.5 py-0.5 rounded-full bg-brand-800 text-[10px] text-slate-300 border border-slate-700';
      time.textContent = task.time;

      header.appendChild(title);
      header.appendChild(time);

      const tags = document.createElement('div');
      tags.className = 'flex flex-wrap gap-1';

      task.skills.forEach((effect) => {
        const tag = document.createElement('span');
        tag.className =
          'px-1.5 py-0.5 rounded-full bg-brand-800 text-[10px] text-emerald-300 border border-emerald-500/40';
        tag.textContent = `${effect.dimension} · ${effect.label}`;
        tags.appendChild(tag);
      });

      const deliverable = document.createElement('p');
      deliverable.className = 'text-[10px] text-slate-400';
      deliverable.textContent = `交付成果：${task.deliverable}`;

      const footer = document.createElement('div');
      footer.className = 'flex items-center justify-between pt-1';

      const hint = document.createElement('span');
      hint.className = 'text-[10px] text-slate-500';
      hint.textContent = '完成后将为相关维度加分，并写入证据链。';

      const addBtn = document.createElement('button');
      addBtn.className =
        'px-2 py-0.5 rounded-full bg-accent-500 text-brand-900 text-[10px] font-semibold hover:bg-accent-400';
      addBtn.textContent = '加入今日执行';
      addBtn.addEventListener('click', () => {
        if (window._growthWarRoom && typeof window._growthWarRoom.addTaskToDailyFromSupplyStation === 'function') {
          window._growthWarRoom.addTaskToDailyFromSupplyStation(task);
        }
      });

      footer.appendChild(hint);
      footer.appendChild(addBtn);

      card.appendChild(header);
      card.appendChild(tags);
      card.appendChild(deliverable);
      card.appendChild(footer);

      listEl.appendChild(card);
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      renderFromCurrentScores();
    });
  }

  window._taskSupply = {
    refresh: renderFromCurrentScores
  };

  renderFromCurrentScores();
}

function setupEvidenceChain() {
  const container = document.getElementById('evidence-list');
  if (!container) return;

  function render() {
    container.innerHTML = '';

    if (!evidenceRecords.length) {
      const p = document.createElement('p');
      p.className = 'text-[11px] text-slate-500';
      p.textContent = '还没有记录。完成带有技能标签的任务后，这里会显示你的加分轨迹。';
      container.appendChild(p);
      return;
    }

    const latest = evidenceRecords.slice(-5).reverse();

    latest.forEach((record) => {
      const row = document.createElement('div');
      row.className =
        'bg-brand-800/80 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px]';

      const main = document.createElement('div');
      main.className = 'flex items-center justify-between gap-2';

      const left = document.createElement('div');

      const title = document.createElement('div');
      title.className = 'text-slate-200';
      title.innerHTML = `${record.dimension} <span class="text-emerald-400 font-semibold">+${record.delta}</span>`;

      const reason = document.createElement('div');
      reason.className = 'text-[10px] text-slate-400';
      reason.textContent = `因为你完成了「${record.taskTitle}」 · ${record.label}`;

      left.appendChild(title);
      left.appendChild(reason);

      const time = document.createElement('span');
      time.className = 'text-[10px] text-slate-500 whitespace-nowrap';
      time.textContent = formatShortTime(record.at);

      main.appendChild(left);
      main.appendChild(time);

      row.appendChild(main);
      container.appendChild(row);
    });
  }

  window._evidenceChain = {
    refresh: render
  };

  render();
}

function formatShortTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hour = d.getHours().toString().padStart(2, '0');
  const minute = d.getMinutes().toString().padStart(2, '0');
  return `${month}月${day}日 ${hour}:${minute}`;
}

function setupAiToolbarPlaceholder() {
  const input = document.getElementById('ai-query-input');
  const button = document.getElementById('ai-query-button');
  if (!input || !button) return;

  button.addEventListener('click', () => {
    const value = input.value.trim();
    if (!value) {
      input.focus();
      return;
    }

    handleAiToolbarQuery(value);
  });
}

async function handleAiToolbarQuery(queryText) {
  const panel = document.getElementById('ai-interview-panel');
  const messagesEl = document.getElementById('ai-interview-messages');
  const closeBtn = document.getElementById('ai-interview-close');
  if (!panel || !messagesEl) return;

  panel.classList.remove('hidden');
  messagesEl.innerHTML = '';

  const questionBlock = document.createElement('div');
  questionBlock.className =
    'bg-brand-900/80 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-200';
  questionBlock.textContent = `你：${queryText}`;

  messagesEl.appendChild(questionBlock);

  const answerBlock = document.createElement('div');
  answerBlock.className =
    'mt-2 bg-brand-900/80 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-200 whitespace-pre-line';
  answerBlock.textContent =
    '（离线占位回答）\n' +
    '当前未连接在线大模型，但你可以按下面三个角度自问自答：\n' +
    '1）如果把这个问题缩小到今天，可以立刻做哪一件 5-15 分钟的小事？\n' +
    '2）这件事完成后，哪一项技能会 +1？（例如「沟通表达」「自驱执行」）\n' +
    '3）怎么用一两句话，把这个行动写成你的「证据链」记录？';

  messagesEl.appendChild(answerBlock);

  if (closeBtn) {
    closeBtn.onclick = () => {
      panel.classList.add('hidden');
    };
  }
}

function buildGeminiInterviewPrompt(profile, radarScores) {
  const lines = [];
  lines.push('你是一个面向中国大学生的职业与成长教练，需要通过 3-5 个问题进一步评估学生的软技能与成长潜力。');
  lines.push('请使用口语化但专业的中文，问题要具体、可操作，并且避免一次问多个无关问题。');
  lines.push('');
  lines.push('【基本档案】');
  lines.push(`学校/院系：${profile.school || '未填写'}`);
  lines.push(`专业：${profile.major || '未填写'}，年级：${profile.grade || '未填写'}`);
  lines.push(`GPA：${profile.gpa || '未填写'}，成绩分位：${profile.rank || '未填写'}`);
  lines.push('');
  if (profile.highlight) {
    lines.push('【自述的代表性经历】');
    lines.push(profile.highlight);
    lines.push('');
  }
  lines.push('【当前 8 维雷达】');
  RADAR_DIMENSIONS.forEach((name, index) => {
    lines.push(`${name}：${Math.round((radarScores[index] ?? 0) * 10) / 10} / 10`);
  });
  lines.push('');
  lines.push('请直接输出问题列表，每个问题前加「Q1:」「Q2:」这样的前缀，不要输出其他解释。');

  return lines.join('\n');
}

function startSoftSkillInterview(profile, radarScores) {
  const panel = document.getElementById('ai-interview-panel');
  const messagesEl = document.getElementById('ai-interview-messages');
  const closeBtn = document.getElementById('ai-interview-close');
  if (!panel || !messagesEl) return;

  panel.classList.remove('hidden');
  messagesEl.innerHTML = '';

  const intro = document.createElement('div');
  intro.className =
    'bg-brand-900/80 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-200';
  intro.textContent =
    '我会基于你刚才填写的信息，提出几组问题，帮你把「软技能」拆解为具体的行为和场景。你可以按自己的节奏逐条回答。';

  messagesEl.appendChild(intro);

  // 离线示例问题（不依赖任何外部 API）
  const questionsBlock = document.createElement('div');
  questionsBlock.className =
    'mt-2 bg-brand-900/80 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-200 whitespace-pre-line';
  questionsBlock.textContent =
    '示例访谈问题（离线版）：\n' +
    'Q1：回想最近一次你需要和别人合作完成任务（课程作业 / 竞赛 / 社团活动都可以），你具体做了哪些事情来推动团队往前走？\n\n' +
    'Q2：在这件事里，有没有一个让你感到「卡住」或「很难沟通」的瞬间？当时你是怎么处理的，如果再来一次你会怎么改进？\n\n' +
    'Q3：请举一个你自己「主动找机会」而不是「被老师 / 学长安排」的行动例子，这件事说明了你哪一方面的自驱力？\n\n' +
    'Q4：结合上面的故事，你觉得自己目前最想强化的软技能是哪一项？为什么？（比如：沟通表达 / 领导协作 / 自驱执行）';

  messagesEl.appendChild(questionsBlock);

  if (closeBtn) {
    closeBtn.onclick = () => {
      panel.classList.add('hidden');
    };
  }
}

