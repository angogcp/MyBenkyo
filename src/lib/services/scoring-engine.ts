/**
 * Scoring Engine - Rule-based video value analysis
 * Implements the formula from PRD section 10:
 * Total = Topic Match + Audio Friendliness + Info Density + Duration Match + Channel Tier + Dedup + Risk
 */

interface ScoringInput {
    title: string;
    description: string | null;
    durationSeconds: number | null;
    channelPriorityTier: string;
    channelPrimaryTopic: string | null;
    channelAudioFriendliness: string;
    userInterestWeights: Record<string, number>;
    preferredDurationRange: { min: number; max: number };
}

interface ScoringOutput {
    score: number;
    recommendationLevel: string;
    audioSuitable: boolean;
    audioSuitabilityLevel: string;
    analysisReason: string;
    riskFlags: string[];
    detectedTopics: string[];
}

// Keywords for topic matching
const TOPIC_KEYWORDS: Record<string, string[]> = {
    AI: ["ai", "人工智能", "gpt", "llm", "chatgpt", "claude", "gemini", "大模型", "agent", "机器学习", "深度学习", "neural", "transformer"],
    Tech: ["技术", "工具", "软件", "编程", "coding", "开发", "developer", "app", "saas", "产品"],
    Psychology: ["心理", "认知", "情绪", "行为", "意识", "therapy", "心理学", "焦虑", "压力"],
    Philosophy: ["哲学", "思考", "生存", "意义", "存在", "逻辑", "伦理"],
    Reading: ["读书", "书评", "拆书", "阅读", "推荐书", "书籍", "好书"],
    Business: ["商业", "创业", "投资", "经济", "市场", "管理", "金融", "公司"],
    Growth: ["成长", "学习", "提升", "效率", "习惯", "自律", "进步", "思维"],
};

// Keywords that suggest audio-friendly content
const AUDIO_FRIENDLY_KEYWORDS = [
    "访谈", "对话", "讨论", "评论", "解读", "分析", "拆解", "观点",
    "趋势", "故事", "叙事", "复盘", "review", "interview", "podcast",
    "书评", "深度", "探讨", "讲解", "opinion",
];

// Keywords that suggest visual-heavy content (bad for audio)
const VISUAL_HEAVY_KEYWORDS = [
    "教程", "tutorial", "演示", "demo", "ui", "操作", "步骤",
    "界面", "screenshot", "代码", "coding", "实操", "手把手",
];

// Clickbait / low-value signals
const RISK_KEYWORDS = [
    "震惊", "必看", "太疯狂", "快看", "紧急", "重大", "惊人",
    "千万别错过", "最后机会", "你不知道的",
];

function detectTopics(title: string, description: string | null): string[] {
    const text = `${title} ${description || ""}`.toLowerCase();
    const detected: string[] = [];

    for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
        if (keywords.some((kw) => text.includes(kw.toLowerCase()))) {
            detected.push(topic);
        }
    }

    return detected.length > 0 ? detected : ["General"];
}

function calcTopicMatch(
    detectedTopics: string[],
    userWeights: Record<string, number>
): number {
    // Max 30 points
    let maxWeight = 0;
    for (const topic of detectedTopics) {
        const w = userWeights[topic] ?? 0.3;
        if (w > maxWeight) maxWeight = w;
    }
    return Math.round(maxWeight * 30);
}

function calcAudioFriendliness(
    title: string,
    description: string | null,
    channelDefault: string
): { score: number; level: string; suitable: boolean } {
    const text = `${title} ${description || ""}`.toLowerCase();

    let friendlyCount = 0;
    let visualCount = 0;

    for (const kw of AUDIO_FRIENDLY_KEYWORDS) {
        if (text.includes(kw)) friendlyCount++;
    }
    for (const kw of VISUAL_HEAVY_KEYWORDS) {
        if (text.includes(kw)) visualCount++;
    }

    let score: number;
    let level: string;
    let suitable: boolean;

    if (visualCount > friendlyCount) {
        score = -12;
        level = "low";
        suitable = false;
    } else if (friendlyCount >= 2) {
        score = 15 + Math.min(friendlyCount * 3, 10);
        level = "high";
        suitable = true;
    } else if (channelDefault === "high") {
        score = 10;
        level = "high";
        suitable = true;
    } else {
        score = 5;
        level = "medium";
        suitable = true;
    }

    return { score, level, suitable };
}

