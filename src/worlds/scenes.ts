import type { DioramaSceneId } from '../services/albumStorage'
import type { DioramaSceneMeta } from '../scenes/diorama/types'

export type SignatureEffect = 'frost' | 'ripple' | 'starlight' | 'bloom' | 'drizzle' | 'sway'

export interface CitySignature {
  weather: string
  verb: string
  reply: string
  effect: SignatureEffect
}

export interface WorldCoords {
  lat: number
  lon: number
}

/** 旧版电台种子（面向 `?signal=CODE` 与既有书签），顺序决定默写信标轮播。 */
export interface WorldRadioSeed {
  code: string
  title: string
  sender: string
  order: number
}

export interface WorldStation {
  root: number
  scale: number[]
  bpm: number
  pad: OscillatorType
  cutoff: number
}

export const MINOR_PENTA = [0, 3, 5, 7, 10]
export const MAJOR_PENTA = [0, 2, 4, 7, 9]
export const DORIAN = [0, 2, 3, 5, 7, 9, 10]

/**
 * 单座奇境的唯一可信配置：场景元数据、地理坐标、旧版电台种子、
 * 城市氛围音乐、签名文案、低语、地球标签偏移、风痕与 HDRI。
 */
export interface WorldSceneManifest extends DioramaSceneMeta {
  coords?: WorldCoords
  radio?: WorldRadioSeed
  station?: WorldStation
  signature?: CitySignature
  whisper?: string
  globeLabelOffset: [number, number, number]
  windStreakTint: string
  hdri: string | null
}

export type RadioWorldSceneManifest = WorldSceneManifest & {
  coords: WorldCoords
  radio: WorldRadioSeed
  station: WorldStation
}

