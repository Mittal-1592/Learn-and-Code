
import os
from datetime import datetime, timedelta, timezone

import jwt


def create_access_token(user_id: str, role: str) -> str:
    secret_key = os.getenv("JWT_SECRET_KEY")
    algorithm = os.getenv("JWT_ALGORITHM", "HS256")
    expiry_minutes = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
    )

    if not secret_key:
        raise ValueError("JWT_SECRET_KEY is missing")

    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=expiry_minutes
    )

    payload = {
        "sub": user_id,
        "role": role,
        "exp": expires_at
    }

    token = jwt.encode(
        payload,
        secret_key,
        algorithm=algorithm
    )

    return token


def decode_access_token(token: str) -> dict:
    secret_key = os.getenv("JWT_SECRET_KEY")
    algorithm = os.getenv("JWT_ALGORITHM", "HS256")

    if not secret_key:
        raise ValueError("JWT_SECRET_KEY is missing")

    return jwt.decode(
        token,
        secret_key,
        algorithms=[algorithm]
    )
