const cloud = require('@cloudbase/node-sdk');

const app = cloud.init({
  env: cloud.SYMBOL_CURRENT_ENV,
});

const db = app.database();

exports.main = async (event, context) => {
  try {
    const {
      targetType,
      targetId,
      sessionId,
      content,
      tags = [],
      mentions = [],
      isFlagged = false,
    } = event;

    if (!targetType || !targetId || !content) {
      return {
        success: false,
        message: '缺少必要参数',
      };
    }

    const annotationId = `annotation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const annotationData = {
      annotationId,
      targetType,
      targetId,
      sessionId: sessionId || '',
      content,
      tags,
      mentions,
      isFlagged,
      timestamp: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 插入数据库
    const result = await db.collection('critical_annotations').add(annotationData);

    return {
      success: true,
      data: {
        annotationId,
        annotationData: {
          ...annotationData,
          _id: result.id,
        },
      },
      message: '评注添加成功',
    };
  } catch (error) {
    console.error('添加评注失败:', error);
    return {
      success: false,
      message: `添加评注失败: ${error.message}`,
      error,
    };
  }
};