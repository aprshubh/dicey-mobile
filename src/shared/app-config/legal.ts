export interface LegalLinks {
  privacyUrl: string;
  termsUrl: string;
  deleteAccountUrl: string;
  supportUrl: string;
}

export interface LegalLinkOverrides {
  EXPO_PUBLIC_PRIVACY_URL?: string;
  EXPO_PUBLIC_TERMS_URL?: string;
  EXPO_PUBLIC_DELETE_ACCOUNT_URL?: string;
  EXPO_PUBLIC_SUPPORT_URL?: string;
}

const DEFAULT_PRIVACY_URL = 'https://www.dicey.in/privacy';
const DEFAULT_TERMS_URL = 'https://www.dicey.in/terms';
const DEFAULT_DELETE_ACCOUNT_URL = 'https://www.dicey.in/delete-account';
const DEFAULT_SUPPORT_URL = 'mailto:support@dicey.in';

function sanitizeExternalUrl(raw: string | undefined, fallback: string, allowMailto = false): string {
  const value = raw?.trim();
  if (!value) return fallback;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return parsed.toString();
    if (allowMailto && parsed.protocol === 'mailto:') return value;
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Reads legal/compliance URLs using direct `process.env.EXPO_PUBLIC_*`
 * references so Expo's bundler statically inlines EAS build-time overrides.
 */
export function getLegalLinks(overrides?: LegalLinkOverrides): LegalLinks {
  const rawPrivacy = overrides
    ? overrides.EXPO_PUBLIC_PRIVACY_URL
    : process.env.EXPO_PUBLIC_PRIVACY_URL;
  const rawTerms = overrides
    ? overrides.EXPO_PUBLIC_TERMS_URL
    : process.env.EXPO_PUBLIC_TERMS_URL;
  const rawDeleteAccount = overrides
    ? overrides.EXPO_PUBLIC_DELETE_ACCOUNT_URL
    : process.env.EXPO_PUBLIC_DELETE_ACCOUNT_URL;
  const rawSupport = overrides
    ? overrides.EXPO_PUBLIC_SUPPORT_URL
    : process.env.EXPO_PUBLIC_SUPPORT_URL;

  return {
    privacyUrl: sanitizeExternalUrl(rawPrivacy, DEFAULT_PRIVACY_URL),
    termsUrl: sanitizeExternalUrl(rawTerms, DEFAULT_TERMS_URL),
    deleteAccountUrl: sanitizeExternalUrl(rawDeleteAccount, DEFAULT_DELETE_ACCOUNT_URL),
    supportUrl: sanitizeExternalUrl(rawSupport, DEFAULT_SUPPORT_URL, true),
  };
}
