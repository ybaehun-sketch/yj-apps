/**
 * 웹 미리보기 환경용 AdMob 스텁 (네이티브 광고 모듈 번들링 제외)
 */
export async function initializeAdMobAsync(): Promise<void> {
  return;
}

export function isAdMobReady(): boolean {
  return false;
}

export function hasNativeAdConfigured(): boolean {
  return false;
}

export async function openWithCooldownInterstitial(onOpenTarget: () => void): Promise<void> {
  onOpenTarget();
}
