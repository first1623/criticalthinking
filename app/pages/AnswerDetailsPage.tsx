import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { 
  Home, Search, Download, Filter, Play, Pause, Clock, 
  FileAudio, ChevronDown, ChevronUp, Tag, MessageSquare,
  CheckCircle2, X, Mic, BarChart3, Users, FileText
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { stories } from '../data/stories';

// 类型定义
interface AnswerItem {
  id: string;
  sessionId: string;
  storyId: string;
  storyTitle: string;
  round: number;
  type: 'main' | 'selfAssessment';
  questionIndex?: number;
  question: string;
  answer: string;
  audioUrl?: string;
  audioDuration?: number;
  timestamp: string;
  thinkingProcess?: {
    responseTime: number;
    confidenceLevel: number;
    pauseCount: number;
    inputEventsCount: number;
  };
  dimension?: string;
}

// 左侧菜单组件
function SidebarMenu({ activeItem }: { activeItem: string }) {
  const menuItems = [
    { id: 'overview', label: '仪表盘概览', icon: BarChart3, href: '/dashboard' },
    { id: 'answers', label: '回答详情', icon: FileAudio, href: '/dashboard/answers' },
    { id: 'sessions', label: '会话管理', icon: Users, href: '/dashboard/sessions' },
    { id: 'stories', label: '故事配置', icon: Mic, href: '/dashboard/stories' },
    { id: 'analysis', label: '分析报告', icon: BarChart3, href: '/dashboard/analysis' },
  ];

  return (
    <div className="w-64 bg-white border-r border-gray-200 min-h-screen p-4">
      <div className="mb-8">
        <h2 className="text-lg font-bold text-gray-900">数据管理中心</h2>
        <p className="text-xs text-gray-500 mt-1">研究者控制台</p>
      </div>
      <nav className="space-y-1">
        {menuItems.map((item) => (
          <Link
            key={item.id}
            to={item.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeItem === item.id
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

// 音频播放器组件
function AudioPlayer({ url, duration }: { url?: string; duration?: number }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (url) {
      const audioEl = new Audio(url);
      audioEl.addEventListener('timeupdate', () => setCurrentTime(audioEl.currentTime));
      audioEl.addEventListener('ended', () => setIsPlaying(false));
      setAudio(audioEl);
      return () => {
        audioEl.pause();
        audioEl.remove();
      };
    }
  }, [url]);

  const togglePlay = () => {
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!url) {
    return (
      <span className="text-sm text-gray-400 flex items-center gap-1">
        <Mic className="w-4 h-4" />
        无音频
      </span>
    );
  }

  return (
    <div className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2">
      <button
        onClick={togglePlay}
        className="w-8 h-8 rounded-full bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center transition-colors"
      >
        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>
      <div className="flex-1">
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-500 transition-all"
            style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
          />
        </div>
      </div>
      <span className="text-xs text-gray-500 font-mono">
        {formatTime(currentTime)} / {formatTime(duration || 0)}
      </span>
      <a
        href={url}
        download
        className="text-xs text-blue-600 hover:text-blue-700 underline"
      >
        下载
      </a>
    </div>
  );
}

// 回答卡片组件
function AnswerCard({ 
  answer, 
  isExpanded, 
  onToggle,
  onAddTag,
  onAddComment 
}: { 
  answer: AnswerItem; 
  isExpanded: boolean;
  onToggle: () => void;
  onAddTag: (tag: string) => void;
  onAddComment: (comment: string) => void;
}) {
  const [showTagInput, setShowTagInput] = useState(false);
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [newComment, setNewComment] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  const handleAddTag = () => {
    if (newTag.trim()) {
      setTags([...tags, newTag.trim()]);
      onAddTag(newTag.trim());
      setNewTag('');
      setShowTagInput(false);
    }
  };

  const handleAddComment = () => {
    if (newComment.trim()) {
      onAddComment(newComment.trim());
      setNewComment('');
      setShowCommentInput(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* 头部信息 */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                {answer.sessionId.slice(0, 12)}...
              </span>
              <span className="text-xs text-gray-400">
                {new Date(answer.timestamp).toLocaleString('zh-CN')}
              </span>
            </div>
            <h3 className="text-sm font-medium text-gray-900">
              {answer.storyTitle}
              <span className="mx-2 text-gray-300">·</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                answer.type === 'main' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'bg-purple-100 text-purple-700'
              }`}>
                {answer.type === 'main' 
                  ? `第${answer.round}轮主线` 
                  : `第${answer.round}轮自评${answer.questionIndex ? ` · 问题${answer.questionIndex}` : ''}`
                }
              </span>
              {answer.dimension && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                  {answer.dimension}
                </span>
              )}
            </h3>
          </div>
          <button
            onClick={onToggle}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
          </button>
        </div>
        
        {/* 问题文本 */}
        <p className="text-sm text-gray-700 mt-2 font-medium">{answer.question}</p>
      </div>

      {/* 展开内容 */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* 音频播放器 */}
          <AudioPlayer url={answer.audioUrl} duration={answer.audioDuration} />

          {/* 转录文本 */}
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-600">转录文本</span>
            </div>
            <p className="text-sm text-gray-800 leading-relaxed">{answer.answer}</p>
          </div>

          {/* 元数据标签 */}
          {answer.thinkingProcess && (
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                <Clock className="w-3 h-3" />
                思考时长: {answer.thinkingProcess.responseTime}秒
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 rounded text-xs">
                <CheckCircle2 className="w-3 h-3" />
                信心度: {(answer.thinkingProcess.confidenceLevel * 100).toFixed(0)}%
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-700 rounded text-xs">
                停顿: {answer.thinkingProcess.pauseCount}次
              </span>
            </div>
          )}

          {/* 自定义标签 */}
          <div className="flex flex-wrap items-center gap-2">
            {tags.map((tag, idx) => (
              <span 
                key={idx}
                className="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
              >
                <Tag className="w-3 h-3 mr-1" />
                {tag}
              </span>
            ))}
            {showTagInput ? (
              <div className="flex items-center gap-1">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="输入标签"
                  className="w-24 h-7 text-xs"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                />
                <button onClick={handleAddTag} className="text-green-600 hover:text-green-700">
                  <CheckCircle2 className="w-4 h-4" />
                </button>
                <button onClick={() => setShowTagInput(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowTagInput(true)}
                className="inline-flex items-center px-2 py-1 text-xs text-gray-500 hover:text-gray-700 border border-dashed border-gray-300 rounded hover:border-gray-400 transition-colors"
              >
                <Tag className="w-3 h-3 mr-1" />
                添加标签
              </button>
            )}
          </div>

          {/* 评注 */}
          <div className="border-t border-gray-100 pt-3">
            {showCommentInput ? (
              <div className="space-y-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="添加评注..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={2}
                />
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => setShowCommentInput(false)}>
                    取消
                  </Button>
                  <Button size="sm" onClick={handleAddComment}>
                    保存评注
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowCommentInput(true)}
                className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
              >
                <MessageSquare className="w-4 h-4 mr-1" />
                添加评注
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// 主页面组件
export default function AnswerDetailsPage() {
  const [answers, setAnswers] = useState<AnswerItem[]>([]);
  const [filteredAnswers, setFilteredAnswers] = useState<AnswerItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // 筛选状态
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStory, setSelectedStory] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedRounds, setSelectedRounds] = useState<number[]>([]);
  const [hasAudioOnly, setHasAudioOnly] = useState(false);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [showFilters, setShowFilters] = useState(false);
  
  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  
  // 展开状态
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // 加载数据
  useEffect(() => {
    const loadData = () => {
      const sessions = JSON.parse(localStorage.getItem('completedSessions') || '[]');
      const allAnswers: AnswerItem[] = [];

      sessions.forEach((session: any) => {
        // 主线回答
        if (session.answers) {
          session.answers.forEach((ans: any, idx: number) => {
            allAnswers.push({
              id: `${session.sessionId}_main_${idx}`,
              sessionId: session.sessionId,
              storyId: session.storyId,
              storyTitle: session.storyTitle,
              round: ans.round,
              type: 'main',
              question: ans.question,
              answer: ans.answer,
              timestamp: ans.timestamp,
              thinkingProcess: ans.thinkingProcess,
            });
          });
        }

        // 自评回答
        if (session.answers) {
          session.answers.forEach((ans: any, ansIdx: number) => {
            if (ans.selfAssessment?.answers) {
              ans.selfAssessment.answers.forEach((selfAns: any, selfIdx: number) => {
                allAnswers.push({
                  id: `${session.sessionId}_self_${ansIdx}_${selfIdx}`,
                  sessionId: session.sessionId,
                  storyId: session.storyId,
                  storyTitle: session.storyTitle,
                  round: ans.round,
                  type: 'selfAssessment',
                  questionIndex: selfIdx + 1,
                  question: selfAns.questionText,
                  answer: selfAns.answerText,
                  audioUrl: selfAns.audioRecording?.url,
                  audioDuration: selfAns.audioRecording?.duration,
                  timestamp: selfAns.timestamp,
                  dimension: selfAns.questionId.includes('confidence') ? '元认知' :
                            selfAns.questionId.includes('basis') ? '证据评估' :
                            selfAns.questionId.includes('perspective') ? '多元视角' :
                            selfAns.questionId.includes('improvement') ? '思维发展' : '其他',
                });
              });
            }
          });
        }
      });

      // 按时间倒序
      allAnswers.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      setAnswers(allAnswers);
      setFilteredAnswers(allAnswers);
      setLoading(false);
    };

    loadData();
  }, []);

  // 筛选逻辑
  useEffect(() => {
    let result = answers;

    // 搜索筛选
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(a => 
        a.question.toLowerCase().includes(query) ||
        a.answer.toLowerCase().includes(query) ||
        a.sessionId.toLowerCase().includes(query) ||
        a.storyTitle.toLowerCase().includes(query)
      );
    }

    // 故事筛选
    if (selectedStory !== 'all') {
      result = result.filter(a => a.storyId === selectedStory);
    }

    // 类型筛选
    if (selectedType !== 'all') {
      result = result.filter(a => a.type === selectedType);
    }

    // 轮次筛选
    if (selectedRounds.length > 0) {
      result = result.filter(a => selectedRounds.includes(a.round));
    }

    // 音频筛选
    if (hasAudioOnly) {
      result = result.filter(a => a.audioUrl);
    }

    // 日期筛选
    if (dateRange.start) {
      result = result.filter(a => new Date(a.timestamp) >= new Date(dateRange.start));
    }
    if (dateRange.end) {
      result = result.filter(a => new Date(a.timestamp) <= new Date(dateRange.end));
    }

    setFilteredAnswers(result);
    setCurrentPage(1);
  }, [answers, searchQuery, selectedStory, selectedType, selectedRounds, hasAudioOnly, dateRange]);

  // 分页
  const totalPages = Math.ceil(filteredAnswers.length / pageSize);
  const paginatedAnswers = filteredAnswers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleExpanded = (id: string) => {
    const newSet = new Set(expandedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setExpandedIds(newSet);
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(filteredAnswers, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `answers_export_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <SidebarMenu activeItem="answers" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-gray-500">加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <SidebarMenu activeItem="answers" />
      
      <div className="flex-1 flex flex-col">
        {/* 顶部导航 */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Link to="/" className="hover:text-blue-600 flex items-center gap-1">
                <Home className="w-4 h-4" />
                首页
              </Link>
              <span>/</span>
              <Link to="/dashboard" className="hover:text-blue-600">数据管理</Link>
              <span>/</span>
              <span className="text-gray-900 font-medium">回答详情</span>
            </div>
            <Button onClick={handleExport} className="gap-2">
              <Download className="w-4 h-4" />
              导出筛选结果
            </Button>
          </div>
          
          {/* 导航标签 */}
          <div className="flex items-center gap-2 mt-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 rounded-lg text-sm font-medium transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              会话概览
            </Link>
            <Link
              to="/dashboard/answers"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"
            >
              <FileText className="w-4 h-4" />
              回答详情
            </Link>
          </div>
        </header>

        {/* 主内容区 */}
        <main className="flex-1 p-6 overflow-auto">
          {/* 搜索和筛选栏 */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索问题、回答内容、会话ID..."
                  className="pl-10"
                />
              </div>
              <Button 
                variant="outline" 
                onClick={() => setShowFilters(!showFilters)}
                className="gap-2"
              >
                <Filter className="w-4 h-4" />
                筛选条件
                {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </div>

            {/* 展开筛选条件 */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-4 gap-4">
                {/* 故事筛选 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">故事</label>
                  <select
                    value={selectedStory}
                    onChange={(e) => setSelectedStory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">全部故事</option>
                    {stories.map(story => (
                      <option key={story.id} value={story.id}>{story.title}</option>
                    ))}
                  </select>
                </div>

                {/* 类型筛选 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">回答类型</label>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">全部类型</option>
                    <option value="main">主线回答</option>
                    <option value="selfAssessment">自评回答</option>
                  </select>
                </div>

                {/* 轮次筛选 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">轮次</label>
                  <div className="flex gap-2">
                    {[0, 1, 2, 3, 4, 5].map(round => (
                      <button
                        key={round}
                        onClick={() => {
                          if (selectedRounds.includes(round)) {
                            setSelectedRounds(selectedRounds.filter(r => r !== round));
                          } else {
                            setSelectedRounds([...selectedRounds, round]);
                          }
                        }}
                        className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                          selectedRounds.includes(round)
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {round === 0 ? '初' : round}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 日期范围 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">日期范围</label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                      className="text-sm"
                    />
                    <span className="text-gray-400">-</span>
                    <Input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 筛选标签 */}
            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={hasAudioOnly}
                    onChange={(e) => setHasAudioOnly(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  仅显示有音频的回答
                </label>
              </div>
              <div className="text-sm text-gray-500">
                共 <span className="font-medium text-gray-900">{filteredAnswers.length}</span> 条回答
                {filteredAnswers.length !== answers.length && (
                  <span className="text-gray-400">（筛选自 {answers.length} 条）</span>
                )}
              </div>
            </div>
          </div>

          {/* 回答列表 */}
          <div className="space-y-4">
            {paginatedAnswers.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
                <FileAudio className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">暂无符合筛选条件的回答</p>
              </div>
            ) : (
              paginatedAnswers.map(answer => (
                <AnswerCard
                  key={answer.id}
                  answer={answer}
                  isExpanded={expandedIds.has(answer.id)}
                  onToggle={() => toggleExpanded(answer.id)}
                  onAddTag={(tag) => console.log('Add tag:', tag, 'to', answer.id)}
                  onAddComment={(comment) => console.log('Add comment:', comment, 'to', answer.id)}
                />
              ))
            )}
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm text-gray-500">
                第 {currentPage} / {totalPages} 页
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  上一页
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  下一页
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
