import type {
  AmbientKind,
  FocusPoint,
  ParticleKind,
  RadioSignal,
  RadioSignalPreview,
  VisionEcho,
  VisionPacket,
} from '../types/vision'
import { RADIO_WORLD_SCENES } from '../worlds/scenes'

import { seedOf } from '../utils/seedHash'

export type SceneKind =
  | 'rain-study'
  | 'coast'
  | 'alley'
  | 'snow-field'
  | 'lake'
  | 'metro'
  | 'rain-street'
  | 'fog-bridge'
  | 'hutong'
  | 'city-wall'
  | 'tropic-coast'
  | 'plateau'
  | 'sydney-harbor'
  | 'hawaii-sunset'
  | 'iceland-aurora'
  | 'capetown-summer'
  | 'kyoto-river'
  | 'paris-seine'

export interface Palette {
  top: string
  mid: string
  bottom: string
  glow: string
  accent: string
  ground: string
}

export interface SeedMeta {
  code: string
  city: string
  title: string
  sender: string
  scene: SceneKind
  lat: number
  lon: number
  particles: ParticleKind
  ambience: AmbientKind
  tempC: number
  windLevel: number
  scentTag: string
  palette: Palette
  hearts: number
  publishedAt: number
  focus: FocusPoint[]
  echoes: VisionEcho[]
}

export type SeedImageRenderer = (meta: SeedMeta, width: number, height: number) => string

let seedImageRenderer: SeedImageRenderer | null = null

/** 旧版 2D 画师通过动态 import 注册画笔，数据层保持同步 API。 */
export function registerSeedImageRenderer(renderer: SeedImageRenderer) {
  seedImageRenderer = renderer
}

let painterPromise: Promise<void> | null = null

export function ensureSeedPainter(): Promise<void> {
  if (seedImageRenderer) return Promise.resolve()
  if (!painterPromise) {
    painterPromise = import('./seedLegacyPainter')
      .then(() => undefined)
      .catch(() => {
        painterPromise = null
      })
  }
  return painterPromise
}

const W = 1600
const H = 1000

