import { NextRequest, NextResponse } from "next/server";
import { successResponse, errorResponse } from "@/lib/api-response";
import { uploadAudioToDrive } from "@/lib/services/google-drive-service";
import { prisma } from "@/lib/prisma";

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const audioFile = await prisma.audioFile.findUnique({
            where: { id },
        });

        if (!audioFile) return errorResponse("NOT_FOUND", "Audio file not found", 404);

        if (audioFile.uploadStatus === "uploaded") {
            return errorResponse("ALREADY_UPLOADED", "Audio file is already uploaded to Drive", 400);
        }
        if (audioFile.uploadStatus === "uploading") {
            return errorResponse("UPLOADING", "Audio file is currently uploading", 400);
        }

        // Fire and forget upload process
        uploadAudioToDrive(id).catch(e => {
            console.error(`Async drive upload failed for audioFile ${id}:`, e);
        });

        return successResponse(null, "Google Drive upload initiated");
    } catch (error: any) {
        console.error("Upload API error:", error);
        return errorResponse("UPLOAD_ERROR", error.message, 500);
    }
}
