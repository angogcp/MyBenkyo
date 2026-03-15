# DB_SCHEMA.md

## 1. 说明
本文件定义“通勤听学助手”MVP 阶段的数据库表结构建议，目标是支持以下闭环：

- YouTube 频道管理
- 新视频抓取与去重
- 视频评分与推荐
- MP3 下载与上传状态追踪
- Google Drive 文件映射
- 用户偏好配置
- 任务日志记录

数据库默认建议使用 **PostgreSQL**。

---

## 2. 设计原则
1. **先满足 MVP**：字段围绕“频道 → 视频 → 音频文件 → 状态流转”展开
2. **方便自动化任务处理**：支持批量查询、状态推进、失败重试
3. **预留扩展能力**：后续可支持多用户、更多内容源、听后记录等
4. **结构清晰**：分析结果和任务日志分层，避免核心表过度膨胀

---

## 3. 枚举建议

## 3.1 channel_priority_tier
- `S`
- `A`
- `B`

## 3.2 download_mode
- `auto_high_score`
- `manual_confirm`
- `never_auto`

## 3.3 video_status
- `new`
- `analyzed`
- `queued_for_download`
- `downloading`
- `downloaded`
- `uploading`
- `uploaded`
- `ignored`
- `failed`

## 3.4 upload_status
- `pending`
- `uploading`
- `uploaded`
- `failed`

## 3.5 audio_suitability_level
- `high`
- `medium`
- `low`

## 3.6 recommendation_level
- `must_listen`
- `good`
- `backup`
- `skip`

---

## 4. 表结构

## 4.1 channels
用于存储用户关注的 YouTube 频道信息。

### 字段
- `id` UUID PK
- `name` VARCHAR(255) NOT NULL
- `youtube_handle` VARCHAR(255) NULL
- `youtube_channel_id` VARCHAR(255) NULL
- `youtube_url` TEXT NOT NULL
- `primary_topic` VARCHAR(100) NULL
- `secondary_topics` JSONB NOT NULL DEFAULT '[]'
- `priority_tier` VARCHAR(10) NOT NULL DEFAULT 'B'
- `audio_friendliness_default` VARCHAR(20) NOT NULL DEFAULT 'medium'
- `download_mode_default` VARCHAR(30) NOT NULL DEFAULT 'manual_confirm'
- `is_active` BOOLEAN NOT NULL DEFAULT TRUE
- `last_fetched_at` TIMESTAMP NULL
- `last_video_published_at` TIMESTAMP NULL
- `notes` TEXT NULL
- `created_at` TIMESTAMP NOT NULL DEFAULT NOW()
- `updated_at` TIMESTAMP NOT NULL DEFAULT NOW()

### 索引建议
- UNIQUE INDEX on `youtube_url`
- INDEX on `is_active`
- INDEX on `priority_tier`

---

## 4.2 videos
用于存储抓取到的视频主数据。

### 字段
- `id` UUID PK
- `channel_id` UUID NOT NULL FK -> channels.id
- `youtube_video_id` VARCHAR(255) NOT NULL
- `youtube_url` TEXT NOT NULL
- `title` TEXT NOT NULL
- `description` TEXT NULL
- `published_at` TIMESTAMP NOT NULL
- `duration_seconds` INTEGER NULL
- `thumbnail_url` TEXT NULL
- `language_code` VARCHAR(20) NULL
- `detected_topics` JSONB NOT NULL DEFAULT '[]'
- `is_visual_heavy` BOOLEAN NOT NULL DEFAULT FALSE
- `audio_suitable` BOOLEAN NULL
- `audio_suitability_level` VARCHAR(20) NULL
- `score` INTEGER NULL
- `recommendation_level` VARCHAR(30) NULL
- `analysis_reason` TEXT NULL
- `risk_flags` JSONB NOT NULL DEFAULT '[]'
- `duplicate_group_key` VARCHAR(255) NULL
- `status` VARCHAR(50) NOT NULL DEFAULT 'new'
- `is_favorited` BOOLEAN NOT NULL DEFAULT FALSE
- `is_ignored` BOOLEAN NOT NULL DEFAULT FALSE
- `created_at` TIMESTAMP NOT NULL DEFAULT NOW()
- `updated_at` TIMESTAMP NOT NULL DEFAULT NOW()

