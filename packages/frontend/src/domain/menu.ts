/**
 * The menu domain model.
 *
 * Everything in this file is pure: no React, no network, no mutation of its
 * inputs. The app's whole notion of "what a menu is and how it changes" lives
 * here so it can be reasoned about and unit tested without a browser.
 */

/**
 * Persisted category keys. These strings are the property names inside the
 * `meal.json` we store in S3, so they are effectively a wire format — the
 * `entre` misspelling is kept deliberately so previously saved menus keep
 * loading. Display text lives in `localization/strings`.
 */
export enum MenuCategory {
  appetizer = 'appetizer',
  side = 'side',
  entre = 'entre',
  dessert = 'dessert',
  drinks = 'drinks',
}

/** Categories in the order they are rendered. Single source of truth. */
export const MENU_CATEGORIES: readonly MenuCategory[] = [
  MenuCategory.appetizer,
  MenuCategory.entre,
  MenuCategory.side,
  MenuCategory.dessert,
  MenuCategory.drinks,
]

export interface MenuItem {
  dish: string
  description: string
  owner: string
}

export type Menu = {
  guests: string[]
} & {
  [category in MenuCategory]: MenuItem[]
}

/** Points at one item on the menu. */
export interface ItemLocation {
  category: MenuCategory
  index: number
}

/**
 * What the signup form produces. `category` is null when a guest is coming but
 * not bringing anything.
 */
export interface MenuEntry {
  name: string
  category: MenuCategory | null
  dish: string
  description: string
}

export const isMenuCategory = (value: unknown): value is MenuCategory => (
  typeof value === 'string' && (MENU_CATEGORIES as readonly string[]).includes(value)
)

export const createEmptyMenu = (): Menu => MENU_CATEGORIES.reduce(
  (menu, category) => ({ ...menu, [category]: [] }),
  { guests: [] } as unknown as Menu,
)

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
)

const parseItem = (value: unknown): MenuItem | null => {
  if (!isRecord(value)) return null
  const { dish, description, owner } = value
  if (typeof dish !== 'string' || typeof description !== 'string' || typeof owner !== 'string') {
    return null
  }
  return { dish, description, owner }
}

/** Keeps the first occurrence of each name and drops blanks. */
const dedupe = (names: string[]): string[] => {
  const seen = new Set<string>()
  return names.filter((name) => {
    if (!name || seen.has(name)) return false
    seen.add(name)
    return true
  })
}

/**
 * Turns whatever came back from S3 into a well-formed `Menu`.
 *
 * The stored document is world-writable by design (see README), and it may also
 * predate any of the current fields, so nothing about its shape is assumed:
 * anything unrecognised is dropped rather than allowed to crash a render.
 */
export const parseMenu = (raw: unknown): Menu => {
  const source = isRecord(raw) ? raw : {}
  const menu = createEmptyMenu()

  const guests = Array.isArray(source.guests)
    ? source.guests.filter((guest): guest is string => typeof guest === 'string').map((guest) => guest.trim())
    : []
  menu.guests = dedupe(guests)

  MENU_CATEGORIES.forEach((category) => {
    const items = Array.isArray(source[category]) ? (source[category] as unknown[]) : []
    menu[category] = items
      .map(parseItem)
      .filter((item): item is MenuItem => item !== null)
  })

  // An item's owner is always a guest, even if the stored document disagreed.
  menu.guests = dedupe([
    ...menu.guests,
    ...MENU_CATEGORIES.flatMap((category) => menu[category].map((item) => item.owner)),
  ])

  return menu
}

export const isMenuEmpty = (menu: Menu): boolean => (
  MENU_CATEGORIES.every((category) => menu[category].length === 0)
)

export const findItem = (menu: Menu, location: ItemLocation | null): MenuItem | null => {
  if (!location) return null
  return menu[location.category][location.index] ?? null
}

const trimEntry = (entry: MenuEntry): MenuEntry => ({
  name: entry.name.trim(),
  category: entry.category,
  dish: entry.dish.trim(),
  description: entry.description.trim(),
})

const toItem = (entry: MenuEntry): MenuItem => ({
  dish: entry.dish,
  description: entry.description,
  owner: entry.name,
})

/**
 * Adds a guest, plus their dish if they chose a category.
 *
 * A blank name is a no-op: the form already blocks it, and silently inventing
 * an anonymous guest would be worse than doing nothing.
 */
export const addEntry = (menu: Menu, rawEntry: MenuEntry): Menu => {
  const entry = trimEntry(rawEntry)
  if (!entry.name) return menu

  const next: Menu = { ...menu, guests: dedupe([...menu.guests, entry.name]) }
  if (entry.category) {
    next[entry.category] = [...menu[entry.category], toItem(entry)]
  }
  return next
}

/**
 * Rewrites the item at `location`.
 *
 * Handles the three things the original inline version got wrong: renaming the
 * owner renames them in the guest list (matched by name, not by a `findIndex`
 * that returns -1 and clobbers the last guest), moving the dish to a different
 * category actually moves it, and clearing the category deletes the dish while
 * keeping the guest.
 */
export const updateEntry = (menu: Menu, location: ItemLocation, rawEntry: MenuEntry): Menu => {
  const original = findItem(menu, location)
  const entry = trimEntry(rawEntry)
  if (!original || !entry.name) return menu

  const next: Menu = { ...menu }

  // Rename the owner in place so their position in the guest list is kept.
  next.guests = dedupe(menu.guests.map((guest) => (guest === original.owner ? entry.name : guest)))
  if (!next.guests.includes(entry.name)) {
    next.guests = [...next.guests, entry.name]
  }

  if (entry.category === location.category) {
    next[location.category] = menu[location.category].map(
      (item, index) => (index === location.index ? toItem(entry) : item),
    )
    return next
  }

  next[location.category] = menu[location.category].filter((_, index) => index !== location.index)
  if (entry.category) {
    next[entry.category] = [...next[entry.category], toItem(entry)]
  }
  return next
}

/** Removes a dish. The guest stays on the list — they are still coming. */
export const removeItem = (menu: Menu, location: ItemLocation): Menu => {
  if (!findItem(menu, location)) return menu
  return {
    ...menu,
    [location.category]: menu[location.category].filter((_, index) => index !== location.index),
  }
}

/**
 * Removes a guest and anything they were bringing.
 *
 * Matching on name rather than index means a stale index from a concurrent
 * edit can't delete the wrong person. Dropping their dishes keeps the invariant
 * that every item's owner is a guest.
 */
export const removeGuest = (menu: Menu, guest: string): Menu => {
  const next: Menu = { ...menu, guests: menu.guests.filter((name) => name !== guest) }
  MENU_CATEGORIES.forEach((category) => {
    next[category] = menu[category].filter((item) => item.owner !== guest)
  })
  return next
}
