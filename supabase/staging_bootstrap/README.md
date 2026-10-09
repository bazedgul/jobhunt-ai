STAGING ONLY - BOOTSTRAP GUIDE
==============================

Purpose: Recreate missing production public tables on staging BEFORE running migrations 011-019.

WARNING: Do NOT apply these on production. Only use on a fresh staging database.

Steps:
1. Get MISSING tables DDL from production (SQL Editor). Output: bootstrap-production-tables.sql
2. Run bootstrap SQL on staging in correct dependency order (parents first).
3. Verify tables exist.
4. Run supabase db push/migrations 011-019 on staging.
