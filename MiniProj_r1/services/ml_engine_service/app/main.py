import os
from typing import Dict

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from shared.fake_account_features import FEATURE_COLUMNS


MODEL_PATH = os.getenv("MODEL_PATH", "MiniProj_611/models/fake_profile_detector.pkl")


class PredictRequest(BaseModel):
    platform: str
    username: str
    features: Dict[str, float]


class PredictResponse(BaseModel):
    platform: str
    username: str
    label: str
    probability_real: float
    probability_fake: float
    risk_level: str
    explanation: Dict[str, float]


def _load_model():
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Model not found at {MODEL_PATH}. Please train the Random Forest.")
    return joblib.load(MODEL_PATH)


model = _load_model()

app = FastAPI(title="ML Engine Service", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/healthz")
def health_check():
    return {"status": "ok", "model_path": MODEL_PATH, "feature_count": len(FEATURE_COLUMNS)}


@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest):
    try:
        vector = np.array([[request.features[col] for col in FEATURE_COLUMNS]])
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=f"Missing feature: {exc.args[0]}")

    prediction = model.predict(vector)[0]
    proba = model.predict_proba(vector)[0]
    prob_real = float(proba[1])
    prob_fake = float(proba[0])

    if prob_real >= 0.75:
        risk = "low"
    elif prob_real >= 0.45:
        risk = "medium"
    else:
        risk = "high"

    label = "real" if prediction == 1 else "fake"
    explanation = {col: float(request.features[col]) for col in FEATURE_COLUMNS}
    return PredictResponse(
        platform=request.platform,
        username=request.username,
        label=label,
        probability_real=prob_real,
        probability_fake=prob_fake,
        risk_level=risk,
        explanation=explanation,
    )

