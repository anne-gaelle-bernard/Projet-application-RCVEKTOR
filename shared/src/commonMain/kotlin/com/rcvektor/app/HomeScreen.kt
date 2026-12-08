package com.rcvektor.app

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import org.jetbrains.compose.resources.painterResource
import com.rcvektor.shared.resources.Res
import com.rcvektor.shared.resources.car
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.Login
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.NorthEast
import androidx.compose.material.icons.filled.SouthEast
import androidx.compose.material.icons.outlined.DirectionsCar
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.PhotoCamera
import androidx.compose.material.icons.outlined.SmartDisplay
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Positive = Color(0xFF34C77B)

enum class HomeTab(private val fr: String, private val en: String, private val es: String, val icon: ImageVector) {
    Accueil("Accueil", "Home", "Inicio", Icons.Outlined.Home),
    Garage("Garage", "Garage", "Garaje", Icons.Outlined.DirectionsCar),
    Courses("Courses", "Races", "Carreras", Icons.Outlined.Flag),
    Explorer("Explorer", "Explore", "Explorar", Icons.Outlined.Explore);
    fun label(l: Lang) = l.pick(fr, en, es)
}

// ---- Nav · 01 Accueil ------------------------------------------------------
@Composable
fun HomeScreen(onLang: (Lang) -> Unit, userName: String?, onLogin: () -> Unit, onLogout: () -> Unit) {
    val L = LocalLang.current
    var tab by rememberSaveable { mutableStateOf(HomeTab.Accueil) }
    PlatformBackHandler(enabled = tab != HomeTab.Accueil) { tab = HomeTab.Accueil }

    Column(Modifier.fillMaxSize()) {
        Row(
            Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Brand()
            Spacer(Modifier.weight(1f))
            LanguageSwitch(L, onLang)
            Spacer(Modifier.width(12.dp))
            Box(
                Modifier.size(34.dp).clip(CircleShape).background(Surface).border(1.dp, Line, CircleShape)
                    .clickable { if (userName != null) onLogout() else onLogin() },
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    if (userName != null) Icons.AutoMirrored.Outlined.Logout else Icons.AutoMirrored.Outlined.Login,
                    if (userName != null) L.pick("Se déconnecter", "Sign out", "Cerrar sesión") else L.pick("Se connecter", "Sign in", "Iniciar sesión"),
                    tint = TextSecondary, modifier = Modifier.size(18.dp)
                )
            }
        }
        Box(Modifier.weight(1f)) {
            when (tab) {
                HomeTab.Accueil -> HomeFeed(userName)
                else -> ComingSoon(tab)
            }
        }
        BottomNav(tab) { tab = it }
    }
}

