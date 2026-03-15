import { spawn } from "child_process";
import path from "path";
import fs from "fs/promises";
import { prisma } from "@/lib/prisma";

export async function downloadVideoToMp3(videoId: string) {
    try {
        const video = await prisma.video.findUnique({
            where: { id: videoId },
            include: { channel: true },
        });

        if (!video) throw new Error("Video not found");

        const binDir = path.join(process.cwd(), "bin");
        const ytDlpPath = path.join(binDir, "yt-dlp.exe");
        const ffmpegPath = path.join(binDir, "ffmpeg.exe");
        const downloadsDir = path.join(process.cwd(), "downloads");

        // Format: [Topic] ChannelName - Title - Date
        const dateStr = new Date(video.publishedAt).toISOString().split("T")[0].replace(/-/g, "");

        // Sanitize filename to avoid OS errors
        const safeChannelName = video.channel.name.replace(/[<>:"/\\|?*]+/g, "_");
        let safeTitle = video.title.replace(/[<>:"/\\|?*]+/g, "_");
        // Trim title if too long to prevent ENAMETOOLONG
        if (safeTitle.length > 100) safeTitle = safeTitle.substring(0, 100).trim();

        const topicStr = video.channel.primaryTopic ? `[${video.channel.primaryTopic}] ` : "";

        const templateName = `${topicStr}${safeChannelName} - ${safeTitle} - ${dateStr}`;
        const outputTemplate = path.join(downloadsDir, `${templateName}.%(ext)s`);

        // We return a Promise representing the entire download process
        return new Promise((resolve, reject) => {
            console.log(`Starting download for video ${videoId}: ${video.title}`);

            const ytDlp = spawn(ytDlpPath, [
                video.youtubeUrl,
                "--extract-audio",
                "--audio-format", "mp3",
                "--audio-quality", "5", // 128kbps approx
                "--ffmpeg-location", ffmpegPath,
                "-o", outputTemplate,
                "--no-playlist"
            ]);

            let errorOutput = "";

            ytDlp.stderr.on("data", (data) => {
                errorOutput += data.toString();
                // Ignore acceptable warnings, but capture errors
                if (data.toString().includes("ERROR")) {
                    console.error(`[yt-dlp cmd error] ${data}`);
                }
            });

            ytDlp.stdout.on("data", (data) => {
                // Optional: comment out console.log if it's too noisy
                // console.log(`[yt-dlp info] ${data.toString().trim()}`);
            });

            ytDlp.on("close", async (code) => {
                if (code === 0) {
                    console.log(`Successfully completed yt-dlp for video ${videoId}`);

                    try {
                        const files = await fs.readdir(downloadsDir);
                        // yt-dlp will save as .mp3
                        const downloadedFile = files.find(f => f.startsWith(templateName) && f.endsWith(".mp3"));

                        if (downloadedFile) {
                            const filePath = path.join(downloadsDir, downloadedFile);
                            const stats = await fs.stat(filePath);

                            // Create AudioFile record
                            await prisma.audioFile.create({
                                data: {
                                    videoId: video.id,
                                    fileName: downloadedFile,
                                    fileFormat: "mp3",
                                    fileSizeBytes: stats.size,
                                    uploadStatus: "new",
                                }
                            });

                            // Mark video as downloaded
                            await prisma.video.update({
                                where: { id: video.id },
                                data: { status: "downloaded" }
                            });

                            console.log(`Saved AudioFile record for ${downloadedFile}`);
                            resolve({ success: true, fileName: downloadedFile });
                        } else {
                            const msg = "Could not find downloaded .mp3 file in directory";
                            console.error(msg);
                            await failVideo(video.id);
                            reject(new Error(msg));
                        }
                    } catch (e) {
                        console.error("Post-download database error:", e);
                        await failVideo(video.id);
                        reject(e);
                    }
                } else {
                    console.error(`yt-dlp failed with code ${code}. Stderr: ${errorOutput}`);
                    await failVideo(video.id);
                    reject(new Error(`yt-dlp exited with code ${code}`));
                }
            });
        });

    } catch (err) {
        console.error("Download worker setup error:", err);
        throw err;
    }
}

async function failVideo(videoId: string) {
    await prisma.video.update({
        where: { id: videoId },
        data: { status: "failed" }
    });
}
