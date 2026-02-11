# MAAV - Logistics & Cargo Platform

## Overview

MAAV is a full-stack logistics and cargo marketplace focused on freight, packages, and moving services in Brazil. The platform connects businesses and individuals who need to ship cargo, deliver packages, or relocate with verified drivers who have vehicles. It supports 7 vehicle types (motorcycle, sedan, minivan, panel van, light/medium/heavy trucks), real-time job posting and acceptance, role-based dashboards for customers, drivers, and admins, an advanced pricing engine, multi-language support (EN + PT-BR + AR with RTL), and an admin dashboard with KPIs. The primary focus is logistics and cargo operations, with moving/relocation as one of the available service categories.

The application follows a monorepo structure with a React frontend, Express backend, and PostgreSQL database using Drizzle ORM. Authentication is handled through Replit's OpenID Connect integration.

## Recent Changes

### Feb 2026
- **Dynamic Landing Page Hero**: Hero subtitle rotates between country-specific message and 6 inspirational sales messages every 5 seconds with fade animation. Country detection supports BR, US, AE, SA, QA, KW, BH, OM, GB, PT, MX, AR, CO, CL with fallback for unrecognized countries. All messages available in 4 languages.
- **Multilingual Emails**: Verification and welcome emails sent in Portuguese (BR, PT, AO, MZ, CV, GW, ST, TL), Spanish (MX, AR, CO, CL, ES, PE, VE, etc.), or English (default) based on user's detected country code. Language detection via `getEmailLanguage()` in `server/email.ts`.
- **Strong Password Requirements**: All registration flows (client, driver, guest booking, admin creation) now require passwords with: 8+ characters, at least one uppercase letter, one lowercase letter, one number, and one special character. Visual password strength indicator with live checkmarks added to registration forms. Shared validation utility at `client/src/lib/password-validation.ts`.
- **Registration Verification Fix**: Unverified users can now re-register (data is updated, new verification code is sent) instead of being blocked. Only verified accounts are protected from re-registration. Prevents the issue where users who navigated away from verification screen couldn't complete the process.
- **Detailed Address Fields**: Quote form collects number, neighborhood, city, state, and postal code for both pickup and delivery locations with regional adaptation.
- **Profile Photo Upload**: Camera capture + file upload in ProfileSettings, stored in object storage.
- **Phone Auto-Formatting**: Dynamic regional phone masks applied across all phone inputs.
- **Phone Country Selector**: Manual country code selection independent of IP detection. Component at `client/src/components/PhoneCountrySelector.tsx` supports 18 countries. `getFullPhoneNumber()` utility prepends calling code (e.g., +55, +1) to phone digits on form submission. Integrated into Register, DriverRegister, ProfileSettings, BookMove, BecomeDriver, and Landing pages.
- **Triple-Role System (Same Email)**: Same email can register as customer, driver, AND admin with separate profiles. `getProfilesByUserId()` returns all profiles. `GET /api/profiles/roles` returns all available roles. `switchRole` endpoint supports admin with session persistence. Per-profile deletion via `DELETE /api/admin/profiles/:userId?profileId=X`. `RoleSwitchBanner` redesigned to show all available roles as buttons. Admin dashboard includes role switcher. `create-admin` route adds admin role to existing verified users.
- **Server-Side i18n**: `server/i18n.ts` with EN/PT-BR/AR/ES translations for all server error messages. `t(key, req)` function detects language from X-Language header. Client sends X-Language header via queryClient and direct fetch calls.
- **Enhanced Payment UI**: Credit card form (number, expiry, CVV, holder name), digital wallet options (Apple Pay, Google Pay, PayPal), Brazil-specific methods (PIX, boleto shown conditionally based on detected country). Payment type enum: "card", "pix", "boleto", "apple_pay", "google_pay", "paypal", "cash".
- **Role Switch Banner**: `RoleSwitchBanner` component in customer and driver dashboards enables quick switching between customer/driver areas for dual-role users. Shows when user has both roles approved.
- **Country-Aware Date Formatting**: `client/src/lib/date-format.ts` with `formatDate()` and `formatShortDate()` utilities. Default DD/MM/YYYY, US/CA use MM/DD/YYYY, CJK countries use YYYY/MM/DD. Short date includes time. Auto-detects from `getUserCountryCode()`.
- **Permanent Cancellation with 5% Fee**: Shipments can be cancelled at any time (pending or accepted). Free within 30 minutes; 5% fee after 30 minutes to cover driver costs. Confirmation dialog shows fee breakdown. Backend returns `feeApplied`, `cancellationFee`, `refundAmount`.
- **CPF/Document Field in Registration**: Both customer and driver registration forms collect regional document (CPF for Brazil, SSN for US, etc.) via `regional.documentLabel`. Saved to `profiles.cpf` column. `applyDocumentMask()` formats input.
- **Forgot Password / Password Recovery**: All login pages (customer, driver, admin) include "Forgot your password?" link. 2-step recovery flow: enter email to receive 6-digit code via email, then enter code + new password. Backend endpoints: `POST /api/auth/forgot-password` and `POST /api/auth/reset-password`. Codes expire after 15 minutes. Email templates in PT/ES/EN. Password strength validation enforced on reset. Page at `/forgot-password`, component at `client/src/pages/ForgotPassword.tsx`.

