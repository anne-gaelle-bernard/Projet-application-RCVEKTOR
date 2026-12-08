package com.rcvektor.app

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import org.jetbrains.compose.resources.painterResource
import com.rcvektor.shared.resources.Res
import com.rcvektor.shared.resources.logo
import kotlin.math.PI
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.MailOutline
import androidx.compose.material.icons.outlined.PersonOutline
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import kotlin.math.cos
import kotlin.math.sin

// ---- Design tokens ---------------------------------------------------------
internal val Bg = Color(0xFF0A0A0B)
internal val Surface = Color(0xFF151516)
internal val SurfaceHi = Color(0xFF1E1E20)
internal val Line = Color(0xFF2C2C2E)
internal val Accent = Color(0xFFE30613)
internal val AccentBright = Color(0xFFFF2B2B)
internal val AccentDeep = Color(0xFFB0000A)
internal val Silver = Color(0xFFD9D9DC)
internal val OnAccent = Color(0xFFFFFFFF)
internal val TextPrimary = Color(0xFFF5F5F5)
internal val TextSecondary = Color(0xFFA6A6AA)
internal val TextMuted = Color(0xFF6B6B70)

enum class Screen { Intro, Login, Signup, Forgot, VerifyEmail, Home }

@Composable
fun App() {
    var lang by remember { mutableStateOf(loadLang()) }
    MaterialTheme(colorScheme = darkColorScheme(background = Bg, primary = Accent)) {
        CompositionLocalProvider(LocalLang provides lang) {
            ToastHost { AppContent(onLang = { lang = it; saveLang(it) }) }
        }
    }
}

@Composable
private fun AppContent(onLang: (Lang) -> Unit) {
    // Account saved on the device ("Se souvenir de moi"), if any
    var account by remember { mutableStateOf(Auth.load()) }
    var persist by remember { mutableStateOf(account != null) }
    var screen by rememberSaveable {
        mutableStateOf(when { account == null -> Screen.Intro; account!!.verified -> Screen.Home; else -> Screen.VerifyEmail })
    }
    var resetEmail by rememberSaveable { mutableStateOf("") }

    fun signedIn(a: Account, remember: Boolean) {
        account = a; persist = remember
        if (remember) Auth.save(a) else Auth.clear()
        screen = if (a.verified) Screen.Home else Screen.VerifyEmail
    }
    fun signOut(to: Screen = Screen.Intro) {
        Auth.clear(); account = null; screen = to
    }

    PlatformBackHandler(enabled = screen != Screen.Intro && screen != Screen.Home) {
        screen = when (screen) {
            Screen.Forgot -> Screen.Login
            Screen.VerifyEmail -> { Auth.clear(); account = null; Screen.Login }
            else -> Screen.Intro
        }
    }

    Box(
        Modifier
            .fillMaxSize()
            .background(Bg)
            .safeDrawingPadding()
    ) {
        AnimatedContent(
            targetState = screen,
            transitionSpec = { fadeIn(tween(220)) togetherWith fadeOut(tween(160)) },
            label = "screen"
        ) { s ->
            when (s) {
                Screen.Intro -> IntroScreen(
                    onStart = { screen = Screen.Signup },
                    onLogin = { screen = Screen.Login },
                    onSkip = { screen = Screen.Home }
                )
                Screen.Login -> LoginScreen(
                    onBack = { screen = Screen.Intro },
                    onSignup = { screen = Screen.Signup },
                    onForgot = { resetEmail = it; screen = Screen.Forgot },
                    onSuccess = ::signedIn
                )
                Screen.Signup -> SignupScreen(
                    onBack = { screen = Screen.Intro },
                    onLogin = { screen = Screen.Login },
                    onSuccess = { signedIn(it, remember = true) }
                )
                Screen.Forgot -> ForgotPasswordScreen(
                    initialEmail = resetEmail,
                    onBack = { screen = Screen.Login }
                )
                Screen.VerifyEmail -> account?.let { acc ->
                    VerifyEmailScreen(
                        account = acc,
                        onVerified = { signedIn(it, persist) },
                        onUpdate = { account = it; if (persist) Auth.save(it) },
                        onOtherAccount = { signOut(Screen.Login) }
                    )
                } ?: LaunchedEffect(Unit) { screen = Screen.Login }
                Screen.Home -> HomeScreen(
                    onLang = onLang,
                    userName = account?.name,
                    onLogin = { screen = Screen.Login },
                    onLogout = { signOut(Screen.Login) }
                )
            }
        }
    }
}

