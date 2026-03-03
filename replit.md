# MAAV - Logistics & Cargo Platform

## Overview

MAAV is a full-stack logistics and cargo marketplace operating in Brazil, connecting businesses and individuals with verified drivers for freight, package delivery, and moving services. The platform supports 9 vehicle types (including Freezer), real-time job posting, role-based dashboards, an advanced pricing engine, and multi-language capabilities. It aims to streamline logistics operations and provide a comprehensive solution for cargo and moving needs.

## User Preferences

Preferred communication style: Simple, everyday language.

### Brand Identity
- **Logo**: MAAV Logistics logo at `attached_assets/MAAV_LOGISTICS_no_background_1772204117048.png` (transparent background PNG)
- **Primary Color**: Navy Blue (HSL: 215 45% 28%) - used for buttons, links, accents — corporate, serious tone
- **Accent Color**: Subtle Orange (HSL: 25 85% 55%) - used for highlights, CTAs, accent elements — evokes efficiency and reliability like major transport companies
- **Dark Navy**: Used in logo text for "MAAV"
- **Tagline**: "Part of Your Business"
- **Visual Identity**: Corporate international style, serious and professional tone. Navy + subtle orange combination inspired by major logistics companies.

## System Architecture

The MAAV platform is built as a monorepo with a clear separation between frontend and backend concerns.

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight navigation
- **State Management**: TanStack Query for server state, React Hook Form for form management
- **Styling**: Tailwind CSS with shadcn/ui components (New York style)
- **Internationalization (i18n)**: Custom hook-based system supporting EN, PT-BR, AR (with RTL), and ES.
- **Build Tool**: Vite for fast development and HMR.
- **UI/UX**: Dynamic landing page hero, detailed address fields with regional adaptation, phone auto-formatting and country selection, DD/MM/YYYY date formatting globally. Profile photo upload functionality. Password strength indicator on registration forms. Custom MAAV-branded vehicle illustrations in orange (matching brand accent color).
- **User Flows**: Includes pages for customer dashboard, driver dashboard, booking, available jobs, driver earnings, document management, live move tracking, and a 2-phase driver registration process (Phase 1: quick account creation with name/email/password; Phase 2: post-login 5-step onboarding wizard with personal info, address, vehicle, documents/video selfie, review+submit). Driver onboarding route: `/driver-onboarding`. Unapproved drivers are redirected from dashboard to onboarding or pending/rejected screens.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL managed with Drizzle ORM
- **Session Management**: `express-session` with `connect-pg-simple` for PostgreSQL session storage
- **API Design**: RESTful endpoints defined with Zod schemas for validation and type safety across client and server.
- **Pricing Engine**: A flexible system calculating total fare based on base, distance, duration, add-ons, and multipliers.
- **Internationalization (i18n)**: Server-side i18n for error messages in EN, PT-BR, AR, ES, detected via `X-Language` header.
- **Core Features**: Robust authentication handling, dual-role system (customer/driver/admin) with role switching, comprehensive admin system for managing shipments, drivers, pricing, and country settings. Email localization for verification, welcome, and password recovery.
- **Payment Processing**: Enhanced payment UI supporting credit cards, digital wallets (Apple Pay, Google Pay, PayPal), and Brazil-specific methods (PIX, Boleto).
- **Cancellation Policy**: Permanent cancellation with a 5% fee after 30 minutes to cover driver costs.
- **User Management**: Strong password requirements across all registration flows, detailed user profiles including regional document fields (e.g., CPF), and a 2-step password recovery process. Unverified users can re-register.
- **Vehicle Management**: Added `refrigerated_van` and `freezer` vehicle types, renamed "Sedan" to "Car", and implemented service-based vehicle filtering. Admin endpoint to update vehicle weight/dimensions.
- **Driver Commission**: Auto-calculated driver earnings on move completion with admin-configurable commission percentage (default 80% driver, 20% platform). Earnings tracked per driver profile.
- **Ultra Admin Master**: Special admin level limited to 2 users max, with mario@bnmgrp.com as permanent ultra admin. Provides access to financial management (transactions, withdrawals, bank API integration) and branded report generation with PDF download.
- **Financial System**: Database tables for `financial_transactions` and `withdrawal_requests` with full CRUD. Supports deposit, withdrawal, transfer, commission, refund, and adjustment transaction types.
- **Report Generation**: Ultra Admin can generate Overview, Moves, Drivers, and Financial reports with online preview and PDF download using jsPDF with MAAV branding (logo, company info, page numbers).

