// 从原微信小程序 wq-words.js 同步词库/关卡到 src/data/words.ts
// 用法: node scripts/sync-words.mjs <wq-words.js 绝对路径>
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) {
  console.error('用法: node scripts/sync-words.mjs <wq-words.js 路径>');
  process.exit(1);
}
const data = require(resolve(src));
const words = Object.values(data.WORDS);
// App 定制：合并「动物入门」与「动物进阶」为一个 20 词关卡，
// 关卡之间不再有依赖关系；重新同步小程序词库时保留此定制。
const levels = data.LEVELS.map((l) => ({ ...l, keys: [...l.keys] }));
const animalBasic = levels.find((l) => l.id === 'animal-1');
const animalAdvancedIndex = levels.findIndex((l) => l.id === 'animal-2');
if (animalBasic && animalAdvancedIndex >= 0) {
  const advanced = levels[animalAdvancedIndex];
  animalBasic.keys = [...animalBasic.keys, ...advanced.keys];
  animalBasic.name = '动物大集合';
  levels.splice(animalAdvancedIndex, 1);
}
const j = JSON.stringify;

const wordLines = words
  .map((w) => {
    const image = basename(w.image);
    const audio = basename(w.audio, '.mp3');
    return `  ${j(w.key)}: w(${j(w.key)}, ${j(w.word)}, ${j(w.zh)}, ${j(image)}, ${j(audio)}),`;
  })
  .join('\n');

const levelLines = levels
  .map(
    (l) =>
      `  {\n` +
      `    id: ${j(l.id)}, category: ${j(l.category)}, categoryName: ${j(l.categoryName)},\n` +
      `    name: ${j(l.name)}, icon: ${j(l.icon)}, tone: ${j(l.tone)},\n` +
      `    keys: [${l.keys.map(j).join(', ')}],\n` +
      `  },`
  )
  .join('\n');

const content = `// 英语单词闯关 · 词库与出题逻辑
// 由 scripts/sync-words.mjs 从原微信小程序 wq-words.js 自动同步，共 ${words.length} 个单词 / ${levels.length} 个关卡。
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

const img = (name: string): string => \`/assets/images/\${name}\`;
const aud = (name: string): string => \`/assets/audio/\${name}.mp3\`;

function w(key: string, word: string, zh: string, image: string, audio?: string): Word {
  return { key, word, zh, image: img(image), audio: aud(audio ?? key) };
}

export const WORDS: Record<string, Word> = {
${wordLines}
};

export const LEVELS: Level[] = [
${levelLines}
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

// 出题：每题 1 个正确答案 + 3 个干扰项（共 4 个选项），顺序打乱
export function buildQuestions(level: Level): Question[] {
  const pool = level.keys.map((key) => WORDS[key]).filter((item): item is Word => Boolean(item));
  return shuffle(pool).map((answer) => {
    const distractors = shuffle(pool.filter((item) => item.key !== answer.key)).slice(0, 3);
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
`;

const outFile = join(ROOT, 'src/data/words.ts');
writeFileSync(outFile, content, 'utf8');
console.log(`synced ${words.length} words / ${levels.length} levels -> ${outFile}`);
