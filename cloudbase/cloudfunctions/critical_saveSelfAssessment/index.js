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
      isFinal = false,
      questionId,
      questionText,
      dimension,
      questionType,
      questionIndex,
      answerText,
      audioUrl,
      audioDuration,
      audioSize,
      extractedValue,
    } = event;

    if (!sessionId || !storyId || round === undefined || !questionId || !answerText) {
      return {
        success: false,
        message: '缺少必要参数',
      };
    }

    const assessmentId = `assessment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const assessmentData = {
      assessmentId,
      sessionId,
      storyId,
      round: Number(round),
      isFinal,
      questionId,
      questionText: questionText || '',
      dimension: dimension || '',
      questionType: questionType || '',
      questionIndex: questionIndex || 0,
      answerText,
      audioUrl: audioUrl || '',
      audioDuration: audioDuration || 0,
      audioSize: audioSize || 0,
      extractedValue: extractedValue || 0,
      timestamp: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 插入数据库
    const result = await db.collection('critical_self_assessments').add(assessmentData);

    return {
      success: true,
      data: {
        assessmentId,
        assessmentData: {
          ...assessmentData,
          _id: result.id,
        },
      },
      message: '自评保存成功',
    };
  } catch (error) {
    console.error('保存自评失败:', error);
    return {
      success: false,
      message: `保存自评失败: ${error.message}`,
      error,
    };
  }
};