// ---- Auth 01 · Intro -------------------------------------------------------
@Composable
fun IntroScreen(onStart: () -> Unit, onLogin: () -> Unit, onSkip: () -> Unit) {
    val L = LocalLang.current
    Column(Modifier.fillMaxSize().padding(horizontal = 20.dp)) {
        Row(
            Modifier.fillMaxWidth().padding(top = 12.dp, bottom = 16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Brand()
            Spacer(Modifier.weight(1f))
            Text(L.pick("Passer", "Skip", "Omitir"), color = TextSecondary, fontSize = 14.sp,
                modifier = Modifier.noRippleClick(onSkip).padding(6.dp))
        }

        // Everything centred in the free space between the header and the buttons
        Column(
            Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            HeroCard()
            Spacer(Modifier.height(22.dp))
            Text(
                L.pick("TECHNOLOGIE RC", "RC TECHNOLOGY", "TECNOLOGÍA RC"), color = OnAccent, fontSize = 10.sp, fontWeight = FontWeight.Bold,
                letterSpacing = 1.5.sp,
                modifier = Modifier.clip(RoundedCornerShape(50))
                    .background(Brush.horizontalGradient(listOf(AccentDeep, Accent, AccentDeep)))
                    .padding(horizontal = 14.dp, vertical = 5.dp)
            )
            Spacer(Modifier.height(16.dp))
            Text(
                buildAnnotatedString {
                    append(L.pick("La technologie au service de votre ", "Technology serving your ", "La tecnología al servicio de tu "))
                    withStyle(SpanStyle(color = AccentBright)) { append(L.pick("passion RC", "RC passion", "pasión RC")) }
                },
                color = TextPrimary, fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, lineHeight = 34.sp,
                textAlign = TextAlign.Center, modifier = Modifier.padding(horizontal = 8.dp)
            )
            Spacer(Modifier.height(18.dp))
            // small chequered-flag style separator
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.width(36.dp).height(2.dp).background(Brush.horizontalGradient(listOf(Color.Transparent, Accent))))
                Spacer(Modifier.width(8.dp))
                Box(Modifier.size(6.dp).clip(CircleShape).background(Silver))
                Spacer(Modifier.width(8.dp))
                Box(Modifier.width(36.dp).height(2.dp).background(Brush.horizontalGradient(listOf(Accent, Color.Transparent))))
            }
        }

        Row(Modifier.fillMaxWidth().padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
            Box(Modifier.size(width = 18.dp, height = 5.dp).clip(CircleShape).background(Accent))
            Spacer(Modifier.width(5.dp))
            Box(Modifier.size(5.dp).clip(CircleShape).background(TextMuted))
            Spacer(Modifier.width(5.dp))
            Box(Modifier.size(5.dp).clip(CircleShape).background(TextMuted))
        }
        PrimaryButton(L.pick("COMMENCER", "GET STARTED", "EMPEZAR"), onClick = onStart)
        Spacer(Modifier.height(10.dp))
        SecondaryButton(L.pick("J'ai déjà un compte", "I already have an account", "Ya tengo una cuenta"), onLogin)
        Spacer(Modifier.height(16.dp))
    }
}

