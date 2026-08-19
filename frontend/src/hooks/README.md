# Frontend Custom Hooks

This directory contains custom React hooks to share stateful logic across components in the disaster alert platform.

## Proposed Core Hooks

- `useAuth.js`: Manages user/admin/volunteer authentication state, logins, logouts, and token verification.
- `useGeoLocation.js`: Subscribes to browser geolocation APIs to track active citizens and volunteer live positions.
- `useSOS.js`: Handles backend communication and status monitoring for the Emergency SOS Trigger.
- `useMapRadar.js`: Focuses and filters interactive map zones based on active rescue filters and search radiuses.
