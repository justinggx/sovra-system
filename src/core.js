/**
 * SOVRA系统 · 纯逻辑事件溯源账本、精准楼层计时与标签核验引擎
 * 无 DOM 依赖，可直接由 Node 单元测试验证。
 * Author: 棠栀 Talia
 */

import {
  DEFAULT_EXCLUDED_TAGS,
  countPureProseWords,
  effectiveCost,
  getActiveTaskPool,
  getAllKnownTasks,
  recommendDanmakuClusters,
} from './presets.js?v=2.9.2';
import {
  BLINDBOX_BUFFS,
  BLINDBOX_DRAWS,
  BLINDBOX_REROLL_COST,
  FIELD_NAMES,
  MASK_DURATIONS,
  MASK_EXTEND_COST,
  MASK_EXTEND_FLOORS,
  MODES,
  getAllSkills,
  getContractTier,
  getFieldLabel,
  getMode,
  getRebateTier,
  getSkillById,
} from './modes.js?v=2.9.2';

export { countPureProseWords, recommendDanmakuClusters };

/**
 * 识别 SillyTavern 消息角色：
 * - hide 自动隐藏旧楼层插件或 ST「隐藏楼层」小幽灵按钮会把已发送角色楼层的 is_system 置为 true；
 * - 这些被隐藏的历史剧情楼层依然属于 assistant / user，绝不能误判为 system 导致旧账本被回滚清零；
 * - 仅把 ST 原生旁白/系统横幅（extra.type === 'narrator' 或 System 名称）归为 system。
 */
export function classifyMessageRole(m, index = 0) {
  if (m?.is_user) return 'user';
  const isPureSysNotice =
    Boolean(m?.is_system) &&
    index !== 0 &&
    (m?.extra?.type === 'narrator' || m?.name === 'System' || m?.name === 'SillyTavern System');
  return isPureSysNotice ? 'system' : 'assistant';
}

export const SCHEMA_VERSION = 2;
export const METADATA_KEY = 'sovra_v1';
export const LEGACY_METADATA_KEY = 'prism_universal_v1';

export const clone =
  typeof structuredClone === 'function' ? v => structuredClone(v) : v => JSON.parse(JSON.stringify(v));

export function uid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * 双独立哈希（FNV-1a + DJB2），把长消息体压缩成轻量不可篡改锚点
 */
export function digest(text) {
  const s = String(text || '');
  let a = 2166136261;
  let b = 5381;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b, 33) ^ c;
  }
  return `${s.length}:${a >>> 0}:${b >>> 0}`;
}

export function coreFingerprint(text) {
  return String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\[\【](?:SOVRA|PRISM)(?:_DM|_TASK|_CONTRACT|_REBATE)?\s*[:：][^\[\]\【\】]*[\]\】]/gi, ' ')
    .replace(/\s+/g, '')
    .slice(0, 48);
}

function coreMatches(anchorCore, text) {
  if (!anchorCore) return true;
  const cur = String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\[\【](?:SOVRA|PRISM)(?:_DM|_TASK|_CONTRACT|_REBATE)?\s*[:：][^\[\]\【\】]*[\]\】]/gi, ' ')
    .replace(/\s+/g, '')
    .slice(0, 240);
  if (!cur) return false;
  if (cur.startsWith(anchorCore)) return true;
  const probe = anchorCore.slice(0, 16);
  return probe.length >= 4 && cur.includes(probe);
}

export function anchorOf(m) {
  if (!m) return null;
  return {
    floor: m.id,
    stamp: m.stamp == null ? '' : String(m.stamp),
    genId: m.genId == null ? '' : String(m.genId),
    core: coreFingerprint(m.text),
    hash: digest(m.text),
    role: m.role,
    swipe: Number(m.swipe || 0),
  };
}

export function resolveAnchor(anchor, messages) {
  if (!anchor || !Array.isArray(messages)) return null;
  const matchRoleSwipe = m =>
    m && m.role === anchor.role && Number(m.swipe || 0) === Number(anchor.swipe || 0);

  const atFloor =
    messages[anchor.floor]?.id === anchor.floor
      ? messages[anchor.floor]
      : messages.find(x => x.id === anchor.floor);

  // 1. 最强唯一身份（ST 毫秒级 gen_started）：免疫所有第三方插件改写正文，同时精准识别同分钟内的删楼与重 roll
  if (anchor.genId) {
    if (
      atFloor &&
      matchRoleSwipe(atFloor) &&
      (atFloor.genId === anchor.genId || (anchor.stamp && atFloor.stamp === anchor.stamp && coreMatches(anchor.core, atFloor.text)))
    ) {
      return atFloor;
    }
    const byGen = messages.filter(m => matchRoleSwipe(m) && m.genId === anchor.genId);
    if (byGen.length === 1) return byGen[0];
    return null;
  }

  // 2. 次级身份（send_date + 去标签核心正文指纹）：覆盖用户楼层、开场白、老存档与测试数据
  if (anchor.stamp) {
    if (atFloor && matchRoleSwipe(atFloor) && atFloor.stamp === anchor.stamp && (!anchor.core || coreMatches(anchor.core, atFloor.text))) {
      return atFloor;
    }
    const byStamp = messages.filter(
      m => matchRoleSwipe(m) && m.stamp === anchor.stamp && (!anchor.core || coreMatches(anchor.core, m.text))
    );
    if (byStamp.length === 1) return byStamp[0];
    return null;
  }

  // 3. 无时间戳兜底：按 floor + role + swipe + 前缀哈希匹配
  const length = Number(String(anchor.hash || '').split(':')[0]);
  const hashOk = m =>
    Number.isFinite(length) && length >= 0 && digest(String(m.text || '').slice(0, length)) === anchor.hash;
  if (atFloor && matchRoleSwipe(atFloor) && (!anchor.hash || hashOk(atFloor))) return atFloor;
  const matching = messages.filter(m => matchRoleSwipe(m) && hashOk(m));
  return matching.length === 1 ? matching[0] : null;
}

/**
 * 精准计算从某个起点锚点之后产生了多少楼有效的 assistant 回复。
 * - user 发言不计入楼层；
 * - 同一楼层的 swipe / regenerate 不重复扣减楼层；
 * - 删楼后自动回退为实际剩余楼层。
 */
export function countAssistantFloorsSince(startAnchor, messages) {
  if (!Array.isArray(messages) || !messages.length) return 0;
  let startFloor = -1;
  if (startAnchor) {
    const resolved = resolveAnchor(startAnchor, messages);
    if (!resolved) return -1;
    startFloor = resolved.id;
  }
  let count = 0;
  for (const m of messages) {
    if (m.id > startFloor && m.role === 'assistant') count++;
  }
  return count;
}