@Composable
internal fun HeroCard() {
    val spin = rememberInfiniteTransition(label = "spin")
    val angle by spin.animateFloat(
        0f, 360f, infiniteRepeatable(tween(24000, easing = LinearEasing)), label = "angle"
    )
    val pulse by spin.animateFloat(
        0.55f, 0.95f, infiniteRepeatable(tween(1800), RepeatMode.Reverse), label = "pulse"
    )
    Box(Modifier.size(270.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.size(270.dp)) {
            val c = center
            val r = size.minDimension / 2
            // red glow behind the logo
            drawCircle(
                Brush.radialGradient(
                    listOf(Accent.copy(alpha = 0.45f * pulse), Color.Transparent),
                    center = c, radius = r
                ), radius = r
            )
            // rotating tick ring around the logo
            val ticks = 56
            val inner = r * 0.84f
            val outer = r * 0.96f
            for (i in 0 until ticks) {
                val a = ((i * 360.0 / ticks) + angle) * PI / 180.0
                val cs = cos(a).toFloat(); val sn = sin(a).toFloat()
                drawLine(
                    if (i % 4 == 0) Silver else Accent.copy(alpha = 0.85f),
                    Offset(c.x + cs * inner, c.y + sn * inner),
                    Offset(c.x + cs * outer, c.y + sn * outer),
                    strokeWidth = 3.dp.toPx(), cap = StrokeCap.Round
                )
            }
        }
        Image(
            painterResource(Res.drawable.logo), "Logo RC VEKTOR",
            modifier = Modifier.size(200.dp)
        )
    }
}

// ---- Auth 02 · Connexion ---------------------------------------------------
@Composable
fun LoginScreen(onBack: () -> Unit, onSignup: () -> Unit, onForgot: (String) -> Unit, onSuccess: (Account, Boolean) -> Unit) {
    val L = LocalLang.current
    val toast = LocalToast.current
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var remember by rememberSaveable { mutableStateOf(true) }

    AuthScaffold(
        onBack = onBack,
        title = L.pick("Bon retour au stand", "Welcome back to the pits", "Bienvenido de nuevo a boxes"),
        subtitle = L.pick("Connectez-vous pour retrouver votre garage et vos réglages.", "Sign in to get back to your garage and setups.", "Inicia sesión para recuperar tu garaje y tus reglajes."),
        loginSelected = true,
        onTabLogin = {}, onTabSignup = onSignup,
        footer = { FooterLink(L.pick("Pas encore de compte ? ", "No account yet? ", "¿Aún no tienes cuenta? "), L.pick("Créer un compte", "Create an account", "Crear una cuenta"), onSignup) }
    ) {
        FieldLabel(L.pick("Adresse e-mail", "Email address", "Correo electrónico"))
        InputField(email, { email = it }, L.pick("pilote@exemple.fr", "pilot@example.com", "piloto@ejemplo.es"), Icons.Outlined.MailOutline, KeyboardType.Email)
        Spacer(Modifier.height(14.dp))
        FieldLabel(L.pick("Mot de passe", "Password", "Contraseña"))
        PasswordField(password, { password = it }, "••••••••••")
        Spacer(Modifier.height(14.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Row(Modifier.noRippleClick { remember = !remember }, verticalAlignment = Alignment.CenterVertically) {
                AccentCheckbox(remember)
                Spacer(Modifier.width(8.dp))
                Text(L.pick("Se souvenir de moi", "Remember me", "Recordarme"), color = TextPrimary, fontSize = 12.sp)
            }
            Spacer(Modifier.weight(1f))
            Text(L.pick("Mot de passe oublié ?", "Forgot password?", "¿Olvidaste la contraseña?"), color = Accent, fontSize = 12.sp, fontWeight = FontWeight.SemiBold,
                modifier = Modifier.noRippleClick { onForgot(email.trim()) })
        }
        Spacer(Modifier.height(20.dp))
        PrimaryButton(L.pick("SE CONNECTER", "SIGN IN", "INICIAR SESIÓN"), loading = busy) {
            val msg = when {
                !isEmail(email) -> L.pick("Saisissez une adresse e-mail valide", "Enter a valid email address", "Introduce un correo válido")
                password.isEmpty() -> L.pick("Saisissez votre mot de passe", "Enter your password", "Introduce tu contraseña")
                else -> null
            }
            if (msg != null) { toast(msg); return@PrimaryButton }
            busy = true
            scope.launch {
                try {
                    onSuccess(Auth.signIn(email.trim(), password, L), remember)
                } catch (e: AuthException) {
                    toast(authMessage(e.code, L))
                } finally { busy = false }
            }
        }
        Row(Modifier.padding(vertical = 16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f).height(1.dp).background(Line))
            Text(L.pick("ou", "or", "o"), color = TextMuted, fontSize = 12.sp, modifier = Modifier.padding(horizontal = 12.dp))
            Box(Modifier.weight(1f).height(1.dp).background(Line))
        }
        SecondaryButton(L.pick("Continuer avec Google", "Continue with Google", "Continuar con Google")) {
            toast(L.pick("Connexion Google bientôt disponible", "Google sign-in coming soon", "Acceso con Google disponible pronto"))
        }
    }
}

