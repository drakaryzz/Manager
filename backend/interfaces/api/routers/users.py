from fastapi import APIRouter, Depends, status

from app.users.user_service import UserManager
from domain.users.user import User
from infrastructure.security.tokens import create_access_token
from interfaces.api.dependencies import get_current_user, get_user_manager, require_admin
from interfaces.api.schemas.users import LoginRequest, TokenOut, UserCreate, UserOut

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


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate,
                _admin: User = Depends(require_admin),
                manager: UserManager = Depends(get_user_manager)):
    return _to_out(manager.create(payload.username, payload.password, payload.role))


@router.get("", response_model=list[UserOut])
def list_users(_admin: User = Depends(require_admin),
               manager: UserManager = Depends(get_user_manager)):
    return [_to_out(u) for u in manager.list_all()]