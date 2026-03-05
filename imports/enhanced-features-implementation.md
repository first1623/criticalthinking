# 审辩性思维评估系统 - 功能增强实现说明

## 已实现的核心功能

### 1. 用户特征收集模块 (UserProfileDialog.tsx)
**功能描述：**
- 在用户开始评估前，收集基本的人口学和背景信息
- 自动检测设备信息（设备类型、浏览器、屏幕尺寸）

**收集的数据字段：**
```typescript
{
  demographic: {
    ageRange: string;        // 年龄段
    education: string;       // 教育程度
    major: string;           // 专业领域（选填）
    thinkingTraining: string; // 是否接受过思维训练
  },
  deviceInfo: {
    device: string;          // desktop/mobile
    browser: string;         // Chrome/Safari/Firefox等
    screenSize: string;      // 屏幕分辨率
  }
}
```

### 2. 思维引导组件 (ThinkingGuidance.tsx)
**功能描述：**
- 实时提供思维引导提示
- 收集信心度评估（0-100%滑块）
- 引导用户反思思考过程

**交互功能：**
- 4个引导性检查项（证据、判断依据、替代可能性、局限性）
- 信心度滑块（0-100%）
- 空闲10秒后显示提示

**收集的数据字段：**
```typescript
{
  confidenceLevel: number;    // 0-1，信心度
  guidanceChecked: string[];  // 用户勾选的引导项
}
```

### 3. 元认知自评模块 (MetacognitiveAssessment.tsx)
**功能描述：**
- 每轮回答提交后弹出自评问卷
- 简短4个问题，耗时约1分钟

**收集的数据字段：**
```typescript
{
  satisfaction: string;         // 满意程度
  basisUsed: string[];          // 主要依据（可多选）
  weaknessPerceived: string;    // 自认为的薄弱处
  improvementThoughts?: string; // 改进想法（选填）
}
```

### 4. 思维过程元数据追踪
**功能描述：**
在 StoryDetailPage 中自动追踪以下指标：

**追踪的数据字段：**
```typescript
{
  startTime: string;           // 开始思考时间
  responseTime: number;        // 思考时长（秒）
  revisions: [{                // 输入修改记录
    timestamp: string;
    action: 'add' | 'delete';
    length: number;
  }];
  confidenceLevel: number;     // 信心度
  guidanceChecked: string[];   // 勾选的引导项
  pauseCount: number;          // 停顿次数（>2秒间隔）
  inputEventsCount: number;    // 总输入事件数
}
```

### 5. 数据仪表板 (DataDashboard.tsx)
**功能描述：**
- 查看所有已完成的评估会话
- 统计摘要（总会话数、总回答数、平均完成时间）
- 会话详情查看
- 单个会话下载
- 批量数据下载
- 会话删除管理

**统计指标：**
- 总用时
- 平均信心度
- 总字数/平均字数
- 完成时间

## 完整数据结构示例

```json
{
  "sessionId": "session_1709550135000_abc123",
  "storyId": "story_001",
  "storyTitle": "新药审批的伦理困境",
  "startTime": "2024-03-04T10:00:00.000Z",
  "endTime": "2024-03-04T10:25:00.000Z",
  "userProfile": {
    "demographic": {
      "ageRange": "25-34",
      "education": "本科",
      "major": "心理学",
      "thinkingTraining": "有一些了解"
    },
    "deviceInfo": {
      "device": "desktop",
      "browser": "Chrome",
      "screenSize": "1920x1080"
    }
  },
  "answers": [
    {
      "round": 0,
      "question": "您是否支持批准这款新药上市？请说明理由。",
      "answer": "我支持批准...（用户完整回答）",
      "timestamp": "2024-03-04T10:05:00.000Z",
      "thinkingProcess": {
        "startTime": "2024-03-04T10:02:00.000Z",
        "responseTime": 180,
        "revisions": [
          {
            "timestamp": "2024-03-04T10:03:30.000Z",
            "action": "delete",
            "length": 15
          }
        ],
        "confidenceLevel": 0.7,
        "guidanceChecked": ["evidence", "reasoning"],
        "pauseCount": 5,
        "inputEventsCount": 120
      },
      "metacognitiveAssessment": {
        "satisfaction": "基本满意",
        "basisUsed": ["clues", "logic", "experience"],
        "weaknessPerceived": "证据不足",
        "improvementThoughts": "如果有更多时间，我会查找更多统计数据"
      }
    },
    // ... 后续轮次
  ]
}
```

