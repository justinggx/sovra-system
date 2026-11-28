/**
 * SOVRA系统 · 七大系统模式（Mode Cartridges）协议、技能与提示词组装
 * Author: 棠栀 Talia
 */

import {
  countPureProseWords,
  effectiveCost,
  getActivePersona,
  getDanmakuStyle,
  recommendDanmakuClusters,
} from './presets.js?v=2.9.2';

export const FIELD_NAMES = {
  // 实话系统
  verdict: '判定',
  basis: '依据',
  surface: '表面',
  motive: '动机',
  purpose: '目的',
  inner: '内在情绪',
  signals: '生理反应',
  clues: '可疑点',
  link: '关联',
  weakness: '核心弱点',
  question: '建议追问',
  // 剧情导演
  event: '触发契机',
  effect: '剧情影响',
  slip: '失言内容',
  reaction: '事后反应',
  omen: '剧透预警',
  hint: '破局先机',
  trigger: '修罗场导火索',
  tension: '醋意与张力',
  pivot: '命运转折点',
  outcome: '新走向',
  // 强制命令
  pressure: '强制反差',
  progress: '执行进展',
  soothe: '情绪缓和',
  shift: '态度变化',
  // 身份马甲
  highlight: '高光展露',
  impact: '震慑反应',
  reveal: '掉马瞬间',
  aftershock: '情绪冲击',
  // 弹幕
  focus: '显微镜焦点',
  tips: '弹幕支招',
  risk: '注意事项',
  subtext: '隐藏小心思',
  moment: '次元震颤',
  // 神豪返利
  cover: '资产背书',
  doubt: '对方猜忌',
  gift: '暴击赠礼',
  emotion: '心动震动',
  // 命运盲盒
  amplify: '过载名场面',
  aftermath: '余波反应',
};

export const SYSTEM_INTERVENTION_RULE =
  '系统显性发力铁律：凡本轮指令涉及改变{{char}}的言行、情绪、态度或决定，在不暴露“系统存在”的前提下，必须让读者清晰看出无形力量正在发力——若原本与{{char}}性格或意图相悖，必须细写其“莫名其妙、身不由己、鬼使神差”的反差感（例如理智尚未同意身体却已先一步照做、话到嘴边突然不受控拐了弯、做完后连自己都微怔暗忖怎么会这样）；若{{char}}原本就打算这么做，则描写成冥冥中像有一股轻推之力替他卸下了平日的端着、矜持与顾忌，行动罕见地果断、顺畅甚至直接脱口而出。';

export const CONTRACT_TIERS = [
  {
    id: 'light',
    name: '轻度命令',
    cost: 30,
    desc: '日常小动作、小顺从或指定称呼，微反差易完成',
    rule: '强制推动{{char}}在限期内完成该日常小要求：必须写出一种莫名其妙的顺手或身不由己的轻度驱使（若原本不愿则嘴硬却还是鬼使神差照做；若本就有意则做得格外自然顺畅），动作必须实际落地。',
  },
  {
    id: 'medium',
    name: '中度命令',
    cost: 60,
    desc: '明显反差、情绪失守、当众维护或坦白私事',
    rule: '强力推动{{char}}克服惯常克制完成该高反差要求：必须细写“理智想收住却莫名身不由己”的内外拉扯、错愕与耳根微红（或顺势卸下所有防备异常直白地完成），严禁敷衍跳过。',
  },
  {
    id: 'absolute',
    name: '强硬命令',
    cost: 100,
    desc: '最高优先级硬控指令，无论多傲娇强势都必须执行',
    rule: '最高强制级：无论{{char}}原本多强势高冷傲娇，在命令生效期间都会受一股无法解释、身不由己的强烈冲动驱使完成该任务——极力呈现其一边震惊暗骂“我到底怎么回事”一边咬牙切齿照做的强反差张力（若本就有意则表现得毫无顾忌、极致热烈顺畅）。',
  },
];

export const CONTRACT_EXAMPLES = [
  '当着我的面承认刚才确实在吃醋，不许岔开话题或嘴硬',
  '用极其温柔的称呼叫我一次名字，哪怕说完立刻别开眼',
  '主动伸手牵住我的手腕或指尖，至少十秒不许松开',
  '盯着我的眼睛认真夸我三句，且每句都不能敷衍',
  '在我靠近时不许后退，还要下意识把身体微微倾向我这边',
  '主动替我整理凌乱的发丝、衣领或披肩，动作放得极轻',
  '压低声音在我耳边说一句平时绝对羞于出口的软话',
  '吃一口我递过去的东西，哪怕平时有洁癖或嘴上嫌弃',
  '嘴上说着无所谓，行动上却特意留出最靠近我的位置让我坐',
  '临别或转身前忍不住回头多看我一眼，并轻声叮嘱一句关心的话',
  '高冷人设突然破功，当着我的面紧张到嘴瓢说错一个关键称呼',
  '莫名其妙学一声小动物叫（如猫叫/狗叫），说完自己当场耳红僵住',
  '鬼使神差戴上或拿起一件和自己人设极度违和的可爱小物件',
  '试图耍帅或保持从容时意外小翻车（差点绊脚、拿反东西或呛到水）',
  '一本正经用极其肉麻浮夸的台词夸我，念完恨不得找地缝钻进去',
  '明明想装作淡定喝水，却手抖洒了一点在手背上还得强装镇定',
  '被迫对我比一个幼稚的手势（如比心或剪刀手），表情极其幽怨',
  '当众不小心脱口而出一个只有私下才会想到的幼稚外号或想法',
  '在我面前罕见地同手同脚或语无伦次，完全端不住平日的游刃有余',
  '输掉一个小回合后乖乖接受惩罚：对着我认真点头认输说“你赢了”',
  '在旁人面前毫不犹豫地维护我，明确且强硬地站在我这边',
  '有人话里带刺或轻视我时，立刻冷脸替我怼回去且绝不留情面',
  '毫不掩饰地对我展现双标：对别人冷淡敷衍，转头对我立刻放软语气',
  '当众把我护到自己身侧或身后，宣示般替我挡开所有麻烦与打量',
  '把在场最好、最稀缺的一份东西直接推到我面前，旁人问起也理直气壮',
  '毫不犹豫推掉原本安排好的无关应酬，优先陪我处理眼前的小事',
  '听到别人夸我或搭讪我时，当场醋意藏不住并强行插话把话题拉回自己身上',
  '明确向在场第三人立规矩：以后涉及我的事，必须先过问我的意愿',
  '坦白一件此前一直隐瞒、原本打算烂在肚子里的真实想法',
  '亲口告诉我他对我印象最深、甚至至今念念不忘的一个瞬间',
  '说出自己最害怕失去什么，或者最在意我哪一点反应',
  '把一件贴身随带的小物件（如手帕、戒指、袖扣、玉佩等）交给我暂存保管',
  '承认自己其实一直在暗中关注我的动向或悄悄替我处理过麻烦',
  '当面说出他对某个情敌、追求者或旧识的真实嫌弃与忌惮',
  '不许打太极，正面回答我刚才提出的那个最尖锐的问题',
  '卸下伪装叹一口气，向我显露一丝平日绝不示人的疲惫或脆弱',
  '乖乖听从我的安排一轮，期间不许反驳、冷脸或私自做主',
  '亲手为我做一件平时绝不会亲自动手的细致小事（如倒茶、剥果壳、吹凉热汤）',
  '把自己的外套、披风或雨伞第一时间让给我，自己淋着或受凉也毫无怨言',
  '我让他坐下就乖乖坐下、让他别动就不许乱动，像只被顺毛的大型动物',
  '认真听我念叨或抱怨完一整段话，不仅不打断还要顺着我的话哄我',
  '亲自替我检查脚踝、手腕或额头温度，神情专注又带着克制不住的紧张',
  '哪怕心里一百个不乐意，还是乖乖按我选的方案去执行并汇报结果',
  '一本正经用播音腔或严肃公文口吻，给我讲一个极冷的冷笑话',
  '必须用“夸夸教主”模式连夸我五句不带重样，词穷也要硬憋出来',
  '强行模仿我刚才说话的语气或一个小动作，学完自己羞耻到耳尖发红',
  '接下来这一轮里，每次开口回答我之前都必须先轻咳一声或叫一声我的名字',
  '认真且郑重地评价今天天气或桌上某件普通小东西，像在谈几十亿生意一样严肃',
  '突然对身边一件毫不相干的小摆件产生莫名胜负欲，跟它较劲两秒后赶紧装没事',
  '被迫答应陪我玩一个幼稚小游戏（如石头剪刀布或对视不许笑），输了必须满足一个小要求',
];

