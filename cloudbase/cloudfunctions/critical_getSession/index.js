const cloud = require('@cloudbase/node-sdk');

const app = cloud.init({
  env: cloud.SYMBOL_CURRENT_ENV,
});

const db = app.database();

exports.main = async (event, context) => {
  try {
    const { sessionId } = event;

    if (!sessionId) {
      return {
        success: false,
        message: '缺少会话ID',
      };
    }

    // 查询会话
    const sessionResult = await db.collection('critical_sessions')
      .where({
        sessionId,
      })
      .get();

    if (sessionResult.data.length === 0) {
      return {
        success: false,
        message: '会话不存在',
      };
    }

    const session = sessionResult.data[0];

    // 查询该会话的所有回答
    const answersResult = await db.collection('critical_answers')
      .where({
        sessionId,
      })
      .orderBy('round', 'asc')
      .get();

    // 查询该会话的所有自评
    const assessmentsResult = await db.collection('critical_self_assessments')
      .where({
        sessionId,
      })
      .orderBy('round', 'asc')
      .orderBy('questionIndex', 'asc')
      .get();

    return {
      success: true,
      data: {
        session,
        answers: answersResult.data,
        selfAssessments: assessmentsResult.data,
      },
      message: '获取会话成功',
    };
  } catch (error) {
    console.error('获取会话失败:', error);
    return {
      success: false,
      message: `获取会话失败: ${error.message}`,
      error,
    };
  }
};