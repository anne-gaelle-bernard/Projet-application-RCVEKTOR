package com.rcvektor.app

import androidx.compose.runtime.Composable

/** Small key/value store (SharedPreferences on Android, NSUserDefaults on iPhone). */
expect fun prefGet(key: String): String?
expect fun prefSet(key: String, value: String)

object Prefs {
    fun get(key: String): String? = prefGet(key)
    fun set(key: String, value: String) = prefSet(key, value)
}

/** Two-letter code of the phone's language, e.g. "fr". */
expect fun systemLanguage(): String

/** System back gesture/button (Android only; iPhone has none). */
@Composable
expect fun PlatformBackHandler(enabled: Boolean = true, onBack: () -> Unit)