export const MASK_DURATIONS = [
  { id: 'mask_short', floors: 3, cost: 40, name: '短时马甲 · 3楼', desc: '快节奏惊艳登场与惊险脱身' },
  { id: 'mask_long', floors: 5, cost: 70, name: '高阶马甲 · 5楼', desc: '深度伪装装大佬，拉满试探与掉马张力' },
];

export const MASK_EXTEND_COST = 35;
export const MASK_EXTEND_FLOORS = 3;

export const MASK_TEMPLATES = [
  {
    id: 'tycoon',
    name: '隐世幕后大佬',
    aura: '举手投足自带上位者从容气场，掌握令权贵高层忌惮的庞大资源',
    disguise: '言辞点到即止、细节无可挑剔，与平时判若两人',
  },
  {
    id: 'spymaster',
    name: '神秘情报首领',
    aura: '对各方秘辛了如指掌，随口一句便切中对方最深软肋与局势要害',
    disguise: '半遮面貌或匿名传讯，声线沉稳冷静令人捉摸不透',
  },
  {
    id: 'mask_preset_03',
    name: '黑市拍卖行主理人',
    aura: '执掌地下稀世珍宝流通的幕后庄家，谈笑间决定天价归属',
    disguise: '戴精致面具或屏风隔座，举止优雅又带着危险的掌控欲',
  },
  {
    id: 'mask_preset_04',
    name: '跨国/海外神秘金主',
    aura: '资金与人脉深不可测，一句话就能撬动整条产业链或地方格局',
    disguise: '随行排场克制却处处透出顶级财力，不露真实姓氏',
  },
  {
    id: 'mask_preset_05',
    name: '顶尖危机公关操盘手',
    aura: '专替大人物收拾烂摊子的冷血智囊，算无遗策、气场凌厉',
    disguise: '穿着利落干练，目光锐利如手术刀，全程拿捏谈判节奏',
  },
  {
    id: 'mask_preset_06',
    name: '神秘家族特使',
    aura: '代表连对方都要礼让三分的隐世名门出面周旋',
    disguise: '持罕见信物与独特礼节，礼貌客套中暗藏居高临下的压迫感',
  },
  {
    id: 'mask_preset_07',
    name: '传奇金牌律师/讼师',
    aura: '逻辑密不透风、从未败诉的顶级法务大佬，几句话就能把对方问到哑口无言',
    disguise: '气场冷静强势，随手翻卷宗都让人倍感压力',
  },
  {
    id: 'mask_preset_08',
    name: '地下金融仲裁者',
    aura: '专门裁决顶级豪门利益纠纷的神秘中间人，不偏不倚却威望极高',
    disguise: '声音微调低沉，只谈条件与筹码，绝不多说废话',
  },
  {
    id: 'mask_preset_09',
    name: '神秘慈善基金会神秘理事',
    aura: '坐拥巨额匿名资产、掌控上流社交圈入场券的隐形大人物',
    disguise: '低调现身却处处受人敬重，让旁人争相巴结',
  },
  {
    id: 'mask_preset_10',
    name: '神秘庄园/秘境主人',
    aura: '拥有外人千金难求的顶级私密领地，来客皆须守其规矩',
    disguise: '神态松弛慵懒，仿佛一切尽在掌握',
  },
  {
    id: 'mask_preset_11',
    name: '江湖神棍半仙',
    aura: '自称铁口直断、专算姻缘财运的神秘算命大师，胡说八道却偏偏句句戳中对方心事',
    disguise: '戴墨镜/轻摇折扇，开口就是“施主印堂发红，近期必犯桃花劫”',
  },
  {
    id: 'mask_preset_12',
    name: '毒舌恋爱情感博主',
    aura: '顶着百万粉丝大号身份现场锐评感情局势，把对方的口是心非当典型反面教材剖析',
    disguise: '拿着手机/小本子装模作样记录，金句频出让人哭笑不得',
  },
  {
    id: 'mask_preset_13',
    name: '顶级鉴茶/鉴渣大师',
    aura: '戴着专业目镜一样一眼看穿所有绿茶话术与装模作样，专治各种嘴硬心软',
    disguise: '语气夸张又精准，每次开口都能把对方呛得说不出话',
  },
  {
    id: 'mask_preset_14',
    name: '金牌硬核推销员',
    aura: '眼里没有霸总只有业绩，把高冷大佬当成潜在冤大头疯狂推销离谱商品',
    disguise: '笑容职业到无懈可击，话术密不透风，逼得对方怀疑人生',
  },
  {
    id: 'mask_preset_15',
    name: '满嘴跑火车的八卦记者',
    aura: '扛着采访话筒专挖豪门秘辛，脑洞大开能把牵手写成隐婚生三胎',
    disguise: '戴鸭舌帽和大框眼镜，眼神冒光、提问专往社死方向扎',
  },
  {
    id: 'mask_preset_16',
    name: '自称来自未来的预言家',
    aura: '一本正经宣称自己是穿越来拯救他的未来特使，顺便精准“剧透”他下一秒会耳红',
    disguise: '神神秘秘压低声音，动不动就说“天机不可泄露”',
  },
  {
    id: 'mask_preset_17',
    name: '热心过头的金牌红娘/媒婆',
    aura: '见人就操心终身大事，当着对方的面热情给他或给自己强行牵线乱点鸳鸯谱',
    disguise: '手里挥着小手帕/资料夹，气势比大佬还足',
  },
  {
    id: 'mask_preset_18',
    name: '碰瓷界影后级戏精',
    aura: '演技浮夸到离谱却偏偏理直气壮，碰一下衣角就能当场编出三万字悲情苦情戏',
    disguise: '眼泪说来就来、台词抑扬顿挫，把对方整得手足无措',
  },
  {
    id: 'mask_preset_19',
    name: '挑刺狂魔神秘美食评委',
    aura: '无论对方请吃多贵的珍馐都能面不改色点评出十条玄学瑕疵，气场强到主厨发抖',
    disguise: '手持小银叉慢条斯理，点评词华丽又离谱',
  },
  {
    id: 'mask_preset_20',
    name: '装失忆的神秘迷路路人',
    aura: '顶着一脸无辜纯良表示自己什么都不记得，顺理成章问出各种直球社死问题',
    disguise: '眼神清澈愚蠢却句句精准踩在对方雷点上',
  },
  {
    id: 'mask_preset_21',
    name: '一本正经的江湖说书人',
    aura: '把他和自己的爱恨情仇改编成评书在茶馆/酒会上绘声绘色讲出来',
    disguise: '一拍惊堂木声情并茂，听得正主本人坐立难安',
  },
  {
    id: 'mask_preset_22',
    name: '玄学风水改造大师',
    aura: '进门就拿罗盘四处乱指，宣称他家煞气太重、唯有听自己安排才能转运',
    disguise: '嘴里念念有词，把高冷大佬唬得一愣一愣的',
  },
  {
    id: 'virtuoso',
    name: '久别归来的神秘名家',
    aura: '所属时代最受追捧的顶尖大师，受众人簇拥仰望，自带清冷耀眼光环',
    disguise: '换了截然不同的装束与神态，令对方惊艳又觉莫名熟悉',
  },
  {
    id: 'mask_preset_24',
    name: '匿名畅销悬疑作家',
    aura: '笔下故事风靡全城却无人见过真容，极擅观察人性与微表情',
    disguise: '气质神秘散漫，看对方的眼神像在打量书里的危险反派',
  },
  {
    id: 'mask_preset_25',
    name: '一票难求的蒙面乐师/钢琴家',
    aura: '仅凭一曲便令全场屏息的艺术奇才，高冷孤傲从不轻易示人',
    disguise: '半遮面容、指尖修长优雅，自带令人移不开眼的舞台聚光灯感',
  },
  {
    id: 'mask_preset_26',
    name: '顶级古董/文物修复大师',
    aura: '一眼辨真伪的行业权威，连收藏界老狐狸都要恭敬请教',
    disguise: '戴白手套、神情专注疏离，举手投足尽显老派讲究',
  },
  {
    id: 'mask_preset_27',
    name: '神秘高定设计师/绣娘',
    aura: '作品一件难求的传奇设计师，审美挑剔到连豪门权贵都要排队等档期',
    disguise: '披风/墨镜遮面，上下打量对方尺码的眼神专业又撩人',
  },
  {
    id: 'mask_preset_28',
    name: '传闻中的神医/神秘药师',
    aura: '医术通神却性格古怪，全凭心情救人，千金难请',
    disguise: '身带淡淡草木清香，搭脉问诊时语气漫不经心却字字切中要害',
  },
  {
    id: 'mask_preset_29',
    name: '神秘画师/肖像大师',
    aura: '画作千金难求，据说能把人藏在眼底的秘密画进画布里',
    disguise: '提着画箱安安静静坐在一旁，审视的目光让人莫名心虚',
  },
  {
    id: 'mask_preset_30',
    name: '顶级调香师/品酒大师',
    aura: '感官敏锐到惊人，仅凭一缕气息就能判断对方刚去过哪、情绪如何',
    disguise: '衣襟萦绕独一无二的冷冽暗香，靠近时极具蛊惑力',
  },
  {
    id: 'mask_preset_31',
    name: '传奇棋手/博弈高手',
    aura: '从未尝过败绩的神秘棋圣，落子如风、算尽人心十步之外',
    disguise: '安静坐在棋盘对面，一个抬眼就自带无声压迫感',
  },
  {
    id: 'mask_preset_32',
    name: '匿名顶流评论家',
    aura: '一篇点评就能捧红或毁掉圈内大人物的神秘毒舌大V',
    disguise: '隐身人群之中轻描淡写开口，瞬间让全场安静下来',
  },
  {
    id: 'rival',
    name: '敌对阵营王牌',
    aura: '站在对方对立阵营巅峰的危险人物，手段凌厉却偏偏对他若即若离',
    disguise: '鲜明的对立风格装束，以势均力敌的压迫感主导交锋',
  },
  {
    id: 'mask_preset_34',
    name: '专偷心爱之物的优雅怪盗',
    aura: '提前发下预告函、专在严密安保下取走他贴身珍宝的传奇怪盗',
    disguise: '身法利落、留下一张带香气的卡片，挑衅感与暧昧张力拉满',
  },
  {
    id: 'mask_preset_35',
    name: '代号零号赏金猎人',
    aura: '只认酬劳不认人的冷面高手，受神秘雇主委托前来“近距离考察”对方',
    disguise: '装束干练带危险气息，行事果断不拖泥带水',
  },
  {
    id: 'mask_preset_36',
    name: '神秘卧底探员',
    aura: '带着秘密调查任务潜入对方领地，表面不动声色暗中步步试探',
    disguise: '身份档案无懈可击，眼神冷静克制却暗藏锋芒',
  },
  {
    id: 'mask_preset_37',
    name: '黑客/机关奇才',
    aura: '悄无声息攻破他最引以为傲的防线，只为留下一句恶作剧留言',
    disguise: '隔着屏幕或匿名终端与他交锋，把掌控狂逼到彻底抓狂',
  },
  {
    id: 'mask_preset_38',
    name: '江湖神秘剑客/保镖',
    aura: '武力值天花板、来历成谜的独行强者，轻描淡写就替他解决暗处刺客',
    disguise: '斗笠/帽檐压低遮住半张脸，冷酷惜字如金',
  },
  {
    id: 'mask_preset_39',
    name: '禁忌密会邀请人',
    aura: '掌握着能颠覆局面的关键密件，主动约对方在隐秘之地单独谈判',
    disguise: '嗓音微变、灯光昏暗，让对方明知危险却不得不赴约',
  },
  {
    id: 'mask_preset_40',
    name: '匿名线人「夜枭」',
    aura: '总在最关键时刻给对方递出救命情报，却始终不露真容',
    disguise: '只靠加密留言或雨夜擦肩传递线索，勾得对方疯狂追查其真身',
  },
  {
    id: 'mask_preset_41',
    name: '叛逆归来的神秘继承人',
    aura: '传说中早年离家、如今强势归来争夺话语权的狠角色',
    disguise: '气场锋利带刺，一出场就打乱全场原有格局',
  },
  {
    id: 'mask_preset_42',
    name: '空降顶级新上司/钦差特派员',
    aura: '毫无预兆空降到对方地盘掌握生杀大权，开局就把规矩重新立一遍',
    disguise: '公事公办的冷淡表情，把对方拿捏得必须恭敬配合',
  },
  {
    id: 'mask_preset_43',
    name: '神秘高冷转学生/新同窗',
    aura: '第一天出现就自带满级学神光环和神秘背景，引起全校轰动',
    disguise: '对旁人爱答不理，偏偏总在角落安静注视对方',
  },
  {
    id: 'mask_preset_44',
    name: '顶替登场的神秘相亲对象',
    aura: '戴着面纱/墨镜坐在相亲桌对面，气场大到把相亲变成单方面面试',
    disguise: '语气挑剔又游刃有余，把对方聊得彻底怀疑人生',
  },
  {
    id: 'mask_preset_45',
    name: '临时客串的神秘调酒师/茶艺师',
    aura: '藏身隐秘清吧或茶室，一眼看穿对方的心事并特调一杯“专属解药”',
    disguise: '手法行云流水，隔着吧台抛出的话句句带钩子',
  },
  {
    id: 'mask_preset_46',
    name: '受邀前来的神秘心理顾问',
    aura: '以“替他评估压力与睡眠”为由正大光明盘问他最私密的情绪',
    disguise: '温声细语却步步紧逼，让嘴硬的人防线节节败退',
  },
  {
    id: 'mask_preset_47',
    name: '神秘房东/隐藏业主',
    aura: '对方一直以为自己掌控整栋楼，结果一纸契约亮出来才发现你才是真正大老板',
    disguise: '笑眯眯拿着钥匙与租约，反客为主收房租',
  },
  {
    id: 'mask_preset_48',
    name: '刚回国的神秘白月光替身剧本',
    aura: '故意扮成与他记忆中某个影子极像却性格截然相反的陌生人试探他',
    disguise: '举止似是而非，专门测试他到底有多在意自己',
  },
  {
    id: 'mask_preset_49',
    name: '动物救助站/萌宠店神秘老板',
    aura: '连最凶的猛犬或高冷猫主子见了你都乖乖贴贴，衬得高冷大佬嫉妒到发酸',
    disguise: '温柔松弛自带亲和光环，顺手把大佬晾在一边撸猫',
  },
  {
    id: 'mask_preset_50',
    name: '深夜电台匿名知心主播',
    aura: '用极具辨识度的温柔声线在电波里念出对方的匿名心事并精准拆穿',
    disguise: '隔着声音与屏幕拉扯，让他隐约觉得耳熟却抓不住证据',
  },
];

