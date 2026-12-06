// 英语单词闯关 · 词库与出题逻辑
// 由 scripts/sync-words.mjs 从原微信小程序 wq-words.js 自动同步，共 130 个单词 / 12 个关卡。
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
  "cat": w("cat", "cat", "猫", "cat.png", "cat"),
  "dog": w("dog", "dog", "狗", "dog.svg", "dog"),
  "rabbit": w("rabbit", "rabbit", "兔子", "rabbit.png", "rabbit"),
  "fox": w("fox", "fox", "狐狸", "fox.png", "fox"),
  "panda": w("panda", "panda", "熊猫", "panda.svg", "panda"),
  "lion": w("lion", "lion", "狮子", "lion.png", "lion"),
  "bear": w("bear", "bear", "熊", "bear.svg", "bear"),
  "pig": w("pig", "pig", "猪", "pig.png", "pig"),
  "cow": w("cow", "cow", "奶牛", "cow.png", "cow"),
  "frog": w("frog", "frog", "青蛙", "frog.png", "frog"),
  "bird": w("bird", "bird", "鸟", "bird.png", "bird"),
  "fish": w("fish", "fish", "鱼", "fish.png", "fish"),
  "excavator": w("excavator", "excavator", "挖掘机", "excavator.svg", "excavator"),
  "bulldozer": w("bulldozer", "bulldozer", "推土机", "bulldozer.svg", "bulldozer"),
  "crane": w("crane", "crane", "起重机", "crane.svg", "crane"),
  "dump_truck": w("dump_truck", "dump truck", "自卸卡车", "dump_truck.svg", "dump_truck"),
  "cement_mixer": w("cement_mixer", "cement mixer", "搅拌车", "cement_mixer.svg", "cement_mixer"),
  "car": w("car", "car", "小汽车", "car.svg", "car"),
  "bus": w("bus", "bus", "公交车", "bus.svg", "bus"),
  "taxi": w("taxi", "taxi", "出租车", "taxi.svg", "taxi"),
  "bike": w("bike", "bike", "自行车", "bike.svg", "bike"),
  "train": w("train", "train", "火车", "train.svg", "train"),
  "truck": w("truck", "truck", "卡车", "truck.svg", "truck"),
  "tiger": w("tiger", "tiger", "老虎", "tiger.svg", "tiger"),
  "monkey": w("monkey", "monkey", "猴子", "monkey.svg", "monkey"),
  "elephant": w("elephant", "elephant", "大象", "elephant.svg", "elephant"),
  "horse": w("horse", "horse", "马", "horse.svg", "horse"),
  "sheep": w("sheep", "sheep", "绵羊", "sheep.svg", "sheep"),
  "duck": w("duck", "duck", "鸭子", "duck.svg", "duck"),
  "turtle": w("turtle", "turtle", "乌龟", "turtle.svg", "turtle"),
  "snake": w("snake", "snake", "蛇", "snake.svg", "snake"),
  "forklift": w("forklift", "forklift", "叉车", "forklift.svg", "forklift"),
  "tractor": w("tractor", "tractor", "拖拉机", "tractor.svg", "tractor"),
  "road_roller": w("road_roller", "road roller", "压路机", "road_roller.svg", "road_roller"),
  "tanker": w("tanker", "tanker", "油罐车", "tanker.svg", "tanker"),
  "trailer": w("trailer", "trailer", "拖车", "trailer.svg", "trailer"),
  "motorcycle": w("motorcycle", "motorcycle", "摩托车", "motorcycle.svg", "motorcycle"),
  "subway": w("subway", "subway", "地铁", "subway.svg", "subway"),
  "van": w("van", "van", "面包车", "van.svg", "van"),
  "tram": w("tram", "tram", "有轨电车", "tram.svg", "tram"),
  "red": w("red", "red", "红色", "red.svg", "red"),
  "yellow": w("yellow", "yellow", "黄色", "yellow.svg", "yellow"),
  "blue": w("blue", "blue", "蓝色", "blue.svg", "blue"),
  "green": w("green", "green", "绿色", "green.svg", "green"),
  "orange": w("orange", "orange", "橙色", "orange.svg", "orange"),
  "purple": w("purple", "purple", "紫色", "purple.svg", "purple"),
  "pink": w("pink", "pink", "粉色", "pink.svg", "pink"),
  "black": w("black", "black", "黑色", "black.svg", "black"),
  "white": w("white", "white", "白色", "white.svg", "white"),
  "brown": w("brown", "brown", "棕色", "brown.svg", "brown"),
  "one": w("one", "one", "一", "one.svg", "one"),
  "two": w("two", "two", "二", "two.svg", "two"),
  "three": w("three", "three", "三", "three.svg", "three"),
  "four": w("four", "four", "四", "four.svg", "four"),
  "five": w("five", "five", "五", "five.svg", "five"),
  "six": w("six", "six", "六", "six.svg", "six"),
  "seven": w("seven", "seven", "七", "seven.svg", "seven"),
  "eight": w("eight", "eight", "八", "eight.svg", "eight"),
  "nine": w("nine", "nine", "九", "nine.svg", "nine"),
  "ten": w("ten", "ten", "十", "ten.svg", "ten"),
  "eleven": w("eleven", "eleven", "十一", "11.svg", "eleven"),
  "twelve": w("twelve", "twelve", "十二", "12.svg", "twelve"),
  "thirteen": w("thirteen", "thirteen", "十三", "13.svg", "thirteen"),
  "fourteen": w("fourteen", "fourteen", "十四", "14.svg", "fourteen"),
  "fifteen": w("fifteen", "fifteen", "十五", "15.svg", "fifteen"),
  "sixteen": w("sixteen", "sixteen", "十六", "16.svg", "sixteen"),
  "seventeen": w("seventeen", "seventeen", "十七", "17.svg", "seventeen"),
  "eighteen": w("eighteen", "eighteen", "十八", "18.svg", "eighteen"),
  "nineteen": w("nineteen", "nineteen", "十九", "19.svg", "nineteen"),
  "twenty": w("twenty", "twenty", "二十", "20.svg", "twenty"),
  "hat": w("hat", "hat", "帽子", "hat.svg", "hat"),
  "shirt": w("shirt", "shirt", "T恤", "shirt.svg", "shirt"),
  "pants": w("pants", "pants", "裤子", "pants.svg", "pants"),
  "dress": w("dress", "dress", "连衣裙", "dress.svg", "dress"),
  "shoes": w("shoes", "shoes", "鞋子", "shoes.svg", "shoes"),
  "socks": w("socks", "socks", "袜子", "socks.svg", "socks"),
  "jacket": w("jacket", "jacket", "夹克", "jacket.svg", "jacket"),
  "skirt": w("skirt", "skirt", "裙子", "skirt.svg", "skirt"),
  "sweater": w("sweater", "sweater", "毛衣", "sweater.svg", "sweater"),
  "scarf": w("scarf", "scarf", "围巾", "scarf.svg", "scarf"),
  "head": w("head", "head", "头", "head.svg", "head"),
  "eye": w("eye", "eye", "眼睛", "eye.svg", "eye"),
  "ear": w("ear", "ear", "耳朵", "ear.svg", "ear"),
  "nose": w("nose", "nose", "鼻子", "nose.svg", "nose"),
  "mouth": w("mouth", "mouth", "嘴巴", "mouth.svg", "mouth"),
  "hand": w("hand", "hand", "手", "hand.svg", "hand"),
  "foot": w("foot", "foot", "脚", "foot.svg", "foot"),
  "arm": w("arm", "arm", "手臂", "arm.svg", "arm"),
  "leg": w("leg", "leg", "腿", "leg.svg", "leg"),
  "hair": w("hair", "hair", "头发", "hair.svg", "hair"),
  "bed": w("bed", "bed", "床", "bed.svg", "bed"),
  "chair": w("chair", "chair", "椅子", "chair.svg", "chair"),
  "table": w("table", "table", "桌子", "table.svg", "table"),
  "sofa": w("sofa", "sofa", "沙发", "sofa.svg", "sofa"),
  "lamp": w("lamp", "lamp", "台灯", "lamp.svg", "lamp"),
  "clock": w("clock", "clock", "时钟", "clock.svg", "clock"),
  "cup": w("cup", "cup", "杯子", "cup.svg", "cup"),
  "plate": w("plate", "plate", "盘子", "plate.svg", "plate"),
  "fan": w("fan", "fan", "风扇", "fan.svg", "fan"),
  "fridge": w("fridge", "fridge", "冰箱", "fridge.svg", "fridge"),
  "circle": w("circle", "circle", "圆形", "circle.svg", "circle"),
  "square": w("square", "square", "正方形", "square.svg", "square"),
  "triangle": w("triangle", "triangle", "三角形", "triangle.svg", "triangle"),
  "rectangle": w("rectangle", "rectangle", "长方形", "rectangle.svg", "rectangle"),
  "oval": w("oval", "oval", "椭圆形", "oval.svg", "oval"),
  "star": w("star", "star", "星形", "star.svg", "star"),
  "heart": w("heart", "heart", "心形", "heart.svg", "heart"),
  "diamond": w("diamond", "diamond", "菱形", "diamond.svg", "diamond"),
  "pentagon": w("pentagon", "pentagon", "五边形", "pentagon.svg", "pentagon"),
  "hexagon": w("hexagon", "hexagon", "六边形", "hexagon.svg", "hexagon"),
  "sunny": w("sunny", "sunny", "晴天", "sunny.svg", "sunny"),
  "rainy": w("rainy", "rainy", "下雨", "rainy.svg", "rainy"),
  "cloudy": w("cloudy", "cloudy", "多云", "cloudy.svg", "cloudy"),
  "windy": w("windy", "windy", "刮风", "windy.svg", "windy"),
  "snowy": w("snowy", "snowy", "下雪", "snowy.svg", "snowy"),
  "rainbow": w("rainbow", "rainbow", "彩虹", "rainbow.svg", "rainbow"),
  "thunder": w("thunder", "thunder", "打雷", "thunder.svg", "thunder"),
  "foggy": w("foggy", "foggy", "有雾", "foggy.svg", "foggy"),
  "stormy": w("stormy", "stormy", "暴风雨", "stormy.svg", "stormy"),
  "moon": w("moon", "moon", "月亮", "moon.svg", "moon"),
  "jump": w("jump", "jump", "跳", "jump.svg", "jump"),
  "run": w("run", "run", "跑", "run.svg", "run"),
  "walk": w("walk", "walk", "走", "walk.svg", "walk"),
  "sit": w("sit", "sit", "坐", "sit.svg", "sit"),
  "stand": w("stand", "stand", "站", "stand.svg", "stand"),
  "eat": w("eat", "eat", "吃", "eat.svg", "eat"),
  "drink": w("drink", "drink", "喝", "drink.svg", "drink"),
  "sleep": w("sleep", "sleep", "睡觉", "sleep.svg", "sleep"),
  "sing": w("sing", "sing", "唱歌", "sing.svg", "sing"),
  "dance": w("dance", "dance", "跳舞", "dance.svg", "dance"),
};