/**
 * 屏蔽代码块、引用块、HTML注释及用户配置的隐藏/状态栏标签，防止误匹配
 */
export function cleanBody(text, excludedTags = DEFAULT_EXCLUDED_TAGS) {
  const mask = value => value.replace(/[^\r\n]/g, ' ');
  let fence = null;
  const body = String(text || '')
    .split('\n')
    .map(line => {
      const edge = line.replace(/[\r\n]+$/, '').match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (fence) {
        if (edge && edge[1][0] === fence.char && edge[1].length >= fence.length && !edge[2].trim()) fence = null;
        return mask(line);
      }
      if (edge) {
        fence = { char: edge[1][0], length: edge[1].length };
        return mask(line);
      }
      return /^ {0,3}>/.test(line) ? mask(line) : line;
    })
    .join('\n');

  const markdown = body.replace(/(`+)[\s\S]*?\1/g, mask);
  const tagPattern = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][\w:-]*)(?=[\s/>]|$)(?:[^<>"']|"[^"]*(?:"|$)|'[^']*(?:'|$))*(?:>|$)/gi;
  const safeTags = (excludedTags?.length ? excludedTags : DEFAULT_EXCLUDED_TAGS)
    .map(t => String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const hidden = new RegExp(`^(?:${safeTags.join('|')})$`, 'i');

  const stack = [];
  let at = 0;
  let output = '';
  for (const tag of markdown.matchAll(tagPattern)) {
    const chunk = markdown.slice(at, tag.index);
    output += (stack.length ? mask(chunk) : chunk) + mask(tag[0]);
    if (tag[2] && hidden.test(tag[2])) {
      const name = tag[2].toLowerCase();
      if (tag[1]) {
        if (stack.at(-1) === name) stack.pop();
      } else if (!/\/>$/.test(tag[0])) {
        stack.push(name);
      }
    }
    at = tag.index + tag[0].length;
  }
  const tail = markdown.slice(at);
  return output + (stack.length ? mask(tail) : tail);
}

export function prismTags(text, excludedTags) {
  const raw = String(text || '');
  if (!raw || !/(?:sovra|prism)\s*[:：]/i.test(raw)) return [];
  const body = cleanBody(raw, excludedTags);
  return [...body.matchAll(/[\[\【](?:SOVRA|PRISM)\s*[:：]\s*([^\[\]\【\】]+)[\]\】]/gi)]
    .filter(m => raw.startsWith(m[0], m.index))
    .map(m => ({ text: m[1].trim(), start: m.index, end: m.index + m[0].length }));
}

export function danmakuTags(text, excludedTags) {
  const raw = String(text || '');
  if (!raw || !/(?:sovra|prism)_dm/i.test(raw)) return [];
  const body = cleanBody(raw, excludedTags);
  return [...body.matchAll(/[\[\【](?:SOVRA|PRISM)_DM\s*[:：]\s*([^\[\]\【\】]+)[\]\】]/gi)]
    .filter(m => raw.startsWith(m[0], m.index))
    .map(m => ({ text: m[1].trim(), start: m.index, end: m.index + m[0].length }))
    .filter(x => x.text);
}

function danmakuGap(text, previous, next) {
  return text.slice(previous.index + previous[0].length, next.index);
}

// 输入为按正文顺序匹配到的非空弹幕。返回的每组可在最后一条的位置挂载滚屏窗。
export function groupDanmakuStages(text, matches, maxClusters) {
  if (matches.length < 3 || maxClusters < 1) return [];

  const clusters = [];
  for (const match of matches) {
    const last = clusters.at(-1);
    const previous = last?.at(-1);
    if (previous) {
      const gap = danmakuGap(text, previous, match)
        .replace(/[\[【](?:SOVRA|PRISM)(?:_(?:TASK|CONTRACT|REBATE))?\s*[:：][^\[\]【】]*[\]】]/gi, '');
      if (/^[\s\-•·*+、,，.。;；|｜\d０-９()（）．:：①-⑳]*$/u.test(gap)) {
        last.push(match);
        continue;
      }
    }
    clusters.push([match]);
  }

  const stages = clusters.filter(cluster => cluster.length >= 3);
  if (stages.length) {
    if (stages.length <= maxClusters) return stages;
    if (maxClusters === 1) return [stages.reduce((best, stage) => stage.length > best.length ? stage : best)];
    if (maxClusters === 2) return [stages[0], stages.at(-1)];
    return [stages[0], stages[Math.floor((stages.length - 1) / 2)], stages.at(-1)];
  }

  // AI 把弹幕散在正文时，从相距较远的位置断开，每个窗口至少保留三条。
  const stageCount = Math.min(maxClusters, Math.floor(matches.length / 3));
  let start = 0;
  for (let remaining = stageCount; remaining > 1; remaining--) {
    const lastCut = matches.length - (remaining - 1) * 3;
    let cut = start + 3;
    let longestGap = -1;
    for (let i = cut; i <= lastCut; i++) {
      const distance = danmakuGap(text, matches[i - 1], matches[i]).length;
      if (distance > longestGap) {
        cut = i;
        longestGap = distance;
      }
    }
    stages.push(matches.slice(start, cut));
    start = cut;
  }
  stages.push(matches.slice(start));
  return stages;
}

export function completionTags(text, offset = 0, excludedTags) {
  const raw = String(text || '');
  if (!raw || !/(?:sovra|prism)_task/i.test(raw)) return [];
  const body = cleanBody(raw, excludedTags);
  const rx = /[\[\【](?:SOVRA|PRISM)_TASK\s*[:：]\s*(?:ID\s*[:：]\s*|#)?(\d+)\s*[|｜]\s*(?:status\s*[:：]\s*)?(?:complete|completed|done|已完成|完成)\s*[|｜]\s*(?:(?:reason|evidence|理由|证据)\s*[:：]\s*)?([^\[\]\【\】]+)[\]\】]/gi;
  return [...body.matchAll(rx)]
    .filter(m => m.index >= offset && raw.startsWith(m[0], m.index))
    .map(m => ({ id: Number(m[1]), reason: m[2].trim().slice(0, 300) }))
    .filter(x => Number.isInteger(x.id) && x.reason);
}

export function contractCompletionTags(text, offset = 0, excludedTags) {
  const raw = String(text || '');
  if (!raw || !/(?:sovra|prism)_contract/i.test(raw)) return [];
  const body = cleanBody(raw, excludedTags);
  const rx = /[\[\【](?:SOVRA|PRISM)_CONTRACT\s*[:：]\s*(?:ID\s*[:：]\s*)?([a-zA-Z0-9_-]+)\s*[|｜]\s*(?:status\s*[:：]\s*)?(?:complete|completed|done|已完成|完成)\s*[|｜]\s*(?:(?:evidence|reason|证据|理由)\s*[:：]\s*)?([^\[\]\【\】]+)[\]\】]/gi;
  return [...body.matchAll(rx)]
    .filter(m => m.index >= offset && raw.startsWith(m[0], m.index))
    .map(m => ({ id: m[1].trim(), evidence: m[2].trim().slice(0, 300) }))
    .filter(x => x.evidence);
}

export function rebateCompletionTags(text, offset = 0, excludedTags) {
  const raw = String(text || '');
  if (!raw || !/(?:sovra|prism)_rebate/i.test(raw)) return [];
  const body = cleanBody(raw, excludedTags);
  const rx = /[\[\【](?:SOVRA|PRISM)_REBATE\s*[:：]\s*(?:ID\s*[:：]\s*)?([a-zA-Z0-9_-]+)\s*[|｜]\s*(?:status\s*[:：]\s*)?(?:complete|completed|done|已完成|完成)\s*[|｜]\s*(?:(?:reaction|evidence|reason|反应|反响|证据)\s*[:：]\s*)?([^\[\]\【\】]+)[\]\】]/gi;
  return [...body.matchAll(rx)]
    .filter(m => m.index >= offset && raw.startsWith(m[0], m.index))
    .map(m => ({ id: m[1].trim(), reaction: m[2].trim().slice(0, 300) }))
    .filter(x => x.reaction);
}

export function parseFields(text, skillId, modeId = null) {
  const skill = getSkillById(skillId, modeId);
  if (!skill || /[\[\]]/.test(text)) return null;
  const raw = String(text || '').trim();
  const fields = {};
  const parts = raw.split(/[;；|｜]\s*/).filter(x => x.trim());

  const acceptedLabels = k => {
    const set = new Set([k.toLowerCase()]);
    if (FIELD_NAMES[k]) set.add(FIELD_NAMES[k]);
    const custom = getFieldLabel(k, skill);
    if (custom) set.add(custom);
    return [...set];
  };

  if (parts.length === skill.fields.length) {
    for (let i = 0; i < parts.length; i++) {
      const expectedKey = skill.fields[i];
      const match = parts[i].trim().match(/^\*{0,2}([a-z_\u4e00-\u9fa5]+)\*{0,2}\s*[:：]\s*([\s\S]+)$/i);
      if (!match || !match[2].trim()) return null;
      const rawKey = match[1].trim();
      const allowed = acceptedLabels(expectedKey);
      if (!allowed.includes(rawKey.toLowerCase()) && !allowed.includes(rawKey)) return null;
      fields[expectedKey] = match[2].trim();
    }
  } else {
    // 实机容错：部分大模型（如 DeepSeek）偶发漏写字段间分号，或字段值内含中文分号，改为按序识别「键名: 值」边界
    const keyToken = k => {
      const alts = acceptedLabels(k)
        .map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|');
      return `\\*{0,2}(?:${alts})\\*{0,2}\\s*[:：]\\s*`;
    };
    const pattern = new RegExp(
      `^${skill.fields.map((k, idx) => `${idx > 0 ? '\\s*[;；|｜]?\\s*' : ''}${keyToken(k)}([\\s\\S]+?)${idx === skill.fields.length - 1 ? '$' : ''}`).join('')}`,
      'i'
    );
    const m = raw.match(pattern);
    if (!m) return null;
    for (let i = 0; i < skill.fields.length; i++) {
      const val = String(m[i + 1] || '').trim().replace(/[;；|｜]+$/, '').trim();
      if (!val) return null;
      fields[skill.fields[i]] = val;
    }
  }

  if (skillId === 'detect' && !['真话', '谎言', '半真半假', '无法判断'].includes(fields.verdict)) {
    return null;
  }
  return fields;
}

export function matchAnyStructuredSkill(text) {
  for (const skill of getAllSkills()) {
    const fields = parseFields(text, skill.id, skill.modeId);
    if (fields) return { skill, fields };
  }
  return null;
}

export function skillResult(text, skillId, offset = 0, modeId = null, excludedTags) {
  const targetSkill = getSkillById(skillId, modeId);
  if (!targetSkill) return null;
  const modeSkills = modeId && MODES[modeId] ? MODES[modeId].skills : getAllSkills();
  const structured = prismTags(text, excludedTags)
    .filter(tag => tag.start >= offset)
    .flatMap(tag =>
      modeSkills
        .map(skill => ({
          skill: skill.id,
          text: tag.text,
          fields: parseFields(tag.text, skill.id, modeId),
        }))
        .filter(item => item.fields)
    );
  if (structured.length !== 1 || structured[0].skill !== skillId) return null;
  return { text: structured[0].text, fields: structured[0].fields };
}

export function newState(settings = {}) {
  return {
    schema: SCHEMA_VERSION,
    enabled: true,
    mode: MODES[settings.defaultMode] ? settings.defaultMode : 'truth',
    initialPoints: Number.isFinite(Number(settings.initialPoints)) ? Math.max(0, Math.round(Number(settings.initialPoints))) : 100,
    events: [],
    pending: null,
    initialized: false,
    lastNotice: '',
  };
}

export function validateState(value) {
  if (!value || value.schema !== SCHEMA_VERSION || typeof value.enabled !== 'boolean' || !Array.isArray(value.events)) {
    throw new Error('SOVRA 存档格式或版本异常，已暂停读取以保护原数据。');
  }
  if (!MODES[value.mode]) value.mode = 'truth';
  if (!Number.isFinite(value.initialPoints) || value.initialPoints < 0) value.initialPoints = 100;
  return value;
}

/**
 * 从事件流派生当前视图（包含七大系统全部运行态与精准楼层倒计时）
 */
export function derive(state, settings = {}, messages = []) {
  const taskMap = getAllKnownTasks(settings);
  const view = {
    points: Number.isFinite(state.initialPoints) ? state.initialPoints : 100,
    round: null,
    tasks: [],
    completed: [],
    results: [],
    contracts: [],
    masks: [],
    rebates: [],
    buffs: [],
    activeContract: null,
    activeMask: null,
    justExpiredMask: null,
    activeRebate: null,
    activeBuff: null,
    refresh: false,
    reserved: 0,
    available: 0,
  };

  for (const event of state.events) {
    if (event.kind === 'draw') {
      view.round = event.id;
      view.tasks = event.tasks.map(t => {
        const id = typeof t === 'object' ? t.id : Number(t);
        const ref = taskMap.get(id) || (typeof t === 'object' ? t : { id, category: '任务', points: 5, text: `任务 #${id}` });
        return {
          id,
          category: typeof t === 'object' && t.category ? t.category : ref.category,
          points: typeof t === 'object' && Number.isFinite(t.points) ? t.points : ref.points,
          text: typeof t === 'object' && t.text ? t.text : ref.text,
          done: false,
        };
      });
      view.refresh = false;
    } else if ((event.kind === 'reward' || event.kind === 'manual_reward') && event.round === view.round) {
      const task = view.tasks.find(t => t.id === event.task);
      if (!task || task.done) continue;
      task.done = true;
      const pts = Number.isFinite(event.points) ? event.points : task.points;
      view.points += pts;
      view.refresh = true;
      view.completed.push({ ...event, text: task.text, points: pts });
    } else if (event.kind === 'skill') {
      const cost = Number.isFinite(event.cost)
        ? event.cost
        : effectiveCost(getSkillById(event.skill, event.mode)?.cost || 0, settings);
      view.points -= cost;
      view.results.push({ ...event, cost });
    } else if (event.kind === 'contract_start') {
      const cost = Number.isFinite(event.cost) ? event.cost : getContractTier(event.tier).cost;
      view.points -= cost;
      const rec = {
        id: event.id,
        text: event.text,
        tier: event.tier,
        cost,
        duration: event.duration,
        anchor: event.anchor,
        time: event.time,
        status: 'active',
        evidence: '',
        elapsed: 0,
        remaining: event.duration,
      };
      view.contracts.push(rec);
      view.activeContract = rec;
    } else if (event.kind === 'contract_end') {
      const rec = view.contracts.find(c => c.id === event.contractId);
      if (rec) {
        rec.status = event.status || 'completed';
        rec.evidence = event.evidence || '';
        rec.endTime = event.time;
        if (event.refund && Number.isFinite(event.refund)) view.points += event.refund;
      }
      if (view.activeContract?.id === event.contractId) view.activeContract = null;
    } else if (event.kind === 'mask_start') {
      const cost = Number.isFinite(event.cost) ? event.cost : 40;
      view.points -= cost;
      const rec = {
        id: event.id,
        name: event.name,
        aura: event.aura,
        disguise: event.disguise,
        cost,
        duration: event.duration,
        anchor: event.anchor,
        time: event.time,
        status: 'active',
        elapsed: 0,
        remaining: event.duration,
      };
      view.masks.push(rec);
      view.activeMask = rec;
      view.justExpiredMask = null;
    } else if (event.kind === 'mask_extend') {
      const cost = Number.isFinite(event.cost) ? event.cost : MASK_EXTEND_COST;
      view.points -= cost;
      const rec = view.masks.find(m => m.id === event.maskId);
      if (rec) rec.duration += Number(event.extraFloors || MASK_EXTEND_FLOORS);
    } else if (event.kind === 'mask_end') {
      const rec = view.masks.find(m => m.id === event.maskId);
      if (rec) {
        rec.status = event.status || 'ended';
        rec.endTime = event.time;
        if (event.refund && Number.isFinite(event.refund)) view.points += event.refund;
      }
      if (view.activeMask?.id === event.maskId) {
        if (event.status === 'expired') view.justExpiredMask = rec;
        view.activeMask = null;
      }
    } else if (event.kind === 'rebate_start') {
      const cost = Number.isFinite(event.cost) ? event.cost : 10;
      view.points -= cost;
      const rec = {
        id: event.id,
        plan: event.plan,
        tier: event.tier,
        cost,
        reward: event.reward,
        duration: event.duration || 2,
        anchor: event.anchor,
        time: event.time,
        status: 'active',
        reaction: '',
        elapsed: 0,
        remaining: event.duration || 2,
      };
      view.rebates.push(rec);
      view.activeRebate = rec;
    } else if (event.kind === 'rebate_end') {
      const rec = view.rebates.find(r => r.id === event.rebateId);
      if (rec) {
        rec.status = event.status || 'completed';
        rec.reaction = event.reaction || '';
        rec.endTime = event.time;
        if (event.payout && Number.isFinite(event.payout)) view.points += event.payout;
      }
      if (view.activeRebate?.id === event.rebateId) view.activeRebate = null;
    } else if (event.kind === 'buff_start') {
      const cost = Number.isFinite(event.cost) ? event.cost : 15;
      view.points -= cost;
      const rec = {
        id: event.id,
        buffId: event.buffId,
        rarity: event.rarity,
        name: event.name,
        rule: event.rule,
        cost,
        duration: event.duration || 2,
        anchor: event.anchor,
        time: event.time,
        status: 'active',
        elapsed: 0,
        remaining: event.duration || 2,
      };
      view.buffs.push(rec);
      view.activeBuff = rec;
    } else if (event.kind === 'buff_end') {
      const rec = view.buffs.find(b => b.id === event.buffRecordId);
      if (rec) {
        rec.status = event.status || 'dismissed';
        rec.endTime = event.time;
        if (event.refund && Number.isFinite(event.refund)) view.points += event.refund;
      }
      if (view.activeBuff?.id === event.buffRecordId) view.activeBuff = null;
    }
  }

  // 精准楼层倒计时计算（契约 / 马甲 / 神豪 / 命运盲盒）
  if (Array.isArray(messages) && messages.length) {
    if (view.activeContract) {
      const elapsed = countAssistantFloorsSince(view.activeContract.anchor, messages);
      if (elapsed >= 0) {
        view.activeContract.elapsed = elapsed;
        view.activeContract.remaining = Math.max(0, view.activeContract.duration - elapsed);
      }
    }
    if (view.activeMask) {
      const elapsed = countAssistantFloorsSince(view.activeMask.anchor, messages);
      if (elapsed >= 0) {
        view.activeMask.elapsed = elapsed;
        view.activeMask.remaining = Math.max(0, view.activeMask.duration - elapsed);
        if (view.activeMask.remaining <= 0) {
          view.justExpiredMask = view.activeMask;
          view.activeMask = null;
        }
      }
    }
    if (view.justExpiredMask) {
      const elapsed = countAssistantFloorsSince(view.justExpiredMask.anchor, messages);
      if (elapsed > view.justExpiredMask.duration) {
        view.justExpiredMask = null;
      }
    }
    if (view.activeRebate) {
      const elapsed = countAssistantFloorsSince(view.activeRebate.anchor, messages);
      if (elapsed >= 0) {
        view.activeRebate.elapsed = elapsed;
        view.activeRebate.remaining = Math.max(0, view.activeRebate.duration - elapsed);
      }
    }
    if (view.activeBuff) {
      const elapsed = countAssistantFloorsSince(view.activeBuff.anchor, messages);
      if (elapsed >= 0) {
        view.activeBuff.elapsed = elapsed;
        view.activeBuff.remaining = Math.max(0, view.activeBuff.duration - elapsed);
        if (view.activeBuff.remaining <= 0) {
          view.activeBuff.status = 'expired';
          view.activeBuff = null;
        }
      }
    }
  }

  view.reserved = state.pending ? Number(state.pending.cost || 0) : 0;
  view.available = view.points - view.reserved;
  return view;
}