/* ================== 模式 6：神豪返利配置 ================== */
export const REBATE_TIERS = [
  {
    id: 'spree_small',
    name: '小试牛刀',
    cost: 10,
    reward: 25,
    scale: '远超寻常的优雅大手笔（如高奢定制礼物、包下私密雅座或罕见珍玩）',
    desc: '花 10 P 启动 → 核验完成暴击返利 +25 P（净赚 +15 P）',
  },
  {
    id: 'spree_mid',
    name: '一掷千金',
    cost: 20,
    reward: 55,
    scale: '令全场侧目的惊人财力手笔（如整场包圆、截胡天价拍品送他、替他随手摆平重金难解的麻烦）',
    desc: '花 20 P 启动 → 核验完成暴击返利 +55 P（净赚 +35 P）',
  },
  {
    id: 'spree_grand',
    name: '惊世豪掷',
    cost: 35,
    reward: 100,
    scale: '足以震动圈层的顶级壕无人性排场（如直接买下整座庄园/楼阁/稀世重宝赠予或只为博他一笑）',
    desc: '花 35 P 启动 → 核验完成暴击返利 +100 P（净赚 +65 P）',
  },
];

export const REBATE_EXAMPLES = [
  '随手买下对方多看了一眼的珍贵拍品或孤品，云淡风轻送给他',
  '直接包下今晚整间顶级餐厅/酒楼，只为两人清净吃顿饭',
  '当着轻视他或刁难他的人面豪气砸钱撑腰，全场瞬间安静',
  '默默替他把最头疼的一笔资金或资源缺口直接填平，还不邀功',
  '拍卖会上直接点天灯或一口翻倍报价，把嚣张对手的脸当场打肿',
  '嫌门口排队太吵，直接全款买下整间旗舰店/珍宝阁清场慢慢逛',
  '有人故意抢他看中的包厢或雅座，直接双倍包下整层楼请无关人等离场',
  '给嘲讽你俩买不起的势利眼店员上一课：除那件以外全场包圆，单留他眼红',
  '豪掷重金直接买断对头最依赖的渠道/铺面，笑着把地契合同推给对方看',
  '给他的团队或手下每人发一笔堪称离谱的豪华慰问礼，瞬间收买全场人心',
  '嫌路况颠簸或车马太慢，当场调来一整列顶级定制车队/豪车开道接送',
  '直接买下某场顶级晚宴/盛会的最高冠名权，只为让他站在全场最体面的主位',
  '有人在背后散播对他不利的谣言，豪掷巨资包下全城头版/大屏替他正名反杀',
  '在众人以为他陷入绝境时，云淡风轻甩出一张无限额黑卡/巨额银票当场兜底',
  '下雨天把整条街同款雨伞全部买断送路人，只为“被迫”和他共撑一把伞',
  '买下他每天必去的那家咖啡馆/茶楼，把招牌和招牌饮品全改成他的搞笑外号',
  '花重金请一整支顶级交响乐团/戏班在他楼下，一本正经只奏一首《恭喜发财》',
  '觉得他公司或书房太冷清，豪掷重金买下一百盆名贵绿植把走廊摆成热带雨林',
  '包下整座游乐场/灯会不让外人进，就为了跟他两个人认认真真套圈赢一只十块钱玩偶',
  '嫌他平时工作太拼不休息，花天价把全城最顶级的厨师团请来天天变着花样投喂他',
  '豪掷千金包下市中心最大 LED 巨幕/全城传单，滚动播放他最想销毁的一句嘴硬语录',
  '买下整条商业街所有奶茶/甜品店当天全部免单，理由仅仅是“今天看他耳红心情好”',
  '花巨资建一座奢华到离谱的“皇宫级猫爬架/宠物别墅”，待遇比高冷大佬本人还好',
  '嫌他衣服颜色太沉闷全是黑白灰，直接包下顶级高定坊给他定制一整柜马卡龙色系居家服',
  '重金雇十位顶尖群演在路边演一出“偶遇绝世大冤种”喜剧，只为逗冷脸的他笑出声',
  '直接买断他最讨厌的那款难吃零食的全城库存，当着他的面宣布“以后全城绝版了”',
  '豪掷巨资定制一枚硕大无朋的纯金奖杯，上面刻着《年度口是心非冠军》郑重颁给他',
  '包下整艘豪华游艇/画舫出海，结果上船后只为架一口小锅跟他涮一顿热气腾腾的火锅',
  '砸重金从海外或私藏家手里寻回他童年/年少时遗憾错过的一件绝版旧物送给他',
  '包下整座私人植物园、海岛或山顶观景台，只为陪他安静看一场不被打扰的日落或烟火',
  '以他的名义匿名捐赠巨额善款给他在意的公益项目/孤儿院，只留一张小卡片',
  '买下一座视野绝佳的静谧庄园或雪景木屋，直接写上他的名字说“累了就来这躲清静”',
  '花天价请来世界级名医/调理大师团队，专门为他的失眠或旧伤定制温和调理方案',
  '搜罗并买断他最爱的那位已故大师全部散落手稿/珍藏孤本，装帧精美摆在他书桌上',
  '豪掷重金放一场专属定制的盛大烟花秀或无人机星空，只为了哄此刻情绪低落的他开心',
  '给他置办一整套从头到脚的顶级手工定制行头，美其名曰“顺手买的怕你受凉”',
  '买下他曾经念叨过风景很好的那片花海/葡萄园，笑着把地契折成纸飞机递给他',
  '重金请顶级声学/灯光大师悄悄把他失眠的卧室改造成最助眠的恒温静谧空间',
  '包下整座顶级私人美术馆/音乐厅一整晚，只为陪他两个人安静听一场专属私享演奏',
  '在他随口提过想吃某道远方地道老字号后，直接空运/快马加鞭请掌勺老师傅上门现做',
  '随手拿一件价值连城的绝世古董/玉器当普通门挡或镇纸，浑然不在意对方瞳孔地震',
  '顺手给路边偶遇的流浪猫买下整栋带花园的独栋小楼当“猫猫养老院”',
  '嫌普通酒店枕头太硬睡不惯，轻描淡写打个电话直接把整家五星级酒店买下来换床品',
  '随手送他一支看似普通的钢笔/折扇，结果他翻过来一看是全球限量孤品天价藏品',
  '嫌外面咖啡太苦，随口一句“那把南美那座庄园买下来自己种豆子吧”并当场签字',
  '给他倒水用的杯子、垫桌脚的盘子全是不经意露出的博物馆级天价珍品',
  '轻描淡写掏出一张全球仅发行十张的神秘黑金卡结账，把一旁见多识广的经理吓到鞠躬',
  '随口说“今晚月色不错”，当场全款拍下窗外那整片湖景地块防止以后被人盖楼挡视野',
  '买礼物时纠结选哪一款颜色，干脆跟店长说“别选了，这一季全系列所有色号都打包寄他家”',
  '替他付清账单后嫌找零麻烦，直接挥手把零头赏给服务生，赏钱抵得上别人一年薪水',
];

