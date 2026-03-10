const cloud = require('@cloudbase/node-sdk');

const app = cloud.init({
  env: cloud.SYMBOL_CURRENT_ENV,
});

const db = app.database();

exports.main = async (event, context) => {
  try {
    const { sessionId, updates } = event;

    if (!sessionId || !updates) {
      return {
        success: false,
        message: '缺少必要参数',
      };
    }

    // 允许更新的字段
    const allowedUpdates = [
      'status',
      'currentRound',
      'endTime',
      'userProfile',
      'metadata',
    ];

    const filteredUpdates = {};
    Object.keys(updates).forEach(key => {
      if (allowedUpdates.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });

    filteredUpdates.updatedAt = new Date();

    // 更新会话
    const result = await db.collection('critical_sessions')
      .where({
        sessionId,
      })
      .update(filteredUpdates);

    if (result.updated === 0) {
      return {
        success: false,
        message: '会话不存在或未更新',
      };
    }

    // 获取更新后的会话
    const sessionResult = await db.collection('critical_sessions')
      .where({
        sessionId,
      })
      .get();

    return {
      success: true,
      data: {
        session: sessionResult.data[0],
        updatedFields: filteredUpdates,
      },
      message: '会话更新成功',
    };
  } catch (error) {
    console.error('更新会话失败:', error);
    return {
      success: false,
      message: `更新会话失败: ${error.message}`,
      error,
    };
  }
};