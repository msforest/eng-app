// 英语单词闯关 · 进度持久化
// 沿用微信小程序时代的 key（wordQuestProgressV1），localStorage 在 Tauri WebView 中跨启动持久。
import { LEVELS, WORDS } from '../data/words';

export interface LevelRecord {
  best: number;
  stars: number;
  lastScore: number;
  total: number;
}

export type Progress = Record<string, LevelRecord>;

const STORAGE_KEY = 'wordQuestProgressV1';

export function readProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Progress) : {};
  } catch {
    // 存储损坏时静默降级，不影响单次闯关体验（与原小程序一致）
    return {};
  }
}

export function writeProgress(progress: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 隐私模式或配额不足时静默降级
  }
}

export function computeStars(score: number, total: number): number {
  if (!total) return 0;
  const ratio = score / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.6) return 2;
  return 1;
}

export function saveResult(levelId: string, score: number, total: number): Progress {
  const progress = readProgress();
  const stars = computeStars(score, total);
  const previous = progress[levelId] || { best: 0, stars: 0 };
  progress[levelId] = {
    best: Math.max(previous.best || 0, score),
    stars: Math.max(previous.stars || 0, stars),
    lastScore: score,
    total,
  };
  writeProgress(progress);
  return progress;
}

// 第 0 关恒解锁；其余关卡需上一关最高分达到该关题目数的 60%
export function isLevelUnlocked(levelIndex: number, progress: Progress): boolean {
  if (levelIndex === 0) return true;
  const previousLevel = LEVELS[levelIndex - 1];
  if (!previousLevel) return false;
  const record = progress[previousLevel.id];
  if (!record) return false;
  const passLine = Math.ceil(previousLevel.keys.length * 0.6);
  return (record.best || 0) >= passLine;
}

export function starText(count: number): string {
  let text = '';
  for (let i = 0; i < 3; i += 1) {
    text += i < count ? '★' : '☆';
  }
  return text;
}

// 自测用：清空进度（UI 不暴露，避免误触）
export function clearProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 忽略
  }
}

export function validateWordCoverage(): string[] {
  const missing: string[] = [];
  LEVELS.forEach((level) => {
    level.keys.forEach((key) => {
      if (!WORDS[key]) missing.push(`${level.id}:${key}`);
    });
  });
  return missing;
}