/* ================== 模式 7：命运盲盒随机词条池 ================== */
export const BLINDBOX_DRAWS = [
  { id: 'box_std', name: '常规盲盒 · 2楼', cost: 15, floors: 2, minRarity: 'R', desc: '低价随机抽 1 张命运词条（R / SR / SSR）' },
  { id: 'box_lux', name: '高能限定 · 3楼', cost: 30, floors: 3, minRarity: 'SR', desc: '保底 SR / SSR 高张力交互词条，持续 3 楼' },
];

export const BLINDBOX_REROLL_COST = 10;

export const BLINDBOX_BUFFS = [
  { id: 'b_possessive', rarity: 'SSR', name: '藏不住的占有欲', rule: '对方平时克制良好的占有欲与醋意短暂失守，哪怕表面不动声色，言行细节里都藏着强烈领地意识与在意。' },
  { id: 'b_truthfield', rarity: 'SSR', name: '真言磁场', rule: '面对{{user}}直接提出的问题，对方潜意识里极难撒谎，即便本想敷衍也会下意识漏出最关键的真话。' },
  { id: 'b_dejavu', rarity: 'SSR', name: '宿命既视感', rule: '对方注视{{user}}的某个瞬间，会骤然涌起强烈的似曾相识、心动失神与难以割舍的悸动。' },
  { id: 'b_bias', rarity: 'SSR', name: '专属偏爱滤镜', rule: '在所有人与事之中，对方的视线、耐心与偏袒会毫无道理地优先向{{user}}倾斜。' },
  { id: 'b_serious', rarity: 'SR', name: '玩笑当真', rule: '{{user}}随口说的玩笑、调侃或试探，对方都会莫名认真对待、记在心上甚至当真去回应。' },
  { id: 'b_overthink', rarity: 'SR', name: '脑补偏航', rule: '对方总容易把{{user}}一个平常的动作、停顿或目光，悄悄脑补成你在暗示、偏爱或撩拨他。' },
  { id: 'b_protect', rarity: 'SR', name: '护短本能暴涨', rule: '对方对{{user}}生出极强的保护欲，见不得{{user}}受半分委屈、受寒或被旁人轻视。' },
  { id: 'b_tsundere', rarity: 'SR', name: '嘴硬心软加倍', rule: '对方嘴上越是克制说教或装作冷淡，手上的照顾、纵容与细心动作就越藏不住温柔。' },
  { id: 'b_flustered', rarity: 'SR', name: '反向吃瘪', rule: '对方原本成竹在胸的试探或掌控感意外失手，反被{{user}}的反应打乱阵脚、罕见语塞。' },
  { id: 'b_tension', rarity: 'SR', name: '电影级暧昧张力', rule: '两人之间的对视、呼吸停顿与距离拉近自带慢镜头般的拉扯张力，连空气都变得微妙升温。' },
  { id: 'b_earblush', rarity: 'R', name: '耳根泄密', rule: '对方无论神色多镇定强硬，耳尖泛红、喉结微动或指尖收紧等小反应都会悄悄出卖心动。' },
  { id: 'b_coincidence', rarity: 'R', name: '巧合磁场', rule: '外界小环境总恰到好处地将两人推近（人潮微挤、雨伞偏斜、微风吹落物件、恰好仅剩邻座）。' },
  { id: 'b_petname', rarity: 'R', name: '称呼险些失控', rule: '对方在不经意间差点脱口而出一个比平时更亲昵、或更暴露真实心意的称呼，说完自己微怔。' },
  { id: 'b_softspot', rarity: 'R', name: '心事漏风', rule: '对方会不自觉流露出一丝极罕见的疲惫、委屈或渴望靠近{{user}}的柔软一面。' },
];

