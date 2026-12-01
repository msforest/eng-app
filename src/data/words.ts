// 英语单词闯关 · 词库与出题逻辑
// 从原微信小程序 wq-words.js 1:1 移植，保留全部 100 个单词与 10 个关卡。
// 路径统一为 /assets/... （Tauri WebView 中解析为 tauri://localhost/assets/...）

export interface Word {
  key: string;
  word: string;
  zh: string;
  image: string;
  audio: string;
}

export interface Level {
  id: string;
  category: string;
  categoryName: string;
  name: string;
  icon: string;
  tone: string;
  keys: string[];
}

export interface QuestionOption extends Word {}

export interface Question {
  key: string;
  targetKey: string;
  targetWord: string;
  targetZh: string;
  correctIndex: number;
  options: QuestionOption[];
}

const img = (name: string): string => `/assets/images/${name}`;
const aud = (name: string): string => `/assets/audio/${name}.mp3`;

function w(key: string, word: string, zh: string, image: string, audio?: string): Word {
  return { key, word, zh, image: img(image), audio: aud(audio ?? key) };
}

export const WORDS: Record<string, Word> = {
  // 动物（png）
  cat: w('cat', 'cat', '猫', 'cat.png'),
  dog: w('dog', 'dog', '狗', 'dog.png'),
  rabbit: w('rabbit', 'rabbit', '兔子', 'rabbit.png'),
  fox: w('fox', 'fox', '狐狸', 'fox.png'),
  panda: w('panda', 'panda', '熊猫', 'panda.png'),
  lion: w('lion', 'lion', '狮子', 'lion.png'),
  bear: w('bear', 'bear', '熊', 'bear.png'),
  pig: w('pig', 'pig', '猪', 'pig.png'),
  cow: w('cow', 'cow', '奶牛', 'cow.png'),
  frog: w('frog', 'frog', '青蛙', 'frog.png'),
  bird: w('bird', 'bird', '鸟', 'bird.png'),
  fish: w('fish', 'fish', '鱼', 'fish.png'),
  // 工程车（svg）
  excavator: w('excavator', 'excavator', '挖掘机', 'excavator.svg'),
  bulldozer: w('bulldozer', 'bulldozer', '推土机', 'bulldozer.svg'),
  crane: w('crane', 'crane', '起重机', 'crane.svg'),
  dump_truck: w('dump_truck', 'dump truck', '自卸卡车', 'dump_truck.svg'),
  cement_mixer: w('cement_mixer', 'cement mixer', '搅拌车', 'cement_mixer.svg'),
  // 车辆（svg）
  car: w('car', 'car', '小汽车', 'car.svg'),
  bus: w('bus', 'bus', '公交车', 'bus.svg'),
  taxi: w('taxi', 'taxi', '出租车', 'taxi.svg'),
  bike: w('bike', 'bike', '自行车', 'bike.svg'),
  train: w('train', 'train', '火车', 'train.svg'),
  truck: w('truck', 'truck', '卡车', 'truck.svg'),
  motorcycle: w('motorcycle', 'motorcycle', '摩托车', 'motorcycle.svg'),
  subway: w('subway', 'subway', '地铁', 'subway.svg'),
  van: w('van', 'van', '面包车', 'van.svg'),
  tram: w('tram', 'tram', '有轨电车', 'tram.svg'),
  // 动物进阶（svg）
  tiger: w('tiger', 'tiger', '老虎', 'tiger.svg'),
  monkey: w('monkey', 'monkey', '猴子', 'monkey.svg'),
  elephant: w('elephant', 'elephant', '大象', 'elephant.svg'),
  horse: w('horse', 'horse', '马', 'horse.svg'),
  sheep: w('sheep', 'sheep', '绵羊', 'sheep.svg'),
  duck: w('duck', 'duck', '鸭子', 'duck.svg'),
  turtle: w('turtle', 'turtle', '乌龟', 'turtle.svg'),
  snake: w('snake', 'snake', '蛇', 'snake.svg'),
  // 工程车续（svg）
  forklift: w('forklift', 'forklift', '叉车', 'forklift.svg'),
  tractor: w('tractor', 'tractor', '拖拉机', 'tractor.svg'),
  road_roller: w('road_roller', 'road roller', '压路机', 'road_roller.svg'),
  tanker: w('tanker', 'tanker', '油罐车', 'tanker.svg'),
  trailer: w('trailer', 'trailer', '拖车', 'trailer.svg'),
  // 颜色（svg）
  red: w('red', 'red', '红色', 'red.svg'),
  yellow: w('yellow', 'yellow', '黄色', 'yellow.svg'),
  blue: w('blue', 'blue', '蓝色', 'blue.svg'),
  green: w('green', 'green', '绿色', 'green.svg'),
  orange: w('orange', 'orange', '橙色', 'orange.svg'),
  purple: w('purple', 'purple', '紫色', 'purple.svg'),
  pink: w('pink', 'pink', '粉色', 'pink.svg'),
  black: w('black', 'black', '黑色', 'black.svg'),
  white: w('white', 'white', '白色', 'white.svg'),
  brown: w('brown', 'brown', '棕色', 'brown.svg'),
  // 数字（svg）
  one: w('one', 'one', '一', 'one.svg'),
  two: w('two', 'two', '二', 'two.svg'),
  three: w('three', 'three', '三', 'three.svg'),
  four: w('four', 'four', '四', 'four.svg'),
  five: w('five', 'five', '五', 'five.svg'),
  six: w('six', 'six', '六', 'six.svg'),
  seven: w('seven', 'seven', '七', 'seven.svg'),
  eight: w('eight', 'eight', '八', 'eight.svg'),
  nine: w('nine', 'nine', '九', 'nine.svg'),
  ten: w('ten', 'ten', '十', 'ten.svg'),
  // 衣服（svg）
  hat: w('hat', 'hat', '帽子', 'hat.svg'),
  shirt: w('shirt', 'shirt', 'T恤', 'shirt.svg'),
  pants: w('pants', 'pants', '裤子', 'pants.svg'),
  dress: w('dress', 'dress', '连衣裙', 'dress.svg'),
  shoes: w('shoes', 'shoes', '鞋子', 'shoes.svg'),
  socks: w('socks', 'socks', '袜子', 'socks.svg'),
  jacket: w('jacket', 'jacket', '夹克', 'jacket.svg'),
  skirt: w('skirt', 'skirt', '裙子', 'skirt.svg'),
  sweater: w('sweater', 'sweater', '毛衣', 'sweater.svg'),
  scarf: w('scarf', 'scarf', '围巾', 'scarf.svg'),
  // 身体部位（svg）
  head: w('head', 'head', '头', 'head.svg'),
  eye: w('eye', 'eye', '眼睛', 'eye.svg'),
  ear: w('ear', 'ear', '耳朵', 'ear.svg'),
  nose: w('nose', 'nose', '鼻子', 'nose.svg'),
  mouth: w('mouth', 'mouth', '嘴巴', 'mouth.svg'),
  hand: w('hand', 'hand', '手', 'hand.svg'),
  foot: w('foot', 'foot', '脚', 'foot.svg'),
  arm: w('arm', 'arm', '手臂', 'arm.svg'),
  leg: w('leg', 'leg', '腿', 'leg.svg'),
  hair: w('hair', 'hair', '头发', 'hair.svg'),
  // 家里物品（svg）
  bed: w('bed', 'bed', '床', 'bed.svg'),
  chair: w('chair', 'chair', '椅子', 'chair.svg'),
  table: w('table', 'table', '桌子', 'table.svg'),
  sofa: w('sofa', 'sofa', '沙发', 'sofa.svg'),
  lamp: w('lamp', 'lamp', '台灯', 'lamp.svg'),
  clock: w('clock', 'clock', '时钟', 'clock.svg'),
  cup: w('cup', 'cup', '杯子', 'cup.svg'),
  plate: w('plate', 'plate', '盘子', 'plate.svg'),
  fan: w('fan', 'fan', '风扇', 'fan.svg'),
  fridge: w('fridge', 'fridge', '冰箱', 'fridge.svg'),
  // 形状（svg）
  circle: w('circle', 'circle', '圆形', 'circle.svg'),
  square: w('square', 'square', '正方形', 'square.svg'),
  triangle: w('triangle', 'triangle', '三角形', 'triangle.svg'),
  rectangle: w('rectangle', 'rectangle', '长方形', 'rectangle.svg'),
  oval: w('oval', 'oval', '椭圆形', 'oval.svg'),
  star: w('star', 'star', '星形', 'star.svg'),
  heart: w('heart', 'heart', '心形', 'heart.svg'),
  diamond: w('diamond', 'diamond', '菱形', 'diamond.svg'),
  pentagon: w('pentagon', 'pentagon', '五边形', 'pentagon.svg'),
  hexagon: w('hexagon', 'hexagon', '六边形', 'hexagon.svg'),
};