function calcInfoDensity(title: string, description: string | null): number {
    // Max 20 points
    const text = `${title} ${description || ""}`.toLowerCase();
    let score = 10; // baseline

    const highDensityWords = ["深度", "分析", "解读", "拆解", "趋势", "comparison", "对比", "复盘", "review"];
    const lowDensityWords = ["搬运", "合集", "速览", "简讯", "news roundup"];

    for (const w of highDensityWords) {
        if (text.includes(w)) score += 3;
    }
    for (const w of lowDensityWords) {
        if (text.includes(w)) score -= 4;
    }

    return Math.max(0, Math.min(20, score));
}

function calcDurationMatch(
    durationSeconds: number | null,
    preferred: { min: number; max: number }
): number {
    if (!durationSeconds) return 6; // unknown, give benefit of doubt

    const minutes = durationSeconds / 60;

    if (minutes >= preferred.min && minutes <= 45) return 15;
    if (minutes > 45 && minutes <= preferred.max) return 12;
    if (minutes > preferred.max && minutes <= 120) return 6;
    if (minutes > 120) return 3; // very long
    if (minutes < 8) return 0;
    return 9;
}

function calcChannelTierBonus(tier: string): number {
    switch (tier) {
        case "S": return 8;
        case "A": return 4;
        case "B": return 0;
        default: return 0;
    }
}

function calcRiskPenalty(title: string, description: string | null): { penalty: number; flags: string[] } {
    const text = `${title} ${description || ""}`.toLowerCase();
    const flags: string[] = [];
    let penalty = 0;

    for (const kw of RISK_KEYWORDS) {
        if (text.includes(kw)) {
            flags.push(`clickbait_signal: ${kw}`);
            penalty += 3;
        }
    }

    return { penalty: Math.min(15, penalty), flags };
}

export function analyzeVideo(input: ScoringInput): ScoringOutput {
    const detectedTopics = detectTopics(input.title, input.description);
    const topicScore = calcTopicMatch(detectedTopics, input.userInterestWeights);
    const audio = calcAudioFriendliness(input.title, input.description, input.channelAudioFriendliness);
    const densityScore = calcInfoDensity(input.title, input.description);
    const durationScore = calcDurationMatch(input.durationSeconds, input.preferredDurationRange);
    const tierBonus = calcChannelTierBonus(input.channelPriorityTier);
    const risk = calcRiskPenalty(input.title, input.description);

    // Total score (0-100, clamped)
    const rawScore = topicScore + audio.score + densityScore + durationScore + tierBonus - risk.penalty;
    const score = Math.max(0, Math.min(100, rawScore));

    // Recommendation level
    let recommendationLevel: string;
    if (score >= 85) recommendationLevel = "must_listen";
    else if (score >= 70) recommendationLevel = "good";
    else if (score >= 55) recommendationLevel = "backup";
    else recommendationLevel = "skip";

    // Build reason
    const reasons: string[] = [];
    if (topicScore >= 20) reasons.push(`Strong topic match (${detectedTopics.join(", ")})`);
    if (audio.level === "high") reasons.push("Audio-friendly content format");
    if (audio.level === "low") reasons.push("⚠️ Likely visual-heavy content");
    if (densityScore >= 15) reasons.push("High information density expected");
    if (tierBonus >= 4) reasons.push(`Priority channel (Tier ${input.channelPriorityTier})`);
    if (risk.flags.length > 0) reasons.push("⚠️ Possible clickbait signals detected");

    return {
        score,
        recommendationLevel,
        audioSuitable: audio.suitable,
        audioSuitabilityLevel: audio.level,
        analysisReason: reasons.join("; ") || "Standard analysis",
        riskFlags: risk.flags,
        detectedTopics,
    };
}