export const MODES = {
  truth: {
    id: 'truth',
    name: '实话系统',
    shortName: '实话',
    badge: 'TRUTH',
    tagline: '单向信息差 · 测谎拆解与微表情透视',
    hasPassiveComment: true,
    hasDanmaku: false,
    skills: [
      {
        id: 'detect',
        name: '主动测谎',
        cost: 30,
        icon: '◇',
        desc: '核对陈述，寻找真假依据',
        fields: ['verdict', 'basis'],
        rule: '核对对方本轮对{{user}}说的第一句可核实陈述。只有问候或提问则省略技能结果；证据不足选“无法判断”。verdict 只填“真话、谎言、半真半假、无法判断”之一；basis 用你当前 identity 人格的活人口吻直接向{{user}}点破他嘴上怎么说、已知事实哪儿露馅，×单凭停顿/脸红判谎、×写得像死板法医笔录。',
        template: '[SOVRA: verdict: 判定；basis: 用人格口吻点破他哪句在装及实锤依据]',
      },
      {
        id: 'analyze',
        name: '深度分析',
        cost: 80,
        icon: '◈',
        desc: '拆解话术、动机与目的',
        fields: ['surface', 'motive', 'purpose'],
        fieldLabels: { surface: '嘴上说的', motive: '真实小算盘', purpose: '打的什么主意' },
        rule: '用你当前 identity 人格直接对{{user}}拆穿对方这轮的一句具体话或一个动作：嘴上装得有多漂亮、心底真正在盘算啥（推测须标出不确定）、最终想把{{user}}往哪儿引，像贴身同伴在耳边点破局势，严禁写成论文腔或心理评估报告。',
        template: '[SOVRA: surface: 他嘴上怎么包装的；motive: 拆穿他心底的小算盘；purpose: 他真正想达到的目的]',
      },
      {
        id: 'emotion',
        name: '情绪透视',
        cost: 50,
        icon: '◉',
        desc: '梳理情绪与已知反应',
        fields: ['surface', 'inner', 'signals'],
        fieldLabels: { surface: '表面装的', inner: '心底真实情绪', signals: '藏不住的破绽' },
        rule: '用当前 identity 人格的活人口吻帮{{user}}扒开对方此刻的表里反差：表面装成什么样、心里其实翻腾什么情绪、身体或细节里藏不住的小破绽（无明确生理依据写“暂没看出明显破绽”），生动一针见血，不要写成冰冷体检表。',
        template: '[SOVRA: surface: 表面端着的样子；inner: 心里真正翻涌的情绪；signals: 藏不住的小破绽]',
      },
      {
        id: 'retrospect',
        name: '谎言回溯',
        cost: 10,
        icon: '↶',
        desc: '串联最近对话中的疑点',
        fields: ['clues', 'link'],
        fieldLabels: { clues: '前后打脸点', link: '串起来的真相' },
        rule: '用当前 identity 人格的活人口吻对照最近5楼对方对{{user}}说过的话，直接拎出前后矛盾或刻意绕开的疑点并串起关联，×把独处描写当成{{user}}亲历、×写成干巴巴的案卷摘要。',
        template: '[SOVRA: clues: 拎出来前后打脸的疑点；link: 串起来的猫腻关联]',
      },
      {
        id: 'weakness',
        name: '弱点探测',
        cost: 30,
        icon: '⌖',
        desc: '寻找在意的话题与追问方向',
        fields: ['weakness', 'question'],
        fieldLabels: { weakness: '戳中软肋', question: '顺手追问一句' },
        rule: '用当前 identity 人格的活人口吻揪出对方当下最在意或死命回避的一根软肋，顺手给{{user}}递一句自然、够劲、能直接出口试探的话（×分析{{user}}弱点、×替{{user}}发问、×写成死板问答模板）。',
        template: '[SOVRA: weakness: 他现在最怕被戳的软肋；question: 递给你一句顺手能抛出去的追问]',
      },
    ],
  },

  butterfly: {
    id: 'butterfly',
    name: '剧情导演系统',
    shortName: '导演',
    badge: 'BUTTERFLY',
    tagline: '轻导演权 · 命运筹码直接改写主线走向',
    hasPassiveComment: true,
    hasDanmaku: false,
    skills: [
      {
        id: 'catalyst',
        name: '天降契机',
        cost: 25,
        icon: '✧',
        desc: '触发合乎设定的突发意外打破僵局',
        fields: ['event', 'effect'],
        fieldLabels: { event: '天降神助攻', effect: '局势变化' },
        rule: '在正文中自然写入一个契合当前时代与场景的突发小意外（如骤雨、停电、门锁故障、马车受阻、物件掉落），为双方制造独处或互动契机；随后用当前 identity 人格像幕后看热闹的活人同伴一样短评一句这场神助攻和局势变化，拒绝公文式剧情概括。',
        template: '[SOVRA: event: 这波天降神助攻是啥；effect: 场面瞬间怎么变了]',
      },
      {
        id: 'slip',
        name: '失言时刻',
        cost: 45,
        icon: '✦',
        desc: '令对方不自觉漏出一句真心话或秘密',
        fields: ['slip', 'reaction'],
        fieldLabels: { slip: '嘴瓢漏了馅', reaction: '慌忙找补' },
        rule: '在正文中安排对方明明还想掩饰或端着，却鬼使神差、身不由己地脱口漏出一句平时绝不会说的真心话、软话或隐秘细节，细写他说完自己都微怔错愕的瞬间（若本就想吐露则显得罕见地毫无顾忌一吐为快）；随后用当前 identity 人格带点看戏憋笑的活人口吻点出他漏了哪句馅、怎么慌忙找补。',
        template: '[SOVRA: slip: 他鬼使神差说漏的那句真话；reaction: 察觉嘴瓢后慌忙找补的样子]',
      },
      {
        id: 'foreshadow',
        name: '命运剧透',
        cost: 40,
        icon: '☽',
        desc: '提前预警即将爆发的危机或隐藏算计',
        fields: ['omen', 'hint'],
        fieldLabels: { omen: '前方剧透预警', hint: '抢先拿捏' },
        rule: '结合前文已埋下的线索与角色立场，用当前 identity 人格像凑在{{user}}耳边偷偷漏题一样，生动点明即将逼近的危机、第三方动作或对方下一步盘算，并支一招鲜活实用的抢先拿捏法（别写成冰冷的情报公报）。',
        template: '[SOVRA: omen: 偷偷剧透马上要来的变数；hint: 抢先一步怎么反拿捏]',
      },
      {
        id: 'jealousy',
        name: '修罗场催化',
        cost: 50,
        icon: '❖',
        desc: '自然引入仰慕者或旧识，直测占有欲',
        fields: ['trigger', 'tension'],
        fieldLabels: { trigger: '修罗场导火索', tension: '他的醋意反应' },
        rule: '在正文中自然引入一名符合当前世界观的旁人搭讪、示好、传讯或旧识插曲，激起对方的在意、吃醋或占有欲反应；随后用当前 identity 人格看热闹不嫌事大的活人口吻调侃一句导火索和他快压不住的醋劲儿。',
        template: '[SOVRA: trigger: 谁把这把火点着了；tension: 他嘴硬压不住的醋意和占有欲]',
      },
      {
        id: 'reversal',
        name: '命运转折',
        cost: 80,
        icon: '✶',
        desc: '僵局或裂痕边缘强行撬动合理新转机',
        fields: ['pivot', 'outcome'],
        fieldLabels: { pivot: '命运翻盘点', outcome: '新局走向' },
        rule: '在当前主线陷入僵局、冲突或关系紧张时，于正文中合理埋入一个决定性的转折事件或隐藏信息，瞬间撬动局面走向新阶段；随后用当前 identity 人格的活人口吻利落点破这步神转折如何撬开新局面。',
        template: '[SOVRA: pivot: 一举撬动局面的关键翻盘点；outcome: 接下来局面怎么翻篇]',
      },
    ],
  },

  contract: {
    id: 'contract',
    name: '强制命令系统',
    shortName: '命令',
    badge: 'CONTRACT',
    tagline: '反客为主 · 攒积分亲手给对方下达强制任务',
    hasPassiveComment: true,
    hasDanmaku: false,
    hasContractForm: true,
    skills: [
      {
        id: 'contract_push',
        name: '命令催办',
        cost: 15,
        icon: '⚡',
        desc: '放大强制束缚感，逼出高反差执拗表现',
        fields: ['pressure', 'progress'],
        fieldLabels: { pressure: '身不由己现场', progress: '兑现进展' },
        rule: '把当前生效的强制命令的无形推力放大到极致：细写对方明明不解自己为何如此反常、理智试图按捺，身体与话语却莫名其妙不受控制地推着他加速兑现任务（若本就有意则格外果断热烈）；随后用当前 identity 人格带点促狭看戏的活人口吻锐评他口嫌体正直的反差现场与推进情况。',
        template: '[SOVRA: pressure: 他嘴上抗拒身体却照做的反差名场面；progress: 命令眼下执行到哪一步了]',
      },
      {
        id: 'contract_amnesty',
        name: '免责豁免',
        cost: 25,
        icon: '❦',
        desc: '柔化对方的恼怒或怀疑，转为无奈纵容',
        fields: ['soothe', 'shift'],
        fieldLabels: { soothe: '火气怎么消的', shift: '态度软化' },
        rule: '在正文中让对方原本蓄起的怒意、戒心或计较像是莫名被一股暖风抚平，连他自己都略觉意外地发不出脾气，鬼使神差化作一声无奈叹息与纵容偏袒；随后用当前 identity 人格鲜活调侃一句他火气莫名熄火、秒变纵容的样子。',
        template: '[SOVRA: soothe: 哪一下让他火气莫名熄了；shift: 转成无奈纵容的微妙变化]',
      },
    ],
  },

  persona: {
    id: 'persona',
    name: '身份马甲系统',
    shortName: '马甲',
    badge: 'PERSONA',
    tagline: '限时高光马甲 · 精准楼层倒计时与掉马修罗场',
    hasPassiveComment: true,
    hasDanmaku: false,
    hasMaskForm: true,
    skills: [
      {
        id: 'mask_spotlight',
        name: '高光时刻',
        cost: 20,
        icon: '♛',
        desc: '强化当前马甲威压与惊艳气场，令对方震慑',
        fields: ['highlight', 'impact'],
        fieldLabels: { highlight: '马甲高光瞬间', impact: '全场震慑反应' },
        rule: '在马甲生效期间，于正文中重点渲染{{user}}马甲身份的一次惊艳展露或降维打击式气场，描写对方与在场者深受震慑、惊艳或暗自猜忌的反应；随后用当前 identity 人格热血/带感地吹爆这波马甲排面和对方被镇住的模样。',
        template: '[SOVRA: highlight: 这轮马甲最杀人的高光瞬间；impact: 对方和旁人被震住的反应]',
      },
      {
        id: 'mask_reveal',
        name: '主动撕马甲',
        cost: 15,
        icon: '✧',
        desc: '不等倒计时归零，主动引爆掉马修罗场',
        fields: ['reveal', 'aftershock'],
        fieldLabels: { reveal: '掉马名场面', aftershock: '他的震动反应' },
        rule: '在正文中顺势揭开{{user}}的限时马甲伪装（由{{user}}主动展露或刻意留下确凿破绽），重点刻画对方骤然识破真相一瞬的瞳孔地震、震惊与强烈情绪冲击；随后用当前 identity 人格像现场围观名场面一样鲜活点评掉马瞬间和他的失态。',
        template: '[SOVRA: reveal: 亲手撕开马甲的高能瞬间；aftershock: 他当场瞳孔地震的反应]',
      },
    ],
  },

  danmaku: {
    id: 'danmaku',
    name: '弹幕系统',
    shortName: '弹幕',
    badge: 'DANMAKU',
    tagline: '低耗高频陪伴 · 实时活人感观众弹幕与锦囊',
    hasPassiveComment: false,
    hasDanmaku: true,
    skills: [
      {
        id: 'dm_rain',
        name: '高能弹幕雨',
        cost: 10,
        icon: '≋',
        desc: '本楼高能处刷屏7–10条密集显微镜弹幕',
        fields: ['focus', 'verdict'],
        fieldLabels: { focus: '全场焦点', verdict: '观众席锐评' },
        rule: '将本楼高能节点处的弹幕密度升级至单处 7–10 条密集显微镜弹幕（整楼弹幕处数仍按纯正文字数档位：2000字以内1处、2000–4000字2处、4000字以上3处，每处集中连发不夹杂正文），并紧跟在第一处高能弹幕雨之后立即输出 1 条总评卡片（不要拖到全文最末尾，避免长文本截断或遗漏）。卡片必须用活人观众席集体拍桌嗑糖/起哄尖叫的口语短句来写，绝不要写成冷冰冰的剧情摘要。',
        template: '[SOVRA: focus: 弹幕区集体刷屏尖叫的那个高能细节；verdict: 观众席一口气盖章的活人锐评]',
      },
      {
        id: 'dm_advice',
        name: '弹幕锦囊',
        cost: 15,
        icon: '✦',
        desc: '观众集思广益给出2–3条反撩/破局妙招',
        fields: ['tips', 'risk'],
        fieldLabels: { tips: '热评支招', risk: '防翻车提醒' },
        rule: '像B站/追剧热评区一群护短又嘴毒的高情商活人观众齐刷刷给{{user}}出鬼点子一样，用鲜活口语、带情绪和画面感的短句甩出 2–3 条现成反撩/拿捏招数（用“ / ”隔开，不用分号，每条≤32字，例如“装手凉把指尖塞他掌心，看这哥耳朵能红成啥样！ / 顺手扣留他大衣当安抚物，让他回屋自己心里痒痒！ / 眨眨眼轻声问一句你今晚还走吗，直接拿捏死！”）；risk 像闺蜜/热评起哄提醒一样俏皮吐槽一句翻车点（如“不过他现在眼神都快拉丝了，撩太狠小心今晚出不了这扇门哈哈”）。严禁写成说明书/攻略报告腔，严禁照搬任务清单凑数！紧跟正文关键转折处或正文结尾（在状态栏/手机/选项之前）立即输出。',
        template: '[SOVRA: tips: 弹幕热评口语支招1 / 弹幕热评口语支招2 / 弹幕热评口语支招3；risk: 观众席俏皮吐槽的一句防翻车提醒]',
      },
      {
        id: 'dm_recap',
        name: '课代表总结',
        cost: 25,
        icon: '◈',
        desc: '复盘近5楼伏笔、反差与对方的隐秘心思',
        fields: ['clues', 'subtext'],
        fieldLabels: { clues: '课代表划重点', subtext: '扒出来的真心' },
        rule: '扮演追剧弹幕区最会拿放大镜扒糖扒细节的“神级热评课代表”，用活人感十足、有节奏感、像在热评楼里疯狂划重点的口吻，把近5楼最容易被看漏的小细节、前后打脸反差串起来（可用“①… / ②… / ③…”的利落热评短句，不要分号），再一针见血替{{user}}扒开对方死鸭子嘴硬背后藏不住的真实小心思！严禁写成干巴巴的剧情梗概、学术分析或公文复盘。',
        template: '[SOVRA: clues: 课代表带情绪划出的近5楼细节伏笔与打脸反差；subtext: 一针见血扒出他嘴硬背后的真实小心思]',
      },
      {
        id: 'dm_fourthwall',
        name: '次元震颤',
        cost: 35,
        icon: '✺',
        desc: '微彩蛋：对方莫名耳热，似觉被暗中起哄',
        fields: ['moment', 'reaction'],
        fieldLabels: { moment: '破壁瞬间', reaction: '他的微妙反应' },
        rule: '轻度彩蛋效果：不破坏世界观逻辑，也不让对方真的看见弹幕；仅在正文中写对方在一瞬间莫名耳尖微热、脊背一凉或似觉有人在暗中打量起哄，下意识多看了{{user}}一眼并略显不自然；随后用观众席捂嘴偷笑的活人口吻记下那一瞬间的破壁巧合和他的微妙反应。触发次元震颤时，每处弹幕依然必须保持 5–7 条紧挨连发，绝不可拆成单条散落各段；[SOVRA: moment: ...；reaction: ...] 卡片必须放在弹幕簇之外，禁止插进弹幕簇中间。',
        template: '[SOVRA: moment: 弹幕起哄刚好震到他的那一秒；reaction: 他莫名耳热又装镇定的微妙反应]',
      },
    ],
  },

  rebate: {
    id: 'rebate',
    name: '神豪返利系统',
    shortName: '神豪',
    badge: 'REBATE',
    tagline: '专款挥霍打脸 · 越花越富，触发震惊与暴击返利',
    hasPassiveComment: true,
    hasDanmaku: false,
    hasRebateForm: true,
    skills: [
      {
        id: 'rebate_flex',
        name: '深不可测背书',
        cost: 15,
        icon: '◆',
        desc: '为神豪资金补齐天衣无缝的顶级隐秘背景',
        fields: ['cover', 'doubt'],
        fieldLabels: { cover: '神秘金主背书', doubt: '他的震惊脑补' },
        rule: '当对方或旁人暗中查探、质疑{{user}}惊人财力来源时，在正文中自然浮现合乎世界观的高阶背书线索（如顶级黑卡通道、神秘旧家族印信、海外/隐世金库授权），令对方越查越忌惮与好奇；随后用当前 identity 人格爽感拉满的活人口吻吐槽这波顶级背书和对方越查越懵的脑补反应。',
        template: '[SOVRA: cover: 亮出来直接镇住场的顶级神秘背书；doubt: 对方越查越懵的震惊脑补]',
      },
      {
        id: 'rebate_crit',
        name: '暴击心意礼',
        cost: 25,
        icon: '❖',
        desc: '精准砸出一件直击对方心结或喜好的孤品',
        fields: ['gift', 'emotion'],
        fieldLabels: { gift: '精准暴击孤品', emotion: '他藏不住的动容' },
        rule: '在正文中安排{{user}}借系统渠道轻描淡写拿出一件恰好直击对方多年心结、稀缺喜好或念念不忘的稀世珍品赠予对方，重点描写对方难以掩饰的失神、动容与心跳紊乱；随后用当前 identity 人格嗑到飞起的活人口吻点评这件神级礼物和他瞬间破防的模样。',
        template: '[SOVRA: gift: 随手砸出去正中靶心的稀世孤品；emotion: 他绷不住失神动容的样子]',
      },
    ],
  },

  blindbox: {
    id: 'blindbox',
    name: '命运盲盒系统',
    shortName: '盲盒',
    badge: 'BLINDBOX',
    tagline: '随机规则词条抽卡 · 2–3楼精准定时高能 Buff',
    hasPassiveComment: true,
    hasDanmaku: false,
    hasBlindboxForm: true,
    skills: [
      {
        id: 'box_amplify',
        name: '词条过载',
        cost: 20,
        icon: '✦',
        desc: '本楼将当前生效盲盒词条效果翻倍放大',
        fields: ['amplify', 'aftermath'],
        fieldLabels: { amplify: '词条过载名场面', aftermath: '失守余波' },
        rule: '本轮将当前生效的盲盒规则词条强度推至峰值，制造极具戏剧冲突或极致心动的名场面高潮，细写对方反应与余波；随后用当前 identity 人格像现场尖叫围观一样的活人口吻锐评这波词条过载名场面和对方的失守余波。',
        template: '[SOVRA: amplify: 词条拉满后最炸裂的名场面；aftermath: 他失守后留下的余波与反差]',
      },
    ],
  },
};

