import React from 'react'
import { cn } from '@/lib/cn'

interface TabsContextValue {
  value: string
  onChange: (value: string) => void
}

const TabsContext = React.createContext<TabsContextValue | null>(null)

export interface TabsProps {
  defaultValue: string
  onValueChange?: (value: string) => void
  children: React.ReactNode
  className?: string
}

export const Tabs = ({ defaultValue, onValueChange, children, className = '' }: TabsProps) => {
  const [value, setValue] = React.useState(defaultValue)
  const handleChange = (nextValue: string) => {
    setValue(nextValue)
    onValueChange?.(nextValue)
  }
  return (
    <TabsContext.Provider value={{ value, onChange: handleChange }}>
      <div className={cn('flex flex-col gap-1', className)}>{children}</div>
    </TabsContext.Provider>
  )
}

Tabs.displayName = 'Tabs'

export interface TabsListProps {
  children: React.ReactNode
  className?: string
}

export const TabsList = ({ children, className = '' }: TabsListProps) => (
  <div role="tablist" aria-orientation="horizontal" className={cn('flex items-center gap-1', className)}>
    {children}
  </div>
)

TabsList.displayName = 'TabsList'

export interface TabsTriggerProps {
  value: string
  children: React.ReactNode
  className?: string
  disabled?: boolean
}

export const TabsTrigger = ({ value, children, className = '', disabled }: TabsTriggerProps) => {
  const ctx = React.useContext(TabsContext) ?? { value: '', onChange: () => {} }
  const isActive = ctx.value === value
  return (
    <button
      role="tab"
      aria-selected={isActive}
      aria-controls={`tabs-content-${value}`}
      id={`tabs-trigger-${value}`}
      onClick={() => (disabled ? undefined : ctx.onChange(value))}
      disabled={disabled}
      className={cn(
        'flex items-center justify-center border-b-[1px] border-b-transparent px-[20px] py-[10px] text-sm text-[var(--color-ink-2)] hover:text-[var(--color-ink)] hover:border-color-[var(--color-rule-2)]',
        isActive ? 'border-b-[var(--color-accent)] text-[var(--color-ink)]' : '',
        disabled && 'opacity-50 pointer-events-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]',
        className
      )}
    >
      {children}
    </button>
  )
}

TabsTrigger.displayName = 'TabsTrigger'

export interface TabsContentProps {
  value: string
  children: React.ReactNode
  className?: string
}

export const TabsContent = ({ value, children, className = '' }: TabsContentProps) => {
  const ctx = React.useContext(TabsContext) ?? { value: '' }
  if (ctx.value !== value) return null
  return (
    <div
      role="tabpanel"
      id={`tabs-content-${value}`}
      aria-labelledby={`tabs-trigger-${value}`}
      className={cn('flex flex-col gap-3', className)}
    >
      {children}
    </div>
  )
}

TabsContent.displayName = 'TabsContent'
