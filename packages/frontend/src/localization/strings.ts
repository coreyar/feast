import { MenuCategory } from '../domain/menu'

const Strings = {
  event: 'Yummy Meal',
  description: '🙏 ✨ 🙏 ✨ 🙏',
  address: 'My House',
  city: 'Near you',
  guests: 'Guests',
  signup: 'Signup',
  save: 'Save',
  saving: 'Saving…',
  nope: 'Nope',
  bringAnything: 'Do you plan on bringing anything?',
  nothingOnTheMenuYet: 'Nothing on the menu yet',
  preparedBy: 'Prepared by:',
  edit: 'Edit',
  done: 'Done',
  cancel: 'Cancel',
  delete: 'Delete',
  retry: 'Try again',
  loading: 'Loading the menu',
  signupTitle: 'Signup',
  editTitle: 'Edit signup',
  labels: {
    name: 'Name',
    dish: 'Dish',
    description: 'Description',
    closeModal: 'Close',
    editItem: (dish: string): string => `Edit ${dish}`,
    removeGuest: (guest: string): string => `Remove ${guest}`,
  },
  errors: {
    name: 'Name is required.',
    dish: 'Dish is required.',
    description: 'Description is required.',
    updating: 'Something went wrong when trying to update',
    loading: "Couldn't load the menu.",
  },
}

/** Display names for the persisted category keys. */
export const CategoryLabels: Record<MenuCategory, string> = {
  [MenuCategory.appetizer]: 'Appetizer',
  [MenuCategory.entre]: 'Entrée',
  [MenuCategory.side]: 'Side',
  [MenuCategory.dessert]: 'Dessert',
  [MenuCategory.drinks]: 'Drinks',
}

export default Strings
