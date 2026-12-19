import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import styles from './select.module.css'

export interface SelectOption<T extends string = string> {
    value: T
    label: string
    icon?: LucideIcon
    color?: string
    disabled?: boolean
}

interface SelectProps<T extends string = string> {
    value: T
    options: SelectOption<T>[]
    onChange: (value: T) => void
    placeholder?: string
    ariaLabel: string
    disabled?: boolean
    name?: string
}

export function Select<T extends string>({ value, options, onChange, placeholder = 'Select an option', ariaLabel, disabled = false, name }: SelectProps<T>) {
    const selectedOption = options.find(
        (option) => option.value === value,
    )

    return (
        <SelectPrimitive.Root
            value={selectedOption ? value : ''}
            name={name}
            onValueChange={(nextValue) => onChange(nextValue as T)}
            disabled={disabled}
        >
            <SelectPrimitive.Trigger
                className={styles.trigger}
                aria-label={ariaLabel}
            >
                <SelectPrimitive.Value placeholder={placeholder}>
                    {selectedOption && (
                        <span className={styles.value}>
                            {selectedOption.icon && (
                                <selectedOption.icon
                                    size={17}
                                    color={selectedOption.color}
                                    aria-hidden="true"
                                />
                            )}

                            <span>{selectedOption.label}</span>
                        </span>
                    )}
                </SelectPrimitive.Value>

                <SelectPrimitive.Icon className={styles.triggerIcon}>
                    <ChevronDown size={16} aria-hidden="true" />
                </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>

            <SelectPrimitive.Portal>
                <SelectPrimitive.Content
                    className={styles.content}
                    position="popper"
                    sideOffset={5}
                    align="start"
                >
                    <SelectPrimitive.ScrollUpButton
                        className={styles.scrollButton}
                    >
                        <ChevronUp size={16} />
                    </SelectPrimitive.ScrollUpButton>

                    <SelectPrimitive.Viewport className={styles.viewport}>
                        {options.map((option) => {
                            const Icon = option.icon

                            return (
                                <SelectPrimitive.Item
                                    key={option.value}
                                    value={option.value}
                                    disabled={option.disabled}
                                    className={styles.item}
                                >
                                    {Icon && (
                                        <Icon
                                            size={17}
                                            color={option.color}
                                            aria-hidden="true"
                                        />
                                    )}

                                    <SelectPrimitive.ItemText>
                                        {option.label}
                                    </SelectPrimitive.ItemText>

                                    <SelectPrimitive.ItemIndicator
                                        className={styles.itemIndicator}
                                    >
                                        <Check
                                            size={15}
                                            aria-hidden="true"
                                        />
                                    </SelectPrimitive.ItemIndicator>
                                </SelectPrimitive.Item>
                            )
                        })}
                    </SelectPrimitive.Viewport>

                    <SelectPrimitive.ScrollDownButton
                        className={styles.scrollButton}
                    >
                        <ChevronDown size={16} />
                    </SelectPrimitive.ScrollDownButton>
                </SelectPrimitive.Content>
            </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
    )
}
