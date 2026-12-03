import {
  ALL_CATEGORIES,
  asItems,
  CURATED_COLLECTIONS,
  CURATED_SECTIONS,
  findCategoryMeta,
  findCollectionMeta,
  listingsForCategory,
  listingsForCollection,
  POPULAR_CATEGORIES,
  toSlug,
} from '~/lib/collections'

describe('collections & categories', () => {
  it('exposes Slack Marketplace collections and popular categories with matching listings', () => {
    expect(POPULAR_CATEGORIES.map((c) => c.title)).toEqual([
      'Analytics',
      'Communication',
      'Developer Tools',
      'HR & Team Culture',
      'Productivity',
      'Social & Fun',
    ])
    expect(ALL_CATEGORIES.length).toBeGreaterThanOrEqual(10)
    expect(CURATED_COLLECTIONS.map((c) => c.slug)).toEqual([
      'workflow-automation',
      'office-365',
      'google-workspace',
      'agent-exchange',
    ])
    expect(CURATED_SECTIONS.length).toBe(9)

    for (const col of CURATED_COLLECTIONS) {
      expect(findCollectionMeta(col.slug)?.title).toBe(col.title)
      expect(listingsForCollection(col.slug).length).toBeGreaterThanOrEqual(3)
    }
    for (const sec of CURATED_SECTIONS) {
      expect(findCollectionMeta(sec.slug)?.title).toBe(sec.title)
      expect(listingsForCollection(sec.slug).length).toBeGreaterThanOrEqual(2)
    }
    for (const cat of ALL_CATEGORIES) {
      expect(findCategoryMeta(cat.slug)?.title).toBe(cat.title)
      expect(listingsForCategory(cat.slug).length).toBeGreaterThanOrEqual(1)
    }
    expect(findCategoryMeta('unknown-cat')).toBeUndefined()
    expect(findCollectionMeta('unknown-col')).toBeUndefined()
    expect(listingsForCategory('unknown-cat')).toEqual([])
    expect(listingsForCollection('unknown-col')).toEqual([])
    expect(toSlug('HR & Team Culture')).toBe('hr-team-culture')
    expect(asItems(listingsForCollection('featured-apps')).every((i) => i.href.startsWith('/mcp/'))).toBe(true)
  })
})
