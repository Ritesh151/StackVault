"""FastAPI application entry point and configuration."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pymongo.errors import PyMongoError

from app.api.v1.router import api_v1_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.database.client import db_manager
from app.database.indexes import ensure_indexes
from app.middleware.security_headers import SecurityHeadersMiddleware

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Connect to MongoDB and ensure indexes on startup; close on shutdown."""
    settings = get_settings()
    try:
        await db_manager.connect(settings)
        await ensure_indexes(db_manager.get_database())
        logger.info("Connected to MongoDB and verified database indexes.")
    except PyMongoError as exc:
        logger.error("MongoDB initialization failed on startup: %s", exc)

    try:
        yield
    finally:
        await db_manager.close()


def create_application(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    resolved_settings = settings or get_settings()

    app = FastAPI(
        title=resolved_settings.APP_NAME,
        version=resolved_settings.APP_VERSION,
        docs_url="/docs" if resolved_settings.ENVIRONMENT != "production" else None,
        redoc_url="/redoc" if resolved_settings.ENVIRONMENT != "production" else None,
        openapi_url="/openapi.json"
        if resolved_settings.ENVIRONMENT != "production"
        else None,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "Accept"],
    )
    app.add_middleware(SecurityHeadersMiddleware)

    register_exception_handlers(app)
    app.include_router(api_v1_router, prefix="/api/v1")

    return app


app = create_application()
