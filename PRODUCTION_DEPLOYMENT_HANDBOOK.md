# Reviral — Production Deployment & Operations Handbook

> **Last Updated**: November 11, 2026  
> **Status**: Verified & Live in Production  
> **Primary Domain**: [https://reviral.in](https://reviral.in)  
> **API Domain**: [https://api.reviral.in](https://api.reviral.in)  

---

## 1. Executive Summary & Live Endpoints

Reviral is a video monetization platform connecting brands and video editors. The production environment is deployed on a dedicated Hostinger KVM 2 VPS running Ubuntu 24.04 LTS, orchestrated via Coolify v4.7.3 with Traefik automatic SSL, managed Supabase PostgreSQL & Auth, and Cloudinary media delivery.

| Service | Endpoint URL | Health Status | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Web** | [https://reviral.in](https://reviral.in) | `200 OK` (HTTP/2) | Next.js 15 Landing & App |
| **Frontend Alias** | [https://www.reviral.in](https://www.reviral.in) | `200 OK` (HTTP/2) | Canonical domain alias |
| **Backend REST API** | [https://api.reviral.in](https://api.reviral.in) | `200 OK` (HTTP/2) | Express.js + Prisma ORM |
| **API Health Check** | [https://api.reviral.in/health](https://api.reviral.in/health) | `200 OK` | Service uptime verification |
| **Coolify PaaS** | `http://187.127.189.107:8000` | Active | Container & SSL Orchestration |
| **Database & Auth** | Supabase Project (`coqdajjxknttxmfoumkg`) | Active | PostgreSQL 16 + Auth |

---

## 2. Infrastructure Architecture

```
                       [ Internet Traffic ]
                                │
               ┌────────────────┴────────────────┐
               ▼                                 ▼
      https://reviral.in               https://api.reviral.in
               │                                 │
               └────────────────┬────────────────┘
                                │
         [ Hostinger KVM 2 VPS: 187.127.189.107 (Mumbai) ]
                                │
                   [ Traefik Reverse Proxy ]
               (Automatic Let's Encrypt SSL/TLS)
                                │
       ┌────────────────────────┴────────────────────────┐
       │ Docker Bridge Network                           │
       ▼                                                 ▼
[ reviral-web Container ]                     [ reviral-api Container ]
• Next.js 15 (Node 22)                        • Express + Prisma (Node 22)
• Port 3000                                   • Port 4000
       │                                                 │
       └────────────────────────┬────────────────────────┘
                                │
               ┌────────────────┴────────────────┐
               ▼                                 ▼
    [ Supabase PostgreSQL & Auth ]       [ Cloudinary CDN ]
    • db.coqdajjxknttxmfoumkg...         • Video & Image storage
```

---

## 3. Server & DNS Configuration

### 3.1 VPS Host Details
* **Provider**: Hostinger
* **Plan**: KVM 2 VPS
* **Hostname**: `srv2123481.hstgr.cloud`
* **Public IPv4**: `187.127.189.107`
* **Region**: Mumbai, India (`ap-south-1`)
* **Operating System**: Ubuntu 24.04 LTS (Kernel 6.8.0)
* **Docker Version**: 29.9.2 (with BuildKit)
* **Coolify Version**: v4.7.3

### 3.2 DNS Records (Hostinger DNS Zone for `reviral.in`)
| Type | Host | Points To / Value | TTL | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **A** | `@` | `187.127.189.107` | 300 | Root domain |
| **CNAME** | `www` | `reviral.in` | 300 | WWW subdomain |
| **A** | `api` | `187.127.189.107` | 300 | Backend REST API |

---

## 4. Git Repositories Strategy

To safeguard existing test deployments while isolating production:

| Remote Name | Repository URL | Purpose | Branch |
| :--- | :--- | :--- | :--- |
| `origin` | `https://github.com/shahidmhd/Creatorflow-.git` | Development & Test | `main` |
| `production` | `https://github.com/reviralbusinesstech-sys/Reviral.git` | Production Deployment | `main` |

### How to Push Code to Production:
```bash
# Push directly to company production repository
git push production main
```

---

## 5. Coolify Resource Specifications

### 5.1 Backend Service: `reviral-api`
* **Resource Type**: Public/Private Git Repository (via GitHub App `reviral-deployer`)
* **Build Pack**: `Nixpacks`
* **Base Directory**: `/`
* **Watch Paths**: `apps/api/**`
* **Port**: `4000`
* **Domain**: `https://api.reviral.in`
* **Build Command**:
  ```bash
  pnpm install && pnpm --filter @creatorflow/api prisma:generate && pnpm --filter @creatorflow/api build
  ```
* **Start Command**:
  ```bash
  pnpm --filter @creatorflow/api exec prisma db push --accept-data-loss && pnpm --filter @creatorflow/api start
  ```
* **Environment Variables**:
  ```env
  # coolify: runtime=false
  NIXPACKS_NODE_VERSION=22

  NODE_ENV=production
  PORT=4000
  DATABASE_URL=postgresql://postgres:KvoSgNrFRyE3DFxJ@db.coqdajjxknttxmfoumkg.supabase.co:5432/postgres
  APP_URL=https://reviral.in
  CORS_ORIGIN=*

  # Supabase Auth
  SUPABASE_URL=https://coqdajjxknttxmfoumkg.supabase.co
  SUPABASE_ANON_KEY=sb_publishable_b-QPCcyvX6UabW-h8bP-tg_Fvb8ieBr
  SUPABASE_JWT_SECRET=umMsINXBnwe3FjulH/2W06o/Y1AIEKw5Oi3A27p9LFwZ4rVBraiF6zIz1+kOcfM4gbHwNxon+Z98UQwdFXNUXQ==

  # Cloudinary Media
  CLOUDINARY_CLOUD_NAME=fl6igwvb
  CLOUDINARY_API_KEY=892131233618239
  CLOUDINARY_API_SECRET=-CGu62H-kJ8RgopZm3CrpqVkbBM
  ```

---

### 5.2 Frontend Service: `reviral-web`
* **Resource Type**: Git Repository (`reviralbusinesstech-sys/Reviral`)
* **Build Pack**: `Nixpacks`
* **Base Directory**: `/`
* **Watch Paths**: `apps/web/**`
* **Port / Exposed Port**: `3000`
* **Domains**: `https://reviral.in, https://www.reviral.in`
* **Build Command**:
  ```bash
  pnpm install && pnpm --filter @contentrewards/web build
  ```
* **Start Command**:
  ```bash
  pnpm --filter @contentrewards/web start -p 3000
  ```
* **Environment Variables**:
  ```env
  # coolify: runtime=false
  NIXPACKS_NODE_VERSION=22

  NODE_ENV=production
  PORT=3000
  NEXT_PUBLIC_API_URL=https://api.reviral.in
  ```

---

## 6. Admin Authentication & Management

### 6.1 Direct Admin Access Link
* URL: **[https://reviral.in/?auth=admin-login](https://reviral.in/?auth=admin-login)**
* Direct Console: [https://reviral.in/admin](https://reviral.in/admin)

### 6.2 Default Admin Credentials
* **Username**: `admin`
* **Password**: `admin123`
* **Role**: `ADMIN`

### 6.3 Database Seed / Password Reset SQL
If the admin account needs to be created, recreated, or reset, run this query in the [Supabase SQL Editor](https://supabase.com/dashboard/project/coqdajjxknttxmfoumkg):

```sql
INSERT INTO "User" ("id", "supabaseId", "email", "name", "username", "passwordHash", "role", "isActive", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid(),
  'sb_admin_001',
  'admin@reviral.in',
  'Reviral Admin',
  'admin',
  'admin123',
  'ADMIN',
  true,
  NOW(),
  NOW()
)
ON CONFLICT ("username") DO UPDATE 
SET "passwordHash" = 'admin123', "role" = 'ADMIN', "isActive" = true;
```

---

## 7. Operational Runbook & Maintenance

### 7.1 How to Check Live Logs
1. **Via Coolify Dashboard**:
   * Open `reviral-api` or `reviral-web` ➔ Click **Runtime Logs** or **Deployment Logs**.
2. **Via SSH on VPS**:
   ```bash
   ssh root@187.127.189.107
   
   # View running containers
   docker ps
   
   # View live streaming logs
   docker logs -f --tail 100 <container_id_or_name>
   ```

### 7.2 SSL Certificate Renewals
* Traefik automatically renews Let's Encrypt certificates before expiration (every 60-90 days) via HTTP-01 challenge on port 80.
* No manual renewal command or cron job is needed.

### 7.3 Database Backups
* Supabase maintains daily automated backups with Point-in-Time Recovery (PITR) options under **Project Settings ➔ Database ➔ Backups**.

---

## 8. Immediate Next Steps & Recommended Checklist

1. [ ] **Change the Default Admin Password**:
   * Go to Supabase SQL Editor and update `passwordHash` to a custom, high-security password.
2. [ ] **Supabase Auth Redirect URLs**:
   * Open [Supabase Auth Settings](https://supabase.com/dashboard/project/coqdajjxknttxmfoumkg/auth/url-configuration).
   * Set **Site URL** to `https://reviral.in`.
   * Add **Redirect URLs**: `https://reviral.in/**`, `https://www.reviral.in/**`.
3. [ ] **Enable Automated CI/CD Webhook**:
   * In Coolify, under `reviral-api` and `reviral-web` ➔ **Webhooks** ➔ Copy the **Deploy Webhook**.
   * Add this webhook to GitHub Actions or GitHub Repository Webhooks so every `git push production main` triggers instant zero-downtime deployment!
