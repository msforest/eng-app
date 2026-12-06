import { useMemo } from 'react';
import UpdateCard from './UpdateCard';
import { LEVELS } from '../data/words';
import { isLevelUnlocked, readProgress, starText } from '../lib/storage';

interface HomeProps {
  onStart: (levelId: string) => void;
}

export default function Home({ onStart }: HomeProps) {
  // 组件每次挂载都从 localStorage 重新读取进度（对应小程序 onShow 刷新）。
  // 从结果页返回时，App 通过改变 key 强制重挂载本组件即可刷新。
  const { levels, finishedCount, totalStars } = useMemo(() => {
    const progress = readProgress();
    let finished = 0;
    let stars = 0;
    const list = LEVELS.map((level, index) => {
      const record = progress[level.id];
      const unlocked = isLevelUnlocked(index, progress);
      const levelStars = record ? record.stars || 0 : 0;
      const best = record ? record.best || 0 : 0;
      if (record && best > 0) finished += 1;
      stars += levelStars;
      return {
        id: level.id,
        name: level.name,
        categoryName: level.categoryName,
        icon: level.icon,
        tone: level.tone,
        total: level.keys.length,
        unlocked,
        best,
        starText: unlocked ? starText(levelStars) : '🔒 未解锁',
      };
    });
    return { levels: list, finishedCount: finished, totalStars: stars };
  }, []);

  return (
    <div className="page home-page">
      <section className="hero">
        <div className="hero-deco hero-deco-one" />
        <div className="hero-deco hero-deco-two" />
        <span className="eyebrow">WORD QUEST</span>
        <span className="title">英语单词闯关</span>
        <span className="subtitle">看图识词 · 点一下听发音</span>
        <div className="hero-stats">
          <div className="stat-item">
            <span className="stat-number">{finishedCount}</span>
            <span className="stat-label">已完成关卡</span>
          </div>
          <div className="stat-line" />
          <div className="stat-item">
            <span className="stat-number">{totalStars}</span>
            <span className="stat-label">获得星星</span>
          </div>
        </div>
      </section>

      <div className="section-heading">
        <span className="section-title">选择关卡</span>
        <span className="section-hint">答对 60% 即可解锁下一关</span>
      </div>

      <div className="level-list">
        {levels.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`card level-card${item.unlocked ? '' : ' level-locked'}`}
            onClick={() => {
              if (!item.unlocked) {
                window.alert('先完成上一关吧');
                return;
              }
              onStart(item.id);
            }}
          >
            <span className="level-icon" style={{ background: item.tone }}>{item.icon}</span>
            <span className="level-body">
              <span className="level-top">
                <span className="level-name">{item.name}</span>
                <span className="level-badge">{item.categoryName}</span>
              </span>
              <span className="level-meta">共 {item.total} 题 · 最高 {item.best} 分</span>
              <span className="level-stars">{item.starText}</span>
            </span>
            {item.unlocked && <span className="level-arrow">›</span>}
          </button>
        ))}
      </div>

      <div className="card tip-card">
        <span className="tip-title">怎么玩？</span>
        <span className="tip-text">
          看中文提示，从三张图片里选出对应的英文单词。点任意图片都会发音并显示单词，选对就有星星和烟花。
        </span>
      </div>

      <UpdateCard />
    </div>
  );
}
