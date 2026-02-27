// 领航员计划 · 移动端脚本（与桌面版同源数据，不依赖后端）

document.addEventListener('DOMContentLoaded', () => {
  setupMobileTabs();
  setupRadarCharts();
  setupMobileTasksAndState();
  setupMobileAiToolbar();
});

// ---- 公共数据结构（与桌面版保持一致思想） ----

const MOBILE_RADAR_DIMENSIONS = [
  '学术基础',
  '数字工具 / AI',
  '沟通表达',
  '领导协作',
  '自驱执行',
  '职业探索',
  '商业理解',
  '英语与表达'
];

let mobileRadarScores = [4, 4, 4, 4, 4, 4, 4, 4];
let mobileEvidenceRecords = [];
let mobilePoints = 0;

const MOBILE_TASK_LIBRARY = [
  {
    id: 'ai-notes-obsidian-1',
    category: 'ai',
    title: '用 Obsidian/Notion 建立 1 个课程知识库',
    time: '20 分钟',
    skills: [
      { dimension: '数字工具 / AI', delta: 3, label: '数字工具 +3' },
      { dimension: '自驱执行', delta: 1, label: '自驱执行 +1' }
    ]
  },
  {
    id: 'ai-prompt-note-1',
    category: 'ai',
    title: '为 1 门课程设计 3 条高质量学习 Prompt',
    time: '25 分钟',
    skills: [
      { dimension: '数字工具 / AI', delta: 3, label: 'Prompt 设计 +3' },
      { dimension: '职业探索', delta: 1, label: '职业探索 +1' }
    ]
  },
  {
    id: 'english-shadowing-1',
    category: 'academic',
    title: '跟读 5 分钟英文演讲并录音对比',
    time: '15 分钟',
    skills: [
      { dimension: '英语与表达', delta: 3, label: '口语表达 +3' },
      { dimension: '沟通表达', delta: 1, label: '沟通表达 +1' }
    ]
  },
  {
    id: 'career-info-interview-1',
    category: 'career',
    title: '设计 5 个信息访谈问题并采访 1 位学长/前辈',
    time: '40 分钟',
    skills: [
      { dimension: '职业探索', delta: 3, label: '职业探索 +3' },
      { dimension: '沟通表达', delta: 2, label: '沟通表达 +2' }
    ]
  },
  {
    id: 'leadership-retro-1',
    category: 'soft',
    title: '复盘一次团队协作经历并写出改进方案',
    time: '25 分钟',
    skills: [
      { dimension: '领导协作', delta: 3, label: '领导协作 +3' },
      { dimension: '自驱执行', delta: 1, label: '自驱执行 +1' }
    ]
  }
];

// ---- Tab 切换 ----

function setupMobileTabs() {
  const buttons = Array.from(document.querySelectorAll('.mobile-tab-btn'));
  const sections = {
    'war-room': document.getElementById('tab-war-room'),
    market: document.getElementById('tab-market'),
    ability: document.getElementById('tab-ability'),
    achievement: document.getElementById('tab-achievement')
  };

  function activate(tab) {
    Object.entries(sections).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('hidden', key !== tab);
    });
    buttons.forEach((btn) => {
      const t = btn.getAttribute('data-tab');
      if (t === tab) {
        btn.classList.remove('text-slate-400');
        btn.classList.add('text-emerald-600');
      } else {
        btn.classList.remove('text-emerald-600');
        btn.classList.add('text-slate-400');
      }
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      activate(tab);
    });
  });

  activate('war-room');
}

// ---- 雷达图 ----

let radarMiniInstance = null;
let radarMainInstance = null;