### Language Auto-Detection
The i18n system (`client/src/lib/i18n.ts`) auto-detects the user's language based on: (1) stored preference in `localStorage` key `maav-locale`, (2) IP-detected country from cached currency data (`localStorage` key `maav_detected_currency`), (3) `navigator.language` fallback. Country-to-language mapping covers BR→pt-BR, AE→en, SA→ar, ES/MX/AR→es, etc. The `updateLocaleFromDetectedCountry()` function is called after currency detection resolves via `onCurrencyDetected()` callback. All phone fields across the platform use `PhoneCountrySelector` with independent country state variables (profile phone, emergency phone, company phone, admin edit phone, WhatsApp, receiver phone).

### Currency Detection
IP-based currency detection via an external service, with fallbacks to timezone and browser language, and client-side caching. Exports `onCurrencyDetected(callback)` to notify when IP detection completes.

### Admin Currency (USD)
All admin-facing pages display financial values in US Dollar (USD) regardless of the user's local currency. Exchange rates are fetched from ExchangeRate API (based on daily rates), cached for 6 hours on both server (`server/services/exchangeRate.ts`) and client side. The `formatAdminCurrency()` function in `client/src/lib/currency.ts` converts cents from the source currency to USD for display. A "Valores em USD" badge with the rate date is shown on the admin dashboard. Customer and driver-facing pages continue using local currency detection.

### Shared Code
A `shared/` directory contains Drizzle schema definitions, Zod schemas for API routes, and authentication models, ensuring consistency between frontend and backend.

### Order & Receiver System
Each move/shipment gets a unique order number (format: `MV{YYMMDD}-{XXXXX}`) generated automatically on creation. The booking form includes receiver contact fields (name, phone, email) so drivers have the delivery recipient's information. Receiver details are visible to both customers and drivers in the MoveCard component.

### Database Schema
Key entities include `users`, `sessions`, `profiles` (for roles), `vehicle_types`, `moves` (shipments with `order_number`, `receiver_name`, `receiver_phone`, `receiver_email`), `reviews`, `pricing_rules`, `countries`, `cities`, `payments`, `audit_logs`, `invitations`, `platform_settings`, `financial_transactions`, and `withdrawal_requests`.

### Smart Job Filtering
Drivers see only jobs compatible with their vehicle type using a size hierarchy: motorcycle(1) → sedan(2) → minivan(3) → panelvan(4) → refrigerated_van(5) → freezer(6) → light_truck(7) → medium_truck(8) → heavy_truck(9). A driver with a medium_truck sees jobs for motorcycle through medium_truck. Distance filtering uses the Haversine formula with two admin-configurable max radius settings: `max_job_distance_small_km` for motos and carros (default 50km), and `max_job_distance_large_km` for vans, caminhões e veículos maiores (default 200km). Falls back to legacy `max_job_distance_km` if new settings not configured. The `/api/moves/available` endpoint handles both filters. Geolocation is optional—if denied, all vehicle-compatible jobs are shown.

### Platform Settings
Admin-configurable settings stored in `platform_settings` table (key-value pairs). Settings are integrated directly into each Admin Dashboard tab (cross-platform settings in "Todos os Apps", driver settings in "App Driver", customer settings in "App Cliente"). No separate settings page exists. GET `/api/settings` (all settings), GET `/api/settings/:key`, PUT `/api/admin/settings/:key` (admin-only).

### Authentication Flow
Leverages Replit OpenID Connect. User records are upserted on login, and a profile creation onboarding process is initiated for new users. Protected routes enforce authentication and profile existence.

### Dual-Role System
Users can hold customer, driver, and admin roles simultaneously under a single email. The system supports applying for driver status, and approved users can switch roles via a dedicated UI component.

### Three-App Integrated Architecture
The platform consists of 3 interconnected apps sharing a single PostgreSQL database:
- **Web App**: Main portal with customer dashboard, driver dashboard, and admin control center
- **App Cliente (Customer App)**: Dedicated customer experience for booking and tracking
- **App Driver (Driver App)**: Dedicated driver experience for job management and earnings
All data changes sync instantly across all 3 apps via shared database. The `registeredFrom` field on profiles tracks origin (web_app, customer_app, driver_app).

