import { render, screen } from '@testing-library/react';
import { Button } from '../components/ui/Button';

describe('Button Component', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('handles disabled state', () => {
    render(<Button disabled>Disabled Button</Button>);
    const button = screen.getByText('Disabled Button');
    expect(button).toBeDisabled();
  });

  it('shows loading state', () => {
    render(<Button isLoading>Loading Button</Button>);
    // The Button renders children alongside the spinner; the text is preserved
    expect(screen.getByText('Loading Button')).toBeInTheDocument();
    // Spinner SVG should also be present
    expect(document.querySelector('svg.animate-spin')).toBeTruthy();
  });

  it('applies variant classes', () => {
    render(<Button variant="destructive">Delete</Button>);
    const button = screen.getByText('Delete');
    expect(button.getAttribute('class')).toContain('bg-destructive text-destructive-foreground');
  });

  it('applies size classes', () => {
    render(<Button size="lg">Large Button</Button>);
    const button = screen.getByText('Large Button');
    // lg size uses text-base; the button should have that class
    expect(button).toHaveClass('text-base');
  });
});
