import { vi } from 'vitest';

/**
 * Node 21+ ships a real `navigator`, so a privacy signal has to be stubbed
 * explicitly rather than assumed absent.
 */
export const stubNavigator = (
  props: { globalPrivacyControl?: boolean; doNotTrack?: string } = {},
) => vi.stubGlobal('navigator', props);

export const stubDocument = (cookie = '') =>
  vi.stubGlobal('document', { cookie });
