from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from routes.contact import router as contact_router
from routes.chat import router as chat_router
from routes.analytics import router as analytics_router
import logging
import uvicorn
import os

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="DekDev Portfolio API",
    description="Backend API for the DekDev portfolio website",
    version="1.0.0"
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "*",  # Or be more specific:
        "https://dekdevs.com",
        "https://www.dekdevs.com",
        "http://localhost:3000"
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(contact_router, prefix="/api", tags=["contact"])
app.include_router(chat_router, prefix="/api", tags=["chat"])
app.include_router(analytics_router, prefix="/api", tags=["analytics"])

# Serve React static files (in production)
if os.path.exists("build"):
    # Serve static assets
    app.mount("/static", StaticFiles(directory="build/static"), name="static")


    # Serve individual files from public folder
    @app.get("/logo.png")
    async def serve_logo():
        return FileResponse("build/logo.png")


    @app.get("/professional-photo.jpg")
    async def serve_photo():
        return FileResponse("build/professional-photo.jpg")


    @app.get("/favicon.ico")
    async def serve_favicon():
        return FileResponse("build/favicon.ico")


    @app.get("/manifest.json")
    async def serve_manifest():
        return FileResponse("build/manifest.json")


    # Serve React app for root and all non-API routes
    @app.get("/")
    async def serve_react_app():
        return FileResponse("build/index.html")


    # Catch all other routes and serve React app (for client-side routing)
    @app.get("/{path:path}")
    async def serve_react_app_routes(path: str):
        # Don't interfere with API routes
        if path.startswith("api/"):
            return JSONResponse({"detail": "Not found"}, status_code=404)
        # Return React app for all other routes
        return FileResponse("build/index.html")
else:
    @app.get("/")
    async def root():
        return {"message": "DekDev Portfolio API is running"}


@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "API is operational"}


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