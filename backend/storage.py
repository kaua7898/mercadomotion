import os

import requests

# `or`, not a default= argument: the platform sets this to "" when it has no value.
STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
APP_NAME = "mercadomotion"

MIME_TYPES = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "gif": "image/gif", "webp": "image/webp",
    "pdf": "application/pdf", "json": "application/json", "txt": "text/plain",
    "zip": "application/zip", "rar": "application/vnd.rar", "7z": "application/x-7z-compressed",
    "aep": "application/octet-stream", "aet": "application/octet-stream", "prproj": "application/octet-stream",
    "mogrt": "application/octet-stream", "jsx": "text/plain", "jsxbin": "application/octet-stream",
    "zxp": "application/octet-stream", "ffx": "application/octet-stream",
    "mp4": "video/mp4", "mov": "video/quicktime", "webm": "video/webm",
}


class StorageError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def storage_key() -> str:
    key = os.environ.get("EMERGENT_STORAGE_KEY")
    if not key:
        raise StorageError(503, "Armazenamento não configurado")
    return key


def _raise_for(resp):
    if resp.status_code < 400:
        return
    msgs = {402: "Armazenamento sem créditos no momento. Tente novamente em alguns minutos.",
            403: "Acesso ao armazenamento desativado para esta conta.",
            404: "Arquivo não encontrado.",
            439: "Limite de armazenamento atingido.",
            503: "Armazenamento temporariamente indisponível."}
    raise StorageError(resp.status_code, msgs.get(resp.status_code, "Falha no armazenamento"))


def put_object(path: str, data: bytes, content_type: str) -> dict:
    resp = requests.put(f"{STORAGE_URL}/objects/{path}",
                        headers={"X-Storage-Key": storage_key(), "Content-Type": content_type},
                        data=data, timeout=120)
    _raise_for(resp)
    return resp.json()


def get_object(path: str) -> tuple:
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": storage_key()}, timeout=60)
    _raise_for(resp)
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")
