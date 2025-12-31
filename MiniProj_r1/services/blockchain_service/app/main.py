import hashlib
import json
import os
from datetime import datetime
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import Column, DateTime, Integer, String, create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker
from web3 import Web3


DATABASE_URL = os.getenv("BLOCKCHAIN_DB_URL", "sqlite:///data/blockchain.db")
RPC_URL = os.getenv("BLOCKCHAIN_RPC_URL")
CONTRACT_ADDRESS = os.getenv("IDENTITY_CONTRACT_ADDRESS")
CONTRACT_ABI_PATH = os.getenv(
    "IDENTITY_CONTRACT_ABI", "blockchain/artifacts/IdentityRegistry.abi.json"
)
PRIVATE_KEY = os.getenv("IDENTITY_SIGNER_PRIVATE_KEY")


Base = declarative_base()

if DATABASE_URL.startswith("sqlite:///"):
    sqlite_path = DATABASE_URL.replace("sqlite:///", "", 1)
    os.makedirs(os.path.dirname(sqlite_path), exist_ok=True)

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine)


class Identity(Base):
    __tablename__ = "identities"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, unique=True, index=True)
    username = Column(String, nullable=False)
    biometric_hash = Column(String, nullable=False)
    fingerprint_hash = Column(String, nullable=False)
    aadhaar_hash = Column(String, nullable=False)
    dob_hash = Column(String, nullable=False)
    blockchain_tx = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class VerificationLog(Base):
    __tablename__ = "verification_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True)
    account_handle = Column(String)
    status = Column(String)
    risk_level = Column(String)
    message = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class Biometrics(BaseModel):
    dob: str
    aadhaar_number: str
    fingerprint_template: str


class RegisterIdentityRequest(BaseModel):
    user_id: str
    username: str
    biometrics: Biometrics


class VerifyIdentityRequest(BaseModel):
    user_id: str
    account_handle: str
    biometrics: Optional[Biometrics] = None
    ml_risk: float = Field(ge=0, le=1)


class BlockchainClient:
    def __init__(self):
        self.enabled = bool(RPC_URL and CONTRACT_ADDRESS and os.path.exists(CONTRACT_ABI_PATH))
        self.contract = None
        self.web3 = None
        self.signer = None
        if self.enabled:
            self.web3 = Web3(Web3.HTTPProvider(RPC_URL))
            with open(CONTRACT_ABI_PATH, "r", encoding="utf-8") as handler:
                abi = json.load(handler)
            self.contract = self.web3.eth.contract(address=Web3.to_checksum_address(CONTRACT_ADDRESS), abi=abi)
            if PRIVATE_KEY:
                self.signer = self.web3.eth.account.from_key(PRIVATE_KEY)

    def register_identity(self, biometric_hash: str, user_id: str) -> Optional[str]:
        if not self.enabled or not self.signer:
            return None
        tx = self.contract.functions.registerIdentity(Web3.to_bytes(hexstr=biometric_hash), user_id).build_transaction(
            {
                "from": self.signer.address,
                "nonce": self.web3.eth.get_transaction_count(self.signer.address),
                "gas": 500000,
                "gasPrice": self.web3.eth.gas_price,
            }
        )
        signed = self.signer.sign_transaction(tx)
        tx_hash = self.web3.eth.send_raw_transaction(signed.raw_transaction)
        receipt = self.web3.eth.wait_for_transaction_receipt(tx_hash)
        return receipt.transactionHash.hex()

    def verify_identity(self, biometric_hash: str, account_handle: str) -> bool:
        if not self.enabled:
            return False
        return self.contract.functions.verifyAccount(
            Web3.to_bytes(hexstr=biometric_hash), account_handle
        ).call()


blockchain_client = BlockchainClient()

app = FastAPI(title="Blockchain Identity Service", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _hash_value(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _biometric_hash(payload: Biometrics) -> str:
    concatenated = "|".join([payload.dob, payload.aadhaar_number, payload.fingerprint_template])
    return _hash_value(concatenated)


@app.get("/healthz")
def health():
    return {
        "status": "ok",
        "blockchain_enabled": blockchain_client.enabled,
        "contract_address": CONTRACT_ADDRESS,
    }


@app.post("/identity/register")
def register_identity(payload: RegisterIdentityRequest, db: Session = Depends(get_db)):
    biometric_hash = _biometric_hash(payload.biometrics)
    fingerprint_hash = _hash_value(payload.biometrics.fingerprint_template)
    aadhaar_hash = _hash_value(payload.biometrics.aadhaar_number)
    dob_hash = _hash_value(payload.biometrics.dob)

    existing = db.query(Identity).filter(Identity.user_id == payload.user_id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Identity already registered")

    tx_hash = None
    if blockchain_client.enabled:
        try:
            tx_hash = blockchain_client.register_identity(biometric_hash, payload.user_id)
        except Exception as exc:
            tx_hash = f"blockchain-registration-failed:{exc}"

    record = Identity(
        user_id=payload.user_id,
        username=payload.username,
        biometric_hash=biometric_hash,
        fingerprint_hash=fingerprint_hash,
        aadhaar_hash=aadhaar_hash,
        dob_hash=dob_hash,
        blockchain_tx=tx_hash,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"status": "registered", "blockchain_tx": tx_hash, "biometric_hash": biometric_hash}


@app.post("/identity/verify")
def verify_identity(payload: VerifyIdentityRequest, db: Session = Depends(get_db)):
    identity = db.query(Identity).filter(Identity.user_id == payload.user_id).first()
    if not identity:
        raise HTTPException(status_code=404, detail="Identity not registered")

    biometric_match = True
    if payload.biometrics:
        biometric_match = _biometric_hash(payload.biometrics) == identity.biometric_hash

    chain_match = False
    if blockchain_client.enabled:
        try:
            chain_match = blockchain_client.verify_identity(identity.biometric_hash, payload.account_handle)
        except Exception:
            chain_match = False

    status = "real" if biometric_match and payload.ml_risk >= 0.45 else "suspicious"
    risk = "low" if payload.ml_risk >= 0.75 else "medium" if payload.ml_risk >= 0.45 else "high"

    log = VerificationLog(
        user_id=payload.user_id,
        account_handle=payload.account_handle,
        status=status,
        risk_level=risk,
        message=f"chain_match={chain_match}",
    )
    db.add(log)
    db.commit()
    return {
        "user_id": payload.user_id,
        "account_handle": payload.account_handle,
        "biometric_match": biometric_match,
        "blockchain_match": chain_match,
        "status": status,
        "risk_level": risk,
    }


@app.get("/identity/{user_id}")
def get_identity(user_id: str, db: Session = Depends(get_db)):
    identity = db.query(Identity).filter(Identity.user_id == user_id).first()
    if not identity:
        raise HTTPException(status_code=404, detail="Identity not found")
    return {
        "user_id": identity.user_id,
        "username": identity.username,
        "biometric_hash": identity.biometric_hash,
        "blockchain_tx": identity.blockchain_tx,
        "created_at": identity.created_at,
    }


@app.get("/logs")
def get_logs(db: Session = Depends(get_db)):
    logs = db.query(VerificationLog).order_by(VerificationLog.created_at.desc()).limit(50).all()
    return [
        {
            "user_id": log.user_id,
            "account_handle": log.account_handle,
            "status": log.status,
            "risk_level": log.risk_level,
            "message": log.message,
            "created_at": log.created_at,
        }
        for log in logs
    ]

