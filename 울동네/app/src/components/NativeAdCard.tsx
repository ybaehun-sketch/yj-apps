import React, { memo, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { isAdMobReady } from '../services/adService';

interface NativeAdCardProps {
  largeText?: boolean;
  isDark?: boolean;
}

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
const REAL_BANNER_ID = (extra.admobBannerUnitId ?? extra.admobNativeUnitId ?? '').trim();
// 개발/디버그 단계나 ID 미지정 시에는 구글 공식 테스트 배너 ID 사용
const AD_UNIT_ID = __DEV__ ? TestIds.BANNER : (REAL_BANNER_ID || TestIds.BANNER);

/**
 * 피드 카드 사이에 자연스럽게 노출되는 구글 애드몹 배너 카드 컴포넌트
 * - React.memo 적용 및 고정 높이 보장으로 카드 리스트 덜컹거림(레이아웃 시프트) 원천 방지
 */
export const NativeAdCard = memo(function NativeAdCard({ isDark = false }: NativeAdCardProps) {
  const [canRender, setCanRender] = useState(() => Platform.OS !== 'web' && isAdMobReady());
  const [adFailed, setAdFailed] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' || canRender) return;
    // 앱 시작 시 광고 초기화 완료 후 렌더링되도록 0.3초 안전 딜레이 적용
    const timer = setTimeout(() => {
      setCanRender(true);
    }, 300);
    return () => clearTimeout(timer);
  }, [canRender]);

  // 웹 브라우저 환경에서는 노출하지 않음
  if (Platform.OS === 'web') {
    return null;
  }

  // 초기 0.3초 대기 중이거나 광고 로드 실패 시에도 고정 높이 틀을 유지해 카드 출렁임 방지
  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <View style={styles.adWrapper}>
        {canRender && !adFailed ? (
          <BannerAd
            unitId={AD_UNIT_ID}
            size={BannerAdSize.BANNER}
            requestOptions={{
              requestNonPersonalizedAdsOnly: true
            }}
            onAdFailedToLoad={() => {
              setAdFailed(true);
            }}
          />
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    height: 68,
    // 은은한 소프트 섀도우로 아래 카드들과 조화 유지
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1
  },
  containerDark: {
    backgroundColor: '#1e222a'
  },
  adWrapper: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%'
  }
});
