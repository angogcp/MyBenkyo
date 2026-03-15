"use client";

import { useEffect, useState } from "react";
import { Plus, Radio, ExternalLink, ToggleLeft, ToggleRight } from "lucide-react";

interface Channel {
    id: string;
    name: string;
    youtubeUrl: string;
    youtubeHandle: string | null;
    primaryTopic: string | null;
    priorityTier: string;
    audioFriendlinessDefault: string;
    downloadModeDefault: string;
    isActive: boolean;
    lastFetchedAt: string | null;
    notes: string | null;
    _count: { videos: number };
}

export default function ChannelsPage() {
    const [channels, setChannels] = useState<Channel[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        youtubeUrl: "",
        primaryTopic: "",
        priorityTier: "B",
        audioFriendlinessDefault: "medium",
        downloadModeDefault: "manual_confirm",
    });

    const fetchChannels = () => {
        fetch("/api/channels?pageSize=50")
            .then((r) => r.json())
            .then((res) => {
                if (res.success) setChannels(res.data.items);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchChannels(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const res = await fetch("/api/channels", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formData),
        });
        const data = await res.json();
        if (data.success) {
            setShowModal(false);
            setFormData({ name: "", youtubeUrl: "", primaryTopic: "", priorityTier: "B", audioFriendlinessDefault: "medium", downloadModeDefault: "manual_confirm" });
            fetchChannels();
        }
    };

    const toggleActive = async (ch: Channel) => {
        await fetch(`/api/channels/${ch.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive: !ch.isActive }),
        });
        fetchChannels();
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    const activeTiers = { S: 0, A: 0, B: 0 };
    channels.forEach((ch) => {
        if (ch.isActive) activeTiers[ch.priorityTier as keyof typeof activeTiers]++;
    });

    return (
        <div className="animate-in">
            <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                    <h2>Channels</h2>
                    <p>{channels.length} channels tracked · {activeTiers.S} S-tier · {activeTiers.A} A-tier · {activeTiers.B} B-tier</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    <Plus size={16} /> Add Channel
                </button>
            </div>

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Channel</th>
                            <th>Tier</th>
                            <th>Topic</th>
                            <th>Videos</th>
                            <th>Audio</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {channels.map((ch) => (
                            <tr key={ch.id} style={{ opacity: ch.isActive ? 1 : 0.5 }}>
                                <td>
                                    <div className="channel-name">
                                        <Radio size={16} style={{ color: "var(--accent-primary)", flexShrink: 0 }} />
                                        <div>
                                            <div style={{ fontWeight: 600 }}>{ch.name}</div>
                                            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{ch.youtubeHandle || ""}</div>
                                        </div>
                                    </div>
                                </td>
                                <td><span className={`tier-badge ${ch.priorityTier}`}>{ch.priorityTier}</span></td>
                                <td><span className="topic-tag">{ch.primaryTopic || "–"}</span></td>
                                <td>{ch._count.videos}</td>
                                <td style={{ fontSize: 13 }}>{ch.audioFriendlinessDefault}</td>
                                <td>
                                    <span className={`status-badge ${ch.isActive ? 'analyzed' : 'ignored'}`}>
                                        {ch.isActive ? "Active" : "Inactive"}
                                    </span>
                                </td>
                                <td>
                                    <div style={{ display: "flex", gap: 6 }}>
                                        <button className="btn-icon" title="Toggle active" onClick={() => toggleActive(ch)}>
                                            {ch.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                                        </button>
                                        <a href={ch.youtubeUrl} target="_blank" rel="noopener" className="btn-icon" title="Open YouTube">
                                            <ExternalLink size={14} />
                                        </a>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Add Channel</h3>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Channel Name</label>
                                <input className="form-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. 技术爬爬虾 TechShrimp" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">YouTube URL</label>
                                <input className="form-input" value={formData.youtubeUrl} onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })} placeholder="https://www.youtube.com/@handle" required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Primary Topic</label>
                                <select className="form-select" value={formData.primaryTopic} onChange={(e) => setFormData({ ...formData, primaryTopic: e.target.value })}>
                                    <option value="">Select topic</option>
                                    <option value="AI">AI</option>
                                    <option value="Tech">Tech</option>
                                    <option value="Business">Business</option>
                                    <option value="Commentary">Commentary</option>
                                    <option value="Psychology">Psychology</option>
                                    <option value="Philosophy">Philosophy</option>
                                    <option value="Reading">Reading</option>
                                    <option value="Growth">Growth</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Priority Tier</label>
                                <select className="form-select" value={formData.priorityTier} onChange={(e) => setFormData({ ...formData, priorityTier: e.target.value })}>
                                    <option value="S">S - Priority</option>
                                    <option value="A">A - Regular</option>
                                    <option value="B">B - Observe</option>
                                </select>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Add Channel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
