(function () {
  const GATEWAY_URL =
    window.UNIVERSAL_VERIFICATION_GATEWAY || "http://localhost:8080";

  async function verifyAccount(payload) {
    const response = await fetch(`${GATEWAY_URL}/api/v1/verify-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return response.json();
  }

  function mountWidget(container) {
    const root = document.createElement("div");
    root.className =
      "uv-widget bg-white rounded-2xl shadow-xl border border-gray-200 p-4 font-sans";
    root.innerHTML = `
      <h3 style="margin:0;font-size:16px;color:#111827;">Instant Verification</h3>
      <p style="font-size:12px;color:#6b7280;margin-top:4px;">
        Auto-fetches platform data, scores the ML model, and validates blockchain identity.
      </p>
      <label style="display:block;margin-top:12px;font-size:12px;color:#374151;">
        Username
        <input id="uv-username" style="margin-top:4px;width:100%;padding:8px;border-radius:10px;border:1px solid #e5e7eb;" value="braddd" />
      </label>
      <label style="display:block;margin-top:12px;font-size:12px;color:#374151;">
        User ID
        <input id="uv-userid" style="margin-top:4px;width:100%;padding:8px;border-radius:10px;border:1px solid #e5e7eb;" value="3610511" />
      </label>
      <button id="uv-verify" style="margin-top:16px;width:100%;border:none;border-radius:9999px;padding:10px;background-image:linear-gradient(90deg,#5D5FEF,#2F31A5);color:white;font-weight:600;cursor:pointer;">
        Verify
      </button>
      <pre id="uv-result" style="margin-top:12px;font-size:11px;background:#111827;color:#F9FAFB;padding:10px;border-radius:12px;display:none;"></pre>
    `;
    container.appendChild(root);

    const usernameInput = root.querySelector("#uv-username");
    const userIdInput = root.querySelector("#uv-userid");
    const button = root.querySelector("#uv-verify");
    const result = root.querySelector("#uv-result");

    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "Verifying...";
      result.style.display = "none";
      try {
        const data = await verifyAccount({
          platform: "instagram",
          auth_code: "widget",
          redirect_uri: window.location.href,
          user_id: userIdInput.value,
          username: usernameInput.value,
        });
        result.style.display = "block";
        result.textContent = JSON.stringify(data, null, 2);
      } catch (error) {
        result.style.display = "block";
        result.textContent = `Error: ${error.message}`;
      } finally {
        button.disabled = false;
        button.textContent = "Verify";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document
      .querySelectorAll("[data-universal-verification]")
      .forEach(mountWidget);
  });
})();

