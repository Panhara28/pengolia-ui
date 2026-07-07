import { describe, expect, it } from 'vitest'
import {
  FINDING_CONFIDENCE_WIRE_TO_LABEL,
  FINDING_SEVERITY_LABEL_TO_WIRE,
  FINDING_SEVERITY_WIRE_TO_LABEL,
  FINDING_STATUS_LABEL_TO_WIRE,
  FINDING_STATUS_WIRE_TO_LABEL,
  OWASP_COVERAGE_STATUS_WIRE_TO_LABEL,
  PROJECT_ENVIRONMENT_LABEL_TO_WIRE,
  PROJECT_ENVIRONMENT_WIRE_TO_LABEL,
  PROJECT_STATUS_LABEL_TO_WIRE,
  PROJECT_STATUS_WIRE_TO_LABEL,
  REPORT_FORMAT_WIRE_TO_LABEL,
  RISK_LEVEL_WIRE_TO_LABEL,
  SCAN_STATUS_LABEL_TO_WIRE,
  SCAN_STATUS_WIRE_TO_LABEL,
  SCAN_TYPE_LABEL_TO_WIRE,
  SCAN_TYPE_WIRE_TO_LABEL,
  TOOL_STATUS_WIRE_TO_LABEL,
  USER_ROLE_LABEL_TO_WIRE,
  USER_ROLE_WIRE_TO_LABEL,
} from './types'

/**
 * Every wire<->label pair must be a true bijection: the backend sends
 * snake_case wire values and, for request bodies, the frontend sends them
 * back. A typo in either map (or one map missing an entry the other has)
 * silently breaks requests/responses for that one enum value -- e.g. a scan
 * created with a type that doesn't round-trip would submit `undefined` as
 * scan_type to the backend.
 */
function expectBijection<Wire extends string, Label extends string>(
  wireToLabel: Record<Wire, Label>,
  labelToWire: Record<Label, Wire>,
) {
  const wireKeys = Object.keys(wireToLabel) as Wire[]
  const labelKeys = Object.keys(labelToWire) as Label[]

  expect(wireKeys.length).toBe(labelKeys.length)

  for (const wire of wireKeys) {
    const label = wireToLabel[wire]
    expect(labelToWire[label]).toBe(wire)
  }

  for (const label of labelKeys) {
    const wire = labelToWire[label]
    expect(wireToLabel[wire]).toBe(label)
  }
}

describe('wire <-> label bijections', () => {
  it('user role', () => {
    expectBijection(USER_ROLE_WIRE_TO_LABEL, USER_ROLE_LABEL_TO_WIRE)
  })

  it('project environment', () => {
    expectBijection(PROJECT_ENVIRONMENT_WIRE_TO_LABEL, PROJECT_ENVIRONMENT_LABEL_TO_WIRE)
  })

  it('project status', () => {
    expectBijection(PROJECT_STATUS_WIRE_TO_LABEL, PROJECT_STATUS_LABEL_TO_WIRE)
  })

  it('scan type', () => {
    expectBijection(SCAN_TYPE_WIRE_TO_LABEL, SCAN_TYPE_LABEL_TO_WIRE)
  })

  it('scan status', () => {
    expectBijection(SCAN_STATUS_WIRE_TO_LABEL, SCAN_STATUS_LABEL_TO_WIRE)
  })

  it('finding severity', () => {
    expectBijection(FINDING_SEVERITY_WIRE_TO_LABEL, FINDING_SEVERITY_LABEL_TO_WIRE)
  })

  it('finding status', () => {
    expectBijection(FINDING_STATUS_WIRE_TO_LABEL, FINDING_STATUS_LABEL_TO_WIRE)
  })
})

/**
 * These are read-only in the wire format today (never sent back to the
 * backend in a request body), so there's no LABEL_TO_WIRE counterpart to
 * check bijectively -- just that every value maps to a distinct label with
 * no accidental collisions.
 */
describe('wire -> label maps have no duplicate label values', () => {
  it.each([
    ['risk level', RISK_LEVEL_WIRE_TO_LABEL],
    ['finding confidence', FINDING_CONFIDENCE_WIRE_TO_LABEL],
    ['tool status', TOOL_STATUS_WIRE_TO_LABEL],
    ['owasp coverage status', OWASP_COVERAGE_STATUS_WIRE_TO_LABEL],
    ['report format', REPORT_FORMAT_WIRE_TO_LABEL],
  ])('%s', (_name, map) => {
    const values = Object.values(map)
    expect(new Set(values).size).toBe(values.length)
  })
})

describe('known wire values from the backend enums', () => {
  it('scan type covers all four backend ScanType values', () => {
    expect(Object.keys(SCAN_TYPE_WIRE_TO_LABEL).sort()).toEqual(
      ['passive_baseline_scan', 'authenticated_scan', 'api_scan', 'full_local_staging_scan'].sort(),
    )
  })

  it('finding status covers all five backend FindingStatus values', () => {
    expect(Object.keys(FINDING_STATUS_WIRE_TO_LABEL).sort()).toEqual(
      ['open', 'in_review', 'fixed', 'accepted_risk', 'false_positive'].sort(),
    )
  })

  it('finding severity covers all five backend FindingSeverity values', () => {
    expect(Object.keys(FINDING_SEVERITY_WIRE_TO_LABEL).sort()).toEqual(
      ['critical', 'high', 'medium', 'low', 'informational'].sort(),
    )
  })
})
