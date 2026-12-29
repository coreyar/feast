import {
  MenuCategory,
  addEntry,
  createEmptyMenu,
  isMenuEmpty,
  parseMenu,
  removeGuest,
  removeItem,
  updateEntry,
} from './menu'
import type { Menu, MenuEntry } from './menu'

const entry = (over: Partial<MenuEntry> = {}): MenuEntry => ({
  name: 'Ada', category: MenuCategory.entre, dish: 'Fish', description: 'Fried', ...over,
})

const menuWith = (...entries: MenuEntry[]): Menu => entries.reduce(addEntry, createEmptyMenu())

describe('createEmptyMenu', () => {
  it('has an empty list for every category', () => {
    const menu = createEmptyMenu()
    expect(menu).toEqual({
      guests: [], appetizer: [], side: [], entre: [], dessert: [], drinks: [],
    })
    expect(isMenuEmpty(menu)).toBe(true)
  })
})

describe('parseMenu', () => {
  it('falls back to an empty menu for anything that is not an object', () => {
    expect(parseMenu(null)).toEqual(createEmptyMenu())
    expect(parseMenu('nope')).toEqual(createEmptyMenu())
    expect(parseMenu([1, 2, 3])).toEqual(createEmptyMenu())
  })

  it('drops malformed items and non-string guests instead of throwing', () => {
    const menu = parseMenu({
      guests: ['Ada', 7, null],
      entre: [
        { dish: 'Fish', description: 'Fried', owner: 'Ada' },
        { dish: 'Soup' },
        'not an item',
        null,
      ],
      drinks: 'not a list',
      unknownCategory: [{ dish: 'x', description: 'y', owner: 'z' }],
    })
    expect(menu.guests).toEqual(['Ada'])
    expect(menu.entre).toEqual([{ dish: 'Fish', description: 'Fried', owner: 'Ada' }])
    expect(menu.drinks).toEqual([])
    expect(menu).not.toHaveProperty('unknownCategory')
  })

  it('adds owners that were missing from the guest list', () => {
    const menu = parseMenu({ guests: [], side: [{ dish: 'Bread', description: 'Warm', owner: 'Tim' }] })
    expect(menu.guests).toEqual(['Tim'])
  })

  it('de-duplicates guests', () => {
    expect(parseMenu({ guests: ['Ada', 'Ada', ' '] }).guests).toEqual(['Ada'])
  })
})

describe('addEntry', () => {
  it('adds the guest and their dish', () => {
    const menu = menuWith(entry())
    expect(menu.guests).toEqual(['Ada'])
    expect(menu.entre).toEqual([{ dish: 'Fish', description: 'Fried', owner: 'Ada' }])
  })

  it('adds a guest who is not bringing anything', () => {
    const menu = menuWith(entry({ category: null, dish: '', description: '' }))
    expect(menu.guests).toEqual(['Ada'])
    expect(isMenuEmpty(menu)).toBe(true)
  })

  it('trims whitespace', () => {
    const menu = menuWith(entry({ name: '  Ada  ', dish: ' Fish ', description: ' Fried ' }))
    expect(menu.guests).toEqual(['Ada'])
    expect(menu.entre[0]).toEqual({ dish: 'Fish', description: 'Fried', owner: 'Ada' })
  })

  it('does not list the same guest twice', () => {
    const menu = menuWith(entry(), entry({ category: MenuCategory.drinks, dish: 'Wine', description: 'Red' }))
    expect(menu.guests).toEqual(['Ada'])
    expect(menu.entre).toHaveLength(1)
    expect(menu.drinks).toHaveLength(1)
  })

  it('ignores a blank name', () => {
    const menu = createEmptyMenu()
    expect(addEntry(menu, entry({ name: '   ' }))).toBe(menu)
  })

  it('does not mutate the menu it was given', () => {
    const before = menuWith(entry())
    const snapshot = JSON.parse(JSON.stringify(before))
    addEntry(before, entry({
      name: 'Tim', category: MenuCategory.side, dish: 'Bread', description: 'Warm',
    }))
    expect(before).toEqual(snapshot)
  })
})

