/**
 * YouTube Fetcher - Fetches new videos from YouTube channel RSS feeds
 * Uses YouTube's public RSS feed (no API key required)
 */

interface FetchedVideo {
    youtubeVideoId: string;
    youtubeUrl: string;
    title: string;
    description: string | null;
    publishedAt: Date;
    thumbnailUrl: string | null;
}

/**
 * Extract channel ID from various YouTube URL formats
 */
function extractChannelHandle(url: string): string | null {
    // Handle @handle format
    const handleMatch = url.match(/@([^/]+)/);
    if (handleMatch) return handleMatch[1];

    // Handle /channel/ID format
    const channelMatch = url.match(/\/channel\/([^/]+)/);
    if (channelMatch) return channelMatch[1];

    return null;
}

/**
 * Fetch recent videos from a YouTube channel using RSS feed
 */
export async function fetchChannelVideos(
    youtubeUrl: string,
    youtubeChannelId?: string | null
): Promise<FetchedVideo[]> {
    try {
        // If we have a channel ID, use it directly
        let rssUrl: string;
        if (youtubeChannelId) {
            rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${youtubeChannelId}`;
        } else {
            const handle = extractChannelHandle(youtubeUrl);
            if (!handle) {
                console.error(`Cannot extract handle from URL: ${youtubeUrl}`);
                return [];
            }
            // Fetch the channel page to extract the real UC... channel ID
            const pageRes = await fetch(`https://www.youtube.com/@${handle}`, {
                headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }
            });
            const html = await pageRes.text();

            // Extract channel ID from <meta itemprop="identifier" content="UC...">
            // or <link rel="alternate" type="application/rss+xml" title="RSS" href="...channel_id=UC...">
            const rssMatch = html.match(/channel_id=(UC[\w-]+)/);
            if (rssMatch && rssMatch[1]) {
                rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${rssMatch[1]}`;
            } else {
                console.error(`Could not find channel ID in HTML for handle ${handle}`);
                return [];
            }
        }

        const response = await fetch(rssUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            },
        });

        if (!response.ok) {
            console.error(`RSS fetch failed for ${youtubeUrl}: ${response.status}`);
            return [];
        }

        const xml = await response.text();
        return parseRssFeed(xml);
    } catch (error) {
        console.error(`Error fetching videos for ${youtubeUrl}:`, error);
        return [];
    }
}

/**
 * Parse YouTube RSS XML feed
 */
function parseRssFeed(xml: string): FetchedVideo[] {
    const videos: FetchedVideo[] = [];

    // Simple XML parsing for YouTube RSS entries
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match;

    while ((match = entryRegex.exec(xml)) !== null) {
        const entry = match[1];

        const videoId = extractTag(entry, "yt:videoId");
        const title = extractTag(entry, "title");
        const published = extractTag(entry, "published");
        const description = extractTag(entry, "media:description");

        if (videoId && title && published) {
            videos.push({
                youtubeVideoId: videoId,
                youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
                title: decodeHtmlEntities(title),
                description: description ? decodeHtmlEntities(description) : null,
                publishedAt: new Date(published),
                thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            });
        }
    }

    return videos;
}

function extractTag(xml: string, tag: string): string | null {
    const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`);
    const match = xml.match(regex);
    return match ? match[1].trim() : null;
}

function decodeHtmlEntities(text: string): string {
    return text
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&apos;/g, "'");
}
