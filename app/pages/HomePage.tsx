import { Link } from 'react-router';
import { stories } from '../data/stories';
import { Clock, TrendingUp, BookOpen, BarChart3 } from 'lucide-react';

export default function HomePage() {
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
                <Link
                  to={`/story/${story.id}`}
                  className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 text-center"
                >
                  开始评估
                </Link>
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
    </div>
  );
}