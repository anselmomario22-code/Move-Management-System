# MAAV - Logistics & Cargo Platform

## Overview

MAAV is a full-stack logistics and cargo marketplace in Brazil, connecting businesses and individuals with verified drivers for freight, package delivery, and moving services. The platform supports 9 vehicle types, real-time job posting, role-based dashboards, an advanced pricing engine, and multi-language capabilities. Its primary goal is to streamline logistics operations and offer a comprehensive solution for cargo and moving needs, ultimately aiming to be a leading platform in the Brazilian logistics market.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

The MAAV platform is built as a monorepo with distinct frontend and backend components, designed for scalability and maintainability.

### Frontend Architecture
- **Framework**: React 18 with TypeScript, Vite for bundling.
- **Styling**: Tailwind CSS with shadcn/ui components (New York style).
- **State Management**: TanStack Query for server state, React Hook Form for forms.
- **Routing**: Wouter for navigation.
- **Internationalization**: Custom hook-based system supporting EN, PT-BR, AR (with RTL), and ES.
- **UI/UX**: Corporate international style with Navy Blue and Subtle Orange. Features include dynamic landing pages, detailed address fields, phone auto-formatting, profile photo uploads, password strength indicators, and custom MAAV-branded vehicle illustrations.
- **User Flows**: Includes customer and driver dashboards, booking, available jobs, earnings, document management, live tracking, and a 2-phase driver registration wizard. Unapproved drivers are redirected to onboarding or pending/rejected screens.

### Backend Architecture
- **Framework**: Express.js with TypeScript.
- **Database**: PostgreSQL managed with Drizzle ORM.
- **API Design**: RESTful endpoints with Zod for schema validation.
- **Session Management**: `express-session` with `connect-pg-simple`.
- **Core Features**: Robust authentication, dual-role system (customer/driver/admin), comprehensive admin system, email localization.
- **Pricing Engine**: Flexible system calculating fares based on base, distance, duration, add-ons, and multipliers.
- **Payment Processing**: Enhanced UI supporting credit cards, digital wallets, and Brazil-specific methods (PIX, Boleto). A 5% fee applies to cancellations after 30 minutes.
- **User Management**: Strong password requirements, detailed user profiles including regional document fields, and 2-step password recovery.
- **Vehicle Management**: Supports 9 vehicle types, including refrigerated and freezer options. Recommends ideal vehicle based on cargo dimensions and weight, with dimension warning details. Helper fees are standard and fetched independently.
- **Driver Commission**: Auto-calculated earnings with configurable commission (default 80% driver, 20% platform).
- **Admin System**: Ultra Admin level for financial management and report generation. Includes financial transaction and withdrawal request tracking.
- **Order & Receiver System**: Unique order numbers (`MV{YYMMDD}-{XXXXX}`) and receiver contact fields for each move.
- **Smart Job Filtering**: Drivers see jobs compatible with their vehicle type and within distance limits (configurable max radius based on vehicle size).
- **Platform Settings**: Admin-configurable settings stored in a `platform_settings` table, integrated directly into admin dashboard tabs.
- **Authentication Flow**: Leverages Replit OpenID Connect for authentication and user profile creation.
- **Three-App Integrated Architecture**: A single PostgreSQL database supports a main Web App, a Customer App, and a Driver App, ensuring instant data sync across all platforms.
- **Dashboards**: Dedicated dashboards for customers (orders, spending), drivers (earnings, jobs, availability), and a unified admin control center for managing all three apps.

### Internationalization & Currency
- **Language Auto-Detection**: Based on `localStorage`, IP-detected country, and `navigator.language`.
- **Currency Detection**: IP-based currency detection with fallbacks and client-side caching.
- **Admin Currency**: All admin-facing financial values are displayed in USD, with exchange rates fetched from ExchangeRate API and cached.

### Shared Code
A `shared/` directory centralizes Drizzle schemas, Zod schemas, and authentication models for consistency.

## External Dependencies

### Database
- **PostgreSQL**: Primary database.
- **Drizzle ORM**: Type-safe database interactions.
- **drizzle-kit**: Database migrations.

### Authentication
- **Replit Auth**: OpenID Connect provider.
- **passport**: Authentication middleware.
- **express-session**: Session management.
- **connect-pg-simple**: PostgreSQL session store.

### UI/UX
- **shadcn/ui**: Pre-built UI components.
- **Radix UI**: Headless UI primitives.
- **Lucide React**: Icon library.
- **Tailwind CSS**: Utility-first CSS framework.

### Maps & Geocoding
- **Google Maps API**: Maps JavaScript API, Places API, Geocoding API, Directions API via `@react-google-maps/api`.

### Form Handling & Validation
- **react-hook-form**: Form state management.
- **@hookform/resolvers**: Zod integration for validation.
- **zod**: Schema validation library.

### Date/Time
- **date-fns**: Date manipulation and formatting.
- **react-day-picker**: Calendar component.

### Payment Gateways
- **Banco Inter (077)**: For PIX and Boleto in Brazil.
- **Stripe**: For credit card processing and international payments.

### Exchange Rates
- **ExchangeRate API**: For daily exchange rates.