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
      question,
      clue,
      answer,
      answerType = 'text',
      audioUrl,
      audioDuration,
      audioSize,
      thinkingProcess = {},
      position,
      confidenceLevel,
    } = event;

    if (!sessionId || !storyId || round === undefined || !answer) {
      return {
        success: false,
        message: '缺少必要参数',
      };
    }

    const answerId = `answer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const answerData = {
      answerId,
      sessionId,
      storyId,
      round: Number(round),
      question: question || '',
      clue: clue || '',
      answer,
      answerType,
      audioUrl: audioUrl || '',
      audioDuration: audioDuration || 0,
      audioSize: audioSize || 0,
      thinkingProcess: {
        startTime: thinkingProcess.startTime || new Date(),
        responseTime: thinkingProcess.responseTime || 0,
        revisions: thinkingProcess.revisions || [],
        confidenceLevel: confidenceLevel || thinkingProcess.confidenceLevel || 0,
        guidanceChecked: thinkingProcess.guidanceChecked || [],
        pauseCount: thinkingProcess.pauseCount || 0,
        inputEventsCount: thinkingProcess.inputEventsCount || 0,
      },
      position: position || '',
      timestamp: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 插入数据库
    const result = await db.collection('critical_answers').add(answerData);

    // 更新会话的当前轮次
    await db.collection('critical_sessions').where({
      sessionId,
    }).update({
      currentRound: round + 1,
      updatedAt: new Date(),
    });

    return {
      success: true,
      data: {
        answerId,
        answerData: {
          ...answerData,
          _id: result.id,
        },
      },
      message: '回答保存成功',
    };
  } catch (error) {
    console.error('保存回答失败:', error);
    return {
      success: false,
      message: `保存回答失败: ${error.message}`,
      error,
    };
  }
};