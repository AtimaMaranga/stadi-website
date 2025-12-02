# SwahiliConnect - Technical Documentation

Welcome to the comprehensive technical documentation for SwahiliConnect, a premium metered Swahili tutoring platform.

## 📚 Documentation Index

### 1. [Technical Design Document (TDD)](./TECHNICAL_DESIGN_DOCUMENT.md)
**The Master Document** - Start here for a complete overview of the entire platform.

**Contents:**
- Executive Summary
- Technical Stack & Rationale (Next.js 14, Supabase, Daily.co)
- System Architecture Overview
- Core Feature Specifications
  - Metered Billing Engine
  - God Mode Admin Dashboard
  - Swahili Classroom Experience
- Database Design Overview
- Security & Risk Mitigation
- Performance & Scalability
- Development Milestones (10-week plan)

**Read this if:** You need a high-level understanding of the entire system

---

### 2. [Database Schema](./database_schema.sql)
**Complete PostgreSQL Schema** - Production-ready SQL for Supabase.

**Contents:**
- All table definitions with constraints
- Enums (user roles, session statuses, transaction types)
- Row-Level Security (RLS) policies
- Database functions (billing, escrow, refunds)
- Automated jobs (pg_cron)
- Indexes for performance
- Initial seed data
- Helper views

**Key Tables:**
- `profiles` - User accounts (students, tutors, admins)
- `wallets` - Real-time balance tracking
- `transactions_ledger` - Immutable financial records
- `sessions` - Video session management
- `escrow_ledger` - Funds held until session completion

**Read this if:** You're setting up the database or need to understand data relationships

---

### 3. [System Architecture](./ARCHITECTURE.md)
**Data Flow & Integration Details** - How everything connects together.

**Contents:**
- High-Level Architecture Diagram (text format)
- Request Flow Examples
  - Student Top-Up Wallet Flow
  - Real-Time Session Billing Flow
- State Management Architecture (Zustand + Realtime)
- Security Architecture (Authentication, RLS)
- Video Infrastructure Integration (Daily.co)
- Payment Processing Flows (Stripe, Paystack)
- Deployment Architecture (Vercel + Supabase)
- Monitoring & Observability
- Scalability Considerations

**Read this if:** You need to understand how data flows between services or implement integrations

---

### 4. [Design System](./DESIGN_SYSTEM.md)
**UI/UX Specifications** - "Modern Savanna" aesthetic guidelines.

