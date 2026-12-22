package ar.vale.projectorlauncher.media

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import android.media.MediaPlayer
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.ImageView
import android.widget.TextView
import android.widget.VideoView
import ar.vale.projectorlauncher.FileKind
import ar.vale.projectorlauncher.R
import ar.vale.projectorlauncher.juntada.JuntadaHub
import ar.vale.projectorlauncher.store.StoreActivity
import ar.vale.projectorlauncher.ui.GdActivity
import ar.vale.projectorlauncher.ui.LineProgress
import ar.vale.projectorlauncher.ui.Motion
import ar.vale.projectorlauncher.ui.Notice
import ar.vale.projectorlauncher.ui.Screen
import ar.vale.projectorlauncher.ui.Sheet
import java.io.File
import java.lang.ref.WeakReference
import java.util.concurrent.Executors

/**
 * Reproductor: video, música, fotos y PDF con el mismo control.
 *
 * Las flechas hacen lo mismo en todos: izquierda y derecha mueven (10 segundos, o una foto, o una
 * página), arriba y abajo cambian de archivo, OK pausa o arranca el pase automático.
 *
 * También es el escenario de la fila de presentaciones ([EXTRA_STAGE]): muestra el archivo de quien
 * presenta, y cerrarlo con Atrás o Inicio le termina el turno.
 */
class PlayerActivity : GdActivity() {

    private lateinit var video: VideoView
    private lateinit var imageBack: ImageView
    private lateinit var imageFront: ImageView
    private lateinit var subtitle: TextView
    private lateinit var hud: View
    private lateinit var hudTitle: TextView
    private lateinit var hudTime: TextView
    private lateinit var hudLine: LineProgress
    private lateinit var hudHint: TextView
    private lateinit var pageMark: TextView
    private lateinit var resume: ResumeStore

    private val main = Handler(Looper.getMainLooper())
    private var kind = FileKind.VIDEO
    private var playlist: List<File> = emptyList()
    private var index = 0
    private var cues: List<Srt.Cue> = emptyList()
    private var shownCue: Srt.Cue? = null
    private var prepared = false
    private var resumeAt = 0L
    private var wasPlaying = true
    private var firstFrame = FirstFrame()
    /** Adónde se retoma, hasta que haya cuadro: `currentPosition` todavía dice otra cosa. */
    private var startAt: Long? = null
    private var pendingNotice: String? = null
    /** Al retomar, el primer cuadro que dibuja el sistema es el de antes de la búsqueda: hay que esperarla. */
    private var startSeeking = false
    private var rendered = false
    private var pendingSeek: Long? = null
    private var player: MediaPlayer? = null
    private var failed = false

    /** True si el archivo no se pudo reproducir: lo que queda delante es el aviso, no la presentación. */
    val unplayable: Boolean get() = failed
    private var slideshow = false
    /** El PDF abierto. Lo usa solo [decoder]: PdfRenderer no admite dos hilos a la vez. */
    private var pdf: PdfRenderer? = null
    private var pdfFd: ParcelFileDescriptor? = null
    /** La página siguiente, ya dibujada: es la que se pide casi siempre. También es de [decoder]. */
    private var ready: Pair<Int, Bitmap>? = null
    private var pdfPages = 0
    private var pdfPage = 0
    private var shownPage = -1
    @Volatile private var imageJob = 0

    /** La presentación de la fila que se está mostrando, o cero si es un archivo cualquiera. */
    var stageId = 0
        private set

    private val presenting: Boolean get() = stageId != 0

    /** La cerró la fila, que ya sabe que terminó: no hace falta avisarle. */
    private var leaving = false

    /**
     * Todo lo que lee o decodifica un archivo: en un pendrive lento, hacerlo en el hilo de la pantalla
     * la deja dura. De a uno: mantener apretada una flecha no puede juntar varias fotos en memoria.
     */
    private val decoder = Executors.newSingleThreadExecutor()

