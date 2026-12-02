import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { DetailScreen } from './src/screens/DetailScreen';
import { FeedScreen } from './src/screens/FeedScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import {
  registerNotificationTapHandler,
  syncFcmTopicSubscriptions
} from './src/services/fcmService';
import { initializeAdMobAsync } from './src/services/adService';
import { loadUserPreferences, saveUserPreferences } from './src/services/storageService';
import { fetchPostByNotificationPayload } from './src/services/supabaseService';
import type { UserPreferences, WelfarePost } from './src/types/welfare';

export default function App() {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [editingOnboarding, setEditingOnboarding] = useState(false);
  const [selectedPost, setSelectedPost] = useState<WelfarePost | null>(null);
  const [exitToast, setExitToast] = useState(false);

  const feedBackHandlerRef = useRef<(() => boolean) | null>(null);
  const lastBackPressRef = useRef(0);
  const exitToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasWebLayerHistoryRef = useRef(false);

  useEffect(() => {
    void initializeAdMobAsync();
    loadUserPreferences().then((saved) => {
      if (saved) {
        const normalized: UserPreferences = {
          ...saved,
          cardLimit: saved.cardLimit ?? 40,
          theme: saved.theme ?? 'light',
          notificationsEnabled: saved.notificationsEnabled ?? true
        };
        setPrefs(normalized);
        void syncFcmTopicSubscriptions(
          normalized.regionCode,
          normalized.keywords,
          normalized.notificationsEnabled
        );
      } else {
        setPrefs(null);
      }
      setReady(true);
    });
  }, []);

  useEffect(() => {
    return registerNotificationTapHandler((payload) => {
      void fetchPostByNotificationPayload(payload).then((post) => {
        if (post) {
          setSelectedPost(post);
        }
      });
    });
  }, []);

  useEffect(() => {
    return () => {
      if (exitToastTimerRef.current) clearTimeout(exitToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedPost) {
        setSelectedPost(null);
        return true;
      }
      if (editingOnboarding && prefs) {
        setEditingOnboarding(false);
        return true;
      }
      if (feedBackHandlerRef.current?.()) {
        return true;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }

      lastBackPressRef.current = now;
      setExitToast(true);
      if (exitToastTimerRef.current) clearTimeout(exitToastTimerRef.current);
      exitToastTimerRef.current = setTimeout(() => {
        setExitToast(false);
      }, 2000);
      return true;
    });

    return () => subscription.remove();
  }, [selectedPost, editingOnboarding, prefs]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const hasSubLayer = Boolean(selectedPost || (editingOnboarding && prefs));
    if (hasSubLayer && !hasWebLayerHistoryRef.current) {
      hasWebLayerHistoryRef.current = true;
      window.history.pushState({ uldongneBack: true }, '');
    } else if (!hasSubLayer) {
      hasWebLayerHistoryRef.current = false;
    }

    const handlePopState = () => {
      if (selectedPost) {
        hasWebLayerHistoryRef.current = false;
        setSelectedPost(null);
        return;
      }
      if (editingOnboarding && prefs) {
        hasWebLayerHistoryRef.current = false;
        setEditingOnboarding(false);
        return;
      }
      feedBackHandlerRef.current?.();
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [selectedPost, editingOnboarding, prefs]);

  async function handleSavePrefs(next: UserPreferences) {
    const normalized: UserPreferences = {
      ...next,
      notificationsEnabled: next.notificationsEnabled ?? true
    };
    setPrefs(normalized);
    setEditingOnboarding(false);
    await saveUserPreferences(normalized);
    await syncFcmTopicSubscriptions(
      normalized.regionCode,
      normalized.keywords,
      normalized.notificationsEnabled
    );
  }

  const isDark = prefs?.theme === 'dark';

  const appContent = (
    <SafeAreaView style={[styles.safe, isDark && styles.safeDark]} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {!ready ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1a73e8" />
        </View>
      ) : !prefs || editingOnboarding ? (
        <OnboardingScreen initialPrefs={prefs} onComplete={handleSavePrefs} />
      ) : selectedPost ? (
        <DetailScreen
          post={selectedPost}
          userKeywords={prefs.keywords}
          largeText={prefs.largeText}
          isDark={isDark}
          onBack={() => setSelectedPost(null)}
        />
      ) : (
        <FeedScreen
          prefs={prefs}
          onUpdatePrefs={handleSavePrefs}
          onOpenSettings={() => setEditingOnboarding(true)}
          onSelectPost={(post) => setSelectedPost(post)}
          onRegisterBackHandler={(fn) => {
            feedBackHandlerRef.current = fn;
          }}
        />
      )}
      {exitToast ? (
        <View style={styles.exitToastBox} pointerEvents="none">
          <Text style={styles.exitToastText}>한 번 더 누르면 앱이 종료됩니다</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );

  return (
    <SafeAreaProvider>
      {Platform.OS === 'web' ? (
        <View style={styles.webBackdrop}>
          <View style={[styles.phoneFrame, isDark && styles.phoneFrameDark]}>
            {appContent}
          </View>
        </View>
      ) : (
        appContent
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    backgroundColor: '#e8edf4',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12
  },
  phoneFrame: {
    width: '100%',
    maxWidth: 420,
    height: '100%',
    maxHeight: 860,
    backgroundColor: '#eff2f6',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#cfd8e3',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 10
  },
  phoneFrameDark: {
    backgroundColor: '#12151b',
    borderColor: '#2d3544'
  },
  safe: {
    flex: 1,
    backgroundColor: '#eff2f6'
  },
  safeDark: {
    backgroundColor: '#12151b'
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  exitToastBox: {
    position: 'absolute',
    bottom: 48,
    alignSelf: 'center',
    backgroundColor: 'rgba(32, 33, 36, 0.9)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 9999
  },
  exitToastText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600'
  }
});
