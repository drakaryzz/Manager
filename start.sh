#!/usr/bin/env bash
set -euo pipefail

RESET="\033[0m"
CYAN="\033[36m"
MAGENTA="\033[35m"
YELLOW="\033[33m"

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$ROOT/backend"
FRONTEND_DIR="$ROOT/frontend"
LOG_DIR="$ROOT/logs"
mkdir -p "$LOG_DIR"

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  echo -e "\n${YELLOW}[system] Deteniendo servicios...${RESET}"
  [[ -n "$BACKEND_PID" ]] && kill "$BACKEND_PID" 2>/dev/null || true
  [[ -n "$FRONTEND_PID" ]] && kill "$FRONTEND_PID" 2>/dev/null || true
  wait 2>/dev/null || true
  echo -e "${YELLOW}[system] Listo.${RESET}"
  exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# ── Backend ──
echo -e "${CYAN}[backend] Iniciando FastAPI...${RESET}"
(
  cd "$BACKEND_DIR"
  source .venv/bin/activate
  uvicorn interfaces.api.main:app --host 127.0.0.1 --port 8000 --reload \
    | sed "s/^/$(printf "${CYAN}[backend]${RESET} ")/"
) > "$LOG_DIR/backend.log" 2>&1 &
BACKEND_PID=$!

echo -e "${YELLOW}[system] Esperando backend en :8000...${RESET}"
for i in {1..30}; do
  if curl -sf http://127.0.0.1:8000/docs >/dev/null 2>&1; then
    echo -e "${CYAN}[backend] Listo.${RESET}"
    break
  fi
  sleep 1
done

# ── Frontend ──
echo -e "${MAGENTA}[frontend] Iniciando Vite...${RESET}"
(
  cd "$FRONTEND_DIR"
  npm run dev \
    | sed "s/^/$(printf "${MAGENTA}[frontend]${RESET} ")/"
) > "$LOG_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!

echo -e "${YELLOW}[system] ═══════════════════════════════════════${RESET}"
echo -e "${CYAN}[backend]${RESET}  http://127.0.0.1:8000/docs"
echo -e "${MAGENTA}[frontend]${RESET} http://localhost:5173"
echo -e "${YELLOW}[system] Logs en: $LOG_DIR/${RESET}"
echo -e "${YELLOW}[system] Ctrl+C para detener todo.${RESET}"
echo -e "${YELLOW}[system] ═══════════════════════════════════════${RESET}"

wait