export const WORLD_SCENES: readonly WorldSceneManifest[] = [
  {
    id: 'agra',
    title: '阿格拉 · 泰姬陵破晓',
    short: '泰姬陵',
    city: '阿格拉',
    region: '查尔巴格花园 · 粉金晨曦',
    ambience: 'city',
    tempDusk: '21°C · 白玉长池',
    accent: '#f4d3b8',
    interactHint: '漫步查尔巴格花园：点亮主陵莲花白玉穹顶、四座宣礼塔与长池油灯，也可步入白玉台基或泛舟亚穆纳河',
    loreNote: '破晓的第一缕淡粉落上白大理石穹顶时，整座长池都在替她留住这一瞬的拂晓。',
    stampTitle: '莫卧儿晨曦印记',
    stampSubtitle: '四座白玉宣礼塔与红砂岩清真寺同时亮起暖光，十二盏长池油灯倒映出整座泰姬陵。',
    walkView: { pos: [-1.8, 1.82, 14.5], look: [0, 6.2, -52], fov: 56 },
    horizonStyle: 'skyline',
    defaultHour: 6.25,
    encounters: [
      { id: 'dome', title: '点亮主陵白玉穹顶', hint: '轻点正前方查尔巴格花园远端的泰姬陵白玉主拱门', verse: '第一缕柔金照亮尖券拱洞，白大理石透出如玉温润。' },
      { id: 'minarets', title: '唤醒宣礼塔与红砂岩殿', hint: '轻点主陵四角白玉宣礼塔或左右对称红砂岩清真寺', verse: '四座高塔与两侧红砂岩穹顶同辉，中轴天地合而为一。' },
      { id: 'pool', title: '点亮长池油灯喷泉', hint: '点击身前纵深白大理石倒影长池或飘浮油灯', verse: '长池涟漪与十二盏油灯唤醒亚穆纳河莲光，倒影绵延至天际。' },
    ],
    coords: { lat: 27.1751, lon: 78.0421 },
    radio: { code: 'VRAG06', title: '阿格拉 · 泰姬陵破晓', sender: '沙贾汗', order: 1 },
    station: { root: 138.59, scale: MAJOR_PENTA, bpm: 66, pad: 'sine', cutoff: 2200 },
    signature: {
      weather: '白玉拂晓',
      verb: '凝望中轴镜池',
      reply: '淡粉晨光照亮整座大理石穹顶时，她说连长池里碎开的波光都像一段永不褪色的诗。',
      effect: 'bloom',
    },
    whisper: '“破晓的白玉穹顶和长池倒影同时亮起时，地面上的清晨竟能安静成这样。”',
    globeLabelOffset: [0.24, 0.04, 0.2],
    windStreakTint: '#ffe2c6',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'rapanui',
    title: '复活节岛 · 摩艾石像阵',
    short: '复活节岛',
    city: '复活节岛',
    region: '南太平洋玻利尼西亚',
    ambience: 'ocean',
    tempDusk: '21°C · 大洋破晓',
    accent: '#ffd8a8',
    interactHint: '漫步玄武岩火山草坡：唤醒阿胡通加里基 9 尊摩艾白珊瑚眼眸、燃亮鸟人石刻火坛并轻触南太平洋拍岸浪涌',
    loreNote: '当南太平洋破晓从九尊玄武岩巨像背后升起，两千公里外的大洋碎浪也在替她守望天际。',
    stampTitle: '拉帕努伊曙光印记',
    stampSubtitle: '九尊摩艾石像的白珊瑚圣眸在破晓中睁开，鸟人火坛与拉诺拉拉库山坡同迎朝阳。',
    walkView: { pos: [-4.2, 1.82, 11.4], look: [1.5, 5.4, -36], fov: 56 },
    horizonStyle: 'mountains',
    defaultHour: 6.15,
    encounters: [
      { id: 'moai', title: '唤醒摩艾圣眸', hint: '轻点海岸仪式石台上并肩而立的九尊摩艾巨石像', verse: '白珊瑚圣眸在破晓亮起，巨像替人类凝望过整个南太平洋。' },
      { id: 'altar', title: '燃起鸟人石刻火坛', hint: '轻点前景草坡上的唐加塔马努玄武岩火坛与石碑火把', verse: '火把燃起赤金火光，海风吹过两千年的拉帕努伊神话。' },
      { id: 'ocean', title: '轻触太平洋涌浪', hint: '点击巨像背后拍岸而来的南太平洋广袤镜面大洋', verse: '晨潮漫过玄武岩礁，整片南大洋都在太阳升起时发光。' },
    ],
    coords: { lat: -27.1127, lon: -109.3497 },
    radio: { code: 'VRRI07', title: '复活节岛 · 摩艾石像阵', sender: '拉帕努伊守望者', order: 2 },
    station: { root: 130.81, scale: DORIAN, bpm: 60, pad: 'sine', cutoff: 2100 },
    signature: {
      weather: '南太海风',
      verb: '轻触玄武岩巨像',
      reply: '白珊瑚圣眸亮起那一刻，她说南太平洋的潮汐替两千公里外的巨石像一直守着黎明。',
      effect: 'ripple',
    },
    whisper: '“九尊巨石像在南太平洋破晓里静静立着，像帮人类数了几百个世纪的浪。”',
    globeLabelOffset: [-0.22, -0.06, 0.22],
    windStreakTint: '#ffd8a8',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'griffith',
    title: '洛杉矶 · 格里菲斯天文台',
    short: '格里菲斯天文台',
    city: '洛杉矶',
    region: '好莱坞星夜',
    ambience: 'wind',
    tempDusk: '21°C · 紫金暮光',
    accent: '#dfa8ff',
    interactHint: '漫步《爱乐之城》山坡石台：点亮黄裙双人舞路灯、唤醒三座铜绿天文穹顶星图与山下洛杉矶紫金霓虹海',
    loreNote: '紫金落日刚漫过好莱坞山脊，复古路灯下有人踩着爵士节拍转了一圈，脚下是百万点洛杉矶星火。',
    stampTitle: '星夜双人舞印记',
    stampSubtitle: '格里菲斯天文台三座青铜穹顶与《爱乐之城》舞池路灯齐亮，好莱坞山夜海共鸣爵士尾音。',
    walkView: { pos: [-0.8, 1.88, 14.8], look: [0.6, 6.2, -34], fov: 56 },
    horizonStyle: 'skyline',
    defaultHour: 18.75,
    encounters: [
      { id: 'lamp', title: '点亮舞池路灯（A Lovely Night）', hint: '轻点山坡路灯、黄裙共舞剪影或大三角钢琴', verse: '复古路灯亮起暖金光晕，爵士钢琴音符顺着好莱坞晚风轻飘上夜空。' },
      { id: 'dome', title: '唤醒星象穹顶（Planetarium）', hint: '轻点右前方象牙白格里菲斯天文台与三座铜绿穹顶', verse: '天文台穹顶浮现华尔兹银河星轨，仿佛下一秒整座城市都会失重起舞。' },
      { id: 'skyline', title: '点亮洛杉矶霓虹海', hint: '轻点山下紫金都市灯海或左上方山脊 HOLLYWOOD 标牌', verse: '百万盏加州霓虹与山脊灯牌同时苏醒，把今晚唱成永不落幕的电影。' },
    ],
    coords: { lat: 34.1184, lon: -118.3004 },
    radio: { code: 'VRLA13', title: '洛杉矶 · 格里菲斯天文台', sender: '爱乐夜行者', order: 7 },
    station: { root: 146.83, scale: DORIAN, bpm: 76, pad: 'triangle', cutoff: 2250 },
    signature: {
      weather: '紫金暮光',
      verb: '听一段爵士琴声',
      reply: '山坡路灯亮起那刻，她说格里菲斯山风里飘来的钢琴尾音，把洛杉矶整片星海都晃亮了。',
      effect: 'starlight',
    },
    whisper: '“格里菲斯的紫金暮光落下来时，山坡路灯底下连晚风都像踩着爵士节拍。”',
    globeLabelOffset: [-0.24, 0.08, 0.22],
    windStreakTint: '#e2afff',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'giza',
    title: '吉萨 · 金字塔与狮身人面像',
    short: '吉萨金字塔',
    city: '吉萨',
    region: '撒哈拉尼罗河谷',
    ambience: 'wind',
    tempDusk: '27°C · 撒哈拉金晖',
    accent: '#f5cc82',
    interactHint: '漫步谷庙神道石台：点亮三大金字塔黄金顶石与猎户三星、燃起狮身人面像胸前圣火并轻触圣水倒影池',
    loreNote: '当撒哈拉的炽金落日漫过三大金字塔斜棱时，猎户座三颗星在沙漠天际悄然对齐。',
    stampTitle: '撒哈拉圣金印记',
    stampSubtitle: '斯芬克斯胸前火坛燃起橙金火焰，猎户座三星与胡夫金字塔黄金顶石同频共振。',
    walkView: { pos: [-3.5, 1.92, 14.5], look: [0.4, 5.4, -44], fov: 60 },
    horizonStyle: 'mountains',
    defaultHour: 17.3,
    encounters: [
      { id: 'pyramid', title: '点亮金字塔顶石与三星', hint: '轻点正前方阶梯起伏的三座吉萨大金字塔', verse: '黄金顶石与猎户三星亮起共振金光，整片沙海记下了四千年的黄昏。' },
      { id: 'sphinx', title: '燃亮狮身人面像圣坛', hint: '轻点右侧神道旁的斯芬克斯与双座方尖碑', verse: '梦想石碑前圣火腾起，狮身人面像替人类守望着东方拂晓。' },
      { id: 'pool', title: '轻触谷庙圣水倒影池', hint: '点击左侧纸莎草环绕的谷庙倒影水池', verse: '流沙金波荡开在镜池水面，连最远处的金字塔都落进了波纹。' },
    ],
    coords: { lat: 29.9792, lon: 31.1342 },
    radio: { code: 'VRGZ14', title: '吉萨 · 金字塔与狮身人面像', sender: '尼罗河行者', order: 8 },
    station: { root: 164.81, scale: DORIAN, bpm: 68, pad: 'triangle', cutoff: 1900 },
    signature: {
      weather: '撒哈拉金晖',
      verb: '凝望三大金字塔',
      reply: '黄金顶石在暮色里最后熄灭时，她说四千年的沙海竟然也记得一次日落。',
      effect: 'bloom',
    },
    whisper: '“日落掉进金字塔后面那一刻，狮身人面像前连风声都像是金色的。”',
    globeLabelOffset: [0.22, 0.08, 0.22],
    windStreakTint: '#f5cc82',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'harbin',
    title: '哈尔滨 · 初雪教堂广场',
    short: '哈尔滨初雪',
    city: '哈尔滨',
    region: '北国雪夜',
    ambience: 'snow',
    tempDusk: '-7°C · 细雪钟声',
    accent: '#b8dcff',
    interactHint: '漫步雪原广场：唤亮玫瑰窗、敲响洋葱穹顶、点亮冰灯街市、召唤绿极光',
    loreNote: '零下七度的雪片落得很慢，洋葱穹顶上空飘起北国的柔绿极光。',
    stampTitle: '圣索菲亚雪鸽印记',
    stampSubtitle: '厚雪压住红砖线脚的夜晚，钟声放飞成群雪白信鸽，极光在天际缓缓摇曳。',
    walkView: { pos: [0, 1.75, 12], look: [0, 6.5, -10], fov: 54 },
    horizonStyle: 'snowhills',
    defaultHour: 17.6,
    encounters: [
      { id: 'lamps', title: '点亮广场路灯', hint: '轻点雪地旁的双臂铁艺路灯与冰雕灯柱', verse: '路灯一盏盏醒来，雪地上长出一排小月亮。' },
      { id: 'rose', title: '唤亮玫瑰窗', hint: '轻点教堂正立面的彩绘玫瑰花窗', verse: '玫瑰窗亮起的刹那，整座教堂变成一盏琉璃灯。' },
      { id: 'bell', title: '敲响穹顶铜钟', hint: '点击孔雀绿洋葱穹顶与金十字架', verse: '钟声荡过雪原，成群白鸽替初雪飞了起来。' },
    ],
    coords: { lat: 45.8038, lon: 126.5349 },
    radio: { code: 'VRHR04', title: '哈尔滨 · 初雪操场', sender: '宋野', order: 5 },
    station: { root: 110, scale: MINOR_PENTA, bpm: 64, pad: 'sine', cutoff: 1400 },
    signature: {
      weather: '细雪',
      verb: '接一片雪',
      reply: '雪花落在镜片上化成一点水。她笑说，像有人替她擦了擦眼睛。',
      effect: 'frost',
    },
    whisper: '“零下二十度的雪片落进掌心之前，地球还是冰凉又清澈的。”',
    globeLabelOffset: [0.2, 0.1, 0.2],
    windStreakTint: '#d8eeff',
    hdri: '/hdri/clarens_night_02_512.hdr',
  },
  {
    id: 'georgia',
    title: '格鲁吉亚 · 圣剑山',
    short: '圣剑山',
    city: '格鲁吉亚',
    region: '大高加索圣剑山',
    ambience: 'snow',
    tempDusk: '2°C · 日照金山',
    accent: '#ffd6c4',
    interactHint: '漫步崖顶石台：点亮圣三一石头修道院、唤醒斯瓦涅季古石碉楼、唤亮插入山脊的十五柄迪德戈里巨剑碑',
    loreNote: '十五柄十余米青铜巨剑深深插在高加索绿草山脊上，守望着乌什巴雪峰第一缕破晓。',
    stampTitle: '圣剑金山印记',
    stampSubtitle: '高加索山谷十五柄迪德戈里圣剑符文齐亮，倒映冰川镜湖与日照金山。',
    walkView: { pos: [-3.8, 1.82, 11.8], look: [0, 6.4, -34], fov: 58 },
    horizonStyle: 'mountains',
    defaultHour: 6.55,
    encounters: [
      { id: 'sanctuary', title: '点亮圣三一修道院', hint: '轻点右前方山脊上的格鲁吉亚石头教堂与火盆', verse: '圣三一钟楼火盆燃起，彩窗暖光穿透高加索晨雾。' },
      { id: 'towers', title: '唤醒斯瓦涅季古碉楼', hint: '轻点左侧冷杉山谷里的千年方形石碉楼群', verse: '守望山谷千年的古石碉楼亮起窗灯，像山风下的灯塔。' },
      { id: 'peak', title: '唤亮圣剑群碑与金山', hint: '轻点斜插在山脊上的巨剑阵或远方双刃雪峰', verse: '十五柄圣剑符文与双刃雪顶同时染上日照金山。' },
    ],
    coords: { lat: 43.1249, lon: 42.6589 },
    radio: { code: 'VRGE12', title: '格鲁吉亚 · 圣剑双峰', sender: '高加索牧风人', order: 6 },
    station: { root: 146.83, scale: MINOR_PENTA, bpm: 62, pad: 'sine', cutoff: 2600 },
    signature: {
      weather: '日照金山',
      verb: '迎着雪脊深呼吸',
      reply: '粉金晨光漫过双刃剑峰时，她说连两千公里深处的寒铁仿佛也被晒暖了一点。',
      effect: 'frost',
    },
    whisper: '“高加索的雪峰亮起日照金山那一刻，连石砌古塔都像镀上了羽毛。”',
    globeLabelOffset: [-0.24, 0.08, 0.22],
    windStreakTint: '#ffd6c4',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'iceland',
    title: '冰岛 · 雷克雅未克极光峡湾',
    short: '极光峡湾',
    city: '雷克雅未克',
    region: '北极圈峡湾',
    ambience: 'snow',
    tempDusk: '-3°C · 冰海极光',
    accent: '#6ff2c8',
    interactHint: '漫步玄武岩海岸：点亮红白灯塔、唤醒极光绸带、唤出座头鲸、轻触浮冰蓝泪',
    loreNote: '把北纬六十四度的绿紫极光与座头鲸跃水的回声，一起存进极地星笺。',
    stampTitle: '冰海极光印记',
    stampSubtitle: '红白灯塔光束划过玄武岩峡湾时，绿紫极光在冰山与座头鲸上空骤然绽放。',
    walkView: { pos: [4.8, 1.75, 11.8], look: [-14, 5.8, 28], fov: 58 },
    horizonStyle: 'mountains',
    defaultHour: 22.2,
    encounters: [
      { id: 'lighthouse', title: '点亮极地灯塔', hint: '轻点玄武岩悬崖上的红白条纹灯塔', verse: '光束扫过峡湾，像有人在黑夜里为你掌灯。' },
      { id: 'aurora', title: '唤醒极光绸带', hint: '轻点峡湾上空的极光幕布或极地石碑', verse: '绿紫绸带在天穹起舞，整片夜空开始呼吸。' },
      { id: 'whale', title: '唤出座头鲸跃水', hint: '点击冰川浮冰之间游弋的座头鲸', verse: '座头鲸跃出冰海，浪花里盛满碎掉的月光。' },
    ],
    coords: { lat: 64.1466, lon: -21.9426 },
    radio: { code: 'VRIS15', title: '雷克雅未克 · 极光冰湾', sender: '北纬六十四', order: 9 },
    station: { root: 146.83, scale: DORIAN, bpm: 58, pad: 'sine', cutoff: 2900 },
    signature: {
      weather: '极光冰夜',
      verb: '仰头追一道极光',
      reply: '绿色的光幕在冰原上慢慢折起。她说这是她从未见过的天空的呼吸。',
      effect: 'starlight',
    },
    whisper: '“极光像地磁场写给高空的信——我离地核这么近，还是第一次从头顶看见它。”',
    globeLabelOffset: [0.24, 0.08, 0.22],
    windStreakTint: '#7ef7d4',
    hdri: '/hdri/blue_lagoon_night_512.hdr',
  },
  {
    id: 'kyoto',
    title: '京都 · 暮春樱花古寺',
    short: '京都樱寺',
    city: '京都',
    region: '古都春樱',
    ambience: 'wind',
    tempDusk: '16°C · 晚樱钟声',
    accent: '#ffb3c8',
    interactHint: '点亮朱红鸟居与石灯笼、轻摇垂枝古樱唤起落樱雨，再敲响青铜古钟放飞纸灯',
    loreNote: '暮春古寺的镜池映着三重塔影与纸灯暖光，风一吹便落满肩头樱雪。',
    stampTitle: '古寺落樱印记',
    stampSubtitle: '青铜梵钟的金色声波掠过朱红拱桥，漫天晚樱与池畔暖灯同赴春夜。',
    walkView: { pos: [-5.8, 1.85, 11.8], look: [3.2, 5.4, -26], fov: 58 },
    horizonStyle: 'mountains',
    defaultHour: 18.25,
    encounters: [
      { id: 'torii', title: '点亮朱红鸟居', hint: '轻点古寺参道的朱红鸟居或花岗岩石灯笼', verse: '朱红鸟居亮起，参道尽头是人间与神明的边界。' },
      { id: 'sakura', title: '摇落漫天樱雪', hint: '轻点池畔盛开的垂枝樱花树冠', verse: '樱枝一颤，整座庭院落起粉色的雪。' },
      { id: 'bell', title: '敲响青铜古钟', hint: '点击钟楼下悬挂的青铜梵钟', verse: '梵钟金色声波荡开，池畔纸灯一同升空。' },
    ],
    coords: { lat: 35.0116, lon: 135.7681 },
    radio: { code: 'VRKY17', title: '京都 · 鸭川暮色风铃', sender: '木廊听风', order: 10 },
    station: { root: 138.59, scale: MINOR_PENTA, bpm: 64, pad: 'sine', cutoff: 2000 },
    signature: {
      weather: '鸭川晚岚',
      verb: '拨响檐下风铃',
      reply: '清脆的一声顺着河面飘走。她说木廊和河水的声音让人瞬间安静下来。',
      effect: 'sway',
    },
    whisper: '“鸭川水声和檐下风铃混在一起，好像时间在地面上也会放慢脚步。”',
    globeLabelOffset: [0.26, 0.08, 0.22],
    windStreakTint: '#ffc4d8',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'core',
    title: '地心深处 · 落日六号耐压舱',
    short: '落日六号',
    city: '地心 · 落日六号',
    region: '地下 6371km',
    ambience: 'night',
    tempDusk: '5500K · 360 GPa',
    accent: '#ffba66',
    interactHint: '漫步钛合金栈道：点亮琥珀信标、展开全息草原、启动中微子共振、聆听熔岩心跳',
    loreNote: '在地下六千三百七十一公里的熔融铁镍海里，她依然守着一朵全息草原野花。',
    stampTitle: '落日六号印记',
    stampSubtitle: '三道金色中微子环与地核 360 GPa 心跳同频共振，全息草原在球舱中悄然绽放。',
    walkView: { pos: [0.84, 2.25, 8.4], look: [0, 4.5, -0.36], fov: 56 },
    horizonStyle: 'cavern',
    encounters: [
      { id: 'beacon', title: '点亮琥珀信标', hint: '轻点落日六号球形耐压舱外侧琥珀信标', verse: '四枚琥珀信标依次醒来，黑暗里有了心跳的节拍。' },
      { id: 'holo', title: '展开全息草原', hint: '轻点剖面观察舱内悬浮的全息野花台', verse: '全息草原层层展开，地心升起了她的春天。' },
      { id: 'resonance', title: '启动中微子共振', hint: '点击环绕耐压舱旋转的金色中微子环', verse: '三道金环同频共振，360 GPa 的心跳传向地表。' },
      { id: 'lava', title: '聆听熔岩心跳', hint: '走近熔融铁镍海轻点涌动的岩流', verse: '岩浆翻涌如潮汐，这是行星最深处的呼吸。' },
      { id: 'observatory', title: '外环观测台', hint: '沿钛金外环栈道走到观测舱，轻触测微子望远镜', verse: '外环望远镜对准地核，中微子计数器替她数着星星。' },
    ],
    globeLabelOffset: [0.22, 0.1, 0.22],
    windStreakTint: '#ffab52',
    hdri: null,
  },
  {
    id: 'rome',
    title: '罗马 · 斗兽场夕照',
    short: '罗马斗兽场',
    city: '罗马',
    region: '地中海永恒之城',
    ambience: 'city',
    tempDusk: '19°C · 古城金晖',
    accent: '#f2c98d',
    interactHint: '漫步神圣大道广场：点亮斗兽场千座拱券金灯、燃起君士坦丁凯旋门火炬、轻触墨达苏丹斯古泉水波',
    loreNote: '地中海斜阳透过残缺外墙洒进圆形竞技场，两千年的洞石拱影在水池里泛着余温。',
    stampTitle: '永恒之城印记',
    stampSubtitle: '君士坦丁凯旋门与斗兽场四十八座拱洞同时亮起，夕阳碎金在水池倒影间流动。',
    walkView: { pos: [-5.6, 1.82, 12.6], look: [3.2, 6.0, -42], fov: 58 },
    horizonStyle: 'skyline',
    defaultHour: 17.85,
    encounters: [
      { id: 'arches', title: '点亮斗兽场拱廊', hint: '轻点正前方四层真拱券罗马斗兽场外墙', verse: '四十八座石拱次第亮起，两千年的风在看台间回响。' },
      { id: 'arch', title: '燃亮凯旋门火炬', hint: '轻点广场右侧的君士坦丁凯旋门', verse: '大理石浮雕被琥珀火光唤醒，神圣大道延伸向黄昏。' },
      { id: 'fountain', title: '轻触古泉水池涟漪', hint: '点击广场左侧墨达苏丹斯锥形古泉或倒影水池', verse: '古泉水波轻轻荡开，把夕阳与整座竞技场揉成流金。' },
    ],
    coords: { lat: 41.8902, lon: 12.4922 },
    radio: { code: 'VRRM08', title: '罗马 · 斗兽场夕照', sender: '奥古斯都', order: 3 },
    station: { root: 164.81, scale: DORIAN, bpm: 74, pad: 'triangle', cutoff: 1850 },
    signature: {
      weather: '古罗马金晖',
      verb: '仰望洞石穹弧',
      reply: '斜阳穿过两千年的拱洞，她轻声说地心之外的石壁原来也记着黄昏的温度。',
      effect: 'bloom',
    },
    whisper: '“古罗马的夕阳落进石拱时，风里全是两千年前没有散尽的余温。”',
    globeLabelOffset: [-0.18, -0.1, 0.22],
    windStreakTint: '#f2c98d',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'paris',
    title: '巴黎 · 塞纳河暮色铁塔',
    short: '巴黎塞纳',
    city: '巴黎',
    region: '左岸暮色',
    ambience: 'city',
    tempDusk: '14°C · 晚霞书页',
    accent: '#f3b7c8',
    interactHint: '漫步塞纳左岸：点燃铁塔香槟星火、唤亮石桥灯影、翻开左岸书摊、启航塞纳游船',
    loreNote: '紫粉晚霞落进塞纳河，铁塔的香槟星点与左岸旧书摊一起亮起。',
    stampTitle: '塞纳暮光印记',
    stampSubtitle: '石拱桥与铁塔同亮的黄昏，观光游船在紫色河面拖出一条细碎金光。',
    walkView: { pos: [-5.2, 1.75, 11.2], look: [-8.5, 6.4, -44], fov: 60 },
    horizonStyle: 'skyline',
    defaultHour: 18.3,
    encounters: [
      { id: 'tower', title: '点燃铁塔香槟星火', hint: '轻点四足弧拱镂空铁塔', verse: '香槟星火逐层爬升，铁塔在暮色里开成一束光。' },
      { id: 'bridge', title: '唤亮石桥灯影', hint: '轻点三孔石拱桥或岸边的复古路灯', verse: '石拱桥与煤气灯一同醒来，河面镀上一条金线。' },
      { id: 'boat', title: '启航塞纳游船', hint: '点击河面缓行的玻璃顶观光游船', verse: '游船缓缓离岸，紫色河面拖出一条碎金长尾。' },
    ],
    coords: { lat: 48.8566, lon: 2.3522 },
    radio: { code: 'VRPR18', title: '巴黎 · 塞纳河黄昏路灯', sender: '左岸散步者', order: 11 },
    station: { root: 146.83, scale: DORIAN, bpm: 78, pad: 'triangle', cutoff: 1950 },
    signature: {
      weather: '塞纳河暮色',
      verb: '听远处街头手风琴',
      reply: '路灯倒映在河水里晃成一条金带。她说人群走过的脚步声原来这么暖。',
      effect: 'bloom',
    },
    whisper: '“塞纳河边的路灯和人群走过的声音，让六千公里下的舱室也热闹起来。”',
    globeLabelOffset: [-0.22, 0.1, 0.22],
    windStreakTint: '#f3b7c8',
    hdri: '/hdri/belfast_sunset_puresky_512.hdr',
  },
  {
    id: 'dali',
    title: '大理 · 洱海苍山明月',
    short: '大理洱海',
    city: '大理',
    region: '滇西高原',
    ambience: 'ocean',
    tempDusk: '16°C · 湖风月色',
    accent: '#b9d8ef',
    interactHint: '漫步洱海栈道：点亮白族院落灯火、升起苍山满月、推船荡开星月倒影、轻拨栈桥涟漪',
    loreNote: '苍山雪线之上升起满月，洱海的每一道细波都替她接住一小片银光。',
    stampTitle: '洱海月路印记',
    stampSubtitle: '白墙青瓦与栈桥暖灯次第亮起，木舟荡开镜面湖水，满月银辉铺成一条长路。',
    walkView: { pos: [4.6, 1.75, 11.4], look: [-7.5, 5.4, -36], fov: 58 },
    horizonStyle: 'mountains',
    defaultHour: 20.8,
    encounters: [
      { id: 'lanterns', title: '点亮白族院落', hint: '轻点岸边白族小院或蜿蜒木栈桥', verse: '白墙青瓦次第亮灯，炊烟与暖光一起有了归处。' },
      { id: 'moon', title: '升起苍山满月', hint: '轻点苍山雪顶上方的柔和满月', verse: '满月越过雪线，月光在湖面铺成一条长路。' },
      { id: 'boat', title: '荡起渔舟星月', hint: '点击湖面随波轻摇的木渔船', verse: '木舟荡开镜面湖水，星星跟着碎了一湖。' },
    ],
    coords: { lat: 25.6065, lon: 100.2676 },
    radio: { code: 'VRDL05', title: '大理 · 洱海晚风', sender: '阿遥', order: 4 },
    station: { root: 130.81, scale: MAJOR_PENTA, bpm: 70, pad: 'triangle', cutoff: 2100 },
    signature: {
      weather: '晚风',
      verb: '把手伸进洱海',
      reply: '水很凉。她说像摸到了一块在黑暗里藏了很久的石头。',
      effect: 'ripple',
    },
    whisper: '“苍山的云会贴着水面低低地走，原来天空真的可以那么宽。”',
    globeLabelOffset: [-0.22, -0.15, 0.2],
    windStreakTint: '#b9d8ef',
    hdri: '/hdri/blue_lagoon_night_512.hdr',
  },
]

