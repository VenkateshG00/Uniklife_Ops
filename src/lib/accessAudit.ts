/**
 * Module Access Matrix — UniklifeOps
 *
 * Route-level access (App.tsx RoleGuard):
 * ┌──────────────┬───────────────────────────────────┬────────────┐
 * │ Module       │ Required Roles                    │ Guard      │
 * ├──────────────┼───────────────────────────────────┼────────────┤
 * │ Dashboard    │ All authenticated                 │ AuthGate   │
 * │ Events       │ All authenticated                 │ AuthGate   │
 * │ Operations   │ All authenticated                 │ AuthGate   │
 * │ Tours P&L    │ ADMIN_ROLES                       │ RoleGuard  │
 * │ Tasks        │ All authenticated                 │ AuthGate   │
 * │ Calendar     │ All authenticated                 │ AuthGate   │
 * │ Inbox        │ All authenticated                 │ AuthGate   │
 * │ Docs         │ All authenticated                 │ AuthGate   │
 * │ LMS          │ All authenticated                 │ AuthGate   │
 * │ Support      │ All authenticated                 │ AuthGate   │
 * │ HRMS         │ All authenticated (tabs gate)     │ AuthGate   │
 * │ Masters      │ All authenticated                 │ AuthGate   │
 * │ Office       │ FIELD_ROLES                       │ RoleGuard  │
 * │ Inventory    │ FIELD_ROLES                       │ RoleGuard  │
 * │ Staff        │ ADMIN_ROLES                       │ RoleGuard  │
 * │ Payments     │ super_admin,event_manager,         │ RoleGuard  │
 * │              │ office_staff,onsite_staff          │            │
 * │ Vendors      │ ADMIN_ROLES                       │ RoleGuard  │
 * │ Templates    │ ADMIN_ROLES                       │ RoleGuard  │
 * │ Shortages    │ FIELD_ROLES                       │ RoleGuard  │
 * │ Reports      │ super_admin,event_manager,         │ RoleGuard  │
 * │              │ office_staff,onsite_staff          │            │
 * │ Settings     │ All authenticated                 │ AuthGate   │
 * └──────────────┴───────────────────────────────────┴────────────┘
 *
 * RLS Policy Audit (migrations 046–048):
 *
 * 046 — Inbox Messaging:
 *   channels:          RLS ✓  SELECT by org ✓  INSERT/UPDATE/DELETE admin-only ✓
 *   channel_messages:  RLS ✓  SELECT by org ✓  INSERT checks sender_id + org ✓
 *                      NOTE: No UPDATE/DELETE policy — messages are immutable. OK.
 *   direct_messages:   RLS ✓  SELECT by sender or recipient ✓  INSERT checks sender ✓
 *                      NOTE: DM SELECT does not filter by org — relies on sender/recipient
 *                      being in the same org. Cross-org DMs are blocked at app level, not DB.
 *
 * 047 — Docs:
 *   documents:         RLS ✓  SELECT by org ✓  INSERT checks org ✓
 *                      UPDATE restricted to author or admin ✓
 *                      NOTE: No DELETE policy — docs can't be deleted via RLS. OK for now;
 *                      soft-delete via is_published=false is the intended pattern.
 *
 * 048 — LMS:
 *   courses:           RLS ✓  SELECT by org ✓  All ops admin-only ✓
 *   course_enrollments: RLS ✓  SELECT own or admin ✓  All ops admin-only ✓
 *   certifications:    RLS ✓  SELECT own or admin ✓
 *                      NOTE: No INSERT/UPDATE/DELETE — certs are admin-issued only via
 *                      the "all" policy on courses. Certifications lack a write policy;
 *                      admin writes will need a migration adding one when the UI ships CRUD.
 */

import type { UserRole } from './rbac'

export const MODULE_ACCESS: Record<string, UserRole[] | null> = {
  dashboard: null,
  events: null,
  operations: null,
  'tours-pnl': ['super_admin', 'event_manager'],
  tasks: null,
  calendar: null,
  inbox: null,
  docs: null,
  lms: null,
  support: null,
  hrms: null,
  masters: null,
  office: ['super_admin', 'event_manager', 'office_staff', 'onsite_staff', 'procurement_staff'],
  inventory: ['super_admin', 'event_manager', 'office_staff', 'onsite_staff', 'procurement_staff'],
  staff: ['super_admin', 'event_manager'],
  payments: ['super_admin', 'event_manager', 'office_staff', 'onsite_staff'],
  vendors: ['super_admin', 'event_manager'],
  templates: ['super_admin', 'event_manager'],
  shortages: ['super_admin', 'event_manager', 'office_staff', 'onsite_staff', 'procurement_staff'],
  reports: ['super_admin', 'event_manager', 'office_staff', 'onsite_staff'],
  settings: null,
}
