import {cleanup, render, screen} from '@testing-library/react'
import {afterEach, describe, expect, it} from 'vitest'

import { Badge } from './badge'

describe('Badge', () => {
    afterEach(() => {
        cleanup()
    })

    it('renders children', () => {
        render(<Badge>OWNER</Badge>)

        expect(screen.getByText('OWNER')).toBeInTheDocument()
    })

    it('uses default variant', () => {
        render(<Badge>Default</Badge>)

        expect(screen.getByText('Default').className).toContain('default')
    })

    it('supports success variant', () => {
        render(<Badge variant="success">DONE</Badge>)

        expect(screen.getByText('DONE').className).toContain('success')
    })

    it('supports warning variant', () => {
        render(<Badge variant="warning">WARNING</Badge>)

        expect(screen.getByText('WARNING').className).toContain('warning')
    })

    it('supports danger variant', () => {
        render(<Badge variant="danger">URGENT</Badge>)

        expect(screen.getByText('URGENT').className).toContain('danger')
    })

    it('supports info variant', () => {
        render(<Badge variant="info">INFO</Badge>)

        expect(screen.getByText('INFO').className).toContain('info')
    })

    it('uses md size by default', () => {
        render(<Badge>Default</Badge>)

        expect(screen.getByText('Default').className).toContain('md')
    })

    it('supports sm size', () => {
        render(<Badge size="sm">Small</Badge>)

        expect(screen.getByText('Small').className).toContain('sm')
    })

    it('supports custom className', () => {
        render(<Badge className="custom-badge">Custom</Badge>)

        expect(screen.getByText('Custom').className).toContain('custom-badge')
    })
})
