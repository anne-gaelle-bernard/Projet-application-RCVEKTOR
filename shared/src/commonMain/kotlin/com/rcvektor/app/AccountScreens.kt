package com.rcvektor.app

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.LockReset
import androidx.compose.material.icons.outlined.MailOutline
import androidx.compose.material.icons.outlined.MarkEmailUnread
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

// ---- Mot de passe oublié ----------------------------------------------------
@Composable
fun ForgotPasswordScreen(initialEmail: String, onBack: () -> Unit) {
    val L = LocalLang.current
    val toast = LocalToast.current
    val scope = rememberCoroutineScope()
    var email by rememberSaveable { mutableStateOf(initialEmail) }
    var sentTo by rememberSaveable { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    fun send() {
        if (!isEmail(email)) {
            toast(L.pick("Saisissez une adresse e-mail valide", "Enter a valid email address", "Introduce un correo válido")); return
        }
        busy = true
        scope.launch {
            try {
                Auth.sendPasswordReset(email.trim(), L)
                sentTo = email.trim()
            } catch (e: AuthException) {
                // Don't reveal whether an address has an account
                if (e.code == "EMAIL_NOT_FOUND") sentTo = email.trim() else toast(authMessage(e.code, L))
            } finally { busy = false }
        }
    }

    SimpleScaffold(onBack, Icons.Outlined.LockReset,
        L.pick("Mot de passe oublié", "Forgot password", "Contraseña olvidada"),
        if (sentTo == null)
            L.pick("Saisissez l'adresse e-mail de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe.",
                "Enter your account's email address: we'll send you a link to choose a new password.",
                "Introduce el correo de tu cuenta: te enviaremos un enlace para elegir una nueva contraseña.")
        else ""
    ) {
        val sent = sentTo
        if (sent == null) {
            FieldLabel(L.pick("Adresse e-mail", "Email address", "Correo electrónico"))
            InputField(email, { email = it }, L.pick("pilote@exemple.fr", "pilot@example.com", "piloto@ejemplo.es"), Icons.Outlined.MailOutline, KeyboardType.Email)
            Spacer(Modifier.height(20.dp))
            PrimaryButton(L.pick("ENVOYER LE LIEN", "SEND THE LINK", "ENVIAR EL ENLACE"), loading = busy) { send() }
        } else {
            InfoText(L.pick("Si un compte existe pour ", "If an account exists for ", "Si existe una cuenta para "), sent,
                L.pick(", un e-mail vient d'être envoyé. Ouvrez le lien qu'il contient pour choisir un nouveau mot de passe, puis connectez-vous.",
                    ", an email has just been sent. Open the link in it to choose a new password, then sign in.",
                    ", acabamos de enviar un correo. Abre el enlace que contiene para elegir una nueva contraseña y luego inicia sesión."))
            Spacer(Modifier.height(8.dp))
            Hint(L.pick("Pensez à regarder dans les courriers indésirables.", "Remember to check your spam folder.", "Revisa también la carpeta de spam."))
            Spacer(Modifier.height(20.dp))
            PrimaryButton(L.pick("RETOUR À LA CONNEXION", "BACK TO SIGN IN", "VOLVER A INICIAR SESIÓN"), onClick = onBack)
            Spacer(Modifier.height(10.dp))
            SecondaryButton(L.pick("Renvoyer l'e-mail", "Resend the email", "Reenviar el correo")) { if (!busy) send() }
        }
    }
}

// ---- Validation de l'e-mail -------------------------------------------------
@Composable
fun VerifyEmailScreen(
    account: Account,
    onVerified: (Account) -> Unit,
    onUpdate: (Account) -> Unit,
    onOtherAccount: () -> Unit,
) {
    val L = LocalLang.current
    val toast = LocalToast.current
    val scope = rememberCoroutineScope()
    var checking by remember { mutableStateOf(false) }
    var resending by remember { mutableStateOf(false) }

    SimpleScaffold(onOtherAccount, Icons.Outlined.MarkEmailUnread,
        L.pick("Validez votre e-mail", "Confirm your email", "Confirma tu correo"), ""
    ) {
        InfoText(L.pick("Nous avons envoyé un lien de validation à ", "We sent a confirmation link to ", "Hemos enviado un enlace de confirmación a "), account.email,
            L.pick(". Ouvrez-le pour activer votre compte, puis revenez ici.", ". Open it to activate your account, then come back here.", ". Ábrelo para activar tu cuenta y vuelve aquí."))
        Spacer(Modifier.height(8.dp))
        Hint(L.pick("Pensez à regarder dans les courriers indésirables.", "Remember to check your spam folder.", "Revisa también la carpeta de spam."))
        Spacer(Modifier.height(20.dp))
        PrimaryButton(L.pick("J'AI VALIDÉ MON E-MAIL", "I'VE CONFIRMED MY EMAIL", "YA HE CONFIRMADO MI CORREO"), loading = checking) {
            checking = true
            scope.launch {
                try {
                    val fresh = Auth.renew(account, L)
                    onUpdate(fresh)
                    if (fresh.verified) onVerified(fresh)
                    else toast(L.pick("E-mail pas encore validé", "Email not confirmed yet", "Correo aún no confirmado"))
                } catch (e: AuthException) {
                    toast(authMessage(e.code, L))
                } finally { checking = false }
            }
        }
        Spacer(Modifier.height(10.dp))
        SecondaryButton(L.pick("Renvoyer l'e-mail", "Resend the email", "Reenviar el correo")) {
            if (resending) return@SecondaryButton
            resending = true
            scope.launch {
                try {
                    val fresh = Auth.renew(account, L)
                    onUpdate(fresh)
                    if (fresh.verified) { onVerified(fresh); return@launch }
                    Auth.sendVerification(fresh.idToken, L)
                    toast(L.pick("E-mail renvoyé", "Email sent again", "Correo reenviado"))
                } catch (e: AuthException) {
                    toast(authMessage(e.code, L))
                } finally { resending = false }
            }
        }
        Spacer(Modifier.height(18.dp))
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
            Text(L.pick("Utiliser un autre compte", "Use another account", "Usar otra cuenta"), color = Accent, fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold, modifier = Modifier.noRippleClick(onOtherAccount))
        }
    }
}

