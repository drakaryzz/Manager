from fastapi import APIRouter, Depends, status

from app.users.user_service import UserManager
from domain.users.user import User
from infrastructure.security.tokens import create_access_token
from interfaces.api.dependencies import get_current_user, get_user_manager, require_admin, ROLE_PERMISSIONS
from interfaces.api.schemas.users import LoginRequest, TokenOut, UserCreate, UserOut, UserUpdate
from interfaces.api.dependencies import require_permission

# /auth: login and current session (it is included in main.py with the prefix /auth)
auth_router = APIRouter()

# /users: user management, only for administrators (prefix /users)
router = APIRouter()


def _to_out(user: User) -> UserOut:
    return UserOut(username=user.username, role=user.role)


@auth_router.post("/login", response_model=TokenOut)
def login(payload: LoginRequest, manager: UserManager = Depends(get_user_manager)):
    # AuthenticationError (401) is raised by the service if the data is not valid
    user = manager.authenticate(payload.username, payload.password)
    return TokenOut(access_token=create_access_token(user.username), user=_to_out(user))


@auth_router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return _to_out(user)

@auth_router.get("/permissions", response_model=list[str])
def my_permissions(user: User = Depends(get_current_user)):
    return sorted(ROLE_PERMISSIONS.get(user.role, set()))

@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate,
                _admin: User = Depends(require_admin),
                manager: UserManager = Depends(get_user_manager)):
    return _to_out(manager.create(payload.username, payload.password, payload.role))


@router.get("", response_model=list[UserOut])
def list_users(_admin: User = Depends(require_admin),
               manager: UserManager = Depends(get_user_manager)):
    return [_to_out(u) for u in manager.list_all()]

@router.patch("/{username}", response_model=UserOut)
def update_user(username: str, payload: UserUpdate,
                _admin: User = Depends(require_permission("users:manage")),
                manager: UserManager = Depends(get_user_manager)):
    return _to_out(manager.update(username, payload.role, payload.password))
 
 
@router.delete("/{username}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(username: str,
                admin: User = Depends(require_permission("users:manage")),
                manager: UserManager = Depends(get_user_manager)):
    manager.delete(username, admin.username)