import { apiClient } from '@/lib/api/client'
import {
  OWASP_COVERAGE_STATUS_WIRE_TO_LABEL,
  type OWASPCategory,
  type OWASPCoverageItem,
} from '@/lib/api/types'

interface RawOWASPCategory extends Omit<OWASPCategory, 'coverage_status'> {
  coverage_status: string
}

interface RawOWASPCoverageItem extends Omit<OWASPCoverageItem, 'coverage_status'> {
  coverage_status: string
}

function mapCategory(raw: RawOWASPCategory): OWASPCategory {
  return {
    ...raw,
    coverage_status: OWASP_COVERAGE_STATUS_WIRE_TO_LABEL[raw.coverage_status] ?? raw.coverage_status,
  } as OWASPCategory
}

function mapCoverageItem(raw: RawOWASPCoverageItem): OWASPCoverageItem {
  return {
    ...raw,
    coverage_status: OWASP_COVERAGE_STATUS_WIRE_TO_LABEL[raw.coverage_status] ?? raw.coverage_status,
  } as OWASPCoverageItem
}

export async function listCategories(): Promise<OWASPCategory[]> {
  const raw = await apiClient.get<RawOWASPCategory[]>('/owasp/categories')
  return raw.map(mapCategory)
}

export async function getCoverage(): Promise<OWASPCoverageItem[]> {
  const raw = await apiClient.get<RawOWASPCoverageItem[]>('/owasp/coverage')
  return raw.map(mapCoverageItem)
}
