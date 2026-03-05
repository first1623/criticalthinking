一、需要增加的核心功能模块
1. 思维元数据采集模块（关键补充）
仅记录“回答内容”不足以分析思维过程，需要增加思维过程本身的元数据。

新增字段建议：

javascript
// 在每轮回答中增加
{
  round: 1,
  // ... 原有字段
  thinkingProcess: {
    startTime: "2024-01-15T10:02:15Z",  // 开始思考的时间
    responseTime: 45,  // 思考时长（秒）- 反映思维复杂度
    revisions: [  // 记录输入过程中的修改（体现思维调整）
      {
        timestamp: "2024-01-15T10:02:30Z",
        action: "delete",
        length: 10
      }
    ],
    confidenceLevel: 0.8,  // 用户自评信心度（0-1）
    uncertaintyMarkers: ["可能", "不确定", "需要更多信息"],  // 自动识别或手动标记
    pauseCount: 3  // 输入过程中的停顿次数
  }
}
2. 思维过程引导提示（增加交互深度）
在用户回答时提供实时的思维引导，帮助用户更清晰地表达思考过程。

新增UI组件：

text
【思考引导栏】（位于输入框右侧/上方）
□ 请说明您的判断依据
□ 您考虑了哪些证据？
□ 有无其他可能性？
□ 您有多大把握？（拖拽滑块选择：0-100%）
□ 这个结论的局限性是什么？

【实时提示】（当用户停顿超过10秒时弹出）
"您可以先简单列出您的思考要点..."
3. 思维痕迹记录器（新增功能）
记录用户在整个评估过程中的思维轨迹，便于后续分析思维演变。

javascript
// 新增数据结构
{
  thinkingTrajectory: [
    {
      timestamp: "2024-01-15T10:01:00Z",
      type: "initial_impression",
      content: "用户首次阅读后的初步想法（可通过鼠标悬停/关键词记录）"
    },
    {
      timestamp: "2024-01-15T10:01:30Z",
      type: "key_consideration",
      content: "用户关注的某个关键点"
    },
    {
      timestamp: "2024-01-15T10:02:00Z",
      type: "perspective_shift",
      content: "观点转变或考虑新角度"
    }
  ]
}
4. 元认知自评模块（新增页面/弹窗）
在每轮回答后或整体完成后，增加简短的元认知自评。

设计建议：

text
【第X轮思考后自评】（简洁弹窗，2-3个问题）
1. 您对这个回答的满意程度？
   ○ 非常满意 ○ 基本满意 ○ 不确定 ○ 不满意

2. 您在回答时主要依据什么？（多选）
   □ 故事中给出的线索
   □ 个人经验/知识
   □ 逻辑推理
   □ 直觉
   □ 其他：______

3. 您觉得这个回答最薄弱的地方是？
   ○ 证据不足 ○ 逻辑不严密 ○ 考虑不全面 ○ 没有明显问题
5. 研究者干预面板（后端管理功能）
为研究者提供实时监控和干预能力，便于实验控制。

