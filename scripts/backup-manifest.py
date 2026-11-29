"""Write a recovery inventory to stdout for a quiescent staging directory."""
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
import sys

if len(sys.argv) != 4:
    sys.exit("Usage: python3 scripts/backup-manifest.py STAGE PROJECT_REF MIGRATION_REVISION")
stage = Path(sys.argv[1]).resolve(strict=True)
objects = stage / "storage"
if not objects.is_dir() or not (stage / "database.dump").stat().st_size:
    sys.exit("The recovery point needs a database dump and storage directory.")

def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()

inventory = []
for item in sorted(objects.rglob("*")):
    if item.is_symlink() or not (item.is_file() or item.is_dir()):
        sys.exit("Unexpected entry in archive staging directory.")
    if item.is_file():
        inventory.append({"key": item.relative_to(objects).as_posix(), "sha256": digest(item)})

json.dump({"project": sys.argv[2], "revision": sys.argv[3],
           "capturedAt": datetime.now(timezone.utc).isoformat(),
           "databaseSha256": digest(stage / "database.dump"),
           "bucket": "fakturas-documents", "objects": inventory}, sys.stdout)
