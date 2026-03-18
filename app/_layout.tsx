import 'react-native-url-polyfill/auto';
import { useEffect, useRef, createContext, useContext } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';

// ─── Audio Manager Context ────────────────────────────────────────────────────
interface AudioManagerContextType {
  playSound: (soundName: string) => void;
  stopMusic: () => void;
  startMusic: () => void;
}

const AudioManagerContext = createContext<AudioManagerContextType>({
  playSound: () => {},
  stopMusic: () => {},
  startMusic: () => {},
});

export function useAudioManager() {
  return useContext(AudioManagerContext);
}

// ─── Query Client ─────────────────────────────────────────────────────────────
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5,
    },
  },
});

// ─── Auth Guard ───────────────────────────────────────────────────────────────
function AuthGuard() {
  const { user, setProfile } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted.current) return;

      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        if (profileData && isMounted.current) {
          setProfile(profileData);
        }
        router.replace('/(tabs)/home');
      } else {
        setProfile(null);
        router.replace('/(auth)/login');
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  return null;
}

// ─── Root Layout ──────────────────────────────────────────────────────────────
export default function RootLayout() {
  const audioManager: AudioManagerContextType = {
    playSound: (soundName: string) => {
      // Placeholder — wire up expo-av here
      console.log('playSound:', soundName);
    },
    stopMusic: () => {
      console.log('stopMusic');
    },
    startMusic: () => {
      console.log('startMusic');
    },
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AudioManagerContext.Provider value={audioManager}>
        <StatusBar style="light" />
        <AuthGuard />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(game)" options={{ headerShown: false }} />
        </Stack>
      </AudioManagerContext.Provider>
    </QueryClientProvider>
  );
}
