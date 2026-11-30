/** Adapted from shadcn/ui; provenance and MIT notice: THIRD_PARTY_NOTICES.md. */
import type { ComponentProps } from 'react'
import { cva } from 'class-variance-authority'

// The semantic public components own variants, labels, errors and current-look
// recipes. These private adapters retain native behavior and compile utilities
// against canonical variables. No Slot, runtime style injection or inline style.
const control = cva('min-w-0 font-body', {
  variants: {
    kind: {
      button: 'inline-flex items-center justify-center whitespace-nowrap',
      input: 'placeholder:text-faint selection:bg-selection selection:text-ink',
      textarea: 'placeholder:text-faint selection:bg-selection selection:text-ink',
    },
  },
})

export function ButtonPrimitive({ className, style: _style, ...props }: ComponentProps<'button'>) {
  return <button {...props} data-slot="button" className={control({ kind: 'button', className })} />
}

export function InputPrimitive({ className, style: _style, ...props }: ComponentProps<'input'>) {
  return <input {...props} data-slot="input" className={control({ kind: 'input', className })} />
}

export function TextareaPrimitive({ className, style: _style, ...props }: ComponentProps<'textarea'>) {
  return <textarea {...props} data-slot="textarea" className={control({ kind: 'textarea', className })} />
}
