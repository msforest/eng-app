import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildQuestions,
  CORRECT_AUDIO,
  CORRECT_CHIME_AUDIO,
  getLevel,
  PROMPT_PREFIX_AUDIO,
  Question,
  Word,
  WRONG_AUDIO,
} from '../data/words';
import { playList, speak, stop } from '../lib/audio';
import { saveResult } from '../lib/storage';

interface QuizProps {
  levelId: string;
  onFinish: (levelId: string, score: number, total: number) => void;
  onBack: () => void;
}

interface WordCard {
  word: string;
  zh: string;
  audio: string;
  isCorrect: boolean;
}

export default function Quiz({ levelId, onFinish, onBack }: QuizProps) {
  const level = getLevel(levelId);
  const questions = useRef<Question[]>(level ? buildQuestions(level) : []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [wordCard, setWordCard] = useState<WordCard | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | ''>('');
  const [celebrate, setCelebrate] = useState(false);
  const [selectedKey, setSelectedKey] = useState('');
  const [nextCountdown, setNextCountdown] = useState(0);
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownValueRef = useRef(0);
  // 分数镜像：语音回调是异步的，用 ref 读最新值，避免闭包拿到旧分数
  const scoreRef = useRef(score);
  const advanceRef = useRef<() => void>(() => {});

  const question = questions.current[currentIndex] || null;
  const total = questions.current.length;
  const progress = total > 0 ? Math.round((currentIndex / total) * 100) : 0;

  const clearCountdown = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    countdownValueRef.current = 0;
  }, []);

  // 播当前题提示语：前缀 + 目标单词（两段连播）
  const speakPrompt = useCallback((q: Question | null) => {
    if (!q) return;
    const word: Word | undefined = q.options.find((o) => o.key === q.targetKey);
    playList([PROMPT_PREFIX_AUDIO, word ? word.audio : null]);
  }, []);

  const advance = useCallback(() => {
    clearCountdown();
    setNextCountdown(0);
    const nextIndex = currentIndex + 1;
    if (nextIndex >= total) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const finalScore = scoreRef.current;
      saveResult(levelId, finalScore, total);
      onFinish(levelId, finalScore, total);
      return;
    }
    setCurrentIndex(nextIndex);
    setWordCard(null);
    setFeedback('');
    setCelebrate(false);
    setSelectedKey('');
    lockedRef.current = false;
    // 新题提示语在下一题渲染后由 effect 触发，避免闭包装载旧 question
  }, [currentIndex, total, levelId, onFinish, clearCountdown]);

  // 保持 advance 的 ref 镜像最新，供倒计时与音频回调调用
  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);

  // 答对后先播「叮咚 + 恭喜」，播完启动 5 秒倒计时，期间可点按钮提前进入下一题
  const startCountdown = useCallback(() => {
    clearCountdown();
    countdownValueRef.current = 5;
    setNextCountdown(5);
    countdownRef.current = setInterval(() => {
      const left = countdownValueRef.current - 1;
      countdownValueRef.current = left;
      if (left <= 0) {
        clearCountdown();
        setNextCountdown(0);
        advanceRef.current();
      } else {
        setNextCountdown(left);
      }
    }, 1000);
  }, [clearCountdown]);

  useEffect(() => {
    // 进入每一题时自动播提示语
    speakPrompt(question);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  useEffect(() => {
    return () => {
      stop();
      clearCountdown();
    };
  }, [clearCountdown]);

  const handleTitleTap = () => speakPrompt(question);

  const handleReplay = () => {
    if (wordCard) speak(wordCard.audio);
  };

  const handleNextTap = () => {
    if (feedback !== 'correct') return;
    clearCountdown();
    setNextCountdown(0);
    advanceRef.current();
  };

  const handleOptionTap = (option: Word) => {
    if (lockedRef.current || !question) return;
    const isCorrect = option.key === question.targetKey;
    setWordCard({
      word: option.word,
      zh: option.zh,
      audio: option.audio,
      isCorrect,
    });
    setSelectedKey(option.key);
    setFeedback(isCorrect ? 'correct' : 'wrong');
    setCelebrate(isCorrect);
    lockedRef.current = true; // 防连点：语音播完前不再接受选择

    if (isCorrect) {
      const nextScore = score + 1;
      setScore(nextScore);
      scoreRef.current = nextScore;
      try {
        navigator.vibrate?.(15);
      } catch {
        // 无振动权限时忽略
      }
      playList([CORRECT_CHIME_AUDIO, CORRECT_AUDIO], () => startCountdown());
    } else {
      playList([WRONG_AUDIO], () => {
        lockedRef.current = false;
      });
    }
  };

  if (!level || !question) {
    return (
      <div className="page quiz-page">
        <button type="button" className="back-button" onClick={onBack}>‹ 返回首页</button>
        <div className="card tip-card">关卡不存在，请返回首页重试。</div>
      </div>
    );
  }

  return (
    <div className="page quiz-page">
      <header className="quiz-header">
        <button type="button" className="back-button" onClick={onBack} aria-label="返回首页">
          ‹ 返回首页
        </button>
        <div className="quiz-heading">
          <span className="quiz-level">{level.categoryName} · {level.name}</span>
          <span className="quiz-count">第 {currentIndex + 1} / {total} 题</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="score-row">
          <span className="score-text">已答对 {score} 题</span>
          <span className="score-text">答对后 5 秒自动进入下一题</span>
        </div>
      </header>

      <div className="card prompt-card">
        <span className="prompt-label">请找出这个中文意思对应的图片</span>
        <button type="button" className="prompt-title-tap" onClick={handleTitleTap}>
          <span className="prompt-word">{question.targetZh}</span>
          <span className="prompt-speak">🔊 点我重听</span>
        </button>
        <span className="prompt-hint">听发音、看图，选出正确的英文单词</span>
      </div>

      <div className="options">
        {question.options.map((option) => (
          <button
            type="button"
            key={option.key}
            className={`option${selectedKey === option.key ? ' option-selected' : ''}${
              feedback === 'correct' && option.key === question.targetKey ? ' option-right' : ''
            }${feedback === 'wrong' && selectedKey === option.key ? ' option-wrong' : ''}`}
            onClick={() => handleOptionTap(option)}
          >
            <span className="option-image-wrap">
              <img className="option-image" src={option.image} alt={option.zh} draggable={false} />
            </span>
          </button>
        ))}
      </div>

      {wordCard && (
        <div className={`card word-card${feedback === 'correct' ? ' word-correct' : ''}${
          feedback === 'wrong' ? ' word-wrong' : ''
        }`}>
          <div className="word-line">
            <span className="word-english">{wordCard.word}</span>
            <span className="word-chinese">{wordCard.zh}</span>
          </div>
          <div className="word-actions">
            <span className="word-status">
              {wordCard.isCorrect ? '答对啦，就是这个单词！' : '这个单词读做上面的发音'}
            </span>
            <button type="button" className="replay-button" onClick={handleReplay}>🔊 再听一次</button>
          </div>
        </div>
      )}

      {feedback && (
        <div className="feedback-row">
          <span className={`feedback ${feedback}`}>
            {feedback === 'correct' ? '太棒了！★ ★ ★' : '再想想，点另一张图片试试～'}
          </span>
        </div>
      )}

      {feedback === 'correct' && (
        <button type="button" className="next-button" onClick={handleNextTap}>
          下一题{nextCountdown > 0 ? `（${nextCountdown}s）` : ''}
        </button>
      )}

      {celebrate && (
        <div className="celebrate" aria-hidden="true">
          <span className="spark spark-1"><b>★</b></span>
          <span className="spark spark-2"><b>✦</b></span>
          <span className="spark spark-3"><b>★</b></span>
          <span className="spark spark-4"><b>✦</b></span>
          <span className="spark spark-5"><b>★</b></span>
          <span className="spark spark-6"><b>✦</b></span>
          <span className="burst burst-a" />
          <span className="burst burst-b" />
        </div>
      )}
    </div>
  );
}
