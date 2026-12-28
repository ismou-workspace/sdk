import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../../src/act/button.tsx';

afterEach(cleanup);

describe('Button', () => {
  it('is a button that submits nothing by default', () => {
    render(<Button>Add</Button>);
    expect(screen.getByRole('button', { name: 'Add' }).getAttribute('type')).toBe('button');
  });

  it('is a link with an href', () => {
    render(<Button href="/connect">Connect</Button>);
    expect(screen.getByRole('link', { name: 'Connect' }).getAttribute('href')).toBe('/connect');
  });

  it('marks the ink action of a surface', () => {
    render(<Button variant="ink">Send</Button>);
    expect(screen.getByRole('button').dataset.ink).toBe('true');
  });

  it('says it is busy, with a spinner instead of its icon', () => {
    render(<Button busy>Sending</Button>);
    expect(screen.getByRole('button').getAttribute('aria-busy')).toBe('true');
  });

  it('does nothing when disabled', () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Send
      </Button>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });
});