@Composable
private fun HomeFeed(userName: String?) {
    val L = LocalLang.current
    val toast = LocalToast.current
    val soon: (String) -> Unit = { toast(L.pick("$it : bientôt disponible", "$it: coming soon", "$it: disponible pronto")) }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)
    ) {
        Spacer(Modifier.height(8.dp))
        if (!userName.isNullOrBlank()) {
            Text(L.pick("Bonjour, $userName", "Hello, $userName", "Hola, $userName"), color = Accent, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(2.dp))
        }
        Text(L.pick("Chaque tour compte.", "Every lap counts.", "Cada vuelta cuenta."), color = TextPrimary, fontSize = 28.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(4.dp))
        Text(L.pick("La technologie au service de votre passion RC", "Technology serving your RC passion", "La tecnología al servicio de tu pasión RC"), color = TextSecondary, fontSize = 13.sp)
        Spacer(Modifier.height(18.dp))

        // Découvrir
        HomeCard {
            Overline(L.pick("DÉCOUVRIR RCVEKTOR", "DISCOVER RCVEKTOR", "DESCUBRE RCVEKTOR"))
            Spacer(Modifier.height(8.dp))
            Text(
                L.pick("La passion RC, de la piste à l'atelier.", "RC passion, from the track to the workshop.", "La pasión RC, de la pista al taller."),
                color = TextPrimary, fontSize = 21.sp, fontWeight = FontWeight.Bold, lineHeight = 26.sp
            )
            Spacer(Modifier.height(8.dp))
            Text(
                L.pick("Pneus, accessoires, gamme OPTIMA et ressources techniques : retrouvez l'univers RCVEKTOR au même endroit.", "Tyres, accessories, the OPTIMA range and technical resources: the whole RCVEKTOR world in one place.", "Neumáticos, accesorios, gama OPTIMA y recursos técnicos: todo el universo RCVEKTOR en un solo lugar."),
                color = TextSecondary, fontSize = 13.sp, lineHeight = 18.sp
            )
            Spacer(Modifier.height(14.dp))
            AccentPill(L.pick("Explorer toutes les rubriques", "Explore all sections", "Explorar todas las secciones"), Icons.AutoMirrored.Filled.ArrowForward) { soon(L.pick("Rubriques", "Sections", "Secciones")) }
        }

        // Mon garage
        HomeCard {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Overline(L.pick("MON GARAGE", "MY GARAGE", "MI GARAJE"))
                Spacer(Modifier.weight(1f))
                LinkText(L.pick("V8 électrique", "Electric V8", "V8 eléctrico"), Icons.Filled.NorthEast) { soon(L.pick("Garage", "Garage", "Garaje")) }
            }
            Spacer(Modifier.height(4.dp))
            Text("RC8B4e", color = TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
            Spacer(Modifier.height(10.dp))
            CarPhoto()
        }

        // Performances
        HomeCard {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(L.pick("Vos performances", "Your performance", "Tu rendimiento"), color = TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                Text(L.pick("22 nov.", "Nov 22", "22 nov."), color = TextMuted, fontSize = 12.sp)
            }
            Spacer(Modifier.height(12.dp))
            Row {
                Stat(L.pick("Meilleur tour", "Best lap", "Mejor vuelta"), L.pick("32,48 s", "32.48 s", "32,48 s"), L.pick("−0,62 s", "−0.62 s", "−0,62 s"), up = false, good = true, Modifier.weight(1f))
                Stat(L.pick("Régularité", "Consistency", "Regularidad"), L.pick("96,2 %", "96.2 %", "96,2 %"), L.pick("+0,8 %", "+0.8 %", "+0,8 %"), up = true, good = true, Modifier.weight(1f))
                Stat(L.pick("Indice pilote", "Driver rating", "Índice piloto"), L.pick("1 248", "1,248", "1248"), "+12 pts", up = true, good = true, Modifier.weight(1f))
            }
            Spacer(Modifier.height(10.dp))
            Sparkline(
                listOf(34.1f, 33.6f, 33.9f, 33.2f, 33.5f, 32.9f, 33.3f, 32.8f, 33.1f, 32.6f, 32.9f, 32.48f),
                Modifier.fillMaxWidth().height(56.dp)
            )
            Spacer(Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(L.pick("Saint-Priest · 24 tours", "Saint-Priest · 24 laps", "Saint-Priest · 24 vueltas"), color = TextMuted, fontSize = 11.sp)
                Spacer(Modifier.weight(1f))
                LinkText(L.pick("Analyse", "Analysis", "Análisis"), Icons.Filled.NorthEast) { soon(L.pick("Analyse", "Analysis", "Análisis")) }
            }
        }

        // Prochaine course
        HomeCard(accentEdge = true) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Overline(L.pick("PROCHAINE COURSE", "NEXT RACE", "PRÓXIMA CARRERA"))
                Spacer(Modifier.weight(1f))
                Text(L.pick("J – 12", "D – 12", "D – 12"), color = Accent, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(6.dp))
            Text(L.pick("Grand Prix de Lyon", "Lyon Grand Prix", "Gran Premio de Lyon"), color = TextPrimary, fontSize = 19.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(4.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(L.pick("06 déc. · Série 3 · 09:30", "Dec 06 · Heat 3 · 09:30", "06 dic. · Serie 3 · 09:30"), color = TextSecondary, fontSize = 12.sp)
                Spacer(Modifier.weight(1f))
                LinkText(L.pick("Planning", "Schedule", "Horario"), Icons.Filled.NorthEast) { soon(L.pick("Planning", "Schedule", "Horario")) }
            }
        }

        Spacer(Modifier.height(4.dp))
        IconPrimaryButton(L.pick("Nouvelle session", "New session", "Nueva sesión"), Icons.Filled.Add) { soon(L.pick("Nouvelle session", "New session", "Nueva sesión")) }
        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SmallButton(L.pick("Comparer les pilotes", "Compare drivers", "Comparar pilotos"), null, Modifier.weight(1f)) { soon(L.pick("Comparer les pilotes", "Compare drivers", "Comparar pilotos")) }
            SmallButton(L.pick("Export CSV", "Export CSV", "Exportar CSV"), Icons.Filled.Download, Modifier.weight(1f)) { soon(L.pick("Export CSV", "Export CSV", "Exportar CSV")) }
        }
        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SmallButton("Instagram", Icons.Outlined.PhotoCamera, Modifier.weight(1f), leading = true) { soon("Instagram") }
            SmallButton("YouTube", Icons.Outlined.SmartDisplay, Modifier.weight(1f), leading = true) { soon("YouTube") }
        }
        Spacer(Modifier.height(20.dp))
    }
}

