// 英语单词闯关 · 音频播放队列
// 从 wq-audio.js 移植：顺序播放 + watchdog 兜底 + 单段打断。
// 移动端差异：Android WebView 有自动播放限制，首次用户手势需 unlock() 激活音频上下文。

let element: HTMLAudioElement | null = null;
let queue: string[] = [];
let playIndex = 0;
let onFinishCallback: (() => void) | null = null;
let watchdog: ReturnType<typeof setTimeout> | null = null;
let unlocked = false;

// 1 帧静音音频（data URI），仅用于首次手势解锁播放权限
const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

export function unlock(): void {
  if (unlocked) return;
  unlocked = true;
  try {
    const probe = new Audio(SILENT_WAV);
    void probe.play().catch(() => {
      // 部分 WebView 仍拒绝，实际播放时再试一次
      unlocked = false;
    });
  } catch {
    unlocked = false;
  }
}

function ensureElement(): HTMLAudioElement {
  if (!element) {
    element = new Audio();
    element.preload = 'auto';
    element.addEventListener('ended', () => playNext());
    element.addEventListener('error', () => playNext());
  }
  return element;
}

function clearWatchdog(): void {
  if (watchdog) {
    clearTimeout(watchdog);
    watchdog = null;
  }
}

function playNext(): void {
  clearWatchdog();
  if (playIndex >= queue.length) {
    const cb = onFinishCallback;
    onFinishCallback = null;
    queue = [];
    playIndex = 0;
    if (typeof cb === 'function') cb();
    return;
  }
  const src = queue[playIndex];
  playIndex += 1;
  if (!src) {
    playNext();
    return;
  }
  const player = ensureElement();
  try {
    player.pause();
    player.src = src;
    player.currentTime = 0;
    const promise = player.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        // 自动播放被拒时推进队列，避免流程卡死（解锁后正常不会触发）
        playNext();
      });
    }
    watchdog = setTimeout(playNext, 8000);
  } catch {
    playNext();
  }
}

// 顺序播放一组音频；全部播完后执行 onComplete
export function playList(list: Array<string | null | undefined>, onComplete?: () => void): void {
  clearWatchdog();
  queue = list.filter((item): item is string => Boolean(item));
  playIndex = 0;
  onFinishCallback = typeof onComplete === 'function' ? onComplete : null;
  const player = ensureElement();
  try {
    player.pause();
  } catch {
    // 忽略重复暂停
  }
  if (queue.length === 0) {
    const cb = onFinishCallback;
    onFinishCallback = null;
    if (cb) cb();
    return;
  }
  playNext();
}

// 播放单段（打断当前队列）
export function speak(src: string): void {
  playList([src]);
}

export function stop(): void {
  clearWatchdog();
  queue = [];
  playIndex = 0;
  onFinishCallback = null;
  if (element) {
    try {
      element.pause();
      element.src = '';
    } catch {
      // 忽略
    }
  }
}