export function draw(state, messages, settings = {}, random = Math.random) {
  const view = derive(state, settings, messages);
  const fullPool = getActiveTaskPool(settings);
  const avoid = new Set([
    ...view.tasks.map(t => t.id),
    ...view.completed.slice(-5).map(t => t.task),
  ]);
  let candidates = fullPool.filter(t => !avoid.has(t.id));
  if (candidates.length < 5) candidates = [...fullPool];

  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const picked = shuffled.slice(0, Math.min(5, shuffled.length)).map(t => ({
    id: t.id,
    category: t.category,
    points: t.points,
    text: t.text,
  }));

  const last = messages.at(-1);
  state.events.push({
    kind: 'draw',
    id: uid(),
    tasks: picked,
    anchor: state.initialized ? anchorOf(last) : null,
  });
  state.initialized = true;
}

export function reconcile(state, messages, settings = {}) {
  const kept = [];
  const validDrawIds = new Set();
  const validContractIds = new Set();
  const validMaskIds = new Set();
  const validRebateIds = new Set();
  const validBuffIds = new Set();
  let dropped = false;

  for (const event of state.events) {
    let ok = true;
    if (event.anchor) {
      const resolved = resolveAnchor(event.anchor, messages);
      if (!resolved) {
        ok = false;
      } else if (event.anchor.floor !== resolved.id) {
        event.anchor = { ...event.anchor, floor: resolved.id };
      }
    }
    if (ok) {
      if ((event.kind === 'reward' || event.kind === 'manual_reward') && !validDrawIds.has(event.round)) ok = false;
      else if (event.kind === 'contract_end' && !validContractIds.has(event.contractId)) ok = false;
      else if ((event.kind === 'mask_extend' || event.kind === 'mask_end') && !validMaskIds.has(event.maskId)) ok = false;
      else if (event.kind === 'rebate_end' && !validRebateIds.has(event.rebateId)) ok = false;
      else if (event.kind === 'buff_end' && !validBuffIds.has(event.buffRecordId)) ok = false;
    }
    if (!ok) {
      dropped = true;
      continue;
    }
    kept.push(event);
    if (event.kind === 'draw') validDrawIds.add(event.id);
    else if (event.kind === 'contract_start') validContractIds.add(event.id);
    else if (event.kind === 'mask_start') validMaskIds.add(event.id);
    else if (event.kind === 'rebate_start') validRebateIds.add(event.id);
    else if (event.kind === 'buff_start') validBuffIds.add(event.id);
  }

  if (dropped) {
    state.events = kept;
    state.lastNotice = '对应楼层已切换或删除，已精准回退该楼层的积分与状态。';
  }

  // 待用技能尚未消费，删楼/切换 swipe 时默认保留预留意图；仅当回退后余额不足以支付该技能时才自动释放
  let cancelPending = false;
  if (state.pending) {
    const validSkill = Boolean(getSkillById(state.pending.skill, state.pending.mode || state.mode));
    const currentPts = derive(state, settings, messages).points;
    if (!validSkill || currentPts < Number(state.pending.cost || 0)) {
      state.pending = null;
      cancelPending = true;
      state.lastNotice = '回退后当前可用积分不足以支付待用技能，已自动释放预留。';
    }
  }
  return dropped || cancelPending;
}