export const LEVELS: Level[] = [
  {
    id: 'animal-1', category: 'animal', categoryName: '动物', name: '动物入门', icon: '🐾', tone: '#E8F3FF',
    keys: ['cat', 'dog', 'rabbit', 'fox', 'panda', 'lion', 'tiger', 'monkey', 'elephant', 'horse'],
  },
  {
    id: 'animal-2', category: 'animal', categoryName: '动物', name: '动物进阶', icon: '🐾', tone: '#E8F3FF',
    keys: ['bear', 'pig', 'cow', 'frog', 'bird', 'fish', 'sheep', 'duck', 'turtle', 'snake'],
  },
  {
    id: 'color-1', category: 'color', categoryName: '颜色', name: '颜色认知', icon: '🎨', tone: '#FFEBEE',
    keys: ['red', 'yellow', 'blue', 'green', 'orange', 'purple', 'pink', 'black', 'white', 'brown'],
  },
  {
    id: 'number-1', category: 'number', categoryName: '数字', name: '数字 1-10', icon: '🔢', tone: '#E3F2FF',
    keys: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
  },
  {
    id: 'clothes-1', category: 'clothes', categoryName: '衣服', name: '衣服认知', icon: '👕', tone: '#FFF3E0',
    keys: ['hat', 'shirt', 'pants', 'dress', 'shoes', 'socks', 'jacket', 'skirt', 'sweater', 'scarf'],
  },
  {
    id: 'body-1', category: 'body', categoryName: '身体部位', name: '认识身体', icon: '🧒', tone: '#FCE4EC',
    keys: ['head', 'eye', 'ear', 'nose', 'mouth', 'hand', 'foot', 'arm', 'leg', 'hair'],
  },
  {
    id: 'home-1', category: 'home', categoryName: '家里物品', name: '家里的东西', icon: '🏠', tone: '#FFF8E1',
    keys: ['bed', 'chair', 'table', 'sofa', 'lamp', 'clock', 'cup', 'plate', 'fan', 'fridge'],
  },
  {
    id: 'shape-1', category: 'shape', categoryName: '形状', name: '形状认知', icon: '⭐', tone: '#E8EAF6',
    keys: ['circle', 'square', 'triangle', 'rectangle', 'oval', 'star', 'heart', 'diamond', 'pentagon', 'hexagon'],
  },
  {
    id: 'vehicle-1', category: 'vehicle', categoryName: '工程车', name: '工程车大集合', icon: '🚜', tone: '#FFF2D9',
    keys: ['excavator', 'bulldozer', 'crane', 'dump_truck', 'cement_mixer', 'forklift', 'tractor', 'road_roller', 'tanker', 'trailer'],
  },
  {
    id: 'vehicle-life', category: 'life', categoryName: '生活车辆', name: '生活中的车子', icon: '🚗', tone: '#FFE9E3',
    keys: ['car', 'bus', 'taxi', 'bike', 'train', 'truck', 'motorcycle', 'subway', 'van', 'tram'],
  },
];

