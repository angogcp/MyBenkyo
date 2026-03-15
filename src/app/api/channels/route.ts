import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, paginatedResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const pageSize = parseInt(searchParams.get("pageSize") || "20");
        const isActive = searchParams.get("isActive");
        const priorityTier = searchParams.get("priorityTier");
        const primaryTopic = searchParams.get("primaryTopic");
        const keyword = searchParams.get("keyword");

        const where: Record<string, unknown> = {};
        if (isActive !== null) where.isActive = isActive === "true";
        if (priorityTier) where.priorityTier = priorityTier;
        if (primaryTopic) where.primaryTopic = primaryTopic;
        if (keyword) {
            where.OR = [
                { name: { contains: keyword } },
                { notes: { contains: keyword } },
            ];
        }

        const [items, total] = await Promise.all([
            prisma.channel.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: [
                    { priorityTier: "asc" },
                    { createdAt: "desc" },
                ],
                include: {
                    _count: { select: { videos: true } },
                },
            }),
            prisma.channel.count({ where }),
        ]);

        return paginatedResponse(items, total, page, pageSize);
    } catch (error) {
        console.error("GET /api/channels error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch channels", 500);
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const {
            name,
            youtubeUrl,
            youtubeHandle,
            primaryTopic,
            secondaryTopics,
            priorityTier,
            audioFriendlinessDefault,
            downloadModeDefault,
            notes,
        } = body;

        if (!name || !youtubeUrl) {
            return errorResponse("INVALID_REQUEST", "name and youtubeUrl are required");
        }

        // Check for duplicates
        const existing = await prisma.channel.findUnique({
            where: { youtubeUrl },
        });
        if (existing) {
            return errorResponse("CHANNEL_ALREADY_EXISTS", "Channel with this URL already exists");
        }

        const channel = await prisma.channel.create({
            data: {
                name,
                youtubeUrl,
                youtubeHandle: youtubeHandle || null,
                primaryTopic: primaryTopic || null,
                secondaryTopics: secondaryTopics ? JSON.stringify(secondaryTopics) : "[]",
                priorityTier: priorityTier || "B",
                audioFriendlinessDefault: audioFriendlinessDefault || "medium",
                downloadModeDefault: downloadModeDefault || "manual_confirm",
                notes: notes || null,
            },
        });

        return successResponse(channel, "Channel created");
    } catch (error) {
        console.error("POST /api/channels error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to create channel", 500);
    }
}
