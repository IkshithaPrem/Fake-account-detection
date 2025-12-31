"use client";

import { useState } from "react";
import type { Biometrics, VerificationResponse } from "../lib/api";
import { verifyAccount } from "../lib/api";

type Props = {
  onComplete: (result: VerificationResponse) => void;
};

const defaultBiometrics: Biometrics = {
  dob: "1995-01-01",
  aadhaar_number: "1234-5678-9123",
  fingerprint_template: "demo-template",
};

export function VerificationWidget({ onComplete }: Props) {
  const [username, setUsername] = useState("braddd");
  const [userId, setUserId] = useState("3610511");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await verifyAccount({
        platform: "instagram",
        auth_code: "demo_auth_code",
        redirect_uri: "https://demo.app/callback",
        user_id: userId,
        username,
        biometrics: defaultBiometrics,
      });
      // Always pass the result, even if it contains error information
      // The API now never throws, it always returns a valid response
      onComplete(result);
      // Show warning if there was an error, but still display the result
      if (result.blockchain?.status === "error" || result.blockchain?.status === "network_error") {
        setError(result.blockchain?.message as string || "Warning: Service returned an error, but profile was generated");
      }
    } catch (err) {
      // This should rarely happen now since API never throws
      // But if it does, generate a default result
      const defaultResult: VerificationResponse = {
        platform: "instagram",
        user_id: userId,
        username,
        prediction: {
          label: "unknown",
          probability_real: 0.5,
          probability_fake: 0.5,
          risk_level: "medium",
        },
        blockchain: {
          status: "error",
          message: err instanceof Error ? err.message : "Unexpected error",
        },
        profile: {},
      };
      onComplete(defaultResult);
      setError("Note: Generated default profile due to error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/60">
      <h2 className="text-lg font-semibold text-white">Universal Verification</h2>
      <p className="mt-2 text-sm text-slate-400">
        Pulls live account telemetry, scores the Random Forest model, and cross-validates against the blockchain registry.
      </p>
      <div className="mt-4 space-y-3">
        <label className="block text-sm text-slate-300">
          Username
          <input
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/70 p-2 text-white focus:border-brand focus:outline-none"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label className="block text-sm text-slate-300">
          User ID
          <input
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/70 p-2 text-white focus:border-brand focus:outline-none"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
          />
        </label>
      </div>
      {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
      <button
        onClick={handleVerify}
        disabled={loading}
        className="mt-4 w-full rounded-2xl bg-gradient-to-r from-brand to-brand-dark py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Verifying..." : "Verify Account"}
      </button>
    </div>
  );
}

