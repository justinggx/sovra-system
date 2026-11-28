/**
 * SOVRA系统 · Shadow DOM 控制面板（PC 16:9 可缩放宽屏 + 移动端底部抽屉 + 六套主题预览 + 技能确认卡）
 * Author: 棠栀 Talia
 */

import {
  BLINDBOX_DRAWS,
  BLINDBOX_REROLL_COST,
  CONTRACT_EXAMPLES,
  CONTRACT_TIERS,
  MASK_DURATIONS,
  MASK_EXTEND_COST,
  MASK_EXTEND_FLOORS,
  MASK_TEMPLATES,
  MODES,
  REBATE_EXAMPLES,
  REBATE_TIERS,
  getContractTier,
  getFieldLabel,
  getMode,
  getRebateTier,
  getSkillById,
  getSkillCost,
} from './modes.js?v=2.9.0';
import {
  DEFAULT_FONT_SIZE,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  TASK_PACKS,
  effectiveCost,
  exportUserConfig,
  getAllPersonas,
} from './presets.js?v=2.9.0';
import { THEME_LIST, buildPanelCSS, getTheme } from './themes.js?v=2.9.0';

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PRESET_BATCH_SIZE = 5;
const FEATURE_PRESETS = {
  contract: {
    title: '选一条灵感，或自己写',
    items: CONTRACT_EXAMPLES,
    fields: text => ({ contractText: text }),
  },
  mask: {
    title: '挑一个马甲，或自定义',
    items: MASK_TEMPLATES,
    fields: ({ name, aura, disguise }) => ({ maskName: name, maskAura: aura, maskDisguise: disguise }),
  },
  rebate: {
    title: '选一条挥霍企划，或自己写',
    items: REBATE_EXAMPLES,
    fields: plan => ({ rebatePlan: plan }),
  },
};

const MODE_UI = {
  truth: {
    icon: '◈',
    recommended: true,
    fitFor: '适合：想看穿他嘴硬背后的真心与微表情',
    howTo: '攒积分 → 点技能 → 下一楼揭开他藏不住的真话与破绽',
  },
  butterfly: {
    icon: '✧',
    fitFor: '适合：想当幕后导演，亲手触发意外、失言或修罗场',
    howTo: '攒积分 → 选个转折事件 → 下一楼剧情自然改道',
  },
  contract: {
    icon: '⚡',
    fitFor: '适合：想反客为主，亲手给他下达必须照做的命令',
    howTo: '选一条命令 → 定强度与期限 → 他下一楼就会身不由己地照做',
  },
  persona: {
    icon: '♛',
    fitFor: '适合：想披上高光或反差马甲，玩限时掉马修罗场',
    howTo: '挑个马甲 → 选持续楼层 → 立即以新身份惊艳登场',
  },
  danmaku: {
    icon: '≋',
    recommended: true,
    fitFor: '适合：喜欢热闹陪伴，看实时活人观众嗑糖支招',
    howTo: '每楼免费刷屏观众弹幕 · 也可花少量积分召唤弹幕雨与锦囊',
  },
  rebate: {
    icon: '❖',
    fitFor: '适合：想爽快花专款惊艳全场，触发高倍积分返利',
    howTo: '选挥霍企划 → 选消费档位 → 下一楼花完立刻赚回翻倍积分',
  },
  blindbox: {
    icon: '✦',
    fitFor: '适合：喜欢随机惊喜，抽 2–3 楼趣味规则词条加料',
    howTo: '花少量积分抽盲盒 → 获得随机限时剧情规则，即刻融入互动',
  },
};

