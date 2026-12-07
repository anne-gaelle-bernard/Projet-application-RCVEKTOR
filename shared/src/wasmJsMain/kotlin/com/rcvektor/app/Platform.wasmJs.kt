package com.rcvektor.app

import androidx.compose.runtime.Composable
import kotlinx.browser.localStorage
import kotlinx.browser.window

actual fun prefGet(key: String): String? = localStorage.getItem(key)

actual fun prefSet(key: String, value: String) {
    localStorage.setItem(key, value)
}

actual fun systemLanguage(): String = window.navigator.language.substringBefore("-")

@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) {
    // The browser keeps its own back button; screens have their own back arrows.
}
