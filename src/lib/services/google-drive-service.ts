import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

/**
 * Background worker to upload an Audio File (Mocked to Local Storage)
 */
export async function uploadAudioToDrive(audioFileId: string) {
    try {
        const audioFile = await prisma.audioFile.findUnique({
            where: { id: audioFileId },
            include: {
                video: {
                    include: { channel: true },
                },
            },
        });

        if (!audioFile) throw new Error("Audio file not found");
        if (!audioFile.fileName) throw new Error("Filename is missing");

        const sourcePath = path.join(process.cwd(), "downloads", audioFile.fileName);
        if (!fs.existsSync(sourcePath)) {
            throw new Error(`Local file not found at ${sourcePath}`);
        }

        await prisma.audioFile.update({
            where: { id: audioFileId },
            data: { uploadStatus: "uploading" },
        });

        // ---------------------------------------------------------
        // LOCAL MOCKING Logic: Move to public/audio instead of Drive
        // ---------------------------------------------------------
        const publicAudioDir = path.join(process.cwd(), "public", "audio");
        if (!fs.existsSync(publicAudioDir)) {
            fs.mkdirSync(publicAudioDir, { recursive: true });
        }

        const destPath = path.join(publicAudioDir, audioFile.fileName);
        
        // Copy the file to public/audio so it can be served locally
        fs.copyFileSync(sourcePath, destPath);

        const localUrl = `/audio/${encodeURIComponent(audioFile.fileName)}`;
        const localFileId = `local-${audioFile.fileName}`;

        console.log(`[Local Mock] Copied ${audioFile.fileName} to public/audio. URL: ${localUrl}`);

        await prisma.audioFile.update({
            where: { id: audioFileId },
            data: {
                uploadStatus: "uploaded",
                driveFileId: localFileId,
                driveUrl: localUrl,
                localPath: destPath,
                uploadedAt: new Date(),
            },
        });

        // Optionally update video status
        await prisma.video.update({
            where: { id: audioFile.videoId },
            data: { status: "uploaded" },
        });

        return { success: true, fileId: localFileId };
    } catch (error: any) {
        console.error("Local Mock Upload failure:", error);
        await prisma.audioFile.update({
            where: { id: audioFileId },
            data: {
                uploadStatus: "failed",
                downloadErrorMessage: error.message,
            },
        });
        const audioFile = await prisma.audioFile.findUnique({ where: { id: audioFileId } });
        if (audioFile) {
            await prisma.video.update({
                where: { id: audioFile.videoId },
                data: { status: "failed" },
            }).catch(() => { }); // ignore error if video update fails
        }
        throw error;
    }
}
