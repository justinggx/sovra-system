import test from 'node:test';
import assert from 'node:assert/strict';

import {
  activateMask,
  armSkill,
  classifyMessageRole,
  cleanBody,
  completeTaskManual,
  countAssistantFloorsSince,
  danmakuTags,
  derive,
  dismissBlindboxManual,
  dismissMaskManual,
  draw,
  drawBlindboxBuff,
  extendMask,
  groupDanmakuStages,
  issueContract,
  makeAttempt,
  newState,
  prismTags,
  reconcile,
  replyFor,
  rerollBlindboxBuff,
  resolveContractManual,
  resolveRebateManual,
  rewindForGeneration,
  settle,
  startRebate,
  summarizeFloorDeltas,
  parseFields,
  countPureProseWords,
  recommendDanmakuClusters,
} from '../src/core.js';
import { buildRuntimePrompt, CONTRACT_EXAMPLES, getFieldLabel, getMode, getSkillById, MASK_TEMPLATES, MODES, REBATE_EXAMPLES } from '../src/modes.js';
import {
  BUILTIN_PERSONAS,
  TASK_PACKS,
  createDefaultSettings,
  exportUserConfig,
  getActiveTaskPool,
  importUserConfig,
  normalizeSettings,
} from '../src/presets.js';
import { completionTags, contractCompletionTags, rebateCompletionTags } from '../src/core.js';

function msg(id, role, text, swipe = 0, stamp = `t${id}`) {
  return { id, role, text, swipe, stamp };
}

test('cleanBody ignores think blocks, gspdata, code fences, and custom excluded tags', () => {
  const raw = [
    '<think>[PRISM: verdict: 谎言；basis: 思考块内不应解析]</think>',
    '<gspdata>[PRISM_TASK: 1 | status: complete | reason: 状态栏内不应解析]</gspdata>',
    '```\n[PRISM_DM: 代码块内不应解析]\n```',
    '正文开始。[PRISM: 他又在装无辜。]',
  ].join('\n');
  const cleaned = cleanBody(raw);
  assert.doesNotMatch(cleaned, /思考块内不应解析/);
  assert.doesNotMatch(cleaned, /状态栏内不应解析/);
  assert.doesNotMatch(cleaned, /代码块内不应解析/);
  assert.match(cleaned, /\[PRISM: 他又在装无辜。\]/);
});

test('truth mode: skill authorization, settlement, and task completion work accurately', () => {
  const settings = createDefaultSettings();
  const state = newState({ ...settings, autoEnableNewChat: true, defaultMode: 'truth' });
  const history = [msg(0, 'assistant', '开场白'), msg(1, 'user', '你刚才去哪了？')];
  draw(state, history, settings, () => 0.1);

  armSkill(state, 'detect', history, settings);
  assert.equal(derive(state, settings, history).available, 70);

  const attempt = makeAttempt(state, history, 'normal', settings);
  const prompt = buildRuntimePrompt({ state, view: derive(state, settings, history), attempt, settings });
  assert.match(prompt, /\[SOVRA_SKILL: detect\]/);
  assert.match(prompt, /mode: truth/);

  const firstTask = derive(state, settings, history).tasks[0];
  const replyText = `他笑了笑：“一直在书房。”\n[PRISM: verdict: 谎言；basis: 他刚从外头淋雨回来，袖口还湿着]\n[PRISM_TASK: ${firstTask.id} | status: complete | reason: 本轮已达成]`;
  const afterHistory = [...history, msg(2, 'assistant', replyText)];
  const reply = replyFor(attempt, afterHistory);
  assert.ok(reply);

  const res = settle(state, attempt, reply, afterHistory, settings);
  assert.equal(res.charged, true);
  assert.equal(res.awards.length, 1);

  const view = derive(state, settings, afterHistory);
  assert.equal(view.points, 100 - 30 + firstTask.points);
  assert.equal(state.pending, null);
  assert.equal(view.results.length, 1);
  assert.equal(view.results[0].fields.verdict, '谎言');
});

test('butterfly mode: cost multiplier & malformed output releases reserved points without charging', () => {
  const settings = normalizeSettings({ ...createDefaultSettings(), costMultiplier: 0.5, defaultMode: 'butterfly', autoEnableNewChat: true });
  const state = newState(settings);
  const history = [msg(0, 'assistant', '开场'), msg(1, 'user', '气氛僵住了')];
  draw(state, history, settings);

  armSkill(state, 'catalyst', history, settings);
  // catalyst base cost 25 * 0.5 = 13 (rounded)
  assert.equal(state.pending.cost, 13);

  const attempt = makeAttempt(state, history, 'normal', settings);
  // 缺少 effect 字段，格式不合格 -> 不扣分
  const afterHistory = [...history, msg(2, 'assistant', '外头忽然下起雨。[PRISM: event: 突降暴雨]')];
  const res = settle(state, attempt, afterHistory[2], afterHistory, settings);
  assert.equal(res.charged, false);
  assert.equal(derive(state, settings, afterHistory).points, 100);
  assert.equal(state.pending, null);
});