// ---- Shared pieces ----------------------------------------------------------
@Composable
private fun SimpleScaffold(onBack: () -> Unit, icon: ImageVector, title: String, subtitle: String, content: @Composable ColumnScope.() -> Unit) {
    val L = LocalLang.current
    Column(Modifier.fillMaxSize().padding(horizontal = 20.dp)) {
        Row(Modifier.padding(top = 12.dp, bottom = 20.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, L.pick("Retour", "Back", "Atrás"), tint = TextPrimary,
                modifier = Modifier.size(22.dp).noRippleClick(onBack))
            Spacer(Modifier.width(10.dp))
            Brand()
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Box(
                Modifier.size(56.dp).clip(CircleShape).background(Accent.copy(alpha = 0.12f))
                    .border(1.dp, Accent.copy(alpha = 0.4f), CircleShape),
                contentAlignment = Alignment.Center
            ) { Icon(icon, null, tint = Accent, modifier = Modifier.size(28.dp)) }
            Spacer(Modifier.height(16.dp))
            Text(title, color = TextPrimary, fontSize = 24.sp, fontWeight = FontWeight.Bold)
            if (subtitle.isNotEmpty()) {
                Spacer(Modifier.height(6.dp))
                Text(subtitle, color = TextSecondary, fontSize = 13.sp, lineHeight = 18.sp)
            }
            Spacer(Modifier.height(20.dp))
            content()
            Spacer(Modifier.height(20.dp))
        }
    }
}

@Composable
private fun InfoText(before: String, email: String, after: String) {
    Box(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Surface)
            .border(1.dp, Line, RoundedCornerShape(12.dp)).padding(14.dp)
    ) {
        Text(buildAnnotatedString {
            append(before)
            withStyle(SpanStyle(color = TextPrimary, fontWeight = FontWeight.SemiBold)) { append(email) }
            append(after)
        }, color = TextSecondary, fontSize = 13.sp, lineHeight = 19.sp)
    }
}

@Composable
private fun Hint(text: String) = Text(text, color = TextMuted, fontSize = 12.sp)
