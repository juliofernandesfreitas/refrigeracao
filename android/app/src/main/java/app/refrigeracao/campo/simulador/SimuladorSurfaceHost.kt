package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.ComponentCallbacks2
import android.content.pm.ApplicationInfo
import android.content.res.Configuration
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.util.TypedValue
import android.view.GestureDetector
import android.view.Gravity
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.getcapacitor.JSObject
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Locale

/**
 * Tela da PoC 2D (V0.1 - Parte 2): um SurfaceView opaco por cima da WebView, com botao de fechar,
 * medidas na propria tela e gestos tratados aqui (sem passar pelo JavaScript).
 *
 * Todos os metodos rodam na thread de interface.
 */
class SimuladorSurfaceHost(
    private val activity: ComponentActivity,
    private val listener: Listener
) : SurfaceHolder.Callback, ComponentCallbacks2 {

    interface Listener {
        fun onReady()
        fun onFallback(reason: String)
        fun onClosed()
        fun onMetrics(metrics: JSObject)
    }

    private var handle = 0L
    private var overlay: FrameLayout? = null
    private var hud: TextView? = null
    private var ready = false
    private val handler = Handler(Looper.getMainLooper())
    private val metricsBuffer: ByteBuffer = ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder())

    private val backCallback = object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() = close()
    }

    private val metricsTick = object : Runnable {
        override fun run() {
            if (handle == 0L) return
            publishMetrics()
            if (handle != 0L) handler.postDelayed(this, METRICS_PERIOD_MS)
        }
    }

    fun open(vertex: ByteArray, fragment: ByteArray): Boolean {
        val cache = activity.cacheDir.resolve("vk_pipeline_${appVersion()}.bin").absolutePath
        val debuggable = activity.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        handle = NativeVulkanBridge.nativePocCreate(vertex, fragment, cache, debuggable)
        if (handle == 0L) return false
        NativeVulkanBridge.nativePocSetResumed(handle, true)
        buildViews()
        activity.onBackPressedDispatcher.addCallback(activity, backCallback)
        activity.registerComponentCallbacks(this)
        handler.postDelayed(metricsTick, METRICS_PERIOD_MS)
        return true
    }

    fun close() {
        if (handle == 0L) return
        release()
        listener.onClosed()
    }

    fun setPaused(paused: Boolean) {
        if (handle != 0L) NativeVulkanBridge.nativePocSetPaused(handle, paused)
    }

    fun setResumed(resumed: Boolean) {
        if (handle != 0L) NativeVulkanBridge.nativePocSetResumed(handle, resumed)
    }

    private fun fail(reason: String) {
        Log.w(TAG, "PoC 2D encerrada, fica o Canvas 2D: $reason")
        release()
        listener.onFallback(reason)
        listener.onClosed()
    }

    private fun release() {
        handler.removeCallbacks(metricsTick)
        backCallback.remove()
        activity.unregisterComponentCallbacks(this)
        // Retirar a tela chama surfaceDestroyed, que solta a superficie antes de o motor ser destruido.
        overlay?.let { (it.parent as? ViewGroup)?.removeView(it) }
        overlay = null
        hud = null
        val old = handle
        handle = 0L
        if (old != 0L) NativeVulkanBridge.nativePocDestroy(old)
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun buildViews() {
        val root = FrameLayout(activity).apply {
            setBackgroundColor(Color.BLACK)
            isClickable = true
        }
        val surface = SurfaceView(activity).apply {
            holder.addCallback(this@SimuladorSurfaceHost)
            contentDescription = "Circuito sintético de teste desenhado em Vulkan"
        }
        attachGestures(surface)

        val controls = FrameLayout(activity)
        val label = TextView(activity).apply {
            setTextColor(Color.WHITE)
            setBackgroundColor(0x99000000.toInt())
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(dp(10), dp(6), dp(10), dp(6))
            text = "Teste PoC Vulkan · iniciando…"
        }
        val closeButton = Button(activity).apply {
            text = "Fechar"
            isAllCaps = false
            minHeight = dp(48)
            setOnClickListener { close() }
        }
        controls.addView(
            label,
            FrameLayout.LayoutParams(wrap(), wrap(), Gravity.TOP or Gravity.START).apply { setMargins(dp(8), dp(8), 0, 0) }
        )
        controls.addView(
            closeButton,
            FrameLayout.LayoutParams(wrap(), wrap(), Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply { bottomMargin = dp(16) }
        )
        root.addView(surface, FrameLayout.LayoutParams(match(), match()))
        root.addView(controls, FrameLayout.LayoutParams(match(), match()))

        // REV-04: controles fora da barra de status, da navegacao e do recorte da camera.
        ViewCompat.setOnApplyWindowInsetsListener(controls) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        activity.findViewById<ViewGroup>(android.R.id.content).addView(root, ViewGroup.LayoutParams(match(), match()))
        ViewCompat.requestApplyInsets(controls)
        overlay = root
        hud = label
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun attachGestures(surface: SurfaceView) {
        val scale = ScaleGestureDetector(activity, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScale(detector: ScaleGestureDetector): Boolean {
                if (handle != 0L) {
                    NativeVulkanBridge.nativePocZoom(handle, detector.scaleFactor, detector.focusX, detector.focusY)
                }
                return true
            }
        })
        scale.isQuickScaleEnabled = false
        val drag = GestureDetector(activity, object : GestureDetector.SimpleOnGestureListener() {
            override fun onDown(e: MotionEvent) = true
            override fun onScroll(e1: MotionEvent?, e2: MotionEvent, distanceX: Float, distanceY: Float): Boolean {
                if (handle != 0L && !scale.isInProgress) NativeVulkanBridge.nativePocPan(handle, -distanceX, -distanceY)
                return true
            }
        })
        surface.setOnTouchListener { _, event ->
            scale.onTouchEvent(event)
            drag.onTouchEvent(event)
            true
        }
    }

    override fun surfaceCreated(holder: SurfaceHolder) = Unit

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        if (handle == 0L) return
        if (!NativeVulkanBridge.nativePocSurfaceChanged(handle, holder.surface, width, height)) {
            val reason = NativeVulkanBridge.nativePocFailureReason(handle).ifEmpty { "surface_attach_failed" }
            // Fora do callback da superficie: retirar a tela aqui dentro seria reentrante.
            handler.post { if (handle != 0L) fail(reason) }
        } else if (!ready) {
            ready = true
            listener.onReady()
        }
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        if (handle != 0L) NativeVulkanBridge.nativePocSurfaceDestroyed(handle)
    }

    private fun publishMetrics() {
        NativeVulkanBridge.nativePocMetrics(handle, metricsBuffer)
        val values = metricsBuffer.asFloatBuffer()
        val state = values.get(7).toInt()
        if (state == STATE_FAILED) {
            fail(NativeVulkanBridge.nativePocFailureReason(handle).ifEmpty { "render_failed" })
            return
        }
        val fps = values.get(0)
        val p95 = values.get(1)
        val cpu = values.get(2)
        val width = values.get(3).toInt()
        val height = values.get(4).toInt()
        val rotation = values.get(5).toInt()
        hud?.text = String.format(
            Locale.forLanguageTag("pt-BR"),
            "Teste PoC Vulkan (dados sintéticos)\n%.0f FPS · p95 %.1f ms · CPU %.2f ms\n%d×%d · giro %d°",
            fps, p95, cpu, width, height, rotation
        )
        listener.onMetrics(
            JSObject()
                .put("fps", fps.toDouble())
                .put("frameP95Ms", p95.toDouble())
                .put("cpuMs", cpu.toDouble())
                .put("width", width)
                .put("height", height)
                .put("transformDegrees", rotation)
                .put("frameCount", values.get(6).toLong())
                .put("state", state)
        )
    }

    override fun onTrimMemory(level: Int) {
        if (handle != 0L) NativeVulkanBridge.nativePocTrimMemory(handle)
    }

    override fun onConfigurationChanged(newConfig: Configuration) = Unit

    @Deprecated("Deprecated in Java")
    override fun onLowMemory() {
        if (handle != 0L) NativeVulkanBridge.nativePocTrimMemory(handle)
    }

    private fun appVersion(): String = try {
        activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: "0"
    } catch (_: Exception) {
        "0"
    }.replace(Regex("[^A-Za-z0-9._-]"), "_")

    private fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()
    private fun match() = ViewGroup.LayoutParams.MATCH_PARENT
    private fun wrap() = ViewGroup.LayoutParams.WRAP_CONTENT

    private companion object {
        const val TAG = "RefrigeracaoVulkan"
        const val METRICS_PERIOD_MS = 1000L
        const val STATE_FAILED = 3
    }
}
