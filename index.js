/**
 * SOVRA系统 · SillyTavern 原生第三方扩展主入口
 * Author: 棠栀 Talia
 * Version: 2.9.3
 */

import { getContext, extension_settings, saveMetadataDebounced } from '../../../extensions.js';
import {
  eventSource,
  event_types,
  saveSettingsDebounced,
  setExtensionPrompt,
  extension_prompt_types,
  extension_prompt_roles,
} from '../../../../script.js';
import { SlashCommandParser } from '../../../slash-commands/SlashCommandParser.js';
import { SlashCommand } from '../../../slash-commands/SlashCommand.js';
import { SlashCommandArgument, ARGUMENT_TYPE } from '../../../slash-commands/SlashCommandArgument.js';

import {
  LEGACY_METADATA_KEY,
  METADATA_KEY,
  activateMask as coreActivateMask,
  armSkill as coreArmSkill,
  classifyMessageRole,
  clone,
  derive,
  dismissBlindboxManual as coreDismissBlindbox,
  dismissMaskManual as coreDismissMask,
  draw,
  drawBlindboxBuff as coreDrawBlindbox,
  extendMask as coreExtendMask,
  groupDanmakuStages,
  issueContract as coreIssueContract,
  makeAttempt,
  matchAnyStructuredSkill,
  newState,
  prismTags,
  reconcile,
  replyFor,
  rerollBlindboxBuff as coreRerollBlindbox,
  resolveAnchor,
  resolveContractManual as coreResolveContract,
  resolveRebateManual as coreResolveRebate,
  rewindForGeneration,
  settle,
  startRebate as coreStartRebate,
  summarizeFloorDeltas,
  validateState,
} from './src/core.js?v=2.9.3';
import {
  MODES,
  buildDisabledPrompt,
  buildRuntimePrompt,
  getFieldLabel,
  getMode,
  getSkillById,
} from './src/modes.js?v=2.9.3';
import {
  LEGACY_SETTINGS_KEY,
  SETTINGS_KEY,
  countPureProseWords,
  getActiveTaskPool,
  importUserConfig,
  normalizeSettings,
  recommendDanmakuClusters,
} from './src/presets.js?v=2.9.3';
import { THEMES } from './src/themes.js?v=2.9.3';
import { createPrismPanel } from './src/panel.js?v=2.9.3';

const PROMPT_KEY = 'sovra_runtime_v2';
const LEGACY_PROMPT_KEY = 'prism_universal_runtime_v2';
const SESSION_KEY = '__PRISM_UNIVERSAL_EXT_V2__';

let disposed = false;
let currentChat = '';
let state = null;
let attempt = null;
let generating = false;
let streamLocked = false;
let streamLockedAt = 0;
let stopped = false;
let pendingEnd = null;
let interruptedRewrite = null;
let promptRevision = 0;
let paintTimer = null;
let paintDeadline = 0;
let measureRaf = null;
let stageResizeTimer = null;
let stageResizeCleanup = null;
let lastSettledStamp = '';
let stageObserver = null;
let stageObserverRoot = null;
let chatObserver = null;
let chatObserverTarget = null;
let chatLease = null;
let panel = null;
let fabEl = null;
let fabScrollTimer = null;
let fabScrollCleanup = null;
let menuEl = null;
let settingsEl = null;

const generationFrames = [];
const replacements = new Map();
const stageNodes = new Set();
const footerNodes = new Set();
const hiddenParas = new Set();
const dirtyElements = new Set();
const pendingMeasureStages = new Map();
const eventBindings = [];

function ctx() {
  return getContext?.() || globalThis.SillyTavern?.getContext?.() || {};
}

function getSettings() {
  const raw = extension_settings[SETTINGS_KEY] ?? extension_settings[LEGACY_SETTINGS_KEY];
  const normalized = normalizeSettings(raw);
  extension_settings[SETTINGS_KEY] = normalized;
  return normalized;
}

function isExtensionEnabled() {
  return Boolean(getSettings().extensionEnabled);
}

function updateSettings(patch, silentSave = false) {
  const prevEnabled = Boolean(getSettings().extensionEnabled);
  const next = normalizeSettings({ ...getSettings(), ...patch });
  extension_settings[SETTINGS_KEY] = next;
  if (!silentSave) saveSettingsDebounced?.();
  if (prevEnabled && !next.extensionEnabled) {
    // 关闭总开关：先取消待执行的重绘定时器，再静默撤回注入、关闭面板并还原正文内联样式，不删任何存档
    clearTimeout(paintTimer);
    paintTimer = null;
    paintDeadline = 0;
    clearTimeout(fabScrollTimer);
    fabScrollTimer = null;
    fabEl?.classList.remove('is-tucked', 'tuck-left');
    panel?.closePanel({ clearNotice: true });
    clearPrompt();
    attempt = null;
    generating = false;
    streamLocked = false;
    generationFrames.length = 0;
    restoreInline();
  } else if (!prevEnabled && next.extensionEnabled) {
    // 重新启用总开关：原地恢复当前聊天与渲染
    loadChat();
  }
  syncHostDecorations();
  schedulePaint();
  return next;
}

function saveSettingsNow() {
  saveSettingsDebounced?.();
}

function chatKey() {
  const c = ctx();
  const id = c.getCurrentChatId?.() || c.chatId;
  if (!id) return '';
  const folder = c.groupId ? `group:${c.groupId}` : c.characters?.[c.characterId]?.avatar || '';
  return `${folder}::${id}`;
}

function isGroupChat() {
  return Boolean(ctx().groupId);
}

function isNewSwipeSlot(m) {
  return Array.isArray(m?.swipes) && m.swipes.length > 0 && Number(m.swipe_id) === m.swipes.length;
}

function toTimeKey(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) {
    const t = v.getTime();
    return Number.isFinite(t) ? String(t) : '';
  }
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  const parsed = Date.parse(String(v));
  return Number.isFinite(parsed) ? String(parsed) : String(v);
}

function readMessages() {
  return (ctx().chat || []).map((m, i) => {
    const placeholder = isNewSwipeSlot(m);
    const swipe = placeholder ? m.swipes.length - 1 : Number(m.swipe_id || 0);
    const text = placeholder ? m.swipes[swipe] : m.mes;
    const stamp = placeholder ? m.swipe_info?.[swipe]?.send_date ?? m.send_date : m.send_date;
    const rawGen = placeholder ? m.swipe_info?.[swipe]?.gen_started ?? m.gen_started : m.gen_started;
    return {
      id: i,
      text: String(text || ''),
      swipe,
      stamp: stamp == null ? '' : String(stamp),
      genId: toTimeKey(rawGen),
      role: classifyMessageRole(m, i),
    };
  });
}

function active() {
  return Boolean(state && currentChat && currentChat === chatKey());
}

function detectCharPrism() {
  return Boolean(window.__PRISM_TAVERN_HELPER_V1__ || document.getElementById('prism-th-host'));
}

function saveChatState() {
  if (!active()) return;
  const c = ctx();
  if (!c.chatMetadata || typeof c.chatMetadata !== 'object') return;
  c.chatMetadata[METADATA_KEY] = clone(state);
  if (typeof saveMetadataDebounced === 'function') saveMetadataDebounced();
  else if (typeof c.saveMetadata === 'function') void c.saveMetadata();
}

function clearPrompt() {
  ++promptRevision;
  try {
    const prompts = ctx().extensionPrompts;
    if (prompts && PROMPT_KEY in prompts) delete prompts[PROMPT_KEY];
    if (prompts && LEGACY_PROMPT_KEY in prompts) delete prompts[LEGACY_PROMPT_KEY];
    setExtensionPrompt?.(PROMPT_KEY, '', extension_prompt_types?.IN_CHAT ?? 1, 0, false, extension_prompt_roles?.SYSTEM ?? 0);
    setExtensionPrompt?.(LEGACY_PROMPT_KEY, '', extension_prompt_types?.IN_CHAT ?? 1, 0, false, extension_prompt_roles?.SYSTEM ?? 0);
  } catch (e) {
    console.warn('[SOVRA] clearPrompt failed', e);
  }
}

function writePrompt(content) {
  const frameId = generationFrames.at(-1)?.id;
  const revision = ++promptRevision;
  setExtensionPrompt(
    PROMPT_KEY,
    content,
    extension_prompt_types?.IN_CHAT ?? 1,
    0,
    false,
    extension_prompt_roles?.SYSTEM ?? 0,
    () => revision === promptRevision && active() && generationFrames.at(-1)?.id === frameId
  );
}

function releaseLease() {
  chatLease?.ready?.();
  chatLease?.release?.();
  chatLease = null;
}

function readChatLedger() {
  const settings = getSettings();
  const c = ctx();
  const saved = c.chatMetadata?.[METADATA_KEY] ?? c.chatMetadata?.[LEGACY_METADATA_KEY];
  try {
    const candidate = saved === undefined ? newState(settings) : validateState(clone(saved));
    // 默认开启（用户要关闭直接去扩展抽屉把「启用扩展」设为否）
    candidate.enabled = true;
    state = candidate;
    const msgs = readMessages();
    reconcile(state, msgs, settings);
    if (!state.initialized || !derive(state, settings, msgs).round) {
      draw(state, msgs, settings);
    }
  } catch (err) {
    console.error('[SOVRA] readChatLedger failed', err);
    state = newState(settings);
    const msgs = readMessages();
    draw(state, msgs, settings);
  }
  syncHostDecorations();
  panel?.render();
  schedulePaint();
  // 初次使用直接弹出系统选择引导面板
  if (!settings.onboardingDone && isExtensionEnabled() && !panel?.isOpen()) {
    panel?.openPanel('skills');
  }
}

