import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router';
import { stories } from '../data/stories';
import { ChevronRight, Home, CheckCircle2 } from 'lucide-react';
import UserProfileDialog, { UserProfile } from '../components/UserProfileDialog';
import ThinkingGuidance from '../components/ThinkingGuidance';
import MetacognitiveAssessment, { MetacognitiveData } from '../components/MetacognitiveAssessment';
import VoiceInput from '../components/VoiceInput';

interface ThinkingProcess {
  startTime: string;
  responseTime: number; // seconds
  revisions: Array<{
    timestamp: string;
    action: 'add' | 'delete';
    length: number;
  }>;
  confidenceLevel: number; // 0-1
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
  metacognitiveAssessment?: MetacognitiveData;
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
}

export default function StoryDetailPage() {
  const { storyId } = useParams<{ storyId: string }>();
  const story = stories.find((s) => s.id === storyId);

  const [currentRound, setCurrentRound] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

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

  // Metacognitive assessment
  const [showMetacognitive, setShowMetacognitive] = useState(false);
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
        setIsCompleted(true);
        setCurrentRound(totalRounds - 1);
      } else {
        setCurrentRound(roundsCompleted);
        // Show profile dialog only if profile not collected and starting new session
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
    if (currentRound >= 0 && !isCompleted) {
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
  }, [currentRound, isCompleted]);

  // Idle detection
  useEffect(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
    }

    if (currentAnswer.length > 0 && !isCompleted) {
      idleTimerRef.current = setTimeout(() => {
        setShowIdlePrompt(true);
      }, 10000); // 10 seconds
    }

    return () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
    };
  }, [currentAnswer.length, isCompleted]);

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

    // Track revisions (deletions)
    if (newLength < previousAnswerLength) {
      const deletion = {
        timestamp: now.toISOString(),
        action: 'delete' as const,
        length: previousAnswerLength - newLength,
      };
      setRevisions((prev) => [...prev, deletion]);
    }

    // Detect pauses (more than 2 seconds between inputs)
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
    
    // Voice input counts as activity, reset idle timer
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

    // Store pending answer and show metacognitive assessment
    setPendingAnswerData(newAnswer);
    setShowMetacognitive(true);
  };

  const handleMetacognitiveComplete = (metacognitiveData: MetacognitiveData) => {
    if (!pendingAnswerData || !sessionData) return;

    // Add metacognitive data to answer
    const completeAnswer: Answer = {
      ...pendingAnswerData,
      metacognitiveAssessment: metacognitiveData,
    };

    const updatedSession = {
      ...sessionData,
      answers: [...sessionData.answers, completeAnswer],
    };

    setSessionData(updatedSession);
    localStorage.setItem(`session_${storyId}`, JSON.stringify(updatedSession));

    // Close metacognitive dialog
    setShowMetacognitive(false);
    setPendingAnswerData(null);

    // Move to next round or complete
    if (currentRound < totalRounds - 1) {
      setCurrentRound(currentRound + 1);
      setCurrentAnswer('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // Complete the assessment
      const finalSession = {
        ...updatedSession,
        endTime: new Date().toISOString(),
      };
      setSessionData(finalSession);
      localStorage.setItem(`session_${storyId}`, JSON.stringify(finalSession));

      // Save to completed sessions
      const completedSessions = JSON.parse(
        localStorage.getItem('completedSessions') || '[]'
      );
      completedSessions.push(finalSession);
      localStorage.setItem('completedSessions', JSON.stringify(completedSessions));

      setIsCompleted(true);
    }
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

  const renderContent = () => {
    if (isCompleted) {
      return (
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-gray-900 mb-4">评估完成！</h2>
          <p className="text-gray-600 mb-6">
            感谢您完成本次审辩性思维评估。您的回答已保存，可用于后续分析。
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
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
      );
    }

    if (currentRound === 0) {
      // Initial question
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
                  disabled={isCompleted}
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
                提交回答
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
                disabled={isCompleted}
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
              {currentRound < totalRounds - 1 ? '提交并继续' : '完成评估'}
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
        {renderContent()}

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>您的回答会自动保存在本地，可以随时返回继续</p>
          <p className="mt-1">如需技术支持，请联系：support@criticalthinking.com</p>
        </div>
      </div>

      {/* User Profile Dialog */}
      <UserProfileDialog
        open={showProfileDialog}
        onComplete={handleUserProfileComplete}
      />

      {/* Metacognitive Assessment Dialog */}
      <MetacognitiveAssessment
        open={showMetacognitive}
        round={currentRound}
        onComplete={handleMetacognitiveComplete}
      />
    </div>
  );
}
