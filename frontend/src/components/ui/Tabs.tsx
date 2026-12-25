import React from 'react';

interface TabsProps {
  defaultValue: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
  className?: string;
  orientation?: 'horizontal' | 'vertical';
}

interface TabsListProps {
  children: React.ReactNode;
  className?: string;
}

interface TabsTriggerProps {
  value: string;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

interface TabsContentProps {
  value: string;
  children: React.ReactNode;
  className?: string;
}

const TabsContext = React.createContext<{ value: string; onChange: (value: string) => void; orientation?: 'horizontal' | 'vertical' } | null>(null);

export const Tabs: React.FC<TabsProps> = ({ defaultValue, onValueChange, children, className = '', orientation = 'horizontal' }) => {
  const [value, setValue] = React.useState(defaultValue);

  const handleChange = (newValue: string) => {
    setValue(newValue);
    onValueChange?.(newValue);
  };

  return (
    <TabsContext.Provider value={{ value, onChange: handleChange, orientation }}>
      <div className={className} data-orientation={orientation}>
        {children}
      </div>
    </TabsContext.Provider>
  );
};

export const TabsList: React.FC<TabsListProps> = ({ children, className = '' }) => {
  const { orientation } = React.useContext(TabsContext) || {};

  return (
    <div
      role="tablist"
      aria-orientation={orientation}
      className={`
        inline-flex items-center justify-center gap-1 p-1 bg-muted rounded-xl
        ${orientation === 'vertical' ? 'flex-col w-fit' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

export const TabsTrigger: React.FC<TabsTriggerProps> = ({ value, children, className = '', disabled }) => {
  const { value: currentValue, onChange, orientation } = React.useContext(TabsContext) || { value: '', onChange: () => {} };
  const isActive = currentValue === value;

  return (
    <button
      role="tab"
      aria-selected={isActive}
      aria-controls={`tabs-content-${value}`}
      id={`tabs-trigger-${value}`}
      onClick={() => !disabled && onChange(value)}
      disabled={disabled}
      className={`
        flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg
        transition-all duration-150 ease-out
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
        ${isActive
          ? 'bg-background text-foreground shadow-sm'
          : 'text-muted-foreground hover:text-foreground hover:bg-background/50'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${orientation === 'vertical' ? 'w-full justify-start' : ''}
        ${className}
      `}
    >
      {children}
    </button>
  );
};

export const TabsContent: React.FC<TabsContentProps> = ({ value, children, className = '' }) => {
  const { value: currentValue } = React.useContext(TabsContext) || { value: '' };
  const isActive = currentValue === value;

  if (!isActive) return null;

  return (
    <div
      role="tabpanel"
      id={`tabs-content-${value}`}
      aria-labelledby={`tabs-trigger-${value}`}
      className={`
        mt-4 animate-fade-in
        ${className}
      `}
    >
      {children}
    </div>
  );
};