function loadChat() {
  if (disposed) return;
  if (!isExtensionEnabled()) {
    clearPrompt();
    attempt = null;
    generating = false;
    streamLocked = false;
    generationFrames.length = 0;
    restoreInline();
    syncHostDecorations();
    return;
  }
  clearPrompt();
  attempt = null;
  generating = false;
  streamLocked = false;
  generationFrames.length = 0;
  stopped = false;
  currentChat = chatKey();
  state = null;
  restoreInline();
  connectObserver();
  if (!currentChat) {
    releaseLease();
    syncHostDecorations();
    panel?.render();
    return;
  }
  if (!navigator.locks?.request || (chatLease?.key === currentChat && chatLease.held)) {
    readChatLedger();
    return;
  }
  releaseLease();
  const lease = (chatLease = { key: currentChat });
  lease.reading = new Promise(resolve => {
    lease.ready = () => {
      lease.reading = null;
      resolve();
    };
  });
  navigator.locks
    .request(`prism-universal-ledger:${currentChat}`, { ifAvailable: true }, lock => {
      if (disposed || chatLease !== lease || chatKey() !== lease.key) return;
      if (!lock) {
        readChatLedger();
        panel?.toast('此聊天已在其他标签页打开，请注意避免双窗口同时操作 SOVRA。');
        return;
      }
      return new Promise(release => {
        lease.held = true;
        lease.release = release;
        readChatLedger();
        lease.ready();
      });
    })
    .catch(() => {
      if (!disposed && chatLease === lease) readChatLedger();
    })
    .finally(lease.ready);
}

function syncLedger() {
  if (!active() || generating) return;
  if (streamLocked && !isHostActivelyStreaming()) streamLocked = false;
  const settings = getSettings();
  const msgs = readMessages();
  if (reconcile(state, msgs, settings)) {
    clearPrompt();
    saveChatState();
    if (state.lastNotice) panel?.toast(state.lastNotice);
  }
  if (!derive(state, settings, msgs).round) {
    draw(state, msgs, settings);
    saveChatState();
  }
  syncHostDecorations();
  panel?.render();
  schedulePaint(120, 260);
}

async function beginGeneration(type, options, dryRun) {
  if (dryRun || disposed || !isExtensionEnabled()) return;
  const isQuiet = ['quiet', 'impersonate'].includes(type) || Boolean(options?.quiet_prompt || options?.quietToLoud);
  if (!isQuiet) {
    // 一旦进入生成/流式输出，立刻锁住正文渲染，避免边流式边重绘闪烁
    streamLocked = true;
    streamLockedAt = Date.now();
    clearTimeout(paintTimer);
    paintTimer = null;
    paintDeadline = 0;
  }
  if (pendingEnd) await commitEnd(pendingEnd);
  if (currentChat !== chatKey()) loadChat();
  const lease = chatLease;
  if (lease?.reading) {
    await lease.reading;
    if (disposed || lease !== chatLease) return;
  }
  if (!active()) return;
  generationFrames.push({ id: `${Date.now()}-${Math.random()}`, type: type || 'normal', owned: false, quiet: isQuiet });
}

async function prepareGeneration(type, options, dryRun) {
  if (dryRun || disposed || !isExtensionEnabled()) {
    if (!isExtensionEnabled()) clearPrompt();
    return;
  }
  if (['quiet', 'impersonate'].includes(type) || options?.quiet_prompt || options?.quietToLoud) return;
  if (pendingEnd) await commitEnd(pendingEnd);
  if (generating || disposed) return;
  if (currentChat !== chatKey()) loadChat();
  const lease = chatLease;
  if (lease?.reading) {
    await lease.reading;
    if (disposed || lease !== chatLease) return;
  }
  if (!active()) return;

  const frame = generationFrames.at(-1) || { id: `${Date.now()}-${Math.random()}`, type: type || 'normal', owned: false };
  if (!generationFrames.length) generationFrames.push(frame);
  clearPrompt();
  frame.owned = true;

  // 若本聊天关闭了 SOVRA，静默不注入（若曾开启过历史回复，注入简短关闭指令避免 AI 惯性复读标记）
  if (!state.enabled) {
    const msgs = readMessages();
    const hadHistoryTags = msgs.slice(-4).some(m => /[\[\【](?:SOVRA|PRISM)(?:_DM|_TASK|_CONTRACT|_REBATE)?\s*[:：]/i.test(m.text));
    if (hadHistoryTags) writePrompt(buildDisabledPrompt());
    return;
  }

  interruptedRewrite = null;
  syncLedger();
  const settings = getSettings();
  const snapshot = readMessages();
  const draftState = clone(state);
  rewindForGeneration(draftState, snapshot, type);
  const appendsReply = type === 'regenerate' && snapshot.at(-1)?.role === 'user';
  const effectiveType = appendsReply ? 'normal' : type || 'normal';

  attempt = {
    ...makeAttempt(draftState, snapshot, effectiveType, settings),
    stagedEvents: draftState.events,
    chat: currentChat,
    frame: frame.id,
  };
  generating = true;
  stopped = false;

  try {
    const view = derive(draftState, settings, snapshot);
    const payload = buildRuntimePrompt({
      state: draftState,
      view,
      attempt,
      settings,
      messages: snapshot,
      isGroup: isGroupChat(),
    });
    writePrompt(payload);
    panel?.render();
  } catch (err) {
    generating = false;
    attempt = null;
    clearPrompt();
    console.error('[SOVRA] prepareGeneration failed', err);
  }
}

async function commitEnd(end) {
  if (pendingEnd !== end) return;
  pendingEnd = null;
  if (!disposed && attempt === end.job) finishGeneration(true, end.reply);
}

function endGeneration(success) {
  if (!isExtensionEnabled()) return;
  if (pendingEnd && pendingEnd.job === attempt) {
    if (!success) {
      pendingEnd = null;
      stopped = true;
      finishGeneration(false);
    }
    return;
  }
  const frame = generationFrames.pop();
  if (frame && (!frame.owned || (attempt && attempt.frame !== frame.id))) {
    if (!generationFrames.some(f => !f.quiet)) {
      streamLocked = false;
      schedulePaint(160);
    }
    return;
  }
  if (!frame && !attempt) {
    streamLocked = false;
    schedulePaint(160);
    return;
  }
  if (success && attempt && ctx().streamingProcessor?.abortController?.signal?.aborted) success = false;
  if (success && attempt) {
    clearPrompt();
    const end = (pendingEnd = { job: attempt, reply: replyFor(attempt, readMessages()) });
    setTimeout(() => void commitEnd(end), 0);
    return;
  }
  if (!success) stopped = true;
  finishGeneration(success);
}

function finishGeneration(success, endedReply) {
  clearPrompt();
  const job = attempt;
  attempt = null;
  generating = false;
  streamLocked = false;
  if (!job || job.chat !== currentChat || job.chat !== chatKey() || !active()) {
    panel?.render();
    return;
  }
  const settings = getSettings();
  const msgs = readMessages();

  if (success && !stopped && state.enabled) {
    const current = replyFor(job, msgs);
    // 允许第三方插件（插图/状态栏/正则等）在 GENERATION_ENDED 同 tick 内改写正文，只要楼层与 swipe 一致且非空即可正常结算
    const reply =
      endedReply && current?.id === endedReply.id && current.swipe === endedReply.swipe && current.text.trim().length > 0
        ? current
        : null;
    if (reply) {
      state.events = clone(job.stagedEvents);
      const reserved = state.pending;
      const rolled = reconcile(state, msgs, settings);
      if (rolled && job.pending && reserved?.id === job.pending.id) state.pending = reserved;
      const settled = settle(state, job, reply, msgs, settings);
      const afterView = derive(state, settings, msgs);
      if (afterView.tasks.length && afterView.tasks.every(t => t.done)) {
        draw(state, msgs, settings);
      }
      if (settled.awards.length || settled.contractCompleted || settled.rebateCompleted || job.pending || rolled) {
        if (state.lastNotice) panel?.toast(state.lastNotice);
      }
    } else {
      if (endedReply) reconcile(state, msgs, settings);
      else if (['regenerate', 'swipe'].includes(job.type)) interruptedRewrite = ctx().chat?.at(-1);
      if (job.pending && state.pending?.id === job.pending.id) {
        state.pending = null;
        state.lastNotice = '本轮没有产生可结算的新回复，预留积分已释放。';
        panel?.toast(state.lastNotice);
      }
    }
  } else {
    if (['swipe', 'regenerate'].includes(job.type)) interruptedRewrite = ctx().chat?.at(-1);
    if (state.pending?.id === job.pending?.id) state.pending = null;
    state.lastNotice = '生成已中断或系统已暂停，本轮未扣分。';
    panel?.toast(state.lastNotice);
  }

  saveChatState();
  const tailMsg = msgs.at(-1);
  lastSettledStamp = `${currentChat}|${msgs.length}|${tailMsg?.swipe ?? 0}|${tailMsg?.text?.length ?? 0}`;
  syncHostDecorations();
  panel?.render();
  schedulePaint(160);
}

/* ================== 聊天正文内联气泡 & 弹幕渲染 ================== */
function getHiddenSelector() {
  const tags = getSettings().excludedTags || [];
  return [...tags, '.mes_reasoning'].join(',');
}

function ensureStageObserver() {
  if (typeof IntersectionObserver !== 'function') return null;
  const root = document.getElementById('chat') || null;
  if (stageObserver && stageObserverRoot === root) return stageObserver;
  stageObserver?.disconnect();
  stageObserverRoot = root;
  stageObserver = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
      }
    },
    { root, rootMargin: '24px 0px' }
  );
  for (const st of stageNodes) {
    if (st.isConnected) stageObserver.observe(st);
  }
  return stageObserver;
}

