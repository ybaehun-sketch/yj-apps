import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, ToastAndroid, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import WebView, { type WebViewMessageEvent, type WebViewNavigation, type WebViewProps } from 'react-native-webview';
import mobileAds, { AdEventType, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import {
  ErrorCode,
  endConnection,
  fetchProducts,
  finishTransaction,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  type Purchase,
} from 'expo-iap';

const WEB_URL = 'https://teacuptarot.com/?app=1';
const REAL_REWARDED_UNIT_ID = 'ca-app-pub-1356528417680958/2758270983';
const REWARDED_AD_UNIT_ID = __DEV__ ? TestIds.REWARDED : REAL_REWARDED_UNIT_ID;
const IAP_SKUS = ['teacup_extend_20', 'teacup_day_pass'];

const INTERNAL_HOSTS = new Set([
  'teacuptarot.com',
  'www.teacuptarot.com',
  'teacuptarot.ybaehun.workers.dev',
  'accounts.google.com',
]);

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebView> }
>;

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const lastBackPressRef = useRef(0);

  // AdMob 보상형 광고 참조
  const rewardedRef = useRef<RewardedAd | null>(null);
  const adLoadedRef = useRef(false);
  const adEarnedRef = useRef(false);
  const pendingAdShowRef = useRef(false);

  // IAP 준비 상태
  const iapReadyRef = useRef(false);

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

  // AdMob & IAP 초기화
  useEffect(() => {
    if (Platform.OS === 'web') return;

    mobileAds()
      .initialize()
      .then(() => loadRewardedAd())
      .catch(() => {});

    let purchaseSub: { remove: () => void } | null = null;
    let errorSub: { remove: () => void } | null = null;

    (async () => {
      try {
        await initConnection();
        iapReadyRef.current = true;
        await fetchProducts({ skus: IAP_SKUS, type: 'in-app' }).catch(() => {});

        purchaseSub = purchaseUpdatedListener(async (purchase: Purchase) => {
          const token = purchase.purchaseToken;
          if (!token) return;
          try {
            await finishTransaction({ purchase, isConsumable: true });
          } catch {
            // 소비 처리 실패해도 토큰은 전달해 사용자 손해 방지
          }
          postToWeb({
            type: 'IAP_DONE',
            productId: purchase.productId,
            purchaseToken: token,
            orderId: purchase.id ?? '',
          });
        });

        errorSub = purchaseErrorListener((err) => {
          if (err.code === ErrorCode.UserCancelled) {
            postToWeb({ type: 'IAP_CANCELLED' });
          } else {
            postToWeb({ type: 'IAP_ERROR', message: err.message || 'IAP_ERROR' });
          }
        });
      } catch {
        iapReadyRef.current = false;
      }
    })();

    return () => {
      purchaseSub?.remove();
      errorSub?.remove();
      endConnection().catch(() => {});
    };
  }, [loadRewardedAd, postToWeb]);

  // 안드로이드 물리 뒤로 가기 버튼 처리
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

  const handleBuyIap = useCallback(
    async (productId: string) => {
      if (!IAP_SKUS.includes(productId)) {
        postToWeb({ type: 'IAP_ERROR', message: 'INVALID_SKU' });
        return;
      }
      try {
        if (!iapReadyRef.current) {
          await initConnection();
          iapReadyRef.current = true;
        }
        await fetchProducts({ skus: [productId], type: 'in-app' });
        await requestPurchase({
          request: { google: { skus: [productId] } },
          type: 'in-app',
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'IAP_FAILED';
        postToWeb({ type: 'IAP_ERROR', message });
      }
    },
    [postToWeb]
  );

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data?.type === 'SHOW_REWARDED_AD') {
          handleShowRewardedAd();
        } else if (data?.type === 'BUY_IAP' && typeof data.productId === 'string') {
          void handleBuyIap(data.productId);
        }
      } catch {
        // ignore non-JSON messages
      }
    },
    [handleBuyIap, handleShowRewardedAd]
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
        <StatusBar style="dark" />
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
    backgroundColor: '#faf3eb',
  },
  webviewWrap: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: '#faf3eb',
  },
});