test('contract mode: issue, cancel-with-refund before turn, swipe-safe countdown, and AI completion settlement', () => {
  const settings = createDefaultSettings();
  const state = newState({ ...settings, autoEnableNewChat: true, defaultMode: 'contract' });
  const h0 = [msg(0, 'assistant', '开场'), msg(1, 'user', '准备下任务')];
  draw(state, h0, settings);

  // 先发布再立即撤回 -> 未经新回复全额退款
  const cid1 = issueContract(state, { text: '替我倒杯茶', tier: 'light', duration: 2 }, h0, settings);
  assert.equal(derive(state, settings, h0).points, 70);
  resolveContractManual(state, cid1, 'cancelled', h0, settings);
  assert.equal(derive(state, settings, h0).points, 100);
  assert.equal(derive(state, settings, h0).activeContract, null);

  // 正式发布中度契约（60P，限期 2 楼）
  const cid2 = issueContract(state, { text: '当面承认吃醋', tier: 'medium', duration: 2 }, h0, settings);
  assert.equal(derive(state, settings, h0).points, 40);
  assert.equal(derive(state, settings, h0).activeContract.remaining, 2);

  // 第 1 楼未完成
  const attempt1 = makeAttempt(state, h0, 'normal', settings);
  const h1 = [...h0, msg(2, 'assistant', '他耳根发红，却别开脸没说话。', 0)];
  settle(state, attempt1, h1[2], h1, settings);
  assert.equal(derive(state, settings, h1).activeContract.remaining, 1);

  // 对第 1 楼执行 Swipe -> 楼层不重复扣减，依然剩余 1 楼
  const h1Swiped = [...h0, msg(2, 'assistant', '他沉默良久，手指收紧。', 1)];
  assert.equal(countAssistantFloorsSince(derive(state, settings, h1Swiped).activeContract.anchor, h1Swiped), 1);
  assert.equal(derive(state, settings, h1Swiped).activeContract.remaining, 1);

  // 第 2 楼完成契约
  const h2User = [...h1Swiped, msg(3, 'user', '说不说？')];
  const attempt2 = makeAttempt(state, h2User, 'normal', settings);
  const h2 = [...h2User, msg(4, 'assistant', `他低声道：“是，我吃醋了。”\n[PRISM_CONTRACT: ${cid2} | status: complete | evidence: 当面承认吃醋]`)];
  const res2 = settle(state, attempt2, h2[4], h2, settings);
  assert.equal(res2.contractCompleted, true);
  assert.equal(derive(state, settings, h2).activeContract, null);
  assert.equal(derive(state, settings, h2).contracts.find(c => c.id === cid2).status, 'completed');
});

test('persona mask mode: accurate floor countdown, swipe immunity, delete rollback, extend & reveal', () => {
  const settings = createDefaultSettings();
  const state = newState({ ...settings, autoEnableNewChat: true, defaultMode: 'persona', initialPoints: 200 });
  const h0 = [msg(0, 'assistant', '开场'), msg(1, 'user', '我要换装入场')];
  draw(state, h0, settings);

  activateMask(state, { name: '隐世幕后大佬', aura: '气场全开', disguise: '黑金面具', durationId: 'mask_short' }, h0, settings);
  let v = derive(state, settings, h0);
  assert.equal(v.points, 160);
  assert.equal(v.activeMask.remaining, 3);

  // 经过 1 楼 AI 回复 -> 剩余 2
  const h1 = [...h0, msg(2, 'assistant', '众人纷纷让路。', 0)];
  assert.equal(derive(state, settings, h1).activeMask.remaining, 2);

  // Swipe 同一楼 -> 依然剩余 2
  const h1Swipe = [...h0, msg(2, 'assistant', '他眯起眼打量这位神秘来客。', 2)];
  assert.equal(derive(state, settings, h1Swipe).activeMask.remaining, 2);

  // 经过第 2 楼 -> 剩余 1（预警状态）
  const h2 = [...h1Swipe, msg(3, 'user', '举杯致意'), msg(4, 'assistant', '他察觉到一丝熟悉。')];
  v = derive(state, settings, h2);
  assert.equal(v.activeMask.remaining, 1);
  const warnPrompt = buildRuntimePrompt({ state, view: v, attempt: makeAttempt(state, h2, 'normal', settings), settings });
  assert.match(warnPrompt, /倒计时最后1楼预警/);

  // 续费延长 +3 楼 -> 剩余变 4，余额减 35
  extendMask(state, h2, settings);
  assert.equal(derive(state, settings, h2).activeMask.remaining, 4);
  assert.equal(derive(state, settings, h2).points, 125);

  // 删除到第 1 楼 -> reconcile 自动回滚续费事件并恢复积分与剩余楼层！
  assert.equal(reconcile(state, h1Swipe), true);
  assert.equal(derive(state, settings, h1Swipe).points, 160);
  assert.equal(derive(state, settings, h1Swipe).activeMask.remaining, 2);

  // 测试自然过期过渡：再走 2 楼
  const h3 = [...h1Swipe, msg(3, 'user', '继续'), msg(4, 'assistant', '楼2'), msg(5, 'user', '再继续'), msg(6, 'assistant', '楼3')];
  const vExp = derive(state, settings, h3);
  assert.equal(vExp.activeMask, null);
  assert.equal(vExp.justExpiredMask?.name, '隐世幕后大佬');

  // 再过 1 楼后过期提示自动消失
  const h4 = [...h3, msg(7, 'user', '第二天'), msg(8, 'assistant', '回归日常')];
  assert.equal(derive(state, settings, h4).justExpiredMask, null);
});

test('persona mask reveal skill auto-dismisses active mask on settlement', () => {
  const settings = createDefaultSettings();
  const state = newState({ ...settings, autoEnableNewChat: true, defaultMode: 'persona' });
  const h0 = [msg(0, 'assistant', '开场'), msg(1, 'user', '入场')];
  draw(state, h0, settings);
  activateMask(state, { name: '神秘密探', aura: '深不可测', durationId: 'mask_short' }, h0, settings);

  armSkill(state, 'mask_reveal', h0, settings);
  const attempt = makeAttempt(state, h0, 'normal', settings);
  const h1 = [...h0, msg(2, 'assistant', '面具滑落。[PRISM: reveal: 摘下面具露出真容；aftershock: 他瞳孔骤缩僵在原地]')];
  const res = settle(state, attempt, h1[2], h1, settings);
  assert.equal(res.charged, true);
  assert.equal(derive(state, settings, h1).activeMask, null);
  assert.equal(derive(state, settings, h1).masks[0].status, 'revealed');
});

test('danmaku mode parses multiple [PRISM_DM:] tags and settles low-cost skill', () => {
  const settings = createDefaultSettings();
  const state = newState({ ...settings, autoEnableNewChat: true, defaultMode: 'danmaku' });
  const h0 = [msg(0, 'assistant', '开场'), msg(1, 'user', '他好像在偷看我')];
  draw(state, h0, settings);

  armSkill(state, 'dm_rain', h0, settings);
  const attempt = makeAttempt(state, h0, 'normal', settings);
  const text = [
    '他匆忙移开视线。[PRISM_DM: 抓到了！耳朵红透了][PRISM_DM: 这也太纯情了吧哈哈]',
    '[PRISM: focus: 移开视线的0.5秒停顿；verdict: 全场一致判定心虚且暗爽]',
  ].join('\n');
  assert.equal(danmakuTags(text).length, 2);

  const h1 = [...h0, msg(2, 'assistant', text)];
  const res = settle(state, attempt, h1[2], h1, settings);
  assert.equal(res.charged, true);
  assert.equal(derive(state, settings, h1).points, 90);
});