function flushPendingStageMeasurements() {
  measureRaf = null;
  if (!pendingMeasureStages.size) return;
  const jobs = [];
  // Phase 1: 批量只读测量（避免读写交替触发强制同步回流）
  for (const [stage, viewport] of pendingMeasureStages) {
    if (!stage.isConnected || !viewport.isConnected) continue;
    const stageW = viewport.clientWidth;
    const tracks = [...viewport.querySelectorAll('.prism-u-dm-track')];
    const trackWidths = stageW ? tracks.map(tr => Math.max(110, tr.scrollWidth || 220)) : null;
    jobs.push({ stage, stageW, tracks, trackWidths });
  }
  pendingMeasureStages.clear();

  // Phase 2: 批量只写 CSS 变量并统一启动平滑滚动（起点精准设为弹幕视口右边缘 stageW，确保从最右侧一点点滚入）
  const phaseRatios = [0.06, 0.36, 0.66];
  for (const { stage, stageW, tracks, trackWidths } of jobs) {
    if (stageW && trackWidths) {
      const compact = stageW < 440;
      const speeds = compact ? [54, 48, 60] : [68, 60, 76];
      const fromPx = `${Math.ceil(stageW)}px`;
      stage.querySelector('.prism-u-dm-viewport')?.style.setProperty('--dm-stage-w', fromPx);
      tracks.forEach((tr, idx) => {
        const dist = stageW + trackWidths[idx];
        const speed = speeds[idx % speeds.length];
        const dur = Math.max(5.5, dist / speed);
        const delay = -(dur * phaseRatios[idx % phaseRatios.length]);
        tr.style.setProperty('--dm-stage-w', fromPx);
        tr.style.setProperty('--dm-dur', `${dur.toFixed(2)}s`);
        tr.style.setProperty('--dm-delay', `${delay.toFixed(2)}s`);
      });
    }
    stage.classList.remove('is-pending');
  }
}

function queueStageMeasure(stage, viewport) {
  pendingMeasureStages.set(stage, viewport);
  if (measureRaf) return;
  measureRaf = requestAnimationFrame(flushPendingStageMeasurements);
}

function removeStageNode(stage) {
  if (!stage) return;
  stageObserver?.unobserve(stage);
  pendingMeasureStages.delete(stage);
  stageNodes.delete(stage);
  if (stage.isConnected) stage.remove();
}

function restoreInline() {
  if (measureRaf) {
    cancelAnimationFrame(measureRaf);
    measureRaf = null;
  }
  pendingMeasureStages.clear();
  for (const stage of [...stageNodes]) {
    removeStageNode(stage);
  }
  stageNodes.clear();
  for (const footer of [...footerNodes]) {
    if (footer.isConnected) footer.remove();
  }
  footerNodes.clear();
  for (const p of hiddenParas) {
    p.classList?.remove('prism-u-empty-dm-p');
  }
  hiddenParas.clear();
  const normalizedParents = new Set();
  for (const [node, raw] of replacements) {
    if (node.isConnected) {
      if (node.parentNode) normalizedParents.add(node.parentNode);
      node.replaceWith(document.createTextNode(raw));
    }
  }
  replacements.clear();
  for (const parent of normalizedParents) {
    if (parent.isConnected) parent.normalize();
  }
  dirtyElements.clear();
  document.querySelectorAll('#chat .mes_text[data-prism-sig]').forEach(el => {
    delete el.dataset.prismSig;
  });
}

function mountDanmakuStage(anchorEl, dmTexts, themeAttr, toneAttr, sig) {
  const laneCount = dmTexts.length >= 5 ? 3 : 2;
  const lanes = Array.from({ length: laneCount }, () => []);
  dmTexts.forEach((txt, idx) => lanes[idx % laneCount].push({ text: txt, idx }));

  const stage = document.createElement('div');
  stage.className = 'prism-u-dm-stage is-pending';
  stage.dataset.theme = themeAttr;
  stage.dataset.tone = toneAttr;
  stage.dataset.dmSig = sig;
  stage.dataset.dmCount = String(dmTexts.length);

  const head = document.createElement('div');
  head.className = 'prism-u-dm-head';

  const title = document.createElement('span');
  title.className = 'prism-u-dm-title';
  const dot = document.createElement('i');
  dot.className = 'prism-u-dm-dot';
  dot.setAttribute('aria-hidden', 'true');
  const nameSpan = document.createElement('span');
  nameSpan.textContent = '弹幕';
  const countSpan = document.createElement('span');
  countSpan.className = 'prism-u-dm-count';
  countSpan.textContent = `${dmTexts.length} 条滚动中`;
  title.append(dot, nameSpan, countSpan);

  const ctrls = document.createElement('div');
  ctrls.className = 'prism-u-dm-ctrls';
  const pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.className = 'prism-u-dm-btn';
  pauseBtn.dataset.dmAct = 'pause';
  pauseBtn.textContent = '暂停';

  const listBtn = document.createElement('button');
  listBtn.type = 'button';
  listBtn.className = 'prism-u-dm-btn';
  listBtn.dataset.dmAct = 'list';
  listBtn.textContent = '全部';
  ctrls.append(pauseBtn, listBtn);
  head.append(title, ctrls);

  const initW = Math.max(320, Math.ceil(anchorEl?.parentElement?.clientWidth || 720));
  const initFromPx = `${initW}px`;
  const viewport = document.createElement('div');
  viewport.className = 'prism-u-dm-viewport';
  viewport.dataset.lanes = String(laneCount);
  viewport.style.setProperty('--dm-stage-w', initFromPx);

  lanes.forEach((items, laneIdx) => {
    const lane = document.createElement('div');
    lane.className = 'prism-u-dm-lane';
    const track = document.createElement('div');
    track.className = 'prism-u-dm-track';
    const estW = items.reduce((s, it) => s + it.text.length * 14 + 68, 0);
    const estDur = Math.max(6, (initW + estW) / [68, 60, 76][laneIdx % 3]);
    track.style.setProperty('--dm-stage-w', initFromPx);
    track.style.setProperty('--dm-dur', `${estDur.toFixed(2)}s`);
    track.style.setProperty('--dm-delay', `${(-(estDur * [0.06, 0.36, 0.66][laneIdx % 3])).toFixed(2)}s`);

    items.forEach(({ text, idx }) => {
      const chip = document.createElement('span');
      const isHighlight = dmTexts.length >= 4 && idx % 5 === 0;
      chip.className = isHighlight ? 'prism-u-dm-item is-sc' : 'prism-u-dm-item';
      chip.dataset.accent = String(idx % 4);
      chip.dataset.size = ['sm', 'md', 'lg'][idx % 3];
      chip.textContent = text;
      track.append(chip);
    });
    lane.append(track);
    viewport.append(lane);
  });

  const listEl = document.createElement('div');
  listEl.className = 'prism-u-dm-list';
  listEl.hidden = true;
  dmTexts.forEach(txt => {
    const chip = document.createElement('span');
    chip.className = 'prism-u-dm-list-item';
    chip.textContent = txt;
    listEl.append(chip);
  });

  stage.addEventListener('click', e => {
    const btn = e.target.closest('[data-dm-act]');
    if (!btn) return;
    e.stopPropagation();
    const act = btn.dataset.dmAct;
    if (act === 'pause') {
      const paused = stage.classList.toggle('is-paused');
      pauseBtn.textContent = paused ? '继续' : '暂停';
      countSpan.textContent = paused ? `${dmTexts.length} 条已暂停` : `${dmTexts.length} 条滚动中`;
    } else if (act === 'list') {
      const showList = stage.classList.toggle('is-list');
      viewport.hidden = showList;
      listEl.hidden = !showList;
      pauseBtn.hidden = showList;
      listBtn.textContent = showList ? '滚屏' : '全部';
      if (!showList) queueStageMeasure(stage, viewport);
    }
  });

  stage.append(head, viewport, listEl);
  anchorEl.after(stage);
  stageNodes.add(stage);
  ensureStageObserver()?.observe(stage);
  queueStageMeasure(stage, viewport);
  return stage;
}

function prevNonEmptySibling(node) {
  let cur = node?.previousSibling || null;
  while (cur && cur.nodeType === 3 && !cur.nodeValue) cur = cur.previousSibling;
  return cur;
}

function nextNonEmptySibling(node) {
  let cur = node?.nextSibling || null;
  while (cur && cur.nodeType === 3 && !cur.nodeValue) cur = cur.nextSibling;
  return cur;
}

function isAtBlockEnd(block, node) {
  let cur = node;
  while (cur && cur !== block) {
    let sib = cur.nextSibling;
    while (sib) {
      if (sib.nodeType === 3 && sib.nodeValue.trim()) return false;
      if (
        sib.nodeType === 1 &&
        !sib.classList?.contains('prism-u-hidden-tag') &&
        !sib.classList?.contains('prism-u-empty-dm-p') &&
        sib.tagName !== 'BR'
      ) {
        return false;
      }
      sib = sib.nextSibling;
    }
    cur = cur.parentNode;
  }
  return cur === block;
}

function danmakuListMarker(node, start, end) {
  const before = node.nodeValue.slice(0, start);
  const marker = /(^|[\r\n])([ \t]*(?:[-•·*+]|[0-9０-９]+[.)）．、:：]|[①-⑳])[ \t]*)$/u.exec(before);
  if (!marker) return '';
  const prev = prevNonEmptySibling(node);
  if (!marker[1] && prev && prev.nodeName !== 'BR') return '';
  const after = node.nodeValue.slice(end);
  if (!/^[ \t]*(?:\r?\n|$)/.test(after)) return '';
  const next = nextNonEmptySibling(node);
  if (!/[\r\n]/.test(after) && next && next.nodeName !== 'BR') return '';
  return marker[2];
}