function setupRadarCharts() {
  const mini = document.getElementById('mobile-radar-mini');
  const main = document.getElementById('mobile-radar-main');
  if (!mini || !main || typeof echarts === 'undefined') return;

  radarMiniInstance = echarts.init(mini);
  radarMainInstance = echarts.init(main);

  const baseOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    radar: {
      indicator: MOBILE_RADAR_DIMENSIONS.map((name) => ({ name, max: 10 })),
      radius: '70%',
      splitNumber: 4,
      axisName: {
        color: '#64748b',
        fontSize: 9
      },
      splitLine: {
        lineStyle: { color: ['#e2e8f0', '#cbd5f5'] }
      },
      splitArea: {
        areaStyle: { color: ['#f8fafc', '#e2e8f0'] }
      },
      axisLine: { lineStyle: { color: '#e2e8f0' } }
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: mobileRadarScores,
            areaStyle: { color: 'rgba(34,197,94,0.25)' },
            lineStyle: { color: '#22c55e' },
            itemStyle: { color: '#22c55e' }
          }
        ]
      }
    ]
  };

  radarMiniInstance.setOption(baseOption);
  radarMainInstance.setOption(baseOption);

  window.addEventListener('resize', () => {
    radarMiniInstance && radarMiniInstance.resize();
    radarMainInstance && radarMainInstance.resize();
  });
}

function updateMobileRadar(scores) {
  mobileRadarScores = scores.map((v) => Math.max(0, Math.min(10, Number(v) || 0)));
  [radarMiniInstance, radarMainInstance].forEach((inst) => {
    if (!inst) return;
    const opt = inst.getOption();
    opt.series[0].data[0].value = mobileRadarScores;
    inst.setOption(opt);
  });
  refreshMobileRecommendation();
}

// ---- 任务、积分与证据链 ----

function recommendTasksByRadarMobile(scores, count = 3) {
  const maxScore = 10;
  const gaps = scores.map((score, index) => ({
    index,
    name: MOBILE_RADAR_DIMENSIONS[index],
    gap: maxScore - (Number(score) || 0)
  }));
  gaps.sort((a, b) => b.gap - a.gap);
  const weakNames = new Set(gaps.slice(0, 3).map((d) => d.name));

  const scored = MOBILE_TASK_LIBRARY.map((task) => {
    let impact = 0;
    (task.skills || []).forEach((effect) => {
      if (weakNames.has(effect.dimension)) {
        impact += effect.delta;
      }
    });
    return { task, impact };
  }).filter((t) => t.impact > 0);

  scored.sort((a, b) => b.impact - a.impact);
  return scored.slice(0, count).map((s) => s.task);
}