/**
 * 汇总每层 AI 回复楼层的积分变动明细与结余，用于每楼文末主题美化提示条
 */
export function summarizeFloorDeltas(state, messages = [], settings = {}) {
  const result = new Map();
  if (!state || !Array.isArray(messages)) return result;

  const knownTasks = getAllKnownTasks(settings);
  const taskTextById = new Map();
  for (const [id, t] of knownTasks) taskTextById.set(id, t.text);
  for (const e of state.events || []) {
    if (e.kind === 'draw') {
      for (const t of e.tasks || []) {
        if (typeof t === 'object' && t?.id != null && t.text) taskTextById.set(t.id, t.text);
      }
    }
  }

  const assistantFloors = messages.filter(m => m.role === 'assistant').map(m => m.id);
  const eventsByFloor = new Map();
  const pushItem = (floorId, delta, label) => {
    if (floorId == null || !delta) return;
    if (!eventsByFloor.has(floorId)) eventsByFloor.set(floorId, []);
    eventsByFloor.get(floorId).push({ delta, label });
  };

  const resolveDisplayFloor = anchor => {
    const m = anchor ? resolveAnchor(anchor, messages) : null;
    if (!m) return null;
    if (m.role === 'assistant') return m.id;
    // 用户在发完消息后、下一楼 AI 回复前触发的契约/马甲/神豪/盲盒扣费，归属到紧随其后的那一楼 AI 回复展示
    const nextAi = assistantFloors.find(fid => fid > m.id);
    return nextAi ?? assistantFloors.at(-1) ?? null;
  };

  for (const e of state.events || []) {
    const floorId = resolveDisplayFloor(e.anchor);
    if (floorId == null) continue;
    if (e.kind === 'skill') {
      const s = getSkillById(e.skill, e.mode);
      pushItem(floorId, -e.cost, `因使用「${s?.name || e.skill}」减少 ${e.cost} P`);
    } else if (e.kind === 'reward' || e.kind === 'manual_reward') {
      const tText = taskTextById.get(e.task) || `任务 #${e.task}`;
      const shortText = tText.length > 16 ? `${tText.slice(0, 16)}…` : tText;
      pushItem(floorId, e.points, `因完成任务「${shortText}」增加 ${e.points} P`);
    } else if (e.kind === 'contract_start') {
      const tier = getContractTier(e.tier);
      pushItem(floorId, -e.cost, `因签下「${tier.name}」减少 ${e.cost} P`);
    } else if (e.kind === 'contract_end' && e.refund > 0) {
      pushItem(floorId, e.refund, `因撤回命令退还 ${e.refund} P`);
    } else if (e.kind === 'mask_start') {
      pushItem(floorId, -e.cost, `因披上马甲「${e.name}」减少 ${e.cost} P`);
    } else if (e.kind === 'mask_extend') {
      pushItem(floorId, -e.cost, `因续费马甲减少 ${e.cost} P`);
    } else if (e.kind === 'mask_end' && e.refund > 0) {
      pushItem(floorId, e.refund, `因卸下马甲退还 ${e.refund} P`);
    } else if (e.kind === 'rebate_start') {
      const tier = getRebateTier(e.tier);
      pushItem(floorId, -e.cost, `因启动神豪专款「${tier.name}」减少 ${e.cost} P`);
    } else if (e.kind === 'rebate_end' && e.payout > 0) {
      const verb = e.status === 'completed' ? '神豪暴击返利增加' : '取消专款退还';
      pushItem(floorId, e.payout, `因${verb} ${e.payout} P`);
    } else if (e.kind === 'buff_start') {
      pushItem(floorId, -e.cost, `因开启命运盲盒「${e.name}」减少 ${e.cost} P`);
    }
  }

  let running = Number.isFinite(state.initialPoints) ? state.initialPoints : 100;
  for (const fid of assistantFloors) {
    const items = eventsByFloor.get(fid) || [];
    const net = items.reduce((s, it) => s + it.delta, 0);
    running += net;
    result.set(fid, { items, net, balance: running });
  }
  return result;
}

