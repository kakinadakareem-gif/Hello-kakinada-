#!/usr/bin/env bash
# Nightly backup: database, plus photos when they are stored on this server. Copies off-site when BACKUP_REMOTE (an rclone target) is set.
set -euo pipefail; umask 077
: "${DB_NAME:?}" "${BACKUP_DIR:?}"; KEEP_DAYS="${KEEP_DAYS:-14}"; TS=$(date +%Y%m%d-%H%M%S); mkdir -p "$BACKUP_DIR"; F="$BACKUP_DIR/$DB_NAME-$TS.sql.gz"
mariadb-dump --defaults-extra-file="${DB_CNF:-/etc/hellokakinada/backup.cnf}" --single-transaction --routines --hex-blob "$DB_NAME" | gzip > "$F.part"; gzip -t "$F.part"; mv "$F.part" "$F"
[ -n "${UPLOAD_DIR:-}" ] && [ -d "$UPLOAD_DIR" ] && tar -czf "$BACKUP_DIR/media-$TS.tar.gz" -C "$UPLOAD_DIR" .
[ -n "${BACKUP_REMOTE:-}" ] && rclone copy "$BACKUP_DIR" "$BACKUP_REMOTE" --max-age 25h
find "$BACKUP_DIR" -type f \( -name '*.sql.gz' -o -name 'media-*.tar.gz' \) -mtime "+$KEEP_DAYS" -delete; echo "$F"