export const PROMPT_PREFIX_AUDIO = '/assets/audio/prompt-prefix.mp3';
export const CORRECT_AUDIO = '/assets/audio/correct.mp3';
export const WRONG_AUDIO = '/assets/audio/wrong.mp3';

export function shuffle<T>(list: T[]): T[] {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

// 出题：每关 10 题，每题 1 个正确答案 + 2 个干扰项，顺序打乱
export function buildQuestions(level: Level): Question[] {
  const pool = level.keys.map((key) => WORDS[key]).filter((item): item is Word => Boolean(item));
  return shuffle(pool).map((answer) => {
    const distractors = shuffle(pool.filter((item) => item.key !== answer.key)).slice(0, 2);
    const options = shuffle([answer].concat(distractors));
    let correctIndex = 0;
    for (let i = 0; i < options.length; i += 1) {
      if (options[i].key === answer.key) {
        correctIndex = i;
        break;
      }
    }
    return {
      key: answer.key,
      targetKey: answer.key,
      targetWord: answer.word,
      targetZh: answer.zh,
      correctIndex,
      options,
    };
  });
}

export function getLevel(levelId: string): Level | null {
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (LEVELS[i].id === levelId) {
      return LEVELS[i];
    }
  }
  return null;
}

export function getNextLevel(levelId: string): Level | null {
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (LEVELS[i].id === levelId) {
      return i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
    }
  }
  return null;
}