**Contents:**
- Design Philosophy (Warmth meets Professionalism)
- Color Palette
  - Savanna Gold (#D4A574)
  - Ocean Teal (#2C7A7B)
  - Sunset Orange (#DD6B20)
- Typography (Merriweather + Inter)
- Component Library
  - Buttons (Primary, Secondary, Danger)
  - Tutor Cards
  - Wallet Balance Widget
  - Alert Banners
  - Network Indicator
- Layout Specifications (Desktop & Mobile)
- Responsive Design Breakpoints
- Accessibility Standards (WCAG 2.1 Level AA)
- Animation Guidelines

**Read this if:** You're implementing the frontend or need design specifications

---

### 5. [Metered Billing Logic](./METERED_BILLING_LOGIC.md)
**The Revenue Engine** - Complete pseudocode for per-minute charging system.

**Contents:**
- System Requirements & Overview
- Server-Side Heartbeat Function
  - Complete TypeScript implementation
  - Atomic billing transaction
  - Low balance warnings
  - Zero-balance protocol
- Client-Side State Management
  - Zustand wallet store
  - Real-time WebSocket synchronization
  - React component examples
- Edge Case Handling
  - State drift prevention (3-layer safety net)
  - Daily.co participant webhooks
  - Client heartbeat pings
  - Maximum session duration checks
- Testing Scenarios
  - Normal session flow
  - Low balance warning
  - Zero balance with grace period
  - Disconnect/Reconnect
- Monitoring & Alerts

**Read this if:** You're implementing the billing system (CRITICAL COMPONENT)

---

## 🚀 Quick Start Guide

### For Project Managers
1. Read the **Executive Summary** in the TDD
2. Review **Development Milestones** (3-phase, 10-week plan)
3. Understand **Security & Risk Mitigation** section

### For Backend Engineers
1. Start with **Database Schema** - Set up Supabase
2. Read **Metered Billing Logic** - Implement billing engine
3. Reference **Architecture** for integration patterns

### For Frontend Engineers
1. Start with **Design System** - Set up Tailwind config
2. Read **Component Library** section
3. Implement **Zustand stores** from Metered Billing doc

### For Full-Stack Engineers
1. Read **TDD** cover-to-cover (comprehensive overview)
2. Follow **Development Milestones** in order
3. Reference other docs as needed for implementation details

---

## 🛠️ Technology Stack Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 14 (App Router) | React framework with SSR |
| **Styling** | Tailwind CSS | Utility-first CSS |
| **State** | Zustand | Lightweight state management |
| **Database** | Supabase (PostgreSQL) | Database + Auth + Realtime |
| **Video** | Daily.co | WebRTC video infrastructure |
| **Payments In** | Stripe | International card processing |
| **Payments Out** | Paystack/Flutterwave | M-Pesa/Mobile Money payouts |
| **Hosting** | Vercel | Edge deployment |

---

## 📊 Key Metrics & KPIs

### Technical Health
- **Billing Success Rate:** >99% (alert if below)
- **API Response Time:** <200ms (p95)
- **Video Join Success Rate:** >95%
- **Database Query Time:** <100ms (p95)

### Business Metrics
- **Average Session Duration:** Track to optimize pricing
- **Top-Up Conversion Rate:** Students adding funds during sessions
- **Tutor Retention Rate:** Active tutors month-over-month
- **Student Wallet Balance:** Average balance per user

---

## 🔐 Security Checklist

- [ ] Environment variables secured (never commit `.env`)
- [ ] Supabase RLS policies enabled on all tables
- [ ] Stripe webhook signature verification
- [ ] Daily.co webhook signature verification
- [ ] Rate limiting on API endpoints
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS prevention (React auto-escaping + CSP headers)
- [ ] CORS properly configured
- [ ] HTTPS enforced (Vercel default)
- [ ] JWT tokens validated on every request

---

## 📞 Support & Questions

### Documentation Issues
If you find errors or need clarification:
1. Check the specific document for more details
2. Review the **Architecture** doc for data flow examples
3. Reference the **TDD** for high-level context

### Implementation Questions
- **Database:** See `database_schema.sql` comments
- **Frontend:** See component examples in Design System
- **Billing:** See complete implementation in Metered Billing Logic
- **Integrations:** See Architecture doc for API flows

---

## 🎯 Next Steps

1. **Set Up Development Environment**
   - Create Supabase project (Nairobi region recommended)
   - Clone repository
   - Install dependencies: `npm install`
   - Configure environment variables

2. **Database Setup**
   - Run `database_schema.sql` in Supabase SQL Editor
   - Verify tables created
   - Test RLS policies

3. **Implement Phase 1 (Weeks 1-4)**
   - Authentication (Supabase Auth)
   - User profiles
   - Wallet system (no video yet)

4. **Implement Phase 2 (Weeks 5-8)**
   - Daily.co integration
   - Metered billing engine
   - Real-time updates

5. **Implement Phase 3 (Weeks 9-10)**
   - Payouts (Paystack)
   - Testing & bug fixes
   - Beta launch

---

## 📝 Document Versions

| Document | Version | Last Updated |
|----------|---------|--------------|
| TDD | 1.0 | December 2, 2025 |
| Database Schema | 1.0 | December 2, 2025 |
| Architecture | 1.0 | December 2, 2025 |
| Design System | 1.0 | December 2, 2025 |
| Metered Billing Logic | 1.0 | December 2, 2025 |

---

**Status:** Ready for Implementation
**Estimated Development Time:** 10 weeks (3-person team)
**Target Launch:** March 2026

---

*This documentation represents a complete, production-ready specification for building SwahiliConnect from the ground up.*
