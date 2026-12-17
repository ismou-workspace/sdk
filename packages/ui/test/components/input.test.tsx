import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from '../../src/components/input.tsx';
import { FormField } from '../../src/layout/form-field.tsx';

describe('Input', () => {
  it('shows a suffix after the value, outside of it', () => {
    render(
      <FormField label="Name" htmlFor="name" error="Too long">
        <Input defaultValue="Report" suffix=".docx" />
      </FormField>,
    );

    const input = screen.getByRole('textbox', { name: 'Name' });
    expect((input as HTMLInputElement).value).toBe('Report');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('name-error');
    expect(input.parentElement?.textContent).toBe('.docx');
  });
});
