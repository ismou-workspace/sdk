import { PackageIcon, StarIcon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';

export interface Product {
  id: string;
  name: string;
  price: string;
  /** Written: "4.6". */
  rating?: string;
  site: string;
  /** Its page; without one the name is no link. */
  href?: string;
  image?: string;
}

/** Things to buy, sliding side by side, none put forward. */
export function ProductAnswer({
  products,
  className,
}: {
  products: readonly Product[];
  className?: string;
}) {
  return (
    <ul
      className={cn(
        'words-fade flex w-full min-w-0 gap-2 overflow-x-auto p-1 scrollbar-none',
        className,
      )}
    >
      {products.map((product) => (
        <li
          key={product.id}
          data-surface
          className="relative flex w-50 shrink-0 flex-col rounded-box bg-white p-2 shadow-rest"
        >
          {product.image ? (
            <img
              src={product.image}
              alt=""
              loading="lazy"
              className="h-32 w-full rounded-inner object-cover"
            />
          ) : (
            <span data-free-corners className="grid h-32 place-items-center rounded-inner bg-mist">
              <PackageIcon aria-hidden className="size-6" />
            </span>
          )}
          <div className="p-3">
            {product.href ? (
              <a
                href={product.href}
                target="_blank"
                rel="noreferrer noopener"
                className="-my-2.5 flex min-h-11 items-center font-medium after:absolute after:inset-0 after:rounded-box"
              >
                {product.name}
              </a>
            ) : (
              <b className="block font-medium">{product.name}</b>
            )}
            <small className="block truncate text-grey text-small">{product.site}</small>
            <p className="flex justify-between gap-2">
              <span className="font-medium">{product.price}</span>
              {product.rating && (
                <span className="flex items-center gap-1 text-grey text-small">
                  <StarIcon aria-hidden weight="fill" className="size-3.5" />
                  {product.rating}
                </span>
              )}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
