import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform } from 'react-native';

let cachedBrowserPackage: string | null | undefined;

async function resolveAndroidBrowserPackage(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  if (cachedBrowserPackage !== undefined) {
    return cachedBrowserPackage ?? undefined;
  }

  try {
    const result = await WebBrowser.getCustomTabsSupportingBrowsersAsync();
    const serviceSet = new Set(result.servicePackages ?? []);
    const fallbackInService = (result.browserPackages ?? []).find((pkg) => serviceSet.has(pkg));

    const picked =
      result.preferredBrowserPackage ||
      result.defaultBrowserPackage ||
      fallbackInService ||
      result.browserPackages?.[0] ||
      null;

    cachedBrowserPackage = picked;
    return picked ?? undefined;
  } catch {
    cachedBrowserPackage = null;
    return undefined;
  }
}

/**
 * 외부 링크(정부24·복지로 등)를 열 때 안드로이드 앱 링크 가로채기를 막기 위해
 * 기본 웹 브라우저 패키지를 직접 지정해 인앱 브라우저(Custom Tabs)로 연다.
 */
export async function openInAppBrowser(rawUrl: string): Promise<void> {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return;
  const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  if (Platform.OS === 'android') {
    const browserPackage = await resolveAndroidBrowserPackage();
    if (browserPackage) {
      try {
        await WebBrowser.openBrowserAsync(normalizedUrl, {
          browserPackage,
          showTitle: true
        });
        return;
      } catch {
        cachedBrowserPackage = undefined;
      }
    }
  }

  try {
    await WebBrowser.openBrowserAsync(normalizedUrl, {
      showTitle: true
    });
  } catch {
    try {
      await Linking.openURL(normalizedUrl);
    } catch {
      // 외부 브라우저 열기까지 모두 실패한 경우 앱 크래시 방지
    }
  }
}
