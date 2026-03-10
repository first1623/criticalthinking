import { Link, useNavigate } from 'react-router';
import { stories } from '../data/stories';
import { Clock, TrendingUp, BookOpen, BarChart3, AlertCircle, Play, RotateCcw } from 'lucide-react';
import { useState, useEffect } from 'react';

interface SessionData {
  sessionId: string;
  storyId: string;
  storyTitle: string;
  currentRound: number;
  totalRounds: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  startTime: string;
}

export default function HomePage() {
  const navigate = useNavigate();
  const [showContinueDialog, setShowContinueDialog] = useState(false);
  const [unfinishedSession, setUnfinishedSession] = useState<SessionData | null>(null);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);

  // 检查是否有未完成的会话
  useEffect(() => {
    const checkUnfinishedSession = () => {
      try {
        const sessionData = localStorage.getItem('critical_thinking_session');
        if (sessionData) {
          const session: SessionData = JSON.parse(sessionData);
          if (session.status === 'in_progress' && session.currentRound < session.totalRounds) {
            setUnfinishedSession(session);
          }
        }
      } catch (error) {
        console.error('检查会话状态失败:', error);
      }
    };
    checkUnfinishedSession();
  }, []);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case '简单':
        return 'bg-green-100 text-green-700 border-green-300';
      case '中等':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case '困难':
        return 'bg-red-100 text-red-700 border-red-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  // 处理开始评估按钮点击
  const handleStartAssessment = (storyId: string) => {
    // 检查是否有未完成的会话
    if (unfinishedSession && unfinishedSession.storyId === storyId) {
      setSelectedStoryId(storyId);
      setShowContinueDialog(true);
    } else {
      // 清除之前的会话，开始新的
      localStorage.removeItem('critical_thinking_session');
      navigate(`/story/${storyId}`);
    }
  };

  // 继续未完成的会话
  const handleContinue = () => {
    if (unfinishedSession) {
      navigate(`/story/${unfinishedSession.storyId}`);
    }
    setShowContinueDialog(false);
  };

  // 开始新的评估
  const handleStartNew = () => {
    localStorage.removeItem('critical_thinking_session');
    if (selectedStoryId) {
      navigate(`/story/${selectedStoryId}`);
    }
    setShowContinueDialog(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <BookOpen className="w-12 h-12 text-blue-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-900">审辩性思维评估系统</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            通过真实场景的多轮问答，深入探索您的思维模式，提升审辩性思维能力
          </p>
          
          {/* Data Dashboard Link */}
          <div className="mt-6">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 bg-purple-100 hover:bg-purple-200 text-purple-700 font-medium py-2 px-6 rounded-lg transition-colors"
            >
              <BarChart3 className="w-5 h-5" />
              查看数据仪表板
            </Link>
          </div>
        </div>

        {/* Story Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-12">
          {stories.map((story) => (
            <div
              key={story.id}
              className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-200"
            >
              <div className="p-6">
                {/* Story Header */}
                <div className="flex items-start justify-between mb-3">
                  <h2 className="text-2xl font-semibold text-gray-900 flex-1">
                    {story.title}
                  </h2>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium border ${getDifficultyColor(
                      story.difficulty
                    )}`}
                  >
                    {story.difficulty}
                  </span>
                </div>

                {/* Story Description */}
                <p className="text-gray-600 mb-4 leading-relaxed">
                  {story.description}
                </p>

                {/* Meta Information */}
                <div className="flex items-center gap-4 mb-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{story.estimatedTime}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    <span>{story.rounds.length + 1}轮问答</span>
                  </div>
                </div>

                {/* CTA Button */}
                <button
                  onClick={() => handleStartAssessment(story.id)}
                  className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 text-center"
                >
                  开始评估
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 mb-3">评估流程说明</h3>
          <div className="space-y-2 text-gray-600">
            <p>
              <strong className="text-gray-900">1. 选择故事：</strong>
              从上方卡片中选择一个您感兴趣的场景
            </p>
            <p>
              <strong className="text-gray-900">2. 初始判断：</strong>
              阅读故事背景后，给出您的初步观点和理由
            </p>
            <p>
              <strong className="text-gray-900">3. 多轮思考：</strong>
              随着新线索的出现，重新审视和调整您的判断
            </p>
            <p>
              <strong className="text-gray-900">4. 数据收集：</strong>
              您的所有回答将被记录，用于后续的思维模式分析
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>本系统旨在提升审辩性思维能力，不涉及对错评判</p>
          <p className="mt-1">如需技术支持，请联系：support@criticalthinking.com</p>
        </div>
      </div>

      {/* 继续答题确认对话框 */}
      {showContinueDialog && unfinishedSession && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
            {/* 对话框头部 */}
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-6 h-6 text-amber-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  当前正在答题
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  您有未完成的评估：「{unfinishedSession.storyTitle}」
                  <br />
                  <span className="text-sm text-gray-500">
                    当前进度：第 {unfinishedSession.currentRound + 1} / {unfinishedSession.totalRounds + 1} 轮
                  </span>
                </p>
                <p className="text-gray-700 mt-3 font-medium">
                  是否继续答题？
                </p>
              </div>
            </div>

            {/* 按钮组 */}
            <div className="flex gap-3">
              <button
                onClick={handleStartNew}
                className="flex-1 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-4 rounded-xl transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                重新开始
              </button>
              <button
                onClick={handleContinue}
                className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-xl transition-colors"
              >
                <Play className="w-4 h-4" />
                继续答题
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}