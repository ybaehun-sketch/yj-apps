import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  PanResponder,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { NativeAdCard } from '../components/NativeAdCard';
import { SettingsDrawerModal } from '../components/SettingsDrawerModal';
import { ShareCardModal } from '../components/ShareCardModal';
import { getDdayLabel, WelfareCard } from '../components/WelfareCard';
import { findMatchedUserKeywords } from '../constants/keywords';
import { hasNativeAdConfigured } from '../services/adService';
import {
  loadFavoritePosts,
  loadHiddenPostIds,
  saveFavoritePosts,
  saveHiddenPostIds
} from '../services/storageService';
import { fetchFeedPosts } from '../services/supabaseService';
import type { UserPreferences, WelfarePost } from '../types/welfare';

interface FeedScreenProps {
  prefs: UserPreferences;
  onUpdatePrefs: (next: UserPreferences) => void;
  onOpenSettings: () => void;
  onSelectPost: (post: WelfarePost) => void;
  onRegisterBackHandler?: (handler: (() => boolean) | null) => void;
}

type FeedRow =
  | { type: 'post'; post: WelfarePost; isMatch: boolean; matchedKeywords: string[] }
  | { type: 'ad'; key: string };

type FeedScope = 'local' | 'national' | 'all';

const OpenMenuPostIdContext = createContext<string | null>(null);

function FeedCellRenderer({ item, children, style, ...rest }: any) {
  const openMenuPostId = useContext(OpenMenuPostIdContext);
  const isActive = item?.type === 'post' && item.post.id === openMenuPostId;
  return (
    <View {...rest} style={[style, { zIndex: isActive ? 100 : 1 }]}>
      {children}
    </View>
  );
}

