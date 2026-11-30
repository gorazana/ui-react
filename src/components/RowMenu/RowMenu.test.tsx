import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { router } from '@inertiajs/react'
import { ConfirmProvider } from '../ConfirmDialog'
import { RowMenu } from './RowMenu'
import { Drawer } from '../Drawer'

describe('RowMenu', () => {
  it('opens floating menu portaled to body on trigger click', () => {
    const handleEdit = vi.fn()
    render(
      <RowMenu
        label="Actions for Ada"
        items={[
          { label: 'Edit', onClick: handleEdit },
          { label: 'Delete', intent: 'danger', onClick: vi.fn() },
        ]}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Actions for Ada' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    fireEvent.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('menu')
    expect(menu).toBeInTheDocument()
    expect(menu.parentElement).toBe(document.body)
    expect(menu).not.toHaveAttribute('style')

    const editBtn = screen.getByRole('menuitem', { name: 'Edit' })
    fireEvent.click(editBtn)
    expect(handleEdit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('fails closed without a confirmation provider and never uses a browser dialog', async () => {
    const post = vi.spyOn(router, 'post').mockImplementation(() => {})
    const nativeConfirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    try {
      render(<RowMenu label="Actions" items={[{ label: 'Archive', action: '/records/1/archive', confirm: 'Archive this record?' }]} />)
      fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
      fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }))
      await Promise.resolve()
      expect(nativeConfirm).not.toHaveBeenCalled()
      expect(post).not.toHaveBeenCalled()
    } finally {
      post.mockRestore()
      nativeConfirm.mockRestore()
    }
  })

  it('keeps its floating actions inside the owning native modal', () => {
    render(<dialog open aria-label="Edit record"><RowMenu label="Record actions" items={[{ label: 'Inspect', onClick: vi.fn() }]} /></dialog>)
    fireEvent.click(screen.getByRole('button', { name: 'Record actions' }))
    expect(screen.getByRole('menu').parentElement).toBe(screen.getByRole('dialog', { name: 'Edit record' }))
    expect(screen.getByRole('menu')).toHaveAttribute('data-dialog-menu')
  })

  it('keeps nonmodal actions inside their main landmark and outside a clipping region', () => {
    render(<main><div className="ui-data-region"><RowMenu label="Record actions" items={[{ label: 'Inspect', onClick: vi.fn() }]} /></div></main>)
    fireEvent.click(screen.getByRole('button', { name: 'Record actions' }))
    const menu = screen.getByRole('menu')
    expect(menu.parentElement).toBe(screen.getByRole('main'))
    expect(menu).not.toHaveAttribute('data-dialog-menu')
    expect(menu).not.toHaveAttribute('style')
  })

  it('closes its menu on Escape before the underlying drawer', () => {
    const close = vi.fn()
    render(<Drawer title="Edit record" closeUrl="/records" onClose={close}><RowMenu label="Record actions" items={[{ label: 'Inspect', onClick: vi.fn() }]} /></Drawer>)
    fireEvent.click(screen.getByRole('button', { name: 'Record actions' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(close).not.toHaveBeenCalled()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(close).toHaveBeenCalledOnce()
  })

  it('opens with keyboard focus and supports arrow, boundary, and Tab navigation', () => {
    render(<><RowMenu label="Record actions" items={[{ label: 'Archive', onClick: vi.fn() }, { label: 'Inspect', onClick: vi.fn() }, { label: 'Restore', onClick: vi.fn() }]} /><button>Next control</button></>)
    const trigger = screen.getByRole('button', { name: 'Record actions' })
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(screen.getByRole('menuitem', { name: 'Archive' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(screen.getByRole('menuitem', { name: 'Inspect' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('menuitem', { name: 'Restore' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(screen.getByRole('menuitem', { name: 'Archive' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(screen.getByRole('menuitem', { name: 'Restore' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Home' })
    expect(screen.getByRole('menuitem', { name: 'Archive' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(screen.queryByRole('menu')).toBeNull()
    // The real browser's default Tab moves from the returned trigger to the
    // next control; jsdom does not perform the default focus traversal.
    expect(trigger).toHaveFocus()
    fireEvent.keyDown(trigger, { key: 'ArrowUp' })
    expect(screen.getByRole('menuitem', { name: 'Restore' })).toHaveFocus()
  })

  it('closes on Escape key and restores focus to trigger', () => {
    render(
      <RowMenu
        label="Actions for Ada"
        items={[{ label: 'View', href: '/users/1' }]}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Actions for Ada' })
    fireEvent.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(document.activeElement).toBe(trigger)
  })

  it('closes when clicking outside the menu', () => {
    render(
      <div>
        <span data-testid="outside">Outside</span>
        <RowMenu
          label="Actions"
          items={[{ label: 'View', href: '/users/1' }]}
        />
      </div>,
    )

    const trigger = screen.getByRole('button', { name: 'Actions' })
    fireEvent.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()

    fireEvent.mouseDown(screen.getByTestId('outside'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('offers a file download as a plain link with the download attribute', () => {
    render(<RowMenu label="Actions for report.csv" items={[{ label: 'Download', glyph: 'download', href: '/files/1/download', download: true }, { label: 'Open', href: '/files/1' }]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Actions for report.csv' }))
    expect(screen.getByRole('menuitem', { name: 'Download' })).toHaveAttribute('download')
    expect(screen.getByRole('menuitem', { name: 'Download' })).toHaveAttribute('href', '/files/1/download')
    expect(screen.getByRole('menuitem', { name: 'Open' })).not.toHaveAttribute('download')
  })
  it('opens same-origin pages with Inertia unless the item opts out of it (UX1)', () => {
    const visit = vi.spyOn(router, 'visit').mockImplementation(() => {})
    try {
      render(<RowMenu label="Actions" items={[{ label: 'Open', href: '/files/1' }, { label: 'Enter', href: '/support/enter', reload: true }, { label: 'Elsewhere', href: 'https://other.example.test/' }]} />)
      fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
      const enter = screen.getByRole('menuitem', { name: 'Enter' })
      enter.addEventListener('click', (event) => event.preventDefault(), { once: true })
      fireEvent.click(enter)
      expect(visit).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
      const elsewhere = screen.getByRole('menuitem', { name: 'Elsewhere' })
      elsewhere.addEventListener('click', (event) => event.preventDefault(), { once: true })
      fireEvent.click(elsewhere)
      expect(visit).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
      fireEvent.click(screen.getByRole('menuitem', { name: 'Open' }))
      expect(visit).toHaveBeenCalledWith('/files/1', expect.any(Object))
    } finally {
      visit.mockRestore()
    }
  })

  it('posts an action with Inertia after its confirmation, keeping the token and fields (UX1)', async () => {
    const post = vi.spyOn(router, 'post').mockImplementation(() => {})
    try {
      render(<ConfirmProvider><RowMenu label="Actions" token="t0" items={[{ label: 'Archive', action: '/records/1/archive', fields: { confirm: '1' }, confirm: 'Archive it?', confirmLabel: 'Archive record', intent: 'danger' }]} /></ConfirmProvider>)
      fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
      const item = screen.getByRole('menuitem', { name: 'Archive' })
      expect(item.closest('form')).toBeNull()
      fireEvent.click(item)
      expect(post).not.toHaveBeenCalled()
      fireEvent.click(await screen.findByRole('button', { name: 'Archive record' }))
      await waitFor(() => expect(post).toHaveBeenCalledWith('/records/1/archive', { _token: 't0', confirm: '1' }, expect.objectContaining({ preserveScroll: true, onFinish: expect.any(Function) })))
    } finally {
      post.mockRestore()
    }
  })

  it('keeps a native form post for an action that leaves the page (UX1)', () => {
    render(<RowMenu label="Actions" token="t0" items={[{ label: 'Enter', action: '/support/1/enter', reload: true }]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
    const form = screen.getByRole('menuitem', { name: 'Enter' }).closest('form')
    expect(form).toHaveAttribute('action', '/support/1/enter')
    expect(form).toHaveAttribute('method', 'post')
    expect(form?.querySelector('input[name="_token"]')).toHaveValue('t0')
  })
  it('posts an action on another origin natively and returns focus to the trigger after a same-page action (UX1)', async () => {
    const post = vi.spyOn(router, 'post').mockImplementation((_url, _data, options) => { (options as { onFinish?: () => void } | undefined)?.onFinish?.() })
    try {
      render(<RowMenu label="Actions" items={[{ label: 'Elsewhere', action: 'https://other.example.test/act' }, { label: 'Refresh', action: '/records/1/refresh' }]} />)
      const trigger = screen.getByRole('button', { name: 'Actions' })
      fireEvent.click(trigger)
      expect(screen.getByRole('menuitem', { name: 'Elsewhere' }).closest('form')).toHaveAttribute('action', 'https://other.example.test/act')
      fireEvent.click(screen.getByRole('menuitem', { name: 'Refresh' }))
      await waitFor(() => expect(post).toHaveBeenCalledWith('/records/1/refresh', {}, expect.objectContaining({ preserveScroll: true })))
      await waitFor(() => expect(trigger).toHaveFocus())
    } finally {
      post.mockRestore()
    }
  })
})
