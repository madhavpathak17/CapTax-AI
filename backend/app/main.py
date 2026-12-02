from contextlib import asynccontextmanager
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Response

from app.database.connection import (
    connect_to_database,
    check_database_connection,
    close_database_connection,
)
from app.ML.router import router as ml_router

from app.routes.auth import (
    router as auth_router,
)

from app.routes.transactions import (
    router as transactions_router,
)

from app.routes.capital_gains import (
    router as capital_gains_router,
)

from app.routes.foreign_assets import (
    router as foreign_assets_router,
)

from app.routes.dashboard import (
    router as dashboard_router,
)

from app.routes.fx import (
    router as fx_router,
)

from app.routes.tax_analytics import (
    router as tax_analytics_router,
)
from app.routes.preferences import router as preferences_router
from app.routes.chatbot import router as chatbot_router


logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        connect_to_database()
    except Exception as error:
        logger.error(
            "Database startup check failed (%s).",
            type(error).__name__,
        )
    try:
        yield
    finally:
        close_database_connection()


def _configured_cors_origins():
    configured_origins = os.getenv("CORS_ORIGINS")
    if configured_origins is None:
        configured_origins = (
            "http://localhost:5173,http://127.0.0.1:5173"
        )

    return [
        origin.strip().rstrip("/")
        for origin in configured_origins.split(",")
        if origin.strip()
    ]


app = FastAPI(
    title="CapTax AI API",
    description=(
        "Multi-Broker Capital Gains & "
        "Foreign Asset Tax Disclosure Engine"
    ),
    version="1.0.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=_configured_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router)
app.include_router(transactions_router)
app.include_router(capital_gains_router)
app.include_router(foreign_assets_router)
app.include_router(dashboard_router)
app.include_router(fx_router)
app.include_router(tax_analytics_router)
app.include_router(ml_router)
app.include_router(preferences_router)
app.include_router(chatbot_router)

@app.get("/")
def root():
    return {
        "message": "CapTax AI API is running",
        "status": "success",
    }


@app.get("/health")
def health_check(response: Response):
    database_status = check_database_connection()
    if not database_status:
        response.status_code = 503

    return {
        "status": "healthy" if database_status else "unhealthy",
        "service": "CapTax AI API",
        "database": (
            "connected"
            if database_status
            else "disconnected"
        ),
    }