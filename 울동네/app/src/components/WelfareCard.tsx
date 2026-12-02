import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { parseSummaryRows } from '../screens/DetailScreen';
import type { WelfarePost } from '../types/welfare';

interface WelfareCardProps {
  post: WelfarePost;
  matchedKeywords?: string[];
  largeText: boolean;
  isDark?: boolean;
  isFavorite?: boolean;
  isExpanded?: boolean;
  isMenuOpen?: boolean;
  onPress: () => void;
  onOpenDetail?: () => void;
  onToggleMenu?: () => void;
  onShare?: () => void;
  onToggleFavorite?: () => void;
  onDelete?: () => void;
}

export function getDdayLabel(deadlineDate: string | null): {
  label: string;
  isUrgent: boolean;
  isExpired: boolean;
} | null {
  if (!deadlineDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${deadlineDate}T00:00:00`);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: '마감', isUrgent: false, isExpired: true };
  if (diffDays === 0) return { label: '오늘 마감', isUrgent: true, isExpired: false };
  if (diffDays <= 7) return { label: `D-${diffDays}`, isUrgent: true, isExpired: false };
  return { label: `D-${diffDays}`, isUrgent: false, isExpired: false };
}

export const UNIFIED_CATEGORY_PILL_COLOR = {
  bg: '#eef4ff',
  text: '#2563eb',
  bgDark: '#1e293b',
  textDark: '#93c5fd'
};

export const CATEGORY_PILL_COLORS: Record<string, { bg: string; text: string; bgDark: string; textDark: string }> = {
  '돌봄/아동/청소년': UNIFIED_CATEGORY_PILL_COLOR,
  '어르신/건강': UNIFIED_CATEGORY_PILL_COLOR,
  '주거/난방비': UNIFIED_CATEGORY_PILL_COLOR,
  '소상공인/일자리': UNIFIED_CATEGORY_PILL_COLOR,
  '농림/축산/어업': UNIFIED_CATEGORY_PILL_COLOR,
  '생활/문화/법률': UNIFIED_CATEGORY_PILL_COLOR,
  '다문화': UNIFIED_CATEGORY_PILL_COLOR
};

export function WelfareCard({
  post,
  matchedKeywords,
  largeText,
  isDark = false,
  isFavorite = false,
  isExpanded = true,
  isMenuOpen = false,
  onPress,
  onOpenDetail,
  onToggleMenu,
  onShare,
  onToggleFavorite,
  onDelete
}: WelfareCardProps) {
  const dday = getDdayLabel(post.deadline_date);
  const isNational = post.region_code === '00000';
  const subtitleLabel = isNational
    ? post.org_name
      ? `전국 공통 · ${post.org_name}`
      : '전국 공통'
    : post.org_name || post.region_sigungu;
  const primaryCategoryLabel =
    matchedKeywords && matchedKeywords.length > 0 ? `#${matchedKeywords[0]}` : post.category;
  const statusLabel = dday ? dday.label : '상시접수';
  const summaryRows = parseSummaryRows(post.app_summary_3lines).slice(0, 3);
  const keepAllStyle = Platform.OS === 'web' ? ({ wordBreak: 'keep-all' } as any) : undefined;

  return (
    <View style={[styles.cardWrap, isMenuOpen && styles.cardWrapActive]}>
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={onPress}
        style={[
          styles.card,
          !isExpanded && styles.cardCollapsed,
          isDark && styles.cardDark
        ]}
      >
        {/* 상단: 왼쪽 작은 출처/지역 부제 · 오른쪽 카테고리 아이콘 + 즐겨찾기 + 더보기 */}
        <View style={[styles.topMetaRow, !isExpanded && styles.topMetaRowCollapsed]}>
          <Text
            style={[styles.subtitleText, isDark && styles.textMutedDark]}
            numberOfLines={1}
          >
            {subtitleLabel}
          </Text>

          <View style={styles.rightActionWrap}>
            {isFavorite ? (
              <View style={[styles.favBadge, isDark && styles.favBadgeDark]}>
                <Text style={styles.favBadgeText}>★</Text>
              </View>
            ) : null}
            {onToggleMenu ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation?.();
                  onToggleMenu();
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={[styles.moreMenuBtn, isDark && styles.moreMenuBtnDark]}
                accessibilityLabel="카드 더보기 메뉴"
              >
                <Text style={[styles.moreMenuDots, isDark && styles.textMutedDark]}>⋮</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* 가운데: 또렷하고 선명한 제목 */}
        <Text
          style={[
            styles.title,
            !isExpanded && styles.titleCollapsed,
            largeText && styles.titleLarge,
            isDark && styles.textDark,
            keepAllStyle
          ]}
          numberOfLines={2}
        >
          {post.app_title}
        </Text>

        {/* 펼침 상태일 때만 깔끔한 요약 박스 표시 */}
        {isExpanded ? (
          <View style={[styles.summaryCardBox, isDark && styles.summaryCardBoxDark]}>
            <View style={[styles.summaryList, largeText && styles.summaryListLarge]}>
              {summaryRows.map((row, idx) => (
                <View key={`${row.label ?? 'line'}-${idx}`} style={styles.summaryRow}>
                  {row.label ? (
                    <Text
                      style={[
                        styles.summaryLabel,
                        largeText && styles.summaryLabelLarge,
                        isDark && styles.summaryLabelDark
                      ]}
                    >
                      {row.label}
                    </Text>
                  ) : null}
                  <Text
                    style={[
                      styles.summaryValue,
                      largeText && styles.summaryLarge,
                      isDark && styles.textMutedDark,
                      keepAllStyle
                    ]}
                  >
                    {row.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* 하단: 왼쪽 시계/카테고리 정보 · 오른쪽 알약형 상태 배지 (펼침 시 자세히 보기 버튼) */}
        <View style={[styles.bottomMetaRow, isExpanded && styles.bottomMetaRowExpanded]}>
          <View style={styles.bottomLeftMeta}>
            <Text style={[styles.timeDotText, isDark && styles.timeDotTextDark]}>●</Text>
            <Text style={[styles.bottomMetaText, isDark && styles.textMutedDark]} numberOfLines={1}>
              {post.deadline_date ? `${post.deadline_date} 마감` : '상시'} · {primaryCategoryLabel}
            </Text>
          </View>

          <View style={styles.bottomRightMeta}>
            <View
              style={[
                styles.statusPill,
                isDark && styles.statusPillDark,
                dday?.isUrgent && styles.statusPillUrgent,
                dday?.isExpired && styles.statusPillExpired,
                !dday && styles.statusPillAlways,
                !dday && isDark && styles.statusPillAlwaysDark
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  isDark && styles.statusPillTextDark,
                  dday?.isUrgent && styles.statusPillUrgentText,
                  dday?.isExpired && styles.statusPillExpiredText,
                  !dday && styles.statusPillAlwaysText,
                  !dday && isDark && styles.statusPillAlwaysTextDark
                ]}
              >
                {statusLabel}
              </Text>
            </View>

            {isExpanded ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={(e) => {
                  e.stopPropagation?.();
                  (onOpenDetail ?? onPress)();
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={[styles.detailBtn, isDark && styles.detailBtnDark]}
                accessibilityLabel="상세 화면으로 이동"
              >
                <Text style={[styles.moreText, isDark && styles.moreTextDark]}>자세히 보기</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>

      {isMenuOpen ? (
        <View style={[styles.dropdownMenu, isDark && styles.dropdownMenuDark]}>
          <TouchableOpacity
            onPress={() => onShare?.()}
            style={[styles.dropdownItem, isDark && styles.dropdownItemBorderDark]}
          >
            <Text style={[styles.dropdownItemText, isDark && styles.textDark]}>공유하기</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onToggleFavorite?.()}
            style={[styles.dropdownItem, styles.dropdownItemLast]}
          >
            <Text style={[styles.dropdownItemText, isFavorite && styles.dropdownFavActiveText, isDark && styles.textDark]}>
              {isFavorite ? '즐겨찾기 해제' : '즐겨찾기'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrap: {
    position: 'relative',
    zIndex: 1
  },
  cardWrapActive: {
    zIndex: 50
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 18,
    marginBottom: 14,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.055,
    shadowRadius: 16,
    elevation: 3
  },
  cardDark: {
    backgroundColor: '#1c212b',
    shadowOpacity: 0.25
  },
  cardCollapsed: {
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 17
  },
  textDark: {
    color: '#f8fafc'
  },
  textMutedDark: {
    color: '#94a3b8'
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8
  },
  topMetaRowCollapsed: {
    marginBottom: 6
  },
  subtitleText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748b'
  },
  rightActionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  favBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 7
  },
  favBadgeDark: {
    backgroundColor: '#3a3017'
  },
  favBadgeText: {
    color: '#d97706',
    fontSize: 11.5,
    fontWeight: '700'
  },
  moreMenuBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },
  moreMenuBtnDark: {
    backgroundColor: 'transparent'
  },
  moreMenuDots: {
    fontSize: 17,
    fontWeight: '800',
    color: '#94a3b8',
    lineHeight: 20
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 24,
    letterSpacing: -0.2,
    marginBottom: 12
  },
  titleCollapsed: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 23,
    marginBottom: 11
  },
  titleLarge: {
    fontSize: 20,
    lineHeight: 28
  },
  summaryCardBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12
  },
  summaryCardBoxDark: {
    backgroundColor: '#252b38'
  },
  summaryList: {
    gap: 7
  },
  summaryListLarge: {
    gap: 9
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8
  },
  summaryLabel: {
    minWidth: 52,
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    lineHeight: 20
  },
  summaryLabelLarge: {
    minWidth: 58,
    fontSize: 15,
    lineHeight: 23
  },
  summaryLabelDark: {
    color: '#e2e8f0'
  },
  summaryValue: {
    flex: 1,
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 20
  },
  summaryLarge: {
    fontSize: 15.5,
    lineHeight: 23
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  bottomMetaRowExpanded: {
    marginTop: 2
  },
  bottomLeftMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  timeDotText: {
    fontSize: 8,
    color: '#3b82f6'
  },
  timeDotTextDark: {
    color: '#60a5fa'
  },
  bottomMetaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b'
  },
  bottomRightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  statusPill: {
    backgroundColor: '#e0edff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  statusPillDark: {
    backgroundColor: '#1e3a5f'
  },
  statusPillUrgent: {
    backgroundColor: '#fee2e2'
  },
  statusPillExpired: {
    backgroundColor: '#f1f5f9'
  },
  statusPillAlways: {
    backgroundColor: '#eef2ff'
  },
  statusPillAlwaysDark: {
    backgroundColor: '#252d47'
  },
  statusPillText: {
    color: '#2563eb',
    fontSize: 11.5,
    fontWeight: '700'
  },
  statusPillTextDark: {
    color: '#93c5fd'
  },
  statusPillUrgentText: {
    color: '#dc2626'
  },
  statusPillExpiredText: {
    color: '#64748b'
  },
  statusPillAlwaysText: {
    color: '#4f46e5'
  },
  statusPillAlwaysTextDark: {
    color: '#a5b4fc'
  },
  detailBtn: {
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: '#2563eb'
  },
  detailBtnDark: {
    backgroundColor: '#3b82f6'
  },
  moreText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#ffffff'
  },
  moreTextDark: {
    color: '#ffffff'
  },
  dropdownMenu: {
    position: 'absolute',
    top: 46,
    right: 16,
    width: 140,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 10,
    zIndex: 60,
    overflow: 'hidden'
  },
  dropdownMenuDark: {
    backgroundColor: '#252b38'
  },
  dropdownItem: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  dropdownItemBorderDark: {
    borderBottomColor: '#333b4d'
  },
  dropdownItemLast: {
    borderBottomWidth: 0
  },
  dropdownItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b'
  },
  dropdownFavActiveText: {
    color: '#d97706'
  },
  dropdownDeleteText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#dc2626'
  }
});