test('presets: task packs merge, manual task reward, rewind, and config export/import roundtrip', () => {
  const s1 = normalizeSettings({
    ...createDefaultSettings(),
    theme: 'rose',
    enabledTaskPacks: ['ancient', 'sweet', 'custom'],
    customTasks: [{ id: 1001, category: '专属', points: 25, text: '测试自定义任务' }],
    customPersonas: [{ id: 'c1', name: '茶艺管家', prompt: '表面恭顺实则拱火' }],
    personaId: 'c1',
  });
  const pool = getActiveTaskPool(s1);
  assert.ok(pool.some(t => t.id === 101));
  assert.ok(pool.some(t => t.id === 301));
  assert.ok(pool.some(t => t.id === 1001));

  const exported = exportUserConfig(s1);
  const imported = importUserConfig(exported, createDefaultSettings());
  assert.equal(imported.theme, 'rose');
  assert.equal(imported.personaId, 'c1');
  assert.equal(imported.customTasks.length, 1);

  const state = newState({ ...s1, autoEnableNewChat: true });
  const h = [msg(0, 'assistant', '开场')];
  draw(state, h, s1);
  const view0 = derive(state, s1, h);
  assert.equal(completeTaskManual(state, view0.tasks[0].id, h, view0.round, s1), true);
  assert.equal(derive(state, s1, h).points, 100 + view0.tasks[0].points);

  // rewindForGeneration on regenerate rewinds settlements attached to last assistant floor
  assert.equal(rewindForGeneration(state, h, 'regenerate'), true);
  assert.equal(derive(state, s1, h).points, 100);
});

test('rebate mode: cancel refund before turn, AI verification triggers high-multiplier rebate payout', () => {
  const settings = normalizeSettings({ ...createDefaultSettings(), personaId: 'bestie', defaultMode: 'rebate', autoEnableNewChat: true });
  const state = newState(settings);
  const h0 = [msg(0, 'assistant', '开场'), msg(1, 'user', '准备砸钱震惊全场')];
  draw(state, h0, settings);

  // 未生效前取消退还启动费
  const r1 = startRebate(state, { plan: '包下酒楼', tier: 'spree_small', duration: 2 }, h0, settings);
  assert.equal(derive(state, settings, h0).points, 90);
  resolveRebateManual(state, r1, 'cancelled', h0, settings);
  assert.equal(derive(state, settings, h0).points, 100);

  // 正式发起「一掷千金」（启动 -20P，核验返利 +55P，净赚 +35P）
  const r2 = startRebate(state, { plan: '拍下稀世珍品随手送他', tier: 'spree_mid', duration: 2 }, h0, settings);
  assert.equal(derive(state, settings, h0).points, 80);

  const attempt = makeAttempt(state, h0, 'normal', settings);
  const prompt = buildRuntimePrompt({ state, view: derive(state, settings, h0), attempt, settings });
  assert.match(prompt, /Active_Rebate_Spending_Mission/);
  assert.match(prompt, /神仙闺蜜/);

  const h1 = [
    ...h0,
    msg(2, 'assistant', `拍卖锤落下，他难以置信地看向你。\n[PRISM_REBATE: ${r2} | status: complete | reaction: 全场哗然，他震惊又克制不住心动]`),
  ];
  const res = settle(state, attempt, h1[2], h1, settings);
  assert.equal(res.rebateCompleted, true);
  assert.equal(derive(state, settings, h1).points, 135);
  assert.equal(derive(state, settings, h1).activeRebate, null);
});

test('blindbox mode: guaranteed SR/SSR draw, swipe-safe countdown, reroll, amplify skill & expiry', () => {
  const settings = normalizeSettings({ ...createDefaultSettings(), personaId: 'strategist', defaultMode: 'blindbox', autoEnableNewChat: true });
  const state = newState(settings);
  const h0 = [msg(0, 'assistant', '开场'), msg(1, 'user', '来一发盲盒')];
  draw(state, h0, settings);

  const picked1 = drawBlindboxBuff(state, 'box_lux', h0, settings, () => 0.1);
  assert.ok(picked1.rarity === 'SR' || picked1.rarity === 'SSR');
  assert.equal(derive(state, settings, h0).points, 70);
  assert.equal(derive(state, settings, h0).activeBuff.remaining, 3);

  // 第 1 楼回复 -> 剩余 2 楼；Swipe 同一楼不重扣
  const h1 = [...h0, msg(2, 'assistant', '他神色微顿。', 0)];
  assert.equal(derive(state, settings, h1).activeBuff.remaining, 2);
  const h1Swipe = [...h0, msg(2, 'assistant', '他耳尖微微泛红。', 1)];
  assert.equal(derive(state, settings, h1Swipe).activeBuff.remaining, 2);

  // 重洗词条（-10P，保留剩余 2 楼，换不同词条）
  const picked2 = rerollBlindboxBuff(state, h1Swipe, settings, () => 0.2);
  assert.notEqual(picked2.id, picked1.id);
  assert.equal(derive(state, settings, h1Swipe).points, 60);
  assert.equal(derive(state, settings, h1Swipe).activeBuff.remaining, 2);

  // 触发词条过载技能（-20P）
  armSkill(state, 'box_amplify', h1Swipe, settings);
  const attempt = makeAttempt(state, h1Swipe, 'normal', settings);
  const h2 = [...h1Swipe, msg(3, 'user', '继续试探'), msg(4, 'assistant', '气氛骤然升温。[PRISM: amplify: 占有欲彻底失守；aftermath: 他喉结滚动移不开眼]')];
  const res = settle(state, attempt, h2[4], h2, settings);
  assert.equal(res.charged, true);
  assert.equal(derive(state, settings, h2).points, 40);
  assert.equal(derive(state, settings, h2).activeBuff.remaining, 1);

  // 再过 1 楼后词条自然到期卸载
  const h3 = [...h2, msg(5, 'user', '下一轮'), msg(6, 'assistant', '风波暂歇。')];
  assert.equal(derive(state, settings, h3).activeBuff, null);

  // 内置 6 大女性向人格校验（含闺蜜 & 军师）
  assert.equal(BUILTIN_PERSONAS.length, 6);
  assert.ok(BUILTIN_PERSONAS.some(p => p.id === 'bestie'));
  assert.ok(BUILTIN_PERSONAS.some(p => p.id === 'strategist'));
});

