package com.rcvektor.app

import androidx.compose.runtime.Composable
import platform.Foundation.NSLocale
import platform.Foundation.NSUserDefaults
import platform.Foundation.currentLocale
import platform.Foundation.languageCode

actual fun prefGet(key: String): String? = NSUserDefaults.standardUserDefaults.stringForKey(key)

actual fun prefSet(key: String, value: String) {
    NSUserDefaults.standardUserDefaults.setObject(value, forKey = key)
}

actual fun systemLanguage(): String = NSLocale.currentLocale.languageCode

@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) {
    // iPhone has no system back button; screens have their own back arrows.
}
