import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, paginatedResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const pageSize = parseInt(searchParams.get("pageSize") || "20");
        const uploadStatus = searchParams.get("uploadStatus");
        const channelId = searchParams.get("channelId");

        const where: Record<string, unknown> = {};
        if (uploadStatus) where.uploadStatus = uploadStatus;
        if (channelId) {
            where.video = { channelId };
        }

        const [items, total] = await Promise.all([
            prisma.audioFile.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
                include: {
                    video: {
                        select: {
                            id: true,
                            title: true,
                            youtubeUrl: true,
                            durationSeconds: true,
                            channel: { select: { name: true, primaryTopic: true } },
                        },
                    },
                },
            }),
            prisma.audioFile.count({ where }),
        ]);

        return paginatedResponse(items, total, page, pageSize);
    } catch (error) {
        console.error("GET /api/audio-files error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch audio files", 500);
    }
}
