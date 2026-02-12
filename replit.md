# MAAV - Logistics & Cargo Platform

## Overview

MAAV is a full-stack logistics and cargo marketplace operating in Brazil, connecting businesses and individuals with verified drivers for freight, package delivery, and moving services. The platform supports 8 vehicle types, real-time job posting, role-based dashboards, an advanced pricing engine, and multi-language capabilities. It aims to streamline logistics operations and provide a comprehensive solution for cargo and moving needs.

## User Preferences

Preferred communication style: Simple, everyday language.

### Brand Identity
- **Logo**: MAAV Logistics logo at `attached_assets/05-maav-logo-site-01_1770369362820.png`
- **Primary Color**: Teal/Cyan (HSL: 174 55% 45%) - used for buttons, links, accents
- **Dark Gray/Charcoal**: Used in logo text for "MAAV"
- **Tagline**: "Part of Your Business"

## System Architecture

The MAAV platform is built as a monorepo with a clear separation between frontend and backend concerns.

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight navigation
- **State Management**: TanStack Query for server state, React Hook Form for form management
- **Styling**: Tailwind CSS with shadcn/ui components (New York style)
- **Internationalization (i18n)**: Custom hook-based system supporting EN, PT-BR, AR (with RTL), and ES.
- **Build Tool**: Vite for fast development and HMR.
- **UI/UX**: Dynamic landing page hero, detailed address fields with regional adaptation, phone auto-formatting and country selection, country-aware date formatting. Profile photo upload functionality. Password strength indicator on registration forms. Custom MAAV-branded vehicle illustrations.
- **User Flows**: Includes pages for customer dashboard, driver dashboard, booking, available jobs, driver earnings, document management, live move tracking, and a multi-step driver registration process.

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
- **Vehicle Management**: Added `refrigerated_van` vehicle type, renamed "Sedan" to "Car", and implemented service-based vehicle filtering.

### Shared Code
A `shared/` directory contains Drizzle schema definitions, Zod schemas for API routes, and authentication models, ensuring consistency between frontend and backend.

### Database Schema
Key entities include `users`, `sessions`, `profiles` (for roles), `vehicle_types`, `moves` (shipments), `reviews`, `pricing_rules`, `countries`, `cities`, `payments`, and `audit_logs`.

### Authentication Flow
Leverages Replit OpenID Connect. User records are upserted on login, and a profile creation onboarding process is initiated for new users. Protected routes enforce authentication and profile existence.

### Dual-Role System
Users can hold customer, driver, and admin roles simultaneously under a single email. The system supports applying for driver status, and approved users can switch roles via a dedicated UI component.

### Admin System
Features include a bootstrap process for the first admin, `AdminGuard` for frontend route protection, `isAdmin` middleware for backend endpoint security, and audit logging for all admin actions. The admin dashboard provides KPIs and management interfaces for shipments, drivers, pricing, and countries.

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
- **Leaflet + react-leaflet**: Interactive map components.
- **Nominatim/OpenStreetMap**: Geocoding services for addresses.

### Form Handling & Validation
- **react-hook-form**: Form state management.
- **@hookform/resolvers**: Zod integration for form validation.
- **zod**: Schema validation library.

### Date/Time
- **date-fns**: Date manipulation and formatting.
- **react-day-picker**: Calendar component.