javascript
// 管理端功能
{
  researcherControls: {
    canPause: true,  // 暂停用户当前进度
    canInjectPrompt: true,  // 插入研究者自定义问题
    canMarkEvent: true,  // 标记重要时刻
    realtimeTranscript: true,  // 实时查看用户输入
    interventionLog: [  // 记录研究者干预
      {
        timestamp: "2024-01-15T10:05:00Z",
        type: "added_prompt",
        content: "请详细说明您为什么这么认为？"
      }
    ]
  }
}
二、需要补充的数据字段
1. 用户特征字段（用于群体分析）
javascript
// 在userResponseData顶层增加
{
  // ... 原有字段
  userProfile: {
    demographic: {  // 人口学信息（可选）
      age: "25-34",
      education: "本科",
      major: "经济学",
      thinkingTraining: "有/无"  // 是否接受过审辩思维训练
    },
    deviceInfo: {  // 设备信息（用于控制变量）
      device: "desktop/mobile",
      browser: "Chrome",
      screenSize: "1920x1080"
    },
    sessionContext: {  // 会话上下文
      previousSessions: ["session_123", "session_124"],  // 历史参与记录
      interruptionCount: 2,  // 中断次数（如退出再进入）
      totalActiveTime: 750  // 总活跃时长（秒）
    }
  }
}
2. 故事元数据字段（用于故事间比较）
javascript
// 在stories中增加
{
  id: "story_001",
  // ... 原有字段
  metadata: {
    cognitiveDimensions: ["证据评估", "逻辑推理", "多元视角"],  // 主要考察维度
    clueTypes: [  // 每轮线索类型
      { round: 1, type: "new_evidence" },
      { round: 2, type: "counter_argument" },
      { round: 3, type: "expert_opinion" },
      { round: 4, type: "context_change" },
      { round: 5, type: "synthesis_required" }
    ],
    controversyLevel: 0.7,  // 争议程度（0-1）
    domain: "商业伦理",  // 领域分类
    source: "改编自真实案例/虚构"  // 故事来源
  }
}
3. 回答质量自评字段（用户对自己的评估）
javascript
// 在每轮回答中增加
{
  round: 1,
  // ... 原有字段
  selfAssessment: {
    clarity: 4,  // 清晰度（1-5）
    depth: 3,    // 深度（1-5）
    confidence: 80,  // 信心度（0-100）
    doubtAreas: ["证据力度", "逻辑一致性"],  // 自认为薄弱处
    wouldChange: "如果再有时间，我会..."  // 反思改进点
  }
}
4. 交互行为字段（用于分析思维习惯）
javascript
// 在thinkingProcess中增加
{
  interactionPatterns: {
    scrollEvents: [  // 滚动行为（反映信息回顾）
      { timestamp: "10:02:20", target: "background" },
      { timestamp: "10:02:35", target: "previous_answer" }
    ],
    focusEvents: [  // 焦点切换
      { timestamp: "10:02:10", from: "input", to: "clue" },
      { timestamp: "10:02:50", from: "clue", to: "input" }
    ],
    externalActions: [  // 外部行为
      { timestamp: "10:03:00", type: "copy_paste", length: 20 },
      { timestamp: "10:03:30", type: "search_online" }  // 如果检测到切屏
    ],
    emotionalMarkers: {  // 情绪标记（如果接入表情识别）
      confusion: 0.3,
      confidence: 0.6,
      interest: 0.8
    }
  }
}
三、需要增加的页面/功能模块
1. 研究者后台管理页面
text
【仪表盘】
├── 实时监控
│   ├── 当前活跃会话数
│   ├── 平均完成时间
│   └── 异常会话提醒
├── 数据管理
│   ├── 会话列表（可筛选、导出）
│   ├── 批量分析触发
│   └── 数据质量检查
├── 故事配置
│   ├── 新增/编辑故事
│   ├── 线索逻辑测试
│   └── 维度标签配置
└── 分析报告
    ├── 群体分析
    ├── 个体对比
    └── 维度分布
2. 数据质量检查页面
text
【数据质量仪表板】
- 完整度指标：完成率、中断率
- 深度指标：平均回答字数、思考时长
- 异常检测：回答重复、模式化回答、超短回答
- 质量标记：可人工标记无效数据
3. 用户反馈收集页面
text
【评估体验反馈】（可选，不影响核心数据）
- 界面易用性评分
- 故事趣味性评分
- 问题清晰度评分
- 开放性建议输入框
- 是否愿意再次参与
四、API接口补充设计
javascript
// 1. 实时数据流接口
WebSocket: /ws/sessions/{sessionId}
功能：实时传输用户输入过程（每5秒或每次修改）

// 2. 思维过程分析接口
POST /api/analyze/thinking-process
功能：实时分析思维模式（可选）
{
  sessionId: "session_123",
  currentRound: 2,
  response: "用户最新回答",
  return: {
    thinkingPatterns: ["因果推理", "反方考虑"],
    missingDimensions: ["证据评估"],
    suggestedPrompts: ["您是否考虑过..."]
  }
}

// 3. 数据导出接口
GET /api/export
参数：format=csv/json, dimensions=all/selected
功能：导出标准化数据供统计分析软件使用
五、数据库表结构补充
sql
-- 新增：思维过程明细表
CREATE TABLE thinking_process_detail (
    id INT PRIMARY KEY AUTO_INCREMENT,
    session_id VARCHAR(50),
    round_number INT,
    thinking_start_time DATETIME,
    response_time_seconds INT,
    pause_count INT,
    revision_count INT,
    confidence_level DECIMAL(3,2),
    uncertainty_keywords TEXT,
    interaction_log JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES assessment_sessions(session_id)
);

-- 新增：用户特征表
CREATE TABLE user_profiles (
    user_id VARCHAR(50) PRIMARY KEY,
    age_range VARCHAR(20),
    education_level VARCHAR(50),
    major_field VARCHAR(100),
    thinking_training BOOLEAN,
    device_type VARCHAR(20),
    browser_info VARCHAR(100),
    total_sessions INT,
    last_active DATETIME
);

-- 新增：故事元数据表
CREATE TABLE story_metadata (
    story_id VARCHAR(50) PRIMARY KEY,
    cognitive_dimensions JSON,
    clue_types JSON,
    controversy_level DECIMAL(3,2),
    domain VARCHAR(50),
    story_source VARCHAR(100),
    total_completions INT,
    avg_completion_time INT
);