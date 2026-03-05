import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router';
import { stories } from '../data/stories';
import { ChevronRight, Home, CheckCircle2, Sparkles } from 'lucide-react';
import UserProfileDialog, { UserProfile } from '../components/UserProfileDialog';
import ThinkingGuidance from '../components/ThinkingGuidance';
import VoiceInput from '../components/VoiceInput';
import AvatarSelfAssessment, { type SelfAssessmentResult } from '../components/AvatarSelfAssessment';

interface ThinkingProcess {
  startTime: string;
  responseTime: number;
  revisions: Array<{
    timestamp: string;
    action: 'add' | 'delete';
    length: number;
  }>;
  confidenceLevel: number;
  guidanceChecked: string[];
  pauseCount: number;
  inputEventsCount: number;
}

interface Answer {
  round: number;
  question: string;
  clue?: string;
  answer: string;
  timestamp: string;
  thinkingProcess?: ThinkingProcess;
  selfAssessment?: SelfAssessmentResult;
}

interface SessionData {
  sessionId: string;
  userId?: string;
  storyId: string;
  storyTitle: string;
  startTime: string;
  endTime?: string;
  answers: Answer[];
  userProfile?: UserProfile;
  finalSelfAssessment?: SelfAssessmentResult;
}

// 阶段类型
type AssessmentPhase = 'main' | 'selfAssessment' | 'finalAssessment' | 'completed';