test('v2.3.0: 4 task packs each have exactly 80 unique tasks (320 total)', () => {
  const packIds = Object.keys(TASK_PACKS);
  assert.equal(packIds.length, 4);
  const seen = new Set();
  for (const id of packIds) {
    assert.equal(TASK_PACKS[id].tasks.length, 80, `Pack ${id} must have 80 tasks`);
    for (const t of TASK_PACKS[id].tasks) {
      assert.ok(!seen.has(t.id), `Duplicate task ID ${t.id}`);
      seen.add(t.id);
    }
  }
  assert.equal(seen.size, 320);
});

test('v2.3.0: tolerant task/contract/rebate tag parsing & system intervention prompt rule', () => {
  // 全角符号、ID: 前缀、中文状态词容错
  const messy = [
    '<think>[PRISM_TASK: 1 | status: complete | reason: 思考块内禁止命中]</think>',
    '【PRISM_TASK：ID:12｜status：已完成｜reason：他亲口提起了年少往事】',
    '[PRISM_TASK: #34 | complete | 双方完成激烈正面交锋]',
    '【PRISM_CONTRACT：C123｜已完成｜证据：他咬牙切齿却身不由己递过茶盏】',
    '【PRISM_REBATE：R999｜完成｜反响：全场震惊】',
  ].join('\n');
  const tasks = completionTags(messy);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].id, 12);
  assert.equal(tasks[1].id, 34);
  assert.equal(contractCompletionTags(messy)[0].id, 'C123');
  assert.equal(rebateCompletionTags(messy)[0].id, 'R999');

  // 验证霸王契约与蝴蝶效应失言时刻均注入「身不由己 / 系统显性发力」铁律
  const settings = createDefaultSettings();
  const state = newState({ ...settings, defaultMode: 'contract' });
  const h = [msg(0, 'assistant', '开场'), msg(1, 'user', '试试')];
  draw(state, h, settings);
  issueContract(state, { text: '主动给我倒水', tier: 'absolute', duration: 2 }, h, settings);
  const p = buildRuntimePrompt({ state, view: derive(state, settings, h), attempt: makeAttempt(state, h, 'normal', settings), settings });
  assert.match(p, /身不由己/);
  assert.match(p, /Task_Auto_Verification/);
});

test('v2.3.2: danmaku full-width parsing & in-prose cluster (>=5 items, <=3 clusters) prompt requirement', () => {
  const txt = '正文 [PRISM_DM: 救命太会了] 【PRISM_DM：耳朵红了！】 [prism_dm: 三条起滚屏]';
  const tags = danmakuTags(txt);
  assert.equal(tags.length, 3);
  assert.equal(tags[1].text, '耳朵红了！');

  const settings = createDefaultSettings();
  const state = newState({ ...settings, defaultMode: 'danmaku' });
  const h = [msg(0, 'assistant', '开场'), msg(1, 'user', '看看弹幕')];
  draw(state, h, settings);
  const p = buildRuntimePrompt({ state, view: derive(state, settings, h), attempt: makeAttempt(state, h, 'normal', settings), settings });
  assert.match(p, /严禁超过 3 处/);
  assert.match(p, /不少于 5 条/);
  assert.match(p, /5–7/);
});

test('v2.4.0: third-party plugin editing m.mes preserves tasks & skills; genId blocks same-minute false match on delete', () => {
  const settings = normalizeSettings({ ...createDefaultSettings(), defaultMode: 'danmaku' });
  const state = newState(settings);
  const sameMin = 'November 24, 2026 8:15pm';
  const h0 = [
    { id: 0, role: 'assistant', text: '开场白剧情内容很长很完整', swipe: 0, stamp: sameMin, genId: '1000' },
    { id: 1, role: 'user', text: '试探一下他的真实想法', swipe: 0, stamp: sameMin, genId: '' },
  ];
  draw(state, h0, settings, () => 0.1);
  const t1 = derive(state, settings, h0).tasks[0];

  // Floor 2: 使用 25P 课代表总结 + 自动完成任务 t1
  armSkill(state, 'dm_recap', h0, settings);
  const att1 = makeAttempt(state, h0, 'normal', settings);
  const rawF2 = `夜色温柔，他指尖微微发抖。\n[PRISM: clues: 袖口沾了雨水，眼神刻意回避；subtext: 他其实一直站在楼下等你]\n[PRISM_TASK: ${t1.id} | status: complete | reason: 剧情自然达成]`;
  const h2 = [...h0, { id: 2, role: 'assistant', text: rawF2, swipe: 0, stamp: sameMin, genId: '2000' }];
  const s1 = settle(state, att1, h2[2], h2, settings);
  assert.equal(s1.charged, true);
  assert.equal(s1.awards.length, 1);
  const expectedAfterF2 = 100 - 25 + t1.points;
  assert.equal(derive(state, settings, h2).points, expectedAfterF2);

  // 模拟 st-chatu8 + recorder_output + mochi-phone 改写 Floor 2 正文（包裹 XML、插入插图、附带手机界面）
  h2[2].text = `<recorder_output><recorder_body>${rawF2}\n<image>https://img.example/1.png</image></recorder_body><recorder_after_format><PHONE>未读消息 1</PHONE></recorder_after_format></recorder_output>`;
  assert.equal(reconcile(state, h2), false, '插件改写正文绝不能误回滚账本！');
  assert.equal(derive(state, settings, h2).points, expectedAfterF2);
  assert.equal(derive(state, settings, h2).completed.length, 1);
  assert.equal(derive(state, settings, h2).results.length, 1);

  // 再推进 Floor 3 (user) 与 Floor 4 (assistant，同一分钟但不同 genId)，完成第 2 个任务
  const t2 = derive(state, settings, h2).tasks.find(t => !t.done);
  const h3 = [...h2, { id: 3, role: 'user', text: '继续追问刚才的事', swipe: 0, stamp: sameMin, genId: '' }];
  const att2 = makeAttempt(state, h3, 'normal', settings);
  const h4 = [
    ...h3,
    { id: 4, role: 'assistant', text: `他叹了口气承认了一切。\n[PRISM_TASK: ${t2.id} | status: complete | reason: 追问成功]`, swipe: 0, stamp: sameMin, genId: '4000' },
  ];
  const s2 = settle(state, att2, h4[4], h4, settings);
  assert.equal(s2.awards.length, 1);
  assert.equal(derive(state, settings, h4).points, expectedAfterF2 + t2.points);

  // 汇总每楼积分变动明细
  const deltas = summarizeFloorDeltas(state, h4, settings);
  assert.equal(deltas.get(2).items.length, 2);
  assert.equal(deltas.get(2).balance, expectedAfterF2);
  assert.equal(deltas.get(4).items.length, 1);
  assert.equal(deltas.get(4).balance, expectedAfterF2 + t2.points);

  // 删除中间楼层 Floor 2（同一分钟的 Floor 4 前移到 id=2）：只精准回退 Floor 2，绝不误认 Floor 4 为 Floor 2，且保留 Floor 4 的任务积分！
  const afterDelF2 = [
    h4[0],
    h4[1],
    { ...h4[4], id: 2 },
  ];
  assert.equal(reconcile(state, afterDelF2), true);
  assert.equal(derive(state, settings, afterDelF2).points, 100 + t2.points);
  assert.equal(derive(state, settings, afterDelF2).results.length, 0);
  assert.equal(derive(state, settings, afterDelF2).completed.length, 1);
  assert.equal(derive(state, settings, afterDelF2).completed[0].task, t2.id);
});

