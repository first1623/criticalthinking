const cloud = require('@cloudbase/node-sdk');

const app = cloud.init({
  env: cloud.SYMBOL_CURRENT_ENV,
});

const db = app.database();

exports.main = async (event, context) => {
  try {
    const { userId, storyId, storyTitle, userProfile, metadata } = event;
    
    if (!userId || !storyId) {
      return {
        success: false,
        message: '缺少必要参数',
      };
    }

    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const sessionData = {
      sessionId,
      userId,
      storyId,
      storyTitle: storyTitle || '',
      startTime: new Date(),
      status: 'in_progress',
      currentRound: 0,
      totalRounds: 5,
      userProfile: userProfile || {},
      metadata: metadata || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 插入数据库
    const result = await db.collection('critical_sessions').add(sessionData);

    return {
      success: true,
      data: {
        sessionId,
        sessionData: {
          ...sessionData,
          _id: result.id,
        },
      },
      message: '会话创建成功',
    };
  } catch (error) {
    console.error('创建会话失败:', error);
    return {
      success: false,
      message: `创建会话失败: ${error.message}`,
      error,
    };
  }
};