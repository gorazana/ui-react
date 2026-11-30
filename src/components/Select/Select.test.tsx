import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Select } from './Select'

describe('Select', () => {
  const options = [
    { value: 'admin', label: 'Administrator' },
    { value: 'editor', label: 'Editor' },
  ]

  it('renders select', () => {
    const { container } = render(
      <Select
        id="role"
        name="role"
        label="User role"
        options={options}
        value="admin"
        onChange={() => {}}
      />,
    )
    const expected =
      '<div class="ui-form-field"><label class="ui-label" for="role">User role</label><select class="ui-field ui-select" id="role" name="role"><option value="admin">Administrator</option><option value="editor">Editor</option></select></div>'
    expect(container.innerHTML).toBe(expected)
  })

  it('renders error state and invalid attribute', () => {
    const { container } = render(
      <Select
        id="role"
        name="role"
        label="User role"
        options={options}
        error="Please pick a role"
      />,
    )
    const select = screen.getByRole('combobox')
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(container.querySelector('.ui-error')).toHaveTextContent('Please pick a role')
  })

  it('handles onChange selection', () => {
    const handleChange = vi.fn()
    render(
      <Select
        id="role"
        name="role"
        label="User role"
        options={options}
        value="admin"
        onChange={handleChange}
      />,
    )
    const select = screen.getByRole('combobox')
    fireEvent.change(select, { target: { value: 'editor' } })
    expect(handleChange).toHaveBeenCalled()
  })

  it('associates compact help and errors with the named control and clears stale error semantics', () => {
    const props = { id: 'compact-role', name: 'role', label: 'Member role', options, compact: true }
    const { rerender } = render(<Select {...props} help="Choose the least access required." error="This role needs owner approval." />)
    const select = screen.getByRole('combobox', { name: 'Member role' })

    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAttribute('aria-describedby', 'compact-role-help compact-role-error')
    expect(screen.getByText('Choose the least access required.')).toHaveAttribute('id', 'compact-role-help')
    expect(screen.getByText('This role needs owner approval.')).toHaveAttribute('id', 'compact-role-error')
    expect(select).toHaveAccessibleDescription('Choose the least access required. This role needs owner approval.')

    rerender(<Select {...props} help="Choose the least access required." />)
    expect(select).not.toHaveAttribute('aria-invalid')
    expect(select).toHaveAttribute('aria-describedby', 'compact-role-help')
    expect(select).toHaveAccessibleDescription('Choose the least access required.')
    expect(screen.queryByText('This role needs owner approval.')).not.toBeInTheDocument()

    rerender(<Select {...props} />)
    expect(select).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByText('Choose the least access required.')).not.toBeInTheDocument()
  })
})