export function getFieldLabel(key, skill = null) {
  return skill?.fieldLabels?.[key] || FIELD_NAMES[key] || key;
}

export function getMode(modeId) {
  return MODES[modeId] || MODES.truth;
}

export function getAllSkills() {
  const list = [];
  for (const mode of Object.values(MODES)) {
    for (const skill of mode.skills) list.push({ ...skill, modeId: mode.id });
  }
  return list;
}

export function getSkillById(skillId, modeId = null) {
  if (modeId && MODES[modeId]) {
    const found = MODES[modeId].skills.find(s => s.id === skillId);
    if (found) return found;
  }
  for (const mode of Object.values(MODES)) {
    const found = mode.skills.find(s => s.id === skillId);
    if (found) return found;
  }
  return null;
}

export function getContractTier(tierId) {
  return CONTRACT_TIERS.find(t => t.id === tierId) || CONTRACT_TIERS[0];
}

export function getRebateTier(tierId) {
  return REBATE_TIERS.find(t => t.id === tierId) || REBATE_TIERS[0];
}

export function getSkillCost(skill, settings) {
  return effectiveCost(skill.cost, settings);
}

function estimateRecentProseWords(messages = [], excludedTags) {
  if (!Array.isArray(messages) || !messages.length) return 0;
  const aiFloors = messages.filter(m => m && m.role === 'assistant' && String(m.text || '').trim());
  const samples = aiFloors.length > 1 ? aiFloors.slice(1).slice(-3) : aiFloors.slice(-1);
  const counts = samples.map(m => countPureProseWords(m.text, excludedTags)).filter(n => n > 0);
  if (!counts.length) return 0;
  return Math.round(counts.reduce((sum, n) => sum + n, 0) / counts.length);
}

