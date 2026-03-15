import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, paginatedResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const pageSize = parseInt(searchParams.get("pageSize") || "20");
        const status = searchParams.get("status");
        const recommendationLevel = searchParams.get("recommendationLevel");
        const channelId = searchParams.get("channelId");
        const isFavorited = searchParams.get("isFavorited");
        const audioSuitable = searchParams.get("audioSuitable");
        const keyword = searchParams.get("keyword");

        const where: Record<string, unknown> = {};
        if (status) where.status = status;
        if (recommendationLevel) where.recommendationLevel = recommendationLevel;
        if (channelId) where.channelId = channelId;
        if (isFavorited !== null && isFavorited !== undefined && isFavorited !== "") {
            where.isFavorited = isFavorited === "true";
        }
        if (audioSuitable !== null && audioSuitable !== undefined && audioSuitable !== "") {
            where.audioSuitable = audioSuitable === "true";
        }
        if (keyword) {
            where.OR = [
                { title: { contains: keyword } },
                { description: { contains: keyword } },
            ];
        }

        const [items, total] = await Promise.all([
            prisma.video.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: [
                    { publishedAt: "desc" },
                ],
                include: {
                    channel: {
                        select: { id: true, name: true, priorityTier: true, primaryTopic: true },
                    },
                },
            }),
            prisma.video.count({ where }),
        ]);

        return paginatedResponse(items, total, page, pageSize);
    } catch (error) {
        console.error("GET /api/videos error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch videos", 500);
    }
}
