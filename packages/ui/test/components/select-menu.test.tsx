import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DropdownMenu, DropdownMenuContent } from '../../src/components/dropdown-menu.tsx';
import { SelectOptions } from '../../src/components/select-menu.tsx';

afterEach(cleanup);

describe('SelectOptions', () => {
  it('says quietly what each choice is for', () => {
    render(
      <DropdownMenu open>
        <DropdownMenuContent>
          <SelectOptions
            value="low"
            onValueChange={() => {}}
            options={[
              { value: 'low', label: 'Low', hint: 'Quick replies' },
              { value: 'high', label: 'High' },
            ]}
          />
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    const [low, high] = screen.getAllByRole('menuitemradio');
    expect(within(low as HTMLElement).getByText('Quick replies')).toBeTruthy();
    expect(high?.textContent).toBe('High');
  });
});
