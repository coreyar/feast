/// <reference types="cypress" />
import { mount } from '@cypress/react'
import App from '.'
import Strings, { CategoryLabels } from '../../localization/strings'
import { Menu, MenuCategory, createEmptyMenu } from '../../domain/menu'
import { menuKey } from '../../services/menu-store'

/**
 * The menu document these tests read and write, standing in for S3.
 *
 * Each test seeds it explicitly and mounts afterwards, so the tests are
 * independent and can be run or debugged in any order — the previous suite
 * shared one mutating object and only passed top to bottom.
 */
let stored: Menu = createEmptyMenu()

/** Matches the object URL whichever addressing style the SDK picks. */
const menuUrl = `**/${menuKey}*`

const mountWith = (menu: Menu) => {
  stored = menu
  cy.intercept({ method: 'GET', url: menuUrl }, (req) => req.reply({ body: stored })).as('getMenu')
  cy.intercept({ method: 'PUT', url: menuUrl }, (req) => {
    stored = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    req.reply({ statusCode: 200, body: '' })
  }).as('putMenu')
  mount(<App />)
  cy.wait('@getMenu')
}

const menuWith = (partial: Partial<Menu>): Menu => ({ ...createEmptyMenu(), ...partial })

const fernet = { dish: 'Fernu', description: 'Te da energia', owner: 'Gauchito' }
const fish = { dish: 'Fish', description: 'Fried', owner: 'John Silver' }

describe('App', () => {
  it('shows an empty menu before anyone has signed up', () => {
    mountWith(createEmptyMenu())
    cy.contains(Strings.nothingOnTheMenuYet)
  })

  it('renders a menu loaded from storage', () => {
    mountWith(menuWith({ guests: ['Gauchito'], drinks: [fernet] }))
    cy.contains('h2', CategoryLabels[MenuCategory.drinks])
    cy.contains('h3', fernet.dish)
    cy.contains('p', fernet.description)
    cy.contains('h3', 'Gauchito')
  })

  it('completes the full form and persists it', () => {
    mountWith(createEmptyMenu())
    cy.get('button').contains(Strings.signup).click()
    cy.get('input[name="name"]').type('Gauchito')
    cy.get('select[name="category"]').select(MenuCategory.drinks)
    cy.get('input[name="dish"]').type(fernet.dish)
    cy.get('input[name="description"]').type(fernet.description)
    cy.get('button').contains(Strings.save).click()
    cy.wait('@putMenu')

    cy.contains('h3', fernet.dish)
    cy.contains('p', fernet.description)
    cy.contains('h3', 'Gauchito')
    // What reached storage must match what is on screen; the old code wrote the
    // pre-edit menu back and only appeared to work because of shared references.
    cy.then(() => {
      assert.deepEqual(stored.drinks, [fernet])
      assert.deepEqual(stored.guests, ['Gauchito'])
    })
  })

  it('completes the form with only a name', () => {
    mountWith(createEmptyMenu())
    cy.get('button').contains(Strings.signup).click()
    cy.get('input[name="name"]').type('Santiago Motorizado')
    cy.get('button').contains(Strings.save).click()
    cy.wait('@putMenu')
    cy.contains('h3', 'Santiago Motorizado')
    cy.then(() => assert.deepEqual(stored.guests, ['Santiago Motorizado']))
  })

  it('errors with no name', () => {
    mountWith(createEmptyMenu())
    cy.get('button').contains(Strings.signup).click()
    cy.get('input[name="name"]').focus()
    cy.contains('span', Strings.errors.name)
    cy.get('button').contains(Strings.save).should('be.disabled')
  })

  it('errors with a category and no dish', () => {
    mountWith(createEmptyMenu())
    cy.get('button').contains(Strings.signup).click()
    cy.get('input[name="name"]').type('Pablo')
    cy.get('select[name="category"]').select(MenuCategory.appetizer)
    cy.get('input[name="dish"]').focus()
    cy.contains('span', Strings.errors.dish)
  })

  it('errors with a category and no description', () => {
    mountWith(createEmptyMenu())
    cy.get('button').contains(Strings.signup).click()
    cy.get('input[name="name"]').type('Pablo')
    cy.get('select[name="category"]').select(MenuCategory.appetizer)
    cy.get('input[name="description"]').focus()
    cy.contains('span', Strings.errors.description)
  })

  it('edits an item, renaming the guest and moving it to another category', () => {
    mountWith(menuWith({ guests: [fish.owner], entre: [fish] }))
    cy.get('button').contains(Strings.edit).click()
    cy.get(`button[aria-label="${Strings.labels.editItem(fish.dish)}"]`).click()

    cy.get('input[name="name"]').clear().type('Long John')
    cy.get('select[name="category"]').select(MenuCategory.drinks)
    cy.get('input[name="dish"]').clear().type('Rum')
    cy.get('input[name="description"]').clear().type('Dark')
    cy.get('button').contains(Strings.save).click()
    cy.wait('@putMenu')

    cy.contains('h3', 'Rum')
    cy.contains('h3', 'Long John')
    cy.contains('h3', fish.dish).should('not.exist')
    cy.contains('h3', fish.owner).should('not.exist')
    cy.then(() => {
      assert.deepEqual(stored.entre, [])
      assert.deepEqual(stored.drinks, [{ dish: 'Rum', description: 'Dark', owner: 'Long John' }])
      assert.deepEqual(stored.guests, ['Long John'])
    })
  })

  it('deletes an item but keeps the guest', () => {
    mountWith(menuWith({ guests: [fernet.owner], drinks: [fernet] }))
    cy.get('button').contains(Strings.edit).click()
    cy.get(`button[aria-label="${Strings.labels.editItem(fernet.dish)}"]`).click()
    cy.get('button').contains(Strings.delete).click()
    cy.wait('@putMenu')

    cy.contains('h3', fernet.dish).should('not.exist')
    cy.contains('h3', fernet.owner)
    cy.then(() => {
      assert.deepEqual(stored.drinks, [])
      assert.deepEqual(stored.guests, [fernet.owner])
    })
  })

  it('deletes a guest along with what they were bringing', () => {
    mountWith(menuWith({ guests: ['Gauchito', 'Pablo'], drinks: [fernet] }))
    cy.get('button').contains(Strings.edit).click()
    cy.get(`button[aria-label="${Strings.labels.removeGuest('Gauchito')}"]`).click()
    cy.wait('@putMenu')

    cy.contains('h3', 'Gauchito').should('not.exist')
    cy.contains('h3', 'Pablo')
    cy.then(() => {
      assert.deepEqual(stored.guests, ['Pablo'])
      assert.deepEqual(stored.drinks, [])
    })
  })

  it('closes the modal with the Escape key', () => {
    mountWith(createEmptyMenu())
    cy.get('button').contains(Strings.signup).click()
    cy.get('input[name="name"]').should('exist').type('{esc}')
    cy.get('input[name="name"]').should('not.exist')
  })
})
