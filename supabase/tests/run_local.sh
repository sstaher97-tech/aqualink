#!/usr/bin/env bash
# Runs the migration and the rule tests on a throwaway local PostgreSQL 15/16 (needs btree_gist).
# Usage: PGHOST=... PGPORT=... PGUSER=postgres bash supabase/tests/run_local.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB=aquanex_test
psql -q -c "drop database if exists $DB" -c "create database $DB"
psql -q -d $DB -v ON_ERROR_STOP=1 -f local/supabase_stub.sql
for f in migrations/*.sql; do psql -q -d $DB -v ON_ERROR_STOP=1 -f "$f"; done
for t in tests/rules_test.sql tests/rules_children_test.sql tests/rules_wilayas_test.sql; do psql -q -d $DB -v ON_ERROR_STOP=1 -f "$t" 2>&1 | grep -E "PASS|FAIL|ERROR"; done