function setupMobileTasksAndState() {
  const todayContainer = document.getElementById('mobile-today-tasks');
  const marketList = document.getElementById('mobile-market-list');
  const evidenceList = document.getElementById('mobile-evidence-list');
  const pointsSpan = document.getElementById('mobile-points');
  const streakSpan = document.getElementById('mobile-streak');

  if (!todayContainer || !marketList) return;

  // 简单日任务：取推荐任务的前 3 个
  const todayTasks = recommendTasksByRadarMobile(mobileRadarScores, 3).map((task) => ({
    ...task,
    done: false
  }));

  function renderToday() {
    todayContainer.innerHTML = '';
    if (!todayTasks.length) {
      const p = document.createElement('p');
      p.className = 'text-[11px] text-slate-500';
      p.textContent = '今日暂未生成任务，可前往「广场」领取微任务。';
      todayContainer.appendChild(p);
      return;
    }

    todayTasks.forEach((task, index) => {
      const row = document.createElement('label');
      row.className =
        'flex items-start gap-2 rounded-xl border border-surface-200 bg-white px-2.5 py-2';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'mt-0.5 h-3 w-3';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => {
        todayTasks[index].done = checkbox.checked;
        handleMobileTaskCompletion(todayTasks[index]);
      });

      const content = document.createElement('div');
      const title = document.createElement('p');
      title.className = 'text-[11px] text-slate-800';
      title.textContent = task.title;
      const meta = document.createElement('p');
      meta.className = 'text-[10px] text-slate-400 mt-0.5';
      meta.textContent = `预计时间：${task.time}`;

      content.appendChild(title);
      content.appendChild(meta);
      row.appendChild(checkbox);
      row.appendChild(content);
      todayContainer.appendChild(row);
    });
  }

  function renderMarket() {
    marketList.innerHTML = '';
    const tasks = recommendTasksByRadarMobile(mobileRadarScores, 5);
    if (!tasks.length) {
      const p = document.createElement('p');
      p.className = 'text-[11px] text-slate-500';
      p.textContent = '当前还没有推荐任务，请先完成一次初始评估或今天的任务。';
      marketList.appendChild(p);
      return;
    }

    tasks.forEach((task) => {
      const card = document.createElement('div');
      card.className =
        'rounded-xl border border-surface-200 bg-white px-2.5 py-2.5 space-y-1';

      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      const title = document.createElement('p');
      title.className = 'text-[11px] text-slate-900';
      title.textContent = task.title;
      const time = document.createElement('span');
      time.className =
        'text-[10px] px-1.5 py-0.5 rounded-full bg-surface-100 text-slate-500 border border-surface-200';
      time.textContent = task.time;
      head.appendChild(title);
      head.appendChild(time);

      const tags = document.createElement('div');
      tags.className = 'flex flex-wrap gap-1';
      (task.skills || []).forEach((effect) => {
        const tag = document.createElement('span');
        tag.className =
          'px-1.5 py-0.5 rounded-full bg-emerald-50 text-[10px] text-emerald-700 border border-emerald-100';
        tag.textContent = `${effect.dimension} · ${effect.label}`;
        tags.appendChild(tag);
      });

      const btn = document.createElement('button');
      btn.className =
        'mt-1.5 w-full text-center px-2 py-1 rounded-full bg-emerald-500 text-white text-[11px]';
      btn.textContent = '加入今日作战';
      btn.addEventListener('click', () => {
        const exists = todayTasks.some((t) => t.id === task.id);
        if (!exists) {
          todayTasks.push({ ...task, done: false });
          renderToday();
        }
      });

      card.appendChild(head);
      card.appendChild(tags);
      card.appendChild(btn);
      marketList.appendChild(card);
    });
  }

  function renderEvidence() {
    if (!evidenceList) return;
    evidenceList.innerHTML = '';
    if (!mobileEvidenceRecords.length) {
      const p = document.createElement('p');
      p.className = 'text-[11px] text-slate-500';
      p.textContent = '还没有记录。完成上方任务后，这里会生成「技能 +N」的证据链。';
      evidenceList.appendChild(p);
      return;
    }
    const latest = mobileEvidenceRecords.slice(-5).reverse();
    latest.forEach((record) => {
      const row = document.createElement('div');
      row.className =
        'rounded-lg border border-surface-200 bg-white px-2 py-1.5';
      const title = document.createElement('p');
      title.className = 'text-[11px] text-slate-800';
      title.innerHTML = `${record.dimension} <span class="text-emerald-600 font-semibold">+${record.delta}</span>`;
      const meta = document.createElement('p');
      meta.className = 'text-[10px] text-slate-500 mt-0.5';
      meta.textContent = `因为完成了「${record.taskTitle}」 · ${record.label}`;
      row.appendChild(title);
      row.appendChild(meta);
      evidenceList.appendChild(row);
    });
  }

  function renderBadges() {
    const badgesContainer = document.getElementById('achv-badges');
    const pointsEl = document.getElementById('achv-points');
    if (!badgesContainer || !pointsEl) return;

    pointsEl.textContent = mobilePoints;

    const totalTasks = mobileEvidenceRecords.length;
    const badges = [
      {
        id: 'start',
        name: '启航徽章',
        desc: '完成第 1 个带技能标签的微任务',
        unlocked: totalTasks >= 1
      },
      {
        id: 'streak3',
        name: '执行者徽章',
        desc: '累计完成 5 个微任务',
        unlocked: totalTasks >= 5
      },
      {
        id: 'allrounder',
        name: '多维成长徽章',
        desc: '至少 4 个维度有加分记录',
        unlocked:
          new Set(mobileEvidenceRecords.map((r) => r.dimension)).size >= 4
      }
    ];

    badgesContainer.innerHTML = '';
    badges.forEach((badge) => {
      const item = document.createElement('div');
      item.className =
        'flex items-center gap-2 px-2.5 py-2 rounded-xl border ' +
        (badge.unlocked
          ? 'border-amber-300 bg-amber-50'
          : 'border-surface-200 bg-surface-100');

      const icon = document.createElement('div');
      icon.className =
        'h-7 w-7 rounded-full flex items-center justify-center text-sm ' +
        (badge.unlocked ? 'bg-amber-400 text-white' : 'bg-slate-200 text-slate-500');
      icon.textContent = '🏅';

      const text = document.createElement('div');
      const title = document.createElement('p');
      title.className =
        'text-[11px] ' + (badge.unlocked ? 'text-slate-900' : 'text-slate-500');
      title.textContent = badge.name;
      const desc = document.createElement('p');
      desc.className = 'text-[10px] text-slate-500';
      desc.textContent = badge.desc;

      text.appendChild(title);
      text.appendChild(desc);
      item.appendChild(icon);
      item.appendChild(text);
      badgesContainer.appendChild(item);
    });
  }

  function updateHeaderStats() {
    const pointsEl = document.getElementById('mobile-points');
    const streakEl = document.getElementById('mobile-streak');
    if (pointsEl) pointsEl.textContent = mobilePoints;
    if (streakEl) streakEl.textContent = 1; // MVP 简化：默认认为今天有执行
  }

  function handleMobileTaskCompletion(task) {
    if (!task.done) return;
    const timestamp = new Date();
    const skills = task.skills || [];
    if (!skills.length) return;

    skills.forEach((effect) => {
      mobileEvidenceRecords.push({
        dimension: effect.dimension,
        delta: effect.delta,
        label: effect.label,
        taskTitle: task.title,
        at: timestamp
      });
      mobilePoints += effect.delta; // 简单规则：技能 +N 即积分 +N
    });

    renderEvidence();
    renderBadges();
    updateHeaderStats();
  }

  window.handleMobileTaskCompletion = handleMobileTaskCompletion;

  renderToday();
  renderMarket();
  renderEvidence();
  renderBadges();
  updateHeaderStats();
  refreshMobileRecommendation();
}

