import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { CATEGORY_PILL_COLORS, getDdayLabel, UNIFIED_CATEGORY_PILL_COLOR } from '../components/WelfareCard';
import { findMatchedUserKeywords } from '../constants/keywords';
import { openWithCooldownInterstitial } from '../services/adService';
import type { WelfarePost } from '../types/welfare';

interface DetailScreenProps {
  post: WelfarePost;
  userKeywords?: string[];
  largeText: boolean;
  isDark?: boolean;
  onBack: () => void;
}

export interface SummaryRow {
  label: string | null;
  value: string;
}

export function parseSummaryRows(raw: string): SummaryRow[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 5)
    .map((line) => {
      const m = line.match(
        /^(대상|대상자|지원대상|혜택|지원내용|신청방법|일정|기간|신청기간|접수기간|장소|문의|준비물|참고|유의사항)\s*[:：]\s*(.+)$/
      );
      if (m) {
        return { label: m[1], value: m[2].trim() };
      }
      return { label: null, value: line };
    });
}

function splitReadableParagraphs(raw: string): string[] {
  const normalized = (raw || '').trim();
  if (!normalized) return [];

  const rawLines = normalized
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const paragraphs: string[] = [];
  for (const line of rawLines) {
    const sentences = line
      .split(/(?<=[.!?])\s+(?=[가-힣A-Za-z0-9"'(\[•※-])/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (sentences.length > 0) {
      paragraphs.push(...sentences);
    } else {
      paragraphs.push(line);
    }
  }
  return paragraphs;
}

export function DetailScreen({
  post,
  userKeywords = [],
  largeText,
  isDark = false,
  onBack
}: DetailScreenProps) {
  const dday = getDdayLabel(post.deadline_date);
  const summaryRows = parseSummaryRows(post.app_summary_3lines);
  const detailParagraphs = splitReadableParagraphs(post.app_detail_summary);
  const catStyle = CATEGORY_PILL_COLORS[post.category] ?? UNIFIED_CATEGORY_PILL_COLOR;
  const keepAllStyle = Platform.OS === 'web' ? ({ wordBreak: 'keep-all' } as any) : undefined;
  const matchedKeywords = findMatchedUserKeywords(
    [post.category, ...(post.keywords || []), post.app_title],
    userKeywords
  );
  const displayTags =
    matchedKeywords.length > 0 ? matchedKeywords.map((kw) => `#${kw}`) : [post.category];

  const [isOpeningSource, setIsOpeningSource] = useState(false);

  async function openTargetUrl(rawUrl: string) {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return;
    const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

    try {
      await WebBrowser.openBrowserAsync(normalizedUrl);
    } catch {
      try {
        await Linking.openURL(normalizedUrl);
      } catch {
        // 외부 브라우저 열기까지 모두 실패한 경우 앱 크래시 방지
      }
    }
  }

  function handleOpenSource() {
    if (isOpeningSource || !post.source_url?.trim()) return;
    setIsOpeningSource(true);
    openWithCooldownInterstitial(() => {
      void openTargetUrl(post.source_url).finally(() => {
        setIsOpeningSource(false);
      });
    }).catch(() => {
      void openTargetUrl(post.source_url).finally(() => {
        setIsOpeningSource(false);
      });
    });
  }

  return (
    <View style={[styles.wrapper, isDark && styles.wrapperDark]}>
      <View style={[styles.header, isDark && styles.headerDark]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← 목록으로</Text>
        </TouchableOpacity>
        <Text style={[styles.headerOrg, isDark && styles.textMutedDark]}>{post.org_name}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.badges}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {post.region_code === '00000' ? '전국 공통' : post.region_sigungu}
            </Text>
          </View>
          {displayTags.map((tag) => (
            <View
              key={tag}
              style={[
                styles.categoryPill,
                { backgroundColor: isDark ? catStyle.bgDark : catStyle.bg }
              ]}
            >
              <Text style={[styles.category, { color: isDark ? catStyle.textDark : catStyle.text }]}>
                {tag}
              </Text>
            </View>
          ))}
          {post.deadline_date ? (
            <Text style={styles.deadline}>
              마감 {post.deadline_date}
              {dday ? ` (${dday.label})` : ''}
            </Text>
          ) : null}
        </View>

        <Text style={[styles.title, largeText && styles.titleLarge, isDark && styles.textDark]}>
          {post.app_title}
        </Text>

        {post.has_attachment_only ? (
          <View style={styles.attachmentNotice}>
            <Text style={styles.attachmentNoticeText}>
              본 공고는 지자체 첨부파일(한글/PDF)에 상세 안내가 포함되어 있습니다. 아래 원문·첨부파일 버튼을 눌러 확인해 주세요.
            </Text>
          </View>
        ) : null}

        <View style={[styles.summaryBox, isDark && styles.summaryBoxDark]}>
          <Text style={styles.summaryLabel}>핵심 요약</Text>
          <View style={styles.summaryRowsWrap}>
            {summaryRows.map((row, idx) => (
              <View key={`${row.label ?? 'line'}-${idx}`} style={styles.summaryRow}>
                {row.label ? (
                  <View style={[styles.summaryKeyBadge, isDark && styles.summaryKeyBadgeDark]}>
                    <Text style={[styles.summaryKeyText, isDark && styles.summaryKeyTextDark]}>
                      {row.label}
                    </Text>
                  </View>
                ) : null}
                <Text style={[styles.summaryText, largeText && styles.textLarge, isDark && styles.textDark]}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity onPress={handleOpenSource} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>
              {post.has_attachment_only
                ? '공고 원문·첨부파일 확인 ↗'
                : '공고 원문 / 신청 바로가기 ↗'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.detailCard, isDark && styles.detailCardDark]}>
          {detailParagraphs.map((paragraph, idx) => (
            <Text
              key={`p-${idx}`}
              style={[
                styles.detailText,
                largeText && styles.textLarge,
                isDark && styles.detailTextDark,
                idx === detailParagraphs.length - 1 && styles.detailTextLast,
                keepAllStyle
              ]}
            >
              {paragraph}
            </Text>
          ))}
        </View>

        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerText}>
            공식 출처: {post.org_name}{'\n'}
            본 앱은 정부·지자체 공식 앱이 아닌 민간 생활정보 큐레이션 서비스이며, 최종 확인과 신청은 공식 출처에서 진행하셔야 합니다.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#f6f7fb'
  },
  wrapperDark: {
    backgroundColor: '#11151d'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#f6f7fb'
  },
  headerDark: {
    backgroundColor: '#11151d'
  },
  backBtn: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1
  },
  backText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#2563eb'
  },
  headerOrg: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b'
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 32
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12
  },
  badge: {
    backgroundColor: '#e0edff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb'
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  category: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569'
  },
  deadline: {
    marginLeft: 'auto',
    fontSize: 12.5,
    fontWeight: '700',
    color: '#dc2626'
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 30,
    letterSpacing: -0.3,
    marginBottom: 16
  },
  titleLarge: {
    fontSize: 25,
    lineHeight: 34
  },
  attachmentNotice: {
    backgroundColor: '#fef7e0',
    borderWidth: 1,
    borderColor: '#fdd663',
    borderRadius: 10,
    padding: 14,
    marginBottom: 16
  },
  attachmentNoticeText: {
    fontSize: 13,
    color: '#b06000',
    lineHeight: 20,
    fontWeight: '600'
  },
  summaryBox: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2
  },
  summaryBoxDark: {
    backgroundColor: '#1c212b'
  },
  summaryLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#2563eb',
    marginBottom: 12
  },
  summaryRowsWrap: {
    gap: 11
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10
  },
  summaryKeyBadge: {
    width: 66,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    paddingVertical: 4,
    alignItems: 'center',
    marginTop: 1
  },
  summaryKeyBadgeDark: {
    backgroundColor: '#233554'
  },
  summaryKeyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb'
  },
  summaryKeyTextDark: {
    color: '#93c5fd'
  },
  summaryText: {
    flex: 1,
    fontSize: 15,
    color: '#1e293b',
    lineHeight: 23
  },
  detailCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2
  },
  detailCardDark: {
    backgroundColor: '#1c212b'
  },
  detailText: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 25,
    marginBottom: 12
  },
  detailTextDark: {
    color: '#e2e8f0'
  },
  detailTextLast: {
    marginBottom: 0
  },
  textLarge: {
    fontSize: 18,
    lineHeight: 29
  },
  textDark: {
    color: '#f8fafc'
  },
  textMutedDark: {
    color: '#94a3b8'
  },
  actions: {
    gap: 10,
    marginBottom: 16
  },
  primaryBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 4
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '700'
  },
  disclaimerBox: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 14
  },
  disclaimerText: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 19
  }
});
