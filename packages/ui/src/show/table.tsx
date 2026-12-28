import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface TableProps {
  /** What is compared. */
  label: string;
  /** The first column names the rows; the others are numbers, at the right. */
  columns: string[];
  rows: { id: string; name: React.ReactNode; cells: React.ReactNode[] }[];
  className?: string;
}

const cell = 'whitespace-nowrap border-line border-b py-3.5 pr-5 last:pr-0';
/** On a phone the names stay, the numbers slide under them. */
const kept = 'text-left phone:sticky phone:left-0 phone:bg-white';

/** Only to compare numbers; anything else is a list. */
export function Table({ label, columns, rows, className }: TableProps) {
  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full border-collapse tabular-nums">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={cn(
                  cell,
                  'pt-0 font-normal text-grey text-small',
                  index === 0 ? kept : 'text-right',
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className={cn(cell, kept, 'font-medium')}>
                {row.name}
              </th>
              {row.cells.map((value, index) => (
                <td key={columns[index + 1]} className={cn(cell, 'text-right')}>
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