export function armSkill(state, skillId, messages, settings = {}) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  if (state.pending) throw new Error('已有待用技能，请先等待本轮生效或取消。');
  const mode = getMode(state.mode);
  const skill = getSkillById(skillId, mode.id);
  if (!skill) throw new Error('当前模式下不存在该技能。');
  const view = derive(state, settings, messages);
  if (mode.id === 'persona' && (skillId === 'mask_spotlight' || skillId === 'mask_reveal') && !view.activeMask) {
    throw new Error('请先披上一个限时马甲，再使用该技能。');
  }
  if (mode.id === 'contract' && skillId === 'contract_push' && !view.activeContract) {
    throw new Error('当前没有生效中的强制命令。');
  }
  if (mode.id === 'blindbox' && skillId === 'box_amplify' && !view.activeBuff) {
    throw new Error('请先抽取一个盲盒词条，再触发词条过载。');
  }
  const cost = effectiveCost(skill.cost, settings);
  if (view.points < cost) throw new Error(`积分不足，需要 ${cost} P。`);
  state.pending = {
    id: uid(),
    mode: mode.id,
    skill: skill.id,
    cost,
    anchor: anchorOf(messages.at(-1)),
  };
}

export function issueContract(state, { text, tier = 'light', duration = 2 }, messages, settings = {}) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  const cleanText = String(text || '').trim().slice(0, 120);
  if (!cleanText) throw new Error('请先输入要强制对方执行的任务内容。');
  const view = derive(state, settings, messages);
  if (view.activeContract) throw new Error('当前已有一项执行中的强制命令，请先完成或撤回。');
  const tierObj = getContractTier(tier);
  const cost = effectiveCost(tierObj.cost, settings);
  if (view.available < cost) throw new Error(`可用积分不足，${tierObj.name}需要 ${cost} P。`);
  const safeDuration = Math.max(1, Math.min(5, Math.round(Number(duration) || 2)));
  const id = `C${Date.now().toString(36).slice(-5).toUpperCase()}`;
  state.events.push({
    kind: 'contract_start',
    id,
    text: cleanText,
    tier: tierObj.id,
    cost,
    duration: safeDuration,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = `已下达「${tierObj.name}」（扣除 ${cost} P，限期 ${safeDuration} 楼），将在下轮回复起生效。`;
  return id;
}

export function resolveContractManual(state, contractId, status, messages, settings = {}) {
  const view = derive(state, settings, messages);
  const active = view.activeContract;
  if (!active || active.id !== contractId) throw new Error('未找到对应的生效命令。');
  const refund = status === 'cancelled' && active.elapsed === 0 ? active.cost : 0;
  state.events.push({
    kind: 'contract_end',
    id: uid(),
    contractId: active.id,
    status,
    evidence: status === 'completed' ? '用户手动确认完成' : '用户主动撤回命令',
    refund,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice =
    status === 'completed'
      ? '已手动确认命令完成。'
      : refund > 0
      ? `命令已在生效前撤回，全额退还 ${refund} P。`
      : '已提前中止当前强制命令。';
}

export function activateMask(state, { name, aura, disguise, durationId = 'mask_short' }, messages, settings = {}) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  const cleanName = String(name || '').trim().slice(0, 32);
  const cleanAura = String(aura || '').trim().slice(0, 140);
  const cleanDisguise = String(disguise || '').trim().slice(0, 140);
  if (!cleanName || !cleanAura) throw new Error('请填写马甲名称与身份光环说明。');
  const view = derive(state, settings, messages);
  if (view.activeMask) throw new Error('当前正处于马甲生效期内，可选择续费延长或主动撕马甲。');
  const dur = MASK_DURATIONS.find(d => d.id === durationId) || MASK_DURATIONS[0];
  const cost = effectiveCost(dur.cost, settings);
  if (view.available < cost) throw new Error(`可用积分不足，需要 ${cost} P。`);
  const id = `M${Date.now().toString(36).slice(-5).toUpperCase()}`;
  state.events.push({
    kind: 'mask_start',
    id,
    name: cleanName,
    aura: cleanAura,
    disguise: cleanDisguise || '神态与言行判若两人，细节滴水不漏',
    cost,
    duration: dur.floors,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = `已披上限时马甲「${cleanName}」（${dur.floors} 楼，扣除 ${cost} P）。`;
  return id;
}

export function extendMask(state, messages, settings = {}) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  const view = derive(state, settings, messages);
  if (!view.activeMask) throw new Error('当前没有生效中的马甲可续费。');
  const cost = effectiveCost(MASK_EXTEND_COST, settings);
  if (view.available < cost) throw new Error(`可用积分不足，续费需要 ${cost} P。`);
  state.events.push({
    kind: 'mask_extend',
    id: uid(),
    maskId: view.activeMask.id,
    cost,
    extraFloors: MASK_EXTEND_FLOORS,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = `马甲「${view.activeMask.name}」已续费延长 +${MASK_EXTEND_FLOORS} 楼（扣除 ${cost} P）。`;
}

export function dismissMaskManual(state, messages, settings = {}) {
  const view = derive(state, settings, messages);
  if (!view.activeMask) throw new Error('当前没有生效中的马甲。');
  const refund = view.activeMask.elapsed === 0 ? view.activeMask.cost : 0;
  state.events.push({
    kind: 'mask_end',
    id: uid(),
    maskId: view.activeMask.id,
    status: 'dismissed',
    refund,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = refund > 0 ? `马甲生效前已卸下，退还 ${refund} P。` : `已提前卸下马甲「${view.activeMask.name}」。`;
}

/**
 * 模式 6：神豪返利 · 发起限定消费专款企划
 */
export function startRebate(state, { plan, tier = 'spree_small', duration = 2 }, messages, settings = {}) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  const cleanPlan = String(plan || '').trim().slice(0, 140);
  if (!cleanPlan) throw new Error('请填写准备豪掷挥霍的消费企划。');
  const view = derive(state, settings, messages);
  if (view.activeRebate) throw new Error('当前已有一笔进行中的限定消费专款，请先完成核验或取消。');
  const tierObj = getRebateTier(tier);
  const cost = effectiveCost(tierObj.cost, settings);
  if (view.available < cost) throw new Error(`启动积分不足，${tierObj.name}需要 ${cost} P。`);
  const safeDuration = Math.max(1, Math.min(4, Math.round(Number(duration) || 2)));
  const id = `R${Date.now().toString(36).slice(-5).toUpperCase()}`;
  state.events.push({
    kind: 'rebate_start',
    id,
    plan: cleanPlan,
    tier: tierObj.id,
    cost,
    reward: tierObj.reward,
    duration: safeDuration,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = `已激活神豪专款「${tierObj.name}」（启动 −${cost} P），落地完成即暴击返利 +${tierObj.reward} P！`;
  return id;
}

export function resolveRebateManual(state, rebateId, status, messages, settings = {}) {
  const view = derive(state, settings, messages);
  const active = view.activeRebate;
  if (!active || active.id !== rebateId) throw new Error('未找到对应的神豪消费企划。');
  const payout =
    status === 'completed'
      ? active.reward
      : status === 'cancelled' && active.elapsed === 0
      ? active.cost
      : 0;
  state.events.push({
    kind: 'rebate_end',
    id: uid(),
    rebateId: active.id,
    status,
    reaction: status === 'completed' ? '用户手动确认豪掷完成并领取返利' : '用户取消本次专款企划',
    payout,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice =
    status === 'completed'
      ? `豪掷任务已确认完成，暴击返利 +${payout} P 已到账！`
      : payout > 0
      ? `专款生效前已取消，退还启动费 ${payout} P。`
      : '已中止当前神豪企划。';
}

/**
 * 模式 7：命运盲盒 · 随机抽取限时规则词条（支持标准抽 / 保底抽 / 重洗）
 */
export function drawBlindboxBuff(state, drawId = 'box_std', messages, settings = {}, random = Math.random) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  const view = derive(state, settings, messages);
  if (view.activeBuff) throw new Error('当前已有生效中的命运词条，可重洗更换或等待倒计时结束。');
  const cfg = BLINDBOX_DRAWS.find(d => d.id === drawId) || BLINDBOX_DRAWS[0];
  const cost = effectiveCost(cfg.cost, settings);
  if (view.available < cost) throw new Error(`可用积分不足，抽此盲盒需要 ${cost} P。`);

  const pool =
    cfg.minRarity === 'SR'
      ? BLINDBOX_BUFFS.filter(b => b.rarity === 'SR' || b.rarity === 'SSR')
      : BLINDBOX_BUFFS;
  const recentIds = new Set(view.buffs.slice(-3).map(b => b.buffId));
  const fresh = pool.filter(b => !recentIds.has(b.id));
  const pickFrom = fresh.length ? fresh : pool;
  const picked = pickFrom[Math.floor(random() * pickFrom.length)] || pickFrom[0];

  const id = `B${Date.now().toString(36).slice(-5).toUpperCase()}`;
  state.events.push({
    kind: 'buff_start',
    id,
    buffId: picked.id,
    rarity: picked.rarity,
    name: picked.name,
    rule: picked.rule,
    cost,
    duration: cfg.floors,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = `盲盒开启！抽中 [${picked.rarity}] 「${picked.name}」（持续 ${cfg.floors} 楼，消耗 ${cost} P）。`;
  return picked;
}

export function rerollBlindboxBuff(state, messages, settings = {}, random = Math.random) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  const view = derive(state, settings, messages);
  const current = view.activeBuff;
  if (!current) throw new Error('当前没有生效中的盲盒词条可重洗。');
  const cost = effectiveCost(BLINDBOX_REROLL_COST, settings);
  if (view.available < cost) throw new Error(`可用积分不足，重洗词条需要 ${cost} P。`);

  const pool = BLINDBOX_BUFFS.filter(b => b.id !== current.buffId);
  const picked = pool[Math.floor(random() * pool.length)] || BLINDBOX_BUFFS[0];
  const remainFloors = Math.max(1, current.remaining);

  state.events.push({
    kind: 'buff_end',
    id: uid(),
    buffRecordId: current.id,
    status: 'rerolled',
    refund: 0,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.events.push({
    kind: 'buff_start',
    id: `B${Date.now().toString(36).slice(-5).toUpperCase()}`,
    buffId: picked.id,
    rarity: picked.rarity,
    name: picked.name,
    rule: picked.rule,
    cost,
    duration: remainFloors,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = `词条已重洗！切换为 [${picked.rarity}] 「${picked.name}」（剩余 ${remainFloors} 楼，消耗 ${cost} P）。`;
  return picked;
}

export function dismissBlindboxManual(state, messages, settings = {}) {
  const view = derive(state, settings, messages);
  const current = view.activeBuff;
  if (!current) throw new Error('当前没有生效中的盲盒词条。');
  state.events.push({
    kind: 'buff_end',
    id: uid(),
    buffRecordId: current.id,
    status: 'dismissed',
    refund: 0,
    anchor: anchorOf(messages.at(-1)),
    time: Date.now(),
  });
  state.lastNotice = `已提前卸下命运词条「${current.name}」。`;
}

export function completeTaskManual(state, taskId, messages, round, settings = {}) {
  if (!state.enabled) throw new Error('请先开启当前聊天的 SOVRA 系统。');
  const view = derive(state, settings, messages);
  if (round !== view.round) throw new Error('当前任务组已刷新，请查看最新任务。');
  const task = view.tasks.find(t => t.id === Number(taskId));
  if (!task) throw new Error('当前任务组中没有该条目。');
  if (task.done) return false;
  state.events.push({
    kind: 'manual_reward',
    id: uid(),
    round: view.round,
    task: task.id,
    points: task.points,
    anchor: anchorOf(messages.at(-1)),
    reason: '用户手动确认完成',
    time: Date.now(),
  });
  state.lastNotice = `任务已手动确认完成，获得 +${task.points} P。`;
  return true;
}

export function makeAttempt(state, messages, type, settings = {}) {
  const view = derive(state, settings, messages);
  return {
    id: uid(),
    type,
    mode: state.mode,
    before: messages.map(anchorOf),
    round: view.round,
    tasks: view.tasks.filter(t => !t.done).map(t => t.id),
    activeContractId: view.activeContract?.id || null,
    activeMaskId: view.activeMask?.id || null,
    activeRebateId: view.activeRebate?.id || null,
    pending: state.pending ? clone(state.pending) : null,
    prefix: type === 'continue' ? messages.at(-1)?.text || '' : '',
  };
}

export function rewindForGeneration(state, messages, type) {
  if (!['swipe', 'regenerate'].includes(type)) return false;
  const last = messages.at(-1);
  if (!last || last.role !== 'assistant') return false;
  const cut = state.events.findIndex(e => e.anchor && resolveAnchor(e.anchor, messages) === last);
  if (cut < 0) return false;
  state.events.splice(cut);
  state.lastNotice = '正在重写已结算的楼层，相关结算已撤回等待重算。';
  return true;
}

export function replyFor(attempt, messages) {
  const last = messages.at(-1);
  if (!last || last.role !== 'assistant') return null;
  const prior = attempt.before.find(a => a.floor === last.id);
  if (prior && prior.hash === digest(last.text) && prior.swipe === last.swipe) return null;
  const oldLast = attempt.before.at(-1);
  if (['swipe', 'regenerate', 'continue'].includes(attempt.type)) {
    if (!oldLast || oldLast.role !== 'assistant' || last.id !== oldLast.floor) return null;
  } else if (oldLast && last.id <= oldLast.floor) {
    return null;
  }
  return last;
}

/**
 * 本轮 AI 回复结束后严格结算全部 7 大模式事件
 */
export function settle(state, attempt, message, messages, settings = {}) {
  const excludedTags = settings.excludedTags || DEFAULT_EXCLUDED_TAGS;
  if (!message || message.role !== 'assistant') {
    return { awards: [], charged: false, contractCompleted: false, rebateCompleted: false };
  }
  if (attempt.type === 'continue' && !message.text.startsWith(attempt.prefix)) {
    if (state.pending?.id === attempt.pending?.id) state.pending = null;
    state.lastNotice = '续写改变了原文前缀，本轮不结算，预留积分已释放。';
    return { awards: [], charged: false, contractCompleted: false, rebateCompleted: false };
  }

  const before = derive(state, settings, messages);
  const offset = attempt.type === 'continue' && message.text.startsWith(attempt.prefix) ? attempt.prefix.length : 0;
  const awards = [];
  let charged = false;
  let contractCompleted = false;
  let rebateCompleted = false;

  // 1. 付费技能核验与扣费
  const result = attempt.pending
    ? skillResult(message.text, attempt.pending.skill, offset, attempt.mode, excludedTags)
    : null;

  if (result && state.pending?.id === attempt.pending.id && before.points >= attempt.pending.cost) {
    if (!state.events.some(e => e.kind === 'skill' && e.authorization === attempt.pending.id)) {
      state.events.push({
        kind: 'skill',
        id: uid(),
        mode: attempt.mode,
        authorization: attempt.pending.id,
        skill: attempt.pending.skill,
        cost: attempt.pending.cost,
        anchor: anchorOf(message),
        offset,
        end: message.text.length,
        result: result.text,
        fields: result.fields,
        time: Date.now(),
      });
      charged = true;
      if (attempt.pending.skill === 'mask_reveal' && attempt.activeMaskId) {
        state.events.push({
          kind: 'mask_end',
          id: uid(),
          maskId: attempt.activeMaskId,
          status: 'revealed',
          refund: 0,
          anchor: anchorOf(message),
          time: Date.now(),
        });
      }
    }
  }
  if (state.pending?.id === attempt.pending?.id) state.pending = null;

  // 2. 强制命令完成核验 / 超期结案
  if (attempt.activeContractId && before.activeContract?.id === attempt.activeContractId) {
    const claims = contractCompletionTags(message.text, offset, excludedTags);
    const hit = claims.find(c => c.id.toLowerCase() === attempt.activeContractId.toLowerCase());
    if (hit) {
      state.events.push({
        kind: 'contract_end',
        id: uid(),
        contractId: attempt.activeContractId,
        status: 'completed',
        evidence: hit.evidence,
        refund: 0,
        anchor: anchorOf(message),
        time: Date.now(),
      });
      contractCompleted = true;
    } else if (before.activeContract.remaining <= 0) {
      state.events.push({
        kind: 'contract_end',
        id: uid(),
        contractId: attempt.activeContractId,
        status: 'expired',
        evidence: '已达命令限期楼层，自动结案',
        refund: 0,
        anchor: anchorOf(message),
        time: Date.now(),
      });
    }
  }

  // 3. 神豪返利完成核验 / 超期结案
  if (attempt.activeRebateId && before.activeRebate?.id === attempt.activeRebateId) {
    const claims = rebateCompletionTags(message.text, offset, excludedTags);
    const hit = claims.find(c => c.id.toLowerCase() === attempt.activeRebateId.toLowerCase());
    if (hit) {
      state.events.push({
        kind: 'rebate_end',
        id: uid(),
        rebateId: attempt.activeRebateId,
        status: 'completed',
        reaction: hit.reaction,
        payout: before.activeRebate.reward,
        anchor: anchorOf(message),
        time: Date.now(),
      });
      rebateCompleted = true;
    } else if (before.activeRebate.remaining <= 0) {
      state.events.push({
        kind: 'rebate_end',
        id: uid(),
        rebateId: attempt.activeRebateId,
        status: 'expired',
        reaction: '已超期未核验落地',
        payout: 0,
        anchor: anchorOf(message),
        time: Date.now(),
      });
    }
  }

  // 4. 任务完成核验与发奖
  if (attempt.round === before.round) {
    for (const claim of completionTags(message.text, offset, excludedTags)) {
      const task = before.tasks.find(t => t.id === claim.id);
      if (!task || task.done || !attempt.tasks.includes(task.id) || awards.some(t => t.id === task.id)) continue;
      if (task.id === 15) {
        const drawIndex = state.events.findIndex(e => e.kind === 'draw' && e.id === attempt.round);
        if (drawIndex < 0 || !state.events.slice(drawIndex + 1).some(e => e.kind === 'skill' && e.skill === 'detect')) {
          continue;
        }
      }
      if (state.events.some(e => (e.kind === 'reward' || e.kind === 'manual_reward') && e.round === attempt.round && e.task === task.id)) {
        continue;
      }
      state.events.push({
        kind: 'reward',
        id: uid(),
        round: attempt.round,
        task: task.id,
        points: task.points,
        anchor: anchorOf(message),
        offset,
        end: message.text.length,
        reason: claim.reason,
        time: Date.now(),
      });
      awards.push(task);
    }
  }

  const notices = [];
  if (attempt.pending) {
    const s = getSkillById(attempt.pending.skill, attempt.mode);
    notices.push(
      charged
        ? `「${s?.name || attempt.pending.skill}」已结算，扣除 ${attempt.pending.cost} P。`
        : `「${s?.name || attempt.pending.skill}」未检测到完整有效输出，本轮未扣分。`
    );
  }
  if (contractCompleted) notices.push('强制命令已核验完成！');
  if (rebateCompleted) notices.push(`神豪豪掷已核验，暴击返利 +${before.activeRebate.reward} P 到账！`);
  if (awards.length) {
    notices.push(`${awards.length} 项任务完成，获得 +${awards.reduce((sum, t) => sum + t.points, 0)} P。`);
  }
  if (notices.length) state.lastNotice = notices.join(' ');
  return { awards, charged, contractCompleted, rebateCompleted };
}