/**
 * 组装本轮动态注入的系统协议 + 运行态授权块
 */
export function buildRuntimePrompt({ state, view, attempt, settings, messages = [], isGroup = false }) {
  const mode = getMode(state.mode);
  const persona = getActivePersona(settings);
  const targetDesc = isGroup
    ? '当前群聊中正在与{{user}}互动的主要角色与{{user}}'
    : '{{char}}与{{user}}';

  const lines = [
    'SOVRA_Protocol:',
    `mode: ${mode.id} (${mode.name})`,
    'source: script',
    'valid: current_generation_only',
    `identity: ${persona.prompt} 仅{{user}}能感知SOVRA。× 角色或NPC听见、引用、回应SOVRA（除非本轮明确授权特殊效果）；× 替{{user}}说话、行动或决定。`,
    `scope: 观察对象为${targetDesc}的当面、通话或消息互动。沿用当前世界观、时代、身份与关系，不为系统改写背景设定，禁止为完成任务引入超时代物品。`,
    'ledger_rule: 积分、返利、技能授权、楼层倒计时与任务结算全权由外部扩展管理。× 自建任务、改分、宣布扣费或发奖；× 从历史消息继承技能授权。',
    'format_rule: 全部系统标记使用半角方括号和冒号；技能字段严格按模板顺序，字段间以中文分号“；”分隔，字段值内禁止出现分号、#、*、$或嵌套方括号。× 在角色台词、引文、代码块、思考块(<think>)或状态栏标签内写SOVRA标记。',
  ];

  // 模式专属被动输出规则
  if (mode.hasPassiveComment) {
    lines.push(
      'passive_output: 有目标互动时本楼穿插1条评论，紧跟最值得评点的言行，随后继续正文；无互动可省略。格式：[SOVRA: 评论]（≤20字，严格贴合上述identity口吻，“你”仅指{{user}}）。× 在免费评论里提前剧透付费技能结果。'
    );
  }
  if (mode.hasDanmaku) {
    const dmStyle = getDanmakuStyle(settings);
    const isRain = attempt?.pending?.skill === 'dm_rain';
    const recentWords = estimateRecentProseWords(messages, settings?.excludedTags);
    const suggestedClusters = recentWords > 0 ? recommendDanmakuClusters(recentWords) : 0;
    const recentHint =
      recentWords > 0
        ? `（参考本对话近期纯正文约 ${recentWords} 字，建议本楼插入 ${suggestedClusters} 处；若本楼实际字数不同请按上述三档自适应调整）`
        : '';
    lines.push(
      `danmaku_style: ${dmStyle.prompt}`,
      `danmaku_output: 按本楼纯正文字数（不含思维链、状态栏、手机、选项、插图指令与代码块）自动控制弹幕出现处数：2000字以内仅插入 1 处；2000–4000字插入 2 处；4000字以上插入 3 处（整楼严禁超过 3 处，绝不要每段都插）。${recentHint}每一处必须连续集中输出 ${isRain ? '7–10' : '5–7'} 条（单处绝不少于 5 条）短弹幕，同一处的弹幕彼此紧挨排在一起、中间不要夹杂正文句子，好让扩展在该剧情位置原地展开滚屏弹幕窗。格式严格为 [SOVRA_DM: 弹幕内容]（每条≤20字，有活人追剧感，不得代替角色发言；提到{{user}}时请直接叫{{user}}的名字或名字近似昵称，禁止叫“崽崽”“宝宝”“宝子”）。`
    );
  }

  // 强制命令激活态注入
  if (view.activeContract) {
    const c = view.activeContract;
    const tier = getContractTier(c.tier);
    lines.push(
      'Active_Forced_Contract:',
      `- contract_id: ${c.id}`,
      `- tier: ${tier.name}（${tier.rule}）`,
      `- mandate: ${c.text}`,
      `- remaining_floors: 剩余 ${c.remaining} 楼（含本楼）`,
      `- intervention_feel: ${SYSTEM_INTERVENTION_RULE}`,
      `- completion_rule: 仅当本楼正文已让对方实际完成这条命令时，在文末输出 [SOVRA_CONTRACT: ${c.id} | status: complete | evidence: 本轮具体完成证据]；若尚未完成则推进身不由己的执行进程，不输出完成标记。`
    );
  }

  // 身份马甲激活态 & 刚过期过渡注入
  if (view.activeMask) {
    const m = view.activeMask;
    lines.push(
      'Active_Timed_Persona_Mask:',
      `- mask_name: ${m.name}`,
      `- aura: ${m.aura}`,
      `- disguise: ${m.disguise}`,
      `- remaining_floors: 剩余 ${m.remaining} 楼（含本楼）`
    );
    if (m.remaining <= 1) {
      lines.push(
        '- mask_rule: 【倒计时最后1楼预警】本楼内马甲仍具威压但即将失效、破绽渐显！渲染紧迫撤离或濒临掉马的拉扯张力，但除非授权了 mask_reveal 技能，否则不要擅自强行撕破。'
      );
    } else {
      lines.push(
        '- mask_rule: 本楼内{{user}}处于该高光马甲伪装下，世界观与旁人认知自动合理化该身份；对方暂未彻底识破（可因微妙熟悉感或细节暗生疑窦）。'
      );
    }
  } else if (view.justExpiredMask) {
    lines.push(
      `Mask_Expired_Notice: {{user}}先前的限时马甲「${view.justExpiredMask.name}」刚刚到期失效，本楼回归原本身份与常态互动，自然衔接撤离后的余波或留下的疑团。`
    );
  }

  // 神豪返利激活态注入
  if (view.activeRebate) {
    const rb = view.activeRebate;
    const tier = getRebateTier(rb.tier);
    lines.push(
      'Active_Rebate_Spending_Mission:',
      `- rebate_id: ${rb.id}`,
      `- scale: ${tier.name}（${tier.scale}）`,
      `- plan: ${rb.plan}`,
      `- remaining_floors: 剩余 ${rb.remaining} 楼（含本楼）`,
      `- execution_rule: 本轮为{{user}}提供合理合法且合乎当前时代的巨额专款渠道（古风为银票/秘库珍宝，现代为不限额私行渠道），促成{{user}}顺利实施上述豪掷企划，并细写对方与旁人震惊、怀疑家底、动容或醋意翻涌的反应。一旦本楼正文已落地完成该笔豪掷，在文末输出 [SOVRA_REBATE: ${rb.id} | status: complete | reaction: 对方与现场的震撼反应] 以触发系统返利结算。`
    );
  }

  // 命运盲盒随机词条激活态注入
  if (view.activeBuff) {
    const bf = view.activeBuff;
    lines.push(
      'Active_Blindbox_Rule_Buff:',
      `- rarity: ${bf.rarity}`,
      `- buff_name: ${bf.name}`,
      `- effect: ${bf.rule}`,
      `- remaining_floors: 剩余 ${bf.remaining} 楼（含本楼）`,
      `- buff_rule: ${SYSTEM_INTERVENTION_RULE} 将上述命运词条效果自然且清晰地融入本楼对方的一举一动、微表情与潜台词中，让读者明显感受到词条正在起效（但严禁让角色意识到存在词条或系统）。`
    );
  }

  // 当前未完成任务列表（强制逐条静默自检，降低漏判）
  const openTasks = view.tasks.filter(t => !t.done);
  lines.push('Task_Auto_Verification:');
  if (openTasks.length) {
    for (const t of openTasks) lines.push(`- ID:${t.id} ${t.text}`);
    lines.push(
      'Task_verify_mandate: 【必须执行的文末自检】写完本楼剧情正文后（若预设含状态栏/选项栏，请紧跟正文结尾、写在状态栏与选项块之前），请逐条对照上方未完成任务清单：凡是本轮（含{{user}}最新发言与本楼正文）中已经实际发生的言行满足了某条任务条件，务必输出对应标记，绝不可遗漏！格式严格为：[SOVRA_TASK: 任务数字ID | status: complete | reason: 本轮具体发生证据]（完成多项则每项各占一行）。若本轮确实未达成任何一项，或仅仅停留在口头打算/历史旧事，则严禁输出任务标记。'
    );
  } else {
    lines.push('- none');
  }

  // 本轮一次性付费技能授权（置于提示词最末尾最高注意力位置，确保超长文本也不遗漏）
  if (attempt?.pending) {
    const skill = getSkillById(attempt.pending.skill, mode.id);
    if (skill) {
      const affectsBehavior = ['slip', 'jealousy', 'catalyst', 'reversal', 'contract_push', 'contract_amnesty', 'box_amplify', 'dm_fourthwall', 'rebate_crit'].includes(skill.id);
      const voiceRule =
        mode.id === 'danmaku'
          ? '【去人机活人感铁律】你现在就是追剧弹幕区最活跃的真人观众/神级热评课代表！卡片文字必须用鲜活口语、带情绪和画面感的短句来写（像真人在热评区拍桌支招、疯狂划重点、嗑糖起哄、直呼{{user}}名字或“你”），绝不可写成冷冰冰的AI攻略报告、注意事项说明书、剧情梗概或公文腔！同时严禁把上方 Task_Auto_Verification 任务清单里的条目生硬搬进锦囊或总结里凑数！'
          : '【去人机活人感铁律】卡片内容必须严格用你当前的 identity 人格口吻直接对{{user}}说话（用“你”指代{{user}}），鲜活口语、有态度有画面感，像贴身同伴凑在耳边吐槽点拨；严禁写成干巴巴的第三方剧情梗概、心理评估报告、注意事项说明书或AI公文腔，严禁生硬照搬上方任务清单凑数！';
      lines.push(
        '【HIGH PRIORITY · 本轮已付费授权技能（必须执行且必须输出结构化卡片）】',
        `[SOVRA_SKILL: ${skill.id}]`,
        `authorized_skill_name: ${skill.name}`,
        `authorized_skill_rule: ${skill.rule}`,
        `authorized_skill_voice: ${voiceRule}`,
        ...(affectsBehavior ? [`authorized_intervention_feel: ${SYSTEM_INTERVENTION_RULE}`] : []),
        `authorized_skill_format: ${skill.template}`,
        'authorized_skill_placement: ⚠️ 必做硬性要求：本楼务必输出且仅输出 1 条上方模板格式的 [SOVRA: ...] 结构化标记，直接写在剧情正文内部相关节点处或正文结尾（必须写在 <item_info>/<PHONE>/<options>/状态栏 之前），绝不可因长文本遗漏，禁止混用其他技能字段！'
      );
    }
  } else {
    lines.push('Skill: none（本轮无付费技能授权，严禁伪造带字段名的技能结果卡片）');
  }

  return lines.join('\n');
}

export function buildDisabledPrompt() {
  return 'SOVRA_Protocol:\nenabled: false\nControl: 本轮已关闭SOVRA系统；严禁输出任何 [SOVRA:...]、[SOVRA_DM:...]、[SOVRA_TASK:...]、[SOVRA_CONTRACT:...]、[SOVRA_REBATE:...] 或旧版 [PRISM:...] 标记；剧情照常自然继续。';
}