function isHiddenOrEmptySibling(sib) {
  if (!sib) return true;
  if (sib.nodeType === 3) return !sib.nodeValue.trim();
  if (sib.nodeType === 1) {
    return (
      sib.tagName === 'BR' ||
      sib.classList?.contains('prism-u-hidden-tag') ||
      sib.classList?.contains('prism-u-empty-dm-p')
    );
  }
  return false;
}

function hiddenTagLineBreaks(node, start, end, listMarker) {
  const value = node.nodeValue || '';
  const before = value.slice(0, start - listMarker.length);
  const after = value.slice(end);
  const prev = prevNonEmptySibling(node);
  const next = nextNonEmptySibling(node);

  // 仅当隐藏标签独占一整行时吸收附带换行（适用于 white-space: pre-wrap 文本节点与 <br>\n），绝不误吞正文同行换行
  const beforeMatch = /(?:^|(\r?\n))([ \t]*)$/.exec(before);
  if (!beforeMatch) return { leadingBreak: '', trailingBreak: '' };
  const hasLineStart =
    Boolean(beforeMatch[1]) ||
    (beforeMatch.index === 0 && (!prev || prev.nodeName === 'BR' || prev.classList?.contains('prism-u-hidden-tag')));
  if (!hasLineStart) return { leadingBreak: '', trailingBreak: '' };

  const afterMatch = /^([ \t]*)(\r?\n)?/.exec(after);
  const afterRest = after.slice(afterMatch[0].length);
  const hasTrailingNewline = Boolean(afterMatch[2]);
  const lineEndsHere =
    hasTrailingNewline ||
    (!afterRest && (!next || next.nodeName === 'BR' || next.classList?.contains('prism-u-hidden-tag')));
  if (!lineEndsHere) return { leadingBreak: '', trailingBreak: '' };

  if (hasTrailingNewline) {
    const leadingAfterBr =
      beforeMatch[1] && beforeMatch.index === 0 && prev?.nodeName === 'BR'
        ? beforeMatch[1] + beforeMatch[2]
        : '';
    return { leadingBreak: leadingAfterBr, trailingBreak: afterMatch[0] };
  }

  if (beforeMatch[1]) {
    if (beforeMatch.index === 0 && prev?.nodeName === 'BR') {
      return { leadingBreak: beforeMatch[1] + beforeMatch[2], trailingBreak: '' };
    }
    let sib = node.nextSibling;
    let onlyHiddenAfter = true;
    while (sib) {
      if (!isHiddenOrEmptySibling(sib)) {
        onlyHiddenAfter = false;
        break;
      }
      sib = sib.nextSibling;
    }
    if (onlyHiddenAfter) {
      return { leadingBreak: beforeMatch[1] + beforeMatch[2], trailingBreak: '' };
    }
  }
  return { leadingBreak: '', trailingBreak: '' };
}

function isOnlyHiddenBlockContent(el) {
  return [...el.childNodes].every(
    ch =>
      (ch.nodeType === 3 && !ch.nodeValue.trim()) ||
      (ch.nodeType === 1 &&
        (ch.classList?.contains('prism-u-hidden-tag') ||
          ch.classList?.contains('prism-u-empty-dm-p') ||
          ch.tagName === 'BR'))
  );
}

function hideEmptyDanmakuBlocks(element) {
  const tags = [...element.querySelectorAll('.prism-u-hidden-tag')];
  const nextHidden = new Set();
  const collectIfHidden = block => {
    if (!block || block === element || !element.contains(block)) return;
    if (isOnlyHiddenBlockContent(block)) nextHidden.add(block);
  };
  for (const tag of tags) collectIfHidden(tag.closest('p'));
  for (const tag of tags) collectIfHidden(tag.closest('li'));
  for (const tag of tags) collectIfHidden(tag.closest('ul,ol'));

  // 差量更新，仅对真正变化的块切换 class，避免重复移除又添加 display:none 触发无谓回流
  element.querySelectorAll('.prism-u-empty-dm-p').forEach(el => {
    if (el.tagName === 'BR' || nextHidden.has(el)) return;
    el.classList.remove('prism-u-empty-dm-p');
    hiddenParas.delete(el);
  });
  for (const block of nextHidden) {
    if (!block.classList.contains('prism-u-empty-dm-p')) {
      block.classList.add('prism-u-empty-dm-p');
    }
    hiddenParas.add(block);
  }
}

function hideOrphanHiddenTagBreaks(element) {
  const tags = [...element.querySelectorAll('.prism-u-hidden-tag')];
  if (!tags.length) return;
  const containers = new Set();
  for (const tag of tags) {
    const parent = tag.parentElement;
    if (!parent || !element.contains(parent)) continue;
    if (parent.closest?.('.prism-u-empty-dm-p')) continue;
    containers.add(parent);
  }
  const markBr = br => {
    if (!br || br.tagName !== 'BR') return;
    br.classList.add('prism-u-empty-dm-p');
    hiddenParas.add(br);
  };
  for (const container of containers) {
    const segments = [];
    let cur = { hasHidden: false, hasStage: false, hasOther: false, trailingBr: null };
    for (const ch of container.childNodes) {
      if (ch.nodeType === 1 && ch.tagName === 'BR') {
        cur.trailingBr = ch;
        segments.push(cur);
        cur = { hasHidden: false, hasStage: false, hasOther: false, trailingBr: null };
        continue;
      }
      if (ch.nodeType === 3) {
        if (ch.nodeValue.trim()) cur.hasOther = true;
        continue;
      }
      if (ch.nodeType === 1) {
        if (ch.classList?.contains('prism-u-hidden-tag') || ch.classList?.contains('prism-u-empty-dm-p')) {
          cur.hasHidden = true;
        } else if (ch.classList?.contains('prism-u-dm-stage')) {
          cur.hasStage = true;
        } else {
          cur.hasOther = true;
        }
      }
    }
    segments.push(cur);

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!seg.trailingBr) continue;
      // 本行仅含隐藏标签（及原地挂载的弹幕窗）-> 收起紧跟其后的 <br>（避免在弹幕窗上方或与紧随的总评卡片之间堆出多行空白）
      if (seg.hasHidden && !seg.hasOther) {
        markBr(seg.trailingBr);
        continue;
      }
      // 本行有正文，但后续紧接的全是隐藏标签行且延伸至容器末尾，或紧接块级弹幕窗 -> 收起前导 <br>
      let j = i + 1;
      let runHasHidden = false;
      let runHasStage = false;
      while (j < segments.length && !segments[j].hasOther) {
        if (segments[j].hasHidden) runHasHidden = true;
        if (segments[j].hasStage) runHasStage = true;
        j++;
      }
      if (runHasHidden && (j === segments.length || runHasStage)) {
        markBr(seg.trailingBr);
      }
    }
  }
}

function resolveDanmakuStageAnchor(element, lastSpan) {
  let outerHidden = null;
  let cur = lastSpan.parentElement;
  while (cur && cur !== element) {
    if (cur.classList?.contains('prism-u-empty-dm-p')) outerHidden = cur;
    cur = cur.parentElement;
  }
  if (outerHidden) {
    const parentList = outerHidden.parentElement;
    if (
      outerHidden.tagName === 'LI' &&
      parentList &&
      (parentList.tagName === 'UL' || parentList.tagName === 'OL') &&
      element.contains(parentList) &&
      isAtBlockEnd(parentList, outerHidden)
    ) {
      return parentList;
    }
    return outerHidden;
  }
  const li = lastSpan.closest('li');
  if (li && li !== element && element.contains(li) && isAtBlockEnd(li, lastSpan)) {
    const list = li.closest('ul,ol');
    if (list && list !== element && element.contains(list) && isAtBlockEnd(list, li)) {
      return list;
    }
  }
  const p = lastSpan.closest('p');
  if (p && p !== element && element.contains(p) && !p.closest('li') && isAtBlockEnd(p, lastSpan)) {
    return p;
  }
  return lastSpan;
}

function paidPositions(message, receipts, visibleTags, excludedTags) {
  const positions = new Set();
  if (!receipts?.length || !message) return positions;
  const rawTags = prismTags(message.text, excludedTags);
  for (const receipt of receipts) {
    const same = rawTags.filter(t => t.text === receipt.result);
    const located = same.filter(t => t.start >= receipt.offset && t.end <= receipt.end);
    const targetRaw = located.length === 1 ? located[0] : same.length === 1 ? same[0] : null;
    const visible = visibleTags.filter(t => t.body === receipt.result);
    if (targetRaw && visible.length === same.length) {
      positions.add(visible[same.indexOf(targetRaw)].index);
    } else if (visible.length === 1) {
      positions.add(visible[0].index);
    }
  }
  return positions;
}

