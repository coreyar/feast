import { useState } from 'react'
import Spinner from '../spinner'
import Button from '../button'
import IconButton from '../icon-button'
import Strings from '../../localization/strings'
import AddItemModal from '../modal/add-item'
import useMenu from '../../hooks/use-menu'
import {
  ItemLocation, MENU_CATEGORIES, MenuEntry, addEntry, findItem, isMenuEmpty, removeGuest, removeItem, updateEntry,
} from '../../domain/menu'
import MenuItems from './menu-items'
import './styles.scss'

const Menu = (): JSX.Element => {
  const {
    menu, status, saving, saveFailed, reload, commit,
  } = useMenu()
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<ItemLocation | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  if (status === 'loading') return <Spinner label={Strings.loading} />

  if (status === 'failed' || !menu) {
    return (
      <div className="component__menu">
        <p className="error">{Strings.errors.loading}</p>
        <Button onClick={reload}>{Strings.retry}</Button>
      </div>
    )
  }

  const closeModal = () => {
    setModalOpen(false)
    setSelected(null)
  }

  // Every mutation goes the same way: derive the next menu with a pure
  // function, persist it, and only adopt it once the write succeeded. The old
  // version mutated the current menu in place and then wrote the pre-edit
  // object back to S3.
  const submitEntry = async (entry: MenuEntry) => {
    const next = selected ? updateEntry(menu, selected, entry) : addEntry(menu, entry)
    if (await commit(next)) closeModal()
  }

  const deleteSelected = async () => {
    if (!selected) return
    if (await commit(removeItem(menu, selected))) closeModal()
  }

  const deleteGuest = (guest: string) => commit(removeGuest(menu, guest))

  const toggleEditing = () => {
    setEditing(!editing)
    setSelected(null)
  }

  return (
    <div className="component__menu" aria-busy={saving}>
      {saveFailed ? <p className="error" role="alert">{Strings.errors.updating}</p> : null}
      {isMenuEmpty(menu) ? <p>{Strings.nothingOnTheMenuYet}</p> : null}

      {MENU_CATEGORIES.map((category) => (
        <MenuItems
          key={category}
          category={category}
          items={menu[category]}
          editing={editing}
          disabled={saving}
          onSelect={(location) => { setSelected(location); setModalOpen(true) }}
        />
      ))}

      {menu.guests.length > 0 ? (
        <div className="component__guests">
          <h2>{Strings.guests}</h2>
          {menu.guests.map((guest) => (
            <div className="guest" key={guest}>
              <h3>{guest}</h3>
              {editing ? (
                <IconButton
                  src="/images/delete.png"
                  label={Strings.labels.removeGuest(guest)}
                  onClick={() => deleteGuest(guest)}
                  disabled={saving}
                />
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      <div className="buttons">
        {!editing ? (
          <Button disabled={saving} onClick={() => { setSelected(null); setModalOpen(true) }}>{Strings.signup}</Button>
        ) : null}
        <Button disabled={saving} onClick={toggleEditing} className="edit">
          {editing ? Strings.done : Strings.edit}
        </Button>
      </div>

      <AddItemModal
        visible={modalOpen}
        close={closeModal}
        onSubmit={submitEntry}
        onDelete={deleteSelected}
        saving={saving}
        item={findItem(menu, selected)}
        category={selected?.category ?? null}
      />
    </div>
  )
}

export default Menu
