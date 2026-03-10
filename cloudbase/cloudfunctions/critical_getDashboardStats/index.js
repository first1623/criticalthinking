const cloud = require('@cloudbase/node-sdk');

const app = cloud.init({
  env: cloud.SYMBOL_CURRENT_ENV,
});

const db = app.database();

exports.main = async (event, context) => {
  try {
    const { startDate, endDate, storyId } = event;

    // 构建查询条件
    const sessionQuery = {};
    const answerQuery = {};
    const assessmentQuery = {};

    if (storyId) {
      sessionQuery.storyId = storyId;
      answerQuery.storyId = storyId;
      assessmentQuery.storyId = storyId;
    }

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      sessionQuery.startTime = db.command.and(
        db.command.gte(start),
        db.command.lte(end)
      );
      answerQuery.timestamp = db.command.and(
        db.command.gte(start),
        db.command.lte(end)
      );
      assessmentQuery.timestamp = db.command.and(
        db.command.gte(start),
        db.command.lte(end)
      );
    }

    // 并行查询统计
    const [
      sessionsResult,
      answersResult,
      assessmentsResult,
      storiesResult,
    ] = await Promise.all([
      db.collection('critical_sessions').where(sessionQuery).count(),
      db.collection('critical_answers').where(answerQuery).count(),
      db.collection('critical_self_assessments').where(assessmentQuery).count(),
      db.collection('critical_stories').where({ isActive: true }).get(),
    ]);

    // 计算完成率
    const completedSessionsResult = await db.collection('critical_sessions')
      .where({
        ...sessionQuery,
        status: 'completed',
      })
      .count();

    // 计算平均响应时间和信心度
    const answersAggregate = await db.collection('critical_answers')
      .where(answerQuery)
      .aggregate()
      .group({
        _id: null,
        avgResponseTime: $.avg('$thinkingProcess.responseTime'),
        avgConfidence: $.avg('$thinkingProcess.confidenceLevel'),
        totalAnswers: $.sum(1),
      })
      .end();

    const aggregateResult = answersAggregate.data[0] || {
      avgResponseTime: 0,
      avgConfidence: 0,
      totalAnswers: 0,
    };

    // 按维度统计自评
    const dimensionStats = {};
    const assessments = await db.collection('critical_self_assessments')
      .where(assessmentQuery)
      .get();

    assessments.data.forEach(assessment => {
      const dim = assessment.dimension;
      if (dim) {
        if (!dimensionStats[dim]) {
          dimensionStats[dim] = {
            count: 0,
            totalValue: 0,
          };
        }
        dimensionStats[dim].count++;
        dimensionStats[dim].totalValue += assessment.extractedValue || 0;
      }
    });

    // 计算维度平均值
    Object.keys(dimensionStats).forEach(dim => {
      dimensionStats[dim].avgValue = dimensionStats[dim].totalValue / dimensionStats[dim].count;
    });

    return {
      success: true,
      data: {
        summary: {
          totalSessions: sessionsResult.total,
          completedSessions: completedSessionsResult.total,
          completionRate: sessionsResult.total > 0 ? (completedSessionsResult.total / sessionsResult.total * 100).toFixed(2) : 0,
          totalAnswers: answersResult.total,
          totalAssessments: assessmentsResult.total,
          avgResponseTime: aggregateResult.avgResponseTime ? aggregateResult.avgResponseTime.toFixed(2) : 0,
          avgConfidence: aggregateResult.avgConfidence ? aggregateResult.avgConfidence.toFixed(2) : 0,
        },
        stories: storiesResult.data,
        dimensionStats,
        timestamp: new Date(),
      },
      message: '获取仪表盘统计成功',
    };
  } catch (error) {
    console.error('获取仪表盘统计失败:', error);
    return {
      success: false,
      message: `获取仪表盘统计失败: ${error.message}`,
      error,
    };
  }
};