    private val hideHud = Runnable { setHud(false) }
    private val hideMark = Runnable { pageMark.visibility = View.GONE }
    private val giveUpWaiting = Runnable { stopWaiting { gaveUp() } }
    private val frameShown = Runnable { stopWaiting { arrived() } }
    private val tick = object : Runnable {
        override fun run() {
            if (prepared) {
                val position = pendingSeek ?: positionNow()
                // Cada texto que se cambia vuelve a medir la pantalla: con la barra escondida o el mismo
                // subtítulo, eso era cinco veces por segundo encima de la película, para nada.
                if (hud.visibility == View.VISIBLE) showTime(position)
                val cue = firstFrame.cue(cues, position)
                if (cue !== shownCue) {
                    shownCue = cue
                    subtitle.text = cue?.text
                    subtitle.visibility = if (cue == null) View.GONE else View.VISIBLE
                }
            }
            main.postDelayed(this, TICK_MS)
        }
    }
    private val applySeek = Runnable {
        pendingSeek?.let(::seekExact)
        pendingSeek = null
    }
    private val nextSlide = Runnable {
        if (slideshow) {
            step(1)
            scheduleSlide()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_player)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        video = findViewById(R.id.video)
        imageBack = findViewById(R.id.image_back)
        imageFront = findViewById(R.id.image_front)
        subtitle = findViewById(R.id.subtitle)
        hud = findViewById(R.id.hud)
        hudTitle = findViewById(R.id.hud_title)
        hudTime = findViewById(R.id.hud_time)
        hudLine = findViewById(R.id.hud_line)
        hudHint = findViewById(R.id.hud_hint)
        pageMark = findViewById(R.id.page_mark)
        resume = ResumeStore(this)

        val path = intent.getStringExtra(EXTRA_PATH)
        if (path == null) {
            finish()
            return
        }
        val file = File(path)
        stageId = intent.getIntExtra(EXTRA_STAGE, 0)
        if (stageId != 0) staged = WeakReference(this)
        kind = runCatching { FileKind.valueOf(intent.getStringExtra(EXTRA_KIND).orEmpty()) }.getOrDefault(FileKind.VIDEO)
        playlist = Storage.siblings(file, kind).ifEmpty { listOf(file) }
        // Recrear la pantalla (el tema cambia solo a la noche) no vuelve al primer archivo.
        index = savedInstanceState?.getInt(STATE_INDEX, -1)?.takeIf { it in playlist.indices }
            ?: playlist.indexOf(file).coerceAtLeast(0)
        pdfPage = savedInstanceState?.getInt(STATE_PAGE) ?: 0
        // La ayuda de teclas es para el control de la pared: quien presenta maneja desde su celular.
        if (presenting) hudHint.visibility = View.GONE
        slideshow = savedInstanceState?.getBoolean(STATE_SLIDES) ?: false
        openCurrent()
        if (PlayerRules.hudOnOpen(kind, presenting)) setHud(true)
        scheduleSlide()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putInt(STATE_INDEX, index)
        outState.putInt(STATE_PAGE, pdfPage)
        outState.putBoolean(STATE_SLIDES, slideshow)
    }

    private val current: File get() = playlist[index]

    private fun openCurrent() {
        // En escena la barra dice qué se presenta, no cómo se llama el archivo que llegó del celular.
        hudTitle.text = intent.getStringExtra(EXTRA_TITLE) ?: current.nameWithoutExtension
        when (kind) {
            FileKind.IMAGE -> showImage()
            FileKind.PDF -> showPdf()
            else -> playMedia()
        }
    }

    // --- Video y música ---