export default function StoryDetailPage() {
  const { storyId } = useParams<{ storyId: string }>();
  const story = stories.find((s) => s.id === storyId);

  const [currentRound, setCurrentRound] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  // 评估阶段
  const [currentPhase, setCurrentPhase] = useState<AssessmentPhase>('main');
  const [showSelfAssessment, setShowSelfAssessment] = useState(false);
  const [showFinalAssessment, setShowFinalAssessment] = useState(false);

  // User profile dialog
  const [showProfileDialog, setShowProfileDialog] = useState(false);

  // Thinking process tracking
  const [thinkingStartTime, setThinkingStartTime] = useState<Date | null>(null);
  const [previousAnswerLength, setPreviousAnswerLength] = useState(0);
  const [revisions, setRevisions] = useState<ThinkingProcess['revisions']>([]);
  const [pauseCount, setPauseCount] = useState(0);
  const [inputEventsCount, setInputEventsCount] = useState(0);
  const [lastInputTime, setLastInputTime] = useState<Date | null>(null);
  const [confidence, setConfidence] = useState(0.5);
  const [guidanceChecked, setGuidanceChecked] = useState<string[]>([]);
  const [showIdlePrompt, setShowIdlePrompt] = useState(false);

  // Pending answer for self assessment
  const [pendingAnswerData, setPendingAnswerData] = useState<Answer | null>(null);

  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalRounds = story ? story.rounds.length + 1 : 6;

  // Initialize session
  useEffect(() => {
    if (!story) return;

    const existingSessionKey = `session_${storyId}`;
    const existingSession = localStorage.getItem(existingSessionKey);

    if (existingSession) {
      const parsed = JSON.parse(existingSession);
      setSessionData(parsed);
      const roundsCompleted = parsed.answers.length;

      if (roundsCompleted >= totalRounds) {
        // 检查是否有最终自评
        if (parsed.finalSelfAssessment) {
          setIsCompleted(true);
          setCurrentPhase('completed');
        } else {
          setCurrentPhase('finalAssessment');
          setShowFinalAssessment(true);
        }
        setCurrentRound(totalRounds - 1);
      } else {
        setCurrentRound(roundsCompleted);
        if (!parsed.userProfile) {
          setShowProfileDialog(true);
        }
      }
    } else {
      const newSession: SessionData = {
        sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        storyId: story.id,
        storyTitle: story.title,
        startTime: new Date().toISOString(),
        answers: [],
      };
      setSessionData(newSession);
      localStorage.setItem(existingSessionKey, JSON.stringify(newSession));
      setShowProfileDialog(true);
    }
  }, [story, storyId, totalRounds]);

  // Initialize thinking tracking when round changes
  useEffect(() => {
    if (currentRound >= 0 && currentPhase === 'main') {
      setThinkingStartTime(new Date());
      setPreviousAnswerLength(0);
      setRevisions([]);
      setPauseCount(0);
      setInputEventsCount(0);
      setLastInputTime(null);
      setConfidence(0.5);
      setGuidanceChecked([]);
      setShowIdlePrompt(false);
    }
  }, [currentRound, currentPhase]);

  // Idle detection
  useEffect(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
    }

    if (currentAnswer.length > 0 && currentPhase === 'main') {
      idleTimerRef.current = setTimeout(() => {
        setShowIdlePrompt(true);
      }, 10000);
    }

    return () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
    };
  }, [currentAnswer.length, currentPhase]);

  const handleUserProfileComplete = (profile: UserProfile) => {
    if (!sessionData) return;

    const updatedSession = {
      ...sessionData,
      userProfile: profile,
    };
    setSessionData(updatedSession);
    localStorage.setItem(`session_${storyId}`, JSON.stringify(updatedSession));
    setShowProfileDialog(false);
  };

  const handleAnswerChange = (newValue: string) => {
    const newLength = newValue.length;
    const now = new Date();

    setCurrentAnswer(newValue);
    setInputEventsCount((prev) => prev + 1);

    if (newLength < previousAnswerLength) {
      const deletion = {
        timestamp: now.toISOString(),
        action: 'delete' as const,
        length: previousAnswerLength - newLength,
      };
      setRevisions((prev) => [...prev, deletion]);
    }

    if (lastInputTime) {
      const timeSinceLastInput = now.getTime() - lastInputTime.getTime();
      if (timeSinceLastInput > 2000) {
        setPauseCount((prev) => prev + 1);
      }
    }

    setPreviousAnswerLength(newLength);
    setLastInputTime(now);
    setShowIdlePrompt(false);
  };

  const handleVoiceInputEvent = () => {
    const now = new Date();
    setInputEventsCount((prev) => prev + 1);

    if (lastInputTime) {
      const timeSinceLastInput = now.getTime() - lastInputTime.getTime();
      if (timeSinceLastInput > 2000) {
        setPauseCount((prev) => prev + 1);
      }
    }

    setLastInputTime(now);
    setShowIdlePrompt(false);
  };

  const handleConfidenceChange = (value: number) => {
    setConfidence(value);
  };

  const handleGuidanceCheck = (checked: string[]) => {
    setGuidanceChecked(checked);
  };

  // 提交主线回答，进入自评环节
  const handleSubmit = () => {
    if (!currentAnswer.trim() || !sessionData || !thinkingStartTime) return;

    const endTime = new Date();
    const responseTime = Math.floor((endTime.getTime() - thinkingStartTime.getTime()) / 1000);

    const thinkingProcess: ThinkingProcess = {
      startTime: thinkingStartTime.toISOString(),
      responseTime,
      revisions,
      confidenceLevel: confidence,
      guidanceChecked,
      pauseCount,
      inputEventsCount,
    };

    const newAnswer: Answer = {
      round: currentRound,
      question:
        currentRound === 0
          ? story!.initialQuestion
          : story!.rounds[currentRound - 1].question,
      clue: currentRound > 0 ? story!.rounds[currentRound - 1].clue : undefined,
      answer: currentAnswer.trim(),
      timestamp: new Date().toISOString(),
      thinkingProcess,
    };

    // 保存待处理的答案，进入自评环节
    setPendingAnswerData(newAnswer);
    setCurrentPhase('selfAssessment');
    setShowSelfAssessment(true);
  };

  // 自评完成处理
  const handleSelfAssessmentComplete = (selfAssessmentResult: SelfAssessmentResult) => {
    if (!pendingAnswerData || !sessionData) return;

    // 将自评结果添加到答案中
    const completeAnswer: Answer = {
      ...pendingAnswerData,
      selfAssessment: selfAssessmentResult,
    };

    const updatedSession = {
      ...sessionData,
      answers: [...sessionData.answers, completeAnswer],
    };

    setSessionData(updatedSession);
    localStorage.setItem(`session_${storyId}`, JSON.stringify(updatedSession));

    // 关闭自评界面
    setShowSelfAssessment(false);
    setPendingAnswerData(null);

    // 判断下一步
    if (currentRound < totalRounds - 1) {
      // 进入下一轮主线
      setCurrentPhase('main');
      setCurrentRound(currentRound + 1);
      setCurrentAnswer('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // 所有主线完成，进入最终整体自评
      setCurrentPhase('finalAssessment');
      setShowFinalAssessment(true);
    }
  };

  // 跳过自评
  const handleSkipSelfAssessment = () => {
    if (!pendingAnswerData || !sessionData) return;

    const updatedSession = {
      ...sessionData,
      answers: [...sessionData.answers, pendingAnswerData],
    };

    setSessionData(updatedSession);
    localStorage.setItem(`session_${storyId}`, JSON.stringify(updatedSession));

    setShowSelfAssessment(false);
    setPendingAnswerData(null);

    if (currentRound < totalRounds - 1) {
      setCurrentPhase('main');
      setCurrentRound(currentRound + 1);
      setCurrentAnswer('');
    } else {
      setCurrentPhase('finalAssessment');
      setShowFinalAssessment(true);
    }
  };

  // 最终整体自评完成
  const handleFinalAssessmentComplete = (finalAssessmentResult: SelfAssessmentResult) => {
    if (!sessionData) return;

    const finalSession = {
      ...sessionData,
      finalSelfAssessment: finalAssessmentResult,
      endTime: new Date().toISOString(),
    };

    setSessionData(finalSession);
    localStorage.setItem(`session_${storyId}`, JSON.stringify(finalSession));

    // 保存到已完成会话列表
    const completedSessions = JSON.parse(
      localStorage.getItem('completedSessions') || '[]'
    );
    completedSessions.push(finalSession);
    localStorage.setItem('completedSessions', JSON.stringify(completedSessions));

    setShowFinalAssessment(false);
    setIsCompleted(true);
    setCurrentPhase('completed');
  };

  // 跳过最终自评
  const handleSkipFinalAssessment = () => {
    if (!sessionData) return;

    const finalSession = {
      ...sessionData,
      endTime: new Date().toISOString(),
    };

    setSessionData(finalSession);
    localStorage.setItem(`session_${storyId}`, JSON.stringify(finalSession));

    const completedSessions = JSON.parse(
      localStorage.getItem('completedSessions') || '[]'
    );
    completedSessions.push(finalSession);
    localStorage.setItem('completedSessions', JSON.stringify(completedSessions));

    setShowFinalAssessment(false);
    setIsCompleted(true);
    setCurrentPhase('completed');
  };

  if (!story) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-xl text-gray-600 mb-4">故事未找到</p>
          <Link
            to="/"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  // 渲染自评界面
  if (showSelfAssessment && currentPhase === 'selfAssessment') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-gray-600 mb-6">
            <Link to="/" className="hover:text-blue-600 flex items-center gap-1">
              <Home className="w-4 h-4" />
              首页
            </Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-gray-900">{story.title}</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-purple-600 font-medium">自评环节</span>
          </nav>

          <AvatarSelfAssessment
            round={currentRound}
            storyContext={story.background.slice(0, 300) + '...'}
            previousAnswer={sessionData?.answers && sessionData.answers.length > 0 ? {
              text: sessionData.answers[sessionData.answers.length - 1].answer,
              thinkingTime: sessionData.answers[sessionData.answers.length - 1].thinkingProcess?.responseTime,
              confidence: sessionData.answers[sessionData.answers.length - 1].thinkingProcess?.confidenceLevel,
            } : undefined}
            onComplete={handleSelfAssessmentComplete}
            onSkip={handleSkipSelfAssessment}
          />
        </div>
      </div>
    );
  }

  // 渲染最终整体自评界面
  if (showFinalAssessment && currentPhase === 'finalAssessment') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-gray-600 mb-6">
            <Link to="/" className="hover:text-blue-600 flex items-center gap-1">
              <Home className="w-4 h-4" />
              首页
            </Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-gray-900">{story.title}</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-purple-600 font-medium">整体自评</span>
          </nav>

          {/* 过渡提示 */}
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-100 to-blue-100 rounded-full">
              <Sparkles className="w-5 h-5 text-purple-600" />
              <span className="text-purple-800 font-medium">
                主线问答已完成！接下来请完成整体反思自评
              </span>
              <Sparkles className="w-5 h-5 text-purple-600" />
            </div>
          </div>

          <AvatarSelfAssessment
            round={currentRound}
            isFinal={true}
            onComplete={handleFinalAssessmentComplete}
            onSkip={handleSkipFinalAssessment}
          />
        </div>
      </div>
    );
  }

  // 渲染完成界面
  if (isCompleted || currentPhase === 'completed') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-gray-900 mb-4">评估完成！</h2>
            <p className="text-gray-600 mb-6">
              感谢您完成本次审辩性思维评估。您的回答和自评已保存，可用于后续分析。
            </p>

            {/* 自评完成标记 */}
            {sessionData?.finalSelfAssessment && (
              <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <div className="flex items-center justify-center gap-2 text-purple-700">
                  <Sparkles className="w-5 h-5" />
                  <span className="font-medium">已完成整体自评</span>
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-left">
              <p className="text-sm text-gray-700">
                <strong>会话ID：</strong>{sessionData?.sessionId}
              </p>
              <p className="text-sm text-gray-700 mt-1">
                <strong>完成时间：</strong>
                {sessionData?.endTime
                  ? new Date(sessionData.endTime).toLocaleString('zh-CN')
                  : ''}
              </p>
              <p className="text-sm text-gray-700 mt-1">
                <strong>总回答数：</strong>{sessionData?.answers.length || 0}
              </p>
              <p className="text-sm text-gray-700 mt-1">
                <strong>包含自评：</strong>
                {sessionData?.answers.filter(a => a.selfAssessment).length || 0} 轮
              </p>
            </div>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  const dataStr = JSON.stringify(sessionData, null, 2);
                  const dataBlob = new Blob([dataStr], { type: 'application/json' });
                  const url = URL.createObjectURL(dataBlob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `assessment_${sessionData?.sessionId}.json`;
                  link.click();
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
              >
                下载完整数据
              </button>
              <Link
                to="/"
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-6 rounded-lg transition-colors inline-block"
              >
                返回首页
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 渲染主线问答界面
  const renderMainContent = () => {
    if (currentRound === 0) {
      return (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">故事背景</h2>
                <div className="prose max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
                  {story.background}
                </div>
              </div>

              <div className="mb-6 pt-6 border-t border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900 mb-3">初始问题</h3>
                <p className="text-gray-700 leading-relaxed">{story.initialQuestion}</p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  您的回答 *
                </label>
                <VoiceInput
                  value={currentAnswer}
                  onChange={handleAnswerChange}
                  onInputEvent={handleVoiceInputEvent}
                  placeholder="请使用语音或文字详细阐述您的观点和理由..."
                  disabled={false}
                />
                <p className="text-xs text-gray-500 mt-1">
                  已输入 {currentAnswer.length} 字 | 停顿次数: {pauseCount}
                </p>
              </div>

              <button
                onClick={handleSubmit}
                disabled={!currentAnswer.trim()}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                提交并进入自评
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-1">
            <ThinkingGuidance
              onConfidenceChange={handleConfidenceChange}
              onGuidanceCheck={handleGuidanceCheck}
              showIdlePrompt={showIdlePrompt}
            />
          </div>
        </div>
      );
    }

    // Rounds 1-5
    const roundIndex = currentRound - 1;
    const round = story.rounds[roundIndex];

    return (
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="bg-blue-100 text-blue-700 font-semibold px-3 py-1 rounded-full text-sm">
                  第 {currentRound} 轮 / 共 {story.rounds.length} 轮
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">新线索</h2>
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                <p className="text-gray-700 leading-relaxed">{round.clue}</p>
              </div>
            </div>

            <div className="mb-6 pt-6 border-t border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">问题</h3>
              <p className="text-gray-700 leading-relaxed">{round.question}</p>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                您的回答 *
              </label>
              <VoiceInput
                value={currentAnswer}
                onChange={handleAnswerChange}
                onInputEvent={handleVoiceInputEvent}
                placeholder="基于新线索，请使用语音或文字重新审视您的判断..."
                disabled={false}
              />
              <p className="text-xs text-gray-500 mt-1">
                已输入 {currentAnswer.length} 字 | 停顿次数: {pauseCount} | 修改次数: {revisions.length}
              </p>
            </div>

            <button
              onClick={handleSubmit}
              disabled={!currentAnswer.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {currentRound < totalRounds - 1 ? '提交并进入自评' : '完成主线问答，进入整体自评'}
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-1">
          <ThinkingGuidance
            onConfidenceChange={handleConfidenceChange}
            onGuidanceCheck={handleGuidanceCheck}
            showIdlePrompt={showIdlePrompt}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-600 mb-6">
          <Link to="/" className="hover:text-blue-600 flex items-center gap-1">
            <Home className="w-4 h-4" />
            首页
          </Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-gray-900">{story.title}</span>
        </nav>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{story.title}</h1>

          {/* Progress Indicator */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                进度：{currentRound}/{totalRounds - 1}轮完成
              </span>
              <span className="text-sm text-gray-600">
                {Math.round((currentRound / (totalRounds - 1)) * 100)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(currentRound / (totalRounds - 1)) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Content */}
        {renderMainContent()}

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>您的回答会自动保存在本地，可以随时返回继续</p>
          <p className="mt-1">每轮回答后将有数字人引导的自评环节</p>
        </div>
      </div>

      {/* User Profile Dialog */}
      <UserProfileDialog
        open={showProfileDialog}
        onComplete={handleUserProfileComplete}
      />
    </div>
  );
}