// ---- Auth 03 · Inscription -------------------------------------------------
@Composable
fun SignupScreen(onBack: () -> Unit, onLogin: () -> Unit, onSuccess: (Account) -> Unit) {
    val L = LocalLang.current
    val toast = LocalToast.current
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var name by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var pass by rememberSaveable { mutableStateOf("") }
    var pass2 by rememberSaveable { mutableStateOf("") }
    var accepted by rememberSaveable { mutableStateOf(false) }

    AuthScaffold(
        onBack = onBack,
        title = L.pick("Créez votre compte pilote", "Create your driver account", "Crea tu cuenta de piloto"),
        subtitle = L.pick("Enregistrez vos voitures, vos réglages et vos favoris.", "Save your cars, setups and favourites.", "Guarda tus coches, reglajes y favoritos."),
        loginSelected = false,
        onTabLogin = onLogin, onTabSignup = {},
        footer = { FooterLink(L.pick("Déjà inscrit ? ", "Already registered? ", "¿Ya estás registrado? "), L.pick("Se connecter", "Sign in", "Iniciar sesión"), onLogin) }
    ) {
        FieldLabel(L.pick("Nom du pilote", "Driver name", "Nombre del piloto"))
        InputField(name, { name = it }, L.pick("Ex. : Max_RC8", "e.g. Max_RC8", "Ej.: Max_RC8"), Icons.Outlined.PersonOutline)
        Spacer(Modifier.height(14.dp))
        FieldLabel(L.pick("Adresse e-mail", "Email address", "Correo electrónico"))
        InputField(email, { email = it }, L.pick("pilote@exemple.fr", "pilot@example.com", "piloto@ejemplo.es"), Icons.Outlined.MailOutline, KeyboardType.Email)
        Spacer(Modifier.height(14.dp))
        FieldLabel(L.pick("Mot de passe", "Password", "Contraseña"))
        PasswordField(pass, { pass = it }, L.pick("8 caractères minimum", "8 characters minimum", "Mínimo 8 caracteres"))
        Spacer(Modifier.height(14.dp))
        FieldLabel(L.pick("Confirmer le mot de passe", "Confirm password", "Confirmar contraseña"))
        PasswordField(pass2, { pass2 = it }, L.pick("Saisissez-le à nouveau", "Enter it again", "Introdúcela de nuevo"))
        Spacer(Modifier.height(14.dp))
        Row(Modifier.noRippleClick { accepted = !accepted }, verticalAlignment = Alignment.Top) {
            AccentCheckbox(accepted)
            Spacer(Modifier.width(8.dp))
            Text(
                L.pick("J'accepte les conditions d'utilisation et la politique de confidentialité", "I accept the terms of use and the privacy policy", "Acepto las condiciones de uso y la política de privacidad"),
                color = TextSecondary, fontSize = 12.sp, lineHeight = 16.sp
            )
        }
        Spacer(Modifier.height(20.dp))
        PrimaryButton(L.pick("CRÉER MON COMPTE", "CREATE MY ACCOUNT", "CREAR MI CUENTA"), loading = busy) {
            val msg = when {
                name.isBlank() -> L.pick("Choisissez un nom de pilote", "Choose a driver name", "Elige un nombre de piloto")
                !isEmail(email) -> L.pick("Saisissez une adresse e-mail valide", "Enter a valid email address", "Introduce un correo válido")
                pass.length < 8 -> L.pick("Le mot de passe doit contenir 8 caractères minimum", "Password must be at least 8 characters", "La contraseña debe tener al menos 8 caracteres")
                pass != pass2 -> L.pick("Les mots de passe ne correspondent pas", "Passwords don't match", "Las contraseñas no coinciden")
                !accepted -> L.pick("Acceptez les conditions pour continuer", "Accept the terms to continue", "Acepta las condiciones para continuar")
                else -> null
            }
            if (msg != null) { toast(msg); return@PrimaryButton }
            busy = true
            scope.launch {
                try {
                    onSuccess(Auth.signUp(name.trim(), email.trim(), pass, L))
                } catch (e: AuthException) {
                    toast(authMessage(e.code, L))
                } finally { busy = false }
            }
        }
    }
}

