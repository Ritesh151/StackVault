"""Async PyMongo client manager with graceful connection handling."""

import logging
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.core.config import Settings
from app.core.exceptions import DatabaseUnavailableError

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Manages an async PyMongo client and database reference."""

    def __init__(self) -> None:
        self._client: AsyncMongoClient | None = None
        self._database: AsyncDatabase | None = None

    async def connect(self, settings: Settings) -> None:
        """Initialize the AsyncMongoClient and verify connectivity."""
        self._client = AsyncMongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=settings.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
            connectTimeoutMS=settings.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
            tz_aware=True,
        )
        self._database = self._client[settings.MONGODB_DATABASE]
        await self._database.command("ping")

    async def close(self) -> None:
        """Close the MongoDB client connection cleanly."""
        if self._client is not None:
            await self._client.close()
            self._client = None
            self._database = None

    def get_database(self) -> AsyncDatabase:
        """Return the active AsyncDatabase or raise DatabaseUnavailableError."""
        if self._database is None:
            raise DatabaseUnavailableError()
        return self._database

    async def ping(self) -> bool:
        """Check whether MongoDB responds to ping."""
        if self._database is None:
            return False
        try:
            result = await self._database.command("ping")
            return bool(result.get("ok") == 1)
        except PyMongoError as exc:
            logger.warning("MongoDB ping failed: %s", exc)
            return False


db_manager = DatabaseManager()
