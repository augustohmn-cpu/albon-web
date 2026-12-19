export type Role = 'ADMIN' | 'OFFICE' | 'WAREHOUSE' | 'PRODUCTION' | 'VIEWER'

/** Role names shown to the user. */
export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  OFFICE: 'Escritório',
  WAREHOUSE: 'Almoxarifado',
  PRODUCTION: 'Produção',
  VIEWER: 'Visualização',
}

export const ROLES: Role[] = ['ADMIN', 'OFFICE', 'WAREHOUSE', 'PRODUCTION', 'VIEWER']

/** Same rule as the API's RolesGuard: ADMIN may do everything in its atelier. */
export const hasRole = (user: { role: Role } | null | undefined, roles: Role[]) =>
  !!user && (user.role === 'ADMIN' || roles.includes(user.role))

/** GET /auth/session */
export interface User {
  id: string
  name: string
  email: string
  role: Role
  tenantId: string
}

/** POST /auth/token */
export interface TokenResponse {
  accessToken: string
}

export type ShipmentStatus = 'PENDING' | 'IN_PRODUCTION' | 'COMPLETED' | 'CLOSED'

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  PENDING: 'Aguardando produção',
  IN_PRODUCTION: 'Em produção',
  COMPLETED: 'Produção concluída',
  CLOSED: 'Encerrada',
}

export type LotStatus = 'PENDING' | 'IN_PRODUCTION' | 'DONE' | 'INCOMPLETE' | 'IN_LOAD' | 'INVOICED'

export const LOT_STATUS_LABELS: Record<LotStatus, string> = {
  PENDING: 'Aguardando',
  IN_PRODUCTION: 'Em produção',
  DONE: 'Concluído',
  INCOMPLETE: 'Incompleto',
  IN_LOAD: 'Em carga',
  INVOICED: 'NF emitida',
}

/** Lots that can still be corrected by hand. */
export const EDITABLE_LOT_STATUSES: LotStatus[] = ['PENDING', 'IN_PRODUCTION']

/** Roles that register shipments and fix typos. */
export const SHIPMENT_EDITOR_ROLES: Role[] = ['OFFICE', 'WAREHOUSE']

/** Roles that complete lots or mark them as incomplete. */
export const LOT_CLOSER_ROLES: Role[] = ['OFFICE', 'PRODUCTION']

export interface ShipmentProgress {
  lotCount: number
  doneLots: number
  incompleteLots: number
  pairs: number
  donePairs: number
}

export interface ShipmentListItem extends ShipmentProgress {
  id: string
  code: string
  week: number
  status: ShipmentStatus
  location: string | null
  createdAt: string
}

export interface ShipmentList {
  total: number
  page: number
  pageSize: number
  items: ShipmentListItem[]
}

export interface Lot {
  id: string
  number: number
  reference: string | null
  pairs: number
  /** Only for incomplete lots, and only when known. */
  missingPairs: number | null
  /** Why the lot is incomplete. */
  incompleteNote: string | null
  incompleteSince: string | null
  status: LotStatus
  completedAt: string | null
}

export interface ShipmentDetail extends ShipmentProgress {
  id: string
  code: string
  prefix: string
  week: number
  status: ShipmentStatus
  location: string | null
  createdAt: string
  startedAt: string | null
  closedAt: string | null
  lots: Lot[]
}

/** Response of the lot actions (complete, incomplete, reopen): the lot and its shipment progress. */
export interface LotActionResult {
  lot: Lot
  shipment: ShipmentProgress & {
    id: string
    code: string
    prefix: string
    status: ShipmentStatus
    location: string | null
  }
}

export interface IncompleteLots {
  total: number
  /** Longest stuck first; `lots` has only the incomplete ones. */
  shipments: (LotActionResult['shipment'] & { lots: Lot[] })[]
}

export interface ProductionDay {
  /** Factory day, "2026-11-30". */
  date: string
  pairs: number
  lots: number
  /** Largest first. */
  shipments: { shipmentId: string; pairs: number; lots: number }[]
}

export interface ProductionDashboard {
  today: string
  /** Oldest first, ending today; days without production come as zero. */
  days: ProductionDay[]
  shipments: (ShipmentProgress & { id: string; code: string; status: ShipmentStatus })[]
}

export type LoadStatus = 'BUILDING' | 'AWAITING_INVOICE' | 'INVOICED'

export const LOAD_STATUS_LABELS: Record<LoadStatus, string> = {
  BUILDING: 'Em montagem',
  AWAITING_INVOICE: 'Aguardando NF',
  INVOICED: 'NF emitida',
}

/** One shipment inside a load: one invoice. */
export interface LoadShipment {
  id: string
  shipmentId: string
  code: string
  shipmentStatus: ShipmentStatus
  /** Every lot of the shipment, to show "8 of 30 lots in this load". */
  shipmentLotCount: number
  volumes: number | null
  invoiceNumber: string | null
  invoicedAt: string | null
  invoicedBy: { name: string } | null
  pairs: number
  lots: { id: string; number: number; reference: string | null; pairs: number }[]
}

export interface Load {
  id: string
  status: LoadStatus
  createdAt: string
  /** When it went to the office; replaces the date stamp on the sheet. */
  sentAt: string | null
  createdBy: { name: string }
  maxVolumes: number
  volumes: number
  lotCount: number
  pairs: number
  shipments: LoadShipment[]
}

/** A lot read from a sheet photo, still to be checked before saving. */
export interface DraftLot {
  number: number | null
  reference: string | null
  pairs: number | null
  needsReview: boolean
  issue: string | null
}

/** Result of reading a "Lotes Por Remessa" photo (POST /intake/sheet). Nothing is saved yet. */
export interface SheetDraft {
  shipmentCode: string | null
  codeValid: boolean
  /** Already registered: open it instead of creating it again. */
  existingShipment: { id: string; code: string } | null
  lots: DraftLot[]
  warnings: string[]
}
