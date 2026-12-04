import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, ToastAndroid, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import WebView, { type WebViewMessageEvent, type WebViewNavigation, type WebViewProps } from 'react-native-webview';
import mobileAds, { AdEventType, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';

const WEB_URL = 'https://dreamsoban.app/?app=1';
const REAL_REWARDED_UNIT_ID = 'ca-app-pub-1356528417680958/6544708419';
const REWARDED_AD_UNIT_ID = __DEV__ ? TestIds.REWARDED : REAL_REWARDED_UNIT_ID;

const INTERNAL_HOSTS = new Set([
  'dreamsoban.app',
  'www.dreamsoban.app',
]);

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebView> }
>;

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const lastBackPressRef = useRef(0);

  const rewardedRef = useRef<RewardedAd | null>(null);
  const adLoadedRef = useRef(false);
  const adEarnedRef = useRef(false);
  const pendingAdShowRef = useRef(false);

  const postToWeb = useCallback((payload: Record<string, unknown>) => {
    const jsonStr = JSON.stringify(payload);
    webViewRef.current?.injectJavaScript(
      `try { window.dispatchEvent(new MessageEvent('message', { data: ${JSON.stringify(jsonStr)} })); } catch (e) {} true;`
    );
  }, []);

  const loadRewardedAd = useCallback(() => {
    if (Platform.OS === 'web') return;
    try {
      const ad = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID, {
        requestNonPersonalizedAdsOnly: true,
      });
      adLoadedRef.current = false;

      ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
        adLoadedRef.current = true;
        if (pendingAdShowRef.current) {
          pendingAdShowRef.current = false;
          adEarnedRef.current = false;
          ad.show().catch(() => {
            postToWeb({ type: 'REWARDED_AD_CLOSED' });
          });
        }
      });

      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        adEarnedRef.current = true;
      });

      ad.addAdEventListener(AdEventType.CLOSED, () => {
        adLoadedRef.current = false;
        const earned = adEarnedRef.current;
        adEarnedRef.current = false;
        postToWeb({ type: earned ? 'REWARDED_AD_DONE' : 'REWARDED_AD_CLOSED' });
        loadRewardedAd();
      });

      ad.addAdEventListener(AdEventType.ERROR, () => {
        adLoadedRef.current = false;
        if (pendingAdShowRef.current) {
          pendingAdShowRef.current = false;
          postToWeb({ type: 'REWARDED_AD_CLOSED' });
        }
      });

      rewardedRef.current = ad;
      ad.load();
    } catch {
      adLoadedRef.current = false;
    }
  }, [postToWeb]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    mobileAds()
      .initialize()
      .then(() => loadRewardedAd())
      .catch(() => {});
  }, [loadRewardedAd]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        return false;
      }
      lastBackPressRef.current = now;
      ToastAndroid.show('한 번 더 누르면 앱이 종료됩니다.', ToastAndroid.SHORT);
      return true;
    });
    return () => sub.remove();
  }, [canGoBack]);

  const handleShowRewardedAd = useCallback(() => {
    postToWeb({ type: 'REWARDED_AD_ACK' });
    if (adLoadedRef.current && rewardedRef.current) {
      adEarnedRef.current = false;
      rewardedRef.current.show().catch(() => {
        postToWeb({ type: 'REWARDED_AD_CLOSED' });
      });
      return;
    }
    pendingAdShowRef.current = true;
    if (!rewardedRef.current) {
      loadRewardedAd();
    } else {
      rewardedRef.current.load();
    }
    setTimeout(() => {
      if (pendingAdShowRef.current) {
        pendingAdShowRef.current = false;
        postToWeb({ type: 'REWARDED_AD_CLOSED' });
      }
    }, 10000);
  }, [loadRewardedAd, postToWeb]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data?.type === 'SHOW_REWARDED_AD') {
          handleShowRewardedAd();
        }
      } catch {
        // ignore non-JSON messages
      }
    },
    [handleShowRewardedAd]
  );

  const onShouldStartLoad = useCallback((req: { url: string }) => {
    const url = req.url;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      try {
        const host = new URL(url).hostname;
        if (INTERNAL_HOSTS.has(host)) return true;
      } catch {
        return true;
      }
      void WebBrowser.openBrowserAsync(url).catch(() => Linking.openURL(url));
      return false;
    }
    void Linking.openURL(url).catch(() => {});
    return false;
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <View style={styles.webviewWrap}>
          <NativeWebView
            ref={webViewRef}
            source={{ uri: WEB_URL }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            onMessage={onMessage}
            onNavigationStateChange={(nav: WebViewNavigation) => setCanGoBack(nav.canGoBack)}
            onShouldStartLoadWithRequest={onShouldStartLoad}
          />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#14102b',
  },
  webviewWrap: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: '#14102b',
  },
});
