import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";
import { fetchChannelVideos } from "@/lib/services/youtube-fetcher";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json().catch(() => ({}));
        const channelIds: string[] | undefined = body.channelIds;

        // Get channels to fetch
        const where: Record<string, unknown> = { isActive: true };
        if (channelIds && channelIds.length > 0) {
            where.id = { in: channelIds };
        }

        const channels = await prisma.channel.findMany({ where });

        if (channels.length === 0) {
            return errorResponse("INVALID_REQUEST", "No active channels found");
        }

        // Create job log
        const jobLog = await prisma.jobLog.create({
            data: {
                jobType: "fetch_channel_updates",
                status: "running",
                startedAt: new Date(),
                metadata: JSON.stringify({ channelCount: channels.length }),
            },
        });

        let totalNewVideos = 0;
        const errors: string[] = [];

        for (const channel of channels) {
            try {
                const videos = await fetchChannelVideos(
                    channel.youtubeUrl,
                    channel.youtubeChannelId
                );

                for (const v of videos) {
                    // Check if already exists
                    const existing = await prisma.video.findUnique({
                        where: { youtubeVideoId: v.youtubeVideoId },
                    });

                    if (!existing) {
                        await prisma.video.create({
                            data: {
                                channelId: channel.id,
                                youtubeVideoId: v.youtubeVideoId,
                                youtubeUrl: v.youtubeUrl,
                                title: v.title,
                                description: v.description,
                                publishedAt: v.publishedAt,
                                thumbnailUrl: v.thumbnailUrl,
                                status: "new",
                            },
                        });
                        totalNewVideos++;
                    }
                }

                // Update channel last fetched
                await prisma.channel.update({
                    where: { id: channel.id },
                    data: { lastFetchedAt: new Date() },
                });
            } catch (err) {
                const msg = `Error fetching ${channel.name}: ${err}`;
                console.error(msg);
                errors.push(msg);
            }
        }

        // Update job log
        await prisma.jobLog.update({
            where: { id: jobLog.id },
            data: {
                status: errors.length > 0 ? "failed" : "success",
                finishedAt: new Date(),
                message: `Fetched ${totalNewVideos} new videos from ${channels.length} channels`,
                errorMessage: errors.length > 0 ? errors.join("; ") : null,
            },
        });

        return successResponse({
            jobId: jobLog.id,
            channelsProcessed: channels.length,
            newVideosFound: totalNewVideos,
            errors: errors.length,
        });
    } catch (error) {
        console.error("POST /api/jobs/fetch-updates error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch updates", 500);
    }
}
