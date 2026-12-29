import React, { useState } from 'react'
import Modal from './modal'
import Button from '../button'
import Input from '../input'
import Select from '../select'
import Strings, { CategoryLabels } from '../../localization/strings'
import {
  MENU_CATEGORIES, MenuCategory, MenuEntry, MenuItem, isMenuCategory,
} from '../../domain/menu'
import './styles.scss'

interface FormProps {
  onSubmit: (entry: MenuEntry) => void
  onDelete: () => void
  item: MenuItem | null
  category: MenuCategory | null
  saving: boolean
}

const OPTIONS = [
  { value: '', label: Strings.nope },
  ...MENU_CATEGORIES.map((category) => ({ value: category, label: CategoryLabels[category] })),
]

const Form = ({
  onSubmit, item, category: initialCategory, onDelete, saving,
}: FormProps): JSX.Element => {
  const [name, setName] = useState(item?.owner ?? '')
  const [category, setCategory] = useState<string>(initialCategory ?? '')
  const [dish, setDish] = useState(item?.dish ?? '')
  const [description, setDescription] = useState(item?.description ?? '')

  const bringingSomething = isMenuCategory(category)
  const nameError = !name.trim() && Strings.errors.name
  const dishError = !dish.trim() && Strings.errors.dish
  const descriptionError = !description.trim() && Strings.errors.description
  const invalid = !!nameError || (bringingSomething && (!!dishError || !!descriptionError))

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (invalid || saving) return
    onSubmit({
      name,
      // An empty selection means "coming, not bringing anything", which on an
      // existing signup removes the dish and keeps the guest.
      category: bringingSomething ? category : null,
      dish: bringingSomething ? dish : '',
      description: bringingSomething ? description : '',
    })
  }

  return (
    <form onSubmit={submit}>
      <Input name="name" label={Strings.labels.name} value={name} onChange={setName} error={nameError} required disabled={saving} />
      <Select name="category" options={OPTIONS} label={Strings.bringAnything} value={category} onChange={setCategory} disabled={saving} />
      {bringingSomething ? (
        <>
          <Input name="dish" label={Strings.labels.dish} value={dish} onChange={setDish} error={dishError} required disabled={saving} />
          <Input
            name="description"
            label={Strings.labels.description}
            value={description}
            onChange={setDescription}
            error={descriptionError}
            required
            disabled={saving}
          />
        </>
      ) : null}
      <div className="modal-footer">
        <Button disabled={invalid || saving} type="submit">{saving ? Strings.saving : Strings.save}</Button>
        {item ? <Button disabled={saving} onClick={onDelete}>{Strings.delete}</Button> : null}
      </div>
    </form>
  )
}

interface AddItemProps extends FormProps {
  visible: boolean
  close: () => void
}

const AddItem = ({
  visible, close, onSubmit, item, category, onDelete, saving,
}: AddItemProps): JSX.Element | null => {
  if (!visible) return null
  return (
    <Modal close={close} title={item ? Strings.editTitle : Strings.signupTitle}>
      <Form onSubmit={onSubmit} item={item} category={category} onDelete={onDelete} saving={saving} />
    </Modal>
  )
}

export default AddItem