function placeholderImage(meta: SeedMeta, width: number, height: number) {
  const { top, mid, bottom, accent } = meta.palette
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="78%" cy="24%" r="8%" fill="${accent}" opacity=".55"/></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function imageFor(meta: SeedMeta, width: number, height: number) {
  if (seedImageRenderer) return seedImageRenderer(meta, width, height)
  void ensureSeedPainter()
  return placeholderImage(meta, width, height)
}


const ALL_SEEDS: SeedMeta[] = [
  {
    code: 'VRHZ01',
    city: '杭州',
    title: '杭州 · 凌晨雨夜自习室',
    sender: '林见',
    scene: 'rain-study',
    lat: 30.2741,
    lon: 120.1551,
    particles: 'rain',
    ambience: 'rain',
    tempC: 16,
    windLevel: 1,
    scentTag: '旧书与湿梧桐',
    hearts: 371,
    publishedAt: Date.UTC(2026, 10, 22, 17, 42),
    palette: {
      top: '#071018',
      mid: '#13303b',
      bottom: '#224846',
      glow: '#ffc27c',
      accent: '#9ff0d1',
      ground: '#13323a',
    },
    focus: [
      {
        id: 'hz-1',
        x: 0.3,
        y: 0.68,
        note: '窗上全是雾。我写下一行字，又用手心擦掉，只留下外面的雨声。',
      },
      {
        id: 'hz-2',
        x: 0.72,
        y: 0.62,
        note: '对面楼的最后一盏灯刚刚灭。整座城只剩图书馆和我还在醒着。',
      },
      {
        id: 'hz-3',
        x: 0.51,
        y: 0.86,
        note: '摊开的书停在第七页。我其实读不进去，只是想再坐一会儿。',
      },
    ],
    echoes: [
      {
        id: 'hz-e1',
        message: '我也在杭州。雨下到后半夜的时候，文三路的灯会变得特别软。',
        createdAt: Date.UTC(2026, 10, 22, 19, 8),
      },
    ],
  },
  {
    code: 'VRQD02',
    city: '青岛',
    title: '青岛 · 傍晚防波堤',
    sender: '周岚',
    scene: 'coast',
    lat: 36.0671,
    lon: 120.3826,
    particles: 'dust',
    ambience: 'ocean',
    tempC: 14,
    windLevel: 3,
    scentTag: '海盐与旧木',
    hearts: 264,
    publishedAt: Date.UTC(2026, 10, 22, 10, 18),
    palette: {
      top: '#12213b',
      mid: '#5a5367',
      bottom: '#dda574',
      glow: '#ffd096',
      accent: '#ffd3a2',
      ground: '#173644',
    },
    focus: [
      {
        id: 'qd-1',
        x: 0.69,
        y: 0.48,
        note: '太阳落下去的那三分钟，浪会突然变得很轻。像海也在屏住呼吸。',
      },
      {
        id: 'qd-2',
        x: 0.44,
        y: 0.74,
        note: '我在第七块防波石上坐到过末班车。海替我陪了很久，风把外套吹得很响。',
      },
      {
        id: 'qd-3',
        x: 0.84,
        y: 0.61,
        note: '远处那盏灯塔每十二秒闪一次。我数过，今天一次也没有错过。',
      },
    ],
    echoes: [
      {
        id: 'qd-e1',
        message: '青岛的晚霞真的会把海水染成蜜色。替我看一眼栈桥尽头的灯。',
        createdAt: Date.UTC(2026, 10, 22, 11, 32),
      },
    ],
  },
  {
    code: 'VRCD03',
    city: '成都',
    title: '成都 · 桂花巷口',
    sender: '阿澄',
    scene: 'alley',
    lat: 30.5728,
    lon: 104.0668,
    particles: 'firefly',
    ambience: 'wind',
    tempC: 19,
    windLevel: 1,
    scentTag: '桂花与热汤',
    hearts: 208,
    publishedAt: Date.UTC(2026, 10, 21, 14, 6),
    palette: {
      top: '#1a1924',
      mid: '#4a3b35',
      bottom: '#cd8c58',
      glow: '#ffb969',
      accent: '#ffd18d',
      ground: '#2b201c',
    },
    focus: [
      {
        id: 'cd-1',
        x: 0.24,
        y: 0.42,
        note: '巷口的桂花今年开得晚。老板娘说，再等两场雨，香就会落满整条街。',
      },
      {
        id: 'cd-2',
        x: 0.56,
        y: 0.54,
        note: '这家面馆只摆六张桌子。我从小坐到二十二岁，老板还记得我不吃葱。',
      },
      {
        id: 'cd-3',
        x: 0.7,
        y: 0.78,
        note: '石板缝里积着一点雨水。灯光掉进去，像一小片还热着的夜色。',
      },
    ],
    echoes: [
      {
        id: 'cd-e1',
        message: '闻到桂花香了。成都的秋天从来不急着赶路。',
        createdAt: Date.UTC(2026, 10, 21, 16, 40),
      },
      {
        id: 'cd-e2',
        message: '替我在巷口那家面馆加一份臊子。',
        createdAt: Date.UTC(2026, 10, 21, 20, 12),
      },
    ],
  },
  {
    code: 'VRHR04',
    city: '哈尔滨',
    title: '哈尔滨 · 初雪操场',
    sender: '宋野',
    scene: 'snow-field',
    lat: 45.8038,
    lon: 126.5349,
    particles: 'snow',
    ambience: 'snow',
    tempC: -8,
    windLevel: 2,
    scentTag: '雪与铁栏杆',
    hearts: 319,
    publishedAt: Date.UTC(2026, 10, 22, 5, 26),
    palette: {
      top: '#0c1725',
      mid: '#354a59',
      bottom: '#d6e2e5',
      glow: '#d9edff',
      accent: '#eaf6ff',
      ground: '#e5eef0',
    },
    focus: [
      {
        id: 'hr-1',
        x: 0.73,
        y: 0.43,
        note: '教学楼还亮着两扇窗。雪把排球网压弯了，整个操场静得像一张没写字的纸。',
      },
      {
        id: 'hr-2',
        x: 0.29,
        y: 0.66,
        note: '我沿着跑道走了一圈，脚印很快就被新雪盖住。好像这一圈从来没有发生过。',
      },
      {
        id: 'hr-3',
        x: 0.53,
        y: 0.8,
        note: '球门后面埋着我们去年堆的雪人。今年还没人去找它。',
      },
    ],
    echoes: [
      {
        id: 'hr-e1',
        message: '哈尔滨的第一场雪是不是还是先把路灯点亮，再慢慢落下来。',
        createdAt: Date.UTC(2026, 10, 22, 7, 3),
      },
    ],
  },
  {
    code: 'VRDL05',
    city: '大理',
    title: '大理 · 洱海晚风',
    sender: '阿遥',
    scene: 'lake',
    lat: 25.6065,
    lon: 100.2676,
    particles: 'dust',
    ambience: 'wind',
    tempC: 17,
    windLevel: 2,
    scentTag: '水草与冷月',
    hearts: 287,
    publishedAt: Date.UTC(2026, 10, 21, 12, 44),
    palette: {
      top: '#08111f',
      mid: '#29344f',
      bottom: '#6d6e87',
      glow: '#c9d4ff',
      accent: '#dae4ff',
      ground: '#101c2d',
    },
    focus: [
      {
        id: 'dl-1',
        x: 0.7,
        y: 0.33,
        note: '月亮很低，像有人把它随手放在苍山顶上。风从洱海上过来，带着一点凉。',
      },
      {
        id: 'dl-2',
        x: 0.6,
        y: 0.71,
        note: '那条小船今天没有出湖。船头系着的绳子一直轻轻敲着木头。',
      },
      {
        id: 'dl-3',
        x: 0.2,
        y: 0.77,
        note: '我在岸边踩到一根很老的芦苇。它折下去的声音，比风还轻。',
      },
    ],
    echoes: [
      {
        id: 'dl-e1',
        message: '替我多站一会儿。洱海的风会把没说出口的话带走。',
        createdAt: Date.UTC(2026, 10, 21, 14, 18),
      },
    ],
  },
  {
    code: 'VRAG06',
    city: '阿格拉',
    title: '阿格拉 · 泰姬陵破晓',
    sender: '沙贾汗',
    scene: 'lake',
    lat: 27.1751,
    lon: 78.0421,
    particles: 'dust',
    ambience: 'city',
    tempC: 21,
    windLevel: 1,
    scentTag: '白玉与茉莉晨露',
    hearts: 452,
    publishedAt: Date.UTC(2026, 10, 22, 15, 50),
    palette: {
      top: '#426186',
      mid: '#9fb0c8',
      bottom: '#f3d2cb',
      glow: '#ffd2a8',
      accent: '#f4d3b8',
      ground: '#3e5a39',
    },
    focus: [
      {
        id: 'ag-1',
        x: 0.5,
        y: 0.36,
        note: '第一缕淡粉晨光落上白大理石穹顶，整座主陵像浮在晨雾里的珍珠。',
      },
      {
        id: 'ag-2',
        x: 0.24,
        y: 0.48,
        note: '四座白玉宣礼塔隔水对望，查尔巴格花园的丝柏刚沾满露水。',
      },
      {
        id: 'ag-3',
        x: 0.5,
        y: 0.78,
        note: '长池水波平静得像整面镜子，把穹顶和拂晓都完整收进了水里。',
      },
    ],
    echoes: [
      {
        id: 'ag-e1',
        message: '站在长池南端看泰姬陵醒来，才知道白色也可以有这么多层次的温度。',
        createdAt: Date.UTC(2026, 10, 22, 16, 12),
      },
      {
        id: 'ag-e2',
        message: '如果只能替地下的她选一座清晨，那就留住这里吧。',
        createdAt: Date.UTC(2026, 10, 22, 17, 4),
      },
    ],
  },
  {
    code: 'VRRI07',
    city: '复活节岛',
    title: '复活节岛 · 摩艾石像阵',
    sender: '拉帕努伊守望者',
    scene: 'coast',
    lat: -27.1127,
    lon: -109.3497,
    particles: 'dust',
    ambience: 'ocean',
    tempC: 21,
    windLevel: 3,
    scentTag: '火山石与咸潮',
    hearts: 233,
    publishedAt: Date.UTC(2026, 10, 21, 16, 9),
    palette: {
      top: '#284972',
      mid: '#768fb2',
      bottom: '#f5c79e',
      glow: '#ffd4a0',
      accent: '#ffd8a8',
      ground: '#4a5b35',
    },
    focus: [
      {
        id: 'ri-1',
        x: 0.5,
        y: 0.44,
        note: '九尊玄武岩摩艾背对着南太平洋站在阿胡石台上，赤金破晓正好从它们肩膀后面升起。',
      },
      {
        id: 'ri-2',
        x: 0.22,
        y: 0.62,
        note: '拉诺拉拉库火山草坡里还半埋着未雕刻完的石像，像时间按下了暂停。',
      },
      {
        id: 'ri-3',
        x: 0.78,
        y: 0.68,
        note: '这是地球上离其他大陆最远的一座岛，浪声比风声还要辽阔。',
      },
    ],
    echoes: [
      {
        id: 'ri-e1',
        message: '在南太平洋看着摩艾的白珊瑚眼睛亮起时，忽然就不觉得孤单了。',
        createdAt: Date.UTC(2026, 10, 21, 18, 26),
      },
    ],
  },
  {
    code: 'VRRM08',
    city: '罗马',
    title: '罗马 · 斗兽场夕照',
    sender: '奥古斯都',
    scene: 'fog-bridge',
    lat: 41.8902,
    lon: 12.4922,
    particles: 'dust',
    ambience: 'city',
    tempC: 19,
    windLevel: 2,
    scentTag: '洞石夕照',
    hearts: 268,
    publishedAt: Date.UTC(2026, 10, 23, 22, 15),
    palette: {
      top: '#2b3459',
      mid: '#87636c',
      bottom: '#ebb47f',
      glow: '#ffd498',
      accent: '#f2c98d',
      ground: '#766452',
    },
    focus: [
      {
        id: 'rm-1',
        x: 0.54,
        y: 0.36,
        note: '斜阳透过四层残缺的洞石拱洞斜照进竞技场，每一道柱廊都在发光。',
      },
      {
        id: 'rm-2',
        x: 0.78,
        y: 0.58,
        note: '君士坦丁凯旋门旁边的罗马伞松站得很静，像给神圣大道守了两千年。',
      },
      {
        id: 'rm-3',
        x: 0.24,
        y: 0.72,
        note: '墨达苏丹斯古泉前的倒影池像一块温热的琥珀，把整座罗马接进了夜色里。',
      },
    ],
    echoes: [
      {
        id: 'rm-e1',
        message: '地中海的黄昏落在斗兽场石拱上时，真希望有人能在这里替她吹一阵晚风。',
        createdAt: Date.UTC(2026, 10, 23, 23, 2),
      },
    ],
  },
  {
    code: 'VRBJ09',
    city: '北京',
    title: '北京 · 胡同初冬',
    sender: '小满',
    scene: 'hutong',
    lat: 39.9042,
    lon: 116.4074,
    particles: 'snow',
    ambience: 'wind',
    tempC: 2,
    windLevel: 2,
    scentTag: '蜂窝煤与冻柿子',
    hearts: 178,
    publishedAt: Date.UTC(2026, 10, 22, 20, 31),
    palette: {
      top: '#101820',
      mid: '#39444a',
      bottom: '#6f7472',
      glow: '#ffb66f',
      accent: '#dbe7e8',
      ground: '#1d2326',
    },
    focus: [
      {
        id: 'bj-1',
        x: 0.26,
        y: 0.54,
        note: '檐上落了一层很薄的雪。风一吹，就变成一点点白灰飘下来。',
      },
      {
        id: 'bj-2',
        x: 0.62,
        y: 0.62,
        note: '那扇红门还是旧的。门环被摸得发亮，像有人刚刚从这里回家。',
      },
      {
        id: 'bj-3',
        x: 0.74,
        y: 0.82,
        note: '自行车靠在墙边，车筐里落着雪。车主人大概进屋喝热茶去了。',
      },
    ],
    echoes: [
      {
        id: 'bj-e1',
        message: '雪后的胡同会突然变得很安静。好像整座城都放轻了声音。',
        createdAt: Date.UTC(2026, 10, 22, 21, 14),
      },
    ],
  },
  {
    code: 'VRXA10',
    city: '西安',
    title: '西安 · 城墙落日',
    sender: '阿芷',
    scene: 'city-wall',
    lat: 34.3416,
    lon: 108.9398,
    particles: 'dust',
    ambience: 'wind',
    tempC: 12,
    windLevel: 3,
    scentTag: '砖土与晚风',
    hearts: 242,
    publishedAt: Date.UTC(2026, 10, 20, 10, 2),
    palette: {
      top: '#17213a',
      mid: '#7a5a56',
      bottom: '#e0a15e',
      glow: '#ffcb85',
      accent: '#ffdda6',
      ground: '#2c2422',
    },
    focus: [
      {
        id: 'xa-1',
        x: 0.55,
        y: 0.41,
        note: '落日刚好卡在城墙的齿口。风把旗子吹得很直，影子一路铺到砖缝里。',
      },
      {
        id: 'xa-2',
        x: 0.78,
        y: 0.7,
        note: '角楼亮灯了。六百年前有人在这里看黄昏，今天换成了我。',
      },
      {
        id: 'xa-3',
        x: 0.12,
        y: 0.7,
        note: '那棵树的叶子快落光了。可每次起风，它还是像在跟人招手。',
      },
    ],
    echoes: [
      {
        id: 'xa-e1',
        message: '西安的落日有重量。它落在城墙上，也落在每一个过路人的肩上。',
        createdAt: Date.UTC(2026, 10, 20, 12, 23),
      },
    ],
  },
  {
    code: 'VRSY11',
    city: '三亚',
    title: '三亚 · 凌晨海边',
    sender: '南风',
    scene: 'tropic-coast',
    lat: 18.2528,
    lon: 109.5119,
    particles: 'none',
    ambience: 'ocean',
    tempC: 25,
    windLevel: 2,
    scentTag: '椰叶与潮水',
    hearts: 335,
    publishedAt: Date.UTC(2026, 10, 23, 19, 44),
    palette: {
      top: '#07111f',
      mid: '#273e56',
      bottom: '#c28a72',
      glow: '#ffd9ae',
      accent: '#ffe2bd',
      ground: '#0d2e38',
    },
    focus: [
      {
        id: 'sy-1',
        x: 0.28,
        y: 0.46,
        note: '天还没有亮。潮水一遍遍推上岸，又像什么都没带走。',
      },
      {
        id: 'sy-2',
        x: 0.7,
        y: 0.66,
        note: '昨夜有人在这里放过烟花。沙滩上只剩一小截烧黑的引线。',
      },
      {
        id: 'sy-3',
        x: 0.58,
        y: 0.83,
        note: '我赤脚站了一会儿。沙子是凉的，海水比想象中温柔。',
      },
    ],
    echoes: [
      {
        id: 'sy-e1',
        message: '凌晨的海最适合把心事说出口。浪会替你保守秘密。',
        createdAt: Date.UTC(2026, 10, 23, 20, 17),
      },
    ],
  },
  {
    code: 'VRGE12',
    city: '格鲁吉亚',
    title: '格鲁吉亚 · 圣剑双峰',
    sender: '高加索牧风人',
    scene: 'plateau',
    lat: 43.1249,
    lon: 42.6589,
    particles: 'snow',
    ambience: 'snow',
    tempC: 2,
    windLevel: 2,
    scentTag: '雪松与晨雾岩石',
    hearts: 409,
    publishedAt: Date.UTC(2026, 10, 20, 18, 58),
    palette: {
      top: '#2a4a7a',
      mid: '#7691b8',
      bottom: '#f5cbb8',
      glow: '#ffd8ba',
      accent: '#ffd6c4',
      ground: '#344a32',
    },
    focus: [
      {
        id: 'ge-1',
        x: 0.48,
        y: 0.24,
        note: '乌什巴双刃雪峰在破晓第一缕日光里变成了玫瑰金，像高加索山脊插着的两把剑。',
      },
      {
        id: 'ge-2',
        x: 0.73,
        y: 0.62,
        note: '石砌修道院的火盆刚升起烟，圣钟的余音沿着冷水湖面传过山谷。',
      },
      {
        id: 'ge-3',
        x: 0.25,
        y: 0.68,
        note: '冷杉林里守了千年的方形石碉楼还留着微弱窗光，天亮前风雪就已经停了。',
      },
    ],
    echoes: [
      {
        id: 'ge-e1',
        message: '在斯瓦涅季抬头看圣剑双峰的日照金山，会突然觉得自己离天空很近。',
        createdAt: Date.UTC(2026, 10, 20, 21, 35),
      },
    ],
  },
  {
    code: 'VRLA13',
    city: '洛杉矶',
    title: '洛杉矶 · 格里菲斯天文台',
    sender: '爱乐夜行者',
    scene: 'plateau',
    lat: 34.1184,
    lon: -118.3004,
    particles: 'firefly',
    ambience: 'wind',
    tempC: 21,
    windLevel: 2,
    scentTag: '加州紫金夜风与爵士黑胶',
    hearts: 416,
    publishedAt: Date.UTC(2026, 10, 24, 7, 20),
    palette: {
      top: '#2c1c56',
      mid: '#763b78',
      bottom: '#ff9c6e',
      glow: '#ffd496',
      accent: '#dfa8ff',
      ground: '#181426',
    },
    focus: [
      {
        id: 'la13-1',
        x: 0.32,
        y: 0.56,
        note: '紫金日落漫过山坡路灯时，有人穿着明黄长裙踩着爵士节拍转了一圈。',
      },
      {
        id: 'la13-2',
        x: 0.68,
        y: 0.44,
        note: '格里菲斯天文台三座铜绿穹顶亮起暖灯，山脚下是百万点洛杉矶的星海。',
      },
    ],
    echoes: [
      {
        id: 'la13-e1',
        message: '在格里菲斯的紫金暮光里，连晚风都像一段刚刚落下的钢琴尾音。',
        createdAt: Date.UTC(2026, 10, 24, 8, 12),
      },
    ],
  },
  {
    code: 'VRGZ14',
    city: '吉萨',
    title: '吉萨 · 金字塔与狮身人面像',
    sender: '尼罗河行者',
    scene: 'hawaii-sunset',
    lat: 29.9792,
    lon: 31.1342,
    particles: 'dust',
    ambience: 'wind',
    tempC: 27,
    windLevel: 2,
    scentTag: '撒哈拉暖沙与乳香',
    hearts: 438,
    publishedAt: Date.UTC(2026, 10, 24, 4, 45),
    palette: {
      top: '#283058',
      mid: '#875c68',
      bottom: '#f2aa68',
      glow: '#ffcc7c',
      accent: '#f5cc82',
      ground: '#c79b64',
    },
    focus: [
      {
        id: 'gz-1',
        x: 0.45,
        y: 0.42,
        note: '胡夫、哈夫拉与孟卡拉三座金字塔在落日余晖中排成一线，塔尖黄金顶石还在微微发亮。',
      },
      {
        id: 'gz-2',
        x: 0.72,
        y: 0.6,
        note: '斯芬克斯胸前梦想石碑火坛刚被点亮，尼罗河的晚风静静绕过沙丘。',
      },
    ],
    echoes: [
      {
        id: 'gz-e1',
        message: '在撒哈拉看着猎户座三颗星慢慢浮现在金字塔顶上，时间像慢了一百倍。',
        createdAt: Date.UTC(2026, 10, 24, 5, 30),
      },
    ],
  },
  {
    code: 'VRIS15',
    city: '雷克雅未克',
    title: '雷克雅未克 · 极光冰湾',
    sender: '北纬六十四',
    scene: 'iceland-aurora',
    lat: 64.1466,
    lon: -21.9426,
    particles: 'snow',
    ambience: 'snow',
    tempC: -2,
    windLevel: 2,
    scentTag: '冰川冷空气与松针雪',
    hearts: 465,
    publishedAt: Date.UTC(2026, 10, 23, 23, 15),
    palette: {
      top: '#040b18',
      mid: '#0c2338',
      bottom: '#14424e',
      glow: '#7cf5c4',
      accent: '#c8ffeb',
      ground: '#05101a',
    },
    focus: [
      {
        id: 'is15-1',
        x: 0.48,
        y: 0.28,
        note: '极光是地球磁场和太阳风撞出的光——你在地核最深处，一定也和它连着同一根磁感线。',
      },
      {
        id: 'is15-2',
        x: 0.68,
        y: 0.78,
        note: '冰湾的水面安静得像镜子，把一整条绿色星河接住了。',
      },
    ],
    echoes: [
      {
        id: 'is15-e1',
        message: '站在冰岛看极光时，突然觉得整颗地球都在轻声呼吸。',
        createdAt: Date.UTC(2026, 10, 24, 1, 5),
      },
    ],
  },
  {
    code: 'VRCT16',
    city: '开普敦',
    title: '开普敦 · 桌山云瀑与南大洋',
    sender: '好望角旅人',
    scene: 'capetown-summer',
    lat: -33.9249,
    lon: 18.4241,
    particles: 'dust',
    ambience: 'wind',
    tempC: 25,
    windLevel: 3,
    scentTag: '南大洋海风与桉树清香',
    hearts: 318,
    publishedAt: Date.UTC(2026, 10, 23, 15, 20),
    palette: {
      top: '#1c5a8a',
      mid: '#6ba8c8',
      bottom: '#f4d3a2',
      glow: '#fff0cc',
      accent: '#ffffff',
      ground: '#13314a',
    },
    focus: [
      {
        id: 'ct16-1',
        x: 0.54,
        y: 0.39,
        note: '桌山顶上铺着一层白雾，像有人给南半球的夏天盖了条桌布。',
      },
      {
        id: 'ct16-2',
        x: 0.44,
        y: 0.76,
        note: '大西洋和印度洋的风在这儿撞在一起，吹得整个人都轻快起来。',
      },
    ],
    echoes: [
      {
        id: 'ct16-e1',
        message: '南半球的阳光好透亮，连云朵都像刚晒过一样蓬松。',
        createdAt: Date.UTC(2026, 10, 23, 17, 10),
      },
    ],
  },
  {
    code: 'VRKY17',
    city: '京都',
    title: '京都 · 鸭川暮色风铃',
    sender: '木廊听风',
    scene: 'kyoto-river',
    lat: 35.0116,
    lon: 135.7681,
    particles: 'firefly',
    ambience: 'wind',
    tempC: 16,
    windLevel: 1,
    scentTag: '桧木廊檐与河畔晚风',
    hearts: 356,
    publishedAt: Date.UTC(2026, 10, 23, 11, 40),
    palette: {
      top: '#181e3a',
      mid: '#4a4068',
      bottom: '#d48a78',
      glow: '#ffd098',
      accent: '#ffe6bd',
      ground: '#121526',
    },
    focus: [
      {
        id: 'ky17-1',
        x: 0.52,
        y: 0.56,
        note: '河岸一排町屋刚点亮暖灯，风铃隔几秒轻轻响一下。',
      },
      {
        id: 'ky17-2',
        x: 0.44,
        y: 0.78,
        note: '水声盖住了车流，坐在石阶上能听见很远以外的笑声。',
      },
    ],
    echoes: [
      {
        id: 'ky17-e1',
        message: '傍晚的鸭川让人觉得一天可以走得很慢很慢。',
        createdAt: Date.UTC(2026, 10, 23, 13, 18),
      },
    ],
  },
  {
    code: 'VRPR18',
    city: '巴黎',
    title: '巴黎 · 塞纳河黄昏路灯',
    sender: '左岸散步者',
    scene: 'paris-seine',
    lat: 48.8566,
    lon: 2.3522,
    particles: 'dust',
    ambience: 'city',
    tempC: 14,
    windLevel: 1,
    scentTag: '旧书摊纸香与晚风咖啡',
    hearts: 374,
    publishedAt: Date.UTC(2026, 10, 22, 19, 30),
    palette: {
      top: '#131d38',
      mid: '#3e4268',
      bottom: '#d89a7a',
      glow: '#ffd89e',
      accent: '#ffebc8',
      ground: '#0d1426',
    },
    focus: [
      {
        id: 'pr18-1',
        x: 0.66,
        y: 0.32,
        note: '整点一到，铁塔尖的灯光轻轻闪起来，桥上路过的人都停下了脚步。',
      },
      {
        id: 'pr18-2',
        x: 0.36,
        y: 0.72,
        note: '河边人来人往的脚步声和远处手风琴混在一起，是活生生的人间烟火。',
      },
    ],
    echoes: [
      {
        id: 'pr18-e1',
        message: '左岸的晚风总是带着烤栗子和旧书页的味道。',
        createdAt: Date.UTC(2026, 10, 22, 21, 5),
      },
    ],
  },
]

const DEFAULT_SEED_CODES = [
  'VRAG06',
  'VRRI07',
  'VRRM08',
  'VRDL05',
  'VRHR04',
  'VRGE12',
  'VRLA13',
  'VRGZ14',
  'VRIS15',
  'VRKY17',
  'VRPR18',
] as const
const DEFAULT_SEED_CODE_SET = new Set<string>(DEFAULT_SEED_CODES)
const ALL_SEED_BY_CODE = new Map(ALL_SEEDS.map((seed) => [seed.code, seed]))
const SEEDS: SeedMeta[] = DEFAULT_SEED_CODES.flatMap((code) => {
  const seed = ALL_SEED_BY_CODE.get(code)
  return seed ? [seed] : []
})
const SEED_BY_CODE = new Map(SEEDS.map((seed) => [seed.code, seed]))
// 旧 2D 城市保留完整原数据，仅通过已知 code 访问，不进入默认预览或信标。
const LEGACY_SEED_BY_CODE = new Map(
  ALL_SEEDS.filter((seed) => !DEFAULT_SEED_CODE_SET.has(seed.code)).map((seed) => [seed.code, seed]),
)

export const RADIO_CITY_COORDS: Record<string, { lat: number; lon: number }> = Object.fromEntries(
  RADIO_WORLD_SCENES.map((scene) => [scene.city, scene.coords]),
)

const LEGACY_RADIO_CITY_COORDS: Record<string, { lat: number; lon: number }> = {
  北京: { lat: 39.9042, lon: 116.4074 },
  杭州: { lat: 30.2741, lon: 120.1551 },
  成都: { lat: 30.5728, lon: 104.0668 },
  西安: { lat: 34.3416, lon: 108.9398 },
  三亚: { lat: 18.2528, lon: 109.5119 },
  青岛: { lat: 36.0671, lon: 120.3826 },
  开普敦: { lat: -33.9249, lon: 18.4241 },
}

export function cityCoords(city: string) {
  const name = city.trim()
  const direct = RADIO_CITY_COORDS[name] ?? LEGACY_RADIO_CITY_COORDS[name]
  if (direct) return direct
  const hash = seedOf(name || 'earth')
  return {
    lat: 18 + (hash % 2800) / 100,
    lon: 74 + ((hash >>> 8) % 5600) / 100,
  }
}

function seedMetaByCode(code: string) {
  const normalized = code.trim().toUpperCase()
  return SEED_BY_CODE.get(normalized) ?? LEGACY_SEED_BY_CODE.get(normalized) ?? null
}

function packetFor(meta: SeedMeta, image: string): VisionPacket {
  return {
    id: `seed-${meta.code.toLowerCase()}`,
    title: meta.title,
    sender: meta.sender,
    city: meta.city,
    image,
    particles: meta.particles,
    ambience: meta.ambience,
    voice: null,
    tempC: meta.tempC,
    windLevel: meta.windLevel,
    scentTag: meta.scentTag,
    focus: meta.focus,
    createdAt: meta.publishedAt,
  }
}

export function getSeedSignal(code: string): RadioSignal | null {
  const meta = seedMetaByCode(code)
  if (!meta) return null
  return {
    code: meta.code,
    packet: packetFor(meta, imageFor(meta, W, H)),
    hearts: meta.hearts,
    echoes: meta.echoes,
    visibility: 'public',
    origin: 'seed',
    publishedAt: meta.publishedAt,
  }
}

export function getSeedVisionByCode(code: string): RadioSignal | null {
  return getSeedSignal(code)
}

export function getSeedPreview(code: string): RadioSignalPreview | null {
  const meta = seedMetaByCode(code)
  if (!meta) return null
  return {
    code: meta.code,
    title: meta.title,
    sender: meta.sender,
    city: meta.city,
    thumbnail: imageFor(meta, 480, 300),
    tempC: meta.tempC,
    windLevel: meta.windLevel,
    scentTag: meta.scentTag,
    particles: meta.particles,
    ambience: meta.ambience,
    hasVoice: false,
    hearts: meta.hearts,
    visibility: 'public',
    origin: 'seed',
    publishedAt: meta.publishedAt,
  }
}

export function listSeedPreviews() {
  return SEEDS.map((meta) => getSeedPreview(meta.code)).filter((item): item is RadioSignalPreview => item !== null)
}

export function seedBrief(code: string) {
  const meta = seedMetaByCode(code)
  return meta ? { code: meta.code, title: meta.title, sender: meta.sender, city: meta.city } : null
}

export function seedSignalCodes() {
  return SEEDS.map((seed) => seed.code)
}

export function isSeedCode(code: string) {
  return seedMetaByCode(code) !== null
}

export function seedCityId(code: string) {
  return seedMetaByCode(code)?.city ?? null
}