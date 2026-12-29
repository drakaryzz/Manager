from fastapi import APIRouter, Depends, Query

from interfaces.api.dependencies import (get_report_service, get_tables,
                                         require_permission)

router = APIRouter()


@router.get("/reports/summary",
            dependencies=[Depends(require_permission("reports:read"))])
def summary(service=Depends(get_report_service)):
    return service.summary()


@router.get("/audit", dependencies=[Depends(require_permission("audit:read"))])
def audit_log(limit: int = Query(default=100, ge=1, le=1000),
              tables=Depends(get_tables)):
    # Los más recientes primero
    return tables["audit_log"].list()[::-1][:limit]