function refreshMobileRecommendation() {
  const textEl = document.getElementById('mobile-recommend-text');
  if (!textEl) return;
  const tasks = recommendTasksByRadarMobile(mobileRadarScores, 1);
  if (!tasks.length) {
    textEl.textContent = '先完成一次初始评估或任意一个微任务，我会根据你的短板推荐更合适的下一步行动。';
    return;
  }
  const task = tasks[0];
  const mainDim = (task.skills && task.skills[0] && task.skills[0].dimension) || '某项能力';
  textEl.textContent = `检测到你的「${mainDim}」还有提升空间，推荐今日任务：${task.title}（预计 ${task.time}）。`;
}

// ---- 顶部 AI 控制台：离线引导对话 ----

function setupMobileAiToolbar() {
  const input = document.getElementById('ai-query-input');
  const button = document.getElementById('ai-query-button');
  const panel = document.getElementById('ai-interview-panel');
  const messagesEl = document.getElementById('ai-interview-messages');
  const closeBtn = document.getElementById('ai-interview-close');
  if (!input || !button || !panel || !messagesEl) return;

  button.addEventListener('click', () => {
    const value = input.value.trim();
    if (!value) {
      input.focus();
      return;
    }
    panel.classList.remove('hidden');
    messagesEl.innerHTML = '';

    const q = document.createElement('div');
    q.className =
      'bg-brand-900/80 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-100';
    q.textContent = `你：${value}`;

    const a = document.createElement('div');
    a.className =
      'mt-2 bg-white/90 border border-surface-200 rounded-lg px-2 py-1.5 text-[11px] text-slate-800 whitespace-pre-line';
    a.textContent =
      '离线教练提示：\n' +
      '1）先把你的问题拆成「可以在 15–30 分钟内完成」的一件小事，例如：整理 1 段经历 / 找 1 篇案例 / 和 1 个人聊一聊。\n' +
      '2）想一想，这件小事完成后，哪一项能力会有 +1（比如「沟通表达」「自驱执行」「职业探索」）。\n' +
      '3）把这件事写成一句「今日作战」，并在完成后在下方任务中勾选，这样它就会进入你的证据链和成长值。';

    messagesEl.appendChild(q);
    messagesEl.appendChild(a);
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      panel.classList.add('hidden');
    });
  }
}