### 约束
- UNIQUE (`youtube_video_id`)
- CHECK (`score` IS NULL OR (`score` >= 0 AND `score` <= 100))

### 索引建议
- INDEX on `channel_id`
- INDEX on `published_at DESC`
- INDEX on `status`
- INDEX on `score DESC`
- INDEX on `recommendation_level`
- INDEX on `duplicate_group_key`

---

## 4.3 video_analysis_runs
用于记录每次分析过程，方便重跑与调试。

### 字段
- `id` UUID PK
- `video_id` UUID NOT NULL FK -> videos.id
- `analysis_version` VARCHAR(50) NOT NULL
- `input_snapshot` JSONB NOT NULL
- `output_snapshot` JSONB NOT NULL
- `score` INTEGER NULL
- `recommendation_level` VARCHAR(30) NULL
- `analysis_reason` TEXT NULL
- `created_at` TIMESTAMP NOT NULL DEFAULT NOW()

### 索引建议
- INDEX on `video_id`
- INDEX on `created_at DESC`

---

## 4.4 audio_files
用于存储视频对应的音频文件信息。

### 字段
- `id` UUID PK
- `video_id` UUID NOT NULL FK -> videos.id
- `file_name` TEXT NOT NULL
- `file_format` VARCHAR(20) NOT NULL DEFAULT 'mp3'
- `local_path` TEXT NULL
- `file_size_bytes` BIGINT NULL
- `duration_seconds` INTEGER NULL
- `bitrate_kbps` INTEGER NULL
- `download_started_at` TIMESTAMP NULL
- `download_completed_at` TIMESTAMP NULL
- `download_error_message` TEXT NULL
- `upload_status` VARCHAR(30) NOT NULL DEFAULT 'pending'
- `drive_folder_path` TEXT NULL
- `drive_file_id` VARCHAR(255) NULL
- `drive_url` TEXT NULL
- `uploaded_at` TIMESTAMP NULL
- `created_at` TIMESTAMP NOT NULL DEFAULT NOW()
- `updated_at` TIMESTAMP NOT NULL DEFAULT NOW()

### 约束
- UNIQUE (`video_id`)

### 索引建议
- INDEX on `upload_status`
- INDEX on `uploaded_at DESC`

---

## 4.5 user_preferences
MVP 可先按单用户设计，仅保留一条记录。

### 字段
- `id` UUID PK
- `commute_minutes_one_way` INTEGER NOT NULL DEFAULT 90
- `interest_weights` JSONB NOT NULL DEFAULT '{}'
- `preferred_duration_range` JSONB NOT NULL DEFAULT '{}'
- `auto_download_threshold` INTEGER NOT NULL DEFAULT 85
- `manual_review_threshold` INTEGER NOT NULL DEFAULT 70
- `default_drive_root_path` TEXT NULL
- `daily_fetch_time` VARCHAR(20) NULL
- `timezone` VARCHAR(100) NOT NULL DEFAULT 'Asia/Tokyo'
- `created_at` TIMESTAMP NOT NULL DEFAULT NOW()
- `updated_at` TIMESTAMP NOT NULL DEFAULT NOW()

### 约束
- CHECK (`auto_download_threshold` >= 0 AND `auto_download_threshold` <= 100)
- CHECK (`manual_review_threshold` >= 0 AND `manual_review_threshold` <= 100)

---

## 4.6 listening_queue_items
用于生成“今日推荐 / 本周待听”列表。

### 字段
- `id` UUID PK
- `video_id` UUID NOT NULL FK -> videos.id
- `queue_type` VARCHAR(30) NOT NULL
- `sort_order` INTEGER NOT NULL DEFAULT 0
- `queue_score` INTEGER NULL
- `is_completed` BOOLEAN NOT NULL DEFAULT FALSE
- `completed_at` TIMESTAMP NULL
- `created_at` TIMESTAMP NOT NULL DEFAULT NOW()
- `updated_at` TIMESTAMP NOT NULL DEFAULT NOW()

### queue_type 建议
- `today`
- `this_week`
- `saved`
- `downloaded_unplayed`

### 索引建议
- INDEX on `queue_type`
- INDEX on `is_completed`
- INDEX on (`queue_type`, `sort_order`)

---

