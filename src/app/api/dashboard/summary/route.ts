import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const [
            newVideoCount,
            analyzedCount,
            downloadPendingCount,
            downloadedCount,
            uploadedCount,
            totalChannels,
            activeChannels,
            todayRecommended,
        ] = await Promise.all([
            prisma.video.count({ where: { status: "new" } }),
            prisma.video.count({ where: { status: "analyzed" } }),
            prisma.video.count({ where: { status: "queued_for_download" } }),
            prisma.video.count({ where: { status: "downloaded" } }),
            prisma.video.count({ where: { status: "uploaded" } }),
            prisma.channel.count(),
            prisma.channel.count({ where: { isActive: true } }),
            prisma.video.findMany({
                where: {
                    score: { gte: 70 },
                    status: { in: ["analyzed", "queued_for_download", "downloaded", "uploaded"] },
                },
                orderBy: { score: "desc" },
                take: 5,
                include: {
                    channel: { select: { name: true, priorityTier: true } },
                },
            }),
        ]);

        // Calculate total listening minutes from uploaded audio files
        const audioFiles = await prisma.audioFile.findMany({
            where: { uploadStatus: "uploaded" },
            select: { durationSeconds: true },
        });
        const totalListeningMinutes = Math.round(
            audioFiles.reduce((acc, f) => acc + (f.durationSeconds || 0), 0) / 60
        );

        return successResponse({
            newVideoCount,
            analyzedCount,
            downloadPendingCount,
            downloadedCount,
            uploadedCount,
            totalChannels,
            activeChannels,
            totalListeningMinutes,
            todayRecommended,
        });
    } catch (error) {
        console.error("GET /api/dashboard/summary error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch dashboard", 500);
    }
}
