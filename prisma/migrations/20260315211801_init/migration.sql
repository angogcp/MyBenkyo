-- CreateTable
CREATE TABLE "Channel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "youtubeHandle" TEXT,
    "youtubeChannelId" TEXT,
    "youtubeUrl" TEXT NOT NULL,
    "primaryTopic" TEXT,
    "secondaryTopics" TEXT NOT NULL DEFAULT '[]',
    "priorityTier" TEXT NOT NULL DEFAULT 'B',
    "audioFriendlinessDefault" TEXT NOT NULL DEFAULT 'medium',
    "downloadModeDefault" TEXT NOT NULL DEFAULT 'manual_confirm',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastFetchedAt" DATETIME,
    "lastVideoPublishedAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Video" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "channelId" TEXT NOT NULL,
    "youtubeVideoId" TEXT NOT NULL,
    "youtubeUrl" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "publishedAt" DATETIME NOT NULL,
    "durationSeconds" INTEGER,
    "thumbnailUrl" TEXT,
    "languageCode" TEXT,
    "detectedTopics" TEXT NOT NULL DEFAULT '[]',
    "isVisualHeavy" BOOLEAN NOT NULL DEFAULT false,
    "audioSuitable" BOOLEAN,
    "audioSuitabilityLevel" TEXT,
    "score" INTEGER,
    "recommendationLevel" TEXT,
    "analysisReason" TEXT,
    "riskFlags" TEXT NOT NULL DEFAULT '[]',
    "duplicateGroupKey" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "isFavorited" BOOLEAN NOT NULL DEFAULT false,
    "isIgnored" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Video_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "Channel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VideoAnalysisRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "videoId" TEXT NOT NULL,
    "analysisVersion" TEXT NOT NULL,
    "inputSnapshot" TEXT NOT NULL DEFAULT '{}',
    "outputSnapshot" TEXT NOT NULL DEFAULT '{}',
    "score" INTEGER,
    "recommendationLevel" TEXT,
    "analysisReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VideoAnalysisRun_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AudioFile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "videoId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileFormat" TEXT NOT NULL DEFAULT 'mp3',
    "localPath" TEXT,
    "fileSizeBytes" INTEGER,
    "durationSeconds" INTEGER,
    "bitrateKbps" INTEGER,
    "downloadStartedAt" DATETIME,
    "downloadCompletedAt" DATETIME,
    "downloadErrorMessage" TEXT,
    "uploadStatus" TEXT NOT NULL DEFAULT 'pending',
    "driveFolderPath" TEXT,
    "driveFileId" TEXT,
    "driveUrl" TEXT,
    "uploadedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AudioFile_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "commuteMinutesOneWay" INTEGER NOT NULL DEFAULT 90,
    "interestWeights" TEXT NOT NULL DEFAULT '{}',
    "preferredDurationRange" TEXT NOT NULL DEFAULT '{}',
    "autoDownloadThreshold" INTEGER NOT NULL DEFAULT 85,
    "manualReviewThreshold" INTEGER NOT NULL DEFAULT 70,
    "defaultDriveRootPath" TEXT,
    "dailyFetchTime" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Tokyo',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ListeningQueueItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "videoId" TEXT NOT NULL,
    "queueType" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "queueScore" INTEGER,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ListeningQueueItem_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "Video" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "JobLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "jobType" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "status" TEXT NOT NULL,
    "message" TEXT,
    "errorMessage" TEXT,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "startedAt" DATETIME NOT NULL,
    "finishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Channel_youtubeUrl_key" ON "Channel"("youtubeUrl");

-- CreateIndex
CREATE UNIQUE INDEX "Video_youtubeVideoId_key" ON "Video"("youtubeVideoId");

-- CreateIndex
CREATE UNIQUE INDEX "AudioFile_videoId_key" ON "AudioFile"("videoId");
