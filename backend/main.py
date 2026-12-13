from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from routes.contact import router as contact_router
from routes.chat import router as chat_router
from routes.traffic import router as traffic_router
from services import traffic_db
from services.traffic_report import report_loop
import asyncio
import logging
import uvicorn
import os

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="On Dek Solutions API",
    description="Backend API for the On Dek Solutions website",
    version="1.0.0"
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Simplified since everything is on same domain
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)

# Canonical host redirect. Off by default: it only runs when the CANONICAL_HOST
# env var is set (e.g. "www.ondeksolutions.org"). Any request whose Host header
# differs, or that arrived over plain http, gets a 301 to the same path and
# query on https://<canonical host>. (The bare ondeksolutions.org is a Heroku
# domain too, so this is what forwards it to www.)
# /health and /api/* are exempt: health checks keep working, and API calls from
# a page still open on an old host are answered in place (browsers replay a
# redirected POST as a GET, which broke the contact form). Any other non-GET
# request gets a 308 so its method and body survive the redirect.
# Added after CORS so it is the outermost middleware.
@app.middleware("http")
async def canonical_host_redirect(request: Request, call_next):
    canonical_host = os.environ.get("CANONICAL_HOST", "").strip().lower()
    path = request.url.path
    if canonical_host and path != "/health" and not path.startswith("/api/"):
        host = request.headers.get("host", "").strip().lower()
        # Heroku terminates TLS at the router and sets X-Forwarded-Proto
        insecure = request.headers.get("x-forwarded-proto", "").lower() == "http"
        if host != canonical_host or insecure:
            target = f"https://{canonical_host}{request.url.path}"
            if request.url.query:
                target += f"?{request.url.query}"
            status = 301 if request.method in ("GET", "HEAD") else 308
            return RedirectResponse(url=target, status_code=status)
    return await call_next(request)


# Include API routers
app.include_router(contact_router, prefix="/api", tags=["contact"])
app.include_router(chat_router, prefix="/api", tags=["chat"])
app.include_router(traffic_router, prefix="/api", tags=["traffic"])

_background_tasks = []


@app.on_event("startup")
async def start_traffic_report():
    # Nightly traffic email (only does anything when TRAFFIC_REPORT_TIME and DATABASE_URL are set)
    _background_tasks.append(asyncio.create_task(report_loop()))


@app.on_event("shutdown")
async def stop_traffic_report():
    for task in _background_tasks:
        task.cancel()
    traffic_db.close()


# Registered before the catch-all route below, or that route would swallow it
@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "API is operational"}


# Serve React static files (in production)
if os.path.exists("build"):
    app.mount("/static", StaticFiles(directory="build/static"), name="static")

    BUILD_DIR = Path("build").resolve()
    # Browsers must re-check index.html on every visit so a new deploy shows up
    # right away; /static assets have hashed names and can be cached normally.
    NO_CACHE = {"Cache-Control": "no-cache"}
    # Pages kept out of search results (the QR code pages): sent with noindex.
    HIDDEN_PAGES = {"hi", "hey", "meet"}
    # Ethan's contact card (offered on /meet). text/vcard makes an iPhone open
    # "Add to Contacts" instead of showing the file.
    VCARD_HEADERS = {"X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-cache"}

    @app.get("/")
    async def serve_react_app():
        return FileResponse(BUILD_DIR / "index.html", headers=NO_CACHE)


    # Catch all routes: serve real files from the build root (logo, favicon,
    # photo, manifest, og-image...), otherwise the React app for client-side routing
    @app.get("/{path:path}")
    async def serve_react_app_routes(path: str):
        # Don't interfere with API routes
        if path.startswith("api/"):
            return JSONResponse({"detail": "Not found"}, status_code=404)
        candidate = (BUILD_DIR / path).resolve()
        if candidate.is_file() and BUILD_DIR in candidate.parents:
            if candidate.suffix.lower() == ".vcf":
                return FileResponse(candidate, media_type="text/vcard; charset=utf-8", headers=VCARD_HEADERS)
            return FileResponse(candidate)
        headers = dict(NO_CACHE)
        if path.lower().strip("/") in HIDDEN_PAGES:
            headers["X-Robots-Tag"] = "noindex, nofollow"
        return FileResponse(BUILD_DIR / "index.html", headers=headers)
else:
    @app.get("/")
    async def root():
        return {"message": "On Dek Solutions API is running"}


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Global exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8000)),
        reload=True,
        log_level="info"
    )