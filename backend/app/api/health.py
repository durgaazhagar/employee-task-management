from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check():
    """Simple liveness check used to confirm the backend is running."""
    return {"status": "ok"}
