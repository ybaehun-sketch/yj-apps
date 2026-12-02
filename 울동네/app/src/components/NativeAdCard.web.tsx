import { memo } from 'react';

interface NativeAdCardProps {
  largeText?: boolean;
  isDark?: boolean;
}

/**
 * 웹 미리보기 환경용 배너 스텁
 */
export const NativeAdCard = memo(function NativeAdCard(_props: NativeAdCardProps) {
  return null;
});
