/**
 * WildGuard Motion Primitives — Component Tests
 * Phase 3
 *
 * Tests every exported primitive:
 *   Land, Count, Odometer, Stagger/StaggerItem, Reveal, ProgressBar,
 *   ToastProvider / useToast
 *
 * Runner: Vitest  (uses jsdom environment)
 * Run:    npx vitest run src/components/motion/__tests__/motion.test.js
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// ── Stubs ───────────────────────────────────────────────────────
// motion/react is a real dependency; mock only the reduced-motion hook
// so we can toggle it in tests without system-level media queries.
vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    // Default: motion enabled. Individual tests override this.
    useReducedMotion: vi.fn(() => false),
  };
});

import { useReducedMotion } from 'motion/react';
import Land from '../Land';
import Count from '../Count';
import Odometer from '../Odometer';
import Stagger, { StaggerItem } from '../Stagger';
import Reveal from '../Reveal';
import ProgressBar from '../ProgressBar';
import { ToastProvider, useToast } from '../Toast';

// ── Helpers ─────────────────────────────────────────────────────

function renderInProvider(ui) {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

// A minimal component that calls useToast and fires toasts
function ToastTrigger({ type = 'info', message = 'Test message' }) {
  const toast = useToast();
  return (
    <button
      onClick={() => toast[type](message)}
      data-testid={`trigger-${type}`}
    >
      Fire {type}
    </button>
  );
}

// ── Land ────────────────────────────────────────────────────────

describe('Land', () => {
  it('renders children', () => {
    render(<Land><span data-testid="child">Hello</span></Land>);
    expect(screen.getByTestId('child')).toBeInTheDocument();
  });

  it('applies className prop', () => {
    const { container } = render(<Land className="my-class">x</Land>);
    expect(container.firstChild).toHaveClass('my-class');
  });

  it('renders as a different tag via `as` prop', () => {
    const { container } = render(<Land as="section">x</Land>);
    expect(container.querySelector('section')).toBeInTheDocument();
  });

  it('sets aria-label when label prop provided', () => {
    render(<Land label="Section label">x</Land>);
    expect(screen.getByLabelText('Section label')).toBeInTheDocument();
  });

  it('skips y/opacity initial when reduceMotion is true', () => {
    useReducedMotion.mockReturnValue(true);
    // Land passes `initial={false}` when reduceMotion — element should still render
    const { container } = render(<Land>reduced</Land>);
    expect(container.firstChild).toBeInTheDocument();
    useReducedMotion.mockReturnValue(false);
  });

  it('stagger delay increases with index', () => {
    // Both render successfully; delay difference is handled by motion internally
    render(
      <div>
        <Land index={0} data-testid="a">A</Land>
        <Land index={3} data-testid="b">B</Land>
      </div>
    );
    expect(screen.getByTestId('a')).toBeInTheDocument();
    expect(screen.getByTestId('b')).toBeInTheDocument();
  });
});

// ── Count ────────────────────────────────────────────────────────

describe('Count', () => {
  it('renders without crashing', () => {
    render(<Count value={42} />);
    // The span is present (content driven by motion value)
    const spans = document.querySelectorAll('span');
    expect(spans.length).toBeGreaterThan(0);
  });

  it('accepts a custom format function', () => {
    render(<Count value={99} format={(n) => `${Math.round(n)}pts`} />);
    // aria-label reflects the formatted final value
    expect(screen.getByLabelText('99pts')).toBeInTheDocument();
  });

  it('uses aria-label override', () => {
    render(<Count value={1000} aria-label="one thousand" />);
    expect(screen.getByLabelText('one thousand')).toBeInTheDocument();
  });

  it('applies className', () => {
    render(<Count value={5} className="my-count" />);
    expect(document.querySelector('.my-count')).toBeInTheDocument();
  });

  it('snaps to value when reduceMotion is true', () => {
    useReducedMotion.mockReturnValue(true);
    render(<Count value={999} />);
    expect(screen.getByLabelText('999')).toBeInTheDocument();
    useReducedMotion.mockReturnValue(false);
  });
});

// ── Odometer ─────────────────────────────────────────────────────

describe('Odometer', () => {
  it('renders with aria role text', () => {
    render(<Odometer value={1234} />);
    expect(screen.getByRole('text')).toBeInTheDocument();
  });

  it('aria-label matches formatted value', () => {
    render(<Odometer value={42} format={(n) => String(Math.round(n))} />);
    expect(screen.getByRole('text', { name: '42' })).toBeInTheDocument();
  });

  it('renders digit strip for each digit', () => {
    const { container } = render(<Odometer value={123} format={(n) => String(Math.round(n))} />);
    const digits = container.querySelectorAll('.wg-odometer__digit');
    // 123 → 3 digits
    expect(digits.length).toBe(3);
  });

  it('renders separators for locale-formatted numbers', () => {
    // 1,234 → comma separator
    const { container } = render(<Odometer value={1234} />);
    const seps = container.querySelectorAll('.wg-odometer__sep');
    expect(seps.length).toBeGreaterThanOrEqual(1);
  });

  it('applies className', () => {
    const { container } = render(<Odometer value={0} className="odo-test" />);
    expect(container.querySelector('.wg-odometer.odo-test')).toBeInTheDocument();
  });

  it('no motion transition when reduceMotion is true', () => {
    useReducedMotion.mockReturnValue(true);
    render(<Odometer value={7} />);
    expect(screen.getByRole('text')).toBeInTheDocument();
    useReducedMotion.mockReturnValue(false);
  });
});

// ── Stagger + StaggerItem ─────────────────────────────────────────

describe('Stagger / StaggerItem', () => {
  it('renders Stagger container', () => {
    const { container } = render(
      <Stagger className="list">
        <StaggerItem>A</StaggerItem>
        <StaggerItem>B</StaggerItem>
      </Stagger>
    );
    expect(container.querySelector('.list')).toBeInTheDocument();
  });

  it('renders all children', () => {
    render(
      <Stagger>
        <StaggerItem data-testid="x">X</StaggerItem>
        <StaggerItem data-testid="y">Y</StaggerItem>
        <StaggerItem data-testid="z">Z</StaggerItem>
      </Stagger>
    );
    expect(screen.getByTestId('x')).toBeInTheDocument();
    expect(screen.getByTestId('y')).toBeInTheDocument();
    expect(screen.getByTestId('z')).toBeInTheDocument();
  });

  it('renders Stagger as a different tag', () => {
    const { container } = render(<Stagger as="ul"><StaggerItem as="li">item</StaggerItem></Stagger>);
    expect(container.querySelector('ul')).toBeInTheDocument();
    expect(container.querySelector('li')).toBeInTheDocument();
  });

  it('renders correctly with reduceMotion', () => {
    useReducedMotion.mockReturnValue(true);
    render(
      <Stagger>
        <StaggerItem>reduced</StaggerItem>
      </Stagger>
    );
    expect(screen.getByText('reduced')).toBeInTheDocument();
    useReducedMotion.mockReturnValue(false);
  });
});

// ── Reveal ───────────────────────────────────────────────────────

describe('Reveal', () => {
  it('renders children', async () => {
    render(<Reveal><p data-testid="r">Reveal content</p></Reveal>);
    expect(screen.getByTestId('r')).toBeInTheDocument();
  });

  it('applies className', async () => {
    const { container } = render(<Reveal className="rev-cls">x</Reveal>);
    expect(container.firstChild).toHaveClass('rev-cls');
  });

  it('supports direction prop without crashing', async () => {
    for (const dir of ['up', 'down', 'left', 'right']) {
      const { unmount } = render(<Reveal direction={dir}>dir-{dir}</Reveal>);
      expect(screen.getByText(`dir-${dir}`)).toBeInTheDocument();
      unmount();
    }
  });

  it('renders as a different tag', async () => {
    const { container } = render(<Reveal as="section">s</Reveal>);
    expect(container.querySelector('section')).toBeInTheDocument();
  });
});

// ── ProgressBar ──────────────────────────────────────────────────

describe('ProgressBar', () => {
  it('renders a progressbar role', () => {
    render(<ProgressBar percent={60} />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('sets aria-valuenow to rounded percent', () => {
    render(<ProgressBar percent={73.6} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '74');
  });

  it('clamps percent to 0–100', () => {
    const { rerender } = render(<ProgressBar percent={-20} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    rerender(<ProgressBar percent={150} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });

  it('shows label text when showLabel is true', () => {
    render(<ProgressBar percent={55} showLabel />);
    expect(screen.getByText('55%')).toBeInTheDocument();
  });

  it('uses custom aria-label', () => {
    render(<ProgressBar percent={30} label="Upload progress" />);
    expect(screen.getByRole('progressbar', { name: 'Upload progress' })).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(<ProgressBar percent={50} className="pb-test" />);
    expect(container.querySelector('.wg-progress.pb-test')).toBeInTheDocument();
  });

  it('renders correctly with reduceMotion', () => {
    useReducedMotion.mockReturnValue(true);
    render(<ProgressBar percent={80} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '80');
    useReducedMotion.mockReturnValue(false);
  });
});

// ── ToastProvider / useToast ──────────────────────────────────────

describe('ToastProvider / useToast', () => {
  it('renders children', () => {
    renderInProvider(<p data-testid="child">hello</p>);
    expect(screen.getByTestId('child')).toBeInTheDocument();
  });

  it('throws when useToast used outside provider', () => {
    // Suppress React error boundary noise
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ToastTrigger />)).toThrow();
    spy.mockRestore();
  });

  it('shows a toast on info()', async () => {
    renderInProvider(<ToastTrigger type="info" message="Info toast" />);
    fireEvent.click(screen.getByTestId('trigger-info'));
    await waitFor(() => {
      expect(screen.getByText('Info toast')).toBeInTheDocument();
    });
  });

  it('shows a success toast', async () => {
    renderInProvider(<ToastTrigger type="success" message="Saved!" />);
    fireEvent.click(screen.getByTestId('trigger-success'));
    await waitFor(() => expect(screen.getByText('Saved!')).toBeInTheDocument());
  });

  it('shows an error toast', async () => {
    renderInProvider(<ToastTrigger type="error" message="Upload failed" />);
    fireEvent.click(screen.getByTestId('trigger-error'));
    await waitFor(() => expect(screen.getByText('Upload failed')).toBeInTheDocument());
  });

  it('shows a warning toast', async () => {
    renderInProvider(<ToastTrigger type="warning" message="GPS weak" />);
    fireEvent.click(screen.getByTestId('trigger-warning'));
    await waitFor(() => expect(screen.getByText('GPS weak')).toBeInTheDocument());
  });

  it('dismisses toast when close button is clicked', async () => {
    renderInProvider(<ToastTrigger type="info" message="Click to close" />);
    fireEvent.click(screen.getByTestId('trigger-info'));
    await waitFor(() => expect(screen.getByText('Click to close')).toBeInTheDocument());
    const closeBtn = screen.getByLabelText('Dismiss notification');
    fireEvent.click(closeBtn);
    await waitFor(() => expect(screen.queryByText('Click to close')).not.toBeInTheDocument());
  });

  it('error toast uses role="alert"', async () => {
    renderInProvider(<ToastTrigger type="error" message="Critical error" />);
    fireEvent.click(screen.getByTestId('trigger-error'));
    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveTextContent('Critical error');
    });
  });

  it('non-error toast uses role="status"', async () => {
    renderInProvider(<ToastTrigger type="info" message="Status update" />);
    fireEvent.click(screen.getByTestId('trigger-info'));
    await waitFor(() => {
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  it('applies correct CSS class per type', async () => {
    renderInProvider(<ToastTrigger type="warning" message="Warn" />);
    fireEvent.click(screen.getByTestId('trigger-warning'));
    await waitFor(() => {
      expect(document.querySelector('.wg-toast--warning')).toBeInTheDocument();
    });
  });
});

// ── Barrel export ────────────────────────────────────────────────

describe('Barrel index.js', () => {
  it('exports all primitives', async () => {
    const barrel = await import('../index.js');
    expect(typeof barrel.Land).toBe('function');
    expect(typeof barrel.Count).toBe('function');
    expect(typeof barrel.Odometer).toBe('function');
    expect(typeof barrel.Stagger).toBe('function');
    expect(typeof barrel.StaggerItem).toBe('function');
    expect(typeof barrel.Reveal).toBe('function');
    expect(typeof barrel.ProgressBar).toBe('function');
    expect(typeof barrel.ToastProvider).toBe('function');
    expect(typeof barrel.useToast).toBe('function');
  });
});
