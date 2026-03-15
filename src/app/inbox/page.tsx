"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    Inbox as InboxIcon,
    Download,
    Star,
    EyeOff,
    RefreshCw,
    Zap,
    Filter,
} from "lucide-react";

interface VideoItem {
    id: string;
    title: string;
    youtubeUrl: string;
    publishedAt: string;
    durationSeconds: number | null;
    thumbnailUrl: string | null;
    score: number | null;
    recommendationLevel: string | null;
    audioSuitable: boolean | null;
    status: string;
    isFavorited: boolean;
    isIgnored: boolean;
    analysisReason: string | null;
    channel: {
        id: string;
        name: string;
        priorityTier: string;
        primaryTopic: string | null;
    };
}

function InboxContent() {
    const [videos, setVideos] = useState<VideoItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetching, setFetching] = useState(false);
    const [analyzing, setAnalyzing] = useState<string | null>(null);
    const [downloading, setDownloading] = useState<string | null>(null);

    const searchParams = useSearchParams();
    const initialStatus = searchParams.get("status") || "";
    const initialLevel = searchParams.get("recommendationLevel") || "";

    const [statusFilter, setStatusFilter] = useState(initialStatus);
    const [levelFilter, setLevelFilter] = useState(initialLevel);

    const fetchVideos = () => {
        setLoading(true);
        const params = new URLSearchParams();
        if (statusFilter) params.set("status", statusFilter);
        if (levelFilter) params.set("recommendationLevel", levelFilter);
        params.set("pageSize", "50");

        fetch(`/api/videos?${params}`)
            .then((r) => r.json())
            .then((res) => {
                if (res.success) setVideos(res.data.items);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchVideos(); }, [statusFilter, levelFilter]);

    const handleFetchUpdates = async () => {
        setFetching(true);
        try {
            await fetch("/api/jobs/fetch-updates", { method: "POST" });
            setTimeout(fetchVideos, 1000);
        } finally {
            setFetching(false);
        }
    };

    const handleAnalyze = async (videoId: string) => {
        setAnalyzing(videoId);
        try {
            await fetch(`/api/videos/${videoId}/analyze`, { method: "POST" });
            fetchVideos();
        } finally {
            setAnalyzing(null);
        }
    };

    const handleDownload = async (video: VideoItem) => {
        setDownloading(video.id);
        try {
            const res = await fetch(`/api/videos/${video.id}/download`, { method: "POST" });
            const data = await res.json();
            if (data.success) {
                setVideos(videos.map(v => v.id === video.id ? { ...v, status: "downloading" } : v));
            } else {
                alert("Download failed to start: " + data.message);
            }
        } catch (e) {
            console.error(e);
            alert("Error starting download");
        } finally {
            setDownloading(null);
        }
    };

    const handleToggleFavorite = async (video: VideoItem) => {
        await fetch(`/api/videos/${video.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isFavorited: !video.isFavorited }),
        });
        fetchVideos();
    };

    const handleIgnore = async (video: VideoItem) => {
        await fetch(`/api/videos/${video.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isIgnored: true }),
        });
        fetchVideos();
    };

    function getScoreClass(level: string | null) {
        switch (level) {
            case "must_listen": return "must-listen";
            case "good": return "good";
            case "backup": return "backup";
            default: return "skip";
        }
    }

    function formatDuration(seconds: number | null) {
        if (!seconds) return "--";
        const m = Math.floor(seconds / 60);
        return `${m}m`;
    }

    function formatDate(dateStr: string) {
        const d = new Date(dateStr);
        return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }

    return (
        <div className="animate-in">
            <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                    <h2>Video Inbox</h2>
                    <p>{videos.length} videos</p>
                </div>
                <button className="btn btn-primary" onClick={handleFetchUpdates} disabled={fetching}>
                    <RefreshCw size={16} className={fetching ? "spinning" : ""} />
                    {fetching ? "Fetching..." : "Fetch Updates"}
                </button>
            </div>

            <div className="filter-bar">
                <Filter size={16} style={{ color: "var(--text-muted)" }} />
                <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="">All Status</option>
                    <option value="new">New</option>
                    <option value="analyzed">Analyzed</option>
                    <option value="downloaded">Downloaded</option>
                    <option value="uploaded">Uploaded</option>
                    <option value="ignored">Ignored</option>
                </select>
                <select className="form-select" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
                    <option value="">All Levels</option>
                    <option value="must_listen">Must Listen</option>
                    <option value="good">Good</option>
                    <option value="backup">Backup</option>
                    <option value="skip">Skip</option>
                </select>
            </div>

            {loading ? (
                <div className="loading-spinner"><div className="spinner" /></div>
            ) : videos.length === 0 ? (
                <div className="empty-state">
                    <InboxIcon size={48} />
                    <h3>No videos yet</h3>
                    <p>Click &quot;Fetch Updates&quot; to pull new videos from your channels</p>
                </div>
            ) : (
                videos.map((video) => (
                    <div key={video.id} className="video-card">
                        {video.thumbnailUrl && (
                            <img
                                src={video.thumbnailUrl}
                                alt=""
                                className="video-thumb"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                            />
                        )}
                        <div className="video-info">
                            <h4 title={video.title}>{video.title}</h4>
                            <div className="video-meta">
                                <span>{video.channel.name}</span>
                                <span className={`tier-badge ${video.channel.priorityTier}`}>{video.channel.priorityTier}</span>
                                {video.channel.primaryTopic && <span className="topic-tag">{video.channel.primaryTopic}</span>}
                                <span>{formatDuration(video.durationSeconds)}</span>
                                <span>{formatDate(video.publishedAt)}</span>
                            </div>
                            <div className="video-actions">
                                {video.score !== null && (
                                    <span className={`score-badge ${getScoreClass(video.recommendationLevel)}`}>
                                        ★ {video.score}
                                    </span>
                                )}
                                <span className={`status-badge ${video.status}`}>{video.status}</span>

                                {video.status === "new" && (
                                    <button
                                        className="btn btn-sm btn-secondary"
                                        onClick={() => handleAnalyze(video.id)}
                                        disabled={analyzing === video.id}
                                    >
                                        <Zap size={14} />
                                        {analyzing === video.id ? "..." : "Analyze"}
                                    </button>
                                )}

                                <button className="btn-icon" title="Favorite" onClick={() => handleToggleFavorite(video)} style={video.isFavorited ? { color: "var(--accent-warning)" } : {}}>
                                    <Star size={14} fill={video.isFavorited ? "var(--accent-warning)" : "none"} />
                                </button>
                                {!video.isIgnored && (
                                    <button className="btn-icon" title="Ignore" onClick={() => handleIgnore(video)}>
                                        <EyeOff size={14} />
                                    </button>
                                )}
                                <button
                                    className="btn-icon"
                                    title="Download MP3"
                                    onClick={() => handleDownload(video)}
                                    disabled={video.status === 'downloaded' || video.status === 'downloading' || downloading === video.id}
                                    style={video.status === 'downloaded' ? { color: "var(--accent-success)" } : {}}
                                >
                                    <Download size={14} className={downloading === video.id ? "spinning" : ""} />
                                </button>
                            </div>
                            {video.analysisReason && (
                                <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>{video.analysisReason}</p>
                            )}
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}

export default function InboxPage() {
    return (
        <Suspense fallback={<div className="loading-spinner"><div className="spinner" /></div>}>
            <InboxContent />
        </Suspense>
    );
}
