import { useState, useEffect, useCallback, useRef } from 'react';
import DigitalAvatar, { type AvatarState } from './DigitalAvatar';
import VoiceRecorder, { type VoiceRecording } from './VoiceRecorder';
import { 
  Volume2, VolumeX, ChevronRight, RotateCcw, CheckCircle2,
  Mic, Play, Clock, FileAudio, Home, Pause, Maximize2,
  Tag, MessageSquare, BarChart3
} from 'lucide-react';

export interface SelfAssessmentAnswer {
  questionId: string;
  questionText: string;
  answerText: string;
  audioRecording: VoiceRecording;
  timestamp: string;
}

export interface SelfAssessmentResult {
  round: number;
  answers: SelfAssessmentAnswer[];
  completedAt: string;
}

interface SelfAssessmentQuestion {
  id: string;
  text: string;
  dimension: string;
  type: 'confidence' | 'basis' | 'weakness' | 'perspective' | 'improvement';
}

interface AvatarSelfAssessmentProps {
  round: number;
  isFinal?: boolean;
  storyContext?: string;
  previousAnswer?: {
    text: string;
    audioUrl?: string;
    thinkingTime?: number;
    confidence?: number;
  };
  onComplete: (result: SelfAssessmentResult) => void;
  onSkip?: () => void;
}

// 自评问题配置
const getSelfAssessmentQuestions = (round: number, isFinal: boolean): SelfAssessmentQuestion[] => {
  if (isFinal) {
    return [
      {
        id: 'overall_confidence',
        text: '回顾整个故事的回答过程，您对自己整体表现的信心度如何？请用0到100的数字表达，并简要说明理由。',
        dimension: '元认知',
        type: 'confidence',
      },
      {
        id: 'overall_change',
        text: '在完成多轮问答后，您最初的观点是否发生了变化？是什么信息促使您改变或坚持原有观点？',
        dimension: '思维发展',
        type: 'improvement',
      },
      {
        id: 'overall_weakness',
        text: '在整个评估过程中，您觉得自己的思维在哪些方面还有提升空间？',
        dimension: '反思能力',
        type: 'weakness',
      },
    ];
  }

  return [
    {
      id: `round_${round}_confidence`,
      text: `针对第${round}轮的这个问题，您对自己刚才回答的信心度如何？请用0到100的数字表达，并简要说明理由。`,
      dimension: '元认知',
      type: 'confidence',
    },
    {
      id: `round_${round}_basis`,
      text: '在回答这个问题时，您主要依据了哪些信息或理由？',
      dimension: '证据评估',
      type: 'basis',
    },
    {
      id: `round_${round}_perspective`,
      text: '您是否考虑过与您当前观点相反的可能性？如果有，是什么？',
      dimension: '多元视角',
      type: 'perspective',
    },
    {
      id: `round_${round}_improvement`,
      text: '如果再有更多时间，您会在哪些方面补充或改进您的回答？',
      dimension: '思维发展',
      type: 'improvement',
    },
  ];
};

