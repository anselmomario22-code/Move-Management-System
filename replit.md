# Qmove - Moving Services Platform

## Overview

Qmove is a full-stack moving services marketplace that connects customers who need to move items with drivers who have vehicles. The platform supports multiple vehicle types (from motorcycles to heavy trucks), real-time job posting and acceptance, and role-based dashboards for customers and drivers.

The application follows a monorepo structure with a React frontend, Express backend, and PostgreSQL database using Drizzle ORM. Authentication is handled through Replit's OpenID Connect integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query for server state, React Hook Form for form state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Build Tool**: Vite with HMR support

The frontend uses a page-based structure with protected routes wrapped by `AuthWrapper` that handles authentication state, profile creation (onboarding), and role-based redirects.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Session Management**: express-session with connect-pg-simple for PostgreSQL session storage
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for validation

The backend follows a storage pattern where `server/storage.ts` contains all database operations, providing a clean abstraction layer over Drizzle queries.

### Shared Code
- **Location**: `shared/` directory
- **Schema**: Drizzle schema definitions with Zod integration via drizzle-zod
- **Routes**: Type-safe API route definitions with request/response schemas
- **Models**: Authentication models (users, sessions) separated in `shared/models/auth.ts`

### Database Schema
Key tables:
- `users` - Replit Auth user records
- `sessions` - Express session storage
- `profiles` - Extended user data with role (customer/driver/admin)
- `vehicle_types` - Reference data for available vehicles
- `moves` - Job postings with pickup/dropoff locations, pricing, status
- `reviews` - User ratings and feedback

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
- `POST /api/profiles/switch-role` - Switch between customer/driver mode (validates approval)
- `POST /api/profiles/apply-driver` - Apply for driver capability

**Server-Side Authorization:**
All driver-only endpoints enforce isActingAsDriver check to prevent unauthorized access by unapproved customers.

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