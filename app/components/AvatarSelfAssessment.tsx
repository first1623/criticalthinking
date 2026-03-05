import { useState, useEffect, useCallback, useRef } from 'react';
import DigitalAvatar, { type AvatarState } from './DigitalAvatar';
import VoiceRecorder, { type VoiceRecording } from './VoiceRecorder';
import { Volume2, VolumeX, ChevronRight, RotateCcw, CheckCircle2, Sparkles, Mic, Play, Clock, FileAudio } from 'lucide-react';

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

export default function AvatarSelfAssessment({
  round,
  isFinal = false,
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
  
  // 当前录音状态
  const [currentRecording, setCurrentRecording] = useState<VoiceRecording | null>(null);
  const [isRecordingComplete, setIsRecordingComplete] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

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
      }, 1000);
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

  // 确认当前问题的录音并进入下一题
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

    // 检查是否还有下一个问题
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      setShowSummary(true);
    }
  };

  // 重录当前问题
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

  // 播放已录制的音频
  const playRecordedAudio = (url: string) => {
    const audio = new Audio(url);
    audio.play();
  };

  // 渲染完成摘要
  if (showSummary) {
    return (
      <div className="w-full max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="text-center mb-6">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">
              {isFinal ? '整体自评完成！' : `第 ${round} 轮自评完成！`}
            </h2>
            <p className="text-gray-600 mt-2">
              您已完成所有 {questions.length} 个自评问题的语音回答
            </p>
          </div>

          {/* 录音文件列表 */}
          <div className="space-y-3 mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-3">已保存的语音回答：</h3>
            {answers.map((answer, index) => (
              <div
                key={answer.questionId}
                className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200"
              >
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FileAudio className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">问题 {index + 1}</span>
                    <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                      {Math.round(answer.audioRecording.duration)}秒
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-1">
                    {answer.questionText}
                  </p>
                </div>
                <button
                  onClick={() => playRecordedAudio(answer.audioRecording.url)}
                  className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-full transition-colors"
                  title="播放录音"
                >
                  <Play className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-3 justify-center">
            <button
              onClick={handleRetry}
              className="flex items-center gap-2 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
              重新回答
            </button>
            <button
              onClick={handleConfirmComplete}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              确认完成
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* 自评标识 */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" />
          <span className="text-lg font-semibold text-purple-700">
            {isFinal ? '整体自评环节' : `第 ${round} 轮 · 自评环节`}
          </span>
        </div>
        <div className="text-sm text-gray-500">
          问题 {currentQuestionIndex + 1} / {questions.length}
        </div>
      </div>

      {/* 进度条 */}
      <div className="mb-6">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* 过渡提示 */}
      {currentQuestionIndex === 0 && !hasSpokenCurrentQuestion && (
        <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-lg text-center">
          <p className="text-purple-700">
            接下来，请回答几个关于您刚才思考过程的小问题
          </p>
        </div>
      )}

      {/* 已回答问题列表（折叠显示） */}
      {answers.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <h4 className="text-sm font-medium text-blue-800 mb-2">
            已完成的回答 ({answers.length}/{questions.length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {answers.map((answer, index) => (
              <button
                key={answer.questionId}
                onClick={() => playRecordedAudio(answer.audioRecording.url)}
                className="flex items-center gap-1 px-3 py-1.5 bg-white rounded-full text-xs text-blue-700 hover:bg-blue-100 transition-colors border border-blue-200"
              >
                <Play className="w-3 h-3" />
                问题{index + 1} ({Math.round(answer.audioRecording.duration)}秒)
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* 左侧：数字人 */}
        <div className="flex flex-col items-center">
          <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-2xl p-6 shadow-inner border-2 border-purple-100">
            <DigitalAvatar state={avatarState} size="lg" />
          </div>

          {/* 音频控制 */}
          <div className="flex items-center gap-2 mt-4">
            <button
              onClick={toggleMute}
              className={`p-2 rounded-full transition-colors ${
                isMuted ? 'bg-red-100 text-red-600' : 'bg-purple-100 text-purple-600'
              }`}
              title={isMuted ? '取消静音' : '静音'}
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            {!hasSpokenCurrentQuestion && !isSpeaking && (
              <button
                onClick={speakCurrentQuestion}
                className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-full text-sm font-medium transition-colors"
              >
                播放问题
              </button>
            )}

            {isSpeaking && (
              <span className="flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
                播报中...
              </span>
            )}
          </div>
        </div>

        {/* 右侧：问题和录音 */}
        <div className="space-y-4">
          {/* 问题卡片 */}
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-semibold text-purple-600 uppercase tracking-wide">
                自评问题 {currentQuestionIndex + 1}
              </span>
              <span className="text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full">
                {currentQuestion.dimension}
              </span>
            </div>

            <h3 className="text-lg font-medium text-gray-900 leading-relaxed">
              {currentQuestion.text}
            </h3>
          </div>

          {/* 录音区域 */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            {!isRecordingComplete ? (
              // 录音前/录音中
              <>
                <h4 className="text-sm font-medium text-gray-700 mb-4 text-center">
                  {avatarState === 'listening'
                    ? '正在聆听，请说出您的回答...'
                    : avatarState === 'speaking'
                    ? '请听题...'
                    : '准备好后点击下方按钮开始录音'}
                </h4>

                <VoiceRecorder
                  onRecordingComplete={handleRecordingComplete}
                  onRecordingStart={handleRecordingStart}
                  maxDuration={120}
                />
              </>
            ) : (
              // 录音完成后
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-green-600">
                  <CheckCircle2 className="w-6 h-6" />
                  <span className="font-medium">录音完成！</span>
                </div>

                {/* 当前录音信息 */}
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <Mic className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">当前录音</div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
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
                      className="p-3 bg-green-100 hover:bg-green-200 text-green-700 rounded-full transition-colors"
                      title="试听"
                    >
                      <Play className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex gap-3">
                  <button
                    onClick={handleRetake}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    重新录制
                  </button>
                  <button
                    onClick={handleConfirmAndContinue}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                  >
                    确认并继续
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 跳过按钮 */}
          {onSkip && !isRecordingComplete && (
            <div className="text-center">
              <button
                onClick={onSkip}
                className="text-sm text-gray-500 hover:text-gray-700 underline"
              >
                跳过自评环节
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 提示 */}
      <div className="mt-6 p-4 bg-purple-50 rounded-lg">
        <p className="text-sm text-purple-700 text-center">
          💡 提示：每个问题都需要单独录音回答。录音完成后可以试听，不满意可以重新录制。
        </p>
      </div>
    </div>
  );
}