// ---- Building blocks -------------------------------------------------------
/** Studio photo of the car, with its edges faded into the card background. */
@Composable
private fun CarPhoto() {
    Image(
        painterResource(Res.drawable.car), "Buggy RC8B4e",
        contentScale = ContentScale.Crop,
        modifier = Modifier.fillMaxWidth().aspectRatio(552f / 241f)
            .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
            .drawWithContent {
                drawContent()
                drawRect(Brush.horizontalGradient(0f to Color.Transparent, 0.12f to Color.Black, 0.88f to Color.Black, 1f to Color.Transparent), blendMode = BlendMode.DstIn)
                drawRect(Brush.verticalGradient(0f to Color.Transparent, 0.15f to Color.Black, 0.8f to Color.Black, 1f to Color.Transparent), blendMode = BlendMode.DstIn)
            }
    )
}

@Composable
private fun HomeCard(accentEdge: Boolean = false, content: @Composable ColumnScope.() -> Unit) {
    val shape = RoundedCornerShape(16.dp)
    Column(
        Modifier
            .fillMaxWidth()
            .padding(bottom = 12.dp)
            .clip(shape)
            .background(Surface)
            .border(1.dp, if (accentEdge) Accent.copy(alpha = 0.45f) else Line, shape)
            .padding(16.dp),
        content = content
    )
}

@Composable
private fun Overline(text: String) {
    Text(text, color = Accent, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.8.sp)
}

@Composable
private fun LinkText(text: String, icon: ImageVector, onClick: () -> Unit) {
    Row(Modifier.noRippleClick(onClick), verticalAlignment = Alignment.CenterVertically) {
        Text(text, color = TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.width(3.dp))
        Icon(icon, null, tint = Accent, modifier = Modifier.size(13.dp))
    }
}

@Composable
private fun AccentPill(text: String, icon: ImageVector, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(42.dp).clip(RoundedCornerShape(10.dp))
            .background(Brush.verticalGradient(listOf(AccentBright, Accent, AccentDeep)))
            .clickable(onClick = onClick),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center
    ) {
        Text(text, color = OnAccent, fontSize = 13.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.width(6.dp))
        Icon(icon, null, tint = OnAccent, modifier = Modifier.size(16.dp))
    }
}

@Composable
private fun IconPrimaryButton(text: String, icon: ImageVector, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(50.dp).clip(RoundedCornerShape(12.dp))
            .background(Brush.verticalGradient(listOf(AccentBright, Accent, AccentDeep)))
            .border(1.dp, AccentBright.copy(alpha = 0.6f), RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center
    ) {
        Icon(icon, null, tint = OnAccent, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(6.dp))
        Text(text, color = OnAccent, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold)
    }
}