// 背景星空组件
const StarField = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {/* 渐变背景 */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0B0F1A] via-[#111827] to-[#1A1F2F]" />
      
      {/* 科技网格 */}
      <div 
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(rgba(59, 130, 246, 0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(59, 130, 246, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          transform: 'perspective(500px) rotateX(60deg)',
          transformOrigin: 'center top',
        }}
      />
      
      {/* 星空噪点 */}
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="absolute w-1 h-1 bg-white rounded-full animate-pulse"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            opacity: Math.random() * 0.5 + 0.2,
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${2 + Math.random() * 3}s`,
          }}
        />
      ))}
      
      {/* 边缘光晕 */}
      <div className="absolute inset-0 bg-radial-gradient pointer-events-none" 
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, rgba(11, 15, 26, 0.8) 100%)'
        }}
      />
    </div>
  );
};

// 音频波形组件
const AudioWaveform = ({ isRecording, isPlaying }: { isRecording?: boolean; isPlaying?: boolean }) => {
  return (
    <div className="flex items-center justify-center gap-1 h-12">
      {[...Array(20)].map((_, i) => (
        <div
          key={i}
          className={`w-1 rounded-full transition-all duration-150 ${
            isRecording ? 'bg-red-400' : isPlaying ? 'bg-blue-400' : 'bg-gray-400'
          }`}
          style={{
            height: isRecording || isPlaying 
              ? `${Math.random() * 80 + 20}%`
              : '20%',
            animationDelay: `${i * 0.05}s`,
            animation: (isRecording || isPlaying) ? 'wave 0.5s ease-in-out infinite alternate' : 'none',
          }}
        />
      ))}
      <style>{`
        @keyframes wave {
          0% { transform: scaleY(0.3); }
          100% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
};

export default function AvatarSelfAssessment({
  round,
  isFinal = false,
  storyContext = '西贝健康快餐争议：贾国龙计划开设200家健康快餐店，预计客单价19元。但内部报告指出，要达到盈亏平衡，客单价需要达到35元。',
  previousAnswer,
  onComplete,
  onSkip,
}: AvatarSelfAssessmentProps) {
  const questions = getSelfAssessmentQuestions(round, isFinal);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<SelfAssessmentAnswer[]>([]);
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasSpokenCurrentQuestion, setHasSpokenCurrentQuestion] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [showStoryContext, setShowStoryContext] = useState(true);
  
  // 当前录音状态
  const [currentRecording, setCurrentRecording] = useState<VoiceRecording | null>(null);
  const [isRecordingComplete, setIsRecordingComplete] = useState(false);
  const [isPlayingPrevious, setIsPlayingPrevious] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];

  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const hasAutoPlayed = useRef(false);

  // TTS - 播报当前问题
  const speakCurrentQuestion = useCallback(() => {
    if (!('speechSynthesis' in window) || isMuted || !currentQuestion) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(currentQuestion.text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.85;
    utterance.pitch = 1;

    utterance.onstart = () => {
      setAvatarState('speaking');
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setAvatarState('listening');
      setIsSpeaking(false);
      setHasSpokenCurrentQuestion(true);
    };

    utterance.onerror = () => {
      setAvatarState('listening');
      setIsSpeaking(false);
      setHasSpokenCurrentQuestion(true);
    };

    speechSynthesisRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [currentQuestion, isMuted]);

  // 自动播报问题
  useEffect(() => {
    if (currentQuestion && !hasAutoPlayed.current) {
      hasAutoPlayed.current = true;
      const timer = setTimeout(() => {
        speakCurrentQuestion();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [currentQuestion, speakCurrentQuestion]);

  // 问题切换时重置状态
  useEffect(() => {
    hasAutoPlayed.current = false;
    setHasSpokenCurrentQuestion(false);
    setAvatarState('idle');
    setCurrentRecording(null);
    setIsRecordingComplete(false);
  }, [currentQuestionIndex]);

  // 清理
  useEffect(() => {
    return () => {
      if (speechSynthesisRef.current) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleRecordingStart = useCallback(() => {
    setAvatarState('listening');
    setIsRecordingComplete(false);
  }, []);

  const handleRecordingComplete = useCallback(
    (recording: VoiceRecording) => {
      setAvatarState('thinking');
      setCurrentRecording(recording);
      setIsRecordingComplete(true);
    },
    []
  );

  const handleConfirmAndContinue = () => {
    if (!currentRecording) return;

    const newAnswer: SelfAssessmentAnswer = {
      questionId: currentQuestion.id,
      questionText: currentQuestion.text,
      answerText: '[语音回答]',
      audioRecording: currentRecording,
      timestamp: new Date().toISOString(),
    };

    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      setShowSummary(true);
    }
  };

  const handleRetake = () => {
    setCurrentRecording(null);
    setIsRecordingComplete(false);
    setAvatarState('idle');
  };

  const toggleMute = () => {
    setIsMuted((prev) => {
      if (!prev) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      return !prev;
    });
  };

  const handleConfirmComplete = () => {
    const result: SelfAssessmentResult = {
      round,
      answers,
      completedAt: new Date().toISOString(),
    };
    onComplete(result);
  };

  const handleRetry = () => {
    setCurrentQuestionIndex(0);
    setAnswers([]);
    setShowSummary(false);
    setCurrentRecording(null);
    setIsRecordingComplete(false);
    hasAutoPlayed.current = false;
  };

  const playRecordedAudio = (url: string) => {
    const audio = new Audio(url);
    audio.play();
  };

  const playPreviousAnswer = () => {
    if (previousAnswer?.audioUrl) {
      setIsPlayingPrevious(true);
      const audio = new Audio(previousAnswer.audioUrl);
      audio.onended = () => setIsPlayingPrevious(false);
      audio.play();
    }
  };

  // 渲染完成摘要
  if (showSummary) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <StarField />
        
        <div className="relative z-10 w-full max-w-2xl">
          <div 
            className="rounded-3xl p-8 backdrop-blur-xl border border-white/10"
            style={{
              background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(59, 130, 246, 0.1)',
            }}
          >
            <div className="text-center mb-8">
              <div 
                className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{
                  background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2) 0%, rgba(34, 197, 94, 0.1) 100%)',
                  boxShadow: '0 0 30px rgba(34, 197, 94, 0.3)',
                }}
              >
                <CheckCircle2 className="w-12 h-12 text-green-400" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-3">
                {isFinal ? '整体自评完成！' : `第 ${round} 轮自评完成！`}
              </h2>
              <p className="text-gray-400">
                您已完成所有 {questions.length} 个自评问题的语音回答
              </p>
            </div>

            {/* 录音文件列表 */}
            <div className="space-y-3 mb-8">
              <h3 className="text-sm font-medium text-gray-300 mb-4 flex items-center gap-2">
                <FileAudio className="w-4 h-4 text-blue-400" />
                已保存的语音回答
              </h3>
              {answers.map((answer, index) => (
                <div
                  key={answer.questionId}
                  className="flex items-center gap-4 p-4 rounded-xl border border-white/5 hover:border-blue-500/30 transition-all"
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                  }}
                >
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{
                      background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%)',
                    }}
                  >
                    <span className="text-blue-400 font-bold">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-white">问题 {index + 1}</span>
                      <span 
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          background: 'rgba(59, 130, 246, 0.2)',
                          color: '#60A5FA',
                        }}
                      >
                        {Math.round(answer.audioRecording.duration)}秒
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate">
                      {answer.questionText}
                    </p>
                  </div>
                  <button
                    onClick={() => playRecordedAudio(answer.audioRecording.url)}
                    className="p-3 rounded-full transition-all hover:scale-110"
                    style={{
                      background: 'rgba(59, 130, 246, 0.2)',
                      color: '#60A5FA',
                    }}
                  >
                    <Play className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-4 justify-center">
              <button
                onClick={handleRetry}
                className="flex items-center gap-2 px-8 py-4 rounded-xl font-medium transition-all hover:scale-105"
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#E5E7EB',
                }}
              >
                <RotateCcw className="w-5 h-5" />
                重新回答
              </button>
              <button
                onClick={handleConfirmComplete}
                className="flex items-center gap-2 px-8 py-4 rounded-xl font-medium transition-all hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
                  color: 'white',
                  boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
                }}
              >
                确认完成
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* 背景层 */}
      <StarField />

      {/* 悬浮稿件卡片（中层） */}
      {showStoryContext && (
        <div 
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/3 w-[80%] max-w-4xl rounded-[32px] p-8 backdrop-blur-xl border border-white/10 z-0 transition-all duration-500"
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            boxShadow: '0 25px 80px -20px rgba(0, 0, 0, 0.5), inset 0 1px 0 0 rgba(255, 255, 255, 0.1)',
          }}
        >
          <div className="flex items-start gap-4">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.3) 0%, rgba(139, 92, 246, 0.3) 100%)',
              }}
            >
              <FileAudio className="w-5 h-5 text-blue-300" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-blue-300 mb-2 tracking-wide">背景资料</h3>
              <p className="text-white/60 text-lg leading-relaxed">{storyContext}</p>
            </div>
            <button
              onClick={() => setShowStoryContext(false)}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              <Maximize2 className="w-5 h-5 text-white/40" />
            </button>
          </div>
          {/* 底部光影流动线条 */}
          <div className="absolute bottom-0 left-0 right-0 h-1 rounded-b-[32px] overflow-hidden">
            <div 
              className="h-full w-1/3 animate-pulse"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.5), transparent)',
                animation: 'shimmer 3s infinite',
              }}
            />
          </div>
        </div>
      )}

      {/* 前景三列主操作区 */}
      <div className="relative z-10 min-h-screen flex flex-col p-6">
        {/* 顶部导航栏 */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button 
              className="p-3 rounded-xl transition-all hover:scale-110"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              <Home className="w-5 h-5 text-white/60" />
            </button>
            <div className="flex items-center gap-3">
              <div 
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ background: '#3B82F6', boxShadow: '0 0 10px #3B82F6' }}
              />
              <span className="text-white/80 font-medium">
                {isFinal ? '整体自评' : `第 ${round} 轮自评`} · 问题 {currentQuestionIndex + 1}/{questions.length}
              </span>
            </div>
          </div>

          {/* 进度指示器 */}
          <div className="flex items-center gap-2">
            {questions.map((_, idx) => (
              <div
                key={idx}
                className="w-3 h-3 rounded-full transition-all duration-300"
                style={{
                  background: idx < currentQuestionIndex 
                    ? '#22C55E' 
                    : idx === currentQuestionIndex 
                    ? '#3B82F6' 
                    : 'rgba(255, 255, 255, 0.2)',
                  boxShadow: idx === currentQuestionIndex ? '0 0 10px #3B82F6' : 'none',
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleMute}
              className="p-3 rounded-xl transition-all hover:scale-110"
              style={{
                background: isMuted ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-white/60" />}
            </button>
            {onSkip && (
              <button
                onClick={onSkip}
                className="px-4 py-2 rounded-xl text-sm text-white/40 hover:text-white/60 transition-colors"
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                跳过
              </button>
            )}
          </div>
        </header>

        {/* 三列主区域 */}
        <div className="flex-1 grid gap-6" style={{ gridTemplateColumns: '25% 40% 35%' }}>
          
          {/* 左列：本轮回复内容 */}
          <div 
            className="rounded-3xl p-6 backdrop-blur-xl border border-white/10 flex flex-col"
            style={{
              background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 0 rgba(255, 255, 255, 0.05)',
            }}
          >
            {/* 标签 */}
            <div className="flex items-center gap-2 mb-4">
              <div 
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ background: '#10B981', boxShadow: '0 0 8px #10B981' }}
              />
              <span className="text-sm font-medium text-white/70">本轮回答</span>
              <span 
                className="text-xs px-2 py-0.5 rounded-full ml-auto"
                style={{
                  background: 'rgba(16, 185, 129, 0.2)',
                  color: '#34D399',
                }}
              >
                第{round}轮
              </span>
            </div>

            {/* 回答摘要 */}
            <div className="flex-1 overflow-auto">
              <p className="text-white/60 text-sm leading-relaxed mb-4">
                {previousAnswer?.text 
                  ? previousAnswer.text.slice(0, 150) + (previousAnswer.text.length > 150 ? '...' : '')
                  : '用户尚未提供本轮回答内容'}
              </p>
              {previousAnswer?.text && previousAnswer.text.length > 150 && (
                <button className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
                  展开完整文本
                </button>
              )}
            </div>

            {/* 音频播放器 */}
            {previousAnswer?.audioUrl && (
              <div 
                className="mt-4 p-4 rounded-xl"
                style={{ background: 'rgba(255, 255, 255, 0.03)' }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <button
                    onClick={playPreviousAnswer}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-all hover:scale-110"
                    style={{
                      background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
                    }}
                  >
                    {isPlayingPrevious ? <Pause className="w-4 h-4 text-white" /> : <Play className="w-4 h-4 text-white ml-0.5" />}
                  </button>
                  <div className="flex-1">
                    <AudioWaveform isPlaying={isPlayingPrevious} />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-white/40">
                  <span>回听您的回答</span>
                  <span>{previousAnswer.thinkingTime ? `${Math.round(previousAnswer.thinkingTime / 1000)}秒` : '--'}</span>
                </div>
              </div>
            )}

            {/* 元数据标签 */}
            <div className="mt-4 flex flex-wrap gap-2">
              {previousAnswer?.confidence !== undefined && (
                <span 
                  className="text-xs px-3 py-1.5 rounded-full flex items-center gap-1"
                  style={{
                    background: 'rgba(139, 92, 246, 0.2)',
                    color: '#A78BFA',
                  }}
                >
                  <BarChart3 className="w-3 h-3" />
                  信心度 {previousAnswer.confidence}%
                </span>
              )}
              <span 
                className="text-xs px-3 py-1.5 rounded-full flex items-center gap-1 cursor-pointer hover:bg-white/10 transition-colors"
                style={{
                  background: 'rgba(59, 130, 246, 0.2)',
                  color: '#60A5FA',
                }}
              >
                <Tag className="w-3 h-3" />
                添加标记
              </span>
            </div>
          </div>

          {/* 中列：数字人形象 */}
          <div className="flex flex-col items-center justify-center relative">
            {/* 数字人光环 */}
            <div 
              className="absolute w-[400px] h-[400px] rounded-full opacity-30"
              style={{
                background: 'radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 70%)',
                animation: 'pulse 4s ease-in-out infinite',
              }}
            />
            
            {/* 旋转粒子 */}
            <div 
              className="absolute w-[350px] h-[350px] rounded-full"
              style={{
                border: '1px solid rgba(59, 130, 246, 0.1)',
                animation: 'spin 20s linear infinite',
              }}
            >
              <div 
                className="absolute w-2 h-2 rounded-full"
                style={{
                  background: '#3B82F6',
                  top: '50%',
                  left: '-4px',
                  boxShadow: '0 0 10px #3B82F6',
                }}
              />
            </div>

            {/* 数字人 */}
            <div className="relative z-10">
              <DigitalAvatar state={avatarState} size="lg" />
            </div>

            {/* 状态标签 */}
            <div 
              className="mt-8 px-6 py-2 rounded-full text-sm font-medium"
              style={{
                background: isSpeaking 
                  ? 'rgba(139, 92, 246, 0.2)' 
                  : avatarState === 'listening'
                  ? 'rgba(34, 197, 94, 0.2)'
                  : 'rgba(255, 255, 255, 0.1)',
                color: isSpeaking 
                  ? '#A78BFA' 
                  : avatarState === 'listening'
                  ? '#34D399'
                  : 'rgba(255, 255, 255, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              {isSpeaking ? '正在提问...' : avatarState === 'listening' ? '聆听中...' : '等待中...'}
            </div>

            {/* 当前问题字幕 */}
            <div 
              className="mt-6 max-w-sm text-center px-6 py-4 rounded-2xl"
              style={{
                background: 'rgba(0, 0, 0, 0.3)',
                backdropFilter: 'blur(10px)',
              }}
            >
              <p className="text-white/80 text-sm leading-relaxed">
                {currentQuestion.text}
              </p>
            </div>

            {!hasSpokenCurrentQuestion && !isSpeaking && (
              <button
                onClick={speakCurrentQuestion}
                className="mt-4 px-6 py-2 rounded-full text-sm font-medium transition-all hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
                  color: 'white',
                  boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
                }}
              >
                播放问题
              </button>
            )}
          </div>

          {/* 右列：回复区域 */}
          <div 
            className="rounded-3xl p-6 backdrop-blur-xl border border-white/10 flex flex-col"
            style={{
              background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 0 rgba(255, 255, 255, 0.05)',
            }}
          >
            {/* 标题 */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <span className="text-white/70 font-medium">请回答</span>
                <span 
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{
                    background: 'rgba(59, 130, 246, 0.2)',
                    color: '#60A5FA',
                  }}
                >
                  问题 {currentQuestionIndex + 1}/{questions.length}
                </span>
              </div>
              <span 
                className="text-xs px-2 py-1 rounded-full"
                style={{
                  background: 'rgba(139, 92, 246, 0.2)',
                  color: '#A78BFA',
                }}
              >
                {currentQuestion.dimension}
              </span>
            </div>

            {/* 状态提示 */}
            {isSpeaking && (
              <div 
                className="mb-4 p-3 rounded-xl text-center text-sm"
                style={{
                  background: 'rgba(139, 92, 246, 0.1)',
                  color: '#A78BFA',
                }}
              >
                <span className="inline-block w-2 h-2 rounded-full bg-purple-400 animate-pulse mr-2" />
                正在播放问题，请听题...
              </div>
            )}

            {/* 录音区域 */}
            <div className="flex-1 flex flex-col items-center justify-center">
              {!isRecordingComplete ? (
                <>
                  {/* 大圆形录音按钮 */}
                  <div className="relative mb-8">
                    {/* 脉冲波纹 */}
                    {avatarState === 'listening' && (
                      <>
                        <div 
                          className="absolute inset-0 rounded-full animate-ping"
                          style={{
                            background: 'rgba(239, 68, 68, 0.3)',
                            animationDuration: '1.5s',
                          }}
                        />
                        <div 
                          className="absolute -inset-4 rounded-full animate-ping"
                          style={{
                            background: 'rgba(239, 68, 68, 0.2)',
                            animationDuration: '1.5s',
                            animationDelay: '0.3s',
                          }}
                        />
                      </>
                    )}
                    
                    {/* 录音按钮 */}
                    <div 
                      className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
                        avatarState === 'listening' ? 'scale-110' : 'hover:scale-105'
                      }`}
                      style={{
                        background: avatarState === 'listening' 
                          ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                          : hasSpokenCurrentQuestion
                          ? 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)'
                          : 'rgba(255, 255, 255, 0.1)',
                        boxShadow: avatarState === 'listening'
                          ? '0 0 40px rgba(239, 68, 68, 0.5)'
                          : hasSpokenCurrentQuestion
                          ? '0 0 30px rgba(59, 130, 246, 0.4)'
                          : 'none',
                        cursor: hasSpokenCurrentQuestion ? 'pointer' : 'not-allowed',
                      }}
                    >
                      <Mic className="w-10 h-10 text-white" />
                    </div>
                  </div>

                  {/* 录音控件 */}
                  {hasSpokenCurrentQuestion && (
                    <div className="w-full">
                      <VoiceRecorder
                        onRecordingComplete={handleRecordingComplete}
                        onRecordingStart={handleRecordingStart}
                        maxDuration={120}
                      />
                    </div>
                  )}

                  {/* 手动输入备选 */}
                  <button className="mt-4 text-xs text-white/40 hover:text-white/60 transition-colors flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    使用文字输入
                  </button>
                </>
              ) : (
                /* 录音完成后 */
                <div className="w-full space-y-6">
                  <div className="flex items-center justify-center gap-2 text-green-400">
                    <CheckCircle2 className="w-6 h-6" />
                    <span className="font-medium">录音完成！</span>
                  </div>

                  {/* 当前录音信息 */}
                  <div 
                    className="p-4 rounded-xl"
                    style={{ background: 'rgba(34, 197, 94, 0.1)' }}
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className="w-14 h-14 rounded-full flex items-center justify-center"
                        style={{ background: 'rgba(34, 197, 94, 0.2)' }}
                      >
                        <Mic className="w-7 h-7 text-green-400" />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white">当前录音</div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-white/50">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {Math.round(currentRecording?.duration || 0)}秒
                          </span>
                          <span className="flex items-center gap-1">
                            <FileAudio className="w-4 h-4" />
                            {(currentRecording?.blob.size ? (currentRecording.blob.size / 1024).toFixed(1) : 0)} KB
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => currentRecording && playRecordedAudio(currentRecording.url)}
                        className="p-3 rounded-full transition-all hover:scale-110"
                        style={{ background: 'rgba(34, 197, 94, 0.2)' }}
                      >
                        <Play className="w-5 h-5 text-green-400" />
                      </button>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex gap-3">
                    <button
                      onClick={handleRetake}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-all hover:scale-105"
                      style={{
                        background: 'rgba(255, 255, 255, 0.1)',
                        color: '#E5E7EB',
                      }}
                    >
                      <RotateCcw className="w-4 h-4" />
                      重新录制
                    </button>
                    <button
                      onClick={handleConfirmAndContinue}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-all hover:scale-105"
                      style={{
                        background: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
                        color: 'white',
                        boxShadow: '0 0 20px rgba(34, 197, 94, 0.4)',
                      }}
                    >
                      确认并继续
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 已回答问题 */}
            {answers.length > 0 && (
              <div className="mt-6 pt-4 border-t border-white/10">
                <h4 className="text-xs text-white/40 mb-3 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  已回答 ({answers.length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {answers.map((answer, index) => (
                    <button
                      key={answer.questionId}
                      onClick={() => playRecordedAudio(answer.audioRecording.url)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-all hover:scale-105"
                      style={{
                        background: 'rgba(59, 130, 246, 0.2)',
                        color: '#60A5FA',
                      }}
                    >
                      <Play className="w-3 h-3" />
                      问题{index + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 底部提示 */}
        <div className="mt-6 text-center">
          <p className="text-sm text-white/40">
            💡 提示：每个问题都需要单独录音回答。录音完成后可以试听，不满意可以重新录制。
          </p>
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(400%); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
