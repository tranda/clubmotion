# Claude Code Instructions for ClubMotion

## Project Overview
ClubMotion is a club member management system built with Laravel 9.x backend and React frontend using Inertia.js. It features role-based access control for managing club members and payments.

## Versioning System

ClubMotion follows semantic versioning: **x.y.z**

### Version Format
- **x** - Major version (breaking changes, major features)
- **y** - Minor version (new features, enhancements)
- **z** - Build version (patches, bug fixes)

### User Commands
When the user says:

- **"increase version"** → Increment build version (z): `0.5.0` → `0.5.1`
  - For patches, bug fixes, small improvements
  - Reset: N/A
  - **IMPORTANT**: Continue incrementing past 9: `0.8.9` → `0.8.10` → `0.8.11` → ... (no automatic rollover)

- **"increase minor version"** → Increment minor version (y), reset build to 0: `0.5.0` → `0.6.0`
  - For new features, enhancements
  - Reset: z to 0
  - Only increment when user explicitly requests it

- **"increase major version"** → Increment major version (x), reset minor and build to 0: `0.5.0` → `1.0.0`
  - For breaking changes, major features
  - Reset: y and z to 0
  - Only increment when user explicitly requests it

### Process for Version Changes

1. Update the version number in **version.json** (main source of truth)
2. Update the version number in **VERSION.md** (Current Version section)
3. Add new entry to **CHANGELOG.md** with:
   - Version number and date
   - Summary of changes under appropriate categories (Added, Changed, Fixed, etc.)
4. Commit with message: `Release vX.Y.Z` or `Bump version to vX.Y.Z`
5. Push to repository

### Version Files
- **version.json** - Source of truth, read by the application at runtime (Laravel reads this and shares with frontend)
- **VERSION.md** - Documentation file for reference
- **CHANGELOG.md** - Detailed change history

## Current Version
**1.2.22** (as of 2026-12-19)

See VERSION.md and CHANGELOG.md for detailed versioning instructions and change history.

## Deployment

**IMPORTANT: Always increase version before pushing to Git!**

### Deployment Workflow (Required Steps)

1. **Make your code changes**
2. **Run build**: `npm run build`
3. **Increase version**: Always use `increase version` command
   - This increments the build number (z): `0.5.1` → `0.5.2`
   - Use for ALL changes: bug fixes, patches, features, improvements
4. **Commit changes**: Include version bump and code changes
5. **Push to Git**: `git push origin main`
6. **Auto-deploy**: Server pulls changes automatically

### Version Commands (User Explicit Request Only)
Use these ONLY when user explicitly asks:
- `increase minor version` - For new features/enhancements (resets build to 0)
- `increase major version` - For breaking changes/major features (resets minor and build to 0)

### Deployment Details
- Project deploys via Git auto-pull on shared hosting (no SSH access)
- Always run `npm run build` before committing
- Committed files include `/public/build` artifacts
- Version must be updated in version.json, VERSION.md, and CHANGELOG.md before each deployment

## Tech Stack
- **Backend**: Laravel 9.x with Sanctum for authentication
- **Frontend**: React 18 + Inertia.js + Tailwind CSS v3
- **Build Tool**: Vite
- **Database**: MySQL (via shared hosting)

## Project Structure

### Frontend (React + Inertia)
- **Pages**: `resources/js/Pages/` - All React page components
  - `Auth/` - Login, ForgotPassword, ResetPassword
  - `Members/` - Index, Show, Create, Edit
  - `Home.jsx` - Dashboard
- **Components**: `resources/js/Components/` - Reusable React components
  - `Layout.jsx` - Main layout with navigation
- **Entry Point**: `resources/js/app.jsx` - Inertia app initialization
- **Styles**: `resources/css/app.css` - Tailwind CSS entry point

### Backend (Laravel)
- **Controllers**: `app/Http/Controllers/`
  - `AuthController.php` - Authentication logic
  - `MemberController.php` - Member CRUD operations
- **Models**: `app/Models/`
  - `User.php`, `Member.php`, `Role.php`, `Category.php`
- **Routes**: `routes/web.php` - All application routes
- **Middleware**: `app/Http/Middleware/`
  - `HandleInertiaRequests.php` - Shares auth data with frontend
  - `CheckRole.php` - Role-based access control

### Configuration
- **Vite**: `vite.config.mjs` - Frontend build configuration
- **Tailwind**: `tailwind.config.js` - Tailwind CSS configuration
- **Laravel**: `config/` - Laravel configuration files

### Build Output
- **Public Assets**: `public/build/` - Compiled frontend assets (committed to repo)

## Role System
- **admin** (role_id=1): Full system access
- **superuser** (role_id=2): Club management access
- **user** (role_id=3): Personal profile and payments only
- **coach**: below admin and superuser — trainings and exercises, cancelling a training, sign-up history and push, attendance, members (view only, no payments). No admin functions. Check it by name (`isCoach()`, `isTrainer()`), not by id.
