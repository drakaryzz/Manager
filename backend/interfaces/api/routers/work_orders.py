from fastapi import APIRouter, Depends

from interfaces.api.dependencies import get_work_order_service, require_permission
from interfaces.api.schemas.operations import WorkOrderCreate, WorkOrderStatus

router = APIRouter()
READ = [Depends(require_permission("orders:read"))]
WRITE = [Depends(require_permission("orders:write"))]


@router.post("", status_code=201, dependencies=WRITE)
def create_order(data: WorkOrderCreate, service=Depends(get_work_order_service)):
    return service.create(**data.model_dump())


@router.get("", dependencies=READ)
def list_orders(service=Depends(get_work_order_service)):
    return service.list()


@router.get("/{order_id}", dependencies=READ)
def get_order(order_id: int, service=Depends(get_work_order_service)):
    return service.get(order_id)


@router.patch("/{order_id}/status", dependencies=WRITE)
def change_order_status(order_id: int, data: WorkOrderStatus,
                        service=Depends(get_work_order_service)):
    return service.change_status(order_id, data.status)