function upsertLedgerFooter(element, deltaInfo, themeAttr, toneAttr, footerSig) {
  let footer = element.querySelector(':scope > .prism-u-ledger-footer');
  if (!deltaInfo) {
    if (footer) {
      footerNodes.delete(footer);
      footer.remove();
    }
    return;
  }
  if (!footer) {
    footer = document.createElement('div');
    footer.className = 'prism-u-ledger-footer';
    element.append(footer);
    footerNodes.add(footer);
  } else if (footer.nextSibling) {
    element.append(footer);
  }

  footer.dataset.theme = themeAttr;
  footer.dataset.tone = toneAttr;
  const isQuiet = !deltaInfo.items.length;
  footer.classList.toggle('is-quiet', isQuiet);
  if (footer.dataset.lfSig === footerSig) return;
  footer.dataset.lfSig = footerSig;

  if (isQuiet) {
    const quiet = document.createElement('span');
    quiet.className = 'prism-u-lf-quiet';
    quiet.textContent = `✦ 本楼积分不变 · 余额 ${deltaInfo.balance} P`;
    footer.replaceChildren(quiet);
    return;
  }

  const main = document.createElement('div');
  main.className = 'prism-u-lf-main';

  const badge = document.createElement('span');
  badge.className = 'prism-u-lf-badge';
  badge.textContent = '积分变动';

  const itemsWrap = document.createElement('span');
  itemsWrap.className = 'prism-u-lf-items';
  for (const it of deltaInfo.items) {
    const chip = document.createElement('span');
    chip.className = `prism-u-lf-chip ${it.delta >= 0 ? 'pos' : 'neg'}`;
    chip.textContent = it.label;
    itemsWrap.append(chip);
  }
  main.append(badge, itemsWrap);

  const bal = document.createElement('span');
  bal.className = 'prism-u-lf-bal';
  bal.title = '本楼结算后 SOVRA 积分余额';
  bal.textContent = `余额 ${deltaInfo.balance} P`;

  footer.replaceChildren(main, bal);
}