## 4.7 job_logs
记录定时任务、分析任务、下载任务、上传任务执行情况。

### 字段
- `id` UUID PK
- `job_type` VARCHAR(50) NOT NULL
- `target_type` VARCHAR(50) NULL
- `target_id` UUID NULL
- `status` VARCHAR(30) NOT NULL
- `message` TEXT NULL
- `error_message` TEXT NULL
- `metadata` JSONB NOT NULL DEFAULT '{}'
- `started_at` TIMESTAMP NOT NULL
- `finished_at` TIMESTAMP NULL
- `created_at` TIMESTAMP NOT NULL DEFAULT NOW()

### job_type 建议
- `fetch_channel_updates`
- `analyze_video`
- `download_audio`
- `upload_drive`
- `rebuild_queue`

### status 建议
- `running`
- `success`
- `failed`

### 索引建议
- INDEX on `job_type`
- INDEX on `status`
- INDEX on `created_at DESC`

---

## 5. 关系说明

### channels 1:N videos
一个频道会有多个视频。

### videos 1:1 audio_files
MVP 默认每个视频最多对应一个 MP3 音频文件。

### videos 1:N video_analysis_runs
每次分析重跑都可以保留历史记录。

### videos 1:N listening_queue_items
同一个视频可进入不同列表。

---

## 6. Prisma 风格模型草案

```prisma
model Channel {
  id                         String   @id @default(uuid())
  name                       String
  youtubeHandle              String?
  youtubeChannelId           String?
  youtubeUrl                 String   @unique
  primaryTopic               String?
  secondaryTopics            Json     @default("[]")
  priorityTier               String   @default("B")
  audioFriendlinessDefault   String   @default("medium")
  downloadModeDefault        String   @default("manual_confirm")
  isActive                   Boolean  @default(true)
  lastFetchedAt              DateTime?
  lastVideoPublishedAt       DateTime?
  notes                      String?
  createdAt                  DateTime @default(now())
  updatedAt                  DateTime @updatedAt

  videos                     Video[]
}

model Video {
  id                         String   @id @default(uuid())
  channelId                  String
  youtubeVideoId             String   @unique
  youtubeUrl                 String
  title                      String
  description                String?
  publishedAt                DateTime
  durationSeconds            Int?
  thumbnailUrl               String?
  languageCode               String?
  detectedTopics             Json     @default("[]")
  isVisualHeavy              Boolean  @default(false)
  audioSuitable              Boolean?
  audioSuitabilityLevel      String?
  score                      Int?
  recommendationLevel        String?
  analysisReason             String?
  riskFlags                  Json     @default("[]")
  duplicateGroupKey          String?
  status                     String   @default("new")
  isFavorited                Boolean  @default(false)
  isIgnored                  Boolean  @default(false)
  createdAt                  DateTime @default(now())
  updatedAt                  DateTime @updatedAt

  channel                    Channel  @relation(fields: [channelId], references: [id])
  audioFile                  AudioFile?
  analysisRuns               VideoAnalysisRun[]
  queueItems                 ListeningQueueItem[]
}

model AudioFile {
  id                         String   @id @default(uuid())
  videoId                    String   @unique
  fileName                   String
  fileFormat                 String   @default("mp3")
  localPath                  String?
  fileSizeBytes              BigInt?
  durationSeconds            Int?
  bitrateKbps                Int?
  downloadStartedAt          DateTime?
  downloadCompletedAt        DateTime?
  downloadErrorMessage       String?
  uploadStatus               String   @default("pending")
  driveFolderPath            String?
  driveFileId                String?
  driveUrl                   String?
  uploadedAt                 DateTime?
  createdAt                  DateTime @default(now())
  updatedAt                  DateTime @updatedAt

  video                      Video    @relation(fields: [videoId], references: [id])
}
```

---

## 7. MVP 迁移建议顺序
1. `channels`
2. `videos`
3. `audio_files`
4. `user_preferences`
5. `video_analysis_runs`
6. `listening_queue_items`
7. `job_logs`

---

## 8. 后续扩展建议
后续如做多用户版本，可增加：
- `users`
- `subscriptions`
- `user_channels`
- `listening_history`
- `notes`
- `transcripts`

MVP 不建议提前引入，先保证单用户闭环跑通。