describe('updateEntry', () => {
  const location = { category: MenuCategory.entre, index: 0 }

  it('edits the dish in place', () => {
    const menu = updateEntry(menuWith(entry()), location, entry({ dish: 'Trout', description: 'Grilled' }))
    expect(menu.entre).toEqual([{ dish: 'Trout', description: 'Grilled', owner: 'Ada' }])
  })

  it('renames the owner in the guest list without disturbing other guests', () => {
    const start = menuWith(
      entry({
        name: 'Tim', category: null, dish: '', description: '',
      }),
      entry(),
      entry({
        name: 'Zoe', category: null, dish: '', description: '',
      }),
    )
    const menu = updateEntry(start, { category: MenuCategory.entre, index: 0 }, entry({ name: 'Ada Lovelace' }))
    expect(menu.guests).toEqual(['Tim', 'Ada Lovelace', 'Zoe'])
    expect(menu.entre[0].owner).toBe('Ada Lovelace')
  })

  it('adds the owner to the guest list when they were missing from it', () => {
    // The old code used findIndex(...) === -1 with splice, which overwrote the
    // last guest instead of adding the renamed one.
    const start: Menu = {
      ...menuWith(entry({
        name: 'Tim', category: null, dish: '', description: '',
      }), entry()),
      guests: ['Tim'],
    }
    const menu = updateEntry(start, location, entry({ name: 'Ada Lovelace' }))
    expect(menu.guests).toEqual(['Tim', 'Ada Lovelace'])
  })

  it('moves the dish when the category changes', () => {
    const menu = updateEntry(menuWith(entry()), location, entry({ category: MenuCategory.drinks, dish: 'Wine', description: 'Red' }))
    expect(menu.entre).toEqual([])
    expect(menu.drinks).toEqual([{ dish: 'Wine', description: 'Red', owner: 'Ada' }])
  })

  it('removes the dish but keeps the guest when the category is cleared', () => {
    const menu = updateEntry(menuWith(entry()), location, entry({ category: null, dish: '', description: '' }))
    expect(menu.entre).toEqual([])
    expect(menu.guests).toEqual(['Ada'])
  })

  it('leaves the menu alone when the location does not exist', () => {
    const start = menuWith(entry())
    expect(updateEntry(start, { category: MenuCategory.drinks, index: 0 }, entry())).toBe(start)
    expect(updateEntry(start, { category: MenuCategory.entre, index: 9 }, entry())).toBe(start)
  })

  it('does not mutate the menu it was given', () => {
    const before = menuWith(entry())
    const snapshot = JSON.parse(JSON.stringify(before))
    updateEntry(before, location, entry({ name: 'Tim', category: MenuCategory.drinks, dish: 'Wine' }))
    expect(before).toEqual(snapshot)
  })
})

describe('removeItem', () => {
  it('removes the dish and keeps the guest, who is still coming', () => {
    const menu = removeItem(menuWith(entry()), { category: MenuCategory.entre, index: 0 })
    expect(menu.entre).toEqual([])
    expect(menu.guests).toEqual(['Ada'])
  })

  it('removes the right dish when several share a category', () => {
    const start = menuWith(
      entry({ name: 'Ada', dish: 'Fish' }),
      entry({ name: 'Tim', dish: 'Bread' }),
      entry({ name: 'Zoe', dish: 'Stew' }),
    )
    const menu = removeItem(start, { category: MenuCategory.entre, index: 1 })
    expect(menu.entre.map((item) => item.dish)).toEqual(['Fish', 'Stew'])
  })

  it('leaves the menu alone when the location does not exist', () => {
    const start = menuWith(entry())
    expect(removeItem(start, { category: MenuCategory.entre, index: 4 })).toBe(start)
  })
})

describe('removeGuest', () => {
  it('removes the guest and everything they were bringing', () => {
    const start = menuWith(
      entry(),
      entry({ category: MenuCategory.drinks, dish: 'Wine', description: 'Red' }),
      entry({
        name: 'Tim', category: MenuCategory.side, dish: 'Bread', description: 'Warm',
      }),
    )
    const menu = removeGuest(start, 'Ada')
    expect(menu.guests).toEqual(['Tim'])
    expect(menu.entre).toEqual([])
    expect(menu.drinks).toEqual([])
    expect(menu.side).toHaveLength(1)
  })

  it('matches on name so a stale index cannot delete the wrong person', () => {
    const start = menuWith(
      entry({
        name: 'Ada', category: null, dish: '', description: '',
      }),
      entry({
        name: 'Tim', category: null, dish: '', description: '',
      }),
    )
    expect(removeGuest(start, 'Nobody').guests).toEqual(['Ada', 'Tim'])
  })

  it('does not mutate the menu it was given', () => {
    const before = menuWith(entry())
    const snapshot = JSON.parse(JSON.stringify(before))
    removeGuest(before, 'Ada')
    expect(before).toEqual(snapshot)
  })
})
