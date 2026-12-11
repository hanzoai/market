import { describe, expect, it } from 'vitest'
import { CANONICAL_FAMILIES, getPickerModels, resolveModelById } from './models'

describe('hanzoai/market canonical model registry', () => {
  it('orders families alphabetically Enso -> Kai -> Zen and exposes complete provenance metadata', () => {
    expect([...CANONICAL_FAMILIES]).toEqual(['Enso', 'Kai', 'Zen'])
    const picker = getPickerModels()
    expect([...new Set(picker.map((m) => m.family))]).toEqual(['Enso', 'Kai', 'Zen'])

    for (const m of picker) {
      expect(m.architecture.length).toBeGreaterThan(0)
      expect(m.revision.length).toBeGreaterThan(0)
      expect('checksum' in m).toBe(true)
      expect(m.license.length).toBeGreaterThan(0)
      expect(m.capabilities.length).toBeGreaterThan(0)
      expect(m.contextLength).toBeGreaterThan(0)
      expect(m.backendCompatibility.length).toBeGreaterThan(0)
      expect(['downloadable', 'local', 'remote']).toContain(m.availability)
    }
  })

  it('hides superseded Zen 6 flagships from default pickers without silent weight substitution', () => {
    const pickerIds = new Set(getPickerModels().map((m) => m.id))
    for (const id of ['zen6', 'zen6-max', 'zen6-coder', 'zen6-flash']) {
      expect(pickerIds.has(id)).toBe(false)
      const resolved = resolveModelById(id)
      expect(resolved).toBeDefined()
      expect(resolved?.id).toBe(id)
      expect(resolved?.deprecated).toBe(true)
      expect(resolved?.hiddenInPicker).toBe(true)
      expect(resolved?.hfRepo).toMatch(/^zenlm\/zen6/)
      expect(resolved?.hfRepo).not.toMatch(/zen7/)
    }
  })
})