export const LEVELS: Level[] = [
  {
    id: "animal-1", category: "animal", categoryName: "动物",
    name: "动物入门", icon: "🐾", tone: "#E8F3FF",
    keys: ["cat", "dog", "rabbit", "fox", "panda", "lion", "tiger", "monkey", "elephant", "horse"],
  },
  {
    id: "animal-2", category: "animal", categoryName: "动物",
    name: "动物进阶", icon: "🐾", tone: "#E8F3FF",
    keys: ["bear", "pig", "cow", "frog", "bird", "fish", "sheep", "duck", "turtle", "snake"],
  },
  {
    id: "color-1", category: "color", categoryName: "颜色",
    name: "颜色认知", icon: "🎨", tone: "#FFEBEE",
    keys: ["red", "yellow", "blue", "green", "orange", "purple", "pink", "black", "white", "brown"],
  },
  {
    id: "number-1", category: "number", categoryName: "数字",
    name: "数字 1-20", icon: "🔢", tone: "#E3F2FF",
    keys: ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
  },
  {
    id: "clothes-1", category: "clothes", categoryName: "衣服",
    name: "衣服认知", icon: "👕", tone: "#FFF3E0",
    keys: ["hat", "shirt", "pants", "dress", "shoes", "socks", "jacket", "skirt", "sweater", "scarf"],
  },
  {
    id: "body-1", category: "body", categoryName: "身体部位",
    name: "认识身体", icon: "🧒", tone: "#FCE4EC",
    keys: ["head", "eye", "ear", "nose", "mouth", "hand", "foot", "arm", "leg", "hair"],
  },
  {
    id: "home-1", category: "home", categoryName: "家里物品",
    name: "家里的东西", icon: "🏠", tone: "#FFF8E1",
    keys: ["bed", "chair", "table", "sofa", "lamp", "clock", "cup", "plate", "fan", "fridge"],
  },
  {
    id: "shape-1", category: "shape", categoryName: "形状",
    name: "形状认知", icon: "⭐", tone: "#E8EAF6",
    keys: ["circle", "square", "triangle", "rectangle", "oval", "star", "heart", "diamond", "pentagon", "hexagon"],
  },
  {
    id: "vehicle-1", category: "vehicle", categoryName: "工程车",
    name: "工程车大集合", icon: "🚜", tone: "#FFF2D9",
    keys: ["excavator", "bulldozer", "crane", "dump_truck", "cement_mixer", "forklift", "tractor", "road_roller", "tanker", "trailer"],
  },
  {
    id: "vehicle-life", category: "life", categoryName: "生活车辆",
    name: "生活中的车子", icon: "🚗", tone: "#FFE9E3",
    keys: ["car", "bus", "taxi", "bike", "train", "truck", "motorcycle", "subway", "van", "tram"],
  },
  {
    id: "weather-1", category: "weather", categoryName: "自然天气",
    name: "自然天气", icon: "🌤️", tone: "#E1F5FE",
    keys: ["sunny", "rainy", "cloudy", "windy", "snowy", "rainbow", "thunder", "foggy", "stormy", "moon"],
  },
  {
    id: "action-1", category: "action", categoryName: "指令动作",
    name: "简单指令动作", icon: "🏃", tone: "#F3E5F5",
    keys: ["jump", "run", "walk", "sit", "stand", "eat", "drink", "sleep", "sing", "dance"],
  },
];

export const PROMPT_PREFIX_AUDIO = '/assets/audio/prompt-prefix.mp3';
export const CORRECT_AUDIO = '/assets/audio/correct.mp3';
export const CORRECT_CHIME_AUDIO = '/assets/audio/correct-chime.mp3';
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

// 出题：每关 10 题（数字关 20 题），每题 1 个正确答案 + 2 个干扰项，顺序打乱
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
