import type { AppManifestDeclaration } from '@ismou-workspace/contracts';

export interface PlatformConfig {
  /** Public URL of this app, its own origin: the `url` of its manifest. */
  appUrl: string;
  /** Origin of the core this app trusts: all it knows of the platform. */
  coreUrl: string;
  /**
   * Where this server reaches the core directly (`http://127.0.0.1:4000` for the apps the core
   * runs), when the core's public URL may not resolve or loop back from here. Browsers, tokens
   * and the issuer keep `coreUrl`: only the server's own requests go there.
   */
  coreInternalUrl?: string;
  /** What the app declares about itself; the platform completes its manifest. */
  manifest: AppManifestDeclaration;
  /**
   * The app's icon, an SVG document served at `APP_PROTOCOL_PATHS.icon` (the core's app switcher
   * shows it). Without one, the icon path answers 404.
   */
  icon?: string;
  /** Outbound HTTP to the core. Defaults to the global `fetch`. */
  fetch?: typeof fetch;
}
