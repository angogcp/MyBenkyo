import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const seedChannels = [
    // S Tier - AI / Tech
    {
        name: "灵姐说AI | Ling Talk AI",
        youtubeHandle: "@aihublab",
        youtubeUrl: "https://www.youtube.com/@aihublab",
        primaryTopic: "AI",
        secondaryTopics: JSON.stringify(["Tech", "Tools"]),
        priorityTier: "S",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "auto_high_score",
    },
    {
        name: "技术爬爬虾 TechShrimp",
        youtubeHandle: "@tech-shrimp",
        youtubeUrl: "https://www.youtube.com/@tech-shrimp",
        primaryTopic: "Tech",
        secondaryTopics: JSON.stringify(["AI", "Tools"]),
        priorityTier: "S",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "auto_high_score",
    },
    {
        name: "AI超元域",
        youtubeHandle: "@AIsuperdomain",
        youtubeUrl: "https://www.youtube.com/@AIsuperdomain",
        primaryTopic: "AI",
        secondaryTopics: JSON.stringify(["Tech"]),
        priorityTier: "S",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "auto_high_score",
    },
    {
        name: "下一本讀什麼?",
        youtubeHandle: "@readingoutpost",
        youtubeUrl: "https://www.youtube.com/@readingoutpost",
        primaryTopic: "Reading",
        secondaryTopics: JSON.stringify(["Psychology", "Growth"]),
        priorityTier: "S",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "auto_high_score",
    },
    {
        name: "Best Partners TV",
        youtubeHandle: "@bestpartners",
        youtubeUrl: "https://www.youtube.com/@bestpartners/videos",
        primaryTopic: "Business",
        secondaryTopics: JSON.stringify(["News", "Commentary"]),
        priorityTier: "A",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "manual_confirm",
    },
    {
        name: "老范讲故事",
        youtubeHandle: "@StorytellerFan",
        youtubeUrl: "https://www.youtube.com/@StorytellerFan",
        primaryTopic: "Commentary",
        secondaryTopics: JSON.stringify(["News", "Narrative"]),
        priorityTier: "A",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "manual_confirm",
    },
    {
        name: "老鳴TV",
        youtubeHandle: "@laoming",
        youtubeUrl: "https://www.youtube.com/@laoming",
        primaryTopic: "Commentary",
        secondaryTopics: JSON.stringify(["News"]),
        priorityTier: "A",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "manual_confirm",
    },
    {
        name: "李厂长来了",
        youtubeHandle: "@lichangzhanglaile",
        youtubeUrl: "https://www.youtube.com/@lichangzhanglaile",
        primaryTopic: "Business",
        secondaryTopics: JSON.stringify(["Commentary"]),
        priorityTier: "A",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "manual_confirm",
    },
    {
        name: "秋芝2046",
        youtubeHandle: "@qiuzhi2046",
        youtubeUrl: "https://www.youtube.com/@qiuzhi2046",
        primaryTopic: "Commentary",
        secondaryTopics: JSON.stringify(["News"]),
        priorityTier: "A",
        audioFriendlinessDefault: "medium",
        downloadModeDefault: "manual_confirm",
    },
    {
        name: "沉醉的小五狼",
        youtubeHandle: "@chenzuixiaowulang",
        youtubeUrl: "https://www.youtube.com/@chenzuixiaowulang",
        primaryTopic: "Commentary",
        secondaryTopics: JSON.stringify(["Narrative"]),
        priorityTier: "B",
        audioFriendlinessDefault: "medium",
        downloadModeDefault: "manual_confirm",
    },
    {
        name: "張修修的不正常人生",
        youtubeHandle: "@shoshotw",
        youtubeUrl: "https://www.youtube.com/@shoshotw/videos",
        primaryTopic: "Psychology",
        secondaryTopics: JSON.stringify(["Growth", "Philosophy"]),
        priorityTier: "B",
        audioFriendlinessDefault: "high",
        downloadModeDefault: "manual_confirm",
    },
];

async function main() {
    console.log("🌱 Seeding database...");

    for (const ch of seedChannels) {
        await prisma.channel.upsert({
            where: { youtubeUrl: ch.youtubeUrl },
            update: ch,
            create: ch,
        });
    }
    console.log(`✅ ${seedChannels.length} channels seeded`);

    const existing = await prisma.userPreference.findFirst();
    if (!existing) {
        await prisma.userPreference.create({
            data: {
                commuteMinutesOneWay: 90,
                interestWeights: JSON.stringify({
                    AI: 1.0, Tech: 0.9, Psychology: 0.8, Philosophy: 0.7,
                    Reading: 0.8, Business: 0.6, Commentary: 0.5,
                }),
                preferredDurationRange: JSON.stringify({ min: 15, max: 90 }),
                autoDownloadThreshold: 85,
                manualReviewThreshold: 70,
                defaultDriveRootPath: "/Commute Learning",
                dailyFetchTime: "07:30",
                timezone: "Asia/Tokyo",
            },
        });
        console.log("✅ Default user preferences created");
    }

    console.log("🎉 Seeding complete!");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
