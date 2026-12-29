import Strings, { CategoryLabels } from '../../localization/strings'
import { MenuCategory, MenuItem } from '../../domain/menu'
import IconButton from '../icon-button'
import './styles.scss'

interface Props {
  category: MenuCategory
  items: MenuItem[]
  editing: boolean
  disabled: boolean
  onSelect: (location: { category: MenuCategory, index: number }) => void
}

const MenuItems = ({
  category, items, editing, disabled, onSelect,
}: Props): JSX.Element | null => {
  if (items.length === 0) return null
  return (
    <section>
      <h2>{CategoryLabels[category]}</h2>
      {items.map(({ dish, description, owner }, index) => (
        // Two guests may bring the same dish, so the owner is part of the key.
        <div className="dish" key={`${category}-${owner}-${dish}`}>
          {editing ? (
            <IconButton
              src="/images/pencil.png"
              label={Strings.labels.editItem(dish)}
              onClick={() => onSelect({ category, index })}
              disabled={disabled}
            />
          ) : null}
          <h3>{dish}</h3>
          <p>{description}</p>
          <p>{`${Strings.preparedBy} ${owner}`}</p>
          <hr />
        </div>
      ))}
    </section>
  )
}

export default MenuItems
