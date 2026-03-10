import { useParams, Link, useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Home, RotateCcw } from 'lucide-react';

interface Answer {
  round: number;
  question: string;
  clue?: string;
  answer: string;
  timestamp: string;
}

interface SessionData {
  sessionId: string;
  userId?: string;
  storyId: string;
  storyTitle: string;
  startTime: string;
  endTime?: string;
  answers: Answer[];
}

export default function CompletionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [sessionData, setSessionData] = useState<SessionData | null>(null);

  useEffect(() => {
    // Retrieve session data from localStorage
    const completedSessions = JSON.parse(
      localStorage.getItem('completedSessions') || '[]'
    );
    const session = completedSessions.find(
      (s: SessionData) => s.sessionId === sessionId
    );
    setSessionData(session || null);
  }, [sessionId]);

  // 处理重新答题
  const handleRestart = () => {
    // 清除当前会话数据，保留在已完成列表中
    localStorage.removeItem('critical_thinking_session');
    // 如果有故事ID，直接跳转到该故事的评估页面
    if (sessionData?.storyId) {
      navigate(`/story/${sessionData.storyId}`);
    } else {
      // 否则返回首页
      navigate('/');
    }
  };

  if (!sessionData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-xl text-gray-600 mb-4">会话数据未找到</p>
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

  const handleDownload = () => {
    const dataStr = JSON.stringify(sessionData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `assessment_${sessionData.sessionId}.json`;
    link.click();
  };

  const duration = sessionData.startTime && sessionData.endTime
    ? Math.round(
        (new Date(sessionData.endTime).getTime() -
          new Date(sessionData.startTime).getTime()) /
          1000 / 60
      )
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto mb-6" />
          <h1 className="text-4xl font-bold text-gray-900 mb-4">评估完成！</h1>
          <p className="text-lg text-gray-600 mb-8">
            感谢您完成《{sessionData.storyTitle}》的审辩性思维评估
          </p>

          {/* Session Info */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6 mb-8 text-left">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">评估信息</h2>
            <div className="space-y-2 text-gray-700">
              <p>
                <strong>会话ID：</strong>
                <span className="font-mono text-sm">{sessionData.sessionId}</span>
              </p>
              <p>
                <strong>开始时间：</strong>
                {new Date(sessionData.startTime).toLocaleString('zh-CN')}
              </p>
              <p>
                <strong>完成时间：</strong>
                {sessionData.endTime
                  ? new Date(sessionData.endTime).toLocaleString('zh-CN')
                  : '-'}
              </p>
              <p>
                <strong>用时：</strong>约 {duration} 分钟
              </p>
              <p>
                <strong>回答轮次：</strong>{sessionData.answers.length} 轮
              </p>
            </div>
          </div>

          {/* Answers Summary */}
          <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">您的回答记录</h2>
            <div className="space-y-4">
              {sessionData.answers.map((answer, index) => (
                <div
                  key={index}
                  className="bg-white border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">
                      {answer.round === 0 ? '初始回答' : `第 ${answer.round} 轮`}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(answer.timestamp).toLocaleTimeString('zh-CN')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2 italic">
                    "{answer.question}"
                  </p>
                  <p className="text-sm text-gray-700 line-clamp-3">
                    {answer.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={handleDownload}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-8 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />
              下载评估数据
            </button>
            <button
              onClick={handleRestart}
              className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-8 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              重新答题
            </button>
            <Link
              to="/"
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-3 px-8 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Home className="w-5 h-5" />
              返回首页
            </Link>
          </div>
        </div>

        {/* Next Steps */}
        <div className="mt-8 bg-white rounded-xl shadow-md p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">后续步骤</h3>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">1.</span>
              <span>您可以下载评估数据（JSON格式）用于后续分析</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">2.</span>
              <span>数据包含您的完整思维过程，可用于图尔敏模型分析</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">3.</span>
              <span>返回首页可以继续体验其他故事场景</span>
            </li>
          </ul>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>所有数据已保存在本地浏览器，您可以随时下载</p>
          <p className="mt-1">如需技术支持，请联系：support@criticalthinking.com</p>
        </div>
      </div>
    </div>
  );
}
