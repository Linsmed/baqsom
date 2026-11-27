import type { Role } from '../../store';

export type Tool = { path: string; label: string; roles: Role[] };
const R = 'receptionist', M = 'manager', O = 'owner', H = 'housekeeping', F = 'restaurant', T = 'maintenance';
// Single source of truth: navigation AND the permissions table are built from this list.
export const TOOLS: Tool[] = [
  { path: '', label: 'Overview', roles: [R, M, O] },
  { path: 'calendar', label: 'Calendar', roles: [R, M, O] },
  { path: 'rooms', label: 'Room board', roles: [R, M, O] },
  { path: 'bookings', label: 'Bookings and walk-in', roles: [R, M] },
  { path: 'guests', label: 'Guests', roles: [R, M] },
  { path: 'corporate', label: 'Corporate accounts', roles: [R, M] },
  { path: 'nightaudit', label: 'Night audit', roles: [R, M, O] },
  { path: 'messages', label: 'Message log', roles: [R, M] },
  { path: 'tasks', label: 'Housekeeping tasks', roles: [H, M] },
  { path: 'lostfound', label: 'Lost and found', roles: [H, R, M] },
  { path: 'pos', label: 'Point of sale', roles: [F, M] },
  { path: 'kitchen', label: 'Kitchen', roles: [F, M] },
  { path: 'menu', label: 'Menu', roles: [F, M] },
  { path: 'sales', label: 'Sales summary', roles: [F, M, O] },
  { path: 'tickets', label: 'Maintenance tickets', roles: [T, M] },
  { path: 'inventory', label: 'Inventory and suppliers', roles: [M] },
  { path: 'staff', label: 'Staff and shifts', roles: [M, O] },
  { path: 'feedback', label: 'Complaints and ratings', roles: [M, O] },
  { path: 'audit', label: 'Audit log', roles: [M, O] },
  { path: 'smartrooms', label: 'Smart rooms', roles: [R, M, T, H] },
  { path: 'facilities', label: 'Power and security', roles: [T, M, O] },
  { path: 'insights', label: 'Dashboard', roles: [M, O] },
  { path: 'handovers', label: 'Concierge handovers', roles: [R, M] },
  { path: 'pricing', label: 'Price suggestions', roles: [M] },
  { path: 'channels', label: 'Booking channels', roles: [M, O] },
  { path: 'marketing', label: 'Marketing', roles: [M] },
  { path: 'reviews', label: 'Reviews', roles: [M, O] },
];
export const toolsFor = (r: Role) => TOOLS.filter((t) => (t.roles as string[]).includes(r));
