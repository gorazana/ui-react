import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ButtonPrimitive, InputPrimitive, TextareaPrimitive } from './controls'

describe('adapted shadcn control boundary', () => {
  it('retains native control semantics without allowing inline style injection', () => {
    const { container } = render(<>
      <ButtonPrimitive type="submit" disabled style={{ color: 'red' }}>Save</ButtonPrimitive>
      <InputPrimitive aria-label="Name" name="name" required aria-invalid="true" style={{ color: 'red' }} />
      <TextareaPrimitive aria-label="Notes" rows={4} style={{ color: 'red' }} />
    </>)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeRequired()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('rows', '4')
    expect(container.querySelector('[style]')).toBeNull()
    expect(container.querySelector('style')).toBeNull()
  })
})
