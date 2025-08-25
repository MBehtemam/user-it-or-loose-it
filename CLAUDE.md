# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Structure

This is a monorepo using pnpm workspaces with three main applications:

- **apps/web** - Next.js 15 web application with Tailwind CSS
- **apps/mobile** - Expo/React Native mobile app with NativeWind for styling
- **apps/api** - Hono API server with Supabase integration and Drizzle ORM

## Development Commands

### Root Level Commands
```bash
# Start iOS mobile app
pnpm ios

# Start web development server
pnpm web:dev
```

### Web App (apps/web/)
```bash
# Development server with Turbopack
pnpm dev

# Build for production with Turbopack
pnpm build

# Start production server
pnpm start

# Run ESLint
pnpm lint
```

### Mobile App (apps/mobile/)
```bash
# Start Expo development server
pnpm start

# Start on iOS simulator
pnpm ios

# Start on Android emulator
pnpm android

# Start on web
pnpm web

# Run ESLint
pnpm lint

# Reset project to blank template
pnpm reset-project
```

### API Server (apps/api/)
```bash
# Check local Supabase status
pnpm local:status
```

## Key Technologies & Configuration

### Frontend Stack
- **Next.js 15** with App Router and Turbopack
- **React 19** for web, **React Native 0.79** for mobile
- **Tailwind CSS 4** for web styling
- **NativeWind 4** for mobile styling
- **TypeScript 5** across all apps

### Backend Stack
- **Hono** web framework for API
- **Supabase** for database and authentication
- **Drizzle ORM** for database operations
- **PostgreSQL** as the database

### Mobile-Specific
- **Expo SDK 53** with Expo Router for navigation
- **React Navigation** for native navigation components
- **Expo Vector Icons** and **Expo Symbols** for icons

## Architecture Patterns

### Monorepo Structure
- Uses pnpm workspaces for dependency management
- Each app maintains its own package.json and dependencies
- Shared configuration through root-level workspace settings

### Mobile App Architecture
- File-based routing with Expo Router
- Tab-based navigation structure in `app/(tabs)/`
- Shared components in `components/` directory
- Custom hooks for theme management in `hooks/`
- Global CSS with NativeWind integration

### API Architecture
- Simple Hono server setup in `apps/api/src/index.ts`
- Supabase integration for database operations
- TypeScript with Node.js ESM modules

### Database & Backend Services
- Supabase local development setup
- Database runs on port 54322
- API server on port 54321
- Studio interface on port 54323
- Auth configured for local development URLs

## Development Workflow

1. **Local Development Setup**: The project uses Supabase for local development with a comprehensive config.toml file
2. **Package Management**: Uses pnpm with hoisted node linking
3. **Linting**: Each app has its own ESLint configuration
4. **Styling**: Consistent design system using Tailwind CSS across web and mobile (via NativeWind)

## Build & Deployment Notes

- Web app is configured for Vercel deployment with Turbopack
- Mobile app uses standard Expo build process
- API server can be deployed to any Node.js hosting platform
- Supabase provides both local development and cloud hosting options

## Project Progress Tracking

### Development Status
- **Current Phase**: Backend API Complete - Ready for Mobile Development
- **Progress Tracker**: [View Current Progress](memory/progress/CLAUDE.md)
- **Technical Spec**: [Full Project Specification](memory/specification/CLAUDE.md)

### Quick Status Check
- ✅ **API Foundation**: Complete with Hono + Supabase + Drizzle ORM
- ✅ **Local AI Integration**: LM Studio with DeepSeek R1 model (cost-free)
- ✅ **Database Schema**: All tables implemented with mobile optimization
- ✅ **Authentication**: Supabase auth with RLS policies
- 🎯 **Next**: Mobile app development or minor dev-server JSON parsing fix

## AI/Documentation Integration

### Local AI Setup
- **LM Studio Integration**: Using local DeepSeek R1 model for conversation generation
- **Cost-Free Operation**: No external AI API costs - everything runs locally
- **Multi-Model Support**: DeepSeek R1, LLaMA 3.2, embedding models available

### Context7 MCP Integration
- Claude Code has access to context7 MCP for retrieving up-to-date documentation
- Use context7 to get the latest docs for frameworks like Next.js, Expo, Hono, and Supabase
- Particularly useful for checking latest API changes, new features, and best practices

### Latest Framework Information
- **Next.js 15**: Uses App Router by default, includes React 19 support, Turbopack integration
- **Expo SDK 53**: Full New Architecture support, React Native 0.79 compatibility, improved CLI tools
- **Hono**: Web Standards-based framework, excellent for Cloudflare Workers and Node.js APIs
- **Supabase**: Auto-generated APIs, Row Level Security (RLS), real-time subscriptions, edge functions