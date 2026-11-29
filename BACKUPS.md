# Controlled-release backup and recovery

The recovery workflow tests an encrypted PostgreSQL and PDF snapshot with synthetic records and a temporary age identity. Its simulated offsite directory exercises retrieval from ciphertext on the disposable runner. Enable the operational schedule only after an operator verifies an independently administered destination, key custody and the production source.

## Ownership and proposed targets

| Decision | Proposed controlled-release policy |
| --- | --- |
| Recovery point | Complete one daily capture and another before a production migration. Target at most 24 hours of data loss. |
| Recovery time | Target service restoration within four hours of the incident decision. Measure actual time with a representative dataset. |
| Retention | Retain daily encrypted snapshots for 30 days. Configure expiration for current and historical object versions after the retention period. Approve regional, contractual and deletion requirements before adoption. |
| Custody | Name a backup owner and an independent recovery custodian. Keep the age private identity in a recovery vault with a separately protected emergency copy. The writer receives only the verified public recipient. |
| Destination | Use an approved private, versioned offsite bucket in a separate administrative account. Restrict writes to unique keys. Enable immutable retention under the approved policy. Give the writer no deletion or retention-management privileges. Use a separate read-only retrieval role. |
| Monitoring | Alert the named on-call contact on capture, upload, integrity or expiration failures and on the absence of a completed daily snapshot. Record the last verified UTC recovery point and receipt outside the bucket. |
| Rehearsal | Every month, and after key, schema or storage changes, retrieve a retained copy with the recovery role and restore it into an isolated empty project. Record actual recovery point, duration and reconciliation results. |

The launch owner must approve these targets and exercise the complete offsite path before collecting customer data. Changes to encryption keys require a new verified backup with the new recipient. Keep previous recovery identities available until their last retained snapshot expires.

## Capture and seal

Use an operator host with a private encrypted scratch volume, Linux, Python 3.11+, PostgreSQL client tools matching the server, rclone and age. Keep database and storage read credentials in protected service configuration. Verify the source PostgreSQL service and source Storage remote both identify the approved project. Separate database and object exports need a shared recovery point. Quiesce application, authentication and storage writes, drain in-flight work, and confirm the freeze before taking the dump. Restore normal access after the snapshot and read-back complete. [Supabase backup scope](https://supabase.com/docs/guides/platform/backups)

The following capture commands run under the approved identities. Set `STAGE` to a new empty directory on the scratch volume, `SEALED` to a new file ending in `.tar.age` outside that directory, and `RECIPIENT` to the verified public age recipient. Set `PROJECT_REF` and `REVISION` from the approved project and deployed migration commit. Confirm the checked-in migrations match the source. `SOURCE_REMOTE` is the read-only rclone remote mapped to the source Supabase S3 endpoint. The current application has one private bucket.

```bash
set -euo pipefail
umask 077
mkdir -m 700 -- "$STAGE"
mkdir -m 700 -- "$STAGE/storage"
pg_dump --dbname="service=$PGSERVICE" --format=custom --data-only \
  --table=auth.users --table=auth.identities --table='public.*' --table='private.*' \
  --exclude-table-data=private.pdf_render_budget --file="$STAGE/database.dump"
pg_restore --list "$STAGE/database.dump" >/dev/null
rclone copy "$SOURCE_REMOTE:fakturas-documents" "$STAGE/storage"
rclone check --download "$SOURCE_REMOTE:fakturas-documents" "$STAGE/storage"
python3 scripts/backup-manifest.py "$STAGE" "$PROJECT_REF" "$REVISION" > "$STAGE/snapshot.json"
bash scripts/seal-backup.sh "$STAGE" "$RECIPIENT" "$SEALED"
```

The snapshot covers current email-sign-in identities, tenant records, numbering, audit history and private archive bytes. Record the source Auth configuration, template revision, redirect allowlist and deployed application SHA separately. Keep signing secrets in the designated secrets vault. Revalidate capture scope before enabling new identity factors, buckets or providers. [age encryption](https://github.com/FiloSottile/age) · [Supabase Storage S3 compatibility](https://supabase.com/docs/guides/storage/s3/compatibility)

## Transfer and verify

The PDF quota's short-lived client tags and environment binding are excluded from the dump. Initialize the destination's binding independently, then verify a synthetic PDF render in its approved environment before accepting traffic.

Choose an approved `OFFSITE_OBJECT` remote path with the UTC timestamp and a unique backup ID. Use the vault-backed writer role for upload. Use the independently scoped retrieval role and its remote path `READBACK_OBJECT` for verification. Require the same destination account, bucket and object version on read-back. Record the encrypted file's SHA-256, object version, retention expiry, project, migration commit and capture time in a protected operations ledger.

```bash
set -euo pipefail
rclone copyto --immutable "$SEALED" "$OFFSITE_OBJECT"
expected=$(sha256sum < "$SEALED")
retrieved=$(rclone cat "$READBACK_OBJECT" | sha256sum)
test "$expected" = "$retrieved"
```

Record success only after retrieval, digest comparison and retention verification. Restrict access to plaintext staging throughout. Destroy the disposable scratch volume or its encryption key according to the host provider's policy after completion or failure. Never send a dump, recovery identity or plaintext inventory to GitHub artifacts.

## Restore and reconcile

Verify the encrypted digest and version against the operations ledger. Copy the ciphertext into an isolated environment with encrypted scratch storage. Recover the age identity from the independent vault. Decrypt fully before extracting, and stop on any authentication failure. Keep the private identity out of shell history by passing its file path. [age decryption](https://github.com/FiloSottile/age)

```bash
set -euo pipefail
umask 077
age -d -i "$IDENTITY_FILE" -o "$RESTORE_DIR/snapshot.tar" "$SEALED"
mkdir -m 700 -- "$RESTORE_DIR/extracted"
tar -C "$RESTORE_DIR/extracted" -xf "$RESTORE_DIR/snapshot.tar" --no-same-owner --no-same-permissions
```

Verify the authenticated snapshot's project and revision. Recompute the database and every object digest against its inventory, including key names and total count. Create a separate project at the recorded migration revision. Restore the database transactionally, restore each private object at its original key, then check sign-in, RLS with two identities, permissions, document totals and numbering, PDF digests and access restrictions. Reconcile changes since the snapshot, including customer deletions, before reopening access. Record unrecoverable writes and obtain an explicit cutover decision. [Application recovery drill](ARCHITECTURE.md#recovery-procedure)