test('v2.4.0: skill swipe refunds points; task swipe re-evaluates cleanly without double-awarding', () => {
  const settings = normalizeSettings({ ...createDefaultSettings(), defaultMode: 'truth' });
  const state = newState(settings);
  const h0 = [
    { id: 0, role: 'assistant', text: '开场', swipe: 0, stamp: 't0', genId: 'g0' },
    { id: 1, role: 'user', text: '你是不是隐瞒了什么', swipe: 0, stamp: 't1', genId: '' },
  ];
  draw(state, h0, settings, () => 0.2);
  const task0 = derive(state, settings, h0).tasks[0];

  // Floor 2 swipe 0: 使用主动测谎 (-30P) + 完成任务 task0 (+task0.points)
  armSkill(state, 'detect', h0, settings);
  const att0 = makeAttempt(state, h0, 'normal', settings);
  const h2s0 = [
    ...h0,
    {
      id: 2,
      role: 'assistant',
      text: `他神色一僵。\n[PRISM: verdict: 谎言；basis: 眼神闪烁]\n[PRISM_TASK: ${task0.id} | status: complete | reason: 首轮达成]`,
      swipe: 0,
      stamp: 't2a',
      genId: 'g2a',
    },
  ];
  settle(state, att0, h2s0[2], h2s0, settings);
  assert.equal(derive(state, settings, h2s0).points, 100 - 30 + task0.points);

  // 用户不满意，重 roll（Swipe 1）：技能 30P 必须退还；新回复再次完成 task0，只发一次分不重复发！
  const draft1 = structuredClone(state);
  assert.equal(rewindForGeneration(draft1, h2s0, 'swipe'), true);
  const att1 = makeAttempt(draft1, h2s0, 'swipe', settings);
  const h2s1 = [
    ...h0,
    {
      id: 2,
      role: 'assistant',
      text: `他换了种说法，但依然触发了任务。\n[PRISM_TASK: ${task0.id} | status: complete | reason: 重roll后仍达成]`,
      swipe: 1,
      stamp: 't2b',
      genId: 'g2b',
    },
  ];
  state.events = draft1.events;
  reconcile(state, h2s1);
  const res1 = settle(state, att1, h2s1[2], h2s1, settings);
  assert.equal(res1.charged, false);
  assert.equal(res1.awards.length, 1);
  assert.equal(derive(state, settings, h2s1).points, 100 + task0.points, '技能 30P 已返还，任务仅发一次分');

  // 再次重 roll（Swipe 2），本次未达成任务 -> 积分准确回到 100P
  const draft2 = structuredClone(state);
  assert.equal(rewindForGeneration(draft2, h2s1, 'swipe'), true);
  const att2 = makeAttempt(draft2, h2s1, 'swipe', settings);
  const h2s2 = [
    ...h0,
    { id: 2, role: 'assistant', text: '他只是淡淡扫了一眼，转身离开。', swipe: 2, stamp: 't2c', genId: 'g2c' },
  ];
  state.events = draft2.events;
  reconcile(state, h2s2);
  const res2 = settle(state, att2, h2s2[2], h2s2, settings);
  assert.equal(res2.awards.length, 0);
  assert.equal(derive(state, settings, h2s2).points, 100);
  const d2 = summarizeFloorDeltas(state, h2s2, settings);
  assert.equal(d2.get(2).items.length, 0);
  assert.equal(d2.get(2).balance, 100);
});

test('v2.4.0: tolerant parseFields & anti-崽崽 danmaku naming constraint', () => {
  // 允许 | 分隔、加粗键名、中文键名、以及 $ / * / # 符号
  const parsed1 = parseFields('**clues**: 袖口沾了 $50 账单 #1 | **subtext**: 他其实很在意*你*', 'dm_recap', 'danmaku');
  assert.ok(parsed1);
  assert.match(parsed1.clues, /\$50/);
  const parsed2 = parseFields('判定：真话；依据：心跳与微表情一致', 'detect', 'truth');
  assert.ok(parsed2);
  assert.equal(parsed2.verdict, '真话');
  // 实机 DeepSeek 容错：漏写分号、仅靠空格或换行分隔多个字段
  const parsed3 = parseFields('clues: 袖口沾着雨水且眼神回避 subtext: 他在门外等了你很久', 'dm_recap', 'danmaku');
  assert.ok(parsed3);
  assert.equal(parsed3.clues, '袖口沾着雨水且眼神回避');
  assert.equal(parsed3.subtext, '他在门外等了你很久');
  // 缺少必要字段依然严格拒收，防止误扣分
  assert.equal(parseFields('clues: 只有线索没有潜台词', 'dm_recap', 'danmaku'), null);

  const settings = createDefaultSettings();
  const state = newState({ ...settings, defaultMode: 'danmaku' });
  const h = [msg(0, 'assistant', '开场'), msg(1, 'user', '看看弹幕')];
  draw(state, h, settings);
  const prompt = buildRuntimePrompt({ state, view: derive(state, settings, h), attempt: makeAttempt(state, h, 'normal', settings), settings });
  assert.match(prompt, /严禁叫“崽崽”/);
});

