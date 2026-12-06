package com.rcvektor.app

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

/** Shows a short message at the bottom of the screen (same look on Android and iPhone). */
val LocalToast = staticCompositionLocalOf<(String) -> Unit> { {} }

@Composable
fun ToastHost(content: @Composable () -> Unit) {
    var visible by remember { mutableStateOf(false) }
    var text by remember { mutableStateOf("") }
    var stamp by remember { mutableIntStateOf(0) }
    LaunchedEffect(stamp) {
        if (stamp > 0) { delay(2200); visible = false }
    }
    val show: (String) -> Unit = remember { { m -> text = m; visible = true; stamp++ } }

    CompositionLocalProvider(LocalToast provides show) {
        Box(Modifier.fillMaxSize()) {
            content()
            AnimatedVisibility(
                visible = visible,
                enter = fadeIn() + slideInVertically { it / 2 },
                exit = fadeOut(),
                modifier = Modifier.align(Alignment.BottomCenter).safeDrawingPadding()
                    .padding(start = 24.dp, end = 24.dp, bottom = 96.dp)
            ) {
                Text(
                    text, color = TextPrimary, fontSize = 13.sp, textAlign = TextAlign.Center,
                    modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(SurfaceHi)
                        .border(1.dp, Line, RoundedCornerShape(12.dp))
                        .padding(horizontal = 16.dp, vertical = 10.dp)
                )
            }
        }
    }
}
