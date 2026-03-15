import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { NextRequest } from "next/server";

export async function GET() {
    try {
        let prefs = await prisma.userPreference.findFirst();
        if (!prefs) {
            prefs = await prisma.userPreference.create({
                data: {},
            });
        }

        return successResponse({
            ...prefs,
            interestWeights: JSON.parse(prefs.interestWeights),
            preferredDurationRange: JSON.parse(prefs.preferredDurationRange),
        });
    } catch (error) {
        console.error("GET /api/settings error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to fetch settings", 500);
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const prefs = await prisma.userPreference.findFirst();

        if (!prefs) {
            return errorResponse("INTERNAL_ERROR", "Settings not found", 500);
        }

        const data: Record<string, unknown> = {};

        if (body.commuteMinutesOneWay !== undefined) data.commuteMinutesOneWay = body.commuteMinutesOneWay;
        if (body.autoDownloadThreshold !== undefined) data.autoDownloadThreshold = body.autoDownloadThreshold;
        if (body.manualReviewThreshold !== undefined) data.manualReviewThreshold = body.manualReviewThreshold;
        if (body.defaultDriveRootPath !== undefined) data.defaultDriveRootPath = body.defaultDriveRootPath;
        if (body.dailyFetchTime !== undefined) data.dailyFetchTime = body.dailyFetchTime;
        if (body.timezone !== undefined) data.timezone = body.timezone;
        if (body.interestWeights !== undefined) data.interestWeights = JSON.stringify(body.interestWeights);
        if (body.preferredDurationRange !== undefined) data.preferredDurationRange = JSON.stringify(body.preferredDurationRange);

        const updated = await prisma.userPreference.update({
            where: { id: prefs.id },
            data,
        });

        return successResponse({
            ...updated,
            interestWeights: JSON.parse(updated.interestWeights),
            preferredDurationRange: JSON.parse(updated.preferredDurationRange),
        }, "Settings updated");
    } catch (error) {
        console.error("PATCH /api/settings error:", error);
        return errorResponse("INTERNAL_ERROR", "Failed to update settings", 500);
    }
}