test('v2.5.0: pure prose word counter excludes thinking/plugin blocks & maps <2000/2000-4000/>4000 to 1/2/3 danmaku clusters', () => {
  const shortProse = '他垂眸看着你。'.repeat(180); // 1260 字
  const withNoise =
    '<think>' + '思考链内容不应计入正文字数'.repeat(400) + '</think>\n' +
    '<recorder_output><recorder_body><status_bar>状态栏不算字数</status_bar>\n' +
    shortProse +
    '\n<image>' + 'image###prompt_tag, '.repeat(200) + '</image>\n' +
    '[PRISM_DM: 弹幕不计入正文字数]\n' +
    '<PHONE>' + '手机消息不算正文字数'.repeat(300) + '</PHONE></recorder_body>\n' +
    '<recorder_after_format><options>' + '选项不算字数'.repeat(300) + '</options></recorder_after_format></recorder_output>';

  const shortWords = countPureProseWords(withNoise);
  assert.equal(shortWords, 1080, '6个汉字 × 180 应精确统计为 1080 字（不含思维链/状态栏/插图/手机/选项/标点）');
  assert.equal(recommendDanmakuClusters(shortWords), 1);

  const midWords = countPureProseWords('秋雨打在窗棂上。'.repeat(350)); // 2800 字
  assert.equal(recommendDanmakuClusters(midWords), 2);

  const longWords = countPureProseWords('夜色漫过窗台。'.repeat(700)); // 4900 字
  assert.equal(recommendDanmakuClusters(longWords), 3);

  // buildRuntimePrompt 应根据近期回复纯正文字数注入精准处数建议，并将已授权技能置底高优
  const settings = normalizeSettings({ ...createDefaultSettings(), defaultMode: 'danmaku' });
  const state = newState(settings);
  const h = [
    msg(0, 'assistant', '开场'),
    msg(1, 'user', '测试短文'),
    msg(2, 'assistant', withNoise),
    msg(3, 'user', '用弹幕锦囊'),
  ];
  draw(state, h, settings);
  armSkill(state, 'dm_advice', h, settings);
  const p = buildRuntimePrompt({ state, view: derive(state, settings, h), attempt: makeAttempt(state, h, 'normal', settings), settings, messages: h });
  assert.match(p, /2000字以内仅插入 1 处/);
  assert.match(p, /建议本楼插入 1 处/);
  assert.ok(p.indexOf('[SOVRA_SKILL: dm_advice]') > p.indexOf('Task_Auto_Verification:'), '授权技能必须位于提示词最末尾最高注意力位置');
});

test('v2.5.0: armed skill survives floor deletion/swipe when affordable; full-width & internal-semicolon dm_advice settles accurately', () => {
  const settings = normalizeSettings({ ...createDefaultSettings(), defaultMode: 'danmaku' });
  const state = newState(settings);
  const h = [
    { id: 0, role: 'assistant', text: '开场', swipe: 0, stamp: 't0', genId: 'g0' },
    { id: 1, role: 'user', text: '上一轮消息', swipe: 0, stamp: 't1', genId: '' },
    { id: 2, role: 'assistant', text: '旧回复内容', swipe: 0, stamp: 't2', genId: 'g2' },
  ];
  draw(state, h, settings);

  // 用户在旧第2楼预留「弹幕锦囊」(15 P)，随后删除了第2楼准备重发 -> 预留技能必须保留，不能静默取消！
  armSkill(state, 'dm_advice', h, settings);
  assert.equal(state.pending?.skill, 'dm_advice');
  const afterDel = h.slice(0, 2);
  reconcile(state, afterDel, settings);
  assert.equal(state.pending?.skill, 'dm_advice', '删楼后积分仍足够，预留技能应保留');

  // 新一轮生成带全角括号/冒号及内部中文分号的弹幕锦囊卡片 -> 精准核验并扣 15 P
  const att = makeAttempt(state, afterDel, 'normal', settings);
  const hNew = [
    ...afterDel,
    {
      id: 2,
      role: 'assistant',
      text: '他眸色微暗。\n【PRISM：tips：1.顺势装委屈；2.反问他八年前的隐情；3.递台阶试探；risk：别把话彻底说死】',
      swipe: 0,
      stamp: 't2new',
      genId: 'g2new',
    },
  ];
  const res = settle(state, att, hNew[2], hNew, settings);
  assert.equal(res.charged, true);
  assert.equal(derive(state, settings, hNew).points, 85);
  assert.equal(derive(state, settings, hNew).results[0].skill, 'dm_advice');
  assert.match(derive(state, settings, hNew).results[0].fields.tips, /反问他八年前的隐情/);
});

