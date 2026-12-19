import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Building2, CircleDot, PauseCircle } from 'lucide-react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Select } from './select'
import type { SelectOption } from './select'

type Status = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED'

const options: SelectOption<Status>[] = [
    {
        value: 'ACTIVE',
        label: 'Active',
        icon: CircleDot,
        color: '#16A34A',
    },
    {
        value: 'ON_HOLD',
        label: 'On hold',
        icon: PauseCircle,
        color: '#D97706',
    },
    {
        value: 'COMPLETED',
        label: 'Completed',
        disabled: true,
    },
]

describe('Select', () => {

    afterEach(() => {
        cleanup()
    })

    it('renders the selected option', () => {
        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
            />,
        )

        expect(screen.getByRole('combobox', {
            name: 'Project status',
        })).toHaveTextContent('Active')
    })

    it('renders the selected option icon', () => {
        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
            />,
        )

        expect(
            screen.getByRole('combobox').querySelector('svg'),
        ).toBeInTheDocument()
    })

    it('opens dropdown when clicked', async () => {
        const user = userEvent.setup()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
            />,
        )

        await user.click(screen.getByRole('combobox'))

        expect(screen.getByRole('option', {
            name: 'On hold',
        })).toBeInTheDocument()
    })

    it('renders all options when opened', async () => {
        const user = userEvent.setup()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
            />,
        )

        await user.click(screen.getByRole('combobox'))

        expect(screen.getAllByRole('option')).toHaveLength(3)
    })

    it('calls onChange when an option is selected', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={onChange}
                ariaLabel="Project status"
            />,
        )

        await user.click(screen.getByRole('combobox'))
        await user.click(screen.getByRole('option', {
            name: 'On hold',
        }))

        expect(onChange).toHaveBeenCalledExactlyOnceWith('ON_HOLD')
    })

    it('marks the selected option', async () => {
        const user = userEvent.setup()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
            />,
        )

        await user.click(screen.getByRole('combobox'))

        expect(screen.getByRole('option', {
            name: 'Active',
        })).toHaveAttribute('aria-selected', 'true')
    })

    it('does not select a disabled option', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={onChange}
                ariaLabel="Project status"
            />,
        )

        await user.click(screen.getByRole('combobox'))

        expect(screen.getByRole('option', {
            name: 'Completed',
        })).toHaveAttribute('aria-disabled', 'true')

        expect(onChange).not.toHaveBeenCalled()
    })

    it('does not open when disabled', async () => {
        const user = userEvent.setup()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
                disabled
            />,
        )

        const trigger = screen.getByRole('combobox')

        expect(trigger).toBeDisabled()

        await user.click(trigger)

        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('closes dropdown when Escape is pressed', async () => {
        const user = userEvent.setup()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
            />,
        )

        await user.click(screen.getByRole('combobox'))

        expect(screen.getByRole('listbox')).toBeInTheDocument()

        await user.keyboard('{Escape}')

        await waitFor(() => {
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
        })
    })

    it('supports keyboard navigation', async () => {
        const user = userEvent.setup()

        render(
            <Select
                value="ACTIVE"
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
            />,
        )

        const trigger = screen.getByRole('combobox')

        trigger.focus()

        await user.keyboard('{Enter}')

        expect(screen.getByRole('listbox')).toBeInTheDocument()

        await user.keyboard('{ArrowDown}')

        expect(screen.getByRole('option', {
            name: 'On hold',
        })).toHaveAttribute('data-highlighted', '')
    })

    it('renders without an icon', () => {
        const workspaceOptions: SelectOption<string>[] = [
            {
                value: 'workspace-1',
                label: 'Team Flow',
                icon: Building2,
            },
            {
                value: 'workspace-2',
                label: 'Development Team',
            },
        ]

        render(
            <Select
                value="workspace-2"
                options={workspaceOptions}
                onChange={vi.fn()}
                ariaLabel="Select workspace"
            />,
        )

        expect(screen.getByRole('combobox')).toHaveTextContent(
            'Development Team',
        )
    })

    it('renders placeholder when value has no matching option', () => {
        render(
            <Select
                value={'UNKNOWN' as Status}
                options={options}
                onChange={vi.fn()}
                ariaLabel="Project status"
                placeholder="Choose status"
            />,
        )

        expect(screen.getByRole('combobox')).toHaveTextContent(
            'Choose status',
        )
    })
})
