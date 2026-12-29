"""Health check schema."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class HealthCheckData(BaseModel):
    """Payload returned by GET /api/v1/health."""

    status: Literal["healthy", "unhealthy"]
    database: Literal["connected", "disconnected"]
    environment: str
    version: str
    timestamp: datetime
