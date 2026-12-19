/**
 * Same rule as the API (albon-api/src/nest/domains/shipments/helpers/shipment-code.ts), used here
 * only to give instant feedback while typing. The API stays the source of truth.
 */
const SHIPMENT_CODE = /^\d{3}-\d{2}\/\d{2}[A-Z]?$/

export const normalizeShipmentCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, '')

export const isValidShipmentCode = (raw: string) => SHIPMENT_CODE.test(normalizeShipmentCode(raw))

export const MAX_LOT_NUMBER = 999_999
