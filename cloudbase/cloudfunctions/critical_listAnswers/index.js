const cloud = require('@cloudbase/node-sdk');

const app = cloud.init({
  env: cloud.SYMBOL_CURRENT_ENV,
});

const db = app.database();

exports.main = async (event, context) => {
  try {
    const { 
      sessionId, 
      storyId, 
      round, 
      page = 1, 
      pageSize = 20,
      startTime,
      endTime,
    } = event;

    const query = {};

    if (sessionId) {
      query.sessionId = sessionId;
    }

    if (storyId) {
      query.storyId = storyId;
    }

    if (round !== undefined) {
      query.round = Number(round);
    }

    if (startTime && endTime) {
      query.timestamp = db.command.and(
        db.command.gte(new Date(startTime)),
        db.command.lte(new Date(endTime))
      );
    }

    const offset = (page - 1) * pageSize;

    // 查询总数
    const countResult = await db.collection('critical_answers')
      .where(query)
      .count();

    // 查询数据
    const answersResult = await db.collection('critical_answers')
      .where(query)
      .orderBy('timestamp', 'desc')
      .skip(offset)
      .limit(pageSize)
      .get();

    return {
      success: true,
      data: {
        list: answersResult.data,
        pagination: {
          page,
          pageSize,
          total: countResult.total,
          totalPages: Math.ceil(countResult.total / pageSize),
        },
      },
      message: '获取回答列表成功',
    };
  } catch (error) {
    console.error('获取回答列表失败:', error);
    return {
      success: false,
      message: `获取回答列表失败: ${error.message}`,
      error,
    };
  }
};