from fastapi import APIRouter
from pydantic import BaseModel
from typing import Any, Dict
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class AnalyticsEvent(BaseModel):
    event: str
    data: Dict[str, Any] = {}

@router.post("/analytics/page_view")
async def track_page_view(event: AnalyticsEvent):
    """Simple analytics endpoint for page views"""
    logger.info(f"Page view: {event.event} - {event.data}")
    return {"status": "success", "message": "Page view tracked"}

@router.post("/analytics/page_exit")
async def track_page_exit(event: AnalyticsEvent):
    """Simple analytics endpoint for page exits"""
    logger.info(f"Page exit: {event.event} - {event.data}")
    return {"status": "success", "message": "Page exit tracked"}

@router.post("/analytics/event")
async def track_event(event: AnalyticsEvent):
    """Simple analytics endpoint for general events"""
    logger.info(f"Event: {event.event} - {event.data}")
    return {"status": "success", "message": "Event tracked"}