package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.ComponentCallbacks2
import android.content.pm.ApplicationInfo
import android.content.res.Configuration
import android.graphics.Color
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.MessageQueue
import android.os.ParcelFileDescriptor
import android.os.PowerManager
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
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.Lifecycle
import com.getcapacitor.JSObject
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * Tela nativa (PoC 2D ou simulador em Vulkan): um SurfaceView opaco por cima da WebView, com botao de fechar, medidas opcionais e gestos
 * tratados aqui (sem passar pelo JavaScript).
 *
 * O motor avisa quando o estado muda; nada aqui consulta o motor periodicamente, salvo com "Medidas" ligado.
 * Todos os metodos rodam na thread de interface, e nenhum espera a GPU alem do limite de nativePocSurfaceDestroyed.
 */
class SimuladorSurfaceHost(
    private val activity: ComponentActivity,
    private val listener: Listener,
    /** Cena do simulador (RSC1); nula na PoC de dados sinteticos. */
    private val scene: ByteArray? = null,
    private val title: String = POC_TITLE
) : SurfaceHolder.Callback, ComponentCallbacks2 {

    interface Listener {
        fun onReady()
        fun onRecovering()
        fun onRecovered()
        fun onFallback(reason: String)
        fun onClosed()
        fun onMetrics(metrics: JSObject)
    }

    private var handle = 0L
    private var overlay: FrameLayout? = null
    private var hud: TextView? = null
    private var ready = false
    private var attached = false
    private var recovering = false
    private var resumed = false
    private var diagnostics = false
    private var sentHz = 0f
    private var thermalStatus = 0
    private var events: ParcelFileDescriptor? = null
    private var thermalListener: PowerManager.OnThermalStatusChangedListener? = null
    private val handler = Handler(Looper.getMainLooper())
    private val metricsBuffer: ByteBuffer = ByteBuffer.allocateDirect(PocMetrics.BUFFER_BYTES).order(ByteOrder.nativeOrder())

    private val backCallback = object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() = close()
    }

    private val metricsTick = object : Runnable {
        override fun run() {
            if (handle == 0L) return
            publishMetrics()
            handler.postDelayed(this, METRICS_PERIOD_MS)
        }
    }

    /** Armado so ao abrir e ao recuperar: se a GPU nao responder, o app volta ao Canvas 2D sem esperar por ela. */
    private val watchdog = Runnable {
        if (handle != 0L) fail(if (recovering) "recovery_timeout" else "open_timeout")
    }

    fun open(vertex: ByteArray, fragment: ByteArray): Boolean {
        val name = if (scene == null) "vk_pipeline" else "vk_scene_pipeline"
        val cache = activity.cacheDir.resolve("${name}_${appVersion()}.bin").absolutePath
        val debuggable = activity.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        handle = NativeVulkanBridge.nativePocCreate(vertex, fragment, cache, debuggable, scene)
        if (handle == 0L) return false
        if (!listenToEngine()) {
            NativeVulkanBridge.nativePocDestroy(handle)
            handle = 0L
            return false
        }
        // O pedido de abrir chega depois, por outra thread: o app pode ja estar em segundo plano.
        setResumed(activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED))
        buildViews(debuggable)
        activity.onBackPressedDispatcher.addCallback(activity, backCallback)
        activity.registerComponentCallbacks(this)
        listenToThermal()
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
        this.resumed = resumed
        if (handle == 0L) return
        NativeVulkanBridge.nativePocSetResumed(handle, resumed)
        scheduleMetrics()
    }

    /** Liga as medidas (e a leitura de 1 em 1 s). Desligado, o motor nao mede nada. */
    fun setDiagnostics(enabled: Boolean) {
        if (handle == 0L) return
        diagnostics = enabled
        sentHz = displayHz()
        NativeVulkanBridge.nativePocSetDiagnostics(handle, enabled, sentHz)
        if (!enabled) hud?.text = title
        scheduleMetrics()
    }

    /** So na versao de depuracao. `false` = indisponivel. */
    fun simulateDeviceLost(): Boolean {
        if (handle == 0L) return false
        return try {
            NativeVulkanBridge.nativePocSimulateDeviceLost(handle)
            true
        } catch (_: UnsatisfiedLinkError) {
            false
        }
    }

    private fun scheduleMetrics() {
        handler.removeCallbacks(metricsTick)
        if (diagnostics && resumed) handler.postDelayed(metricsTick, METRICS_PERIOD_MS)
    }

    private fun listenToEngine(): Boolean {
        val fd = NativeVulkanBridge.nativePocEventFd(handle)
        if (fd < 0) return false
        val descriptor = ParcelFileDescriptor.adoptFd(fd)
        events = descriptor
        Looper.getMainLooper().queue.addOnFileDescriptorEventListener(
            descriptor.fileDescriptor,
            MessageQueue.OnFileDescriptorEventListener.EVENT_INPUT
        ) { _, _ ->
            if (handle == 0L) return@addOnFileDescriptorEventListener 0
            onEngineState(NativeVulkanBridge.nativePocTakeState(handle))
            if (handle != 0L) MessageQueue.OnFileDescriptorEventListener.EVENT_INPUT else 0
        }
        return true
    }

    private fun onEngineState(state: Int) {
        when (state) {
            STATE_RECOVERING -> {
                recovering = true
                handler.removeCallbacks(watchdog)
                // O aviso pode chegar depois de a tela sumir: ai nao ha o que vigiar.
                if (attached) handler.postDelayed(watchdog, WATCHDOG_MS)
                listener.onRecovering()
            }
            STATE_RUNNING, STATE_PAUSED -> {
                handler.removeCallbacks(watchdog)
                if (!ready) {
                    ready = true
                    listener.onReady()
                }
                if (recovering) {
                    recovering = false
                    listener.onRecovered()
                }
            }
            // Com tela, este pode ser um aviso antigo lido ja com a nova abertura em curso: o watchdog fica.
            STATE_IDLE -> if (!attached) handler.removeCallbacks(watchdog)
            STATE_FAILED -> fail(NativeVulkanBridge.nativePocFailureReason(handle).ifEmpty { "render_failed" })
        }
    }

    /** O Android avisa quando a pressao termica muda (e uma vez ao registrar); nao ha consulta periodica. */
    private fun listenToThermal() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        val created = PowerManager.OnThermalStatusChangedListener { status ->
            thermalStatus = status
            if (handle != 0L) NativeVulkanBridge.nativePocSetThermalStatus(handle, status)
        }
        activity.getSystemService(PowerManager::class.java)?.addThermalStatusListener(activity.mainExecutor, created)
        thermalListener = created
    }

    private fun stopListening() {
        events?.let {
            Looper.getMainLooper().queue.removeOnFileDescriptorEventListener(it.fileDescriptor)
            it.close()
        }
        events = null
        val thermal = thermalListener
        thermalListener = null
        if (thermal != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            activity.getSystemService(PowerManager::class.java)?.removeThermalStatusListener(thermal)
        }
    }

    @Suppress("DEPRECATION")
    private fun displayHz(): Float {
        val display = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) activity.display else null
        return (display ?: activity.windowManager.defaultDisplay).refreshRate
    }

    private fun fail(reason: String) {
        Log.w(TAG, "PoC 2D encerrada, fica o Canvas 2D: $reason")
        release()
        listener.onFallback(reason)
        listener.onClosed()
    }

    private fun release() {
        handler.removeCallbacks(metricsTick)
        handler.removeCallbacks(watchdog)
        stopListening()
        backCallback.remove()
        activity.unregisterComponentCallbacks(this)
        // Retirar a tela chama surfaceDestroyed. O motor termina em segundo plano, com a sua referencia da janela.
        overlay?.let { (it.parent as? ViewGroup)?.removeView(it) }
        overlay = null
        hud = null
        val old = handle
        handle = 0L
        if (old != 0L) NativeVulkanBridge.nativePocDestroy(old)
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun buildViews(debuggable: Boolean) {
        val root = FrameLayout(activity).apply {
            setBackgroundColor(Color.BLACK)
            isClickable = true
        }
        val surface = SurfaceView(activity).apply {
            holder.addCallback(this@SimuladorSurfaceHost)
            contentDescription =
                if (scene == null) "Circuito sintético de teste desenhado em Vulkan" else "$title. Circuito frigorífico."
        }
        attachGestures(surface)

        val controls = FrameLayout(activity)
        val label = TextView(activity).apply {
            setTextColor(Color.WHITE)
            setBackgroundColor(0x99000000.toInt())
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(dp(10), dp(6), dp(10), dp(6))
            text = title
        }
        val closeButton = Button(activity).apply {
            text = "Fechar"
            isAllCaps = false
            minHeight = dp(48)
            setOnClickListener { close() }
        }
        val measureButton = Button(activity).apply {
            text = "Medidas"
            isAllCaps = false
            minHeight = dp(48)
            setOnClickListener {
                setDiagnostics(!diagnostics)
                text = if (diagnostics) "Ocultar medidas" else "Medidas"
            }
        }
        val buttons = LinearLayout(activity).apply {
            addView(closeButton)
            addView(measureButton)
        }
        if (debuggable) {
            buttons.addView(Button(activity).apply {
                text = "Simular perda da GPU"
                isAllCaps = false
                minHeight = dp(48)
                setOnClickListener { simulateDeviceLost() }
            })
        }
        controls.addView(
            label,
            FrameLayout.LayoutParams(wrap(), wrap(), Gravity.TOP or Gravity.START).apply { setMargins(dp(8), dp(8), 0, 0) }
        )
        controls.addView(
            buttons,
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
            // Fora do callback da superficie: retirar a tela aqui dentro seria reentrante.
            handler.post { if (handle != 0L) fail("surface_attach_failed") }
        } else if (!attached) {
            attached = true
            handler.removeCallbacks(watchdog)
            handler.postDelayed(watchdog, WATCHDOG_MS)
        }
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        attached = false
        handler.removeCallbacks(watchdog)
        if (handle != 0L) NativeVulkanBridge.nativePocSurfaceDestroyed(handle)
    }

    private fun publishMetrics() {
        NativeVulkanBridge.nativePocMetrics(handle, metricsBuffer)
        val metrics = PocMetrics(metricsBuffer.asFloatBuffer())
        val hz = displayHz()
        if (hz != sentHz) {  // a tela trocou de taxa com as medidas ligadas: o atraso se calcula contra a nova
            sentHz = hz
            NativeVulkanBridge.nativePocSetDiagnostics(handle, true, hz)
        }
        hud?.text = "$title\n${metrics.hud(hz)}"
        val json = metrics.toJson(hz, thermalStatus)
        Log.i(TAG_METRICS, json.toString())  // lido pelo roteiro de medicao; so sai com "Medidas" ligado
        listener.onMetrics(json)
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

    companion object {
        const val POC_TITLE = "Teste PoC Vulkan (dados sintéticos)"

        private const val TAG = "RefrigeracaoVulkan"
        private const val METRICS_PERIOD_MS = 1000L
        private const val WATCHDOG_MS = 6000L
        private const val TAG_METRICS = "RefSimMedidas"

        // EngineState em engine.hpp.
        private const val STATE_IDLE = 0
        private const val STATE_RUNNING = 1
        private const val STATE_PAUSED = 2
        private const val STATE_FAILED = 3
        private const val STATE_RECOVERING = 4
    }
}
