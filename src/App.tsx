import { useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { onAuthStateChanged, updateProfile, User } from 'firebase/auth';
import { auth } from './lib/firebase';
import { Auth } from './lib/auth';
import { Lang, LangContext, loadLang, saveLang } from './lib/i18n';
import { loadProfile, Profile, saveProfile } from './lib/profile';
import { Prefs } from './lib/storage';
import { ToastHost } from './components/Toast';
import { C } from './theme';
import { IntroScreen } from './screens/IntroScreen';
import { ForgotPasswordScreen, LoginScreen, SignupScreen, VerifyEmailScreen } from './screens/AuthScreens';
import { HomeScreen, HomeTab } from './screens/HomeScreen';
import { ProfileScreen } from './screens/ProfileScreen';

type Screen = 'intro' | 'login' | 'signup' | 'forgot' | 'verify' | 'home' | 'profile';

export default function App() {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>('FR');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [verified, setVerified] = useState(false);
  const [screen, setScreen] = useState<Screen>('intro');
  const [tab, setTab] = useState<HomeTab>('home');
  const [resetEmail, setResetEmail] = useState('');
  const langRef = useRef<Lang>('FR');

  function setLang(l: Lang) {
    langRef.current = l;
    setLangState(l);
    saveLang(l);
    if (user) saveProfile(user.uid, { lang: l }).catch(() => {});
  }

  // Driver profile from Firestore (name, language, member since)
  async function refreshProfile(u: User) {
    try {
      const p = await loadProfile(u.uid, { name: u.displayName ?? '', email: u.email ?? '', lang: langRef.current });
      setProfile(p);
      if (p.lang !== langRef.current) { langRef.current = p.lang; setLangState(p.lang); saveLang(p.lang); }
    } catch {
      // Offline or database not set up: fall back to the account's own data
      setProfile({ name: u.displayName ?? '', email: u.email ?? '', lang: langRef.current, createdAt: null });
    }
  }

  // Language, then the Firebase session kept on the device
  useEffect(() => {
    let first = true;
    let unsub = () => {};
    (async () => {
      const l = await loadLang();
      langRef.current = l;
      setLangState(l);
      if (!auth) { setReady(true); return; }
      unsub = onAuthStateChanged(auth, async (u) => {
        if (first) {
          first = false;
          // "Se souvenir de moi" unticked: forget the session at the next launch
          if (u && (await Prefs.get('remember')) === '0') { await Auth.signOut(); return; }
          if (u) {
            setVerified(u.emailVerified);
            setScreen(u.emailVerified ? 'home' : 'verify');
          }
          setReady(true);
        }
        setUser(u);
        if (u) refreshProfile(u); else setProfile(null);
      });
    })();
    return () => unsub();
  }, []);

  function signedIn(isVerified: boolean) {
    setVerified(isVerified);
    setTab('home');
    setScreen(isVerified ? 'home' : 'verify');
  }

  async function signOut() {
    await Auth.signOut();
    setScreen('login');
  }

  // Android back button / gesture
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      switch (screen) {
        case 'login': case 'signup': setScreen('intro'); return true;
        case 'forgot': setScreen('login'); return true;
        case 'verify': signOut(); return true;
        case 'profile': setScreen('home'); return true;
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
                    <SignupScreen onBack={() => setScreen('intro')} onLogin={() => setScreen('login')} onSuccess={() => signedIn(false)} />
                  )}
                  {screen === 'forgot' && <ForgotPasswordScreen initialEmail={resetEmail} onBack={() => setScreen('login')} />}
                  {screen === 'verify' && (
                    <VerifyEmailScreen email={user?.email ?? ''} onVerified={() => signedIn(true)} onOtherAccount={signOut} />
                  )}
                  {screen === 'home' && (
                    <HomeScreen
                      userName={user ? (profile?.name || user.displayName || '') : null}
                      onLogin={() => setScreen('login')}
                      onProfile={() => setScreen('profile')}
                      tab={tab}
                      onTab={setTab}
                    />
                  )}
                  {screen === 'profile' && user && profile && (
                    <ProfileScreen
                      profile={profile}
                      verified={verified}
                      onBack={() => setScreen('home')}
                      onSaveName={async (name) => {
                        await saveProfile(user.uid, { name });
                        await updateProfile(user, { displayName: name });
                        setProfile({ ...profile, name });
                      }}
                      onLogout={signOut}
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
