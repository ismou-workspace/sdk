import { appUrl, useAppSession, useLauncher } from '@ismou-workspace/app-client';
import { APP_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { capitalize } from '@ismou-workspace/translations';
import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import {
  Bar,
  type BarAdd,
  BarZone,
  Launcher,
  type LauncherApp,
  Notice,
  PerchedArtemis,
} from '@ismou-workspace/ui';
import { type ReactNode, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';
import { PlatformMessages } from '../messages/platform-messages.tsx';
import { usePlatformShortcuts } from '../shortcuts/use-platform-shortcuts.ts';
import { isCurrentAppEntry, launchEntry } from '../use-launcher.ts';
import { useBarController } from './bar-context.ts';

export interface AppBarProps {
  /** "Search or ask Artemis" unless said otherwise. */
  placeholder?: string;
  /** The add button: one thing to make, or a menu. Left out: no button. */
  add?: BarAdd;
  /** In place of the closed bar while something is selected or dragged: `SelectionBar`, `DropBar`. */
  instead?: ReactNode;
  /** A pill above the bar: files being imported. */
  above?: ReactNode;
}

/**
 * The closed bar at the bottom of an app's page: the launcher, the field and the add button. Used
 * in `AppPage`'s `bar`, inside the app's router.
 */
export function AppBar({ placeholder, add, instead, above }: AppBarProps) {
  const bar = useBarController();
  const launcher = useLauncher();
  const { appId } = useAppSession();
  const locale = useLocale();
  const t = useSharedMessages();
  const navigate = useNavigate();

  const go = useCallback((path: string) => void navigate(path), [navigate]);
  const zone = useRef<HTMLDivElement>(null);
  usePlatformShortcuts(
    [
      {
        keys: 'C',
        label: t.platform.shortcuts.add,
        when: add !== undefined && instead === undefined,
        // A menu opens from its button, as the keyboard does it.
        run: () => {
          if (add && 'onAct' in add) return add.onAct();
          const button = zone.current?.querySelector<HTMLButtonElement>('button[data-ink]');
          button?.focus();
          button?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        },
      },
    ],
    { group: t.platform.shortcuts.everywhere },
  );

  const entries = launcher.data?.entries ?? [];
  const entry = entries.find((candidate) => isCurrentAppEntry(candidate));
  // Drawn from the first paint, before the core says the app's name.
  const current = entry
    ? { id: entry.id, name: entry.name, src: entry.iconUrl }
    : { id: appId, name: capitalize(appId, locale), src: appUrl(APP_PROTOCOL_PATHS.icon) };
  const apps: LauncherApp[] = entries.length
    ? entries.map(({ id, name, url, iconUrl, more }) => ({
        id,
        name,
        href: url,
        src: iconUrl,
        ...(more && { more }),
      }))
    : [{ ...current, href: '/' }];
  // Artemis stands on the bar wherever she can be asked: she follows what is written, and a press
  // opens the bar in ask mode. She ducks while results or a message show (`BarZone`).
  const asked = bar.value.length > 0;

  return (
    <BarZone
      {...(bar.isOpen && { className: 'invisible' })}
      {...(bar.target !== 'link' &&
        instead === undefined && {
          perched: (
            <PerchedArtemis
              onSpeak={() => bar.open({ mode: 'ask' })}
              state={asked ? 'listens' : 'waits'}
              typed={bar.value.length}
            />
          ),
        })}
      above={
        <>
          {bar.failed && (
            <Notice
              tone="warning"
              title={t.platform.bar.notResponding}
              action={{ label: t.common.retry, onAct: bar.retry }}
              small
            />
          )}
          <PlatformMessages navigate={go} />
          {above}
        </>
      }
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only hears the person coming. */}
      <div ref={zone} onPointerEnter={bar.prepare} onFocus={bar.prepare}>
        {instead ?? (
          <Bar
            app={
              <Launcher
                current={current}
                apps={apps}
                onSelect={({ id }) => {
                  const chosen = entries.find((candidate) => candidate.id === id);
                  if (chosen) launchEntry(chosen, go);
                  else go('/');
                }}
                {...(launcher.data?.version && { version: launcher.data.version })}
              />
            }
            value={bar.value}
            onValueChange={(value) => {
              bar.write(value);
              const following = bar.target !== 'link' && !bar.opening && !bar.failed;
              if (value && following) bar.open({ mode: 'search' });
            }}
            {...(bar.target !== 'link' && {
              onOpen: (mode) => bar.open({ mode }),
            })}
            onSubmit={() => bar.open({ mode: 'ask' })}
            asks={bar.target !== 'link'}
            {...(placeholder !== undefined && { placeholder })}
            {...(add && { add })}
            {...(bar.target === 'down' && { unavailable: t.platform.bar.unavailable })}
          />
        )}
      </div>
    </BarZone>
  );
}
