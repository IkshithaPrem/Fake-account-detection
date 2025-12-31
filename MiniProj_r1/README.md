## Enterprise Fake-Account Intelligence Platform

This repository upgrades the legacy random forest experiment into a production-ready, multi-service framework for detecting and blocking fake social accounts using automated data ingestion, blockchain-backed identity, and universal verification widgets.

### Architecture Overview
- `Auth Service` (FastAPI) – OAuth-style login orchestration, token minting, and validation.
- `Data Extractor Service` (FastAPI + pandas) – Calls the Auth service, pulls permitted social metadata (simulated via the legacy CSVs), and standardizes the feature vector.
- `ML Engine Service` (FastAPI + scikit-learn) – Serves the trained Random Forest model and returns probability, label, and risk tier.
- `Blockchain Service` (FastAPI + Web3) – Hashes biometrics, persists them in SQLite, and optionally anchors data to Polygon/Hyperledger through the provided Solidity contract.
- `Gateway Service` (FastAPI) – Orchestrates the full login verification flow, combining Auth + Extractor + ML + Blockchain results behind a single API.
- `Frontend` (Next.js + Tailwind) – Real-time dashboard and “Universal Verification Widget” for any partner app.
- `scripts/universal-widget.js` – Drop-in widget that social apps can embed to trigger the verification workflow via REST + webhooks.

All services are containerized and wired together through `docker-compose.yml`.

### Getting Started
1. **Train / verify the model (optional)**  
   ```
   python MiniProj_611/Random_Forest.py
   ```
   This refreshes `MiniProj_611/models/fake_profile_detector.pkl`, which the ML Engine service consumes.

2. **Bootstrap the stack**
   ```
   docker compose build
   docker compose up
   ```
   Services will be exposed on:
   - Auth `localhost:8001`
   - Data Extractor `localhost:8002`
   - ML Engine `localhost:8003`
   - Blockchain `localhost:8004`
   - Gateway `localhost:8080`
   - Frontend `localhost:3000`

3. **Configure blockchain (optional but recommended)**
   - `cd blockchain`
   - `npm install`
   - `npx hardhat compile`
   - Deploy to your preferred network: `npx hardhat run scripts/deploy.ts --network polygon`
   - Update `.env` or shell variables for `BLOCKCHAIN_RPC_URL`, `IDENTITY_CONTRACT_ADDRESS`, `IDENTITY_SIGNER_PRIVATE_KEY`, and restart the `blockchain-service`.

### Universal Verification Widget
Embed the widget in any app by dropping the script and placeholder container:
```html
<script src="https://your-cdn/universal-widget.js"></script>
<div data-universal-verification></div>
```
Set `window.UNIVERSAL_VERIFICATION_GATEWAY` to point at your Gateway endpoint. The widget auto-fetches metadata, triggers model inference, and renders the blockchain verdict inline. For tighter integrations, hit `POST /api/v1/verify-login` on the Gateway directly.

### Key Tech Stack Choices
- **FastAPI + Uvicorn** for each microservice, providing async orchestration, typed contracts, and easy scaling via containers or serverless.
- **Next.js 14** for the dashboard + widget, enabling SSR, Webhooks, and multi-tenant theming with Tailwind CSS.
- **Scikit-learn Random Forest** remains the inference core for explainability and fast inference; interface ready for model registry upgrades.
- **Polygon / Hyperledger compatible Solidity contract** to ensure single-source-of-truth identity binding with hashed biometrics only (no raw fingerprints/DOB stored).
- **Docker Compose** for local parity with production, ready for lift-and-shift to Kubernetes or ECS.

### Extending to Other Platforms
- Add new OAuth providers in `auth_service`.
- Extend feature extraction templates in `shared/fake_account_features.py`.
- Wire additional smart-contract methods inside `blockchain_service`.
- Duplicate the data-extractor adapters for platforms beyond Instagram by implementing new fetchers and registering them in the Gateway orchestration layer.

### Testing & Quality
- Python services rely on FastAPI’s automatic OpenAPI docs and can be load-tested via `locust`/`k6`.
- Frontend ships with ESLint + TypeScript for type safety.
- Smart contracts leverage Hardhat + Ethers for compilation and deployment; add unit tests in `blockchain/test`.

### Deployment Notes
- Replace SQLite volumes with managed Postgres for Auth/Blockchain in production.
- Run the ML service behind GPU-enabled hosts if you later swap the model for a deep-learning approach.
- Secure inter-service traffic using mTLS or a service mesh; plug the Gateway behind an API Gateway / WAF for rate limiting and attack detection.
- Configure CI/CD (GitHub Actions, Azure DevOps, etc.) to build Docker images, run tests, and push to your registry of choice before rolling out to staging/prod clusters.

