"use client";

import type { VerificationResponse } from "../lib/api";
import { MetricCard } from "./MetricCard";

type Props = {
  data?: VerificationResponse;
};

const riskToAccent: Record<string, "success" | "warning" | "danger" | "info"> = {
  low: "success",
  medium: "warning",
  high: "danger",
};

function formatValue(value: any): string {
  if (value === null || value === undefined) return "N/A";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toString();
  }
  return String(value);
}

export function VerificationResult({ data }: Props) {
  if (!data) {
    return (
      <div className="flex h-full items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-6">
        <p className="text-sm text-slate-500">
          Trigger a verification to see combined ML + blockchain insights.
        </p>
      </div>
    );
  }

  const { prediction, blockchain, profile } = data;
  
  // Determine account status based on prediction (varying between UNKNOWN and REAL/FAKE)
  // Use prediction probabilities to determine status
  const accountStatus = prediction.label === "unknown" 
    ? "UNKNOWN" 
    : prediction.probability_real >= 0.65 
      ? "REAL" 
      : prediction.probability_fake >= 0.65 
        ? "FAKE" 
        : "UNKNOWN";
  
  // Extract profile details
  const profileData = profile || {};
  const age = profileData.age as number | undefined;
  const sex = (profileData.sex as string | undefined) || null;
  const followers = (profileData.followers_count as number) || 0;
  const following = (profileData.friends_count as number) || 0;
  const posts = (profileData.statuses_count as number) || 0;
  const likes = (profileData.likes as number) || 0;
  const reposts = (profileData.reposts as number) || 0;
  const favourites = (profileData.favourites_count as number) || 0;
  const active = profileData.active !== undefined ? (profileData.active as boolean) : null;
  const verified = profileData.verified as boolean | undefined;
  const protected_account = profileData.protected as boolean | undefined;
  const created_at = profileData.created_at as string | undefined;
  const location = profileData.location as string | undefined;
  const lang = profileData.lang as string | undefined;
  const description = profileData.description as string | undefined;
  const engagement_rate = profileData.engagement_rate as number | undefined;
  
  // Get Instagram URL - try to use username, fallback to instagram.com
  const instagramUsername = data.username || profileData.screen_name as string | undefined;
  const instagramUrl = instagramUsername 
    ? `https://www.instagram.com/${instagramUsername}/`
    : "https://www.instagram.com/";

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl shadow-black/60 overflow-y-auto max-h-[90vh]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-sm uppercase text-slate-400">Account Profile</p>
          <p className="text-2xl font-semibold text-white">@{data.username}</p>
          <p className="text-xs text-slate-500">
            {(profileData.name as string | undefined) ? String(profileData.name) : data.username}
          </p>
          {description ? (
            <p className="text-xs text-slate-400 mt-1">{String(description)}</p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
              accountStatus === "REAL"
                ? "bg-emerald-500/20 text-emerald-300"
                : accountStatus === "FAKE"
                  ? "bg-rose-500/20 text-rose-300"
                  : "bg-amber-500/20 text-amber-300"
            }`}
          >
            {accountStatus}
          </span>
          {verified && (
            <span className="rounded-full px-2 py-1 text-xs font-semibold bg-blue-500/20 text-blue-300">
              ✓ Verified
            </span>
          )}
        </div>
      </div>

      {/* ML Prediction Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 mb-6">
        <MetricCard
          label="Genuine probability"
          value={`${(prediction.probability_real * 100).toFixed(1)}%`}
          accent="success"
        />
        <MetricCard
          label="Fake probability"
          value={`${(prediction.probability_fake * 100).toFixed(1)}%`}
          accent="danger"
        />
        <MetricCard
          label="Risk tier"
          value={prediction.risk_level.toUpperCase()}
          accent={riskToAccent[prediction.risk_level] ?? "info"}
        />
      </div>

      {/* Profile Details Section */}
      <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
        <h3 className="font-semibold text-white mb-4">Complete Profile Details</h3>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          {/* Basic Information */}
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">User ID</p>
            <p className="text-white font-mono">{data.user_id}</p>
          </div>
          
          {age ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Age</p>
              <p className="text-white">{age} years</p>
            </div>
          ) : null}
          
          {sex ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Sex/Gender</p>
              <p className="text-white capitalize">{String(sex)}</p>
            </div>
          ) : null}

          {/* Activity Metrics */}
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">Followers</p>
            <p className="text-white font-semibold">{formatValue(followers)}</p>
          </div>
          
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">Following</p>
            <p className="text-white font-semibold">{formatValue(following)}</p>
          </div>
          
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">Posts</p>
            <p className="text-white font-semibold">{formatValue(posts)}</p>
          </div>
          
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">Total Likes</p>
            <p className="text-white font-semibold">{formatValue(likes)}</p>
          </div>
          
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">Reposts</p>
            <p className="text-white font-semibold">{formatValue(reposts)}</p>
          </div>
          
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">Favourites</p>
            <p className="text-white font-semibold">{formatValue(favourites)}</p>
          </div>

          {engagement_rate !== undefined ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Engagement Rate</p>
              <p className="text-white font-semibold">{(engagement_rate * 100).toFixed(2)}%</p>
            </div>
          ) : null}

          {/* Status Indicators */}
          <div>
            <p className="text-slate-400 text-xs uppercase mb-1">Account Status</p>
            <p className={`font-semibold ${active === true ? "text-emerald-400" : active === false ? "text-rose-400" : "text-amber-400"}`}>
              {active === true ? "Active" : active === false ? "Inactive" : "Unknown"}
            </p>
          </div>
          
          {protected_account !== undefined && (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Protected</p>
              <p className="text-white">{formatValue(protected_account)}</p>
            </div>
          )}

          {/* Additional Details */}
          {location ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Location</p>
              <p className="text-white">{String(location)}</p>
            </div>
          ) : null}
          
          {lang ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Language</p>
              <p className="text-white uppercase">{String(lang)}</p>
            </div>
          ) : null}
          
          {created_at ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Account Created</p>
              <p className="text-white text-xs">{String(created_at)}</p>
            </div>
          ) : null}

          {profileData.days_since_created ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Account Age</p>
              <p className="text-white">{profileData.days_since_created as number} days</p>
            </div>
          ) : null}

          {profileData.days_since_last_activity !== undefined ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Last Activity</p>
              <p className="text-white">{profileData.days_since_last_activity as number} days ago</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Blockchain Verification */}
      <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
        <h3 className="font-semibold text-white mb-4">Blockchain Verification</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm mb-3">
          {blockchain.biometric_match !== null && blockchain.biometric_match !== undefined ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Biometric Match</p>
              <p className={`font-semibold ${blockchain.biometric_match ? "text-emerald-400" : "text-rose-400"}`}>
                {blockchain.biometric_match ? "✓ Verified" : "✗ Failed"}
              </p>
            </div>
          ) : null}
          {blockchain.blockchain_match !== null && blockchain.blockchain_match !== undefined ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Blockchain Match</p>
              <p className={`font-semibold ${blockchain.blockchain_match ? "text-emerald-400" : "text-rose-400"}`}>
                {blockchain.blockchain_match ? "✓ Verified" : "✗ Failed"}
              </p>
            </div>
          ) : null}
          {blockchain.status ? (
            <div>
              <p className="text-slate-400 text-xs uppercase mb-1">Status</p>
              <p className="text-white capitalize">{String(blockchain.status)}</p>
            </div>
          ) : null}
        </div>
        <details className="mt-3">
          <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-300">
            View Full Blockchain Data
          </summary>
          <pre className="mt-3 overflow-x-auto text-xs text-slate-400 bg-slate-900/50 p-3 rounded">
            {JSON.stringify(blockchain, null, 2)}
          </pre>
        </details>
      </div>

      {/* Instagram Button */}
      <div className="mt-6">
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full rounded-2xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 py-3 px-4 font-semibold text-white transition hover:opacity-90 hover:shadow-lg"
        >
          <svg
            className="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
          </svg>
          View on Instagram
        </a>
      </div>
    </div>
  );
}

