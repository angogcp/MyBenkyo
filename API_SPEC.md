# API_SPEC.md

## 1. 说明
本文件定义“通勤听学助手”MVP 阶段的 API 规格草案，面向前后端联调与开发拆解。

建议风格：
- REST API
- JSON 请求与响应
- 后端统一返回结构
- 后台任务型接口允许异步返回

---

## 2. 通用约定

## 2.1 Base URL
```txt
/api
```

## 2.2 通用响应格式

### 成功
```json
{
  "success": true,
  "data": {},
  "message": ""
}
```

### 失败
```json
{
  "success": false,
  "error": {
    "code": "VIDEO_NOT_FOUND",
    "message": "Video not found"
  }
}
```

## 2.3 分页参数
列表接口建议支持：
- `page`
- `pageSize`
- `sortBy`
- `sortOrder`

---

## 3. Channel APIs

## 3.1 获取频道列表
### `GET /api/channels`

### Query 参数
- `isActive`
- `priorityTier`
- `primaryTopic`
- `keyword`

### Response
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "灵姐说AI | Ling Talk AI",
        "youtubeUrl": "https://www.youtube.com/@aihublab",
        "primaryTopic": "AI",
        "priorityTier": "S",
        "isActive": true,
        "lastFetchedAt": "2026-03-16T08:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 11
    }
  }
}
```

## 3.2 创建频道
### `POST /api/channels`

### Request Body
```json
{
  "name": "技术爬爬虾 TechShrimp",
  "youtubeUrl": "https://www.youtube.com/@tech-shrimp",
  "primaryTopic": "Tech",
  "secondaryTopics": ["AI", "Tools"],
  "priorityTier": "S",
  "audioFriendlinessDefault": "high",
  "downloadModeDefault": "auto_high_score"
}
```

### Response
返回新建频道对象。

## 3.3 更新频道
### `PATCH /api/channels/:id`

支持更新：
- `name`
- `youtubeUrl`
- `primaryTopic`
- `secondaryTopics`
- `priorityTier`
- `audioFriendlinessDefault`
- `downloadModeDefault`
- `isActive`
- `notes`

## 3.4 删除频道
### `DELETE /api/channels/:id`

建议行为：
- 软删除或设置 `isActive = false`
- MVP 阶段优先采用停用，不建议物理删除历史数据

---

## 4. Video APIs

## 4.1 获取视频列表
### `GET /api/videos`

### Query 参数
- `status`
- `recommendationLevel`
- `channelId`
- `primaryTopic`
- `isFavorited`
- `isIgnored`
- `audioSuitable`
- `publishedAfter`
- `publishedBefore`
- `keyword`

### Response
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "title": "最新 AI Agent 趋势深度解析",
        "channelName": "灵姐说AI | Ling Talk AI",
        "publishedAt": "2026-03-15T10:00:00Z",
        "durationSeconds": 1800,
        "score": 91,
        "recommendationLevel": "must_listen",
        "audioSuitable": true,
        "status": "uploaded"
      }
    ]
  }
}
```

## 4.2 获取视频详情
### `GET /api/videos/:id`

### Response 字段建议
- 基础信息
- 分析结果
- 风险标签
- 音频文件信息
- Drive 链接
- 所属列表信息

## 4.3 手动触发分析
### `POST /api/videos/:id/analyze`

### 用途
- 视频首次分析失败后重跑
- 调整规则后重新分析

### Response
```json
{
  "success": true,
  "data": {
    "jobId": "uuid",
    "status": "running"
  }
}
```

## 4.4 批量触发分析
### `POST /api/videos/batch-analyze`

### Request Body
```json
{
  "videoIds": ["uuid1", "uuid2", "uuid3"]
}
```

## 4.5 手动下载音频
### `POST /api/videos/:id/download`

### 逻辑
- 若未分析，可先补分析
- 若已存在音频文件，返回已有记录
- 若正在下载，返回当前任务状态

## 4.6 忽略视频
### `POST /api/videos/:id/ignore`

### Request Body
```json
{
  "reason": "duplicate_topic"
}
```

## 4.7 收藏视频
### `POST /api/videos/:id/favorite`

### Request Body
```json
{
  "isFavorited": true
}
```

## 4.8 加入今日队列
### `POST /api/videos/:id/add-to-queue`

### Request Body
```json
{
  "queueType": "today"
}
```

---

## 5. Dashboard APIs

## 5.1 首页摘要
### `GET /api/dashboard/summary`

### 返回建议
```json
{
  "success": true,
  "data": {
    "todayRecommendedCount": 5,
    "newVideoCount": 12,
    "downloadPendingCount": 3,
    "uploadedCount": 8,
    "todayListeningMinutes": 146
  }
}
```

## 5.2 今日推荐
### `GET /api/dashboard/today-recommendations`

