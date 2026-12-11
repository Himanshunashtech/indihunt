# IndiHunt Backend Analysis: Last 3 Months of Supabase Data vs. Cloudflare $5 Workers Paid Plan

**Report Date:** December 11, 2026  
**Target Project:** `indihunt` (`jfrliyluipjnffjrztfv`, `ap-south-1`, PostgreSQL 17.6)

---

## 1. Executive Summary

IndiHunt's live Supabase usage over the past three months (September 11 – December 11, 2026) sits well below both Supabase Pro ($25/month) and Cloudflare Workers Paid ($5/month) limits. Your PostgreSQL database is **36 MB** across 48 tables, and Storage holds **1,839 files totaling ~98 MB**. On pure storage and request volume, Cloudflare's $5/month plan (with D1's 5 GB allowance and R2's 10 GB free tier) handles IndiHunt with over 99% headroom.

However, migrating off Supabase is **not a drop-in swap**. While IndiHunt uses **0** Supabase Edge Functions, the database relies on **33 custom PL/pgSQL functions**, **18 triggers**, **153 Row-Level Security (RLS) policies**, **10 PostgreSQL extensions** (`vector`, `pg_trgm`, `pg_cron`, `pg_net`), and **Supabase Auth**. Saving $20/month requires rewriting that database logic into TypeScript inside Cloudflare Workers.

---

## 2. Live Supabase Audit (Total & Last 3 Months)

### Database Footprint & 3-Month Growth

Direct queries against `jfrliyluipjnffjrztfv` show accelerating but lightweight growth over the past 90 days:

| Metric / Table | Total (All-Time) | Last 3 Months | Table Size |
|---|---:|---:|---:|
| **Database Size** | **36 MB** (`37,563,539` B) | — | 48 tables |
| **Auth Users** | **276** | **239** (86.6%) | — |
| **Active Users (3m sign-in)** | — | **257** | — |
| **Products (`products`)** | **646** | **326** (50.5%) | 5,104 kB |
| **Notifications (`notifications`)** | **2,780** | **1,235** (44.4%) | 2,072 kB |
| **Product Views (`views`)** | **11,578** | **6,241** (53.9%) | 2,008 kB |
| **Upvotes (`upvotes`)** | **2,153** | **561** (26.1%) | 1,912 kB |
| **User Profiles (`profiles`)** | **276** | — | 712 kB |
| **Ad Events (`ad_events`)** | **1,861** | **1,283** (68.9%) | 440 kB |
| **Comments (`comments`)** | **192** | **137** (71.4%) | 328 kB |
| **Streak History (`user_streak_history`)** | **623** | **413** (66.3%) | 224 kB |
| **Threads (`threads`)** | **13** | **2** | 232 kB |
| **Reviews (`reviews`)** | **10** | **3** | 128 kB |
| **Pacts (`pacts`)** | **124** | **27** | 80 kB |

**Monthly Signup & Launch Trend (Last 3 Months):**
- **September 11–30, 2026:** 20 new users, 59 products launched
- **October 2026:** 54 new users, 83 products launched
- **November 2026:** 92 new users, 84 products launched
- **December 1–11, 2026:** 73 new users, 100 products launched (on pace for ~270 products this month)

### Storage Buckets (`storage.objects`)

| Bucket | Total Files | Total Size | Last 3 Months Files | Last 3 Months Size |
|---|---:|---:|---:|---:|
| `products` | 1,813 | 94 MB | 908 | 36.2 MB |
| `billboard-ads` | 17 | 3.1 MB | 13 | 294 kB |
| `story-images` | 8 | 669 kB | 0 | 0 B |
| `resumes` | 1 | 70 kB | 1 | 70 kB |
| **Total** | **1,839** | **~98 MB** | **922** | **~36.5 MB** |

### Auth, Realtime, and Traffic Profile

