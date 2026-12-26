#!/usr/bin/env bash
# Proves a backup works: restores it into a NEW database and compares row counts with the live one. It never writes to the live database.
set -euo pipefail; F="${1:?backup file}"; LIVE="${2:?live database}"; T="${3:?new, empty database name}"; [ "$LIVE" != "$T" ] || { echo "The target must be a different database"; exit 1; }
M=(mariadb --defaults-extra-file="${DB_CNF:-/etc/hellokakinada/backup.cnf}"); [ -z "$("${M[@]}" -Ne "select 1 from information_schema.tables where table_schema='$T' limit 1")" ] || { echo "$T is not empty"; exit 1; }
"${M[@]}" -e "create database if not exists \`$T\`"; gunzip -c "$F" | "${M[@]}" "$T"; bad=0
for t in $("${M[@]}" -Ne "select table_name from information_schema.tables where table_schema='$LIVE'"); do a=$("${M[@]}" -Ne "select count(*) from \`$LIVE\`.\`$t\`"); b=$("${M[@]}" -Ne "select count(*) from \`$T\`.\`$t\`"); [ "$a" = "$b" ] || { echo "DIFFERENT $t: live $a, backup $b"; bad=1; }; done
[ $bad = 0 ] && echo "Restore check passed: every table has the same number of rows"; exit $bad