    private fun playMedia() {
        prepared = false
        video.visibility = View.VISIBLE
        // VideoView pide el foco al crearse, y la cinta se apoya en lo que tiene foco: taparía la película.
        video.isFocusable = false
        video.isFocusableInTouchMode = false
        val audio = kind == FileKind.AUDIO
        startWaiting()
        // La música no dibuja cuadros: no hay nada que esperar.
        if (audio) stopWaiting { arrived() }
        findViewById<View>(R.id.audio_panel).visibility = if (audio) View.VISIBLE else View.GONE
        if (audio) bindAudio()
        hudHint.setText(R.string.player_hint_media)
        cues = emptyList()
        if (!audio) loadSubtitles()
        // Una presentación arranca siempre desde el principio.
        resumeAt = if (audio || stageId != 0) 0L else resume.position(current.absolutePath)
        video.setOnPreparedListener(::onPrepared)
        video.setOnCompletionListener {
            // En escena el video no cierra la pantalla al terminar: quien presenta sigue hablando.
            if (stageId != 0) {
                setHud(true)
                return@setOnCompletionListener
            }
            resume.forget(current.absolutePath)
            if (index < playlist.lastIndex) step(1) else closeScreen()
        }
        video.setOnInfoListener { _, what, _ ->
            if (what == MediaPlayer.MEDIA_INFO_VIDEO_RENDERING_START) {
                rendered = true
                tryArrive()
            }
            false
        }
        video.setOnErrorListener { _, _, _ ->
            pendingNotice = null
            stopWaiting { failed() }
            onCannotPlay()
            true
        }
        video.setVideoPath(current.absolutePath)
    }