function paintMessage(element, message, receipts, settings, themeAttr, toneAttr, allowDanmaku = false) {
  if (!active() || !state.enabled || !element?.isConnected) return;
  if (element.closest('.mes')?.getAttribute('is_user') !== 'false') return;

  const hiddenSel = getHiddenSelector();
  const excludedSel = `${hiddenSel},.prism-u-inline,.prism-u-dm,.prism-u-dm-stage,.prism-u-ledger-footer,.prism-u-hidden-tag`;
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;
  let text = '';
  const seen = new Set();

  while ((node = walker.nextNode())) {
    if (
      node.parentElement?.closest(hiddenSel) ||
      node.parentElement?.closest('.prism-u-dm-stage') ||
      node.parentElement?.closest('.prism-u-ledger-footer')
    ) {
      continue;
    }
    const existing = node.parentElement?.closest('.prism-u-inline,.prism-u-dm,.prism-u-hidden-tag');
    if (existing && (!replacements.has(existing) || seen.has(existing))) continue;
    const raw = existing ? replacements.get(existing) : node.nodeValue;
    if (existing) seen.add(existing);
    nodes.push({ node: existing || node, start: text.length, end: text.length + raw.length, existing });
    text += raw;
  }

  const matches = [...text.matchAll(/[\[\【](?:SOVRA|PRISM)_TASK\s*[:：][^\[\]\【\】]*[\]\】]|[\[\【](?:SOVRA|PRISM)_CONTRACT\s*[:：][^\[\]\【\】]*[\]\】]|[\[\【](?:SOVRA|PRISM)_REBATE\s*[:：][^\[\]\【\】]*[\]\】]|[\[\【](?:SOVRA|PRISM)_DM\s*[:：]\s*([^\[\]\【\】]+)[\]\】]|[\[\【](?:SOVRA|PRISM)\s*[:：]\s*([^\[\]\【\】]+)[\]\】]/gi)];
  // 仅最新一楼展示弹幕。整楼三条起只使用滚屏，窗口数量按纯正文字数限制。
  const dmMatches = allowDanmaku ? matches.filter(m => m[1]?.trim()) : [];
  const staticDmMatches = new Set(dmMatches.length < 3 ? dmMatches : []);
  const dmClusters = dmMatches.length >= 3
    ? groupDanmakuStages(text, dmMatches, recommendDanmakuClusters(countPureProseWords(message?.text || text, settings.excludedTags)))
    : [];

  const prismOnlyMatches = matches
    .filter(m => /^[\[\【](?:SOVRA|PRISM)\s*[:：]/i.test(m[0]))
    .map(m => ({ raw: m[0], body: (m[2] || '').trim(), index: m.index }));
  const paid = paidPositions(message, receipts, prismOnlyMatches, settings.excludedTags);

  const matchSpans = new Map();

  for (const match of [...matches].reverse()) {
    const start = match.index;
    const end = start + match[0].length;
    const first = nodes.find(n => n.start <= start && n.end > start);
    const last = nodes.find(n => n.start < end && n.end >= end);
    if (!first || !last || !first.node.isConnected || !last.node.isConnected) continue;
    if ((first.existing || last.existing) && first !== last) continue;

    const span = first.existing || document.createElement('span');
    const rawStr = match[0];

    if (/^[\[\【](?:SOVRA|PRISM)_(?:TASK|CONTRACT|REBATE)\s*[:：]/i.test(rawStr)) {
      if (first.existing) {
        matchSpans.set(match, span);
        continue;
      }
      span.className = 'prism-u-hidden-tag';
      span.textContent = rawStr;
    } else if (match[1] !== undefined) {
      if (!staticDmMatches.has(match)) {
        if (!first.existing || span.className !== 'prism-u-hidden-tag') {
          span.className = 'prism-u-hidden-tag';
          delete span.dataset.theme;
          delete span.dataset.tone;
          span.textContent = rawStr;
        }
      } else {
        const dmText = (match[1] || '').trim();
        span.className = 'prism-u-dm';
        span.dataset.theme = themeAttr;
        span.dataset.tone = toneAttr;
        if (span.textContent !== dmText) span.textContent = dmText;
      }
    } else {
      const value = (match[2] || '').trim();
      const matched = matchAnyStructuredSkill(value);
      const verified = Boolean(matched && paid.has(start));
      const title = verified ? `◈ SOVRA · ${matched.skill.name}` : matched ? '✦ SOVRA · 小插曲' : '✦ SOVRA';
      const inlineKey = `${verified ? '1' : '0'}|${title}|${value}`;
      span.className = `prism-u-inline${verified ? ' prism-u-result' : matched ? ' prism-u-casual' : ''}`;
      span.dataset.theme = themeAttr;
      span.dataset.tone = toneAttr;
      if (!first.existing || span.dataset.prismInlineKey !== inlineKey) {
        span.dataset.prismInlineKey = inlineKey;
        const label = document.createElement('span');
        label.className = 'prism-u-label';
        label.textContent = title;
        const body = document.createElement('span');
        body.className = 'prism-u-body';
        body.textContent = matched
          ? Object.entries(matched.fields)
              .map(([k, v]) => {
                const labelText = getFieldLabel(k, matched.skill);
                // 弹幕锦囊 / 课代表划重点中用 "/" 分隔的多条支招自动分行展示，更像活人热评列表、避免挤成一坨
                if ((k === 'tips' || (matched.skill.id === 'dm_recap' && k === 'clues')) && /\s*[/／]\s*/.test(v)) {
                  const bullets = v
                    .split(/\s*[/／]\s*/)
                    .map(s => s.trim())
                    .filter(Boolean);
                  if (bullets.length >= 2) {
                    const marks = ['①', '②', '③', '④', '⑤'];
                    return `${labelText}：\n${bullets
                      .map((item, idx) => `  ${/^[①②③④⑤1-9]/.test(item) ? item : `${marks[idx] || '•'} ${item}`}`)
                      .join('\n')}`;
                  }
                }
                return `${labelText}：${v}`;
              })
              .join('\n')
          : value;
        span.replaceChildren(label, body);
      }
    }

    matchSpans.set(match, span);
    if (first.existing) continue;
    const offset = start - first.start;
    const endOffset = end - last.start;
    const listMarker = match[1] !== undefined && first === last
      ? danmakuListMarker(first.node, offset, endOffset)
      : '';
    const { leadingBreak, trailingBreak } =
      span.className === 'prism-u-hidden-tag' && first === last
        ? hiddenTagLineBreaks(first.node, offset, endOffset, listMarker)
        : { leadingBreak: '', trailingBreak: '' };
    const range = document.createRange();
    range.setStart(first.node, offset - listMarker.length - leadingBreak.length);
    range.setEnd(last.node, endOffset + trailingBreak.length);
    if (range.cloneContents().querySelector(excludedSel)) {
      range.detach();
      continue;
    }
    range.deleteContents();
    range.insertNode(span);
    range.detach();
    replacements.set(span, leadingBreak + listMarker + rawStr + trailingBreak);
  }

  // 折叠仅含隐藏标签的空段落与 Markdown 列表块，并仅在最新一楼挂载滚屏弹幕动画窗
  hideEmptyDanmakuBlocks(element);
  const keptStages = new Set();
  if (allowDanmaku) {
    for (const cluster of dmClusters) {
      const texts = cluster.map(m => m[1].trim());
      const lastSpan = matchSpans.get(cluster.at(-1));
      if (!lastSpan || !lastSpan.isConnected) continue;

      const anchorEl = resolveDanmakuStageAnchor(element, lastSpan);
      const sig = texts.join('\u0001');
      const nextEl = anchorEl.nextElementSibling;
      if (nextEl && nextEl.classList?.contains('prism-u-dm-stage') && nextEl.dataset.dmSig === sig) {
        nextEl.dataset.theme = themeAttr;
        nextEl.dataset.tone = toneAttr;
        keptStages.add(nextEl);
      } else {
        const stage = mountDanmakuStage(anchorEl, texts, themeAttr, toneAttr, sig);
        keptStages.add(stage);
      }
    }
  }

  element.querySelectorAll('.prism-u-dm-stage').forEach(st => {
    if (!keptStages.has(st)) {
      removeStageNode(st);
    }
  });

  // 在弹幕窗就位后，收起混排段落中残留在隐藏标签行上的多余 <br> 空行
  hideOrphanHiddenTagBreaks(element);
}

function isHostActivelyStreaming() {
  const c = ctx();
  const sp = c.streamingProcessor;
  if (sp && !sp.isFinished && !sp.isStopped) return true;
  const stopBtn = document.getElementById('mes_stop');
  if (stopBtn && stopBtn.offsetParent !== null && window.getComputedStyle(stopBtn).display !== 'none') {
    return true;
  }
  return false;
}

function isHostBusyGenerating() {
  if (generating) return true;
  if (isHostActivelyStreaming()) return true;
  if (streamLocked) {
    // 若第三方扩展（如模拟上下文统计）触发了 GENERATION_STARTED 但屏蔽了结束事件，超时后自动自愈解锁
    if (Date.now() - streamLockedAt > 4000) {
      streamLocked = false;
    } else {
      return true;
    }
  }
  return false;
}

function runPaintNow() {
  if (disposed || !isExtensionEnabled() || !active() || !state.enabled || isHostBusyGenerating()) return;
  try {
    const settings = getSettings();
    const themeAttr = settings.inlineFollowTheme ? settings.theme : 'emerald';
    const mesTexts = [...document.querySelectorAll('#chat .mes[is_user="false"] .mes_text')];
    if (!mesTexts.length) return;

    // 在任何 DOM 写入前一次性读取聊天气泡明暗色，避免循环内 getComputedStyle 引起强制回流
    const sampleEl = mesTexts.at(-1) || document.getElementById('chat');
    const toneRgb = sampleEl ? window.getComputedStyle(sampleEl).color.match(/[\d.]+/g) : null;
    const isDarkBg = Boolean(toneRgb && Number(toneRgb[0]) * 0.2126 + Number(toneRgb[1]) * 0.7152 + Number(toneRgb[2]) * 0.0722 > 145);
    const toneAttr = isDarkBg ? 'dark' : 'light';

    const history = readMessages();
    const byFloor = new Map();
    for (const e of state.events) {
      if (e.kind !== 'skill') continue;
      const m = resolveAnchor(e.anchor, history);
      if (!m) continue;
      if (!byFloor.has(m.id)) byFloor.set(m.id, []);
      byFloor.get(m.id).push(e);
    }
    const floorDeltas = summarizeFloorDeltas(state, history, settings);

    const latestAssistantEl = mesTexts.at(-1);

    for (const el of mesTexts) {
      try {
        const id = Number(el.closest('.mes')?.getAttribute('mesid'));
        const msg = history[id];
        const isLatest = el === latestAssistantEl;
        const allowDanmaku = isLatest;
        const floorReceipts = byFloor.get(id);
        // 积分变动提示条与弹幕一样：仅渲染最新一楼，所有历史楼层不渲染，最大程度减轻设备负担
        const rawDelta = isLatest ? floorDeltas.get(id) || null : null;
        const showFooter = Boolean(isLatest && rawDelta && (id > 0 || rawDelta.items.length > 0));
        const deltaInfo = showFooter ? rawDelta : null;
        const footerSig = deltaInfo
          ? `${deltaInfo.balance}|${deltaInfo.items.map(it => `${it.delta}:${it.label}`).join(';')}`
          : 'none';
        const receiptsSig = floorReceipts ? floorReceipts.map(r => `${r.offset}:${r.end}`).join(',') : '';
        const msgSig = `${allowDanmaku ? '1' : '0'}|${themeAttr}|${toneAttr}|${receiptsSig}|${footerSig}|${msg?.swipe ?? ''}|${msg?.text?.length ?? 0}`;

        // 增量跳过：未变动的历史楼层直接 O(1) 放行，老旧设备长对话零卡顿
        const isDirty = dirtyElements.has(el);
        if (!isDirty && el.dataset.prismSig === msgSig) continue;
        dirtyElements.delete(el);

        // 无 SOVRA / 旧版 PRISM 标记且无遗留节点的普通消息跳过 TreeWalker 与正则扫描，仅同步最新一楼的积分变动条
        if (msg && !/sovra|prism/i.test(msg.text) && !el.querySelector('.prism-u-inline,.prism-u-dm,.prism-u-dm-stage,.prism-u-hidden-tag')) {
          upsertLedgerFooter(el, deltaInfo, themeAttr, toneAttr, footerSig);
          el.dataset.prismSig = msgSig;
          continue;
        }

        paintMessage(el, msg, floorReceipts, settings, themeAttr, toneAttr, allowDanmaku);
        upsertLedgerFooter(el, deltaInfo, themeAttr, toneAttr, footerSig);
        el.dataset.prismSig = msgSig;
      } catch (msgErr) {
        console.warn('[SOVRA] paintMessage error', msgErr);
      }
    }

    for (const node of replacements.keys()) {
      if (!node.isConnected) replacements.delete(node);
    }
    for (const stage of [...stageNodes]) {
      if (!stage.isConnected) removeStageNode(stage);
    }
    for (const footer of [...footerNodes]) {
      if (!footer.isConnected) footerNodes.delete(footer);
    }
    for (const p of hiddenParas) {
      if (!p.isConnected) hiddenParas.delete(p);
    }
    for (const d of dirtyElements) {
      if (!d.isConnected) dirtyElements.delete(d);
    }
  } catch (err) {
    console.warn('[SOVRA] schedulePaint error', err);
  }
}

function schedulePaint(delayMs = 140, maxWaitMs = 900) {
  if (disposed || !isExtensionEnabled()) return;
  if (isHostBusyGenerating()) {
    clearTimeout(paintTimer);
    paintTimer = null;
    paintDeadline = 0;
    return;
  }
  const now = Date.now();
  const cap = now + Math.max(delayMs, maxWaitMs);
  paintDeadline = paintDeadline ? Math.min(paintDeadline, cap) : cap;
  const wait = Math.max(0, Math.min(delayMs, paintDeadline - now));
  // 达到最大等待上限且已有即将触发的回调时不再重置定时器，彻底避免高频 DOM 变更（如插图按钮加载动效）饿死渲染
  if (paintTimer && wait === 0) return;
  clearTimeout(paintTimer);
  paintTimer = setTimeout(() => {
    paintTimer = null;
    paintDeadline = 0;
    runPaintNow();
  }, wait);
}

const SOVRA_NODE_SEL = '.prism-u-inline,.prism-u-dm,.prism-u-dm-stage,.prism-u-ledger-footer,.prism-u-hidden-tag';
const IGNORED_MUTATION_SEL =
  '.prism-u-inline,.prism-u-dm,.prism-u-dm-stage,.prism-u-ledger-footer,.prism-u-hidden-tag,.mes_buttons,.mes_timer,.mes_reasoning,[class*="st-chatu8"],.image-tag-button,.rp-phone-echo-block,button,iframe,svg,img,picture,figure,style,script,audio,video,canvas';
const RAW_TAG_HINT_RE = /[\[\【](?:SOVRA|PRISM)(?:_DM|_TASK|_CONTRACT|_REBATE)?\s*[:：]/i;

function isIgnoredMutationNode(node) {
  return node?.nodeType === 1 && Boolean(node.matches?.(IGNORED_MUTATION_SEL));
}

function nodeContainsRawTag(node) {
  if (!node) return false;
  if (node.nodeType === 3) return RAW_TAG_HINT_RE.test(node.nodeValue || '');
  if (node.nodeType === 1) {
    if (node.matches?.(IGNORED_MUTATION_SEL)) return false;
    return RAW_TAG_HINT_RE.test(node.textContent || '');
  }
  return false;
}

function nodeHasSovraManaged(node) {
  return node?.nodeType === 1 && Boolean(node.matches?.(SOVRA_NODE_SEL) || node.querySelector?.(SOVRA_NODE_SEL));
}

function connectObserver() {
  const target = document.getElementById('chat');
  if (target === chatObserverTarget) return;
  chatObserver?.disconnect();
  chatObserverTarget = target;
  if (!target) return;
  chatObserver = new MutationObserver(mutations => {
    if (isHostBusyGenerating()) return;
    let relevant = false;
    for (const m of mutations) {
      const elTarget = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (elTarget?.closest?.(IGNORED_MUTATION_SEL)) continue;
      if (m.type === 'childList') {
        const changed = [...m.addedNodes, ...m.removedNodes];
        if (changed.length && changed.every(isIgnoredMutationNode)) continue;
      }
      const mesText = elTarget?.closest?.('.mes_text');
      if (mesText) {
        // 对已完成首次渲染的消息，仅当新增原始 SOVRA/PRISM 标记或自身渲染节点被覆盖移除时才标脏，彻底隔绝第三方插件（如插图/状态栏）的无效重绘
        if (mesText.dataset.prismSig) {
          const hit =
            m.type === 'characterData'
              ? RAW_TAG_HINT_RE.test(m.target.nodeValue || '')
              : [...m.addedNodes].some(nodeContainsRawTag) || [...m.removedNodes].some(nodeHasSovraManaged);
          if (!hit) continue;
        }
        dirtyElements.add(mesText);
        relevant = true;
      } else if (m.type === 'childList' && [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches?.('.mes') || n.querySelector?.('.mes')))) {
        // #chat 新增消息楼层（切换聊天 / 加载更多历史消息）
        relevant = true;
      }
    }
    // 外部 DOM 变更采用防抖 + 最大等待上限，既避免第三方流式插件频繁闪烁，也绝不被高频按钮/动效饿死
    if (relevant) schedulePaint(420, 900);
  });
  chatObserver.observe(target, { childList: true, subtree: true, characterData: true });
}

/* ================== 宿主快捷入口（悬浮星芒 + 扩展菜单 + 设置卡 + /prism 命令） ================== */
function syncHostDecorations() {
  const settings = getSettings();
  const extOn = Boolean(settings.extensionEnabled);
  document.body.classList.remove('prism-u-dm-collapsed');

  if (fabEl) {
    const visible = extOn && Boolean(settings.showFloatingFab);
    fabEl.hidden = !visible;
    fabEl.style.display = visible ? 'flex' : 'none';
    fabEl.dataset.theme = settings.theme;
    fabEl.dataset.active = String(extOn && active() && Boolean(state?.enabled));
    if (settings.fabPosition) {
      const left = Math.max(6, Math.min(window.innerWidth - 50, settings.fabPosition.left));
      const top = Math.max(6, Math.min(window.innerHeight - 50, settings.fabPosition.top));
      fabEl.style.left = `${left}px`;
      fabEl.style.top = `${top}px`;
      fabEl.style.right = 'auto';
      fabEl.style.bottom = 'auto';
    }
  }

  if (menuEl) {
    menuEl.hidden = !extOn;
    menuEl.style.display = extOn ? '' : 'none';
  }

  if (settingsEl) {
    const extYes = settingsEl.querySelector('[data-st-ext="true"]');
    const extNo = settingsEl.querySelector('[data-st-ext="false"]');
    const fabYes = settingsEl.querySelector('[data-st-fab="true"]');
    const fabNo = settingsEl.querySelector('[data-st-fab="false"]');
    const fabRow = settingsEl.querySelector('[data-st-fab-row]');
    extYes?.classList.toggle('active', extOn);
    extNo?.classList.toggle('active', !extOn);
    fabYes?.classList.toggle('active', Boolean(settings.showFloatingFab));
    fabNo?.classList.toggle('active', !settings.showFloatingFab);
    fabRow?.classList.toggle('disabled', !extOn);
  }
}

function mountHostEntryPoints() {
  // 1. 可拖拽悬浮星芒按钮
  if (!document.getElementById('prism-u-fab')) {
    fabEl = document.createElement('button');
    fabEl.id = 'prism-u-fab';
    fabEl.type = 'button';
    fabEl.title = '打开 SOVRA系统面板（可拖动）';
    fabEl.setAttribute('aria-label', '打开 SOVRA系统面板');
    fabEl.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"/></svg><span class="prism-u-fab-dot"></span>`;
    document.body.append(fabEl);

    let drag = null;
    let moved = false;
    fabEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const r = fabEl.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top };
      moved = false;
      fabEl.setPointerCapture?.(e.pointerId);
    });
    fabEl.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 5) moved = true;
      if (!moved) return;
      const left = Math.max(6, Math.min(window.innerWidth - 50, drag.left + dx));
      const top = Math.max(6, Math.min(window.innerHeight - 50, drag.top + dy));
      fabEl.style.left = `${left}px`;
      fabEl.style.top = `${top}px`;
      fabEl.style.right = 'auto';
      fabEl.style.bottom = 'auto';
      updateSettings({ fabPosition: { left, top } }, true);
    });
    const finishFabDrag = e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (fabEl.hasPointerCapture?.(e.pointerId)) fabEl.releasePointerCapture(e.pointerId);
      drag = null;
      if (moved) saveSettingsNow();
      else panel?.togglePanel();
    };
    fabEl.addEventListener('pointerup', finishFabDrag);
    fabEl.addEventListener('pointercancel', finishFabDrag);
    fabEl.addEventListener('pointerenter', () => {
      clearTimeout(fabScrollTimer);
      fabScrollTimer = null;
      fabEl?.classList.remove('is-tucked', 'tuck-left');
    });

    // 滚动聊天时悬浮球自动轻巧缩边避让弹幕与正文，停滚 1.4 秒后平滑复原（节流防滚动期布局回流）
    let lastScrollTick = 0;
    const onScrollTuck = () => {
      if (!fabEl || fabEl.hidden || drag || panel?.isOpen() || !isExtensionEnabled()) return;
      const now = Date.now();
      if (now - lastScrollTick < 140) return;
      lastScrollTick = now;
      if (!fabEl.classList.contains('is-tucked')) {
        const rect = fabEl.getBoundingClientRect();
        const onLeftHalf = rect.left + rect.width / 2 < window.innerWidth / 2;
        fabEl.classList.toggle('tuck-left', onLeftHalf);
        fabEl.classList.add('is-tucked');
      }
      clearTimeout(fabScrollTimer);
      fabScrollTimer = setTimeout(() => {
        fabScrollTimer = null;
        fabEl?.classList.remove('is-tucked', 'tuck-left');
      }, 1400);
    };
    window.addEventListener('scroll', onScrollTuck, { passive: true, capture: true });
    fabScrollCleanup = () => window.removeEventListener('scroll', onScrollTuck, { capture: true });
  }

  // 2. 扩展魔棒菜单按钮（#extensionsMenu）
  const menu = document.getElementById('extensionsMenu');
  if (menu && !document.getElementById('prism-u-menu-btn')) {
    menuEl = document.createElement('div');
    menuEl.id = 'prism-u-menu-btn';
    menuEl.className = 'list-group-item flex-container flexGap5 interactable';
    menuEl.tabIndex = 0;
    menuEl.innerHTML = `<div class="extensionsMenuExtensionButton fa-solid fa-gem" aria-hidden="true"></div><span>SOVRA系统</span>`;
    menuEl.addEventListener('click', () => panel?.togglePanel());
    menu.append(menuEl);
  }

  // 3. ST 侧边栏「扩展设置」入口卡片（仅保留：启用扩展 + 悬浮球入口）
  const extSettingsContainer = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
  if (extSettingsContainer && !document.getElementById('prism-u-st-settings')) {
    settingsEl = document.createElement('div');
    settingsEl.id = 'prism-u-st-settings';
    settingsEl.className = 'extension_container';
    settingsEl.innerHTML = `
      <div class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header">
          <b>SOVRA系统 · v2.9.3</b>
          <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content">
          <div class="prism-u-settings-list">
            <div class="prism-u-settings-row">
              <div class="prism-u-row-info">
                <span class="prism-u-row-title">启用扩展</span>
                <span class="prism-u-row-desc">关闭后完全停用本扩展且保留全部存档</span>
              </div>
              <div class="prism-u-yn-group" role="group" aria-label="启用扩展">
                <button type="button" class="prism-u-yn-btn" data-st-ext="true">是</button>
                <button type="button" class="prism-u-yn-btn" data-st-ext="false">否</button>
              </div>
            </div>
            <div class="prism-u-settings-row" data-st-fab-row>
              <div class="prism-u-row-info">
                <span class="prism-u-row-title">悬浮球入口</span>
                <span class="prism-u-row-desc">关闭后仅通过输入框旁魔法棒菜单打开</span>
              </div>
              <div class="prism-u-yn-group" role="group" aria-label="悬浮球入口">
                <button type="button" class="prism-u-yn-btn" data-st-fab="true">是</button>
                <button type="button" class="prism-u-yn-btn" data-st-fab="false">否</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    settingsEl.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.stExt !== undefined) {
        updateSettings({ extensionEnabled: btn.dataset.stExt === 'true' });
        panel?.render();
      } else if (btn.dataset.stFab !== undefined) {
        updateSettings({ showFloatingFab: btn.dataset.stFab === 'true' });
        panel?.render();
      }
    });
    extSettingsContainer.append(settingsEl);
  }
}

function registerSlashCommand() {
  try {
    if (!SlashCommandParser || !SlashCommand) return;
    SlashCommandParser.addCommandObject(
      SlashCommand.fromProps({
        name: 'sovra',
        aliases: ['prism'],
        helpString: '打开或控制 SOVRA系统面板。支持：/sovra | /sovra on | /sovra off | /sovra mode <truth|butterfly|contract|persona|danmaku|rebate|blindbox> | /sovra theme <emerald|luna|nocturne|rose|celadon|peach>',
        unnamedArgumentList: [
          SlashCommandArgument.fromProps({
            description: '子命令（可留空打开面板）',
            typeList: [ARGUMENT_TYPE.STRING],
            isRequired: false,
          }),
          SlashCommandArgument.fromProps({
            description: '参数值（模式或主题名）',
            typeList: [ARGUMENT_TYPE.STRING],
            isRequired: false,
          }),
        ],
        callback: (_named, unnamed) => {
          if (!isExtensionEnabled()) {
            return 'SOVRA系统当前已在扩展设置中关闭，请先开启「启用扩展」。';
          }
          const parts = String(unnamed || '').trim().split(/\s+/).filter(Boolean);
          const sub = (parts[0] || '').toLowerCase();
          const val = (parts[1] || '').toLowerCase();
          if (!sub || sub === 'open') {
            panel?.openPanel();
            return '';
          }
          if (sub === 'close') {
            panel?.closePanel();
            return '';
          }
          if (sub === 'on' || sub === 'off') {
            if (!active()) return '请先打开聊天';
            state.enabled = sub === 'on';
            state.pending = null;
            clearPrompt();
            saveChatState();
            if (!state.enabled) restoreInline();
            else schedulePaint();
            syncHostDecorations();
            panel?.render();
            return `SOVRA 已${state.enabled ? '开启' : '关闭'}`;
          }
          if (sub === 'mode' && MODES[val]) {
            controller.switchMode(val);
            panel?.render();
            return `SOVRA 模式已切换为：${MODES[val].name}`;
          }
          if (sub === 'theme' && THEMES[val]) {
            updateSettings({ theme: val });
            panel?.render();
            return `SOVRA 皮肤已切换为：${THEMES[val].name}`;
          }
          panel?.togglePanel();
          return '';
        },
      })
    );
  } catch (err) {
    console.warn('[SOVRA] slash command registration skipped', err);
  }
}

/* ================== 面板控制器接口 ================== */
const controller = {
  getSettings,
  updateSettings,
  saveSettingsNow,
  getSnapshot: () => {
    const settings = getSettings();
    const msgs = readMessages();
    const isAct = active();
    return {
      active: isAct,
      state,
      view: isAct ? derive(state, settings, msgs) : null,
      generating,
      charPrismDetected: detectCharPrism(),
    };
  },
  toggleEnabled: () => {
    if (!active() || generating) return;
    state.enabled = !state.enabled;
    state.pending = null;
    clearPrompt();
    saveChatState();
    if (!state.enabled) restoreInline();
    else schedulePaint();
    syncHostDecorations();
  },
  switchMode: modeId => {
    if (!active() || generating || !MODES[modeId]) return;
    state.mode = modeId;
    state.pending = null;
    clearPrompt();
    saveChatState();
    panel?.toast(`已切换至「${MODES[modeId].name}」模式。`);
  },
  armSkill: skillId => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreArmSkill(state, skillId, readMessages(), settings);
    saveChatState();
    const s = getSkillById(skillId, state.mode);
    panel?.toast(`已预留「${s?.name || skillId}」（${state.pending.cost} P），将在下一条回复核验后扣分。`);
  },
  cancelPending: () => {
    if (!active() || generating) return;
    state.pending = null;
    clearPrompt();
    saveChatState();
  },
  refreshTasks: () => {
    if (!active() || generating || state.pending) return;
    const settings = getSettings();
    const msgs = readMessages();
    if (!derive(state, settings, msgs).refresh) return;
    draw(state, msgs, settings);
    saveChatState();
  },
  issueContract: payload => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreIssueContract(state, payload, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  resolveContract: (id, status) => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreResolveContract(state, id, status, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  activateMask: payload => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreActivateMask(state, payload, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  extendMask: () => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreExtendMask(state, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  dismissMask: () => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreDismissMask(state, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  startRebate: payload => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreStartRebate(state, payload, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  resolveRebate: (id, status) => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreResolveRebate(state, id, status, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  drawBlindbox: drawId => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreDrawBlindbox(state, drawId, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  rerollBlindbox: () => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreRerollBlindbox(state, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  dismissBlindbox: () => {
    if (!active() || generating) return;
    const settings = getSettings();
    coreDismissBlindbox(state, readMessages(), settings);
    saveChatState();
    panel?.toast(state.lastNotice);
    schedulePaint(60);
  },
  syncNow: () => syncLedger(),
  releaseGeneration: () => {
    stopped = true;
    streamLocked = false;
    finishGeneration(false);
  },
  toggleTaskPack: packId => {
    const s = getSettings();
    const set = new Set(s.enabledTaskPacks);
    if (set.has(packId)) {
      if (set.size <= 1) {
        panel?.toast('至少需保留一个启用中的任务包。');
        return;
      }
      set.delete(packId);
    } else {
      set.add(packId);
    }
    updateSettings({ enabledTaskPacks: [...set] });
    // 若自定义任务包启用但尚无任务，友好提示
    if (packId === 'custom' && set.has('custom') && !(s.customTasks || []).length) {
      panel?.toast('已勾选自定义任务包，点「+ 自定义任务」添加你的专属任务吧。');
    } else {
      panel?.toast(`已更新任务包（当前任务池共 ${getActiveTaskPool(getSettings()).length} 项）。`);
    }
  },
  addCustomPersona: ({ name, prompt }) => {
    const cleanName = String(name || '').trim();
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanName || !cleanPrompt) throw new Error('请填写自定义人格的名称与口吻描述。');
    const s = getSettings();
    const id = `custom_${Date.now().toString(36)}`;
    const nextList = [...(s.customPersonas || []), { id, name: cleanName, desc: cleanPrompt.slice(0, 40), prompt: cleanPrompt }];
    updateSettings({ customPersonas: nextList, personaId: id });
  },
  addCustomTask: ({ category, points, text }) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new Error('请输入任务内容。');
    const s = getSettings();
    const maxId = (s.customTasks || []).reduce((m, t) => Math.max(m, Number(t.id) || 1000), 1000);
    const nextTasks = [
      ...(s.customTasks || []),
      { id: maxId + 1, category: String(category || '自定义').trim() || '自定义', points: Math.max(1, Math.min(200, Number(points) || 10)), text: cleanText },
    ];
    const packs = [...new Set([...(s.enabledTaskPacks || []), 'custom'])];
    updateSettings({ customTasks: nextTasks, enabledTaskPacks: packs });
  },
  deleteCustomTask: taskId => {
    const s = getSettings();
    updateSettings({ customTasks: (s.customTasks || []).filter(t => t.id !== taskId) });
  },
  importConfig: jsonText => {
    const merged = importUserConfig(jsonText, getSettings());
    extension_settings[SETTINGS_KEY] = merged;
    saveSettingsDebounced?.();
    syncHostDecorations();
    panel?.render();
    schedulePaint();
  },
};

function bindEvent(eventName, handler) {
  const evt = event_types?.[eventName];
  if (!evt || !eventSource?.on) return;
  const wrapped = (...args) => {
    if (disposed) return;
    try {
      const r = handler(...args);
      if (r?.catch) r.catch(err => console.error(`[SOVRA] ${eventName}`, err));
    } catch (err) {
      console.error(`[SOVRA] ${eventName}`, err);
    }
  };
  eventSource.on(evt, wrapped);
  eventBindings.push([evt, wrapped]);
}

function boot() {
  if (window[SESSION_KEY]?.destroy) window[SESSION_KEY].destroy();
  disposed = false;
  getSettings();

  panel = createPrismPanel(controller);
  panel.mount();
  mountHostEntryPoints();
  syncHostDecorations();
  registerSlashCommand();

  bindEvent('CHAT_CHANGED', loadChat);
  bindEvent('GENERATION_STARTED', beginGeneration);
  bindEvent('GENERATION_AFTER_COMMANDS', prepareGeneration);
  bindEvent('GENERATION_ENDED', () => endGeneration(true));
  bindEvent('GENERATION_STOPPED', () => endGeneration(false));

  const onMessageChanged = (renderOnly = false) => {
    if (!isExtensionEnabled()) return;
    if (renderOnly && !generating) streamLocked = false;
    const chatArr = ctx().chat || [];
    const lastM = chatArr.at(-1);
    const curStamp = `${currentChat}|${chatArr.length}|${lastM?.swipe_id ?? 0}|${String(lastM?.mes || '').length}`;
    const alreadySettled = renderOnly && lastSettledStamp && curStamp === lastSettledStamp;
    if (!generating && !alreadySettled && !(renderOnly && interruptedRewrite && interruptedRewrite === lastM)) {
      interruptedRewrite = null;
      syncLedger();
    }
    schedulePaint(140);
  };
  bindEvent('CHARACTER_MESSAGE_RENDERED', () => onMessageChanged(true));
  for (const name of ['MESSAGE_SWIPED', 'MESSAGE_UPDATED', 'MESSAGE_EDITED', 'MESSAGE_DELETED', 'MESSAGE_SWIPE_DELETED']) {
    bindEvent(name, () => onMessageChanged(false));
  }
  bindEvent('MORE_MESSAGES_LOADED', () => schedulePaint(120));
  bindEvent('APP_READY', () => {
    mountHostEntryPoints();
    syncHostDecorations();
    loadChat();
  });

  const onWindowResize = () => {
    clearTimeout(stageResizeTimer);
    stageResizeTimer = setTimeout(() => {
      stageResizeTimer = null;
      if (disposed) return;
      for (const stage of stageNodes) {
        if (!stage.isConnected) continue;
        const viewport = stage.querySelector('.prism-u-dm-viewport');
        if (viewport && !viewport.hidden) queueStageMeasure(stage, viewport);
      }
    }, 220);
  };
  window.addEventListener('resize', onWindowResize, { passive: true });
  stageResizeCleanup = () => window.removeEventListener('resize', onWindowResize);

  window[SESSION_KEY] = { destroy, open: () => panel?.openPanel() };
  loadChat();
}

function destroy() {
  if (disposed) return;
  disposed = true;
  streamLocked = false;
  releaseLease();
  clearTimeout(paintTimer);
  paintTimer = null;
  paintDeadline = 0;
  clearTimeout(stageResizeTimer);
  stageResizeTimer = null;
  stageResizeCleanup?.();
  stageResizeCleanup = null;
  clearTimeout(fabScrollTimer);
  fabScrollTimer = null;
  fabScrollCleanup?.();
  fabScrollCleanup = null;
  if (measureRaf) {
    cancelAnimationFrame(measureRaf);
    measureRaf = null;
  }
  stageObserver?.disconnect();
  stageObserver = null;
  stageObserverRoot = null;
  lastSettledStamp = '';
  clearPrompt();
  for (const [evt, fn] of eventBindings) {
    eventSource?.removeListener?.(evt, fn);
  }
  eventBindings.length = 0;
  chatObserver?.disconnect();
  chatObserver = null;
  chatObserverTarget = null;
  restoreInline();
  panel?.destroy();
  panel = null;
  fabEl?.remove();
  fabEl = null;
  menuEl?.remove();
  menuEl = null;
  settingsEl?.remove();
  settingsEl = null;
  document.body.classList.remove('prism-u-dm-collapsed');
  if (window[SESSION_KEY]?.destroy === destroy) delete window[SESSION_KEY];
}

export function enable() {
  if (disposed || !panel) boot();
}

export function disable() {
  destroy();
}

jQuery(() => {
  try {
    boot();
  } catch (err) {
    console.error('[SOVRA] startup failed', err);
  }
});
