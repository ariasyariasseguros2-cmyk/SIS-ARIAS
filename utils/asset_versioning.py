"""Versionado automático de los archivos CSS y JavaScript locales."""
import hashlib
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=512)
def _content_hash(path, mtime_ns, ctime_ns, size):
    # La clave del cache cambia cuando el archivo cambia en disco.
    with open(path, 'rb') as archivo:
        return hashlib.sha256(archivo.read()).hexdigest()[:16]


def asset_version(static_folder, filename):
    if not isinstance(filename, str):
        return None
    if Path(filename).suffix.lower() not in ('.css', '.js', '.mjs'):
        return None
    try:
        root = Path(static_folder).resolve()
        path = (root / filename).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            return None
        stat = path.stat()
        return _content_hash(str(path), stat.st_mtime_ns, stat.st_ctime_ns, stat.st_size)
    except (OSError, ValueError):
        return None


def init_asset_versioning(app):
    @app.url_defaults
    def add_asset_version(endpoint, values):
        if endpoint != 'static':
            return
        version = asset_version(app.static_folder, values.get('filename'))
        if version:
            values['v'] = version