export function createPrismPanel(controller) {
  let root = null;
  let shadow = null;
  let panel = null;
  let hostToastEl = null;
  let open = false;
  let tab = 'skills';
  let openSelectId = null;
  let moreOpen = false;
  let confirmSkillId = null;
  let showTaskInfo = false;
  let notice = '';
  let noticeTimer = null;
  let listeners = [];
  const presetBatches = {};
  const pendingExportUrls = new Map();

  const draft = {
    contractText: '',
    contractTier: 'light',
    contractDuration: 2,
    maskName: '',
    maskAura: '',
    maskDisguise: '',
    maskDurationId: 'mask_short',
    rebatePlan: '',
    rebateTier: 'spree_small',
    rebateDuration: 2,
    newPersonaName: '',
    newPersonaPrompt: '',
    newTaskCat: '自定义',
    newTaskPts: 10,
    newTaskText: '',
    showAddPersona: false,
    showAddTask: false,
  };

  const mobileQuery = window.matchMedia?.('(pointer: coarse)');

  function isPhoneDevice() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const uaMobile = /iPhone|iPod|Android.*Mobile|Mobile Safari|Windows Phone/i.test(navigator.userAgent || '');
    const coarseSmall = Boolean(mobileQuery?.matches) && Math.min(w, h) <= 560;
    return uaMobile || coarseSmall || w <= 820 || h <= 500;
  }

  function isLandscapePhone() {
    return isPhoneDevice() && window.innerWidth > window.innerHeight && window.innerHeight <= 520;
  }

  function resolveLayout(settings) {
    if (isPhoneDevice()) return 'portrait';
    if (settings.layoutPreference === 'portrait') return 'portrait';
    return 'wide';
  }

  function syncHostToast(settings) {
    if (!hostToastEl) return;
    const show = Boolean(notice && !open);
    hostToastEl.hidden = !show;
    if (show) {
      hostToastEl.dataset.theme = settings?.theme || 'emerald';
      hostToastEl.textContent = notice;
    }
  }

  function toast(msg) {
    notice = String(msg || '');
    clearTimeout(noticeTimer);
    noticeTimer = null;
    syncHostToast(controller.getSettings());
    render();
    if (notice) {
      noticeTimer = setTimeout(() => {
        noticeTimer = null;
        notice = '';
        syncHostToast(controller.getSettings());
        render();
      }, 5200);
    }
  }

  function clearTransientEffects() {
    clearTimeout(noticeTimer);
    noticeTimer = null;
    notice = '';
    confirmSkillId = null;
    moreOpen = false;
    for (const [url, timer] of pendingExportUrls) {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
    }
    pendingExportUrls.clear();
  }

  function leaveTopLayer() {
    if (!root?.hasAttribute('popover')) return;
    try {
      if (root.matches(':popover-open')) root.hidePopover();
    } catch (_) {}
    root.removeAttribute('popover');
  }

  function syncViewportLayer(mobile) {
    if (!root) return;
    const parent = mobile ? document.documentElement : document.body;
    if (root.parentElement !== parent) {
      leaveTopLayer();
      parent.append(root);
    }
    root.dataset.mobile = String(mobile);
    root.dataset.open = String(open);
    if (mobile && typeof root.showPopover === 'function') {
      root.setAttribute('popover', 'manual');
      try {
        const shown = root.matches(':popover-open');
        if (open && !shown) root.showPopover();
        else if (!open && shown) root.hidePopover();
      } catch (_) {
        leaveTopLayer();
      }
    } else {
      leaveTopLayer();
    }
  }

  function fitPanel() {
    if (!panel || !root) return;
    const settings = controller.getSettings();
    const phone = isPhoneDevice();
    const layout = resolveLayout(settings);
    panel.dataset.layout = layout;
    panel.dataset.landscapePhone = String(isLandscapePhone());
    syncViewportLayer(phone);
    if (panel.hidden) return;

    // 真实手机端使用原生贴底抽屉，清除行内定位以免覆盖 CSS 底部定位
    if (phone) {
      panel.style.width = '';
      panel.style.height = '';
      panel.style.left = '';
      panel.style.top = '';
      panel.style.transform = '';
      return;
    }

    if (layout === 'portrait') {
      panel.style.width = '';
      panel.style.height = '';
      if (!settings.panelPosition) {
        panel.style.left = '50%';
        panel.style.top = '50%';
        panel.style.transform = 'translate(-50%, -50%)';
        return;
      }
    } else if (settings.panelSize) {
      const maxW = Math.max(720, window.innerWidth - 24);
      const maxH = Math.max(460, window.innerHeight - 24);
      panel.style.width = `${Math.max(720, Math.min(maxW, settings.panelSize.width))}px`;
      panel.style.height = `${Math.max(460, Math.min(maxH, settings.panelSize.height))}px`;
    } else {
      panel.style.width = '';
      panel.style.height = '';
    }

    const pos = settings.panelPosition;
    if (!pos) {
      panel.style.left = '50%';
      panel.style.top = '50%';
      panel.style.transform = 'translate(-50%, -50%)';
      return;
    }
    const r = panel.getBoundingClientRect();
    const w = r.width || (layout === 'wide' ? 1000 : 416);
    const h = r.height || (layout === 'wide' ? 610 : 720);
    const left = Math.max(8, Math.min(Math.max(8, window.innerWidth - w - 8), pos.left));
    const top = Math.max(8, Math.min(Math.max(8, window.innerHeight - h - 8), pos.top));
    panel.style.transform = 'none';
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  function renderCustomSelect({ id, value, options, compact = false, disabled = false, up = false }) {
    const isOpen = openSelectId === id && !disabled;
    const current = options.find(o => String(o.value) === String(value)) || options[0];
    return `
      <div class="p-select ${compact ? 'compact' : ''} ${isOpen ? 'open' : ''}" data-select-id="${esc(id)}" data-up="${up ? 'true' : 'false'}">
        <button type="button" class="p-select-trigger" data-select-toggle="${esc(id)}" aria-expanded="${isOpen}" ${disabled ? 'disabled' : ''}>
          <span class="p-select-val">${esc(current?.label || '')}</span>
          <svg class="p-select-caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 6l4 4 4-4"/>
          </svg>
        </button>
        ${
          isOpen
            ? `
          <div class="p-select-menu" role="listbox">
            ${options
              .map(opt => {
                const selected = String(opt.value) === String(value);
                return `
                <button type="button" class="p-select-opt ${selected ? 'selected' : ''}" role="option" aria-selected="${selected}" data-select-pick="${esc(id)}" data-select-value="${esc(opt.value)}">
                  <span class="p-select-opt-main">
                    <span class="p-select-opt-label">${esc(opt.label)}</span>
                    ${opt.sub ? `<span class="p-select-opt-sub">${esc(opt.sub)}</span>` : ''}
                  </span>
                  ${selected ? '<span class="p-select-check" aria-hidden="true">✦</span>' : ''}
                </button>
              `;
              })
              .join('')}
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function renderOnboarding(theme) {
    return `
      <div class="onboarding-overlay" role="dialog" aria-label="首次使用选择系统">
        <div class="p-bg-layer" aria-hidden="true"></div>
        ${theme.svgWide}
        ${theme.svgPortrait}
        <div class="onboarding-inner">
          <div class="onboarding-head">
            <div>
              <h2 class="onboarding-title">欢迎使用 SOVRA系统 · 选一个首发玩法</h2>
              <p class="onboarding-sub">七套独立系统，随时可在「设置」里自由切换，不影响当前聊天进度：</p>
            </div>
            <button type="button" class="close-btn" data-action="skip-onboarding" aria-label="稍后选择并关闭">×</button>
          </div>
          <div class="onboarding-grid">
            ${Object.values(MODES)
              .map(m => {
                const ui = MODE_UI[m.id] || { icon: '✦', fitFor: m.tagline };
                return `
              <button type="button" class="onboarding-card" data-onboarding-mode="${m.id}">
                <div class="onboarding-card-top">
                  <span class="onboarding-name-wrap">
                    <span class="skill-icon-badge" aria-hidden="true">${esc(ui.icon)}</span>
                    <span>${esc(m.name)}</span>
                  </span>
                  ${ui.recommended ? '<span class="onboarding-rec-badge">新手推荐</span>' : ''}
                </div>
                <p>${esc(ui.fitFor)}</p>
              </button>
            `;
              })
              .join('')}
          </div>
          <div class="onboarding-steps" aria-label="三步玩法说明">
            <div class="onboarding-step">
              <span class="step-num">1</span>
              <div><strong>正常聊天赚分</strong><small>互动自动达成任务加分</small></div>
            </div>
            <div class="onboarding-step">
              <span class="step-num">2</span>
              <div><strong>花分使用技能</strong><small>或给对方下达命令与马甲</small></div>
            </div>
            <div class="onboarding-step">
              <span class="step-num">3</span>
              <div><strong>下一楼立刻生效</strong><small>不满意重 roll 自动退分</small></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function shufflePresetBatch(kind) {
    const previous = presetBatches[kind] || [];
    const pool = FEATURE_PRESETS[kind].items
      .map((_, index) => index)
      .filter(index => !previous.includes(index));
    const count = Math.min(PRESET_BATCH_SIZE, pool.length);
    for (let i = 0; i < count; i++) {
      const pick = i + Math.floor(Math.random() * (pool.length - i));
      [pool[i], pool[pick]] = [pool[pick], pool[i]];
    }
    presetBatches[kind] = pool.slice(0, count);
  }

  function presetSelected(kind, index) {
    const { items, fields } = FEATURE_PRESETS[kind];
    return Object.entries(fields(items[index])).every(([key, value]) => draft[key] === value);
  }

  function renderFeaturePresets(kind, stepNum = 1) {
    const { title, items } = FEATURE_PRESETS[kind];
    if (!presetBatches[kind]) shufflePresetBatch(kind);
    return `
      <section class="feature-presets" data-preset-library="${kind}" aria-label="${title}">
        <div class="step-heading">
          <span class="step-label"><span class="step-num">${stepNum}</span><span>${title}</span></span>
          <button type="button" class="text-action-btn preset-refresh" data-refresh-presets="${kind}">↻ 换一批</button>
        </div>
        <div class="feature-presets-list">
          ${presetBatches[kind].map(index => {
            const preset = items[index];
            const selected = presetSelected(kind, index);
            const label = kind === 'mask'
              ? `<strong>${esc(preset.name)}</strong><span>${esc(preset.aura)}</span>`
              : `<span>${esc(preset)}</span>`;
            return `
              <button type="button" class="feature-preset ${selected ? 'active' : ''}"
                data-preset-index="${index}" aria-pressed="${selected}">
                <span class="feature-preset-body">${label}</span>
                <span class="feature-preset-check" aria-hidden="true">✓</span>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function syncStickyHint() {
    const hintEl = panel?.querySelector('[data-sticky-hint]');
    if (!hintEl) return;
    const kind = hintEl.dataset.stickyHint;
    let ready = false;
    if (kind === 'contract') ready = Boolean(draft.contractText.trim());
    else if (kind === 'mask') ready = Boolean(draft.maskName.trim() && draft.maskAura.trim());
    else if (kind === 'rebate') ready = Boolean(draft.rebatePlan.trim());
    hintEl.textContent = ready ? '已填好内容，点右侧按钮即可生效' : '先在上方点选一条灵感，或自己写';
  }

  function syncPresetSelection() {
    const library = panel?.querySelector('[data-preset-library]');
    if (library) {
      const kind = library.dataset.presetLibrary;
      for (const btn of library.querySelectorAll('[data-preset-index]')) {
        const selected = presetSelected(kind, Number(btn.dataset.presetIndex));
        btn.classList.toggle('active', selected);
        btn.setAttribute('aria-pressed', String(selected));
      }
    }
    syncStickyHint();
  }

  function renderTaskProgressStrip(view, compact = false) {
    if (!view) return '';
    const total = view.tasks.length;
    const doneCount = view.tasks.filter(t => t.done).length;
    const openPts = view.tasks.filter(t => !t.done).reduce((sum, t) => sum + t.points, 0);
    const dots = view.tasks
      .map(t => `<i class="${t.done ? 'done' : ''}" aria-hidden="true"></i>`)
      .join('');
    return `
      <button type="button" class="task-strip" data-tab="tasks" title="查看任务赚取积分">
        <span class="task-strip-left">
          <span class="task-dots">${dots}</span>
          <span>${compact ? `任务 ${doneCount}/${total}` : `本组任务 ${doneCount}/${total}`}${openPts > 0 ? ` · +${openPts}P` : ' · 已全部达成'}</span>
        </span>
        <span class="task-strip-cta">${compact ? '赚分 →' : '做任务 →'}</span>
      </button>
    `;
  }

  function renderContractSection(view, settings, canAct) {
    const active = view.activeContract;
    if (active) {
      const tier = getContractTier(active.tier);
      const pct = Math.max(0, Math.min(100, Math.round((active.remaining / Math.max(1, active.duration)) * 100)));
      const urgent = active.remaining <= 1;
      return `
        <section class="feature-box">
          <div class="feature-title">
            <span>强制命令执行中 · ${esc(tier.name)}</span>
            <small>剩余 ${active.remaining} / ${active.duration} 楼</small>
          </div>
          <div class="countdown-bar"><div class="countdown-fill ${urgent ? 'urgent' : ''}" style="width:${pct}%"></div></div>
          <div style="line-height:1.6;color:var(--p-text);">「${esc(active.text)}」</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
            <button class="pill-btn primary" data-action="contract-done" data-id="${esc(active.id)}" ${!canAct ? 'disabled' : ''}>手动确认完成</button>
            <button class="pill-btn danger" data-action="contract-cancel" data-id="${esc(active.id)}" ${!canAct ? 'disabled' : ''}>${active.elapsed === 0 ? '撤回并退分' : '中止命令'}</button>
          </div>
        </section>
      `;
    }

    return `
      <section class="feature-box is-form">
        <div class="feature-title">
          <span>向对方下达强制命令</span>
          <small>限期内身不由己执行</small>
        </div>
        ${renderFeaturePresets('contract', 1)}
        <div class="feature-custom">
          <label for="prism-contract-text" class="feature-custom-title">或自己写一条强制命令</label>
          <textarea class="field-textarea" id="prism-contract-text" data-draft="contractText" placeholder="想让对方做什么？">${esc(draft.contractText)}</textarea>
        </div>
        <div class="step-heading">
          <span class="step-label"><span class="step-num">2</span><span>选命令强度</span></span>
        </div>
        <div class="tier-grid">
          ${CONTRACT_TIERS.map(t => {
            const cost = effectiveCost(t.cost, settings);
            return `
              <button type="button" class="tier-opt ${draft.contractTier === t.id ? 'active' : ''}" data-contract-tier="${t.id}" title="${esc(t.desc)}">
                <strong>${esc(t.name)}</strong>
                <span>${cost} P</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="inline-form-row" style="justify-content:space-between;">
          <span class="step-label" style="font-size:calc(12.5px * var(--prism-scale, 1));font-weight:600;">
            <span class="step-num">3</span><span>完成期限</span>
          </span>
          ${renderCustomSelect({
            id: 'contractDuration',
            value: draft.contractDuration,
            compact: true,
            up: true,
            options: [1, 2, 3, 4].map(n => ({ value: n, label: `${n} 楼内完成` })),
          })}
        </div>
      </section>
    `;
  }

  function renderMaskSection(view, settings, canAct) {
    const active = view.activeMask;
    if (active) {
      const pct = Math.max(0, Math.min(100, Math.round((active.remaining / Math.max(1, active.duration)) * 100)));
      const urgent = active.remaining <= 1;
      const extendCost = effectiveCost(MASK_EXTEND_COST, settings);
      return `
        <section class="feature-box">
          <div class="feature-title">
            <span>马甲生效中 · ${esc(active.name)}</span>
            <small>${urgent ? '最后 1 楼 · 即将失效' : `剩余 ${active.remaining} / ${active.duration} 楼`}</small>
          </div>
          <div class="countdown-bar"><div class="countdown-fill ${urgent ? 'urgent' : ''}" style="width:${pct}%"></div></div>
          <div style="font-size:calc(12.5px * var(--prism-scale, 1));color:var(--p-muted);line-height:1.55;">
            <div><strong style="color:var(--p-text);">身份光环：</strong>${esc(active.aura)}</div>
            <div style="margin-top:4px;"><strong style="color:var(--p-text);">伪装细节：</strong>${esc(active.disguise)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
            <button class="pill-btn primary" data-action="mask-extend" ${!canAct || view.available < extendCost ? 'disabled' : ''}>续费 +${MASK_EXTEND_FLOORS}楼 (${extendCost}P)</button>
            <button class="pill-btn danger" data-action="mask-dismiss" ${!canAct ? 'disabled' : ''}>${active.elapsed === 0 ? '卸下并退分' : '提前卸马甲'}</button>
          </div>
        </section>
      `;
    }

    return `
      <section class="feature-box is-form">
        <div class="feature-title">
          <span>披上限时高光马甲</span>
          <small>按 AI 回复楼层精准倒计时</small>
        </div>
        ${renderFeaturePresets('mask', 1)}
        <div class="feature-custom" role="group" aria-labelledby="prism-mask-custom-title">
          <div id="prism-mask-custom-title" class="feature-custom-title">或自定义你的专属马甲</div>
          <input class="field-input" data-draft="maskName" aria-label="马甲名称" value="${esc(draft.maskName)}" placeholder="马甲名称（如：隐世幕后掌权人）" />
          <textarea class="field-textarea" style="min-height:50px;" data-draft="maskAura" aria-label="身份光环" placeholder="身份光环与人物气场…">${esc(draft.maskAura)}</textarea>
          <input class="field-input" data-draft="maskDisguise" aria-label="外在伪装特征" value="${esc(draft.maskDisguise)}" placeholder="外在伪装特征（可选，留空自动补全）" />
        </div>
        <div class="step-heading">
          <span class="step-label"><span class="step-num">2</span><span>选持续楼层</span></span>
        </div>
        <div class="tier-grid two">
          ${MASK_DURATIONS.map(d => {
            const cost = effectiveCost(d.cost, settings);
            return `
              <button type="button" class="tier-opt ${draft.maskDurationId === d.id ? 'active' : ''}" data-mask-dur="${d.id}" title="${esc(d.desc)}">
                <strong>${esc(d.name)}</strong>
                <span>${cost} P</span>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function renderRebateSection(view, settings, canAct) {
    const active = view.activeRebate;
    if (active) {
      const tier = getRebateTier(active.tier);
      const pct = Math.max(0, Math.min(100, Math.round((active.remaining / Math.max(1, active.duration)) * 100)));
      const urgent = active.remaining <= 1;
      return `
        <section class="feature-box">
          <div class="feature-title">
            <span>神豪专款生效中 · ${esc(tier.name)}</span>
            <small>完成返利 +${active.reward} P · 剩 ${active.remaining}/${active.duration} 楼</small>
          </div>
          <div class="countdown-bar"><div class="countdown-fill ${urgent ? 'urgent' : ''}" style="width:${pct}%"></div></div>
          <div style="line-height:1.6;color:var(--p-text);">「${esc(active.plan)}」</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
            <button class="pill-btn primary" data-action="rebate-done" data-id="${esc(active.id)}" ${!canAct ? 'disabled' : ''}>手动领返利 (+${active.reward}P)</button>
            <button class="pill-btn danger" data-action="rebate-cancel" data-id="${esc(active.id)}" ${!canAct ? 'disabled' : ''}>${active.elapsed === 0 ? '取消并退启动费' : '中止企划'}</button>
          </div>
        </section>
      `;
    }

    return `
      <section class="feature-box is-form">
        <div class="feature-title">
          <span>发起专款挥霍企划</span>
          <small>花完立刻触发高倍返利</small>
        </div>
        ${renderFeaturePresets('rebate', 1)}
        <div class="feature-custom">
          <label for="prism-rebate-plan" class="feature-custom-title">或自己写一条挥霍企划</label>
          <textarea class="field-textarea" id="prism-rebate-plan" data-draft="rebatePlan" placeholder="准备把这笔专款花在哪里？">${esc(draft.rebatePlan)}</textarea>
        </div>
        <div class="step-heading">
          <span class="step-label"><span class="step-num">2</span><span>选消费档位</span></span>
        </div>
        <div class="tier-grid">
          ${REBATE_TIERS.map(t => {
            const cost = effectiveCost(t.cost, settings);
            return `
              <button type="button" class="tier-opt ${draft.rebateTier === t.id ? 'active' : ''}" data-rebate-tier="${t.id}" title="${esc(t.desc)}">
                <strong>${esc(t.name)}</strong>
                <span>${cost}P → +${t.reward}P</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="inline-form-row" style="justify-content:space-between;">
          <span class="step-label" style="font-size:calc(12.5px * var(--prism-scale, 1));font-weight:600;">
            <span class="step-num">3</span><span>挥霍时限</span>
          </span>
          ${renderCustomSelect({
            id: 'rebateDuration',
            value: draft.rebateDuration,
            compact: true,
            up: true,
            options: [1, 2, 3].map(n => ({ value: n, label: `${n} 楼内完成` })),
          })}
        </div>
      </section>
    `;
  }

  function renderStickyActionBar(active, state, view, settings, generating) {
    if (!active || tab !== 'skills' || !view) return '';
    const mode = getMode(state.mode);
    const canAct = !generating;

    if (mode.hasContractForm && !view.activeContract) {
      const tier = getContractTier(draft.contractTier);
      const cost = effectiveCost(tier.cost, settings);
      const ready = Boolean(draft.contractText.trim());
      return `
        <div class="sticky-action-bar">
          <div class="sticky-action-meta">
            <span class="sticky-action-summary">已选：${esc(tier.name)} · ${draft.contractDuration} 楼内</span>
            <span class="sticky-action-hint" data-sticky-hint="contract">${ready ? '已填好内容，点右侧按钮即可生效' : '先在上方点选一条灵感，或自己写'}</span>
          </div>
          <button type="button" class="pill-btn primary" data-action="issue-contract" ${!canAct ? 'disabled' : ''}>下达命令 · ${cost} P</button>
        </div>
      `;
    }

    if (mode.hasMaskForm && !view.activeMask) {
      const dur = MASK_DURATIONS.find(d => d.id === draft.maskDurationId) || MASK_DURATIONS[0];
      const cost = effectiveCost(dur.cost, settings);
      const ready = Boolean(draft.maskName.trim() && draft.maskAura.trim());
      return `
        <div class="sticky-action-bar">
          <div class="sticky-action-meta">
            <span class="sticky-action-summary">已选：${esc(dur.name)}</span>
            <span class="sticky-action-hint" data-sticky-hint="mask">${ready ? '已填好马甲，点右侧按钮立即登场' : '先在上方点选一个马甲，或自定义'}</span>
          </div>
          <button type="button" class="pill-btn primary" data-action="activate-mask" ${!canAct ? 'disabled' : ''}>披上马甲 · ${cost} P</button>
        </div>
      `;
    }

    if (mode.hasRebateForm && !view.activeRebate) {
      const tier = getRebateTier(draft.rebateTier);
      const cost = effectiveCost(tier.cost, settings);
      const ready = Boolean(draft.rebatePlan.trim());
      return `
        <div class="sticky-action-bar">
          <div class="sticky-action-meta">
            <span class="sticky-action-summary">已选：${esc(tier.name)} · 返 +${tier.reward} P</span>
            <span class="sticky-action-hint" data-sticky-hint="rebate">${ready ? '已填好企划，点右侧拨付专款' : '先在上方点选一条企划，或自己写'}</span>
          </div>
          <button type="button" class="pill-btn primary" data-action="start-rebate" ${!canAct ? 'disabled' : ''}>拨付专款 · ${cost} P</button>
        </div>
      `;
    }

    return '';
  }

  function renderBlindboxSection(view, settings, canAct) {
    const active = view.activeBuff;
    if (active) {
      const pct = Math.max(0, Math.min(100, Math.round((active.remaining / Math.max(1, active.duration)) * 100)));
      const urgent = active.remaining <= 1;
      const rerollCost = effectiveCost(BLINDBOX_REROLL_COST, settings);
      return `
        <section class="feature-box">
          <div class="feature-title">
            <span>[${esc(active.rarity)}] ${esc(active.name)}</span>
            <small>剩余 ${active.remaining} / ${active.duration} 楼</small>
          </div>
          <div class="countdown-bar"><div class="countdown-fill ${urgent ? 'urgent' : ''}" style="width:${pct}%"></div></div>
          <div style="font-size:calc(13px * var(--prism-scale, 1));line-height:1.6;color:var(--p-text);">${esc(active.rule)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
            <button class="pill-btn primary" data-action="box-reroll" ${!canAct || view.available < rerollCost ? 'disabled' : ''}>重洗词条 (${rerollCost}P)</button>
            <button class="pill-btn danger" data-action="box-dismiss" ${!canAct ? 'disabled' : ''}>提前卸下</button>
          </div>
        </section>
      `;
    }

    return `
      <section class="feature-box">
        <div class="feature-title">
          <span>开启命运盲盒</span>
          <small>14 种 R / SR / SSR 随机词条</small>
        </div>
        <div style="font-size:calc(12.5px * var(--prism-scale, 1));color:var(--p-muted);line-height:1.55;">
          随机抽取持续 2–3 楼的隐秘剧情规则（如：玩笑当真、藏不住的占有欲、耳根泄密、真言磁场、脑补偏航等），即刻融入下一楼互动。
        </div>
        <div class="tier-grid two">
          ${BLINDBOX_DRAWS.map(d => {
            const cost = effectiveCost(d.cost, settings);
            return `
              <button type="button" class="tier-opt active" data-draw-box="${d.id}" ${!canAct || view.available < cost ? 'disabled' : ''} title="${esc(d.desc)}">
                <strong>${esc(d.name)}</strong>
                <span>${cost} P · 立即抽卡</span>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function skillPrereqTip(modeId, skillId, view) {
    if (modeId === 'contract' && skillId === 'contract_push' && !view.activeContract) {
      return '需先下达命令解锁';
    }
    if (modeId === 'persona' && (skillId === 'mask_spotlight' || skillId === 'mask_reveal') && !view.activeMask) {
      return '需先披上马甲解锁';
    }
    if (modeId === 'blindbox' && skillId === 'box_amplify' && !view.activeBuff) {
      return '需先开启盲盒解锁';
    }
    return '';
  }

  function renderSkillsTab(state, view, settings, generating) {
    const mode = getMode(state.mode);
    const canAct = !generating;
    const pending = state.pending;

    const skillCards = mode.skills.map(skill => {
      const cost = getSkillCost(skill, settings);
      const prereq = skillPrereqTip(mode.id, skill.id, view);
      const hardDisabled = !canAct || Boolean(pending) || (!prereq && view.available < cost);
      return `
        <button class="skill-card ${prereq ? 'locked' : ''}" data-skill="${skill.id}" ${prereq ? `data-lock-tip="${esc(prereq)}"` : ''} ${hardDisabled ? 'disabled' : ''}>
          <div class="skill-head">
            <span class="skill-title-wrap">
              <span class="skill-icon-badge" aria-hidden="true">${esc(skill.icon || '✦')}</span>
              <span class="skill-name">${esc(skill.name)}</span>
            </span>
            <span class="skill-cost-pill">${cost}<small>P</small></span>
          </div>
          <p class="skill-desc">${esc(skill.desc)}</p>
          ${prereq ? `<span class="skill-lock-badge">🔒 ${esc(prereq)}</span>` : ''}
        </button>
      `;
    }).join('');

    if (mode.hasContractForm || mode.hasMaskForm || mode.hasRebateForm || mode.hasBlindboxForm) {
      let formHtml = '';
      if (mode.hasContractForm) formHtml = renderContractSection(view, settings, canAct);
      else if (mode.hasMaskForm) formHtml = renderMaskSection(view, settings, canAct);
      else if (mode.hasRebateForm) formHtml = renderRebateSection(view, settings, canAct);
      else if (mode.hasBlindboxForm) formHtml = renderBlindboxSection(view, settings, canAct);

      return `
        <div class="split-workspace">
          <div>${formHtml}</div>
          <div class="skill-grid">
            ${skillCards}
          </div>
        </div>
      `;
    }

    return `
      <div class="skill-grid">
        ${skillCards}
      </div>
    `;
  }

  function renderConfirmSheet(active, state, settings) {
    if (!active || !confirmSkillId) return '';
    const skill = getSkillById(confirmSkillId, state.mode);
    if (!skill) return '';
    const cost = getSkillCost(skill, settings);
    return `
      <div class="confirm-overlay" data-action="cancel-confirm" role="dialog" aria-modal="true" aria-label="确认使用技能">
        <div class="confirm-sheet" data-stop-prop>
          <div class="confirm-head">
            <span class="confirm-title">
              <span class="skill-icon-badge" aria-hidden="true">${esc(skill.icon || '✦')}</span>
              <span>${esc(skill.name)}</span>
            </span>
            <span class="skill-cost-pill">${cost}<small>P</small></span>
          </div>
          <p class="confirm-effect"><strong>下一楼生效：</strong>${esc(skill.desc)}</p>
          <div class="confirm-safe-tip">✦ 先预留点数，下一楼回复完成后才正式扣分；如果对回复不满意重 roll 或删楼，积分会自动退还。</div>
          <div class="confirm-actions">
            <button type="button" class="pill-btn ghost" data-action="cancel-confirm">再想想</button>
            <button type="button" class="pill-btn primary" data-action="confirm-skill">确认使用 · ${cost} P</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTasksTab(state, view, generating) {
    const canAct = !generating;
    return `
      <div class="sec-head">
        <span class="sec-head-left">
          <h3>任务中心</h3>
          <button type="button" class="info-dot-btn" data-action="toggle-task-info" title="查看任务说明" aria-expanded="${showTaskInfo}">ⓘ</button>
        </span>
        <button class="pill-btn" data-action="refresh-tasks" ${!canAct || !view.refresh || state.pending ? 'disabled' : ''}>刷新任务组</button>
      </div>
      <p class="sec-note">聊着聊着就会自动完成 · 做完任意 1 项即可刷新</p>
      ${
        showTaskInfo
          ? `<div class="sec-detail-box">每轮 AI 回复结束时，系统会自动识别你和对方实际达成的互动并加分；本组 5 项全部完成后会自动换一组新任务。可在「设置 → 任务包」里切换风格或添加自定义任务。</div>`
          : ''
      }
      <div class="task-list">
        ${view.tasks
          .map(
            t => `
          <div class="task-row ${t.done ? 'done' : ''}" data-task-id="${t.id}">
            <span class="task-status-dot ${t.done ? 'done' : ''}" aria-label="${t.done ? '已达成' : '进行中'}">${t.done ? '✓' : '○'}</span>
            <span class="task-text">
              <span class="task-text-main">${esc(t.text)}</span>
              <span class="task-meta-row">
                <span class="task-cat-tag">${esc(t.category)}</span>
                ${t.done ? '<span class="task-done-tag">✓ 已达成</span>' : ''}
              </span>
            </span>
            <span class="task-pts">+${t.points} P</span>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  function renderHistoryTab(state, view) {
    const entries = [];
    for (const r of view.results.slice(-14)) {
      const s = getSkillById(r.skill, r.mode);
      const fieldsHtml = Object.entries(r.fields || {})
        .map(([k, v]) => `<p><label>${esc(getFieldLabel(k, s))}：</label>${esc(v)}</p>`)
        .join('');
      entries.push({
        time: Number(r.time) || 0,
        icon: s?.icon || '✦',
        title: s?.name || r.skill,
        delta: -Number(r.cost || 0),
        body: fieldsHtml,
        meta: `第 ${(r.anchor?.floor ?? 0) + 1} 楼${r.time ? ` · ${new Date(r.time).toLocaleString()}` : ''}`,
      });
    }
    for (const rb of view.rebates.slice(-8)) {
      const label = { active: '进行中', completed: `已返利 +${rb.reward}P`, cancelled: '已取消', expired: '已到期' }[rb.status] || rb.status;
      entries.push({
        time: Number(rb.time) || 0,
        icon: '❖',
        title: `神豪专款 · ${label}`,
        delta: rb.status === 'completed' ? Number(rb.reward || 0) - Number(rb.cost || 0) : -Number(rb.cost || 0),
        deltaText: rb.status === 'completed' ? `+${rb.reward} P` : `−${rb.cost} P`,
        body: `<p>${esc(rb.plan)}</p>`,
        meta: rb.reaction ? `反响：${rb.reaction}` : `限期 ${rb.duration} 楼`,
      });
    }
    for (const bf of view.buffs.slice(-8)) {
      const label = { active: '生效中', expired: '已到期', rerolled: '已重洗', dismissed: '已卸下' }[bf.status] || bf.status;
      entries.push({
        time: Number(bf.time) || 0,
        icon: '✦',
        title: `命运盲盒 · [${bf.rarity}] ${bf.name}`,
        delta: -Number(bf.cost || 0),
        body: `<p>${esc(bf.rule)}</p>`,
        meta: `${label} · 持续 ${bf.duration} 楼`,
      });
    }
    for (const c of view.contracts.slice(-8)) {
      const statusLabel = { active: '执行中', completed: '已完成', cancelled: '已撤回', expired: '已到期' }[c.status] || c.status;
      entries.push({
        time: Number(c.time) || 0,
        icon: '⚡',
        title: `强制命令 · ${statusLabel}`,
        delta: -Number(c.cost || 0),
        body: `<p>${esc(c.text)}</p>`,
        meta: c.evidence ? `结案：${c.evidence}` : `限期 ${c.duration} 楼`,
      });
    }
    for (const m of view.masks.slice(-8)) {
      const statusLabel = { active: '生效中', revealed: '已撕马甲', expired: '已到期', dismissed: '已卸下' }[m.status] || m.status;
      entries.push({
        time: Number(m.time) || 0,
        icon: '♛',
        title: `身份马甲 · ${m.name}（${statusLabel}）`,
        delta: -Number(m.cost || 0),
        body: `<p>${esc(m.aura)}</p>`,
        meta: `持续 ${m.duration} 楼`,
      });
    }
    for (const t of view.completed.slice(-14)) {
      entries.push({
        time: Number(t.time) || 0,
        icon: '✓',
        title: '达成任务',
        delta: Number(t.points || 0),
        body: `<p>${esc(t.text)}</p>`,
        meta: t.reason || '互动自动结算',
      });
    }

    if (!entries.length) {
      return `
        <div class="sec-head"><h3>本聊记录</h3></div>
        ${state.lastNotice ? `<p class="sec-note">${esc(state.lastNotice)}</p>` : ''}
        <div class="empty-tip">本聊天还没有技能、命令、马甲、返利或任务记录。<br/>和角色继续聊天，这里会自动按时间归档。</div>
      `;
    }

    entries.sort((a, b) => b.time - a.time);

    return `
      <div class="sec-head"><h3>本聊记录</h3></div>
      ${state.lastNotice ? `<p class="sec-note">${esc(state.lastNotice)}</p>` : ''}
      <div class="timeline">
        ${entries
          .map(it => {
            const isPos = it.delta >= 0;
            const badgeText = it.deltaText || (isPos ? `+${it.delta} P` : `−${Math.abs(it.delta)} P`);
            return `
            <article class="timeline-item">
              <span class="timeline-node" aria-hidden="true">${esc(it.icon)}</span>
              <h4>
                <span>${esc(it.title)}</span>
                <span class="delta-pill ${isPos ? 'pos' : 'neg'}">${esc(badgeText)}</span>
              </h4>
              ${it.body}
              <small>${esc(it.meta)}</small>
            </article>
          `;
          })
          .join('')}
      </div>
    `;
  }

  function renderSettingsTab(active, state, settings, generating, phone) {
    const personas = getAllPersonas(settings);
    const activePersona = personas.find(p => p.id === settings.personaId) || personas[0];
    const customTaskCount = (settings.customTasks || []).length;
    const currentModeId = active ? state.mode : settings.defaultMode;
    const currentMode = getMode(currentModeId);

    const modeOptions = Object.values(MODES).map(m => ({
      value: m.id,
      label: m.name,
      sub: MODE_UI[m.id]?.fitFor || m.tagline,
    }));

    const multOptions = [
      { value: 0.5, label: '轻松 0.5×', sub: '所有技能与命令消耗减半' },
      { value: 1, label: '标准 1.0×', sub: '平衡的攒分与消耗节奏' },
      { value: 1.5, label: '挑战 1.5×', sub: '更高门槛与张力节奏' },
    ];

    return `
      <div class="settings-grid">
        <div style="display:flex;flex-direction:column;gap:12px;">
          <section class="preset-block">
            <h4>当前系统模式</h4>
            ${renderCustomSelect({
              id: 'modeSelect',
              value: currentModeId,
              disabled: generating,
              options: modeOptions,
            })}
            <div style="font-size:calc(12px * var(--prism-scale, 1));color:var(--p-muted);line-height:1.5;">
              ${esc(MODE_UI[currentMode.id]?.howTo || currentMode.tagline)}
            </div>
          </section>

          <section class="preset-block">
            <h4>换个皮肤</h4>
            <div class="theme-grid">
              ${THEME_LIST.map(t => `
                <button type="button" class="theme-card ${settings.theme === t.id ? 'active' : ''}" data-set-theme="${t.id}">
                  <div class="theme-preview" style="background:${t.preview.bg};" aria-hidden="true">
                    <div class="theme-preview-card" style="background:${t.preview.card};">
                      <span class="theme-preview-dot" style="background:${t.preview.dot};"></span>
                      <span class="theme-preview-bar" style="background:${t.preview.accent};"></span>
                    </div>
                  </div>
                  <div class="theme-card-top">
                    <span>${esc(t.name)}</span>
                    ${settings.theme === t.id ? '<span style="color:var(--p-accent);font-size:calc(11px * var(--prism-scale, 1));">✓</span>' : ''}
                  </div>
                  <small>${esc(t.desc)}</small>
                </button>
              `).join('')}
            </div>
            <label class="toggle-line settings-surface-inline">
              <span>聊天里的卡片也跟着换肤</span>
              <input class="ui-switch" type="checkbox" data-setting-bool="inlineFollowTheme" ${settings.inlineFollowTheme ? 'checked' : ''} />
            </label>
          </section>

          <section class="preset-block">
            <div class="feature-title" style="font-size:calc(14px * var(--prism-scale, 1));">
              <span>系统人格</span>
              <button type="button" class="text-action-btn" data-action="toggle-add-persona">${draft.showAddPersona ? '收起' : '+ 自定义'}</button>
            </div>
            <div class="chip-row">
              ${personas.map(p => `
                <button type="button" class="mini-chip ${settings.personaId === p.id ? 'active' : ''}" data-set-persona="${esc(p.id)}" title="${esc(p.desc)}">
                  ${esc(p.name)}
                </button>
              `).join('')}
            </div>
            <div style="font-size:calc(12px * var(--prism-scale, 1));color:var(--p-muted);line-height:1.5;">
              ${esc(activePersona?.desc || '')}
            </div>
            ${
              draft.showAddPersona
                ? `
              <div style="display:flex;flex-direction:column;gap:8px;padding-top:6px;border-top:1px solid var(--p-line);">
                <input class="field-input" data-draft="newPersonaName" value="${esc(draft.newPersonaName)}" placeholder="人格名称（如：腹黑茶艺管家）" />
                <textarea class="field-textarea" style="min-height:54px;" data-draft="newPersonaPrompt" placeholder="描述该系统人格的口吻、立场与说话风格…">${esc(draft.newPersonaPrompt)}</textarea>
                <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;">
                  <button type="button" class="pill-btn primary" data-action="save-persona">保存并启用</button>
                </div>
                ${(settings.customPersonas || []).map(p => `
                  <div class="inline-form-row" style="justify-content:space-between;gap:6px;">
                    <span style="overflow-wrap:anywhere;">${esc(p.name)}</span>
                    <button type="button" class="link-btn" data-del-persona="${esc(p.id)}" aria-label="删除${esc(p.name)}">删除</button>
                  </div>
                `).join('')}
              </div>
            `
                : ''
            }
          </section>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;">
          <section class="preset-block">
            <div class="feature-title" style="font-size:calc(14px * var(--prism-scale, 1));">
              <span>任务包</span>
              <button type="button" class="text-action-btn" data-action="toggle-add-task">${draft.showAddTask ? '收起' : '+ 自定义任务'}</button>
            </div>
            <div class="chip-row">
              ${Object.values(TASK_PACKS)
                .map(pack => {
                  const on = settings.enabledTaskPacks.includes(pack.id);
                  return `<button type="button" class="mini-chip ${on ? 'active' : ''}" data-toggle-pack="${pack.id}" title="${esc(pack.desc)}">${on ? '✓ ' : ''}${esc(pack.name)} (${pack.tasks.length})</button>`;
                })
                .join('')}
              <button type="button" class="mini-chip ${settings.enabledTaskPacks.includes('custom') ? 'active' : ''}" data-toggle-pack="custom">
                ${settings.enabledTaskPacks.includes('custom') ? '✓ ' : ''}自定义任务 (${customTaskCount})
              </button>
            </div>
            ${
              draft.showAddTask
                ? `
              <div style="display:flex;flex-direction:column;gap:8px;padding-top:6px;border-top:1px solid var(--p-line);">
                <input class="field-input" data-draft="newTaskText" value="${esc(draft.newTaskText)}" placeholder="输入新任务描述（如：让对方亲手给你系领带）" />
                <div class="inline-form-row">
                  <input class="field-input" style="flex:1;" data-draft="newTaskCat" value="${esc(draft.newTaskCat)}" placeholder="分类" />
                  <input class="field-input" style="width:74px;" type="number" min="1" max="200" data-draft="newTaskPts" value="${esc(draft.newTaskPts)}" />
                  <button type="button" class="pill-btn primary" data-action="save-task">添加</button>
                </div>
                ${
                  customTaskCount
                    ? `<div style="max-height:110px;overflow:auto;font-size:calc(12px * var(--prism-scale, 1));color:var(--p-muted);">${settings.customTasks
                        .map(
                          t =>
                            `<div style="display:flex;justify-content:space-between;gap:6px;padding:4px 0;border-bottom:1px dashed var(--p-line);"><span>${esc(t.text)} (+${t.points}P)</span><button type="button" class="link-btn" data-del-task="${t.id}">删除</button></div>`
                        )
                        .join('')}</div>`
                    : ''
                }
              </div>
            `
                : ''
            }
          </section>

          <section class="preset-block">
            <h4>偏好与显示</h4>
            <div class="settings-surface">
              <div class="toggle-line">
                <span>界面字号</span>
                <div class="font-bar">
                  <span>Aa</span>
                  <span>${settings.fontSize}</span>
                  <button type="button" class="round-btn" data-action="font-less" aria-label="缩小字号" ${settings.fontSize <= MIN_FONT_SIZE ? 'disabled' : ''}>−</button>
                  <button type="button" class="round-btn" data-action="font-more" aria-label="放大字号" ${settings.fontSize >= MAX_FONT_SIZE ? 'disabled' : ''}>＋</button>
                </div>
              </div>
              <label class="toggle-line">
                <span>显示悬浮入口球</span>
                <input class="ui-switch" type="checkbox" data-setting-bool="showFloatingFab" ${settings.showFloatingFab ? 'checked' : ''} />
              </label>
              <label class="toggle-line">
                <span>初始积分（新聊天生效）</span>
                <input class="field-input compact-num" type="number" min="0" max="9999" data-setting-num="initialPoints" value="${settings.initialPoints}" />
              </label>
              <div class="toggle-line">
                <span>消耗难度</span>
                ${renderCustomSelect({
                  id: 'costMultiplier',
                  value: settings.costMultiplier,
                  compact: true,
                  up: true,
                  options: multOptions,
                })}
              </div>
              <div class="inline-form-row" style="justify-content:space-between;padding-top:8px;border-top:1px solid var(--p-hairline);">
                <button type="button" class="text-action-btn" data-action="export-config">导出配置</button>
                <button type="button" class="text-action-btn" data-action="import-config">导入配置</button>
                ${phone && active ? `<button type="button" class="text-action-btn" data-action="reconcile-now">刷新状态</button>` : ''}
              </div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function render() {
    if (!shadow || !panel) return;
    const settings = controller.getSettings();
    root.style.setProperty('--prism-body-font', `${settings.fontSize}px`);
    root.style.setProperty('--prism-scale', (settings.fontSize / DEFAULT_FONT_SIZE).toFixed(4));
    syncHostToast(settings);
    if (!open) {
      panel.hidden = true;
      root.dataset.open = 'false';
      leaveTopLayer();
      return;
    }
    const oldMain = panel.querySelector('main');
    const prevScroll = panel.dataset.tab === tab ? oldMain?.scrollTop ?? 0 : 0;

    const theme = getTheme(settings.theme);
    const snap = controller.getSnapshot();
    const { active, state, view, generating, charPrismDetected } = snap;
    const mode = active ? getMode(state.mode) : getMode(settings.defaultMode);
    const modeUi = MODE_UI[mode.id] || { icon: '✦', howTo: mode.tagline };
    const phone = isPhoneDevice();
    const layout = resolveLayout(settings);

    if (!['skills', 'tasks', 'history', 'settings'].includes(tab)) tab = 'skills';

    panel.hidden = !open;
    panel.dataset.theme = theme.id;
    panel.dataset.tab = tab;
    panel.dataset.layout = layout;
    panel.dataset.landscapePhone = String(isLandscapePhone());

    let activeTrackTip = '';
    if (active) {
      if (generating) activeTrackTip = '正在生成本轮回复…';
      else if (view.activeMask) activeTrackTip = `马甲「${view.activeMask.name}」剩 ${view.activeMask.remaining} 楼`;
      else if (view.activeContract) activeTrackTip = `命令执行中 · 剩 ${view.activeContract.remaining} 楼`;
      else if (view.activeRebate) activeTrackTip = `神豪专款 · 返利 +${view.activeRebate.reward}P`;
      else if (view.activeBuff) activeTrackTip = `词条「${view.activeBuff.name}」剩 ${view.activeBuff.remaining} 楼`;
    }

    const pageMeta = {
      skills: { title: mode.name, desc: modeUi.howTo || mode.tagline },
      tasks: { title: '任务中心', desc: '互动自动达成任务赚积分，随时用来解锁玩法' },
      history: { title: '本聊记录', desc: '技能、命令、马甲、返利与任务时间线' },
      settings: { title: '系统设置', desc: '切换玩法、皮肤、人格、字号与任务包' },
    }[tab];

    let mainBody = '';
    if (!active && tab !== 'settings') {
      mainBody = `<div class="empty-tip">请先打开一个角色聊天或群聊。<br/>你也可以先去「设置」挑一套喜欢的皮肤和玩法。</div>`;
    } else if (tab === 'skills') {
      mainBody = renderSkillsTab(state, view, settings, generating);
    } else if (tab === 'tasks') {
      mainBody = renderTasksTab(state, view, generating);
    } else if (tab === 'history') {
      mainBody = renderHistoryTab(state, view);
    } else {
      mainBody = renderSettingsTab(active, state, settings, generating, phone);
    }

    const pendingBanner =
      active && state.pending
        ? `
      <div class="banner">
        <div>
          <strong>已预留「${esc(getSkillById(state.pending.skill, state.mode)?.name || state.pending.skill)}」−${state.pending.cost} P</strong>
          <small>${generating ? '正在生成中，回复完成后自动生效…' : '将在下一条 AI 回复生效；取消不扣分'}</small>
        </div>
        <button class="pill-btn ghost" data-action="cancel-pending" ${generating ? 'disabled' : ''}>取消</button>
      </div>
    `
        : '';

    const conflictBanner =
      active && charPrismDetected && settings.respectCharPrism
        ? `
      <div class="banner warn">
        <div>
          <strong>检测到角色卡自带旧版内置系统脚本</strong>
          <small>建议关闭原卡脚本后再启用本扩展，避免双重注入。</small>
        </div>
        <button class="pill-btn ghost" data-action="dismiss-conflict">知道了</button>
      </div>
    `
        : '';

    const openTaskCount = active ? view.tasks.filter(t => !t.done).length : 0;
    const recordCount = active
      ? view.results.length + view.completed.length + view.contracts.length + view.masks.length + view.rebates.length + view.buffs.length
      : 0;

    const navItems = [
      ['skills', '系统', ''],
      ['tasks', '任务', openTaskCount ? `${openTaskCount}` : ''],
      ['history', '记录', recordCount ? `${recordCount}` : ''],
      ['settings', '设置', ''],
    ];

    const showOnboarding = !settings.onboardingDone;
    const stickyBar = renderStickyActionBar(active, state, view, settings, generating);

    const mobileTaskDone = active ? view.tasks.filter(t => t.done).length : 0;
    const mobileTaskTotal = active ? view.tasks.length : 0;
    const mobileTaskOpenPts = active ? view.tasks.filter(t => !t.done).reduce((sum, t) => sum + t.points, 0) : 0;
    const mobileTaskDots = active
      ? view.tasks.map(t => `<i class="${t.done ? 'done' : ''}" aria-hidden="true"></i>`).join('')
      : '';

    const mobileModeDropdown = `
      <div class="mobile-mode-bar">
        <div class="p-select mobile-mode-select ${openSelectId === 'mobileModeSelect' ? 'open' : ''}">
          <button type="button" class="p-select-trigger mobile-mode-trigger" data-select-toggle="mobileModeSelect" ${generating ? 'disabled' : ''} aria-haspopup="listbox" aria-expanded="${openSelectId === 'mobileModeSelect'}">
            <span class="mobile-mode-trigger-left">
              <span class="mobile-mode-icon" aria-hidden="true">${esc(modeUi.icon)}</span>
              <span class="mobile-mode-name">${esc(mode.name)}</span>
            </span>
            <span class="mobile-mode-trigger-right">
              <span class="mobile-mode-switch-hint">切换系统</span>
              <svg class="p-select-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>
            </span>
          </button>
          ${
            openSelectId === 'mobileModeSelect'
              ? `
            <div class="p-select-menu mobile-mode-menu" role="listbox">
              ${Object.values(MODES)
                .map(
                  m => `
                <button type="button" class="p-select-opt ${m.id === mode.id ? 'selected' : ''}" role="option" aria-selected="${m.id === mode.id}" data-select-pick="modeSelect" data-select-value="${esc(m.id)}">
                  <span class="mobile-mode-opt-icon" aria-hidden="true">${esc(MODE_UI[m.id]?.icon || '✦')}</span>
                  <span class="p-select-opt-main">
                    <span class="p-select-opt-label">${esc(m.name)}</span>
                    <span class="p-select-opt-sub">${esc(MODE_UI[m.id]?.fitFor || m.tagline)}</span>
                  </span>
                  ${m.id === mode.id ? '<span class="p-select-check" aria-hidden="true">✓</span>' : ''}
                </button>
              `
                )
                .join('')}
            </div>
          `
              : ''
          }
        </div>
      </div>
    `;

    panel.innerHTML = `
      <div class="p-bg-layer" aria-hidden="true"></div>
      ${theme.svgWide}
      ${theme.svgPortrait}

      <aside class="p-aside">
        <!-- 手机底部抽屉顶部把柄 + 极简眉标顶栏 + 积分主角区 + 系统下拉切换框 -->
        <button type="button" class="sheet-grabber" data-action="close" aria-label="收起面板"></button>
        <div class="mobile-topbar">
          <div class="mobile-brand-group">
            <span class="mobile-brand">SOVRA</span>
            ${theme.seal ? `<span class="seal">${esc(theme.seal)}</span>` : ''}
          </div>
          <div class="mobile-right-group">
            ${generating ? `<button type="button" class="mobile-text-btn danger" data-action="release-gen">释放等待</button>` : ''}
            ${!phone && layout === 'portrait' ? `<button type="button" class="mobile-text-btn" data-action="toggle-layout">宽屏</button>` : ''}
            <button type="button" class="close-btn" data-action="close" aria-label="关闭面板">×</button>
          </div>
        </div>

        <div class="mobile-hero ${tab === 'skills' ? 'has-strip' : ''}">
          <div class="mobile-balance-hero" aria-label="剩余积分">
            <span class="mobile-balance-label">${active && view.reserved ? `剩余积分 · 已预留 ${view.reserved}P` : '剩余积分'}</span>
            <strong class="mobile-balance-num">${active ? view.available : '—'}<span>P</span></strong>
          </div>
          ${
            active && tab !== 'tasks'
              ? `
            <button type="button" class="mobile-task-link" data-tab="tasks" title="查看任务赚取积分">
              <span class="mobile-task-link-top">
                <span class="task-dots">${mobileTaskDots}</span>
                <span>任务 ${mobileTaskDone}/${mobileTaskTotal}</span>
              </span>
              <span class="mobile-task-link-cta">${mobileTaskOpenPts > 0 ? `+${mobileTaskOpenPts}P · ` : ''}赚分 ›</span>
            </button>
          `
              : active && tab === 'tasks'
              ? `<span class="mobile-hero-note">本组已完成 ${mobileTaskDone}/${mobileTaskTotal}</span>`
              : ''
          }
        </div>

        ${tab === 'skills' ? mobileModeDropdown : ''}

        <!-- PC 宽屏侧栏头部与余额 -->
        <div class="brand-header" data-drag title="按住可拖动窗口">
          <div class="brand-row">
            <h1 class="brand-title">SOVRA</h1>
            ${theme.seal ? `<span class="seal">${esc(theme.seal)}</span>` : ''}
          </div>
          <p class="brand-sub">${esc(theme.subtitle)}</p>
          <div class="balance-card" aria-label="可用积分">
            <div class="balance-top">
              <span class="balance-label">可用点数</span>
              <strong class="balance-val">${active ? view.available : '—'}<span>P</span></strong>
            </div>
            ${active && view.reserved ? `<div class="balance-res">预留 ${view.reserved} P · 余额 ${view.points} P</div>` : ''}
            ${active ? renderTaskProgressStrip(view, false) : ''}
          </div>
        </div>

        <div class="aside-mode-wrap">
          <button type="button" class="mode-pill" data-tab="settings" title="前往设置切换系统模式">
            <span class="mode-pill-left">
              <span aria-hidden="true" style="color:var(--p-accent);">${esc(modeUi.icon)}</span>
              <span>${esc(mode.shortName)}玩法</span>
            </span>
            <span class="mode-pill-switch">切换 ▾</span>
          </button>
          ${activeTrackTip ? `<div class="active-status-pill">${esc(activeTrackTip)}</div>` : ''}
        </div>

        <nav class="aside-nav" aria-label="SOVRA系统导航">
          ${navItems
            .map(
              ([id, label, badge]) => `
            <button class="${tab === id ? 'active' : ''}" data-tab="${id}">
              <span>${label}</span>
              ${badge ? `<span class="nav-badge">${badge}</span>` : ''}
            </button>
          `
            )
            .join('')}
        </nav>

        <div class="aside-footer">
          <div class="font-bar">
            <span>Aa</span>
            <span>${settings.fontSize}</span>
            <button class="round-btn" data-action="font-less" aria-label="缩小字号" ${settings.fontSize <= MIN_FONT_SIZE ? 'disabled' : ''}>−</button>
            <button class="round-btn" data-action="font-more" aria-label="放大字号" ${settings.fontSize >= MAX_FONT_SIZE ? 'disabled' : ''}>＋</button>
          </div>
          ${!phone ? `<button class="pill-btn ghost" data-action="toggle-layout" title="切换宽屏与竖屏尺寸">竖屏</button>` : ''}
        </div>
      </aside>

      <section class="p-stage">
        <div class="stage-topbar" data-drag title="按住顶栏可拖动窗口">
          <div class="stage-title-group">
            <h2 class="stage-title">${esc(pageMeta.title)}</h2>
            <p class="stage-desc">${esc(pageMeta.desc)}</p>
          </div>
          <div class="stage-actions">
            ${
              generating
                ? `<button class="pill-btn danger" data-action="release-gen" title="生成卡住时手动释放等待，不扣分">释放等待</button>`
                : ''
            }
            <button type="button" class="icon-circle-btn" data-action="toggle-more" aria-label="更多操作" aria-expanded="${moreOpen}" title="更多操作">⋯</button>
            ${
              moreOpen
                ? `
              <div class="more-popover" role="menu">
                <button type="button" role="menuitem" data-action="reconcile-now" ${!active ? 'disabled' : ''}>刷新状态</button>
                <button type="button" role="menuitem" data-action="reset-pos">重置窗口位置</button>
              </div>
            `
                : ''
            }
            <button class="close-btn" data-action="close" aria-label="关闭面板">×</button>
          </div>
        </div>

        ${conflictBanner}
        ${pendingBanner}

        <main>${mainBody}</main>

        ${stickyBar}

        <nav class="portrait-nav" aria-label="SOVRA系统导航">
          ${navItems
            .map(
              ([id, label, badge]) =>
                `<button class="${tab === id ? 'active' : ''}" data-tab="${id}"><span>${label}</span>${badge && id === 'tasks' ? `<span class="nav-badge">${badge}</span>` : ''}</button>`
            )
            .join('')}
        </nav>
      </section>

      ${showOnboarding ? renderOnboarding(theme) : ''}
      ${renderConfirmSheet(active, state, settings)}

      ${
        !phone && layout === 'wide' && !showOnboarding
          ? `
        <button type="button" class="resize-handle" data-resize title="按住拖拽放大或缩小窗口" aria-label="拖拽缩放窗口">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" aria-hidden="true">
            <path d="M13 4.5L4.5 13M13 9L9 13"/>
          </svg>
        </button>
      `
          : ''
      }

      ${['top', 'right', 'bottom', 'left'].map(e => `<div class="drag-edge" data-drag data-edge="${e}"></div>`).join('')}
      <div id="toast" role="status" ${notice ? '' : 'hidden'}>${esc(notice)}</div>
    `;

    const newMain = panel.querySelector('main');
    if (newMain) newMain.scrollTop = prevScroll;
    fitPanel();
  }

  function handleSelectPick(selectId, value) {
    openSelectId = null;
    if (selectId === 'modeSelect') {
      const { active, state } = controller.getSnapshot();
      controller.updateSettings({ defaultMode: value });
      tab = 'skills';
      confirmSkillId = null;
      if (active && state.mode !== value) {
        controller.switchMode(value);
      } else {
        toast(`已切换至「${getMode(value).name}」模式。`);
      }
      return;
    } else if (selectId === 'costMultiplier') {
      controller.updateSettings({ costMultiplier: Number(value) });
      const label = Number(value) === 0.5 ? '轻松 0.5×' : Number(value) === 1.5 ? '挑战 1.5×' : '标准 1.0×';
      toast(`已切换消耗难度：${label}`);
    } else if (selectId === 'contractDuration') {
      draft.contractDuration = Number(value) || 2;
    } else if (selectId === 'rebateDuration') {
      draft.rebateDuration = Number(value) || 2;
    }
    render();
  }

  function handleClick(e) {
    // 技能确认卡遮罩点击关闭（点击卡片本身不关闭）
    if (e.target.classList?.contains('confirm-overlay')) {
      confirmSkillId = null;
      render();
      return;
    }

    const toggleSel = e.target.closest('[data-select-toggle]');
    if (toggleSel && !toggleSel.disabled) {
      const sid = toggleSel.dataset.selectToggle;
      openSelectId = openSelectId === sid ? null : sid;
      moreOpen = false;
      render();
      return;
    }
    const pickSel = e.target.closest('[data-select-pick]');
    if (pickSel) {
      handleSelectPick(pickSel.dataset.selectPick, pickSel.dataset.selectValue);
      return;
    }
    if (openSelectId && !e.target.closest('.p-select')) {
      openSelectId = null;
      render();
    }
    if (moreOpen && !e.target.closest('.stage-actions')) {
      moreOpen = false;
      render();
    }

    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    try {
      if (btn.dataset.onboardingMode) {
        const modeId = btn.dataset.onboardingMode;
        controller.updateSettings({ onboardingDone: true, defaultMode: modeId });
        controller.switchMode(modeId);
        tab = 'skills';
        toast(`已进入「${MODES[modeId]?.name || modeId}」，随时可在「设置」中切换。`);
        return;
      }
      if (btn.dataset.lockTip) {
        toast(btn.dataset.lockTip);
        return;
      }
      if (btn.dataset.tab) {
        tab = btn.dataset.tab;
        openSelectId = null;
        moreOpen = false;
        confirmSkillId = null;
        render();
        return;
      }
      if (btn.dataset.setTheme) {
        controller.updateSettings({ theme: btn.dataset.setTheme });
        render();
        return;
      }
      if (btn.dataset.skill) {
        confirmSkillId = btn.dataset.skill;
        render();
        return;
      }
      if (btn.dataset.refreshPresets) {
        const kind = btn.dataset.refreshPresets;
        shufflePresetBatch(kind);
        render();
        panel.querySelector(`[data-refresh-presets="${kind}"]`)?.focus({ preventScroll: true });
        return;
      }
      if (btn.dataset.presetIndex !== undefined) {
        const kind = btn.closest('[data-preset-library]').dataset.presetLibrary;
        const index = Number(btn.dataset.presetIndex);
        const { items, fields } = FEATURE_PRESETS[kind];
        Object.assign(draft, fields(items[index]));
        render();
        panel.querySelector(`[data-preset-index="${index}"]`)?.focus({ preventScroll: true });
        return;
      }
      if (btn.dataset.contractTier) {
        draft.contractTier = btn.dataset.contractTier;
        render();
        return;
      }
      if (btn.dataset.maskDur) {
        draft.maskDurationId = btn.dataset.maskDur;
        render();
        return;
      }
      if (btn.dataset.rebateTier) {
        draft.rebateTier = btn.dataset.rebateTier;
        render();
        return;
      }
      if (btn.dataset.drawBox) {
        controller.drawBlindbox(btn.dataset.drawBox);
        render();
        return;
      }
      if (btn.dataset.setPersona) {
        controller.updateSettings({ personaId: btn.dataset.setPersona });
        toast('已切换系统人格。');
        return;
      }
      if (btn.dataset.togglePack) {
        controller.toggleTaskPack(btn.dataset.togglePack);
        render();
        return;
      }
      if (btn.dataset.delPersona) {
        const settings = controller.getSettings();
        controller.updateSettings({
          customPersonas: settings.customPersonas.filter(p => p.id !== btn.dataset.delPersona),
        });
        toast('已删除自定义系统人格。');
        return;
      }
      if (btn.dataset.delTask) {
        controller.deleteCustomTask(Number(btn.dataset.delTask));
        render();
        return;
      }

      const act = btn.dataset.action;
      if (act === 'close') {
        open = false;
        openSelectId = null;
        moreOpen = false;
        confirmSkillId = null;
        render();
      } else if (act === 'toggle-more') {
        moreOpen = !moreOpen;
        openSelectId = null;
        render();
      } else if (act === 'cancel-confirm') {
        confirmSkillId = null;
        render();
      } else if (act === 'confirm-skill') {
        const sid = confirmSkillId;
        confirmSkillId = null;
        if (sid) controller.armSkill(sid);
        render();
      } else if (act === 'toggle-task-info') {
        showTaskInfo = !showTaskInfo;
        render();
      } else if (act === 'skip-onboarding') {
        controller.updateSettings({ onboardingDone: true });
        toast('随时可在「设置」中自由修改当前系统模式。');
      } else if (act === 'toggle-layout') {
        if (isPhoneDevice()) return;
        const cur = resolveLayout(controller.getSettings());
        controller.updateSettings({ layoutPreference: cur === 'wide' ? 'portrait' : 'wide', panelPosition: null });
        render();
      } else if (act === 'reconcile-now') {
        moreOpen = false;
        controller.syncNow();
        toast('已完成状态与楼层同步。');
      } else if (act === 'release-gen') {
        controller.releaseGeneration();
        toast('已释放等待态（未扣分，不影响正文生成）。');
      } else if (act === 'cancel-pending') {
        controller.cancelPending();
        toast('待用技能已取消，预留积分已释放。');
      } else if (act === 'refresh-tasks') {
        controller.refreshTasks();
        toast('已抽取新一组任务。');
      } else if (act === 'issue-contract') {
        controller.issueContract({
          text: draft.contractText,
          tier: draft.contractTier,
          duration: Number(draft.contractDuration) || 2,
        });
        draft.contractText = '';
        render();
      } else if (act === 'contract-done') {
        controller.resolveContract(btn.dataset.id, 'completed');
        render();
      } else if (act === 'contract-cancel') {
        controller.resolveContract(btn.dataset.id, 'cancelled');
        render();
      } else if (act === 'activate-mask') {
        controller.activateMask({
          name: draft.maskName,
          aura: draft.maskAura,
          disguise: draft.maskDisguise,
          durationId: draft.maskDurationId,
        });
        draft.maskName = '';
        draft.maskAura = '';
        draft.maskDisguise = '';
        render();
      } else if (act === 'mask-extend') {
        controller.extendMask();
        render();
      } else if (act === 'mask-dismiss') {
        controller.dismissMask();
        render();
      } else if (act === 'start-rebate') {
        controller.startRebate({
          plan: draft.rebatePlan,
          tier: draft.rebateTier,
          duration: Number(draft.rebateDuration) || 2,
        });
        draft.rebatePlan = '';
        render();
      } else if (act === 'rebate-done') {
        controller.resolveRebate(btn.dataset.id, 'completed');
        render();
      } else if (act === 'rebate-cancel') {
        controller.resolveRebate(btn.dataset.id, 'cancelled');
        render();
      } else if (act === 'box-reroll') {
        controller.rerollBlindbox();
        render();
      } else if (act === 'box-dismiss') {
        controller.dismissBlindbox();
        render();
      } else if (act === 'toggle-add-persona') {
        draft.showAddPersona = !draft.showAddPersona;
        render();
      } else if (act === 'save-persona') {
        controller.addCustomPersona({ name: draft.newPersonaName, prompt: draft.newPersonaPrompt });
        draft.newPersonaName = '';
        draft.newPersonaPrompt = '';
        draft.showAddPersona = false;
        toast('已新增并启用自定义系统人格。');
      } else if (act === 'toggle-add-task') {
        draft.showAddTask = !draft.showAddTask;
        render();
      } else if (act === 'save-task') {
        controller.addCustomTask({
          category: draft.newTaskCat,
          points: Number(draft.newTaskPts) || 10,
          text: draft.newTaskText,
        });
        draft.newTaskText = '';
        toast('已添加自定义任务并启用自定义任务包。');
      } else if (act === 'export-config') {
        const json = exportUserConfig(controller.getSettings());
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sovra-system-config-${Date.now()}.json`;
        pendingExportUrls.set(url, setTimeout(() => {
          URL.revokeObjectURL(url);
          pendingExportUrls.delete(url);
        }, 1000));
        a.click();
        toast('已导出个人 SOVRA系统 配置。');
      } else if (act === 'import-config') {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = () => {
          const file = input.files?.[0];
          if (!file) return;
          file.text().then(txt => {
            try {
              controller.importConfig(txt);
              toast('配置导入成功！');
            } catch (err) {
              toast(err?.message || '导入失败');
            }
          });
        };
        input.click();
      } else if (act === 'font-less') {
        const s = controller.getSettings();
        controller.updateSettings({ fontSize: Math.max(MIN_FONT_SIZE, s.fontSize - 1) });
        render();
      } else if (act === 'font-more') {
        const s = controller.getSettings();
        controller.updateSettings({ fontSize: Math.min(MAX_FONT_SIZE, s.fontSize + 1) });
        render();
      } else if (act === 'reset-pos') {
        moreOpen = false;
        controller.updateSettings({ panelPosition: null, panelSize: null });
        render();
      } else if (act === 'dismiss-conflict') {
        controller.updateSettings({ respectCharPrism: false });
        render();
      }
    } catch (err) {
      toast(err?.message || '操作失败');
    }
  }

  function handleInputOrChange(e) {
    const el = e.target;
    if (el.dataset.draft) {
      draft[el.dataset.draft] = el.value;
      if (el.closest('.feature-custom')) syncPresetSelection();
      return;
    }
    if (e.type !== 'change') return;
    try {
      if (el.dataset.settingBool) {
        controller.updateSettings({ [el.dataset.settingBool]: Boolean(el.checked) });
        render();
        return;
      }
      if (el.dataset.settingNum) {
        controller.updateSettings({ [el.dataset.settingNum]: Number(el.value) });
        render();
      }
    } catch (err) {
      toast(err?.message || '保存设置失败');
      render();
    }
  }

  function mount() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'prism-universal-host';
    shadow = root.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${buildPanelCSS()}</style><section id="panel" aria-label="SOVRA系统控制面板" hidden></section><div id="host-toast" role="status" hidden></div>`;
    document.body.append(root);
    panel = shadow.getElementById('panel');
    hostToastEl = shadow.getElementById('host-toast');

    panel.addEventListener('click', handleClick);
    panel.addEventListener('input', handleInputOrChange);
    panel.addEventListener('change', handleInputOrChange);

    // 手机端点击底部抽屉上方暗色遮罩直接收起面板
    root.addEventListener('pointerdown', e => {
      if (!open || !isPhoneDevice()) return;
      if (e.composedPath().includes(panel)) return;
      open = false;
      openSelectId = null;
      moreOpen = false;
      confirmSkillId = null;
      render();
    });

    // PC 端窗口拖动 + 右下角缩放
    let drag = null;
    let resize = null;
    panel.addEventListener('pointerdown', e => {
      if (isPhoneDevice() || e.button !== 0 || (e.pointerType && e.pointerType !== 'mouse')) return;
      if (e.target.closest('[data-resize]') && panel.dataset.layout === 'wide') {
        const rect = panel.getBoundingClientRect();
        resize = { id: e.pointerId, x: e.clientX, y: e.clientY, width: rect.width, height: rect.height, left: rect.left, top: rect.top };
        panel.setPointerCapture?.(e.pointerId);
        e.preventDefault();
        return;
      }
      if (!e.target.closest('[data-drag]') || e.target.closest('button,input,textarea,select,.p-select')) return;
      const rect = panel.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
      panel.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    panel.addEventListener('pointermove', e => {
      if (resize && e.pointerId === resize.id) {
        const maxW = Math.max(720, window.innerWidth - resize.left - 8);
        const maxH = Math.max(460, window.innerHeight - resize.top - 8);
        const nextW = Math.max(720, Math.min(maxW, Math.round(resize.width + e.clientX - resize.x)));
        const nextH = Math.max(460, Math.min(maxH, Math.round(resize.height + e.clientY - resize.y)));
        controller.updateSettings(
          {
            panelPosition: { left: resize.left, top: resize.top },
            panelSize: { width: nextW, height: nextH },
          },
          true
        );
        fitPanel();
        e.preventDefault();
        return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      controller.updateSettings(
        { panelPosition: { left: drag.left + e.clientX - drag.x, top: drag.top + e.clientY - drag.y } },
        true
      );
      fitPanel();
      e.preventDefault();
    });
    const endPointer = e => {
      if (resize && e.pointerId === resize.id) {
        resize = null;
        if (panel.hasPointerCapture?.(e.pointerId)) panel.releasePointerCapture(e.pointerId);
        controller.saveSettingsNow();
        return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      if (panel.hasPointerCapture?.(e.pointerId)) panel.releasePointerCapture(e.pointerId);
      controller.saveSettingsNow();
    };
    panel.addEventListener('pointerup', endPointer);
    panel.addEventListener('pointercancel', endPointer);
    panel.addEventListener('lostpointercapture', endPointer);

    const onOutside = e => {
      if (!open) return;
      if (e.composedPath().includes(root)) return;
      if (e.target?.closest?.('#prism-u-fab, #prism-u-menu-btn')) return;
      open = false;
      openSelectId = null;
      moreOpen = false;
      confirmSkillId = null;
      render();
    };
    const onEsc = e => {
      if (e.key === 'Escape') {
        if (confirmSkillId) {
          confirmSkillId = null;
          render();
        } else if (moreOpen) {
          moreOpen = false;
          render();
        } else if (openSelectId) {
          openSelectId = null;
          render();
        } else if (open) {
          open = false;
          render();
        }
      }
    };
    const onViewportChange = () => {
      if (open) render();
      else fitPanel();
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onEsc);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', onViewportChange);
    mobileQuery?.addEventListener?.('change', onViewportChange);

    listeners = [
      () => document.removeEventListener('pointerdown', onOutside),
      () => document.removeEventListener('keydown', onEsc),
      () => window.removeEventListener('resize', onViewportChange),
      () => window.removeEventListener('orientationchange', onViewportChange),
      () => mobileQuery?.removeEventListener?.('change', onViewportChange),
    ];

    render();
  }

  function destroy() {
    clearTransientEffects();
    listeners.forEach(fn => fn());
    listeners = [];
    leaveTopLayer();
    root?.remove();
    root = shadow = panel = hostToastEl = null;
    open = false;
    openSelectId = null;
    moreOpen = false;
    confirmSkillId = null;
  }

  return {
    mount,
    destroy,
    render,
    toast,
    isOpen: () => open,
    openPanel: (targetTab = null) => {
      if (targetTab) tab = targetTab === 'presets' ? 'settings' : targetTab;
      open = true;
      openSelectId = null;
      moreOpen = false;
      confirmSkillId = null;
      render();
    },
    closePanel: ({ clearNotice = false } = {}) => {
      if (clearNotice) clearTransientEffects();
      open = false;
      openSelectId = null;
      moreOpen = false;
      confirmSkillId = null;
      render();
    },
    togglePanel: () => {
      open = !open;
      openSelectId = null;
      moreOpen = false;
      confirmSkillId = null;
      render();
    },
  };
}
