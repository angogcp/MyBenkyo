import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const channel = await prisma.channel.findUnique({
            where: { id },
            include: {
                _count: { select: { videos: true } },
                videos: {
                    take: 5,
                    orderBy: { publishedAt: "desc" },
                    select: { id: true, title: true, publishedAt: true, score: true, status: true },
                },
            },
        });

        if (!channel) {
            return errorResponse("CHANNEL_NOT_FOUND", "Channel not found", 404);
        }

        return successResponse(channel);
    } catch (error) {
        console.error("GET /api/channels/:id error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch channel", 500);
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await request.json();

        const allowedFields = [
            "name", "youtubeUrl", "youtubeHandle", "primaryTopic",
            "priorityTier", "audioFriendlinessDefault", "downloadModeDefault",
            "isActive", "notes",
        ];

        const data: Record<string, unknown> = {};
        for (const field of allowedFields) {
            if (body[field] !== undefined) {
                data[field] = body[field];
            }
        }
        if (body.secondaryTopics !== undefined) {
            data.secondaryTopics = JSON.stringify(body.secondaryTopics);
        }

        const channel = await prisma.channel.update({
            where: { id },
            data,
        });

        return successResponse(channel, "Channel updated");
    } catch (error) {
        console.error("PATCH /api/channels/:id error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to update channel", 500);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        // Soft delete: set isActive = false
        const channel = await prisma.channel.update({
            where: { id },
            data: { isActive: false },
        });

        return successResponse(channel, "Channel deactivated");
    } catch (error) {
        console.error("DELETE /api/channels/:id error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to delete channel", 500);
    }
}
