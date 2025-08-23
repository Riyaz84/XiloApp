# Overview

MeetSync Pro is an enterprise-grade client meeting management application built for startup founders and business professionals. The application provides comprehensive tools for scheduling, tracking, and managing client meetings with advanced features like calendar integration, client database management, and enterprise security through SSO authentication.

The system follows a full-stack architecture with a React frontend and Express.js backend, utilizing PostgreSQL for data persistence and Replit Auth for enterprise authentication.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React 18** with TypeScript for type safety and modern development
- **Vite** as the build tool for fast development and optimized production builds
- **Wouter** for client-side routing instead of React Router for lightweight navigation
- **TanStack Query** for server state management, caching, and data synchronization
- **shadcn/ui** component library built on Radix UI primitives for consistent, accessible UI components
- **Tailwind CSS** for utility-first styling with custom color scheme and design system
- **React Hook Form** with Zod validation for robust form handling and validation

## Backend Architecture
- **Express.js** server with TypeScript for API endpoints and middleware
- **RESTful API design** with dedicated routes for authentication, clients, meetings, and analytics
- **Middleware-based architecture** for request logging, error handling, and authentication
- **Modular storage layer** with interface-based design for data operations
- **Session-based authentication** with PostgreSQL session store

## Database Layer
- **PostgreSQL** as the primary database with Neon serverless hosting
- **Drizzle ORM** for type-safe database operations and query building
- **Database migrations** managed through Drizzle Kit
- **Relational schema** with proper foreign key constraints and cascading deletes
- **Optimized queries** with proper indexing on session expiration and user relationships

## Authentication & Authorization
- **Replit Auth** integration with OpenID Connect for enterprise SSO
- **Session management** using connect-pg-simple for PostgreSQL-backed sessions
- **Passport.js** strategy for OIDC authentication flow
- **Route protection** middleware ensuring authenticated access to API endpoints
- **User context propagation** throughout the application stack

## Data Models
- **Users**: Core user profiles with email, names, and profile images
- **Clients**: Client information including contact details, company info, and notes
- **Meetings**: Comprehensive meeting records with scheduling, status tracking, and follow-up notes
- **Sessions**: Secure session storage required for Replit Auth compliance

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL serverless database connection
- **drizzle-orm**: Type-safe ORM for database operations
- **express**: Web server framework
- **passport**: Authentication middleware
- **openid-client**: OIDC authentication client

### Frontend Libraries
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/***: Accessible UI component primitives
- **react-hook-form**: Form state management and validation
- **@hookform/resolvers**: Form validation resolvers
- **zod**: Schema validation library
- **wouter**: Lightweight React router
- **date-fns**: Date manipulation utilities

### Development Tools
- **vite**: Build tool and development server
- **typescript**: Static type checking
- **tailwindcss**: Utility-first CSS framework
- **drizzle-kit**: Database migration tool
- **tsx**: TypeScript execution for development

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Development tooling integration