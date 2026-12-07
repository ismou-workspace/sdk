import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tile, TileGrid, TileTarget, TileText } from '../../src/layout/tile-grid.tsx';

afterEach(cleanup);

describe('Tile', () => {
  it('takes the pale tint of its colour, the quiet one without', () => {
    render(
      <TileGrid>
        <Tile color="green" data-testid="green" />
        <Tile color={null} data-testid="plain" />
      </TileGrid>,
    );

    expect(screen.getByTestId('green').className).toContain('bg-green-soft');
    expect(screen.getByTestId('plain').className).toContain('bg-muted/60');
  });
});

describe('TileText', () => {
  it('holds the start of a text in the field of a picture', () => {
    render(
      <TileGrid>
        <Tile>
          <TileTarget>
            <TileText badge={<svg data-testid="badge" />}>Groceries: eggs, milk</TileText>
          </TileTarget>
        </Tile>
      </TileGrid>,
    );

    const field = screen.getByText('Groceries: eggs, milk');
    expect(field.dataset.slot).toBe('tile-text');
    expect(field.className).toContain('aspect-4/3');
    expect(screen.getByTestId('badge')).toBeTruthy();
  });
});
