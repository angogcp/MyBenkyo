import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";
import { analyzeVideo } from "@/lib/services/scoring-engine";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const video = await prisma.video.findUnique({
            where: { id },
            include: { channel: true },
        });

        if (!video) {
            return errorResponse("VIDEO_NOT_FOUND", "Video not found", 404);
        }

        // Get user preferences for scoring
        const prefs = await prisma.userPreference.findFirst();
        const interestWeights = prefs ? JSON.parse(prefs.interestWeights) : {};
        const preferredDurationRange = prefs
            ? JSON.parse(prefs.preferredDurationRange)
            : { min: 15, max: 90 };

        // Run analysis
        const result = analyzeVideo({
            title: video.title,
            description: video.description,
            durationSeconds: video.durationSeconds,
            channelPriorityTier: video.channel.priorityTier,
            channelPrimaryTopic: video.channel.primaryTopic,
            channelAudioFriendliness: video.channel.audioFriendlinessDefault,
            userInterestWeights: interestWeights,
            preferredDurationRange: preferredDurationRange,
        });

        // Save analysis run
        await prisma.videoAnalysisRun.create({
            data: {
                videoId: video.id,
                analysisVersion: "v1_rules",
                inputSnapshot: JSON.stringify({
                    title: video.title,
                    duration: video.durationSeconds,
                    channelTier: video.channel.priorityTier,
                }),
                outputSnapshot: JSON.stringify(result),
                score: result.score,
                recommendationLevel: result.recommendationLevel,
                analysisReason: result.analysisReason,
            },
        });

        // Update video with analysis results
        const updated = await prisma.video.update({
            where: { id },
            data: {
                score: result.score,
                recommendationLevel: result.recommendationLevel,
                audioSuitable: result.audioSuitable,
                audioSuitabilityLevel: result.audioSuitabilityLevel,
                analysisReason: result.analysisReason,
                riskFlags: JSON.stringify(result.riskFlags),
                detectedTopics: JSON.stringify(result.detectedTopics),
                status: "analyzed",
            },
        });

        return successResponse(updated, "Video analyzed successfully");
    } catch (error) {
        console.error("POST /api/videos/:id/analyze error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to analyze video", 500);
    }
}
