import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api-response";
import { downloadVideoToMp3 } from "@/lib/services/download-worker";
import { prisma } from "@/lib/prisma";

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const video = await prisma.video.findUnique({
            where: { id },
        });

        if (!video) return errorResponse("NOT_FOUND", "Video not found", 404);

        if (video.status === "downloaded") {
            return errorResponse("ALREADY_DOWNLOADED", "Video is already downloaded", 400);
        }

        // Fire and forget the download so the API responds quickly to the frontend
        downloadVideoToMp3(id).catch(e => {
            console.error(`Async download failed for video ${id}:`, e);
        });

        return successResponse(null, "Download sequence initiated");
    } catch (error: any) {
        console.error("Download API error:", error);
        return errorResponse("DOWNLOAD_ERROR", error.message, 500);
    }
}
