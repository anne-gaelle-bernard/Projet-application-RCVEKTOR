package com.rcvektor.app

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** App languages, in the order shown in the switcher. */
enum class Lang { FR, EN, ES;
    fun pick(fr: String, en: String, es: String) = when (this) { FR -> fr; EN -> en; ES -> es }
}

val LocalLang = staticCompositionLocalOf { Lang.FR }

private const val KEY_LANG = "lang"

/** Saved choice, else the phone's language when it is one we support, else French. */
fun loadLang(): Lang {
    val saved = Prefs.get(KEY_LANG)
    saved?.let { s -> Lang.entries.firstOrNull { it.name == s }?.let { return it } }
    return when (systemLanguage()) { "en" -> Lang.EN; "es" -> Lang.ES; else -> Lang.FR }
}

fun saveLang(lang: Lang) {
    Prefs.set(KEY_LANG, lang.name)
}

/** FR | EN | ES segmented switch. */
@Composable
fun LanguageSwitch(selected: Lang, onSelect: (Lang) -> Unit) {
    val shape = RoundedCornerShape(10.dp)
    Row(
        Modifier.clip(shape).background(Surface).border(1.dp, Line, shape).padding(3.dp),
        horizontalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        Lang.entries.forEach { l ->
            val on = l == selected
            Box(
                Modifier.size(width = 40.dp, height = 30.dp).clip(RoundedCornerShape(8.dp))
                    .background(
                        if (on) Brush.verticalGradient(listOf(AccentBright, Accent, AccentDeep))
                        else Brush.verticalGradient(listOf(Color.Transparent, Color.Transparent))
                    )
                    .noRippleClick { onSelect(l) },
                contentAlignment = Alignment.Center
            ) {
                Text(
                    l.name, fontSize = 12.sp,
                    color = if (on) OnAccent else TextSecondary,
                    fontWeight = if (on) FontWeight.Bold else FontWeight.Medium
                )
            }
        }
    }
}