## User Preferences

Preferred communication style: Simple, everyday language.

### Brand Identity
- **Logo**: MAAV Logistics logo at `attached_assets/05-maav-logo-site-01_1770369362820.png`
- **Primary Color**: Teal/Cyan (HSL: 174 55% 45%) - used for buttons, links, accents
- **Dark Gray/Charcoal**: Used in logo text for "MAAV"
- **Tagline**: "Part of Your Business"
- **Previous theme**: Orange (#FF6B35) - replaced with teal in Feb 2026

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query for server state, React Hook Form for form state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Build Tool**: Vite with HMR support
- **i18n**: Custom hook-based system (`client/src/lib/i18n.ts`) with EN, PT-BR, AR (with RTL), and ES translations

The frontend uses a page-based structure with protected routes wrapped by `AuthWrapper` (auth check) and `AdminGuard` (admin role check for /admin/* routes).

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Session Management**: express-session with connect-pg-simple for PostgreSQL session storage
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for validation
- **Pricing Engine**: `server/pricing.ts` with formula: Total = max(minFare, baseFare + distance*perKm + duration*perMin + add-ons) * multipliers
- **Admin Middleware**: `server/admin.ts` with isAdmin middleware for protected admin endpoints

The backend follows a storage pattern where `server/storage.ts` contains all database operations.

### Shared Code
- **Location**: `shared/` directory
- **Schema**: Drizzle schema definitions with Zod integration via drizzle-zod
- **Routes**: Type-safe API route definitions with request/response schemas
- **Models**: Authentication models (users, sessions) separated in `shared/models/auth.ts`

### Database Schema
Key tables:
- `users` - Replit Auth user records
- `sessions` - Express session storage
- `profiles` - Extended user data with role (customer/driver/admin), dual-role fields
- `vehicle_types` - Reference data for 7 vehicle types
- `moves` - Job postings with pickup/dropoff, pricing, status, priceBreakdown JSON
- `reviews` - User ratings and feedback
- `pricing_rules` - Configurable pricing per country/city/vehicle type
- `countries` - Country settings (currency, timezone, language, payment providers)
- `cities` - Cities per country
- `payments` - Payment records with status tracking
- `audit_logs` - Admin action audit trail

### Authentication Flow
1. Users authenticate via Replit OpenID Connect (`/api/login`)
2. Session stored in PostgreSQL via connect-pg-simple
3. User record upserted on login
4. Profile creation required after first login (onboarding)
5. Protected routes check both authentication and profile existence

### Dual-Role System
Users can be both customers AND drivers with the same account:

**Database Fields:**
- `canBeDriver` (boolean) - Whether user is approved for driver mode
- `activeRole` (enum: customer/driver) - Current operating mode
- `driverApplicationDate` (timestamp) - When user applied to become a driver

**Role Logic:**
- `isActingAsDriver` = `role === 'driver'` OR (`activeRole === 'driver'` AND `canBeDriver` AND `verificationStatus === 'approved'`)
- Original customers can apply to become drivers via `/become-driver` page
- Approved dual-role users see role switcher in navigation

**API Endpoints:**
- `POST /api/profiles/switch-role` - Switch between customer/driver mode
- `POST /api/profiles/apply-driver` - Apply for driver capability

### Admin System
- **Bootstrap**: First admin created via POST `/api/admin/bootstrap` with ADMIN_BOOTSTRAP_SECRET env var
- **Route Guard**: Frontend `AdminGuard` component redirects non-admins
- **Server Auth**: `isAdmin` middleware on all `/api/admin/*` endpoints
- **Audit Logging**: All admin mutations logged to `audit_logs` table

**Admin Pages:**
- `/admin` - Dashboard with KPI cards (total/active/completed shipments, revenue, drivers online, failed payments)
- `/admin/shipments` - Shipment management with filters, detail dialog, assign/cancel/complete actions
- `/admin/pricing` - Pricing rules CRUD + price simulator
- `/admin/countries` - Country/city management with collapsible sections

### Pricing Engine
Formula: `Total = max(minFare, baseFare + distance*perKm + duration*perMin + helpersCost + stairsCost + extraStopsCost + waitingCost) * peakMultiplier * nightMultiplier`

All prices stored in cents (integer). Brazil uses BRL currency.

### Currency Detection
- IP-based detection via `/api/geo/currency` endpoint (uses ip-api.com)
- Falls back to timezone mapping, then browser language
- Client-side TTL cache (30 min) in localStorage
- Initialization in App.tsx via `initCurrencyDetection()`
- Key file: `client/src/lib/currency.ts`

### i18n System
- Translation hook: `useTranslation()` from `client/src/lib/i18n.ts`
- Languages: English (en), Portuguese Brazil (pt-BR), Arabic (ar), Spanish (es)
- Auto-detects browser language, stores preference in localStorage
- Covers: nav, booking, status, driver, customer, payment, address, admin, driverReg, adminDrivers terms

## Frontend Pages
- Landing (`/`) - Public landing page
- CustomerDashboard (`/dashboard`) - Customer's move list
- BookMove (`/book`) - Move booking form with map/address inputs
- DriverDashboard (`/driver`) - Driver's job management
- AvailableJobs (`/available-jobs`) - Browse available jobs
- DriverEarnings (`/driver/earnings`) - Earnings overview
- DriverDocuments (`/driver/documents`) - KYC document management
- TrackMove (`/track/:id`) - Live move tracking
- BecomeDriver (`/become-driver`) - Multi-step driver registration (personal info, vehicle, documents, review)
- AdminDashboard (`/admin`) - Admin KPI overview
- AdminShipments (`/admin/shipments`) - Shipment management
- AdminDrivers (`/admin/drivers`) - Driver management with CRUD, approve/reject, document review
- AdminPricing (`/admin/pricing`) - Pricing rules & simulator
- AdminCountries (`/admin/countries`) - Country/city settings

## Key Components
- `Navigation` - Role-aware nav with admin/customer/driver links, role switcher
- `AdminGuard` - Client-side admin role guard (redirects non-admins)
- `LocationInput` - Address autocomplete with Nominatim, GPS detection, map picker
- `StatusBadge` - Semantic status badges using shadcn Badge variants

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe query builder and schema management
- **drizzle-kit**: Database migration tooling (`npm run db:push`)

### Authentication
- **Replit Auth**: OpenID Connect provider for user authentication
- **passport**: Authentication middleware with OpenID Client strategy
- **express-session**: Session management with PostgreSQL backing store

### UI Components
- **shadcn/ui**: Pre-built accessible components based on Radix UI primitives
- **Radix UI**: Headless UI primitives for dialogs, dropdowns, forms, etc.
- **Lucide React**: Icon library
- **Tailwind CSS**: Utility-first CSS framework

### Maps
- **Leaflet + react-leaflet**: Interactive maps for location picking
- **Nominatim/OpenStreetMap**: Address geocoding and reverse geocoding

### Form Handling
- **react-hook-form**: Form state management
- **@hookform/resolvers**: Zod integration for form validation
- **zod**: Schema validation for both client and server

### Date/Time
- **date-fns**: Date formatting and manipulation
- **react-day-picker**: Calendar component for date selection

### Development
- **Vite**: Frontend build tool with React plugin
- **tsx**: TypeScript execution for development server
- **esbuild**: Production bundling for server code
