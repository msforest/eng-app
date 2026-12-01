import { useCallback, useEffect, useState } from 'react';
import Home from './components/Home';
import Quiz from './components/Quiz';
import Result from './components/Result';
import { unlock } from './lib/audio';

type View =
  | { name: 'home' }
  | { name: 'quiz'; levelId: string }
  | { name: 'result'; levelId: string; score: number; total: number };

export default function App() {
  const [view, setView] = useState<View>({ name: 'home' });
  // 用于强制重挂载 Home 以刷新关卡进度（对应小程序 onShow）
  const [homeKey, setHomeKey] = useState(0);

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

  if (view.name === 'quiz') {
    // key 包含 levelId，保证「下一关」能重新初始化题目
    return <Quiz key={view.levelId} levelId={view.levelId} onFinish={finishQuiz} />;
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
