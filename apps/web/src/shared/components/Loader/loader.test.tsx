import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Loader } from './loader.tsx'

describe('Loader', () => {
    it('should render the loader', () => {
        render(<Loader />)

        expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('should have an accessible loading label', () => {
        render(<Loader />)

        expect(screen.getByRole('status')).toHaveAttribute(
            'aria-label',
            'Loading',
        )
    })

    it('should render three animated dots', () => {
        const { container } = render(<Loader />)

        expect(container.querySelectorAll('[aria-hidden="true"] span'))
            .toHaveLength(3)
    })
})