"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Video,
  Radio,
  Download,
  Upload,
  Clock,
  Headphones,
  TrendingUp,
  Star,
} from "lucide-react";

interface DashboardData {
  newVideoCount: number;
  analyzedCount: number;
  downloadPendingCount: number;
  downloadedCount: number;
  uploadedCount: number;
  totalChannels: number;
  activeChannels: number;
  totalListeningMinutes: number;
  todayRecommended: Array<{
    id: string;
    title: string;
    score: number;
    recommendationLevel: string;
    durationSeconds: number | null;
    channel: { name: string; priorityTier: string };
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/summary")
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  if (!data) return <div>Failed to load dashboard</div>;

  const stats = [
    { label: "New Videos", value: data.newVideoCount, icon: Video, color: "purple", href: "/inbox?status=new" },
    { label: "Analyzed", value: data.analyzedCount, icon: TrendingUp, color: "teal", href: "/inbox?status=analyzed" },
    { label: "Pending Download", value: data.downloadPendingCount, icon: Download, color: "orange", href: "/inbox?status=queued_for_download" },
    { label: "Uploaded", value: data.uploadedCount, icon: Upload, color: "green", href: "/audio" },
    { label: "Active Channels", value: data.activeChannels, icon: Radio, color: "purple", href: "/channels" },
    { label: "Listening Time", value: `${data.totalListeningMinutes}m`, icon: Clock, color: "teal", href: "#" },
  ];

  function getScoreClass(level: string) {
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
    return `${m} min`;
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Your commute learning overview at a glance</p>
      </div>

      <div className="stats-grid">
        {stats.map((s) => {
          const Icon = s.icon;
          const content = (
            <>
              <div className={`stat-icon ${s.color}`}>
                <Icon size={22} />
              </div>
              <div className="stat-info">
                <h3>{s.value}</h3>
                <p>{s.label}</p>
              </div>
            </>
          );
          
          return s.href !== "#" ? (
            <Link key={s.label} href={s.href} className="stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              {content}
            </Link>
          ) : (
            <div key={s.label} className="stat-card">
              {content}
            </div>
          );
        })}
      </div>

      <div className="section">
        <div className="section-header">
          <h3>
            <Star size={18} style={{ marginRight: 8, verticalAlign: "middle" }} />
            Top Recommendations
          </h3>
        </div>

        {data.todayRecommended.length === 0 ? (
          <div className="empty-state">
            <Headphones size={48} />
            <h3>No recommendations yet</h3>
            <p>Fetch channel updates to start getting recommendations</p>
          </div>
        ) : (
          data.todayRecommended.map((video) => (
            <div key={video.id} className="video-card">
              <div className="video-info" style={{ flex: 1 }}>
                <h4>{video.title}</h4>
                <div className="video-meta">
                  <span>{video.channel.name}</span>
                  <span className={`tier-badge ${video.channel.priorityTier}`}>
                    {video.channel.priorityTier}
                  </span>
                  <span>{formatDuration(video.durationSeconds)}</span>
                </div>
                <div className="video-actions">
                  <span className={`score-badge ${getScoreClass(video.recommendationLevel)}`}>
                    ★ {video.score}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