## 使用指南

### 用户流程
1. **进入首页** → 选择故事
2. **填写用户信息** → 提供基本背景（首次访问或新故事）
3. **阅读故事背景** → 开始思考
4. **输入回答** → 右侧查看思维引导
5. **调整信心度** → 使用滑块评估确定性
6. **提交回答** → 弹出元认知自评
7. **完成自评** → 进入下一轮
8. **完成全部轮次** → 下载数据
9. **访问数据仪表板** → 查看所有会话统计

### 研究者使用
1. **收集数据**：用户完成评估后下载JSON文件
2. **批量管理**：访问 `/dashboard` 查看所有会话
3. **数据导出**：下载单个会话或全部数据
4. **后续分析**：使用图尔敏模型等工具分析JSON数据

## 技术特性

### 本地存储策略
- `session_[storyId]`：当前进行中的会话
- `completedSessions`：所有已完成的会话数组
- 自动保存机制，防止意外刷新丢失数据

### 实时追踪机制
- 输入事件监听（onChange）
- 停顿检测（>2秒无输入）
- 修改追踪（文本长度变化）
- 空闲提示（10秒无输入）

### 响应式设计
- 桌面端：左右布局（内容 + 思维引导）
- 移动端：上下堆叠布局
- 所有对话框支持滚动和移动端适配

## 数据分析建议

### 思维复杂度指标
- `responseTime`：思考时长 → 反映问题复杂度
- `pauseCount`：停顿次数 → 反映思维深度
- `revisions.length`：修改次数 → 反映自我修正

### 信心度分析
- `confidenceLevel`：初始信心 → 与答案质量对比
- 跨轮次信心变化 → 反映信息整合能力

### 元认知能力
- `satisfaction` vs 实际表现 → 自我认知准确性
- `weaknessPerceived`：自我反思能力
- `basisUsed`：思维来源多样性

### 群体比较
- 按 `thinkingTraining` 分组 → 训练效果
- 按 `education` 分组 → 教育背景影响
- 按 `ageRange` 分组 → 年龄差异

## 未来扩展方向

### 已规划但未实现的功能
1. **交互行为追踪**：滚动事件、焦点变化、鼠标悬停
2. **研究者后台**：实时监控、干预功能、数据质量检查
3. **AI辅助分析**：自动识别思维模式、提供即时反馈
4. **多语言支持**：英文、繁体中文等

### 技术优化方向
1. **云端存储**：集成Supabase进行跨设备同步
2. **数据可视化**：添加图表展示思维轨迹
3. **导出格式**：支持CSV、Excel等格式
4. **性能优化**：大数据量下的渲染优化

## 常见问题

**Q: 数据存储在哪里？**
A: 当前版本使用浏览器 localStorage，数据仅存储在本地。建议定期下载备份。

**Q: 如何导出数据用于分析？**
A: 访问数据仪表板，点击"下载全部数据"获取JSON格式文件。可使用Python、R等工具解析。

**Q: 用户中断评估后如何恢复？**
A: 系统自动保存进度，用户重新访问相同故事链接即可继续。

**Q: 如何清除测试数据？**
A: 在数据仪表板中逐个删除会话，或在浏览器开发者工具中清除 localStorage。

## 更新日志

**v2.0 (2024-03-04)**
- ✅ 新增用户特征收集
- ✅ 新增思维引导组件
- ✅ 新增元认知自评
- ✅ 新增思维过程元数据追踪
- ✅ 新增数据仪表板
- ✅ 完善数据结构
- ✅ 优化用户交互流程

**v1.0 (初始版本)**
- 基础故事选择
- 多轮问答
- 简单数据收集
- 本地存储