### Customer Dashboard
Comprehensive dashboard (`CustomerDashboard.tsx`) with:
- Summary cards: Total orders, active orders, total spent, estimated savings vs competitors
- Tabs: Overview (recent orders, spending summary, quick actions), My Orders (active/history with MoveCard), My Profile (personal info)
- Stats fetched from `GET /api/dashboard/customer-stats`

### Driver Dashboard
Complete driver experience (`DriverDashboard.tsx`) with:
- Summary cards: Total/pending/month earnings, completed jobs, average rating, month jobs
- Availability toggle (online/offline), live GPS tracking for in-progress jobs
- Tabs: Overview, Active Jobs, History, Earnings (commission breakdown 80/20), Profile
- Stats fetched from `GET /api/dashboard/driver-stats`

### Admin Control Center
Unified admin dashboard (`AdminDashboard.tsx`) organized by app tabs:
- **Todos os Apps**: Global KPIs (users, moves, revenue, drivers online), quick navigation to all admin pages, recent shipments, platform settings
- **Web App** (blue badge): Users/stats filtered by registeredFrom='web_app'
- **App Cliente** (teal badge): Users/stats filtered by registeredFrom='customer_app'
- **App Driver** (orange badge): Users/stats filtered by registeredFrom='driver_app'
- Stats fetched from `GET /api/admin/stats-by-app`, users from `GET /api/admin/users-by-app/:appSource`
- Admin manages ALL 3 apps from this single interface

### Admin System
Features include a bootstrap process for the first admin, `AdminGuard` for frontend route protection, `isAdmin` middleware for backend endpoint security, and audit logging for all admin actions.

### Payment Processing
Dual-provider payment system with country-based routing:
- **Banco Inter (077)**: PIX and Boleto for Brazil (requires OAuth 2.0 with mTLS certificates via `BANCO_INTER_CLIENT_ID`, `BANCO_INTER_CLIENT_SECRET`, `BANCO_INTER_CERT_PATH`, `BANCO_INTER_KEY_PATH`). Supports sandbox mode via `BANCO_INTER_SANDBOX=true`.
- **Stripe**: Credit card processing for international payments (requires `STRIPE_SECRET_KEY`, `VITE_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`).
- **Demo Mode**: Falls back to simulated payments when provider credentials are not configured.
- Payment methods by country: Brazil (PIX, Bank Transfer, Boleto), US (Wire Transfer), Middle East (Bank Transfer, Wire Transfer). All countries have Credit Card, Apple Pay, Google Pay, and Cash. Country detection via user's connection location determines available methods.
- Services: `server/services/bancointer.ts`, `server/services/stripe.ts`, `server/services/payment.ts` (orchestrator).
- Webhooks: POST `/api/webhooks/banco-inter`, POST `/api/webhooks/stripe` for real-time payment confirmations.
- API: GET `/api/payment-methods/:countryCode` returns available methods and Stripe publishable key.

### Currency Detection
IP-based currency detection via an external service, with fallbacks to timezone and browser language, and client-side caching.

## External Dependencies

### Database
- **PostgreSQL**: Core relational database.
- **Drizzle ORM**: For type-safe database interactions and schema management.
- **drizzle-kit**: For database migrations.

### Authentication
- **Replit Auth**: OpenID Connect provider for user authentication.
- **passport**: Authentication middleware.
- **express-session**: Session management.
- **connect-pg-simple**: PostgreSQL store for sessions.

### UI/UX
- **shadcn/ui**: Pre-built UI components.
- **Radix UI**: Headless UI primitives.
- **Lucide React**: Icon library.
- **Tailwind CSS**: Utility-first CSS framework.

### Maps & Geocoding
- **Google Maps API**: All map functionality (Maps JavaScript API, Places API, Geocoding API, Directions API) via `@react-google-maps/api`.
- **API Key**: Served from server endpoint `GET /api/config/google-maps`, loaded via `useGoogleMaps` hook.

### Form Handling & Validation
- **react-hook-form**: Form state management.
- **@hookform/resolvers**: Zod integration for form validation.
- **zod**: Schema validation library.

### Date/Time
- **date-fns**: Date manipulation and formatting.
- **react-day-picker**: Calendar component.