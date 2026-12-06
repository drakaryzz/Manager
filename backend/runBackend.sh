#!/usr/bin/env bash
cd "$(dirname "$0")/backend"
../.venv/bin/uvicorn interfaces.api.main:app --reload