- **Auth Providers (`auth.identities`):** 253 Google OAuth, 21 GitHub OAuth, 3 Email/Password.
- **API & Worker Traffic (24h snapshot):** Before caching fixes, Supabase logged **22,300** API Gateway requests/day (~670k/month), **1,200** Auth checks, **1,400** Storage reads, and **449** Realtime connections, while Cloudflare's `indihunt` Worker logged **14,734** invocations/day. After restoring Next.js ISR and Cloudflare Edge Caching, `/rest/v1/products` traffic dropped ~50% and schema `400` errors hit zero.

---

## 3. Head-to-Head: Your Usage vs. Cloudflare $5 Plan

| Resource | IndiHunt Projected Monthly Usage | Cloudflare $5 Plan Allowance | Headroom |
|---|---:|---:|---|
| Worker Requests | ~442k/month | 10,000,000/month | 95.6% free |
| D1 Storage | **36 MB** (+~10 MB/mo) | 5 GB included (10 GB max) | 99.3% free |
| D1 Rows Read | ~5M–20M/month (cached) | 25,000,000,000/month | 99.9% free |
| D1 Rows Written | <50k/month | 50,000,000/month | 99.9% free |
| R2 Storage | **98 MB** (+~12 MB/mo) | 10 GB free/month | 99.0% free |
| R2 Operations | ~45k reads, <1k writes/mo | 10M Class B, 1M Class A | 99.5% free |
| R2 Egress | Free | Unlimited free | $0 |
| KV / Caching | Supplements Redis | 10M reads, 1M writes | Included |

IndiHunt could grow **20x to 50x** and stay inside Cloudflare's **$5/month** base plan with **zero** overage charges.

---

## 4. Migration Complexity (Supabase Dependencies Found)

Querying `pg_catalog` shows heavy PostgreSQL coupling that requires refactoring for D1 (SQLite):

1. **18 Triggers & 33 PL/pgSQL Functions:** Core flows live inside Postgres—`toggle_product_upvote`, `record_view`, `handle_new_user`, `handle_upvote_changes`, `handle_comment_changes`, `handle_upvote_notification`, `handle_comment_notification`, `promote_scheduled_products`, `process_scheduled_product_deletions`, `track_product_previous_slug`, `update_user_streak`, and `protect_payments_table`. All must be rewritten in TypeScript API routes and D1 batches.
2. **153 RLS Policies Across 48 Tables:** Client queries using `supabase.from(...)` must move behind authenticated Worker/API routes with manual authorization checks.
3. **Extensions & Array Columns:** IndiHunt uses `pg_trgm`, `vector` (`pgvector`), `pgcrypto`, `pg_net`, and `text[]` arrays (`tags`, `previous_slugs`, `badges`). SQLite/D1 requires JSON columns or join tables, plus Vectorize if semantic search is used.
4. **Scheduled Jobs (`pg_cron`):** One active job (`daily-digest-newsletter-10am-ist`, `30 4 * * *`) maps directly to a Worker Cron Trigger.
5. **Auth & Realtime:** Replacing 276 users (mostly Google/GitHub OAuth) requires Better Auth or Auth.js on D1 plus an email provider; replacing ~449 daily Realtime connections requires Durable Objects or polling.

---

## 5. Verdict & Recommended Path

Moving from Supabase Pro ($25/month) to Cloudflare Workers Paid ($5/month + D1 + R2 + Cron Triggers) saves **$20/month ($240/year)**. However, at **36 MB** of DB data and **98 MB** of files, staying on **Supabase Free ($0/month)**—now that ISR and edge caching cut your API spikes—is the lowest-effort option. If you still want zero-Supabase independence without losing uptime:

1. **Phase 1:** Migrate the 1,839 files (98 MB) from Supabase Storage to **Cloudflare R2** ($0/month).
2. **Phase 2:** Move `daily-digest-newsletter-10am-ist` to a Worker Cron Trigger and route remaining browser `supabase.from(...)` calls through `/t/*` API routes.
3. **Phase 3:** Migrate the 36 MB Postgres schema to **D1** (porting the 33 functions/18 triggers to TypeScript), replace Supabase Auth with **Better Auth**, and use polling or Durable Objects for live notifications.