export function FeedScreen({
  prefs,
  onUpdatePrefs,
  onSelectPost,
  onRegisterBackHandler
}: FeedScreenProps) {
  const [posts, setPosts] = useState<WelfarePost[]>([]);
  const [feedScope, setFeedScope] = useState<FeedScope>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [favoritePosts, setFavoritePosts] = useState<WelfarePost[]>([]);
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);
  const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null);
  const [expandedPostIds, setExpandedPostIds] = useState<Set<string>>(() => new Set());
  const [shareTargetPost, setShareTargetPost] = useState<WelfarePost | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollOffsetY = useRef(0);
  const drawerBackHandlerRef = useRef<(() => boolean) | null>(null);

  useEffect(() => {
    if (!onRegisterBackHandler) return;
    onRegisterBackHandler(() => {
      if (shareTargetPost) {
        setShareTargetPost(null);
        return true;
      }
      if (drawerBackHandlerRef.current?.()) {
        return true;
      }
      if (openMenuPostId) {
        setOpenMenuPostId(null);
        return true;
      }
      return false;
    });
    return () => onRegisterBackHandler(null);
  }, [onRegisterBackHandler, shareTargetPost, openMenuPostId]);

  function showToast(msg: string) {
    setActionToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setActionToast(null);
    }, 2000);
  }

  const MAX_FAVORITES = 5;

  useEffect(() => {
    Promise.all([loadFavoritePosts(), loadHiddenPostIds()]).then(([favs, hidden]) => {
      setFavoritePosts(favs.slice(0, MAX_FAVORITES));
      setHiddenPostIds(hidden);
    });
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const isDark = prefs.theme === 'dark';
  const cardLimit =
    prefs.cardLimit === 20 || prefs.cardLimit === 30 || prefs.cardLimit === 40
      ? prefs.cardLimit
      : 30;
  const keywordsKey = prefs.keywords.join(',');

  async function loadPosts(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const data = await fetchFeedPosts(prefs.regionCode, cardLimit);
      setPosts(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setPullDistance(0);
    }
  }

  useEffect(() => {
    loadPosts(posts.length > 0);
  }, [prefs.regionCode, cardLimit, keywordsKey]);

  const webPullResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_evt, gesture) =>
          Platform.OS === 'web' &&
          !refreshing &&
          scrollOffsetY.current <= 4 &&
          gesture.dy > 10 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_evt, gesture) => {
          if (gesture.dy > 0) {
            setPullDistance(Math.min(84, gesture.dy));
          }
        },
        onPanResponderRelease: (_evt, gesture) => {
          if (gesture.dy >= 52 && !refreshing) {
            loadPosts(true);
          } else {
            setPullDistance(0);
          }
        },
        onPanResponderTerminate: () => {
          setPullDistance(0);
        }
      }),
    [refreshing, prefs.regionCode, cardLimit]
  );

  const favoriteIdSet = useMemo(() => new Set(favoritePosts.map((p) => p.id)), [favoritePosts]);
  const hiddenIdSet = useMemo(() => new Set(hiddenPostIds), [hiddenPostIds]);

  function handleSharePost(post: WelfarePost) {
    setOpenMenuPostId(null);
    setShareTargetPost(post);
  }

  async function handleToggleFavorite(post: WelfarePost) {
    setOpenMenuPostId(null);
    const exists = favoritePosts.some((p) => p.id === post.id);
    if (!exists && favoritePosts.length >= MAX_FAVORITES) {
      showToast(`즐겨찾기는 최대 ${MAX_FAVORITES}개까지 저장할 수 있어요.`);
      return;
    }
    const next = exists
      ? favoritePosts.filter((p) => p.id !== post.id)
      : [post, ...favoritePosts];
    setFavoritePosts(next);
    await saveFavoritePosts(next);
    showToast(exists ? '즐겨찾기에서 해제했어요.' : '즐겨찾기에 추가했어요.');
  }

  async function handleRemoveFavoriteById(postId: string) {
    const next = favoritePosts.filter((p) => p.id !== postId);
    setFavoritePosts(next);
    await saveFavoritePosts(next);
    showToast('즐겨찾기에서 해제했어요.');
  }

  async function handleDeletePost(post: WelfarePost) {
    setOpenMenuPostId(null);
    if (hiddenIdSet.has(post.id)) return;
    const next = [post.id, ...hiddenPostIds];
    setHiddenPostIds(next);
    await saveHiddenPostIds(next);
    showToast('카드를 목록에서 삭제했어요.');
  }

  const feedRows = useMemo<FeedRow[]>(() => {
    const withMatch = posts
      .filter((post) => !hiddenIdSet.has(post.id))
      .filter((post) => {
        if (!prefs.hideExpired) return true;
        const dday = getDdayLabel(post.deadline_date);
        return !dday?.isExpired;
      })
      .filter((post) => {
        if (feedScope === 'local') return prefs.regionCode !== '00000' && post.region_code === prefs.regionCode;
        if (feedScope === 'national') return post.region_code === '00000';
        return true;
      })
      .map((post) => {
        const postTerms = [
          post.category,
          ...(post.keywords || []),
          post.app_title
        ];

        const matchedKeywords = findMatchedUserKeywords(postTerms, prefs.keywords);
        const isMatch = matchedKeywords.length > 0;
        return { post, isMatch, matchedKeywords };
      })
      .filter((item) => (prefs.keywords.length > 0 ? item.isMatch : true));

    const sorted = [...withMatch].sort((a, b) => {
      // 'all' 스코프일 때는 우리 동네 소식을 최상단에 우선 배치
      if (feedScope === 'all') {
        const aIsLocal = prefs.regionCode !== '00000' && a.post.region_code === prefs.regionCode;
        const bIsLocal = prefs.regionCode !== '00000' && b.post.region_code === prefs.regionCode;
        if (aIsLocal !== bIsLocal) return aIsLocal ? -1 : 1;
      }

      if (prefs.sortOrder === 'deadline') {
        const da = a.post.deadline_date ? new Date(a.post.deadline_date).getTime() : Number.MAX_SAFE_INTEGER;
        const db = b.post.deadline_date ? new Date(b.post.deadline_date).getTime() : Number.MAX_SAFE_INTEGER;
        if (da !== db) return da - db;
      }

      // 최신순 (published_at || app_published_at || created_at)
      const paDate = a.post.published_at || (a.post as any).app_published_at || (a.post as any).created_at;
      const pbDate = b.post.published_at || (b.post as any).app_published_at || (b.post as any).created_at;
      const pa = paDate ? new Date(paDate).getTime() : 0;
      const pb = pbDate ? new Date(pbDate).getTime() : 0;
      return pb - pa;
    });

    const limited = sorted.slice(0, cardLimit);

    const showNativeAds = hasNativeAdConfigured();
    const rows: FeedRow[] = [];
    limited.forEach((item, index) => {
      rows.push({
        type: 'post',
        post: item.post,
        isMatch: item.isMatch,
        matchedKeywords: item.matchedKeywords
      });
      if (showNativeAds && (index + 1) % 3 === 0) {
        rows.push({ type: 'ad', key: `ad-${index}` });
      }
    });
    return rows;
  }, [posts, hiddenIdSet, prefs.hideExpired, prefs.sortOrder, prefs.regionCode, prefs.keywords, cardLimit, feedScope]);

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      {/* 토스·당근 스타일 심플 모던 상단 바 */}
      <View style={[styles.topBar, isDark && styles.topBarDark]}>
        <View style={styles.brandWrap}>
          <Text style={[styles.appTitle, isDark && styles.textDark]}>울동네</Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setDrawerOpen(true)}
            style={[styles.regionTag, isDark && styles.regionTagDark]}
          >
            <Text style={[styles.regionTagText, isDark && styles.regionTagTextDark]}>
              {prefs.regionSigungu} ▾
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            onPress={() => setDrawerOpen(true)}
            style={[styles.settingsBtn, isDark && styles.settingsBtnDark]}
          >
            <Text style={[styles.settingsBtnText, isDark && styles.textDark]}>설정</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 상단 3단 세그먼트 캡슐 알약 탭 ([우리 동네] / [전국 공통] / [전체]) */}
      <View style={[styles.scopeHeaderWrap, isDark && styles.scopeHeaderWrapDark]}>
        <View style={[styles.scopeTabContainer, isDark && styles.scopeTabContainerDark]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setFeedScope('local')}
            style={[
              styles.scopeTabBtn,
              feedScope === 'local' && styles.scopeTabBtnActive,
              isDark && feedScope === 'local' && styles.scopeTabBtnActiveDark
            ]}
          >
            <Text
              style={[
                styles.scopeTabText,
                feedScope === 'local' && styles.scopeTabTextActive,
                isDark && feedScope !== 'local' && styles.textMutedDark
              ]}
              numberOfLines={1}
            >
              내 동네
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setFeedScope('national')}
            style={[
              styles.scopeTabBtn,
              feedScope === 'national' && styles.scopeTabBtnActive,
              isDark && feedScope === 'national' && styles.scopeTabBtnActiveDark
            ]}
          >
            <Text
              style={[
                styles.scopeTabText,
                feedScope === 'national' && styles.scopeTabTextActive,
                isDark && feedScope !== 'national' && styles.textMutedDark
              ]}
              numberOfLines={1}
            >
              전국 공통
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setFeedScope('all')}
            style={[
              styles.scopeTabBtn,
              feedScope === 'all' && styles.scopeTabBtnActive,
              isDark && feedScope === 'all' && styles.scopeTabBtnActiveDark
            ]}
          >
            <Text
              style={[
                styles.scopeTabText,
                feedScope === 'all' && styles.scopeTabTextActive,
                isDark && feedScope !== 'all' && styles.textMutedDark
              ]}
              numberOfLines={1}
            >
              전체
            </Text>
          </TouchableOpacity>
        </View>

        {/* 가로 슬림 키워드 칩 바 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.keywordScrollContent}
          style={styles.keywordScrollView}
        >
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setDrawerOpen(true)}
            style={[styles.keywordEditPill, isDark && styles.keywordEditPillDark]}
          >
            <Text style={[styles.keywordEditText, isDark && styles.textMutedDark]}>
              관심분야 ⚙
            </Text>
          </TouchableOpacity>

          {prefs.keywords.map((kw) => (
            <View key={kw} style={[styles.keywordPill, isDark && styles.keywordPillDark]}>
              <Text style={[styles.keywordPillText, isDark && styles.textDark]}>
                #{kw}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#1a73e8" />
        </View>
      ) : (
        <View
          style={styles.feedWrap}
          {...(Platform.OS === 'web' ? webPullResponder.panHandlers : {})}
        >
          {(pullDistance > 12 || refreshing) ? (
            <View style={[styles.pullBanner, isDark && styles.pullBannerDark]}>
              <Text style={[styles.pullBannerText, isDark && styles.textMutedDark]}>
                {refreshing
                  ? '새 키워드와 최신 공고를 불러오는 중...'
                  : pullDistance >= 52
                    ? '↻ 놓으면 새로고침됩니다'
                    : '↓ 아래로 더 당겨서 새로고침'}
              </Text>
            </View>
          ) : null}
          <OpenMenuPostIdContext.Provider value={openMenuPostId}>
            <FlatList
              data={feedRows}
              keyExtractor={(item) => (item.type === 'post' ? item.post.id : item.key)}
              contentContainerStyle={styles.listContent}
              CellRendererComponent={FeedCellRenderer}
            ListHeaderComponent={<View style={{ height: 4 }} />}
            onScroll={(e) => {
              scrollOffsetY.current = e.nativeEvent.contentOffset.y;
              if (openMenuPostId) setOpenMenuPostId(null);
            }}
            scrollEventThrottle={16}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => loadPosts(true)} />
            }
            renderItem={({ item }) =>
              item.type === 'ad' ? (
                <NativeAdCard largeText={prefs.largeText} isDark={isDark} />
              ) : (
                <WelfareCard
                  post={item.post}
                  matchedKeywords={item.matchedKeywords}
                  largeText={prefs.largeText}
                  isDark={isDark}
                  isFavorite={favoriteIdSet.has(item.post.id)}
                  isExpanded={false}
                  isMenuOpen={openMenuPostId === item.post.id}
                  onPress={() => {
                    if (openMenuPostId) {
                      setOpenMenuPostId(null);
                      return;
                    }
                    onSelectPost(item.post);
                  }}
                  onOpenDetail={() => {
                    if (openMenuPostId) {
                      setOpenMenuPostId(null);
                      return;
                    }
                    onSelectPost(item.post);
                  }}
                  onToggleMenu={() =>
                    setOpenMenuPostId((prev) => (prev === item.post.id ? null : item.post.id))
                  }
                  onShare={() => handleSharePost(item.post)}
                  onToggleFavorite={() => void handleToggleFavorite(item.post)}
                  onDelete={() => void handleDeletePost(item.post)}
                />
              )
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={[styles.emptyText, isDark && styles.textMutedDark]}>
                  {prefs.keywords.length > 0
                    ? '선택한 관심 키워드에 맞는 소식이 아직 없습니다.\n설정에서 관심 키워드를 변경해 보세요.'
                    : '표시할 공고가 없습니다.'}
                </Text>
              </View>
            }
          />
          </OpenMenuPostIdContext.Provider>
        </View>
      )}

      {actionToast ? (
        <View style={styles.toastBox}>
          <Text style={styles.toastText}>{actionToast}</Text>
        </View>
      ) : null}

      {/* 앱 하단 고정 면책 문구 */}
      <View style={[styles.bottomNotice, isDark && styles.bottomNoticeDark]}>
        <Text style={[styles.bottomNoticeText, isDark && styles.textMutedDark]}>
          본 앱은 정부·지자체 공식 사이트가 아닌 민간 생활정보 큐레이션 서비스입니다.
        </Text>
      </View>

      {/* 슬라이드 설정창 + 하단 약관/개인정보처리방침/이용방법 모달 */}
      <SettingsDrawerModal
        visible={drawerOpen}
        prefs={prefs}
        favoritePosts={favoritePosts}
        onRemoveFavorite={(postId) => void handleRemoveFavoriteById(postId)}
        onSelectFavorite={(post) => {
          setDrawerOpen(false);
          onSelectPost(post);
        }}
        onClose={() => setDrawerOpen(false)}
        onSavePrefs={onUpdatePrefs}
        onRegisterBackHandler={(fn) => {
          drawerBackHandlerRef.current = fn;
        }}
      />

      {/* 카드 캡처 + 앱 소개/다운로드 배너 공유 모달 */}
      <ShareCardModal
        visible={Boolean(shareTargetPost)}
        post={shareTargetPost}
        isDark={isDark}
        onClose={() => setShareTargetPost(null)}
        onComplete={(msg) => showToast(msg)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f7fb'
  },
  containerDark: {
    backgroundColor: '#11151d'
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: '#f6f7fb'
  },
  topBarDark: {
    backgroundColor: '#11151d'
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  appTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.6
  },
  regionTag: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1
  },
  regionTagDark: {
    backgroundColor: '#1c212b'
  },
  regionTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb'
  },
  regionTagTextDark: {
    color: '#93c5fd'
  },
  settingsBtn: {
    backgroundColor: '#ffffff',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1
  },
  settingsBtnDark: {
    backgroundColor: '#1c212b'
  },
  settingsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569'
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  scopeHeaderWrap: {
    backgroundColor: '#f6f7fb',
    paddingHorizontal: 20,
    paddingBottom: 8
  },
  scopeHeaderWrapDark: {
    backgroundColor: '#11151d'
  },
  scopeTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#eaeef5',
    borderRadius: 14,
    padding: 4,
    gap: 4
  },
  scopeTabContainerDark: {
    backgroundColor: '#1a1f29'
  },
  scopeTabBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11
  },
  scopeTabBtnActive: {
    backgroundColor: '#2563eb',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3
  },
  scopeTabBtnActiveDark: {
    backgroundColor: '#3b82f6'
  },
  scopeTabBtnDark: {
    backgroundColor: 'transparent'
  },
  scopeTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b'
  },
  scopeTabTextActive: {
    color: '#ffffff',
    fontWeight: '700'
  },
  keywordScrollView: {
    marginTop: 10
  },
  keywordScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 2
  },
  keywordEditPill: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    borderRadius: 999,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1
  },
  keywordEditPillDark: {
    backgroundColor: '#1c212b'
  },
  keywordEditText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2563eb'
  },
  keywordPill: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    borderRadius: 999,
    shadowColor: '#1e293b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1
  },
  keywordPillDark: {
    backgroundColor: '#1c212b'
  },
  keywordPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569'
  },
  feedWrap: {
    flex: 1
  },
  pullBanner: {
    backgroundColor: '#eff6ff',
    paddingVertical: 8,
    alignItems: 'center'
  },
  pullBannerDark: {
    backgroundColor: '#1a2230'
  },
  pullBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb'
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 28
  },
  emptyBox: {
    paddingVertical: 60,
    alignItems: 'center'
  },
  emptyText: {
    fontSize: 15,
    color: '#64748b'
  },
  bottomNotice: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 6
  },
  bottomNoticeDark: {
    backgroundColor: '#171b24'
  },
  bottomNoticeText: {
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'center'
  },
  textDark: {
    color: '#f8fafc'
  },
  textMutedDark: {
    color: '#94a3b8'
  },
  toastBox: {
    position: 'absolute',
    bottom: 58,
    alignSelf: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.92)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 120
  },
  toastText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600'
  }
});
