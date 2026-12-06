package com.rcvektor.app

import android.content.Context
import androidx.activity.compose.BackHandler
import androidx.compose.runtime.Composable
import java.util.Locale

private lateinit var appContext: Context

/** Call once from the Activity before showing [App]. */
fun initPlatform(context: Context) {
    appContext = context.applicationContext
}

private fun prefs() = appContext.getSharedPreferences("rcvektor", Context.MODE_PRIVATE)

actual fun prefGet(key: String): String? = prefs().getString(key, null)

actual fun prefSet(key: String, value: String) {
    prefs().edit().putString(key, value).apply()
}

actual fun systemLanguage(): String = Locale.getDefault().language

@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) = BackHandler(enabled, onBack)
