import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router';
import { stories } from '../data/stories';
import { ChevronRight, Home, CheckCircle2, Sparkles, Clock, MessageSquare, RotateCcw } from 'lucide-react';
import UserProfileDialog, { UserProfile } from '../components/UserProfileDialog';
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
  position?: string;
  thinkingProcess?: ThinkingProcess;
  selfAssessment?: SelfAssessmentResult;
  confidenceRating?: number;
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
  topicFamiliarity?: number;
}

// 阶段类型
type AssessmentPhase = 'main' | 'selfAssessment' | 'finalAssessment' | 'completed';

// 历史回答记录组件
interface AnswerHistoryProps {
  answers: Answer[];
  currentRound: number;
  onViewAnswer?: (round: number) => void;
}

function AnswerHistory({ answers, currentRound, onViewAnswer }: AnswerHistoryProps) {
  // 倒序排列，最新的在上面
  const sortedAnswers = [...answers].sort((a, b) => b.round - a.round);

  // 获取观点标签
  const getPositionLabel = (positionId?: string) => {
    if (!positionId) return '未选择';
    
    switch (positionId) {
      case 'position_jia':
        return '支持贾国龙';
      case 'position_luo':
        return '支持罗永浩';
      case 'position_pro_ai':
        return '支持AI教师';
      case 'position_anti_ai':
        return '反对AI教师';
      case 'position_pro_remote':
        return '支持远程办公';
      case 'position_anti_remote':
        return '反对远程办公';
      case 'position_pro_ev':
        return '支持电动车环保';
      case 'position_anti_ev':
        return '反对电动车环保';
      case 'position_neutral':
        return '中立/中间立场';
      default:
        return positionId;
    }
  };

  if (answers.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600" />
          历史回答记录
        </h3>
        <div className="text-center py-8 text-gray-500">
          <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-sm">暂无历史回答</p>
          <p className="text-xs mt-1">完成第一轮后将在此显示</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600" />
          历史回答记录
        </h3>
        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
          共 {answers.length} 条
        </span>
      </div>

      <div className="space-y-4">
        {sortedAnswers.map((answer) => (
          <div
            key={answer.round}
            className={`border rounded-lg p-4 transition-all hover:shadow-md ${
              answer.round === currentRound
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-blue-300'
            }`}
          >
            {/* 头部信息 */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                  answer.round === 0
                    ? 'bg-purple-100 text-purple-700'
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {answer.round === 0 ? '初始问题' : `第 ${answer.round} 轮`}
                </span>
                {answer.round === currentRound && (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                    当前
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Clock className="w-3 h-3" />
                {new Date(answer.timestamp).toLocaleTimeString('zh-CN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>

            {/* 问题 */}
            <div className="mb-3">
              <p className="text-xs text-gray-500 mb-1">问题</p>
              <p className="text-sm text-gray-800 line-clamp-2">{answer.question}</p>
            </div>

            {/* 回答摘要 */}
            <div className="mb-3">
              <p className="text-xs text-gray-500 mb-1">您的回答</p>
              <p className="text-sm text-gray-700 bg-gray-50 rounded p-2 line-clamp-3">
                {answer.answer}
              </p>
            </div>

            {/* 观点选择 */}
            {answer.position && (
              <div className="mb-3">
                <p className="text-xs text-gray-500 mb-1">支持观点</p>
                <div className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  {getPositionLabel(answer.position)}
                </div>
              </div>
            )}

            {/* 元数据 */}
            {answer.thinkingProcess && (
              <div className="flex items-center gap-3 text-xs text-gray-500 pt-2 border-t border-gray-100">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {Math.round(answer.thinkingProcess.responseTime / 1000)}秒
                </span>
                <span>·</span>
                <span>{answer.answer.length} 字</span>
                {answer.thinkingProcess.confidenceLevel > 0 && (
                  <>
                    <span>·</span>
                    <span>信心度: {Math.round(answer.thinkingProcess.confidenceLevel * 100)}%</span>
                  </>
                )}
              </div>
            )}

            {/* 查看详情按钮 */}
            {onViewAnswer && answer.round !== currentRound && (
              <button
                onClick={() => onViewAnswer(answer.round)}
                className="mt-3 w-full text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 py-2 rounded transition-colors flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                查看详情
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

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

  // Position selection
  const [selectedPosition, setSelectedPosition] = useState<string>('');

  // Topic familiarity and confidence rating
  const [topicFamiliarity, setTopicFamiliarity] = useState<number | undefined>(undefined);
  const [confidenceRating, setConfidenceRating] = useState<number | undefined>(undefined);

  // Pending answer for self assessment
  const [pendingAnswerData, setPendingAnswerData] = useState<Answer | null>(null);

  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalRounds = story ? story.rounds.length + 1 : 6;

  // Get position options based on story
  const getPositionOptions = () => {
    if (!story) return [];
    
    switch (story.id) {
      case 'story_001':
        return [
          { id: 'position_jia', label: '支持贾国龙', description: '认为健康快餐市场可行，消费者健康意识提升将驱动需求' },
          { id: 'position_luo', label: '支持罗永浩', description: '认为健康快餐难以成功，消费者最终仍会选择传统快餐' },
          { id: 'position_neutral', label: '中立/中间立场', description: '认为双方都有合理之处，具体取决于市场条件和执行' },
        ];
      case 'story_002':
        return [
          { id: 'position_pro_ai', label: '支持AI教师', description: '认为AI可以替代大部分教师工作，提升教育效率和质量' },
          { id: 'position_anti_ai', label: '反对AI教师', description: '认为教师的情感连接和育人功能无法被AI替代' },
          { id: 'position_neutral', label: '中立/中间立场', description: '认为AI应作为辅助工具，人类教师仍为核心' },
        ];
      case 'story_003':
        return [
          { id: 'position_pro_remote', label: '支持远程办公', description: '认为远程办公提高生产力，是未来工作趋势' },
          { id: 'position_anti_remote', label: '反对远程办公', description: '认为远程办公降低效率，不利于协作和创新' },
          { id: 'position_neutral', label: '中立/中间立场', description: '认为远程办公效果因工作性质和公司文化而异' },
        ];
      case 'story_004':
        return [
          { id: 'position_pro_ev', label: '支持电动车环保', description: '认为电动车整体更环保，是碳中和的关键路径' },
          { id: 'position_anti_ev', label: '反对电动车环保', description: '认为电动车全生命周期碳排放可能不低于燃油车' },
          { id: 'position_neutral', label: '中立/中间立场', description: '认为电动车环保性需综合考虑地区、技术和发展阶段' },
        ];
      default:
        return [];
    }
  };

  const positionOptions = getPositionOptions();

  // Initialize session
  useEffect(() => {
    if (!story) return;

    const existingSessionKey = `session_${storyId}`;
    const existingSession = localStorage.getItem(existingSessionKey);

    if (existingSession) {
      const parsed = JSON.parse(existingSession);
      setSessionData(parsed);
      setTopicFamiliarity(parsed.topicFamiliarity);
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
        // 如果已有答案，设置当前答案和观点
        if (parsed.answers && parsed.answers.length > 0) {
          const lastAnswer = parsed.answers[parsed.answers.length - 1];
          if (lastAnswer.position) {
            setSelectedPosition(lastAnswer.position);
          }
          if (lastAnswer.confidenceRating) {
            setConfidenceRating(lastAnswer.confidenceRating);
          }
        }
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
      setConfidenceRating(undefined);
    }
  }, [currentRound, currentPhase]);

  // Idle detection - 保留用于数据收集
  useEffect(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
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
  }

  // 提交主线回答，进入自评环节
  const handleSubmit = () => {
    if (!currentAnswer.trim() || !selectedPosition || !confidenceRating || !sessionData || !thinkingStartTime) return;
    if (currentRound === 0 && topicFamiliarity === undefined) return;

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
      position: selectedPosition,
      thinkingProcess,
      confidenceRating,
    };

    // 更新sessionData中的话题熟悉度（第0轮）
    if (currentRound === 0 && topicFamiliarity !== undefined) {
      const updatedSession = {
        ...sessionData,
        topicFamiliarity,
      };
      setSessionData(updatedSession);
      localStorage.setItem(`session_${storyId}`, JSON.stringify(updatedSession));
    }

    // 保存待处理的答案，进入自评环节
    setPendingAnswerData(newAnswer);
    setCurrentPhase('selfAssessment');
    setShowSelfAssessment(true);
  };

  // 保存并进入下一轮（跳过自评）
  const handleNext = () => {
    if (!currentAnswer.trim() || !selectedPosition || !confidenceRating || !sessionData || !thinkingStartTime) return;
    if (currentRound === 0 && topicFamiliarity === undefined) return;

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
      position: selectedPosition,
      thinkingProcess,
      confidenceRating,
    };

    // 更新sessionData中的话题熟悉度（第0轮）
    if (currentRound === 0 && topicFamiliarity !== undefined) {
      const updatedSession = {
        ...sessionData,
        topicFamiliarity,
      };
      setSessionData(updatedSession);
      localStorage.setItem(`session_${storyId}`, JSON.stringify(updatedSession));
    }

    // 直接保存答案到会话数据
    const updatedSession = {
      ...sessionData,
      answers: [...sessionData.answers, newAnswer],
    };
    setSessionData(updatedSession);
    localStorage.setItem(`session_${storyId}`, JSON.stringify(updatedSession));

    // 判断下一步
    if (currentRound < totalRounds - 1) {
      // 进入下一轮主线
      setCurrentPhase('main');
      setCurrentRound(currentRound + 1);
      setCurrentAnswer('');
      setSelectedPosition('');
      setConfidenceRating(undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // 所有主线完成，进入最终整体自评
      setCurrentPhase('finalAssessment');
      setShowFinalAssessment(true);
    }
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
      setSelectedPosition('');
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
      setSelectedPosition('');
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
          {/* 左侧两列 - 故事背景和滚动内容 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 固定区域 - 故事背景 */}
            <div className="sticky top-6 z-10 bg-white rounded-xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">故事背景</h2>
              <div className="prose max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
                {story.background}
              </div>
            </div>

            {/* 滚动区域 - 所有其他内容（稍微暗的背景色） */}
            <div className="bg-gray-50 rounded-xl shadow-lg p-8 space-y-6">
              {/* 话题熟悉度量表 */}
              <div className="mb-6 pt-6 border-t border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900 mb-3">话题熟悉度评分</h3>
                <p className="text-sm text-gray-600 mb-3">请评估您对这个话题的熟悉程度（1分表示完全不熟悉，7分表示非常熟悉）</p>
                <div className="flex items-center justify-between gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((score) => (
                    <label
                      key={score}
                      className={`flex-1 text-center cursor-pointer ${
                        topicFamiliarity === score
                          ? 'text-blue-600 font-semibold'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <input
                        type="radio"
                        name="topicFamiliarity"
                        value={score}
                        checked={topicFamiliarity === score}
                        onChange={() => setTopicFamiliarity(score)}
                        className="sr-only"
                      />
                      <div
                        className={`py-3 rounded-lg border transition-all ${
                          topicFamiliarity === score
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                        }`}
                      >
                        <span className="text-lg font-medium">{score}</span>
                      </div>
                      <div className="text-xs mt-1">
                        {score === 1 && '完全不熟'}
                        {score === 4 && '中等'}
                        {score === 7 && '非常熟悉'}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="mb-6 pt-6 border-t border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900 mb-3">初始问题</h3>
                <p className="text-gray-700 leading-relaxed">{story.initialQuestion}</p>
              </div>

              {/* 观点选择 */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  请选择您支持的观点 *
                </label>
                <div className="space-y-3">
                  {positionOptions.map((option) => (
                    <div
                      key={option.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        selectedPosition === option.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedPosition(option.id)}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex items-center h-5">
                          <input
                            type="radio"
                            id={option.id}
                            name="position"
                            checked={selectedPosition === option.id}
                            onChange={() => setSelectedPosition(option.id)}
                            className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                          />
                        </div>
                        <div className="flex-1">
                          <label
                            htmlFor={option.id}
                            className="font-medium text-gray-900 cursor-pointer"
                          >
                            {option.label}
                          </label>
                          <p className="text-sm text-gray-500 mt-1">
                            {option.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 自信度评分量表 */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  自信度评分 *
                </label>
                <p className="text-sm text-gray-600 mb-3">请评估您对这个回答的自信程度（1分表示非常不确定，7分表示非常确定）</p>
                <div className="flex items-center justify-between gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((score) => (
                    <label
                      key={score}
                      className={`flex-1 text-center cursor-pointer ${
                        confidenceRating === score
                          ? 'text-blue-600 font-semibold'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <input
                        type="radio"
                        name="confidenceRating"
                        value={score}
                        checked={confidenceRating === score}
                        onChange={() => setConfidenceRating(score)}
                        className="sr-only"
                      />
                      <div
                        className={`py-3 rounded-lg border transition-all ${
                          confidenceRating === score
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                        }`}
                      >
                        <span className="text-lg font-medium">{score}</span>
                      </div>
                      <div className="text-xs mt-1">
                        {score === 1 && '非常不确定'}
                        {score === 4 && '中等'}
                        {score === 7 && '非常确定'}
                      </div>
                    </label>
                  ))}
                </div>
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

              <div className="flex gap-4">
                <button
                  onClick={handleSubmit}
                  disabled={!currentAnswer.trim() || !selectedPosition || !confidenceRating || topicFamiliarity === undefined}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  提交并进入自评
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  disabled={!currentAnswer.trim() || !selectedPosition || !confidenceRating || topicFamiliarity === undefined}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  下一步
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* 右侧列 - 历史回答记录（固定） */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 z-10">
              <AnswerHistory
                answers={sessionData?.answers || []}
                currentRound={currentRound}
              />
            </div>
          </div>
        </div>
      );
    }

    // Rounds 1-5
    const roundIndex = currentRound - 1;
    const round = story.rounds[roundIndex];

    return (
      <div className="grid lg:grid-cols-3 gap-6">
        {/* 左侧两列 - 线索和滚动内容 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 固定区域 - 线索 */}
          <div className="sticky top-6 z-10 bg-white rounded-xl shadow-lg p-8">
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
          </div>

          {/* 滚动区域 - 所有其他内容（稍微暗的背景色） */}
          <div className="bg-gray-50 rounded-xl shadow-lg p-8 space-y-6">
            <div className="mb-6 pt-6 border-t border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900 mb-3">问题</h3>
              <p className="text-gray-700 leading-relaxed">{round.question}</p>
            </div>

            {/* 观点选择 - 第1-5轮 */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                请选择您支持的观点 *
              </label>
              <div className="space-y-3">
                {positionOptions.map((option) => (
                  <div
                    key={option.id}
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedPosition === option.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                    }`}
                    onClick={() => setSelectedPosition(option.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex items-center h-5">
                        <input
                          type="radio"
                          id={`${option.id}_round${currentRound}`}
                          name={`position_round${currentRound}`}
                          checked={selectedPosition === option.id}
                          onChange={() => setSelectedPosition(option.id)}
                          className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1">
                        <label
                          htmlFor={`${option.id}_round${currentRound}`}
                          className="font-medium text-gray-900 cursor-pointer"
                        >
                          {option.label}
                        </label>
                        <p className="text-sm text-gray-500 mt-1">
                          {option.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 自信度评分量表 - 第1-5轮 */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                自信度评分 *
              </label>
              <p className="text-sm text-gray-600 mb-3">请评估您对这个回答的自信程度（1分表示非常不确定，7分表示非常确定）</p>
              <div className="flex items-center justify-between gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((score) => (
                  <label
                    key={score}
                    className={`flex-1 text-center cursor-pointer ${
                      confidenceRating === score
                        ? 'text-blue-600 font-semibold'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <input
                      type="radio"
                      name="confidenceRating"
                      value={score}
                      checked={confidenceRating === score}
                      onChange={() => setConfidenceRating(score)}
                      className="sr-only"
                    />
                    <div
                      className={`py-3 rounded-lg border transition-all ${
                        confidenceRating === score
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-lg font-medium">{score}</span>
                    </div>
                    <div className="text-xs mt-1">
                      {score === 1 && '非常不确定'}
                      {score === 4 && '中等'}
                      {score === 7 && '非常确定'}
                    </div>
                  </label>
                ))}
              </div>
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

            <div className="flex gap-4">
              <button
                onClick={handleSubmit}
                disabled={!currentAnswer.trim() || !selectedPosition || !confidenceRating}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {currentRound < totalRounds - 1 ? '提交并进入自评' : '完成主线问答，进入整体自评'}
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                onClick={handleNext}
                disabled={!currentAnswer.trim() || !selectedPosition || !confidenceRating}
                className="flex-1 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                下一步
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* 右侧列 - 历史回答记录（固定） */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 z-10">
            <AnswerHistory
              answers={sessionData?.answers || []}
              currentRound={currentRound}
            />
          </div>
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
