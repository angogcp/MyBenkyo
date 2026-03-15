# TECH_SPEC.md

## 1. 技术目标
构建一个可运行的 MVP，实现以下闭环：

1. 跟踪指定 YouTube 频道更新
2. 抓取视频元数据
3. 对视频进行评分与推荐
4. 将值得听的内容下载为 MP3
5. 上传到 Google Drive
6. 提供列表与状态管理

---

## 2. 推荐技术栈

### 前端
- Next.js
- TypeScript
- Tailwind CSS

### 后端 / API
- Next.js API Routes 或 NestJS
- Python Worker（适合下载、转码、分析任务）

### 数据库
- PostgreSQL
- ORM：Prisma

### 任务调度
- cron / node-cron / trigger.dev / GitHub Actions / 云函数定时器

### 对象 / 文件
- 本地临时存储或 S3 兼容存储作为中转
- Google Drive 作为最终分发层

### 第三方集成
- YouTube Data API（如适用）
- Google Drive API
- 音频下载/转码工具链（实现时需注意平台条款与合规边界）

---

## 3. 系统架构

### 模块划分
1. Channel Manager  
   管理频道信息、标签、优先级

2. Video Fetcher  
   定时抓取频道更新

3. Analysis Engine  
   对视频进行主题识别、音频友好度判断、分数生成

4. Download Worker  
   负责音频提取、MP3 生成、文件命名

5. Drive Sync Service  
   上传 MP3 至 Google Drive 并记录 URL

6. Playlist / Inbox Service  
   展示今日推荐、待听列表、文件状态

---

## 4. 核心数据表设计

### channels
- id
- name
- youtube_handle
- youtube_url
- primary_topic
- secondary_topics
- priority_tier
- audio_friendliness_default
- download_mode_default
- is_active
- created_at
- updated_at

### videos
- id
- channel_id
- youtube_video_id
- youtube_url
- title
- description
- published_at
- duration_seconds
- thumbnail_url
- detected_topics
- score
- score_level
- analysis_reason
- audio_suitable
- duplicate_group_key
- status
- created_at
- updated_at

### audio_files
- id
- video_id
- file_name
- local_path
- format
- file_size_bytes
- drive_folder_path
- drive_file_id
- drive_url
- upload_status
- created_at
- updated_at

### user_preferences
- id
- commute_minutes_one_way
- interest_weights_json
- auto_download_threshold
- preferred_duration_range_json
- skip_patterns_json
- created_at
- updated_at

### job_logs
- id
- job_type
- target_id
- status
- error_message
- started_at
- finished_at

---

## 5. 视频状态流转

建议状态：
- `new`
- `analyzed`
- `queued_for_download`
- `downloading`
- `downloaded`
- `uploading`
- `uploaded`
- `ignored`
- `failed`

---

## 6. API 草案

### Channel APIs
- `GET /api/channels`
- `POST /api/channels`
- `PATCH /api/channels/:id`
- `DELETE /api/channels/:id`

### Video APIs
- `GET /api/videos`
- `GET /api/videos/:id`
- `POST /api/videos/:id/analyze`
- `POST /api/videos/:id/download`
- `POST /api/videos/:id/ignore`
- `POST /api/videos/:id/favorite`

### File APIs
- `GET /api/audio-files`
- `GET /api/audio-files/:id`
- `POST /api/audio-files/:id/reupload`

### Settings APIs
- `GET /api/settings`
- `PATCH /api/settings`

### Job / Automation APIs
- `POST /api/jobs/fetch-updates`
- `POST /api/jobs/run-analysis`
- `POST /api/jobs/run-downloads`

---

## 7. 评分引擎实现建议

### 输入
- 标题
- 简介
- 频道标签
- 视频时长
- 用户兴趣权重
- 相似主题内容

### 输出
- score
- score_level
- analysis_reason
- audio_suitable
- risk_flags

### 第一版实现方式
先用规则引擎实现：
- 关键词规则
- 频道基准分
- 时长区间规则
- 音频适合度规则
- 重复热点降权

之后再叠加 LLM 分析：
- 推荐理由生成
- 主题分类
- 内容价值判断补充

---

## 8. 定时任务设计

### 每日抓取任务
- 定时执行
- 遍历启用频道
- 拉取新视频
- 去重入库
- 状态设为 `new`

### 分析任务
- 查找 `new` 状态视频
- 计算评分
- 更新为 `analyzed`

### 下载任务
- 查找满足下载条件的视频
- 执行音频提取
- 成功后写入 `audio_files`

### 上传任务
- 查找未上传音频
- 上传到 Google Drive
- 更新 URL 和状态

---

## 9. Google Drive 同步建议
目录建议：
- `/Commute Learning/Inbox`
- `/Commute Learning/AI`
- `/Commute Learning/Tech`
- `/Commute Learning/Psychology`
- `/Commute Learning/Philosophy`
- `/Commute Learning/Reading`

上传命名建议：
`[主题标签] 频道名 - 视频标题 - YYYYMMDD.mp3`

---

## 10. MVP 实施顺序

### Sprint 1
- 数据库表
- 频道管理接口
- 抓取逻辑
- 视频列表页

### Sprint 2
- 评分引擎
- 推荐等级
- 视频详情页
- Dashboard

### Sprint 3
- 下载 Worker
- MP3 产出
- Google Drive 上传
- 文件中心

### Sprint 4
- 设置页
- 自动下载规则
- 重试机制
- 日志与监控

---

## 11. 风险与注意点
- YouTube 内容抓取 / 下载相关实现要注意平台条款与版权边界
- 某些视频强依赖视觉内容，不应盲目自动下载
- 大量重复热点视频会污染待听列表，必须加入去重策略
- Drive 上传失败与文件重复要有明确处理机制

---

## 12. 推荐 MVP 路线
优先做成：
- Web 后台
- 自动化任务
- Google Drive 分发

不要一开始做：
- 原生 App
- 多用户
- 全平台聚合
- 重度知识库