### 返回内容
- 视频列表
- 推荐理由
- 总时长
- 是否已下载
- 是否已上传

---

## 6. Audio File APIs

## 6.1 获取音频文件列表
### `GET /api/audio-files`

### Query 参数
- `uploadStatus`
- `channelId`
- `primaryTopic`
- `createdAfter`
- `createdBefore`

## 6.2 获取音频文件详情
### `GET /api/audio-files/:id`

## 6.3 重新上传到 Drive
### `POST /api/audio-files/:id/reupload`

### 适用场景
- 上传失败
- Drive 路径调整
- 文件链接失效后重试

---

## 7. Queue APIs

## 7.1 获取待听列表
### `GET /api/queues/:queueType/items`

### 支持的 queueType
- `today`
- `this_week`
- `saved`
- `downloaded_unplayed`

## 7.2 更新队列排序
### `PATCH /api/queues/:queueType/reorder`

### Request Body
```json
{
  "items": [
    { "id": "queueItem1", "sortOrder": 1 },
    { "id": "queueItem2", "sortOrder": 2 }
  ]
}
```

## 7.3 标记已听完
### `POST /api/queues/items/:id/complete`

---

## 8. Settings APIs

## 8.1 获取系统设置
### `GET /api/settings`

### Response
```json
{
  "success": true,
  "data": {
    "commuteMinutesOneWay": 90,
    "interestWeights": {
      "AI": 1.0,
      "Tech": 0.9,
      "Psychology": 0.8,
      "Philosophy": 0.7
    },
    "autoDownloadThreshold": 85,
    "manualReviewThreshold": 70,
    "defaultDriveRootPath": "/Commute Learning",
    "dailyFetchTime": "07:30",
    "timezone": "Asia/Tokyo"
  }
}
```

## 8.2 更新系统设置
### `PATCH /api/settings`

### Request Body
```json
{
  "commuteMinutesOneWay": 95,
  "autoDownloadThreshold": 88,
  "dailyFetchTime": "07:00"
}
```

---

## 9. Job APIs

## 9.1 手动触发抓取
### `POST /api/jobs/fetch-updates`

### Request Body
```json
{
  "channelIds": ["uuid1", "uuid2"]
}
```

### 说明
- 未传 `channelIds` 时，默认抓取所有启用频道

## 9.2 手动重建推荐队列
### `POST /api/jobs/rebuild-queue`

## 9.3 获取任务日志
### `GET /api/jobs/logs`

### Query 参数
- `jobType`
- `status`
- `targetId`

---

## 10. Google Drive APIs

## 10.1 获取 Drive 连接状态
### `GET /api/integrations/google-drive/status`

## 10.2 更新默认上传目录
### `PATCH /api/integrations/google-drive/path`

### Request Body
```json
{
  "defaultDriveRootPath": "/Commute Learning"
}
```

---

## 11. 状态码建议

## 11.1 业务错误码
- `CHANNEL_ALREADY_EXISTS`
- `CHANNEL_NOT_FOUND`
- `VIDEO_NOT_FOUND`
- `VIDEO_ALREADY_DOWNLOADED`
- `ANALYSIS_JOB_RUNNING`
- `DOWNLOAD_JOB_RUNNING`
- `AUDIO_FILE_NOT_FOUND`
- `GOOGLE_DRIVE_NOT_CONNECTED`
- `INVALID_REQUEST`
- `INTERNAL_ERROR`

---

## 12. 前后端联调建议

## 12.1 列表页优先接口
先完成：
- `GET /api/channels`
- `GET /api/videos`
- `GET /api/dashboard/summary`
- `GET /api/audio-files`
- `GET /api/settings`

## 12.2 动作接口第二阶段完成
- `POST /api/videos/:id/analyze`
- `POST /api/videos/:id/download`
- `POST /api/videos/:id/ignore`
- `POST /api/videos/:id/favorite`
- `POST /api/jobs/fetch-updates`

---

## 13. MVP 最小接口集
如果要更快开工，第一阶段只做这些接口也可以：

### 基础 CRUD
- `GET /api/channels`
- `POST /api/channels`
- `PATCH /api/channels/:id`

### 内容查看
- `GET /api/videos`
- `GET /api/videos/:id`

### 核心动作
- `POST /api/jobs/fetch-updates`
- `POST /api/videos/:id/analyze`
- `POST /api/videos/:id/download`

### 文件查看
- `GET /api/audio-files`

### 设置
- `GET /api/settings`
- `PATCH /api/settings`

---

## 14. 后续扩展接口
后续可增加：
- transcript 生成接口
- 听后笔记接口
- 每日摘要接口
- 邮件 / Telegram / 微信通知接口

MVP 阶段不建议一开始全部接入，先保证主流程通。