internal fun isEmail(s: String) = Regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$").matches(s.trim())

// ---- Shared auth layout ----------------------------------------------------
@Composable
internal fun AuthScaffold(
    onBack: () -> Unit,
    title: String,
    subtitle: String,
    loginSelected: Boolean,
    onTabLogin: () -> Unit,
    onTabSignup: () -> Unit,
    footer: @Composable () -> Unit,
    content: @Composable ColumnScope.() -> Unit
) {
    val L = LocalLang.current
    Column(Modifier.fillMaxSize().padding(horizontal = 20.dp)) {
        Row(Modifier.padding(top = 12.dp, bottom = 20.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(
                Icons.AutoMirrored.Filled.ArrowBack, L.pick("Retour", "Back", "Atrás"), tint = TextPrimary,
                modifier = Modifier.size(22.dp).noRippleClick(onBack)
            )
            Spacer(Modifier.width(10.dp))
            Brand()
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Text(title, color = TextPrimary, fontSize = 24.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            Text(subtitle, color = TextSecondary, fontSize = 13.sp, lineHeight = 18.sp)
            Spacer(Modifier.height(16.dp))
            SegmentedTabs(loginSelected, onTabLogin, onTabSignup)
            Spacer(Modifier.height(20.dp))
            content()
            Spacer(Modifier.height(20.dp))
        }
        Box(Modifier.fillMaxWidth().padding(vertical = 18.dp), contentAlignment = Alignment.Center) { footer() }
    }
}

@Composable
internal fun SegmentedTabs(loginSelected: Boolean, onLogin: () -> Unit, onSignup: () -> Unit) {
    val L = LocalLang.current
    Row(
        Modifier.fillMaxWidth().height(44.dp).clip(RoundedCornerShape(12.dp)).background(Surface)
            .border(1.dp, Line, RoundedCornerShape(12.dp)).padding(4.dp)
    ) {
        Tab(L.pick("Connexion", "Sign in", "Acceder"), loginSelected, onLogin)
        Tab(L.pick("Inscription", "Sign up", "Registro"), !loginSelected, onSignup)
    }
}

@Composable
internal fun RowScope.Tab(label: String, selected: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.weight(1f).fillMaxHeight().clip(RoundedCornerShape(9.dp))
            .background(if (selected) SurfaceHi else Color.Transparent)
            .then(if (selected) Modifier.border(1.dp, Line, RoundedCornerShape(9.dp)) else Modifier)
            .noRippleClick(onClick),
        contentAlignment = Alignment.Center
    ) {
        Text(
            label, fontSize = 13.sp,
            color = if (selected) TextPrimary else TextSecondary,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal
        )
    }
}

// ---- Components ------------------------------------------------------------
@Composable
internal fun Brand() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Image(painterResource(Res.drawable.logo), null, modifier = Modifier.size(30.dp))
        Spacer(Modifier.width(8.dp))
        Text(
            "RCVEKTOR", fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.3.sp,
            style = TextStyle(brush = Brush.verticalGradient(listOf(Color.White, Silver, Color(0xFF8E8E93))))
        )
    }
}

@Composable
internal fun FieldLabel(text: String) {
    Text(text, color = TextSecondary, fontSize = 12.sp, modifier = Modifier.padding(bottom = 6.dp))
}

