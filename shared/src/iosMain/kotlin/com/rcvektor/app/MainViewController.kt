package com.rcvektor.app

import androidx.compose.ui.window.ComposeUIViewController
import platform.UIKit.UIViewController

/** Entry point used by the iPhone app (iosApp/iosApp/iOSApp.swift). */
fun MainViewController(): UIViewController = ComposeUIViewController { App() }
