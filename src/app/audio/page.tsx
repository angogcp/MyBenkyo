"use client";

import { useEffect, useState } from "react";
import { Headphones, ExternalLink, Music, Upload } from "lucide-react";

interface AudioItem {
    id: string;
    fileName: string;
    fileFormat: string;
    fileSizeBytes: number | null;
    durationSeconds: number | null;
    uploadStatus: string;
    driveUrl: string | null;
    createdAt: string;
    video: {
        id: string;
        title: string;
        youtubeUrl: string;
        durationSeconds: number | null;
        channel: { name: string; primaryTopic: string | null };
    };
}

export default function AudioPage() {
    const [audioFiles, setAudioFiles] = useState<AudioItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState<string | null>(null);

    const fetchAudioFiles = () => {
        fetch("/api/audio-files?pageSize=50")
            .then((r) => r.json())
            .then((res) => {
                if (res.success) setAudioFiles(res.data.items);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchAudioFiles();
    }, []);

    const handleUpload = async (audioId: string) => {
        setUploading(audioId);
        try {
            const res = await fetch(`/api/audio-files/${audioId}/upload`, { method: "POST" });
            const data = await res.json();
            if (data.success) {
                setAudioFiles(audioFiles.map(a => a.id === audioId ? { ...a, uploadStatus: "uploading" } : a));
            } else {
                alert("Upload failed to start: " + data.error?.message || data.message || "Unknown error");
            }
        } catch (e) {
            console.error(e);
            alert("Error starting upload");
        } finally {
            setUploading(null);
        }
    };

    function formatSize(bytes: number | null) {
        if (!bytes) return "--";
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    function formatDuration(seconds: number | null) {
        if (!seconds) return "--";
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, "0")}`;
    }

    function formatDate(dateStr: string) {
        return new Date(dateStr).toLocaleDateString("en-US", {
            month: "short", day: "numeric", year: "numeric",
        });
    }

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    return (
        <div className="animate-in">
            <div className="page-header">
                <h2>Audio Files</h2>
                <p>{audioFiles.length} MP3 files</p>
            </div>

            {audioFiles.length === 0 ? (
                <div className="empty-state">
                    <Music size={48} />
                    <h3>No audio files yet</h3>
                    <p>Download videos from the inbox to see them here</p>
                </div>
            ) : (
                <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>File</th>
                                <th>Channel</th>
                                <th>Duration</th>
                                <th>Size</th>
                                <th>Upload</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {audioFiles.map((audio) => (
                                <tr key={audio.id}>
                                    <td>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            <Headphones size={16} style={{ color: "var(--accent-secondary)", flexShrink: 0 }} />
                                            <div>
                                                <div style={{ fontWeight: 500, fontSize: 14 }}>{audio.video.title}</div>
                                                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{audio.fileName}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>{audio.video.channel.name}</td>
                                    <td>{formatDuration(audio.durationSeconds || audio.video.durationSeconds)}</td>
                                    <td>{formatSize(audio.fileSizeBytes)}</td>
                                    <td>
                                        <span className={`status-badge ${audio.uploadStatus === "uploaded" ? "uploaded" : audio.uploadStatus === "failed" ? "failed" : "new"}`}>
                                            {audio.uploadStatus}
                                        </span>
                                    </td>
                                    <td>{formatDate(audio.createdAt)}</td>
                                    <td>
                                        {(audio.uploadStatus === "new" || audio.uploadStatus === "failed") && (
                                            <button
                                                className="btn-icon"
                                                title="Upload to Drive"
                                                onClick={() => handleUpload(audio.id)}
                                                disabled={uploading === audio.id}
                                            >
                                                <Upload size={14} className={uploading === audio.id ? "spinning" : ""} />
                                            </button>
                                        )}
                                        {audio.driveUrl && (
                                            <a href={audio.driveUrl} target="_blank" rel="noopener" className="btn-icon" title="Open in Drive">
                                                <ExternalLink size={14} />
                                            </a>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
