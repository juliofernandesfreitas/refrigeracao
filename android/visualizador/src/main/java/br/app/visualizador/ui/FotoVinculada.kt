package br.app.visualizador.ui

import android.app.Activity
import android.app.AlertDialog
import android.content.ContentValues
import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.MediaStore
import android.widget.ImageView
import java.io.File

/**
 * Vincula fotos da instalação a pontos do projeto. A câmera grava na galeria
 * (Pictures/VisualizadorProjeto) e o app guarda uma cópia dentro do projeto, para funcionar offline.
 */
class FotoVinculada(private val act: Activity, private val pastaAnotacoes: File) {
    private val REQ_GALERIA = 7101
    private val REQ_CAMERA = 7102
    private var uriCamera: Uri? = null
    private var aoObter: ((String) -> Unit)? = null

    /** Pergunta a origem da foto e chama [obtida] com o caminho relativo (dentro de anotacoes/) da cópia. */
    fun pedir(obtida: (String) -> Unit) {
        aoObter = obtida
        AlertDialog.Builder(act, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Foto da instalação neste ponto")
            .setItems(arrayOf("Tirar foto agora", "Escolher da galeria")) { _, qual ->
                if (qual == 0) camera() else act.startActivityForResult(Intent(Intent.ACTION_GET_CONTENT).setType("image/*"), REQ_GALERIA)
            }.show()
    }

    private fun camera() {
        val valores = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, "obra_${System.currentTimeMillis()}.jpg")
            put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/VisualizadorProjeto")
        }
        val uri = act.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, valores)
            ?: return act.alerta("Câmera", "Não foi possível criar o arquivo da foto.")
        uriCamera = uri
        act.startActivityForResult(Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, uri), REQ_CAMERA)
    }

    /** Chame no onActivityResult. Retorna true se o resultado era deste ajudante. Faz cópia em thread separada. */
    fun resultado(requestCode: Int, resultCode: Int, data: Intent?): Boolean {
        val origem: Uri? = when (requestCode) {
            REQ_GALERIA -> if (resultCode == Activity.RESULT_OK) data?.data else null
            REQ_CAMERA -> if (resultCode == Activity.RESULT_OK) uriCamera else {
                uriCamera?.let { runCatching { act.contentResolver.delete(it, null, null) } }; null
            }
            else -> return false
        }
        val cb = aoObter ?: return true
        if (origem == null) return true
        Thread {
            val nome = "fotos/foto_${System.currentTimeMillis()}.jpg"
            val ok = runCatching {
                val destino = File(pastaAnotacoes, nome).apply { parentFile?.mkdirs() }
                act.contentResolver.openInputStream(origem)!!.use { i -> destino.outputStream().use { i.copyTo(it) } }
            }.isSuccess
            act.runOnUiThread { if (ok) cb(nome) else act.alerta("Foto", "Não foi possível copiar a foto para o projeto.") }
        }.start()
        return true
    }

    /** Mostra a foto; [aoRemover] remove o vínculo. */
    fun mostrar(relativo: String, aoRemover: () -> Unit) {
        val f = File(pastaAnotacoes, relativo)
        Thread {
            val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(f.path, o)
            var s = 1; while (o.outWidth / (s * 2) >= 1600) s *= 2
            val bmp = BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = s })
            act.runOnUiThread {
                if (bmp == null) { act.alerta("Foto", "Arquivo da foto não encontrado."); return@runOnUiThread }
                val img = ImageView(act).apply { adjustViewBounds = true; scaleType = ImageView.ScaleType.FIT_CENTER; setImageBitmap(bmp) }
                AlertDialog.Builder(act, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Foto vinculada").setView(img)
                    .setPositiveButton("Fechar", null)
                    .setNegativeButton("Remover vínculo") { _, _ -> aoRemover() }
                    .show()
            }
        }.start()
    }
}