@Composable
private fun SmallButton(
    text: String, icon: ImageVector?, modifier: Modifier, leading: Boolean = false, onClick: () -> Unit
) {
    Row(
        modifier.height(44.dp).clip(RoundedCornerShape(10.dp)).background(Surface)
            .border(1.dp, Line, RoundedCornerShape(10.dp)).clickable(onClick = onClick)
            .padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center
    ) {
        if (icon != null && leading) {
            Icon(icon, null, tint = TextPrimary, modifier = Modifier.size(17.dp)); Spacer(Modifier.width(7.dp))
        }
        Text(text, color = TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold,
            maxLines = 1, overflow = TextOverflow.Ellipsis)
        if (icon != null && !leading) {
            Spacer(Modifier.width(6.dp)); Icon(icon, null, tint = TextSecondary, modifier = Modifier.size(15.dp))
        }
    }
}

@Composable
private fun Stat(label: String, value: String, delta: String, up: Boolean, good: Boolean, modifier: Modifier) {
    Column(modifier) {
        Text(label, color = TextMuted, fontSize = 11.sp)
        Spacer(Modifier.height(2.dp))
        Text(value, color = TextPrimary, fontSize = 19.sp, fontWeight = FontWeight.Bold)
        Row(verticalAlignment = Alignment.CenterVertically) {
            val c = if (good) Positive else Accent
            Icon(if (up) Icons.Filled.NorthEast else Icons.Filled.SouthEast, null, tint = c, modifier = Modifier.size(11.dp))
            Spacer(Modifier.width(2.dp))
            Text(delta, color = c, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

/** Lap-time trend: lower is better, so the line rises as times improve. */
@Composable
private fun Sparkline(values: List<Float>, modifier: Modifier) {
    Canvas(modifier) {
        val min = values.min(); val max = values.max()
        val stepX = size.width / (values.size - 1)
        fun pt(i: Int) = Offset(i * stepX, size.height * ((values[i] - min) / (max - min)) * 0.85f + size.height * 0.05f)
        val line = Path().apply { moveTo(pt(0).x, pt(0).y); for (i in 1 until values.size) lineTo(pt(i).x, pt(i).y) }
        val fill = Path().apply { addPath(line); lineTo(size.width, size.height); lineTo(0f, size.height); close() }
        drawPath(fill, Brush.verticalGradient(listOf(Accent.copy(alpha = 0.35f), Color.Transparent)))
        drawPath(line, Accent, style = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        val last = pt(values.size - 1)
        drawCircle(Color.White, 4.dp.toPx(), last)
        drawCircle(Accent, 2.5.dp.toPx(), last)
    }
}

@Composable
private fun BottomNav(selected: HomeTab, onSelect: (HomeTab) -> Unit) {
    val L = LocalLang.current
    Column {
        Box(Modifier.fillMaxWidth().height(1.dp).background(Line))
        Row(
            Modifier.fillMaxWidth().background(Bg).padding(horizontal = 8.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceAround
        ) {
            HomeTab.entries.forEach { t ->
                val on = t == selected
                Column(
                    Modifier.weight(1f).noRippleClick { onSelect(t) },
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Box(
                        Modifier.size(width = 52.dp, height = 30.dp).clip(RoundedCornerShape(15.dp))
                            .background(if (on) Accent.copy(alpha = 0.18f) else Color.Transparent),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(t.icon, t.label(L), tint = if (on) Accent else TextSecondary, modifier = Modifier.size(21.dp))
                    }
                    Spacer(Modifier.height(3.dp))
                    Text(
                        t.label(L), fontSize = 11.sp,
                        color = if (on) TextPrimary else TextSecondary,
                        fontWeight = if (on) FontWeight.SemiBold else FontWeight.Normal
                    )
                }
            }
        }
    }
}

@Composable
private fun ComingSoon(tab: HomeTab) {
    val L = LocalLang.current
    Column(
        Modifier.fillMaxSize().padding(32.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Box(
            Modifier.size(64.dp).clip(CircleShape).background(Surface).border(1.dp, Line, CircleShape),
            contentAlignment = Alignment.Center
        ) { Icon(tab.icon, null, tint = Accent, modifier = Modifier.size(28.dp)) }
        Spacer(Modifier.height(14.dp))
        Text(tab.label(L), color = TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(4.dp))
        Text(L.pick("Cette rubrique arrive bientôt.", "This section is coming soon.", "Esta sección llegará pronto."), color = TextSecondary, fontSize = 13.sp)
    }
}
