from fastapi import APIRouter

from app.api import auth, employees, health, owner_dashboard, task_collaboration, tasks

api_router = APIRouter(prefix="/api")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(employees.router)
api_router.include_router(tasks.router)
api_router.include_router(task_collaboration.router)
api_router.include_router(owner_dashboard.router)

# Future routers are added here as they're built, e.g.:
# from app.api import leaves, notifications
# api_router.include_router(leaves.router)