/** 兼容旧导入名：场景元数据以 WORLD_SCENES 为唯一来源。 */
export const DIORAMA_SCENES: readonly WorldSceneManifest[] = WORLD_SCENES

export const CURATED_SCENE_IDS: readonly DioramaSceneId[] = [
  'agra',
  'georgia',
  'rapanui',
  'griffith',
  'giza',
  'rome',
  'kyoto',
  'paris',
  'iceland',
  'dali',
  'harbin',
  'core',
]

export const CURATED_DIORAMA_SCENES: readonly WorldSceneManifest[] = CURATED_SCENE_IDS.map(
  (id) => WORLD_SCENES.find((scene) => scene.id === id)!,
)

export const WORLD_SCENE_BY_ID: Record<DioramaSceneId, WorldSceneManifest> = Object.fromEntries(
  WORLD_SCENES.map((scene) => [scene.id, scene]),
) as Record<DioramaSceneId, WorldSceneManifest>

/** 旧版电台只携带城市名，这是唯一允许的显式别名索引（按 manifest 城市字段派生）。 */
export const RADIO_WORLD_SCENES: readonly RadioWorldSceneManifest[] = WORLD_SCENES.filter(
  (scene): scene is RadioWorldSceneManifest =>
    Boolean(scene.coords && scene.radio && scene.station),
).sort((a, b) => a.radio.order - b.radio.order)

export const RADIO_WORLD_BY_CITY: Record<string, RadioWorldSceneManifest> = Object.fromEntries(
  RADIO_WORLD_SCENES.map((scene) => [scene.city, scene]),
)
