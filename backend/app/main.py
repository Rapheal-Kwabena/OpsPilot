import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import auth, workflows
from app.config import settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

# Allowed frontend origins (extend as needed for production)
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:4173",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:4173",
    settings.frontend_url,
    settings.frontend_url.rstrip("/"),
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 OpsPilot API starting up")
    yield
    logger.info("🛑 OpsPilot API shutting down")


app = FastAPI(
    title="OpsPilot API",
    description="AI Workflow Automation System — processes documents with specialized AI agents.",
    version="1.1.0",
    lifespan=lifespan,
)

# CORS — restrict to known frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in ALLOWED_ORIGINS if o],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(workflows.router)


@app.get("/health", tags=["system"])
async def health():
    return {"status": "ok", "version": "1.1.0"}


@app.get("/", tags=["system"])
async def root():
    return {"message": "OpsPilot API is running", "docs": "/docs"}
