"""CLI script to initialize the first administrator account from environment variables.

Usage:
    python -m scripts.seed_admin
    python -m scripts.seed_admin --reset-password
"""

import argparse
import asyncio
import sys

from pydantic import ValidationError
from pymongo.errors import PyMongoError

from app.core.config import get_settings
from app.database.client import db_manager
from app.services.admin_seed_service import seed_initial_admin


async def _run(reset_password: bool) -> int:
    try:
        settings = get_settings()
    except ValidationError as exc:
        print(f"Configuration error: {exc}", file=sys.stderr)
        return 1

    try:
        await db_manager.connect(settings)
        outcome = await seed_initial_admin(
            database=db_manager.get_database(),
            settings=settings,
            reset_password=reset_password,
        )
    except ValueError as exc:
        print(f"Admin seed validation failed: {exc}", file=sys.stderr)
        return 1
    except PyMongoError as exc:
        print(f"Database error during admin seed: {exc}", file=sys.stderr)
        return 1
    finally:
        await db_manager.close()

    if outcome == "created":
        print(f"Initial admin created for {settings.ADMIN_EMAIL}.")
    elif outcome == "updated":
        print(f"Admin credentials updated for {settings.ADMIN_EMAIL}.")
    else:
        print(f"Admin account already exists for {settings.ADMIN_EMAIL}; no changes made.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Seed the initial admin user from environment variables."
    )
    parser.add_argument(
        "--reset-password",
        action="store_true",
        help="Update the existing admin password from ADMIN_PASSWORD.",
    )
    args = parser.parse_args()
    return asyncio.run(_run(reset_password=args.reset_password))


if __name__ == "__main__":
    raise SystemExit(main())
