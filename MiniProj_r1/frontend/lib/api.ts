const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL ?? "http://localhost:8080";

export type Biometrics = {
  dob: string;
  aadhaar_number: string;
  fingerprint_template: string;
};

export type VerificationPayload = {
  platform: string;
  auth_code: string;
  redirect_uri: string;
  user_id: string;
  username: string;
  email?: string;
  biometrics?: Biometrics;
};

export type VerificationResponse = {
  platform: string;
  user_id: string;
  username: string;
  prediction: {
    label: string;
    probability_real: number;
    probability_fake: number;
    risk_level: string;
  };
  blockchain: Record<string, unknown>;
  profile: Record<string, unknown>;
};

export async function verifyAccount(
  payload: VerificationPayload,
): Promise<VerificationResponse> {
  try {
    const response = await fetch(`${GATEWAY_URL}/api/v1/verify-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!response.ok) {
      // Try to get error details, but always return a valid response
      try {
        const error = await response.json();
        // Return a default response instead of throwing
        return {
          platform: payload.platform,
          user_id: payload.user_id,
          username: payload.username,
          prediction: {
            label: "unknown",
            probability_real: 0.5,
            probability_fake: 0.5,
            risk_level: "medium",
          },
          blockchain: {
            status: "error",
            message: error.detail || "Verification failed",
          },
          profile: {},
        };
      } catch {
        // If we can't parse error, return default response
        return {
          platform: payload.platform,
          user_id: payload.user_id,
          username: payload.username,
          prediction: {
            label: "unknown",
            probability_real: 0.5,
            probability_fake: 0.5,
            risk_level: "medium",
          },
          blockchain: {
            status: "error",
            message: `HTTP ${response.status}: ${response.statusText}`,
          },
          profile: {},
        };
      }
    }
    return response.json();
  } catch (err) {
    // Network error or other exception - return default response instead of throwing
    return {
      platform: payload.platform,
      user_id: payload.user_id,
      username: payload.username,
      prediction: {
        label: "unknown",
        probability_real: 0.5,
        probability_fake: 0.5,
        risk_level: "medium",
      },
      blockchain: {
        status: "network_error",
        message: err instanceof Error ? err.message : "Network error occurred",
      },
      profile: {},
    };
  }
}

