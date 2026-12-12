import { useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Account, Auth } from './src/auth';
import { Lang, LangContext, loadLang, saveLang } from './src/i18n';
import { ToastHost } from './src/toast';
import { C } from './src/theme';
import { IntroScreen } from './src/screens/IntroScreen';
import { ForgotPasswordScreen, LoginScreen, SignupScreen, VerifyEmailScreen } from './src/screens/AuthScreens';
import { HomeScreen, HomeTab } from './src/screens/HomeScreen';

type Screen = 'intro' | 'login' | 'signup' | 'forgot' | 'verify' | 'home';

export default function App() {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>('FR');
  const [account, setAccount] = useState<Account | null>(null);
  const [screen, setScreen] = useState<Screen>('intro');
  const [tab, setTab] = useState<HomeTab>('home');
  const [resetEmail, setResetEmail] = useState('');
  const persist = useRef(false); // "Se souvenir de moi"

  // Language and saved account ("Se souvenir de moi")
  useEffect(() => {
    (async () => {
      setLangState(await loadLang());
      const saved = await Auth.load();
      if (saved) {
        persist.current = true;
        setAccount(saved);
        setScreen(saved.verified ? 'home' : 'verify');
      }
      setReady(true);
    })();
  }, []);

  const setLang = (l: Lang) => { setLangState(l); saveLang(l); };

  function signedIn(a: Account, remember: boolean) {
    persist.current = remember;
    setAccount(a);
    if (remember) Auth.save(a); else Auth.clear();
    setTab('home');
    setScreen(a.verified ? 'home' : 'verify');
  }

  function signOut(to: Screen) {
    Auth.clear();
    setAccount(null);
    setScreen(to);
  }

  // Android back button / gesture
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      switch (screen) {
        case 'login': case 'signup': setScreen('intro'); return true;
        case 'forgot': setScreen('login'); return true;
        case 'verify': signOut('login'); return true;
        case 'home': if (tab !== 'home') { setTab('home'); return true; } return false;
        default: return false;
      }
    });
    return () => sub.remove();
  }, [screen, tab]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <LangContext.Provider value={{ lang, setLang }}>
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <ToastHost>
            <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
              {ready && (
                <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
                  {screen === 'intro' && (
                    <IntroScreen onStart={() => setScreen('signup')} onLogin={() => setScreen('login')} onSkip={() => setScreen('home')} />
                  )}
                  {screen === 'login' && (
                    <LoginScreen
                      onBack={() => setScreen('intro')}
                      onSignup={() => setScreen('signup')}
                      onForgot={(e) => { setResetEmail(e); setScreen('forgot'); }}
                      onSuccess={signedIn}
                    />
                  )}
                  {screen === 'signup' && (
                    <SignupScreen onBack={() => setScreen('intro')} onLogin={() => setScreen('login')} onSuccess={(a) => signedIn(a, true)} />
                  )}
                  {screen === 'forgot' && <ForgotPasswordScreen initialEmail={resetEmail} onBack={() => setScreen('login')} />}
                  {screen === 'verify' && account && (
                    <VerifyEmailScreen
                      account={account}
                      onVerified={(a) => signedIn(a, persist.current)}
                      onUpdate={(a) => { setAccount(a); if (persist.current) Auth.save(a); }}
                      onOtherAccount={() => signOut('login')}
                    />
                  )}
                  {screen === 'home' && (
                    <HomeScreen
                      userName={account?.name ?? null}
                      onLogin={() => setScreen('login')}
                      onLogout={() => signOut('login')}
                      tab={tab}
                      onTab={setTab}
                    />
                  )}
                </View>
              )}
            </SafeAreaView>
          </ToastHost>
        </View>
      </LangContext.Provider>
    </SafeAreaProvider>
  );
}
