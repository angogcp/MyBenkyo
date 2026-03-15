"use client";

import { useEffect, useState } from "react";
import { Save, Clock, Brain, Download, FolderOpen, Timer } from "lucide-react";

interface Settings {
    id: string;
    commuteMinutesOneWay: number;
    interestWeights: Record<string, number>;
    preferredDurationRange: { min: number; max: number };
    autoDownloadThreshold: number;
    manualReviewThreshold: number;
    defaultDriveRootPath: string | null;
    dailyFetchTime: string | null;
    timezone: string;
}

export default function SettingsPage() {
    const [settings, setSettings] = useState<Settings | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        fetch("/api/settings")
            .then((r) => r.json())
            .then((res) => {
                if (res.success) setSettings(res.data);
            })
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async () => {
        if (!settings) return;
        setSaving(true);
        try {
            const res = await fetch("/api/settings", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    commuteMinutesOneWay: settings.commuteMinutesOneWay,
                    autoDownloadThreshold: settings.autoDownloadThreshold,
                    manualReviewThreshold: settings.manualReviewThreshold,
                    defaultDriveRootPath: settings.defaultDriveRootPath,
                    dailyFetchTime: settings.dailyFetchTime,
                    timezone: settings.timezone,
                    interestWeights: settings.interestWeights,
                    preferredDurationRange: settings.preferredDurationRange,
                }),
            });
            const data = await res.json();
            if (data.success) {
                setSaved(true);
                setTimeout(() => setSaved(false), 2000);
            }
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
    if (!settings) return <div>Failed to load settings</div>;

    const topics = Object.entries(settings.interestWeights);

    return (
        <div className="animate-in">
            <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                    <h2>Settings</h2>
                    <p>Configure your learning preferences</p>
                </div>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    <Save size={16} />
                    {saving ? "Saving..." : saved ? "✓ Saved!" : "Save Changes"}
                </button>
            </div>

            <div className="settings-grid">
                <div className="settings-card">
                    <h3><Clock size={16} style={{ verticalAlign: "middle", marginRight: 8 }} />Commute</h3>
                    <div className="form-group">
                        <label className="form-label">One-Way Commute (minutes)</label>
                        <input className="form-input" type="number" value={settings.commuteMinutesOneWay} onChange={(e) => setSettings({ ...settings, commuteMinutesOneWay: parseInt(e.target.value) || 0 })} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Preferred Duration Min (min)</label>
                        <input className="form-input" type="number" value={settings.preferredDurationRange.min} onChange={(e) => setSettings({ ...settings, preferredDurationRange: { ...settings.preferredDurationRange, min: parseInt(e.target.value) || 0 } })} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Preferred Duration Max (min)</label>
                        <input className="form-input" type="number" value={settings.preferredDurationRange.max} onChange={(e) => setSettings({ ...settings, preferredDurationRange: { ...settings.preferredDurationRange, max: parseInt(e.target.value) || 0 } })} />
                    </div>
                </div>

                <div className="settings-card">
                    <h3><Download size={16} style={{ verticalAlign: "middle", marginRight: 8 }} />Download Rules</h3>
                    <div className="form-group">
                        <label className="form-label">Auto Download Threshold (score)</label>
                        <input className="form-input" type="number" value={settings.autoDownloadThreshold} min={0} max={100} onChange={(e) => setSettings({ ...settings, autoDownloadThreshold: parseInt(e.target.value) || 0 })} />
                        <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>Videos scoring ≥ this will auto-download</p>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Manual Review Threshold</label>
                        <input className="form-input" type="number" value={settings.manualReviewThreshold} min={0} max={100} onChange={(e) => setSettings({ ...settings, manualReviewThreshold: parseInt(e.target.value) || 0 })} />
                        <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>Videos between this and auto threshold go to review</p>
                    </div>
                </div>

                <div className="settings-card">
                    <h3><FolderOpen size={16} style={{ verticalAlign: "middle", marginRight: 8 }} />Google Drive</h3>
                    <div className="form-group">
                        <label className="form-label">Root Path</label>
                        <input className="form-input" value={settings.defaultDriveRootPath || ""} onChange={(e) => setSettings({ ...settings, defaultDriveRootPath: e.target.value })} placeholder="/Commute Learning" />
                    </div>
                </div>

                <div className="settings-card">
                    <h3><Timer size={16} style={{ verticalAlign: "middle", marginRight: 8 }} />Schedule</h3>
                    <div className="form-group">
                        <label className="form-label">Daily Fetch Time</label>
                        <input className="form-input" value={settings.dailyFetchTime || ""} onChange={(e) => setSettings({ ...settings, dailyFetchTime: e.target.value })} placeholder="07:30" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Timezone</label>
                        <input className="form-input" value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />
                    </div>
                </div>

                <div className="settings-card" style={{ gridColumn: "1 / -1" }}>
                    <h3><Brain size={16} style={{ verticalAlign: "middle", marginRight: 8 }} />Interest Weights</h3>
                    <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
                        Adjust how much each topic affects video scoring (0.0 – 1.0)
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
                        {topics.map(([topic, weight]) => (
                            <div key={topic} className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">{topic}</label>
                                <input className="form-input" type="number" step="0.1" min="0" max="1" value={weight} onChange={(e) => {
                                    const newWeights = { ...settings.interestWeights, [topic]: parseFloat(e.target.value) || 0 };
                                    setSettings({ ...settings, interestWeights: newWeights });
                                }} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
