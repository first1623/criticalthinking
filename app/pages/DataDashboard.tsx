import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Home, Download, Trash2, Eye, FileText, BarChart3 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';

interface SessionData {
  sessionId: string;
  storyId: string;
  storyTitle: string;
  startTime: string;
  endTime?: string;
  answers: any[];
  userProfile?: any;
}

export default function DataDashboard() {
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [selectedSession, setSelectedSession] = useState<SessionData | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);

  useEffect(() => {
    // Load all completed sessions
    const completedSessions = JSON.parse(
      localStorage.getItem('completedSessions') || '[]'
    );
    setSessions(completedSessions);
  }, []);

  const handleDownloadAll = () => {
    const dataStr = JSON.stringify(sessions, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `all_sessions_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const handleDownloadSession = (session: SessionData) => {
    const dataStr = JSON.stringify(session, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `session_${session.sessionId}.json`;
    link.click();
  };

  const handleDeleteSession = (sessionId: string) => {
    if (confirm('确定要删除这个会话数据吗？')) {
      const updatedSessions = sessions.filter((s) => s.sessionId !== sessionId);
      setSessions(updatedSessions);
      localStorage.setItem('completedSessions', JSON.stringify(updatedSessions));
    }
  };

  const handleViewDetails = (session: SessionData) => {
    setSelectedSession(session);
    setShowDetailDialog(true);
  };

  const calculateStats = (session: SessionData) => {
    const totalTime = session.endTime && session.startTime
      ? Math.floor((new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / 1000 / 60)
      : 0;

    const avgConfidence = session.answers
      .map((a) => a.thinkingProcess?.confidenceLevel || 0)
      .reduce((sum, val) => sum + val, 0) / session.answers.length;

    const totalWords = session.answers
      .map((a) => a.answer.length)
      .reduce((sum, val) => sum + val, 0);

    return {
      totalTime,
      avgConfidence: (avgConfidence * 100).toFixed(0),
      totalWords,
      avgWords: Math.floor(totalWords / session.answers.length),
    };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
          >
            <Home className="w-4 h-4" />
            返回首页
          </Link>
          
          {/* 导航标签 */}
          <div className="flex items-center gap-2 mb-6">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"
            >
              <BarChart3 className="w-4 h-4" />
              会话概览
            </Link>
            <Link
              to="/dashboard/answers"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 rounded-lg text-sm font-medium transition-colors"
            >
              <FileText className="w-4 h-4" />
              回答详情
            </Link>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">数据仪表板</h1>
              <p className="text-gray-600">
                查看和管理已完成的评估会话数据
              </p>
            </div>
            {sessions.length > 0 && (
              <Button onClick={handleDownloadAll} className="gap-2">
                <Download className="w-4 h-4" />
                下载全部数据
              </Button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                总会话数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">{sessions.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                总回答数
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {sessions.reduce((sum, s) => sum + s.answers.length, 0)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                平均完成时间
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {sessions.length > 0
                  ? Math.floor(
                      sessions
                        .map((s) => calculateStats(s).totalTime)
                        .reduce((sum, val) => sum + val, 0) / sessions.length
                    )
                  : 0}
                <span className="text-lg text-gray-600 ml-2">分钟</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sessions List */}
        {sessions.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <p className="text-gray-500 mb-4">暂无已完成的评估会话</p>
              <Link to="/">
                <Button>开始新评估</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">会话列表</h2>
            {sessions.map((session) => {
              const stats = calculateStats(session);
              return (
                <Card key={session.sessionId}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">
                          {session.storyTitle}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          会话ID: {session.sessionId}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDetails(session)}
                          className="gap-2"
                        >
                          <Eye className="w-4 h-4" />
                          详情
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadSession(session)}
                          className="gap-2"
                        >
                          <Download className="w-4 h-4" />
                          下载
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteSession(session.sessionId)}
                          className="gap-2 text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                          删除
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-5 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">完成时间：</span>
                        <div className="font-medium">
                          {session.endTime
                            ? new Date(session.endTime).toLocaleString('zh-CN')
                            : '未完成'}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-500">用时：</span>
                        <div className="font-medium">{stats.totalTime} 分钟</div>
                      </div>
                      <div>
                        <span className="text-gray-500">回答数：</span>
                        <div className="font-medium">{session.answers.length}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">平均字数：</span>
                        <div className="font-medium">{stats.avgWords} 字</div>
                      </div>
                      <div>
                        <span className="text-gray-500">平均信心度：</span>
                        <div className="font-medium">{stats.avgConfidence}%</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>会话详情</DialogTitle>
            <DialogDescription>查看会话的详细信息和回答记录</DialogDescription>
          </DialogHeader>
          {selectedSession && (
            <div className="space-y-6">
              {/* User Profile */}
              {selectedSession.userProfile && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">用户信息</h3>
                  <div className="bg-gray-50 rounded-lg p-4 grid md:grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-600">年龄段：</span>
                      <span className="ml-2 font-medium">
                        {selectedSession.userProfile.demographic.ageRange}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">教育程度：</span>
                      <span className="ml-2 font-medium">
                        {selectedSession.userProfile.demographic.education}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">专业：</span>
                      <span className="ml-2 font-medium">
                        {selectedSession.userProfile.demographic.major || '未填写'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">思维训练：</span>
                      <span className="ml-2 font-medium">
                        {selectedSession.userProfile.demographic.thinkingTraining}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Answers */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">回答记录</h3>
                <div className="space-y-4">
                  {selectedSession.answers.map((answer, idx) => (
                    <div key={idx} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900">
                          第 {answer.round === 0 ? '初始' : answer.round} 轮
                        </span>
                        {answer.thinkingProcess && (
                          <span className="text-xs text-gray-500">
                            思考时长: {answer.thinkingProcess.responseTime}秒 |
                            信心度: {(answer.thinkingProcess.confidenceLevel * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 mb-2">
                        <strong>问题：</strong> {answer.question}
                      </div>
                      <div className="text-sm text-gray-800 bg-white p-3 rounded border border-gray-200">
                        {answer.answer}
                      </div>
                      {answer.metacognitiveAssessment && (
                        <div className="mt-2 text-xs text-gray-600">
                          <strong>自评：</strong> 满意度-{answer.metacognitiveAssessment.satisfaction},
                          薄弱处-{answer.metacognitiveAssessment.weaknessPerceived}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}