test('v2.5.1: hide extension setting is_system=true on older floors never wipes ledger events or skews balance', () => {
  // 模拟 ST 隐藏楼层插件（hide）把前 6 楼的 is_system 置为 true，验证角色仍被识别为 assistant/user，仅原生 narrator/System 识别为 system
  assert.equal(classifyMessageRole({ is_user: false, is_system: true, name: '沈玘言' }, 2), 'assistant');
  assert.equal(classifyMessageRole({ is_user: true, is_system: true, name: 'Talia' }, 3), 'user');
  assert.equal(classifyMessageRole({ is_user: false, is_system: true, name: 'SillyTavern System', extra: { type: 'narrator' } }, 4), 'system');

  const settings = normalizeSettings({ ...createDefaultSettings(), defaultMode: 'danmaku' });
  const state = newState(settings);
  const rawChat = [
    { is_user: false, is_system: false, name: 'Assistant', swipe_id: 0, send_date: 't0', gen_started: '1000', mes: '开场白' },
    { is_user: true, is_system: false, name: 'Talia', swipe_id: 0, send_date: 't1', mes: '第一轮' },
  ];
  const toMsgs = arr =>
    arr.map((m, i) => ({ id: i, text: m.mes, swipe: m.swipe_id || 0, stamp: m.send_date, genId: m.gen_started || '', role: classifyMessageRole(m, i) }));

  draw(state, toMsgs(rawChat), settings);

  // Floor 2: 弹幕锦囊 (-15P -> 85P)
  armSkill(state, 'dm_advice', toMsgs(rawChat), settings);
  const att1 = makeAttempt(state, toMsgs(rawChat), 'normal', settings);
  rawChat.push({ is_user: false, is_system: false, name: 'Assistant', swipe_id: 0, send_date: 't2', gen_started: '2000', mes: '回复1 [PRISM: tips: 妙招一/妙招二；risk: 注意分寸]' });
  settle(state, att1, toMsgs(rawChat)[2], toMsgs(rawChat), settings);
  assert.equal(derive(state, settings, toMsgs(rawChat)).points, 85);

  // Floor 4: 高能弹幕雨 (-10P -> 75P)
  rawChat.push({ is_user: true, is_system: false, name: 'Talia', swipe_id: 0, send_date: 't3', mes: '第二轮' });
  armSkill(state, 'dm_rain', toMsgs(rawChat), settings);
  const att2 = makeAttempt(state, toMsgs(rawChat), 'normal', settings);
  rawChat.push({ is_user: false, is_system: false, name: 'Assistant', swipe_id: 0, send_date: 't4', gen_started: '4000', mes: '回复2 [PRISM: focus: 细节；verdict: 锐评]' });
  settle(state, att2, toMsgs(rawChat)[4], toMsgs(rawChat), settings);
  assert.equal(derive(state, settings, toMsgs(rawChat)).points, 75);

  // 推进到第 10 楼，同时 hide 插件将前 6 楼的 is_system 全部翻转为 true！
  for (let k = 5; k <= 9; k++) {
    rawChat.push({ is_user: k % 2 === 1, is_system: false, name: k % 2 === 1 ? 'Talia' : 'Assistant', swipe_id: 0, send_date: `t${k}`, gen_started: k % 2 === 0 ? `${k}000` : '', mes: `楼层${k}` });
  }
  for (let i = 0; i <= 5; i++) rawChat[i].is_system = true;

  const msgsAfterHide = toMsgs(rawChat);
  assert.equal(reconcile(state, msgsAfterHide, settings), false, 'hide 插件隐藏旧楼层绝不能触发账本回滚！');
  const v = derive(state, settings, msgsAfterHide);
  assert.equal(v.points, 75, '积分余额必须严格保持 75 P，绝不能偏多或丢失旧记录！');
  assert.equal(v.results.length, 2, '前几楼的技能记录必须完整保留！');
});

test('v2.5.2: all 7 systems inject living-voice anti-robotic rules & lively per-skill field labels', () => {
  const settings = createDefaultSettings();
  const h = [msg(0, 'assistant', '开场'), msg(1, 'user', '试探一下')];

  // 校验弹幕系统（弹幕锦囊 / 课代表总结 / 高能弹幕雨）的活人感标签与提示词铁律
  assert.equal(getFieldLabel('tips', getSkillById('dm_advice', 'danmaku')), '热评支招');
  assert.equal(getFieldLabel('risk', getSkillById('dm_advice', 'danmaku')), '防翻车提醒');
  assert.equal(getFieldLabel('clues', getSkillById('dm_recap', 'danmaku')), '课代表划重点');
  assert.equal(getFieldLabel('subtext', getSkillById('dm_recap', 'danmaku')), '扒出来的真心');
  assert.equal(getFieldLabel('verdict', getSkillById('dm_rain', 'danmaku')), '观众席锐评');

  // parseFields 兼容新活人感中文键名、旧中文键名与英文键名
  assert.ok(parseFields('热评支招：装手抖让他帮扣 / 顺手扣留他大衣；防翻车提醒：撩过头小心出不了门', 'dm_advice', 'danmaku'));
  assert.ok(parseFields('课代表划重点：①细节一 / ②细节二；扒出来的真心：其实早动心了', 'dm_recap', 'danmaku'));

  // 逐一验证 7 大模式授权技能均注入「去人机活人感铁律」与禁止照搬任务清单
  const modeSkillPairs = [
    ['danmaku', 'dm_advice'],
    ['danmaku', 'dm_recap'],
    ['truth', 'analyze'],
    ['butterfly', 'catalyst'],
    ['contract', 'contract_amnesty'],
    ['rebate', 'rebate_flex'],
  ];
  for (const [modeId, skillId] of modeSkillPairs) {
    const st = newState({ ...settings, defaultMode: modeId });
    draw(st, h, settings);
    armSkill(st, skillId, h, settings);
    const p = buildRuntimePrompt({ state: st, view: derive(st, settings, h), attempt: makeAttempt(st, h, 'normal', settings), settings, messages: h });
    assert.match(p, /去人机活人感铁律/, `${modeId}/${skillId} must inject anti-robotic living-voice rule`);
    assert.match(p, /严禁.*任务清单/, `${modeId}/${skillId} must forbid mechanically copying task list`);
  }
});

test('v2.6.0: each preset library contains 50 complete, distinct entries', () => {
  for (const library of [CONTRACT_EXAMPLES, REBATE_EXAMPLES]) {
    assert.equal(library.length, 50);
    assert.equal(new Set(library).size, 50);
    assert.ok(library.every(text => text.trim()));
  }
  assert.equal(MASK_TEMPLATES.length, 50);
  for (const field of ['id', 'name']) {
    assert.equal(new Set(MASK_TEMPLATES.map(template => template[field])).size, 50);
  }
  for (const template of MASK_TEMPLATES) {
    assert.ok(['id', 'name', 'aura', 'disguise'].every(field => template[field].trim()));
  }
  assert.equal(MASK_TEMPLATES.find(template => template.id === 'rival')?.name, '敌对阵营王牌');
});

