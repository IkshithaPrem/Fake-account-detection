import os
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field


DB_PATH = os.getenv("AUTH_DB_PATH", "/data/auth.db")
TOKEN_TTL_MINUTES = int(os.getenv("TOKEN_TTL_MINUTES", "30"))
PLATFORM_PROVIDERS = {"instagram"}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _init_db() -> None:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS oauth_tokens (
                access_token TEXT PRIMARY KEY,
                platform TEXT NOT NULL,
                user_id TEXT NOT NULL,
                username TEXT NOT NULL,
                email TEXT,
                scopes TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """
        )


def _insert_token(record: dict) -> None:
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO oauth_tokens (
                access_token, platform, user_id, username, email,
                scopes, expires_at, created_at
            ) VALUES (:access_token, :platform, :user_id, :username, :email,
                      :scopes, :expires_at, :created_at)
        """,
            record,
        )


def _query_token(token: str) -> Optional[sqlite3.Row]:
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        cursor = conn.execute(
            "SELECT * FROM oauth_tokens WHERE access_token = ?", (token,)
        )
        return cursor.fetchone()


class LoginRequest(BaseModel):
    redirect_uri: str
    platform: str = "instagram"
    scopes: List[str] = Field(default_factory=lambda: ["basic_profile", "media_read"])


class LoginResponse(BaseModel):
    authorization_url: str
    state: str
    expires_at: datetime


class CallbackRequest(BaseModel):
    code: str
    state: str
    redirect_uri: str
    platform: str = "instagram"
    user_id: str
    username: str
    email: Optional[EmailStr] = None
    scopes: List[str] = Field(default_factory=list)


class TokenValidationRequest(BaseModel):
    access_token: str


class TokenValidationResponse(BaseModel):
    active: bool
    platform: Optional[str] = None
    user_id: Optional[str] = None
    username: Optional[str] = None
    scopes: Optional[List[str]] = None
    expires_at: Optional[datetime] = None


class TokenRevokeRequest(BaseModel):
    access_token: str


app = FastAPI(title="Auth Service", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_init_db()


@app.get("/healthz")
def health_check():
    return {"status": "ok", "timestamp": _now().isoformat()}


@app.post("/oauth/login", response_model=LoginResponse)
def oauth_login(payload: LoginRequest):
    platform = payload.platform.lower()
    if platform not in PLATFORM_PROVIDERS:
        raise HTTPException(status_code=400, detail=f"Unsupported platform {platform}")

    state = secrets.token_urlsafe(16)
    expires_at = _now() + timedelta(minutes=5)
    auth_url = (
        f"https://api.{platform}.com/oauth/authorize"
        f"?client_id=demo-client&redirect_uri={payload.redirect_uri}"
        f"&response_type=code&scope={' '.join(payload.scopes)}&state={state}"
    )
    return LoginResponse(authorization_url=auth_url, state=state, expires_at=expires_at)


@app.post("/oauth/callback")
def oauth_callback(payload: CallbackRequest):
    platform = payload.platform.lower()
    if platform not in PLATFORM_PROVIDERS:
        raise HTTPException(status_code=400, detail="Unknown platform")

    access_token = secrets.token_urlsafe(32)
    expires_at = _now() + timedelta(minutes=TOKEN_TTL_MINUTES)
    record = {
        "access_token": access_token,
        "platform": platform,
        "user_id": payload.user_id,
        "username": payload.username,
        "email": payload.email,
        "scopes": ",".join(payload.scopes or ["basic_profile"]),
        "expires_at": expires_at.isoformat(),
        "created_at": _now().isoformat(),
    }
    _insert_token(record)
    return {"access_token": access_token, "expires_at": expires_at}


@app.post("/token/validate", response_model=TokenValidationResponse)
def validate_token(payload: TokenValidationRequest):
    token_row = _query_token(payload.access_token)
    if not token_row:
        return TokenValidationResponse(active=False)

    expires_at = datetime.fromisoformat(token_row["expires_at"])
    if expires_at < _now():
        return TokenValidationResponse(active=False)

    scopes = token_row["scopes"].split(",") if token_row["scopes"] else []
    return TokenValidationResponse(
        active=True,
        platform=token_row["platform"],
        user_id=token_row["user_id"],
        username=token_row["username"],
        scopes=scopes,
        expires_at=expires_at,
    )


@app.post("/token/revoke")
def revoke_token(payload: TokenRevokeRequest):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("DELETE FROM oauth_tokens WHERE access_token = ?", (payload.access_token,))
    return {"status": "revoked"}

