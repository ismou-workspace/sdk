import {
  type AppSessionState,
  CORE_PROTOCOL_PATHS,
  ENROLL_PARAM,
} from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CodeBlock, PageState } from '@ismou-workspace/ui';
import { navigateToUrl } from '@ismou-workspace/web-kit';

export interface UnenrolledPageProps {
  session: Extract<AppSessionState, { status: 'unenrolled' }>;
}

/** Where the core reviews this app: its administration, told the app's URL (`ENROLL_PARAM`). */
export function enrollmentUrl(coreUrl: string, appUrl: string): string {
  const url = new URL(CORE_PROTOCOL_PATHS.adminAppsPage, coreUrl);
  url.searchParams.set(ENROLL_PARAM, appUrl);
  return url.href;
}

/**
 * What an app shows until an administrator enrolls it: a link to its review in the core, which
 * reads its manifest by itself, and the manifest, to paste when the core cannot reach the app.
 * The session state is polled meanwhile: the page goes on by itself once enrolled.
 */
export function UnenrolledPage({ session: { manifest, coreUrl } }: UnenrolledPageProps) {
  const t = useSharedMessages().platform.state.waiting;
  return (
    <div className="mx-auto grid min-h-dvh max-w-2xl content-center gap-4 p-4">
      <PageState
        state="gone"
        title={t.title(document.title)}
        text={t.text}
        action={{
          label: t.action,
          onAct: () => navigateToUrl(enrollmentUrl(coreUrl, manifest.url)),
        }}
      />
      <CodeBlock code={JSON.stringify(manifest, null, 2)} />
    </div>
  );
}
