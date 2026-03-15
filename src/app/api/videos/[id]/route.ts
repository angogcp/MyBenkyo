import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const video = await prisma.video.findUnique({
            where: { id },
            include: {
                channel: true,
                audioFile: true,
                analysisRuns: {
                    orderBy: { createdAt: "desc" },
                    take: 3,
                },
            },
        });

        if (!video) {
            return errorResponse("VIDEO_NOT_FOUND", "Video not found", 404);
        }

        return successResponse(video);
    } catch (error) {
        console.error("GET /api/videos/:id error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch video", 500);
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await request.json();

        const data: Record<string, unknown> = {};

        if (body.isFavorited !== undefined) data.isFavorited = body.isFavorited;
        if (body.isIgnored !== undefined) {
            data.isIgnored = body.isIgnored;
            if (body.isIgnored) data.status = "ignored";
        }
        if (body.status !== undefined) data.status = body.status;

        const video = await prisma.video.update({
            where: { id },
            data,
        });

        return successResponse(video, "Video updated");
    } catch (error) {
        console.error("PATCH /api/videos/:id error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to update video", 500);
    }
}
