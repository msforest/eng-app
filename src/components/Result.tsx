import { getLevel, getNextLevel } from '../data/words';
import { starText } from '../lib/storage';

interface ResultProps {
  levelId: string;
  score: number;
  total: number;
  onNext: (levelId: string) => void;
  onReplay: (levelId: string) => void;
  onHome: () => void;
}

export default function Result({ levelId, score, total, onNext, onReplay, onHome }: ResultProps) {
  const level = getLevel(levelId);
  const next = getNextLevel(levelId);
  const ratio = total > 0 ? score / total : 0;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
  const passed = total > 0 && score >= Math.ceil(total * 0.6);
  const nextLevelId = next && passed ? next.id : '';

  return (
    <div className="page result-page">
      <div className="card result-card">
        <div className="result-emoji">{passed ? '🎉' : '💪'}</div>
        <div className="result-title">{passed ? '闯关成功！' : '差一点点！'}</div>
        <div className="result-subtitle">{level ? `${level.categoryName} · ${level.name}` : '闯关'}</div>
        <div className="stars"><span className="star">{starText(stars)}</span></div>

        <div className="score-panel">
          <div className="score-item">
            <span className="score-number">{score}</span>
            <span className="score-label">答对题数</span>
          </div>
          <div className="score-divider" />
          <div className="score-item">
            <span className="score-number">{total ? Math.round(ratio * 100) : 0}%</span>
            <span className="score-label">正确率</span>
          </div>
          <div className="score-divider" />
          <div className="score-item">
            <span className="score-number">{total}</span>
            <span className="score-label">题目总数</span>
          </div>
        </div>

        <div className="result-tip">
          {passed && next
            ? `下一关「${next.name}」已解锁`
            : passed
              ? '你已完成全部关卡，太厉害了！'
              : '答对 60% 就能解锁下一关，再试一次吧'}
        </div>
      </div>

      <div className="actions">
        {nextLevelId && (
          <button type="button" className="primary-button action-button" onClick={() => onNext(nextLevelId)}>
            下一关
          </button>
        )}
        <button type="button" className="ghost-button action-button" onClick={() => onReplay(levelId)}>
          再玩一次
        </button>
        <button type="button" className="ghost-button action-button" onClick={onHome}>
          返回首页
        </button>
      </div>
    </div>
  );
}
