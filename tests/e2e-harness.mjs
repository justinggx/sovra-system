/**
 * 本地 SillyTavern 仿真宿主服务器，用于真实浏览器端到端全链路测试（PC + iOS/Android 宽窄屏）
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ_ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

const ST_SCRIPT_STUB = `
export const event_types = {
  CHAT_CHANGED: 'chat_changed',
  GENERATION_STARTED: 'generation_started',
  GENERATION_AFTER_COMMANDS: 'generation_after_commands',
  GENERATION_ENDED: 'generation_ended',
  GENERATION_STOPPED: 'generation_stopped',
  CHARACTER_MESSAGE_RENDERED: 'character_message_rendered',
  MESSAGE_SWIPED: 'message_swiped',
  MESSAGE_UPDATED: 'message_updated',
  MESSAGE_EDITED: 'message_edited',
  MESSAGE_DELETED: 'message_deleted',
  MESSAGE_SWIPE_DELETED: 'message_swipe_deleted',
  MORE_MESSAGES_LOADED: 'more_messages_loaded',
  APP_READY: 'app_ready',
};
const listeners = new Map();
export const eventSource = {
  on(evt, fn) { if (!listeners.has(evt)) listeners.set(evt, new Set()); listeners.get(evt).add(fn); },
  removeListener(evt, fn) { listeners.get(evt)?.delete(fn); },
  async emit(evt, ...args) { for (const fn of [...(listeners.get(evt) || [])]) await fn(...args); },
};
export const extension_prompt_types = { NONE: -1, IN_PROMPT: 0, IN_CHAT: 1, BEFORE_PROMPT: 2 };
export const extension_prompt_roles = { SYSTEM: 0, USER: 1, ASSISTANT: 2 };
export let chat_metadata = {};
export function saveSettingsDebounced() {
  window.__ST_SAVES__ = (window.__ST_SAVES__ || 0) + 1;
  try { localStorage.setItem('__st_mock_ext_settings__', JSON.stringify(window.__ST_EXT_SETTINGS__ || {})); } catch (_) {}
}
export function setExtensionPrompt(key, value, pos, depth, scan, role, filter) {
  window.__ST_PROMPTS__ = window.__ST_PROMPTS__ || {};
  window.__ST_PROMPTS__[key] = { value, pos, depth, role, filterOk: typeof filter === 'function' ? Boolean(filter()) : true };
  if (value && String(value).trim()) {
    window.__ST_LAST_NONEMPTY_PROMPT__ = String(value);
    window.__ST_PROMPT_WRITE_COUNT__ = (window.__ST_PROMPT_WRITE_COUNT__ || 0) + 1;
  }
}
export async function saveMetadata() {
  window.__ST_META_SAVES__ = (window.__ST_META_SAVES__ || 0) + 1;
}
window.__ST_EVENT_SOURCE__ = eventSource;
window.__ST_EVENT_TYPES__ = event_types;
`;

const ST_EXT_STUB = `
let initial = {};
try { initial = JSON.parse(localStorage.getItem('__st_mock_ext_settings__') || '{}'); } catch (_) {}
export const extension_settings = (window.__ST_EXT_SETTINGS__ = initial);
export function saveMetadataDebounced() { window.__ST_META_SAVES__ = (window.__ST_META_SAVES__ || 0) + 1; }
export function getContext() { return window.__ST_CTX__; }
`;

const ST_SLASH_PARSER_STUB = `
window.__ST_SLASH_CMDS__ = window.__ST_SLASH_CMDS__ || {};
export const SlashCommandParser = {
  addCommandObject(cmd) {
    window.__ST_SLASH_CMDS__[cmd.name] = cmd;
    for (const alias of cmd.aliases || []) window.__ST_SLASH_CMDS__[alias] = cmd;
  },
};
`;

const ST_SLASH_CMD_STUB = `
export const SlashCommand = { fromProps(p) { return p; } };
`;

const ST_SLASH_ARG_STUB = `
export const ARGUMENT_TYPE = { STRING: 'string' };
export const SlashCommandArgument = { fromProps(p) { return p; } };
`;

const INDEX_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>SOVRA系统 · 本地仿真 E2E 测试宿主</title>
  <link rel="icon" href="data:," />
  <link rel="stylesheet" href="/scripts/extensions/third-party/st-prism-universal/style.css?v=2.9.0" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "PingFang SC", "Microsoft YaHei", sans-serif; background: #14171d; color: #e5e8ef; min-height: 100dvh; display: flex; flex-direction: column; --tp-shadow: 0 1px 2px rgba(0,0,0,0.45); }
    body.light-chat { background: #f4f1ea; color: #2b2623; }
    .st-topbar { padding: 8px 14px; border-bottom: 1px solid rgba(128,128,128,0.22); display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px; }
    .st-topbar button { padding: 4px 9px; border-radius: 7px; border: 1px solid rgba(128,128,128,0.35); background: rgba(128,128,128,0.14); color: inherit; cursor: pointer; font-size: 11.5px; }
    .st-layout { flex: 1; display: grid; grid-template-columns: 1fr 310px; min-height: 0; }
    @media (max-width: 820px) { .st-layout { grid-template-columns: 1fr; } .st-sidebar { border-left: 0; border-top: 1px solid rgba(128,128,128,0.22); } }
    #chat { padding: 14px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; }
    .mes { padding: 11px 13px; border-radius: 12px; background: rgba(128,128,128,0.1); border: 1px solid rgba(128,128,128,0.18); }
    .mes_text { line-height: 1.7; font-size: 14px; }
    .mes_text br { display: block; content: ' '; margin: 2px 0; }
    .mes_text p { margin: 0 0 10px; }
    .mes_text p:last-child { margin-bottom: 0; }
    .mes_text, .mes_text * { text-shadow: var(--tp-shadow); }
    .st-sidebar { border-left: 1px solid rgba(128,128,128,0.22); padding: 12px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; }
    #extensionsMenu { display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px dashed rgba(128,128,128,0.35); border-radius: 10px; }
    .list-group-item { padding: 7px 10px; border-radius: 7px; background: rgba(128,128,128,0.14); cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 13px; }
    .inline-drawer-header { padding: 8px 10px; border-radius: 8px; background: rgba(128,128,128,0.16); font-size: 13px; margin-bottom: 6px; }
    #e2e-debug { font-family: ui-monospace, Consolas, monospace; font-size: 11px; line-height: 1.45; background: rgba(0,0,0,0.35); border: 1px solid rgba(128,128,128,0.25); border-radius: 8px; padding: 8px; white-space: pre-wrap; word-break: break-all; max-height: 280px; overflow: auto; }
  </style>
  <script>
    window.__E2E_ERRORS__ = [];
    window.addEventListener('error', e => window.__E2E_ERRORS__.push('ERR: ' + (e.message || e.error)));
    window.addEventListener('unhandledrejection', e => window.__E2E_ERRORS__.push('REJ: ' + (e.reason?.message || String(e.reason))));
    const origErr = console.error.bind(console);
    console.error = (...args) => { window.__E2E_ERRORS__.push('CONSOLE_ERR: ' + args.map(String).join(' ')); origErr(...args); };

    // Track extension-owned callbacks while ignoring the fixture's own waits and polling.
    const prismJobs = new Map();
    function trackPrismJobs(scheduleKey, cancelKey, repeats = false) {
      const schedule = window[scheduleKey].bind(window);
      const cancel = window[cancelKey].bind(window);
      window[scheduleKey] = (callback, ...args) => {
        if (typeof callback !== 'function' || !/st-prism-universal\\/(?:index|src\\/panel)\\.js\\?v=/.test(new Error().stack || '')) {
          return schedule(callback, ...args);
        }
        const handle = schedule((...callbackArgs) => {
          if (!repeats) prismJobs.delete(scheduleKey + ':' + handle);
          return callback(...callbackArgs);
        }, ...args);
        prismJobs.set(scheduleKey + ':' + handle, scheduleKey);
        return handle;
      };
      window[cancelKey] = handle => {
        prismJobs.delete(scheduleKey + ':' + handle);
        return cancel(handle);
      };
    }
    trackPrismJobs('setTimeout', 'clearTimeout');
    trackPrismJobs('setInterval', 'clearInterval', true);
    trackPrismJobs('requestAnimationFrame', 'cancelAnimationFrame');
    window.__E2E_PRISM_JOBS__ = () => [...prismJobs.values()];

    // Minimal jQuery shim required by ST extension entry
    window.jQuery = window.$ = fn => { if (typeof fn === 'function') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else setTimeout(fn, 0); } };
    window.__ST_CTX__ = {
      chatId: 'chat-e2e-1',
      characterId: 0,
      groupId: null,
      characters: [{ name: 'Gaspard', avatar: 'Gaspard.png' }],
      chatMetadata: {},
      extensionPrompts: {},
      chat: [
        { is_user: false, is_system: false, swipe_id: 0, swipes: ['他立在窗边转过身，唇角噙着若有似无的笑意：“这么晚了，专程来找我？”'], send_date: '2026-11-24T10:00:00Z', mes: '他立在窗边转过身，唇角噙着若有似无的笑意：“这么晚了，专程来找我？”' },
        { is_user: true, is_system: false, swipe_id: 0, swipes: ['我是路过，顺便看看你有没有在撒谎。'], send_date: '2026-11-24T10:01:00Z', mes: '我是路过，顺便看看你有没有在撒谎。' },
      ],
      getCurrentChatId() { return this.chatId; },
      saveMetadata() { window.__ST_META_SAVES__ = (window.__ST_META_SAVES__ || 0) + 1; },
    };
    window.SillyTavern = { getContext: () => window.__ST_CTX__ };
    window.__E2E_LAST_SLASH__ = '';
    window.__E2E_MIDSTREAM_PAINTS__ = 0;
    window.__E2E_STREAMING_DONE__ = false;

    function fillParagraphDom(container, rawText) {
      container.innerHTML = '';
      if (typeof rawText === 'object' && rawText?.html) {
        container.innerHTML = rawText.html;
        return;
      }
      const paras = String(rawText || '').split(/\\n\\n+/);
      paras.forEach(part => {
        const p = document.createElement('p');
        p.style.margin = '0 0 8px';
        const lines = part.split('\\n');
        lines.forEach((line, i) => {
          if (i > 0) p.append(document.createElement('br'));
          p.append(document.createTextNode(line));
        });
        container.append(p);
      });
    }

    window.renderChatDom = function () {
      const chatEl = document.getElementById('chat');
      chatEl.innerHTML = '';
      window.__ST_CTX__.chat.forEach((m, idx) => {
        const div = document.createElement('div');
        div.className = 'mes';
        div.setAttribute('mesid', String(idx));
        div.setAttribute('is_user', String(Boolean(m.is_user)));
        div.setAttribute('is_system', String(Boolean(m.is_system)));
        const txt = document.createElement('div');
        txt.className = 'mes_text';
        fillParagraphDom(txt, m.__html ? { html: m.__html } : m.mes);
        div.append(txt);
        chatEl.append(div);
      });
    };

    window.__simGenerateReply = async function (replyText, type = 'normal') {
      const es = window.__ST_EVENT_SOURCE__;
      const et = window.__ST_EVENT_TYPES__;
      await es.emit(et.GENERATION_STARTED, type, {}, false);
      await es.emit(et.GENERATION_AFTER_COMMANDS, type, {}, false);
      if (type === 'swipe') {
        const last = window.__ST_CTX__.chat.at(-1);
        const newIdx = (last.swipe_id || 0) + 1;
        const now = new Date();
        last.swipe_id = newIdx;
        last.swipes.push(replyText);
        last.mes = replyText;
        last.send_date = now.toISOString();
        last.gen_started = now;
        last.swipe_info = last.swipe_info || [];
        last.swipe_info[newIdx] = { send_date: last.send_date, gen_started: now };
      } else {
        const now = new Date();
        window.__ST_CTX__.chat.push({
          is_user: false, is_system: false, swipe_id: 0, swipes: [replyText],
          send_date: now.toISOString(), gen_started: now,
          swipe_info: [{ send_date: now.toISOString(), gen_started: now }],
          mes: replyText,
        });
      }
      window.renderChatDom();
      await es.emit(et.GENERATION_ENDED);
      await new Promise(r => setTimeout(r, 140));
      await es.emit(et.CHARACTER_MESSAGE_RENDERED);
      await new Promise(r => setTimeout(r, 160));
      window.updateE2EDebug();
    };

    window.__simDeleteLastFloor = async function () {
      if (window.__ST_CTX__.chat.length > 2) {
        window.__ST_CTX__.chat.pop();
        window.renderChatDom();
        await window.__ST_EVENT_SOURCE__.emit(window.__ST_EVENT_TYPES__.MESSAGE_DELETED);
        await new Promise(r => setTimeout(r, 160));
      }
      window.updateE2EDebug();
    };

    function getLedger() {
      const meta = window.__ST_CTX__?.chatMetadata;
      return meta?.sovra_v1 || meta?.prism_universal_v1 || null;
    }

    function getFirstOpenTaskId() {
      const st = getLedger();
      const events = st?.events || [];
      let round = null;
      const done = new Set();
      for (const e of events) {
        if (e.kind === 'draw') { round = e; done.clear(); }
        else if ((e.kind === 'reward' || e.kind === 'manual_reward') && round && e.round === round.id) done.add(Number(e.taskId));
      }
      if (!round) return 1;
      const open = (round.tasks || []).find(t => {
        const id = typeof t === 'object' ? Number(t.id) : Number(t);
        return !done.has(id);
      });
      const target = open ?? round.tasks?.[0];
      return typeof target === 'object' ? Number(target.id) : Number(target || 1);
    }

    function getLatestActiveId(kind) {
      const st = getLedger();
      const events = st?.events || [];
      const active = [];
      for (const e of events) {
        if (kind === 'contract') {
          if (e.kind === 'contract_start') active.push(e.id);
          if (e.kind === 'contract_end') { const i = active.indexOf(e.contractId); if (i >= 0) active.splice(i, 1); }
        } else if (kind === 'rebate') {
          if (e.kind === 'rebate_start') active.push(e.id);
          if (e.kind === 'rebate_end') { const i = active.indexOf(e.rebateId); if (i >= 0) active.splice(i, 1); }
        }
      }
      return active.at(-1) || '';
    }

    window.__e2eActions = {
      async toggleChatTone() {
        const light = document.body.classList.toggle('light-chat');
        document.getElementById('btn-toggle-bg').setAttribute('aria-pressed', String(light));
        await window.__ST_EVENT_SOURCE__.emit(window.__ST_EVENT_TYPES__.MORE_MESSAGES_LOADED);
        await new Promise(r => setTimeout(r, 180));
        window.updateE2EDebug();
      },
      async simTruthAndTask() {
        const tid = getFirstOpenTaskId();
        window.__E2E_LAST_TASK_ID__ = tid;
        const reply =
          '他轻笑一声，修长的手指摩挲着杯沿：“我从不对你说谎。” ' +
          '[PRISM: 嘴角弧度比平时多压了两毫米，典型在憋坏水。] ' +
          '[PRISM: verdict: 谎言；basis: 他刚才宣称从不对你说谎，但前文对今晚行踪刻意隐瞒并回避眼神] ' +
          '【PRISM_TASK：ID:' + tid + '｜status：已完成｜reason：本轮精准识破并反将一军】';
        await window.__simGenerateReply(reply, 'normal');
      },
      async simContractDone() {
        const cid = getLatestActiveId('contract');
        const reply =
          '他原本冷着脸想拒绝，却莫名其妙觉得嗓子发紧，身体比理智快了一步，竟身不由己地替你把事情办妥了，连自己指尖都微微一顿。 ' +
          '[PRISM: 啧，这口嫌体正直的劲儿，系统发力太明显了。] ' +
          (cid ? '【PRISM_CONTRACT：ID:' + cid + '｜status：已完成｜evidence：莫名身不由己完成了契约要求】' : '');
        await window.__simGenerateReply(reply, 'normal');
      },
      async simFloor() {
        const reply =
          '夜风从落地窗吹进来，他眸色渐沉，目光牢牢锁在你身上。 ' +
          '[PRISM: 这眼神不对劲，宿主稳住气场。]';
        await window.__simGenerateReply(reply, 'normal');
      },
      async simSwipe() {
        const reply =
          '他换了个更耐人寻味的姿态，低声反问：“你真以为我看不出你在打什么主意？” ' +
          '[PRISM: 重生成版本，楼层倒计时不应该被重复扣除。]';
        await window.__simGenerateReply(reply, 'swipe');
      },
      async simDelete() {
        await window.__simDeleteLastFloor();
      },
      async simPluginEdit() {
        const last = window.__ST_CTX__.chat.at(-1);
        if (!last || last.is_user) return;
        const wrapped = '<recorder_output><recorder_body>' + last.mes + '\\n<image>https://img.test/pic.png</image></recorder_body><PHONE>来电提醒</PHONE></recorder_output>';
        last.mes = wrapped;
        if (Array.isArray(last.swipes)) last.swipes[last.swipe_id || 0] = wrapped;
        window.renderChatDom();
        await window.__ST_EVENT_SOURCE__.emit(window.__ST_EVENT_TYPES__.MESSAGE_UPDATED);
        await new Promise(r => setTimeout(r, 220));
        window.updateE2EDebug();
      },
      async simHideToggle() {
        const chat = window.__ST_CTX__.chat;
        const index = chat.findLastIndex(message => !message.is_user);
        const last = chat[index];
        if (!last) return;
        last.is_system = !last.is_system;
        document.querySelector('#chat .mes[mesid="' + index + '"]')?.setAttribute('is_system', String(last.is_system));
        await window.__ST_EVENT_SOURCE__.emit(window.__ST_EVENT_TYPES__.MESSAGE_UPDATED);
        await new Promise(r => setTimeout(r, 220));
        window.updateE2EDebug();
      },
      async simRebateDone() {
        const rid = getLatestActiveId('rebate');
        const reply =
          '刷卡机清脆一声响，全场瞬间鸦雀无声，他也难得怔住半秒，眸底翻起惊艳与复杂的情绪。 ' +
          '[PRISM: 姐就是女王，这波挥霍排面拉满！] ' +
          (rid ? '【PRISM_REBATE：ID:' + rid + '｜status：已完成｜reaction：全场震惊且对方目光彻底失焦在你身上】' : '');
        await window.__simGenerateReply(reply, 'normal');
      },
      async simDanmakuTwo() {
        const reply =
          '他垂眸替你挡开迎面的风，动作自然得像是演练过千百遍。 ' +
          '[PRISM_DM: 救命，身体记忆比脑子快，耳朵啪一下就飞机耳了！] ' +
          '[PRISM_DM: 只有2条时保持静态可爱气泡不滚屏~]';
        await window.__simGenerateReply(reply, 'normal');
      },
      async simDanmakuTwoPara() {
        const reply =
          '他垂眸替你挡开迎面的风，动作自然得像是演练过千百遍。\\n\\n' +
          '[PRISM_DM: 独立段落静态弹幕一]\\n' +
          '[PRISM_DM: 独立段落静态弹幕二]';
        await window.__simGenerateReply(reply, 'normal');
      },
      async simDanmakuMarkdownList() {
        const rawText =
          '他微微一怔，耳尖悄悄泛红。\\n\\n' +
          '- [PRISM_DM: 他耳朵红了！]\\n- [PRISM_DM: 别装镇定了！]\\n- [PRISM_DM: 嘴角都压不住了！]\\n- [PRISM_DM: 镜头拉近快截图！]\\n- [PRISM_DM: 嗑疯了救命！]\\n\\n' +
          '1、[PRISM_DM: 无空格顿号一]\\n2、[PRISM_DM: 无空格顿号二]\\n①[PRISM_DM: 圆圈序号三]';
        const html =
          '<p>他微微一怔，耳尖悄悄泛红。</p>' +
          '<ul>' +
          '<li><p>[PRISM_DM: 他耳朵红了！]</p></li>' +
          '<li>[PRISM_DM: 别装镇定了！]</li>' +
          '<li>[PRISM_DM: 嘴角都压不住了！]</li>' +
          '<li>[PRISM_DM: 镜头拉近快截图！]</li>' +
          '<li>[PRISM_DM: 嗑疯了救命！]</li>' +
          '</ul>' +
          '<p>1、[PRISM_DM: 无空格顿号一]<br>2、[PRISM_DM: 无空格顿号二]<br>①[PRISM_DM: 圆圈序号三]</p>';
        const es = window.__ST_EVENT_SOURCE__;
        const et = window.__ST_EVENT_TYPES__;
        await es.emit(et.GENERATION_STARTED, 'normal', {}, false);
        await es.emit(et.GENERATION_AFTER_COMMANDS, 'normal', {}, false);
        const now = new Date();
        window.__ST_CTX__.chat.push({
          is_user: false, is_system: false, swipe_id: 0, swipes: [rawText],
          send_date: now.toISOString(), gen_started: now,
          swipe_info: [{ send_date: now.toISOString(), gen_started: now }],
          mes: rawText,
          __html: html,
        });
        window.renderChatDom();
        await es.emit(et.GENERATION_ENDED);
        await new Promise(r => setTimeout(r, 140));
        await es.emit(et.CHARACTER_MESSAGE_RENDERED);
        await new Promise(r => setTimeout(r, 160));
        window.updateE2EDebug();
      },
      async simDanmakuFourthwall() {
        const reply = [
          '他伸手替你扶住快要滑落的伞，耳尖却忽然红了一下。\\n- [PRISM_DM: 他耳朵红了！]',
          '[PRISM: moment: 雨伞倾斜时弹幕起哄；reaction: 他耳热，若无其事把伞扶正。]\\n• [PRISM_DM: 怎么还往这边看了一眼？]',
          '石路上有自行车碾过积水。他往街口让了半步。\\n1. [PRISM_DM: 退半步就以为我们没看见吗？]',
          '绿灯亮起来，他松开伞柄，又在你走出半步时重新扶住。\\n· [PRISM_DM: 手可一直没舍得收回去。]',
          '你回过头，他正低头理袖口，像是什么都没发生过。\\n* [PRISM_DM: 演得挺像，除了耳朵。]',
        ].join('\\n\\n');
        await window.__simGenerateReply(reply, 'normal');
      },
      async simDanmakuRainSamePara() {
        // 复现 8 条 [SOVRA_DM:] 与 [SOVRA: focus:...；verdict:...] 仅用单换行相连、同属一个 <p> 含 8 个 <br> 的场景
        const reply =
          '之前你打客服电话排了二十分钟人工坐席，而现在连分行总监都亲自发来语音道歉。\\n\\n' +
          '[SOVRA_DM: 卧槽真就三分钟不到啊！！]\\n' +
          '[SOVRA_DM: 她直接吓得整个人愣在原地哈哈哈]\\n' +
          '[SOVRA_DM: 这就是钞能力吗，分行总监直接滑跪道歉]\\n' +
          '[SOVRA_DM: 他低声念她名字那一下苏死谁了]\\n' +
          '[SOVRA_DM: 我以为你是普通高管，结果你是背后大老板？]\\n' +
          '[SOVRA_DM: 刚才介绍的那个穿蓝西装的经理直接被秒成渣渣]\\n' +
          '[SOVRA_DM: 救命他看她时的眼神好暗啊]\\n' +
          '[SOVRA_DM: 嘴上说不用麻烦，人家直接给你干成永久VIP白名单了]\\n' +
          '[SOVRA: focus: 低音炮念出名字与两分钟让分行总监滑跪的压迫感；verdict: 什么蓝西装相亲对象，在真正顶级权贵面前连提鞋都不配！]\\n\\n' +
          '你握着方向盘的手指紧了紧，趁着前方红灯亮起，转过头看向副驾驶上的男人。';
        await window.__simGenerateReply(reply, 'normal');
      },
      async simDanmakuPreWrap() {
        // 复现 white-space: pre-wrap 容器内纯 \\n（无 <br>）与 <br>\\n 混排场景
        const rawText =
          '窗外暮色沉沉，他指尖轻叩桌面。\\n\\n' +
          '[PRISM_DM: 气场拉满了救命]\\n' +
          '[PRISM_DM: 这哥眼神根本没离开过你]\\n' +
          '[PRISM_DM: 嘴上冷淡实际醋得要命]\\n' +
          '[PRISM_DM: 观众席先尖叫为敬！]\\n' +
          '[PRISM: focus: 他指尖轻叩桌面的压迫感；verdict: 全场都看穿他心口不一了]\\n\\n' +
          '空气安静了一瞬。';
        const html =
          '<p>窗外暮色沉沉，他指尖轻叩桌面。</p>' +
          '<div class="e2e-prewrap-box" style="white-space:pre-wrap">' +
          '[PRISM_DM: 气场拉满了救命]\\n' +
          '[PRISM_DM: 这哥眼神根本没离开过你]\\n' +
          '[PRISM_DM: 嘴上冷淡实际醋得要命]\\n' +
          '[PRISM_DM: 观众席先尖叫为敬！]\\n' +
          '[PRISM: focus: 他指尖轻叩桌面的压迫感；verdict: 全场都看穿他心口不一了]' +
          '</div>' +
          '<p>空气安静了一瞬。</p>';
        const es = window.__ST_EVENT_SOURCE__;
        const et = window.__ST_EVENT_TYPES__;
        await es.emit(et.GENERATION_STARTED, 'normal', {}, false);
        await es.emit(et.GENERATION_AFTER_COMMANDS, 'normal', {}, false);
        const now = new Date();
        window.__ST_CTX__.chat.push({
          is_user: false, is_system: false, swipe_id: 0, swipes: [rawText],
          send_date: now.toISOString(), gen_started: now,
          swipe_info: [{ send_date: now.toISOString(), gen_started: now }],
          mes: rawText,
          __html: html,
        });
        window.renderChatDom();
        await es.emit(et.GENERATION_ENDED);
        await new Promise(r => setTimeout(r, 140));
        await es.emit(et.CHARACTER_MESSAGE_RENDERED);
        await new Promise(r => setTimeout(r, 160));
        window.updateE2EDebug();
      },
      async simDanmaku() {
        // 3 处弹幕，分别测试：短文(<2000字)->1处、中文(2800字)->2处、长文(4600字)->3处
        const reply =
          '海莉的话音忽然卡住了，冷冽雪松的气息无声漫过伞沿。\\n\\n' +
          '[PRISM_DM: 救命，身体记忆比脑子快，耳朵啪一下就飞机耳了！]\\n' +
          '[PRISM_DM: 啊啊啊顶级Alpha信息素压迫感拉满]\\n' +
          '[PRISM_DM: 海莉表情一秒切警报模式笑死我了]\\n' +
          '[PRISM_DM: 前方高能预警！！快截屏]\\n' +
          '[PRISM_DM: 完了完了修罗场正主空降现场]\\n\\n' +
          '“Talia。” 低沉、缓慢、带着纯正英式咬字的男声从你头顶上方落下来。\\n\\n' +
          '[PRISM_DM: 这声Talia直接把我天灵盖叫飞了]\\n' +
          '[PRISM_DM: 尾音又轻又烫他绝对是故意的！！]\\n' +
          '[PRISM_DM: 嘴上礼貌克制心里早就醋翻天了吧]\\n' +
          '[PRISM_DM: 护短闺蜜团火速集合，稳住别慌]\\n' +
          '【PRISM_DM：第二处弹幕簇】\\n\\n' +
          '你整个人僵在原地，握着透明雨伞伞柄的指节瞬间用力到泛白。';
        await window.__simGenerateReply(reply, 'normal');
      },
      async simDanmakuTier(tier) {
        const unit = '雨丝顺着伦敦老街的煤气灯斜斜落下，雪松与冷雾在空气里悄然蔓延。'; // 30字
        const repeats = tier === 'long' ? 52 : tier === 'mid' ? 32 : 10; // x3段 = 4680 / 2880 / 900 字
        const p1 = unit.repeat(repeats);
        const p2 = unit.repeat(repeats);
        const p3 = unit.repeat(repeats);
        const reply =
          p1 + '\\n\\n' +
          '[PRISM_DM: 第一处弹幕A][PRISM_DM: 第一处弹幕B][PRISM_DM: 第一处弹幕C][PRISM_DM: 第一处弹幕D][PRISM_DM: 第一处弹幕E]\\n\\n' +
          p2 + '\\n\\n' +
          '[PRISM_DM: 第二处高能A][PRISM_DM: 第二处高能B][PRISM_DM: 第二处高能C][PRISM_DM: 第二处高能D][PRISM_DM: 第二处高能E][PRISM_DM: 第二处高能F]\\n\\n' +
          p3 + '\\n\\n' +
          '[PRISM_DM: 第三处收尾A][PRISM_DM: 第三处收尾B][PRISM_DM: 第三处收尾C][PRISM_DM: 第三处收尾D][PRISM_DM: 第三处收尾E]';
        await window.__simGenerateReply(reply, 'normal');
      },
      async simStreamInProseDanmaku() {
        const es = window.__ST_EVENT_SOURCE__;
        const et = window.__ST_EVENT_TYPES__;
        const stopBtn = document.getElementById('mes_stop');
        window.__E2E_MIDSTREAM_PAINTS__ = 0;
        window.__E2E_STREAMING_DONE__ = false;

        const chunks = [
          '海莉的话音忽然卡住了，冷冽雪松的气息无声漫过伞沿。\\n\\n',
          '[PRISM_DM: 救命，身体记忆比脑子快，耳朵啪一下就飞机耳了！]\\n',
          '[PRISM_DM: 啊啊啊顶级Alpha信息素压迫感拉满]\\n',
          '[PRISM_DM: 海莉表情一秒切警报模式笑死我了]\\n',
          '[PRISM_DM: 前方高能预警！！快截屏]\\n',
          '[PRISM_DM: 完了完了修罗场正主空降现场]\\n\\n',
          '“Talia。” 低沉、缓慢、带着纯正英式咬字的男声从你头顶上方落下来。\\n\\n',
          '[PRISM_DM: 这声Talia直接把我天灵盖叫飞了]\\n[PRISM_DM: 尾音又轻又烫他绝对是故意的！！]\\n',
          '[PRISM_DM: 嘴上礼貌克制心里早就醋翻天了吧]\\n[PRISM_DM: 护短闺蜜团火速集合，稳住别慌]\\n【PRISM_DM：第二处文中就地弹幕窗也丝滑登场】\\n\\n',
          '你整个人僵在原地，握着透明雨伞伞柄的指节瞬间用力到泛白。',
        ];

        window.__ST_CTX__.streamingProcessor = { isFinished: false, isStopped: false };
        if (stopBtn) stopBtn.style.display = 'inline-block';
        await es.emit(et.GENERATION_STARTED, 'normal', {}, false);
        await es.emit(et.GENERATION_AFTER_COMMANDS, 'normal', {}, false);

        const msgObj = {
          is_user: false, is_system: false, swipe_id: 0, swipes: [''],
          send_date: new Date().toISOString(), mes: '',
        };
        window.__ST_CTX__.chat.push(msgObj);
        const mesIdx = window.__ST_CTX__.chat.length - 1;
        const chatEl = document.getElementById('chat');
        const div = document.createElement('div');
        div.className = 'mes';
        div.setAttribute('mesid', String(mesIdx));
        div.setAttribute('is_user', 'false');
        const txt = document.createElement('div');
        txt.className = 'mes_text';
        div.append(txt);
        chatEl.append(div);

        let acc = '';
        for (const ch of chunks) {
          acc += ch;
          msgObj.mes = acc;
          msgObj.swipes[0] = acc;
          fillParagraphDom(txt, acc);
          await new Promise(r => setTimeout(r, 110));
          // 流式输出期间绝不应提前渲染出弹幕窗或内联气泡
          if (txt.querySelector('.prism-u-dm-stage, .prism-u-dm, .prism-u-inline')) {
            window.__E2E_MIDSTREAM_PAINTS__++;
          }
          window.updateE2EDebug();
        }

        window.__ST_CTX__.streamingProcessor = { isFinished: true, isStopped: false };
        if (stopBtn) stopBtn.style.display = 'none';
        await es.emit(et.GENERATION_ENDED);
        await new Promise(r => setTimeout(r, 180));
        await es.emit(et.CHARACTER_MESSAGE_RENDERED);
        await new Promise(r => setTimeout(r, 240));
        window.__E2E_STREAMING_DONE__ = true;
        window.updateE2EDebug();
      },
      async seedLongChat() {
        for (let i = 0; i < 40; i++) {
          const isUser = i % 2 === 1;
          const text = isUser
            ? '第 ' + (i + 1) + ' 轮对话：试探一下他的反应。'
            : i % 8 === 0
            ? '第 ' + (i + 1) + ' 轮剧情段落：灯光映在他眼底，空气微妙升温。\\n\\n' +
              '[PRISM_DM: 历史高能弹幕A' + i + ']\\n[PRISM_DM: 历史高能弹幕B' + i + ']\\n[PRISM_DM: 历史高能弹幕C' + i + ']\\n[PRISM_DM: 历史高能弹幕D' + i + ']\\n[PRISM_DM: 历史高能弹幕E' + i + ']\\n\\n他没有移开视线。'
            : '第 ' + (i + 1) + ' 轮普通剧情回复，不含任何系统标记，用于测试大长聊增量跳过性能。';
          window.__ST_CTX__.chat.push({
            is_user: isUser, is_system: false, swipe_id: 0, swipes: [text],
            send_date: new Date(Date.now() + i * 1000).toISOString(), mes: text,
          });
        }
        window.renderChatDom();
        await window.__ST_EVENT_SOURCE__.emit(window.__ST_EVENT_TYPES__.MORE_MESSAGES_LOADED);
        await new Promise(r => setTimeout(r, 260));
        const chatEl = document.getElementById('chat');
        chatEl.scrollTop = chatEl.scrollHeight;
        window.scrollTo(0, document.body.scrollHeight);
        await new Promise(r => setTimeout(r, 200));
        window.updateE2EDebug();
      },
      testSlash(command = '') {
        const cmd = window.__ST_SLASH_CMDS__?.sovra || window.__ST_SLASH_CMDS__?.prism;
        window.__E2E_LAST_SLASH__ = cmd ? String(cmd.callback({}, command) ?? '(empty)') : '(no-cmd)';
        window.updateE2EDebug();
        return window.__E2E_LAST_SLASH__;
      },
    };

    window.updateE2EDebug = function () {
      const box = document.getElementById('e2e-debug');
      if (!box) return;
      const settings = window.__ST_EXT_SETTINGS__?.sovra_v1 || window.__ST_EXT_SETTINGS__?.prism_universal_v1 || {};
      const host = document.getElementById('prism-universal-host');
      const panel = host?.shadowRoot?.getElementById('panel');
      const r = panel && !panel.hidden ? panel.getBoundingClientRect() : null;
      const lastPrompt = window.__ST_LAST_NONEMPTY_PROMPT__ || '';
      const dmNodes = [...document.querySelectorAll('#chat .prism-u-dm')];
      const visibleDmCount = dmNodes.filter(el => window.getComputedStyle(el).display !== 'none').length;
      const stageEls = [...document.querySelectorAll('#chat .prism-u-dm-stage')];
      const visibleStageCount = stageEls.filter(el => window.getComputedStyle(el).display !== 'none').length;
      const firstStage = stageEls.at(-1) || null;
      const firstTrack = firstStage?.querySelector('.prism-u-dm-track') || null;
      const firstTrackStyle = firstTrack ? window.getComputedStyle(firstTrack) : null;
      const lastMesText = [...document.querySelectorAll('#chat .mes[is_user="false"] .mes_text')].at(-1);
      const lastMesStage = lastMesText?.querySelector('.prism-u-dm-stage') || null;
      const lastMesPrevPara = lastMesText ? lastMesText.querySelector('p') : null;
      const lastMesInline = lastMesText?.querySelector('.prism-u-inline') || null;
      const stageTopGapPx =
        lastMesStage && lastMesPrevPara && lastMesPrevPara !== lastMesStage.parentElement
          ? Math.round(lastMesStage.getBoundingClientRect().top - lastMesPrevPara.getBoundingClientRect().bottom)
          : null;
      const stageToCardGapPx =
        lastMesStage && lastMesInline
          ? Math.round(lastMesInline.getBoundingClientRect().top - lastMesStage.getBoundingClientRect().bottom)
          : null;
      const visibleBrInLastMes = lastMesText
        ? [...lastMesText.querySelectorAll('br')].filter(br => window.getComputedStyle(br).display !== 'none').length
        : 0;
      const hiddenBrInLastMes = lastMesText
        ? lastMesText.querySelectorAll('br.prism-u-empty-dm-p').length
        : 0;
      const lastMesChildOrder = lastMesText
        ? [...lastMesText.children]
            .filter(el => window.getComputedStyle(el).display !== 'none')
            .map(el =>
              el.classList.contains('prism-u-dm-stage')
                ? 'STAGE:' + el.dataset.dmCount
                : el.tagName + ':' + el.textContent.trim().slice(0, 10)
            )
        : [];
      const st = getLedger();
      const events = st?.events || [];
      const payload = {
        viewport: window.innerWidth + 'x' + window.innerHeight,
        chatTone: document.body.classList.contains('light-chat') ? 'light' : 'dark',
        panelLayout: panel?.dataset?.layout || 'none',
        landscapePhone: panel?.dataset?.landscapePhone || 'false',
        panelRect: r ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null,
        savedPanelSize: settings.panelSize || null,
        extEnabled: settings.extensionEnabled,
        showFab: settings.showFloatingFab,
        mode: st?.mode || settings.defaultMode,
        chatCount: window.__ST_CTX__.chat.length,
        eventCount: events.length,
        lastNotice: st?.lastNotice || '',
        lastTaskTargetId: window.__E2E_LAST_TASK_ID__ || null,
        promptWriteCount: window.__ST_PROMPT_WRITE_COUNT__ || 0,
        promptHasAutoVerify: lastPrompt.includes('Task_Auto_Verification'),
        promptHasSystemForce: lastPrompt.includes('身不由己'),
        promptHasContractTag: lastPrompt.includes('SOVRA_CONTRACT'),
        inlineCount: document.querySelectorAll('#chat .prism-u-inline').length,
        inlineResultCount: document.querySelectorAll('#chat .prism-u-inline.prism-u-result').length,
        fourthwallCardCount: [...document.querySelectorAll('#chat .prism-u-inline.prism-u-result')].filter(el => el.textContent.includes('◈ SOVRA · 次元震颤')).length,
        dmCount: dmNodes.length,
        visibleDmCount,
        dmStageCount: stageEls.length,
        visibleStageCount,
        offscreenStageCount: stageEls.filter(el => el.classList.contains('is-offscreen')).length,
        pendingStageCount: stageEls.filter(el => el.classList.contains('is-pending')).length,
        dmTrackCount: firstStage ? firstStage.querySelectorAll('.prism-u-dm-track').length : 0,
        dmTrackAnim: firstTrackStyle ? {
          name: firstTrackStyle.animationName,
          timing: firstTrackStyle.animationTimingFunction,
          iter: firstTrackStyle.animationIterationCount,
          playState: firstTrackStyle.animationPlayState,
          dur: firstTrackStyle.animationDuration,
        } : null,
        dmStagePaused: Boolean(firstStage?.classList.contains('is-paused')),
        dmStageListMode: Boolean(firstStage?.classList.contains('is-list')),
        midStreamPaints: window.__E2E_MIDSTREAM_PAINTS__,
        streamingDone: window.__E2E_STREAMING_DONE__,
        stageTopGapPx,
        stageToCardGapPx,
        visibleBrInLastMes,
        hiddenBrInLastMes,
        lastMesChildOrder,
        ledgerFooters: [...document.querySelectorAll('#chat .prism-u-ledger-footer')].map(el => ({
          mesid: el.closest('.mes')?.getAttribute('mesid'),
          theme: el.dataset.theme,
          tone: el.dataset.tone,
          text: el.textContent.replace(/\\s+/g, ' ').trim(),
        })),
        hiddenTagCount: document.querySelectorAll('#chat .prism-u-hidden-tag').length,
        prismJobs: window.__E2E_PRISM_JOBS__(),
        lastSlash: window.__E2E_LAST_SLASH__,
        errors: window.__E2E_ERRORS__,
      };
      box.textContent = JSON.stringify(payload, null, 2);
    };
    setInterval(() => window.updateE2EDebug(), 300);
  </script>
</head>
<body>
  <div class="st-topbar">
    <strong>ST E2E Harness</strong>
    <button id="btn-toggle-bg" aria-pressed="false" onclick="window.__e2eActions.toggleChatTone()">深/浅聊天背景</button>
    <button id="btn-reset-all" onclick="localStorage.clear(); location.reload();">重置首次使用</button>
    <button id="btn-sim-truth-task" onclick="window.__e2eActions.simTruthAndTask()">模拟:实话+全角任务</button>
    <button id="btn-sim-contract-done" onclick="window.__e2eActions.simContractDone()">模拟:命令完成</button>
    <button id="btn-sim-floor" onclick="window.__e2eActions.simFloor()">模拟:推进1楼</button>
    <button id="btn-sim-swipe" onclick="window.__e2eActions.simSwipe()">模拟:Swipe重生成</button>
    <button id="btn-sim-delete" onclick="window.__e2eActions.simDelete()">模拟:删最后1楼</button>
    <button id="btn-sim-plugin-edit" onclick="window.__e2eActions.simPluginEdit()">模拟:第三方插件改写正文</button>
    <button id="btn-sim-hide-toggle" onclick="window.__e2eActions.simHideToggle()">模拟:隐藏/恢复最新角色楼</button>
    <button id="btn-sim-rebate-done" onclick="window.__e2eActions.simRebateDone()">模拟:返利完成</button>
    <button id="btn-sim-danmaku-2" onclick="window.__e2eActions.simDanmakuTwo()">模拟:2条静态弹幕</button>
    <button id="btn-sim-danmaku-2-para" onclick="window.__e2eActions.simDanmakuTwoPara()">模拟:独立段2条静态弹幕</button>
    <button id="btn-sim-danmaku-md" onclick="window.__e2eActions.simDanmakuMarkdownList()">模拟:Markdown列表+无空格序号弹幕</button>
    <button id="btn-sim-danmaku" onclick="window.__e2eActions.simDanmaku()">模拟:短文弹幕</button>
    <button id="btn-sim-dm-rain-same-p" onclick="window.__e2eActions.simDanmakuRainSamePara()">模拟:8条弹幕+卡片同段(复现空行)</button>
    <button id="btn-sim-dm-prewrap" onclick="window.__e2eActions.simDanmakuPreWrap()">模拟:PreWrap纯换行弹幕</button>
    <button id="btn-sim-dm-fourthwall" onclick="window.__e2eActions.simDanmakuFourthwall()">模拟:次元震颤＋散落弹幕＋夹入卡片</button>
    <button id="btn-sim-dm-short" onclick="window.__e2eActions.simDanmakuTier('short')">模拟:900字弹幕(限1处)</button>
    <button id="btn-sim-dm-mid" onclick="window.__e2eActions.simDanmakuTier('mid')">模拟:2880字弹幕(限2处)</button>
    <button id="btn-sim-dm-long" onclick="window.__e2eActions.simDanmakuTier('long')">模拟:4680字弹幕(限3处)</button>
    <button id="btn-sim-stream-dm" onclick="window.__e2eActions.simStreamInProseDanmaku()">模拟:流式+文中2处弹幕</button>
    <button id="btn-seed-long-chat" onclick="window.__e2eActions.seedLongChat()">注入:40楼长聊压测</button>
    <button id="mes_stop" style="display:none;background:#a33;color:#fff;">停止生成</button>
    <button id="btn-test-slash" onclick="window.__e2eActions.testSlash()">测试:/sovra</button>
  </div>
  <div class="st-layout">
    <div id="chat"></div>
    <aside class="st-sidebar">
      <div>
        <div style="font-size:12px;opacity:0.7;margin-bottom:6px;">魔法棒菜单 (#extensionsMenu)</div>
        <div id="extensionsMenu"></div>
      </div>
      <div>
        <div style="font-size:12px;opacity:0.7;margin-bottom:6px;">扩展设置抽屉 (#extensions_settings2)</div>
        <div id="extensions_settings2"></div>
      </div>
      <div>
        <div style="font-size:12px;opacity:0.7;margin-bottom:6px;">E2E 实时遥测 (#e2e-debug)</div>
        <pre id="e2e-debug">{}</pre>
      </div>
    </aside>
  </div>
  <script>window.renderChatDom();</script>
  <script type="module" src="/scripts/extensions/third-party/st-prism-universal/index.js?v=2.9.0"></script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = url.pathname;
  if (p === '/' || p === '/index.html') {
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
    res.end(INDEX_HTML);
    return;
  }
  if (p === '/script.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
    res.end(ST_SCRIPT_STUB);
    return;
  }
  if (p === '/scripts/extensions.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
    res.end(ST_EXT_STUB);
    return;
  }
  if (p === '/scripts/slash-commands/SlashCommandParser.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
    res.end(ST_SLASH_PARSER_STUB);
    return;
  }
  if (p === '/scripts/slash-commands/SlashCommand.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
    res.end(ST_SLASH_CMD_STUB);
    return;
  }
  if (p === '/scripts/slash-commands/SlashCommandArgument.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
    res.end(ST_SLASH_ARG_STUB);
    return;
  }
  const prefix = '/scripts/extensions/third-party/st-prism-universal/';
  if (p.startsWith(prefix)) {
    const rel = p.slice(prefix.length);
    const full = path.resolve(PROJ_ROOT, rel);
    if (!full.startsWith(PROJ_ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(full).pipe(res);
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`E2E_HARNESS_READY http://127.0.0.1:${PORT}`);
});