@Composable
internal fun InputField(
    value: String,
    onChange: (String) -> Unit,
    placeholder: String,
    icon: ImageVector,
    keyboard: KeyboardType = KeyboardType.Text,
    isPassword: Boolean = false,
) {
    val L = LocalLang.current
    var visible by remember { mutableStateOf(false) }
    var focused by remember { mutableStateOf(false) }
    Row(
        Modifier.fillMaxWidth().height(50.dp).clip(RoundedCornerShape(12.dp)).background(Surface)
            .border(1.dp, if (focused) Accent.copy(alpha = 0.6f) else Line, RoundedCornerShape(12.dp))
            .padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = TextSecondary, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(10.dp))
        Box(Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
            if (value.isEmpty()) Text(placeholder, color = TextMuted, fontSize = 14.sp)
            BasicTextField(
                value = value,
                onValueChange = onChange,
                singleLine = true,
                textStyle = TextStyle(color = TextPrimary, fontSize = 14.sp),
                cursorBrush = SolidColor(Accent),
                keyboardOptions = KeyboardOptions(
                    keyboardType = if (isPassword) KeyboardType.Password else keyboard
                ),
                visualTransformation = if (isPassword && !visible) PasswordVisualTransformation() else VisualTransformation.None,
                modifier = Modifier.fillMaxWidth()
                    .onFocusChanged { focused = it.isFocused }
            )
        }
        if (isPassword) {
            Spacer(Modifier.width(8.dp))
            Icon(
                if (visible) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                L.pick("Afficher le mot de passe", "Show password", "Mostrar contraseña"), tint = TextSecondary,
                modifier = Modifier.size(18.dp).noRippleClick { visible = !visible }
            )
        }
    }
}

@Composable
internal fun PasswordField(value: String, onChange: (String) -> Unit, placeholder: String) =
    InputField(value, onChange, placeholder, Icons.Outlined.Lock, isPassword = true)

@Composable
internal fun AccentCheckbox(checked: Boolean) {
    Box(
        Modifier.size(16.dp).clip(RoundedCornerShape(4.dp))
            .background(if (checked) Accent else Color.Transparent)
            .border(1.5.dp, if (checked) Accent else TextMuted, RoundedCornerShape(4.dp)),
        contentAlignment = Alignment.Center
    ) {
        if (checked) Icon(Icons.Filled.Check, null, tint = OnAccent, modifier = Modifier.size(12.dp))
    }
}

@Composable
internal fun PrimaryButton(text: String, loading: Boolean = false, onClick: () -> Unit) {
    Box(
        Modifier.fillMaxWidth().height(50.dp).clip(RoundedCornerShape(12.dp))
            .background(Brush.verticalGradient(listOf(AccentBright, Accent, AccentDeep)))
            .border(1.dp, AccentBright.copy(alpha = 0.6f), RoundedCornerShape(12.dp))
            .clickable(enabled = !loading, onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        if (loading) CircularProgressIndicator(color = OnAccent, strokeWidth = 2.5.dp, modifier = Modifier.size(22.dp))
        else Text(text, color = OnAccent, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.5.sp)
    }
}

@Composable
internal fun SecondaryButton(text: String, onClick: () -> Unit) {
    Box(
        Modifier.fillMaxWidth().height(50.dp).clip(RoundedCornerShape(12.dp)).background(Surface)
            .border(1.dp, Line, RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        Text(text, color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
internal fun FooterLink(prefix: String, link: String, onClick: () -> Unit) {
    Row {
        Text(prefix, color = TextSecondary, fontSize = 13.sp, textAlign = TextAlign.Center)
        Text(link, color = Accent, fontSize = 13.sp, fontWeight = FontWeight.SemiBold,
            modifier = Modifier.noRippleClick(onClick))
    }
}

@Composable
internal fun Modifier.noRippleClick(onClick: () -> Unit): Modifier =
    this.clickable(
        interactionSource = remember { MutableInteractionSource() },
        indication = null,
        onClick = onClick
    )