    /** El nombre del archivo ya, y los datos que trae adentro en cuanto se lean. */
    private fun bindAudio() {
        val file = current
        val titleView = findViewById<TextView>(R.id.audio_title)
        val artistView = findViewById<TextView>(R.id.audio_artist)
        titleView.text = file.nameWithoutExtension
        artistView.text = null
        decoder.execute {
            val meta = MediaMetadataRetriever()
            var title: String? = null
            var artist: String? = null
            runCatching {
                meta.setDataSource(file.absolutePath)
                title = meta.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE)
                artist = meta.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST)
            }
            runCatching { meta.release() }
            runOnUiThread {
                if (isDestroyed || file != current) return@runOnUiThread
                title?.takeIf { it.isNotBlank() }?.let { titleView.text = it }
                artistView.text = artist
            }
        }
    }

    private fun loadSubtitles() {
        val file = current
        decoder.execute {
            val found = Srt.findFor(file) ?: return@execute
            val parsed = runCatching { Srt.parse(Srt.decode(found.readBytes())) }.getOrDefault(emptyList())
            runOnUiThread { if (!isDestroyed && file == current) cues = parsed }
        }
    }

    private fun onPrepared(player: MediaPlayer) {
        prepared = true
        this.player = player
        // Se volvió a preparar (la pantalla se recreó): vuelve a haber un negro que cubrir.
        if (!firstFrame.waiting && kind == FileKind.VIDEO) startWaiting()
        if (resumeAt > 0) {
            startSeeking = firstFrame.waiting
            player.setOnSeekCompleteListener {
                startSeeking = false
                tryArrive()
            }
            seekExact(resumeAt)
            val text = getString(R.string.player_resumed, Time.clock(resumeAt))
            if (firstFrame.waiting) {
                startAt = resumeAt
                // El aviso espera al primer cuadro: si no, corre su tiempo detrás de la cinta.
                pendingNotice = text
            } else {
                notice(text)
            }
            resumeAt = 0
        }
        if (wasPlaying) video.start()
        if (PlayerRules.hudOnStart(presenting)) setHud(true)
    }

    /** Hay cuadro dibujado y la búsqueda terminó: se deja pasar un instante para que quede en pantalla. */
    private fun tryArrive() {
        if (!rendered || startSeeking) return
        main.removeCallbacks(frameShown)
        main.postDelayed(frameShown, SETTLE_MS)
    }

    private fun startWaiting() {
        firstFrame = FirstFrame()
        startSeeking = false
        rendered = false
        main.removeCallbacks(giveUpWaiting)
        main.postDelayed(giveUpWaiting, FIRST_FRAME_MS)
    }

    /**
     * Termina la espera del primer cuadro (llegó, falló o pasó el tope): recién ahí se destapa la
     * cinta, se muestran los subtítulos y sale el aviso de «Seguimos desde».
     */
    private fun stopWaiting(end: FirstFrame.() -> Unit) {
        main.removeCallbacks(giveUpWaiting)
        main.removeCallbacks(frameShown)
        val was = firstFrame.waiting
        firstFrame.end()
        startAt = null
        pendingNotice?.let { notice(it) }
        pendingNotice = null
        if (was) tape.uncover()
    }

    /** Se llama desde `setContentView`, antes de que `kind` esté leído: por eso mira el pedido. */
    override fun holdsCover(): Boolean =
        intent.getStringExtra(EXTRA_KIND) == FileKind.VIDEO.name && firstFrame.waiting

    private fun positionNow(): Long = startAt ?: video.currentPosition.toLong()

    /** Los avisos suben por encima de la barra cuando se ve: ahí abajo está su línea de ayuda. */
    private fun notice(text: String, style: Notice.Kind = Notice.Kind.INFO) {
        Notice.show(this, text, style, if (hud.visibility == View.VISIBLE) hudHeight() else 0)
    }

    /** Vale también antes del primer layout, cuando `hud.height` todavía es cero. */
    private fun hudHeight(): Int {
        if (hud.height > 0) return hud.height
        hud.measure(
            View.MeasureSpec.makeMeasureSpec(Screen.realSize(this).x, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
        )
        return hud.measuredHeight
    }

    /** Un formato que el sistema no decodifica: en estos equipos pasa con varios MKV y audios. */
    private fun onCannotPlay() {
        val options = ArrayList<Sheet.Option>()
        val view = Intent(Intent.ACTION_VIEW)
            .setDataAndType(MediaProvider.uriFor(this, current), MediaProvider.mimeOf(current))
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        val others = packageManager.queryIntentActivities(view, 0).filter { it.activityInfo.packageName != packageName }
        others.take(MAX_PLAYERS).forEach { info ->
            val intent = Intent(view).setClassName(info.activityInfo.packageName, info.activityInfo.name)
            val label = info.loadLabel(packageManager)
            options.add(Sheet.Option(getString(R.string.player_open_with, label), R.drawable.ic_play) {
                openExternal(intent, label)
            })
        }
        options.add(Sheet.Option(getString(R.string.player_get_player), R.drawable.ic_store) {
            openScreen(Intent(this, StoreActivity::class.java), getString(R.string.word_tienda))
        })
        options.add(Sheet.Option(getString(R.string.back), R.drawable.ic_back) { closeScreen() })
        // Sin nada que reproducir, esta pantalla no tiene qué mostrar: cerrar el panel es irse.
        failed = true
        Sheet.show(this, getString(R.string.player_error), options, getString(R.string.player_error_body))
            .onClosed = { rootFrame.post { closeScreen() } }
    }

    private fun showTime(position: Long) {
        val total = video.duration.toLong().coerceAtLeast(1L)
        hudTime.text = "${Time.clock(position)} / ${Time.clock(total)}"
        hudLine.value = position.toFloat() / total
    }

    /**
     * Busca el cuadro pedido. Sin esto cae en el keyframe anterior, y en un archivo con keyframes
     * separados «+10 s» puede terminar retrocediendo.
     */
    private fun seekExact(positionMs: Long) {
        val exact = player?.let { runCatching { it.seekTo(positionMs, MediaPlayer.SEEK_CLOSEST) }.isSuccess } ?: false
        if (!exact) video.seekTo(positionMs.toInt())
    }

    private fun seekBy(deltaMs: Long) {
        if (!prepared) return
        val base = pendingSeek ?: positionNow()
        val target = (base + deltaMs).coerceIn(0L, video.duration.toLong())
        pendingSeek = target
        showTime(target)
        main.removeCallbacks(applySeek)
        main.postDelayed(applySeek, SEEK_DELAY_MS)
        setHud(true)
    }

    private fun togglePlay() {
        if (video.isPlaying) video.pause() else video.start()
        setHud(true)
    }

    // --- Fotos ---

    private fun showImage() {
        hudHint.setText(R.string.player_hint_image)
        hudTime.text = "${index + 1} / ${playlist.size}"
        hudLine.value = (index + 1f) / playlist.size
        val job = ++imageJob
        val file = current
        val screen = Screen.realSize(this)
        decoder.execute {
            if (job != imageJob) return@execute
            val bitmap = runCatching { decode(file, screen.x, screen.y) }.getOrNull()
            runOnUiThread {
                if (isDestroyed || job != imageJob) return@runOnUiThread
                if (bitmap == null) notice(getString(R.string.player_error), Notice.Kind.ERROR)
                else crossfade(bitmap)
            }
        }
    }

    private fun decode(file: File, maxW: Int, maxH: Int): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.absolutePath, bounds)
        var sample = 1
        while (bounds.outWidth / sample > maxW * 2 || bounds.outHeight / sample > maxH * 2) sample *= 2
        val bitmap = BitmapFactory.decodeFile(file.absolutePath, BitmapFactory.Options().apply { inSampleSize = sample })
            ?: return null
        val degrees = when (runCatching { ExifInterface(file.absolutePath).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1) }.getOrDefault(1)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90f
            ExifInterface.ORIENTATION_ROTATE_180 -> 180f
            ExifInterface.ORIENTATION_ROTATE_270 -> 270f
            else -> 0f
        }
        // Lo que queda en memoria nunca es más grande que la pantalla: con 1 GB, importa.
        val sideways = degrees == 90f || degrees == 270f
        val width = if (sideways) bitmap.height else bitmap.width
        val height = if (sideways) bitmap.width else bitmap.height
        val scale = minOf(1f, maxW.toFloat() / width, maxH.toFloat() / height)
        if (degrees == 0f && scale == 1f) return bitmap
        val matrix = Matrix().apply {
            postRotate(degrees)
            postScale(scale, scale)
        }
        val fitted = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        if (fitted !== bitmap) bitmap.recycle()
        return fitted
    }

    /**
     * La nueva entra sobre la anterior, y la anterior se va del todo: si quedara atrás, se vería a los
     * costados de una foto vertical y ocuparía memoria sin que nadie la mire.
     */
    private fun crossfade(bitmap: Bitmap) {
        val before = imageFront.drawable
        imageFront.animate().cancel()
        imageBack.animate().cancel()
        imageFront.setImageBitmap(bitmap)
        imageFront.visibility = View.VISIBLE
        if (!Motion.full || before == null) {
            imageFront.alpha = 1f
            clearBack()
            return
        }
        imageBack.setImageDrawable(before)
        imageBack.alpha = 1f
        imageBack.visibility = View.VISIBLE
        imageFront.alpha = 0f
        imageFront.animate().alpha(1f).setDuration(Motion.SLOW).setInterpolator(Motion.out)
            .withEndAction { imageBack.animate().alpha(0f).setDuration(Motion.FAST).withEndAction(::clearBack).start() }
            .start()
    }

    private fun clearBack() {
        imageBack.setImageDrawable(null)
        imageBack.visibility = View.GONE
    }

    private fun scheduleSlide() {
        main.removeCallbacks(nextSlide)
        if (slideshow) main.postDelayed(nextSlide, SLIDE_MS)
    }

    // --- PDF ---

    private fun showPdf() {
        hudHint.setText(R.string.player_hint_pdf)
        val file = current
        decoder.execute {
            val count = runCatching {
                val fd = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
                pdfFd = fd
                PdfRenderer(fd).also { pdf = it }.pageCount
            }.getOrNull()
            runOnUiThread {
                if (isDestroyed) return@runOnUiThread
                if (count == null) {
                    notice(getString(R.string.player_pdf_error), Notice.Kind.ERROR)
                } else {
                    pdfPages = count
                    renderPage(pdfPage)
                }
            }
        }
    }

    /**
     * Un PDF sin páginas, o con una página que el sistema no puede dibujar, se avisa y nada más.
     * El archivo lo pudo mandar cualquiera, y esta pantalla corre en el mismo proceso que el inicio:
     * si se cae, se cae todo.
     */
    private fun renderPage(number: Int) {
        val target = PlayerRules.page(number, pdfPages)
        if (target == null) {
            notice(getString(R.string.player_pdf_error), Notice.Kind.ERROR)
            return
        }
        // El número cambia ya: apretar la flecha varias veces seguidas salta de a varias páginas.
        pdfPage = target
        hudTime.text = "${target + 1} / $pdfPages"
        hudLine.value = (target + 1f) / pdfPages
        if (target == shownPage) return
        val job = ++imageJob
        decoder.execute {
            if (job != imageJob) return@execute
            val bitmap = page(target)
            runOnUiThread {
                if (isDestroyed || job != imageJob) return@runOnUiThread
                if (bitmap == null) {
                    notice(getString(R.string.player_pdf_error), Notice.Kind.ERROR)
                } else {
                    shownPage = target
                    crossfade(bitmap)
                }
            }
            if (job == imageJob && target + 1 < pdfPages) ready = page(target + 1)?.let { target + 1 to it }
        }
    }

    /** Corre en [decoder]. Null si el sistema no puede dibujar esa página. */
    private fun page(number: Int): Bitmap? {
        ready?.let { (at, bitmap) -> if (at == number) return bitmap }
        ready = null
        return pdf?.let { renderer -> runCatching { draw(renderer, number) }.getOrNull() }
    }

    private fun draw(renderer: PdfRenderer, number: Int): Bitmap {
        val page = renderer.openPage(number)
        try {
            // Se mide la pantalla y no la vista: antes de la primera página la vista está oculta y mide cero.
            val screen = Screen.realSize(this)
            val scale = minOf(screen.x.toFloat() / page.width, screen.y.toFloat() / page.height)
            val bitmap = Bitmap.createBitmap(
                (page.width * scale).toInt().coerceAtLeast(1),
                (page.height * scale).toInt().coerceAtLeast(1),
                Bitmap.Config.ARGB_8888
            )
            bitmap.eraseColor(Color.WHITE)
            page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
            return bitmap
        } finally {
            // Una página que queda abierta no deja abrir ninguna otra.
            page.close()
        }
    }

    // --- Teclas ---

    /** Avanza o retrocede de archivo (o de página en un PDF). */
    private fun step(delta: Int) {
        if (kind == FileKind.PDF) {
            renderPage(pdfPage + delta)
            return
        }
        val target = index + delta
        if (target !in playlist.indices) {
            if (kind == FileKind.IMAGE) {
                index = (target + playlist.size) % playlist.size
                openCurrent()
            }
            return
        }
        saveProgress()
        index = target
        wasPlaying = true
        openCurrent()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        val media = kind == FileKind.VIDEO || kind == FileKind.AUDIO
        val seek = if (event.repeatCount > 30) 60_000L else if (event.repeatCount > 8) 30_000L else 10_000L
        when (keyCode) {
            KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MEDIA_REWIND -> if (media) seekBy(-seek) else step(-1)
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> if (media) seekBy(seek) else step(1)
            KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_MEDIA_PREVIOUS, KeyEvent.KEYCODE_PAGE_UP -> step(-1)
            KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_MEDIA_NEXT, KeyEvent.KEYCODE_PAGE_DOWN -> step(1)
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_SPACE -> {
                if (media) togglePlay() else if (PlayerRules.slideshow(kind, playlist.size)) toggleSlideshow()
            }
            KeyEvent.KEYCODE_MEDIA_PLAY -> if (media && !video.isPlaying) togglePlay()
            KeyEvent.KEYCODE_MEDIA_PAUSE -> if (media && video.isPlaying) togglePlay()
            else -> return super.onKeyDown(keyCode, event)
        }
        if (PlayerRules.hudOnKey(media, presenting)) setHud(true) else markPage()
        return true
    }

    /** En escena la barra no tapa la diapositiva: alcanza con decir por cuál va. */
    private fun markPage() {
        if (!PlayerRules.pageMark(kind, presenting, pdfPages)) return
        pageMark.text = getString(R.string.player_page, pdfPage + 1, pdfPages)
        pageMark.visibility = View.VISIBLE
        main.removeCallbacks(hideMark)
        main.postDelayed(hideMark, MARK_MS)
    }

    private fun toggleSlideshow() {
        slideshow = !slideshow
        scheduleSlide()
        notice(getString(if (slideshow) R.string.player_slideshow_on else R.string.player_slideshow_off))
    }

    private fun setHud(show: Boolean) {
        main.removeCallbacks(hideHud)
        if (show) {
            if (hud.visibility != View.VISIBLE) {
                hud.visibility = View.VISIBLE
                if (Motion.full) {
                    hud.translationY = hudHeight().toFloat()
                    hud.animate().translationY(0f).setDuration(Motion.BASE).setInterpolator(Motion.out).start()
                }
            }
            subtitle.translationY = -hudHeight().toFloat()
            if (prepared) showTime(pendingSeek ?: positionNow())
            val media = kind == FileKind.VIDEO || kind == FileKind.AUDIO
            if (PlayerRules.hudAutoHides(media, video.isPlaying, presenting)) main.postDelayed(hideHud, HUD_MS)
        } else {
            hud.visibility = View.INVISIBLE
            subtitle.translationY = 0f
        }
    }

    // --- Ciclo de vida ---

    /** La fila terminó este turno: se cierra sin cinta, porque enseguida vuelve el tablero. */
    fun leaveStage() {
        leaving = true
        finish()
        noTransition()
    }

    private fun saveProgress() {
        if (stageId == 0 && kind == FileKind.VIDEO && prepared) {
            resume.update(current.absolutePath, positionNow(), video.duration.toLong())
        }
    }

    override fun onResume() {
        super.onResume()
        // Se volvió de otro reproductor o de la Tienda: acá ya no queda nada para ver.
        if (failed && !hasOverlay) {
            closeScreen()
            return
        }
        main.post(tick)
    }

    override fun onPause() {
        super.onPause()
        main.removeCallbacks(tick)
        if (prepared) {
            saveProgress()
            resumeAt = positionNow()
            wasPlaying = video.isPlaying
            video.pause()
        }
    }

    override fun onDestroy() {
        if (stageId != 0) {
            if (staged?.get() === this) staged = null
            // Cerrada con Atrás o con Inicio: el turno termina ahí. Si solo se recrea, sigue.
            if (isFinishing && !leaving) JuntadaHub.get(this).demoLeft(stageId)
        }
        // Lo que estaba en cola ya no hace falta. El PDF lo cierra el mismo hilo que lo dibuja: cerrarlo
        // desde acá con una página a medio dibujar tira abajo el proceso, y con él el inicio.
        imageJob++
        decoder.execute {
            ready = null
            runCatching { pdf?.close() }
            runCatching { pdfFd?.close() }
        }
        decoder.shutdown()
        main.removeCallbacksAndMessages(null)
        super.onDestroy()
    }

    companion object {
        const val EXTRA_PATH = "path"
        const val EXTRA_KIND = "kind"
        const val EXTRA_STAGE = "stage"
        const val EXTRA_TITLE = "title"

        private var staged: WeakReference<PlayerActivity>? = null

        /** El reproductor que está mostrando esa presentación, si sigue abierto. */
        fun onStage(id: Int): PlayerActivity? =
            staged?.get()?.takeIf { it.stageId == id && !it.isFinishing && !it.isDestroyed }
        private const val TICK_MS = 200L
        private const val HUD_MS = 3500L
        private const val MARK_MS = 1800L
        /** Tope de la espera del primer cuadro: pasado esto se destapa igual. */
        private const val FIRST_FRAME_MS = 2500L
        private const val SETTLE_MS = 120L
        private const val SEEK_DELAY_MS = 280L
        private const val SLIDE_MS = 6000L
        private const val MAX_PLAYERS = 3
        private const val STATE_INDEX = "index"
        private const val STATE_PAGE = "page"
        private const val STATE_SLIDES = "slides"
    }
}
