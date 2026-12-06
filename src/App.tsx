import { useCallback, useEffect, useRef, useState } from 'react';
import { onBackButtonPress } from '@tauri-apps/api/app';
import Home from './components/Home';
import Quiz from './components/Quiz';
import Result from './components/Result';
import { unlock } from './lib/audio';
import { cleanupUpdateApks } from './lib/updater';

type View =
  | { name: 'home' }
  | { name: 'quiz'; levelId: string }
  | { name: 'result'; levelId: string; score: number; total: number };

export default function App() {
  const [view, setView] = useState<View>({ name: 'home' });
  // 用于强制重挂载 Home 以刷新关卡进度（对应小程序 onShow）
  const [homeKey, setHomeKey] = useState(0);

  // 更新完成（或被取消）后 App 会重启，启动时删除缓存目录里的 APK 安装包
  useEffect(() => {
    void cleanupUpdateApks();
  }, []);

  // Android WebView 自动播放限制：任意首次触摸解锁音频播放权限
  useEffect(() => {
    const onFirstTouch = () => unlock();
    document.addEventListener('pointerdown', onFirstTouch, { once: true });
    return () => document.removeEventListener('pointerdown', onFirstTouch);
  }, []);

  const startLevel = useCallback((levelId: string) => {
    unlock(); // 用户手势内解锁
    setView({ name: 'quiz', levelId });
  }, []);

  const finishQuiz = useCallback((levelId: string, score: number, total: number) => {
    setView({ name: 'result', levelId, score, total });
  }, []);

  const goHome = useCallback(() => {
    setHomeKey((k) => k + 1);
    setView({ name: 'home' });
  }, []);

  const replay = useCallback((levelId: string) => {
    unlock();
    setView({ name: 'quiz', levelId });
  }, []);

  // Android 物理/手势返回键：闯关中或结果页返回首页。
  // 首页时不注册监听，交还系统默认行为（退出/切后台），避免按返回键没反应。
  const isRootView = view.name === 'home';
  const goHomeRef = useRef(goHome);
  useEffect(() => {
    goHomeRef.current = goHome;
  }, [goHome]);

  useEffect(() => {
    if (isRootView || !/Android/i.test(navigator.userAgent)) return;
    let listener: { unregister: () => void } | null = null;
    let cancelled = false;
    onBackButtonPress(() => goHomeRef.current())
      .then((l) => {
        if (cancelled) l.unregister();
        else listener = l;
      })
      .catch(() => {
        // 桌面预览或旧版 Tauri 无此 API 时忽略，界面返回按钮仍可用
      });
    return () => {
      cancelled = true;
      listener?.unregister();
    };
  }, [isRootView]);

  if (view.name === 'quiz') {
    // key 包含 levelId，保证「下一关」能重新初始化题目
    return (
      <Quiz
        key={view.levelId}
        levelId={view.levelId}
        onFinish={finishQuiz}
        onBack={goHome}
      />
    );
  }

  if (view.name === 'result') {
    return (
      <Result
        levelId={view.levelId}
        score={view.score}
        total={view.total}
        onNext={startLevel}
        onReplay={replay}
        onHome={goHome}
      />
    );
  }

  return <Home key={homeKey} onStart={startLevel} />;
}