test('v2.6.0: system names retain the seven existing IDs and short names follow the new labels', () => {
  const expected = [
    ['truth', '实话系统', '实话'],
    ['butterfly', '剧情导演系统', '导演'],
    ['contract', '强制命令系统', '命令'],
    ['persona', '身份马甲系统', '马甲'],
    ['danmaku', '弹幕系统', '弹幕'],
    ['rebate', '神豪返利系统', '神豪'],
    ['blindbox', '命运盲盒系统', '盲盒'],
  ];
  assert.deepEqual(Object.keys(MODES), expected.map(([id]) => id));
  for (const [id, name, shortName] of expected) {
    assert.equal(getMode(id).id, id);
    assert.equal(getMode(id).name, name);
    assert.equal(getMode(id).shortName, shortName);
  }
  assert.equal(getSkillById('contract_push', 'contract').name, '命令催办');
  assert.equal(newState(createDefaultSettings()).schema, 2);
});

const stageGroups = (text, maxClusters) => {
  const matches = [...text.matchAll(/[\[【]PRISM_DM\s*[:：]\s*([^\[\]【】]+)[\]】]/gi)];
  return groupDanmakuStages(text, matches, maxClusters).map(group => group.map(match => match[1].trim()));
};

test('v2.6.0: list separators and a fourth-wall card do not split a danmaku stage', () => {
  const text = [
    '- [PRISM_DM: 一]',
    '• [PRISM_DM: 二]',
    '【PRISM：moment: 他回头；reaction: 不自觉别开眼】\n３、[PRISM_DM: 三]',
    '[PRISM_TASK: 1 | status: complete | reason: 顺手完成]\n+ [PRISM_DM: 四]',
    '* | ，；[PRISM_DM: 五]',
  ].join('\n');
  assert.deepEqual(stageGroups(text, 3), [['一', '二', '三', '四', '五']]);
  const rule = getSkillById('dm_fourthwall', 'danmaku').rule;
  assert.match(rule, /每处弹幕.*5–7 条紧挨连发/);
  assert.match(rule, /卡片必须放在弹幕簇之外/);
});

test('v2.6.0: scattered danmaku form local stages with at least three entries each', () => {
  const tags = Array.from({ length: 9 }, (_, i) => `[PRISM_DM: ${i + 1}]`);
  const scattered = tags.slice(0, 5).join('\n他放下杯子，转头朝那边看。\n');
  assert.deepEqual(stageGroups(scattered, 3), [['1', '2', '3', '4', '5']]);
  assert.deepEqual(stageGroups(tags.slice(0, 2).join('正文'), 3), []);
  const threeGroups = Array.from({ length: 3 }, (_, i) => tags.slice(i * 3, i * 3 + 3).join('他推开窗。'));
  const spread = threeGroups.join('夜渐深了，门外远处的人声慢慢散去。');
  assert.deepEqual(stageGroups(spread, 3), [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']]);
  assert.deepEqual(stageGroups(spread, 2).flat(), tags.map((_, i) => String(i + 1)));
  assert.equal(stageGroups(spread, 2).length, 2);
  assert.deepEqual(stageGroups(`${tags[0]}正文${tags.slice(1, 4).join('')}另段${tags[4]}`, 1), [['2', '3', '4']]);
});

test('v2.6.0: font size defaults to 14 and rounds to a one-pixel step in the range 12–20', () => {
  for (const [input, output] of [[undefined, 14], ['invalid', 14], [11, 12], [12, 12], [14.5, 15], [18, 18], ['20', 20], [21, 20]]) {
    assert.equal(normalizeSettings({ fontSize: input }).fontSize, output);
  }
});

test('v2.7.0: all 6 themes including cream-peach are accepted by normalizeSettings', () => {
  for (const id of ['emerald', 'luna', 'nocturne', 'rose', 'celadon', 'peach']) {
    assert.equal(normalizeSettings({ theme: id }).theme, id);
  }
  assert.equal(normalizeSettings({ theme: 'unknown' }).theme, 'emerald');
});

test('v2.9.0: SOVRA branding prompts, new [SOVRA:*] tags, and legacy [PRISM:*] backward compatibility', () => {
  const settings = createDefaultSettings();
  const state = newState(settings);
  state.mode = 'danmaku';
  const history = [msg(0, 'assistant', '雨声渐歇。'), msg(1, 'user', '继续')];
  draw(state, history, settings);
  armSkill(state, 'dm_rain', history, settings);
  const view = derive(state, settings, history);
  const attempt = makeAttempt(state, history, 'normal', settings);
  const prompt = buildRuntimePrompt({ state, view, attempt, settings, messages: history });

  assert.match(prompt, /SOVRA_Protocol:/);
  assert.match(prompt, /\[SOVRA_SKILL: dm_rain\]/);
  assert.match(prompt, /\[SOVRA_DM:/);
  assert.match(prompt, /\[SOVRA_TASK:/);
  assert.doesNotMatch(prompt, /PRISM/);

  const sovraText = [
    '他指尖微顿。',
    '[SOVRA_DM: 卧槽他耳根红了！]',
    '[SOVRA_DM: 嘴上冷静心底早慌了]',
    '[SOVRA_DM: 观众席先嗑为敬]',
    '[SOVRA: focus: 指尖停顿与耳根微红；verdict: 嘴硬心软实锤！]',
    `[SOVRA_TASK: ${view.tasks[0].id} | status: complete | reason: 自然达成]`,
  ].join('\n');
  assert.equal(danmakuTags(sovraText, settings.excludedTags).length, 3);
  assert.equal(prismTags(sovraText, settings.excludedTags).length, 1);
  assert.equal(completionTags(sovraText, 0, settings.excludedTags).length, 1);

  assert.equal(
    contractCompletionTags('[SOVRA_CONTRACT: c_1 | status: complete | evidence: 乖乖照做]', 0, settings.excludedTags).length,
    1
  );
  assert.equal(
    rebateCompletionTags('[SOVRA_REBATE: r_1 | status: complete | reaction: 全场震惊]', 0, settings.excludedTags).length,
    1
  );

  // New SOVRA config export & legacy prism-universal-config import compatibility
  const exported = exportUserConfig(settings);
  assert.match(exported, /"format": "sovra-config"/);
  assert.equal(importUserConfig(exported, settings).theme, settings.theme);
  const legacyJson = JSON.stringify({ format: 'prism-universal-config', version: 2, config: { theme: 'peach' } });
  assert.equal(importUserConfig(legacyJson, settings).theme, 'peach');
});



