package br.app.visualizador.dados

import android.content.ContentResolver
import android.content.Context
import android.graphics.BitmapFactory
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.os.StatFs
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import br.app.visualizador.core.Formato
import br.app.visualizador.core.Formatos
import br.app.visualizador.core.Gltf
import br.app.visualizador.core.Manifesto
import br.app.visualizador.core.Visualizador
import br.app.visualizador.core.ZipSeguro
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.util.UUID

class Projeto(
    val id: String,
    var nome: String,
    val criadoEm: Long,
    var abertoEm: Long,
    var origem: String,
    var offline: Boolean,
    var verificadoEm: Long,
    var principal: String?,
    var resumoVerificacao: String?,
) {
    lateinit var dir: File
    val arquivosDir: File get() = File(dir, "arquivos")
    val anotacoesDir: File get() = File(dir, "anotacoes")
    val manifestoArq: File get() = File(dir, "manifesto.json")

    fun paraJson(): String = JSONObject()
        .put("id", id).put("nome", nome).put("criadoEm", criadoEm).put("abertoEm", abertoEm)
        .put("origem", origem).put("offline", offline).put("verificadoEm", verificadoEm)
        .put("principal", principal ?: JSONObject.NULL).put("resumoVerificacao", resumoVerificacao ?: JSONObject.NULL)
        .toString(2)

    companion object {
        fun deJson(s: String): Projeto {
            val o = JSONObject(s)
            return Projeto(
                o.getString("id"), o.getString("nome"), o.getLong("criadoEm"), o.optLong("abertoEm"),
                o.optString("origem"), o.optBoolean("offline"), o.optLong("verificadoEm"),
                if (o.isNull("principal")) null else o.optString("principal"),
                if (o.isNull("resumoVerificacao")) null else o.optString("resumoVerificacao"),
            )
        }
    }
}

class ArquivoProjeto(
    val caminho: String,
    val arquivo: File,
    val formato: Formato?,
    val faltando: List<String>,
    val erro: String?,
) {
    val abre: Boolean get() = formato?.abre == true && faltando.isEmpty() && erro == null
}

class SemEspaco(val necessario: Long, val disponivel: Long) :
    IOException("Espaço insuficiente: precisa de ${mb(necessario)}, há ${mb(disponivel)} livres")

class FalhaOffline(msg: String) : IOException(msg)

fun mb(b: Long): String = if (b >= 1L shl 30) "%.1f GB".format(b / 1073741824.0) else "%.1f MB".format(b / 1048576.0)

/**
 * Guarda os projetos dentro do app.
 * - Recentes: cache do app (o Android pode limpar se faltar espaço).
 * - Offline ("Disponibilizar para a obra"): armazenamento permanente, com manifesto conferido.
 */
class Repositorio(private val ctx: Context) {
    private val cr: ContentResolver = ctx.contentResolver
    val raizRecentes = File(ctx.cacheDir, "projetos")
    val raizOffline = File(ctx.filesDir, "projetos")

    /** Folga mínima para o sistema continuar funcionando depois da cópia. */
    private val margem = 200L * 1024 * 1024

    fun interface Progresso { fun informar(texto: String) }

    fun listar(): List<Projeto> {
        val lista = mutableListOf<Projeto>()
        for (raiz in listOf(raizOffline, raizRecentes)) {
            raiz.listFiles()?.forEach { d ->
                val meta = File(d, "projeto.json")
                if (meta.isFile) runCatching { Projeto.deJson(meta.readText()).also { it.dir = d } }.getOrNull()?.let(lista::add)
            }
        }
        return lista.sortedByDescending { it.abertoEm }
    }

    fun obter(id: String): Projeto? {
        for (raiz in listOf(raizOffline, raizRecentes)) {
            val d = File(raiz, id)
            val meta = File(d, "projeto.json")
            if (meta.isFile) return Projeto.deJson(meta.readText()).also { it.dir = d }
        }
        return null
    }

    fun salvar(p: Projeto) {
        val tmp = File(p.dir, "projeto.json.tmp")
        tmp.writeText(p.paraJson())
        if (!tmp.renameTo(File(p.dir, "projeto.json"))) {
            File(p.dir, "projeto.json").writeText(p.paraJson()); tmp.delete()
        }
    }

    fun marcarAberto(p: Projeto) { p.abertoEm = System.currentTimeMillis(); salvar(p) }

    fun espacoLivre(dir: File): Long { dir.mkdirs(); return StatFs(dir.path).availableBytes }

    fun conferirEspaco(dir: File, necessario: Long) {
        val livre = espacoLivre(dir)
        if (necessario + margem > livre) throw SemEspaco(necessario + margem, livre)
    }

    private fun novo(nome: String, origem: String): Projeto {
        val id = "p" + System.currentTimeMillis().toString(36) + UUID.randomUUID().toString().take(6)
        val agora = System.currentTimeMillis()
        val p = Projeto(id, nome, agora, agora, origem, false, 0, null, null)
        p.dir = File(raizRecentes, id)
        p.arquivosDir.mkdirs()
        salvar(p)
        return p
    }

    // ---------- Consulta de URIs ----------

    fun nomeETamanho(uri: Uri): Pair<String, Long> {
        var nome: String? = null
        var tam = -1L
        runCatching {
            cr.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val iN = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val iS = c.getColumnIndex(OpenableColumns.SIZE)
                    if (iN >= 0 && !c.isNull(iN)) nome = c.getString(iN)
                    if (iS >= 0 && !c.isNull(iS)) tam = c.getLong(iS)
                }
            }
        }
        if (nome == null) nome = uri.lastPathSegment?.substringAfterLast('/')
        return limparNome(nome ?: "arquivo") to tam
    }

    private fun limparNome(n: String): String =
        n.replace(Regex("[\\\\/:*?\"<>|\\u0000-\\u001f]"), "_").trim().ifEmpty { "arquivo" }.take(180)

    private fun nomeUnico(dir: File, nome: String): File {
        var f = File(dir, nome)
        var i = 2
        val base = nome.substringBeforeLast('.', nome)
        val ext = nome.substringAfterLast('.', "").let { if (it.isEmpty()) "" else ".$it" }
        while (f.exists()) { f = File(dir, "$base ($i)$ext"); i++ }
        return f
    }

    private fun copiar(uri: Uri, destino: File, progresso: Progresso?, rotulo: String) {
        destino.parentFile?.mkdirs()
        val entrada = cr.openInputStream(uri) ?: throw IOException("Não foi possível ler $rotulo")
        entrada.use { inp ->
            destino.outputStream().use { out ->
                val buf = ByteArray(512 * 1024)
                var total = 0L
                var ultimo = 0L
                while (true) {
                    val n = inp.read(buf)
                    if (n < 0) break
                    out.write(buf, 0, n)
                    total += n
                    if (total - ultimo > 4L * 1024 * 1024) { ultimo = total; progresso?.informar("Copiando $rotulo: ${mb(total)}") }
                }
            }
        }
    }

    private fun cabecalho(f: File): ByteArray = f.inputStream().use { val b = ByteArray(16); val n = it.read(b); if (n <= 0) ByteArray(0) else b.copyOf(n) }

    // ---------- Importação ----------

    /** Importa um ou vários arquivos recebidos (Abrir arquivo, Abrir com, Compartilhar). ZIPs são extraídos. */
    fun importarUris(uris: List<Uri>, origem: String, progresso: Progresso?): Projeto {
        require(uris.isNotEmpty())
        val infos = uris.map { it to nomeETamanho(it) }
        val conhecido = infos.sumOf { maxOf(it.second.second, 0L) }
        conferirEspaco(raizRecentes, conhecido)
        val primeiro = infos.first().second.first
        val p = novo(primeiro.substringBeforeLast('.', primeiro), origem)
        try {
            for ((uri, info) in infos) {
                val destino = nomeUnico(p.arquivosDir, info.first)
                progresso?.informar("Copiando ${info.first}")
                copiar(uri, destino, progresso, info.first)
                val cab = cabecalho(destino)
                val ext = Formatos.extensao(destino.name)
                val ehPacote = ext == "zip" || (Formatos.ehZip(cab) && Formatos.porNome(destino.name) == null)
                if (ehPacote) extrairZip(p, destino, progresso)
                else if (ext.isEmpty()) {
                    // arquivo sem extensão (comum no WhatsApp): acrescenta pela assinatura
                    Formatos.assinatura(cab)?.let { f ->
                        destino.renameTo(nomeUnico(p.arquivosDir, destino.name + "." + f.extensoes.first()))
                    }
                }
            }
            p.principal = escolherPrincipal(p)
            salvar(p)
            podarRecentes()
            return p
        } catch (e: Exception) {
            p.dir.deleteRecursively()
            throw e
        }
    }

    private fun extrairZip(p: Projeto, zip: File, progresso: Progresso?) {
        progresso?.informar("Conferindo o conteúdo de ${zip.name}")
        val tamanho = ZipSeguro.tamanhoDescompactado(zip)
        conferirEspaco(p.arquivosDir, tamanho)
        progresso?.informar("Extraindo ${zip.name} (${mb(tamanho)})")
        val destino = if (p.arquivosDir.listFiles()?.size ?: 0 > 1) File(p.arquivosDir, zip.name.substringBeforeLast('.')) else p.arquivosDir
        val limite = minOf(tamanho * 2 + 64L * 1024 * 1024, espacoLivre(p.arquivosDir) - margem)
        ZipSeguro.extrair(zip, destino, limite)
        zip.delete()
        // ZIP com uma única pasta na raiz: sobe o conteúdo um nível
        val filhos = p.arquivosDir.listFiles().orEmpty()
        if (filhos.size == 1 && filhos[0].isDirectory) {
            val unica = filhos[0]
            if (p.nome.isBlank()) p.nome = unica.name
            unica.listFiles()?.forEach { it.renameTo(File(p.arquivosDir, it.name)) }
            unica.delete()
        }
    }

    data class ItemArvore(val caminho: String, val uri: Uri, val tamanho: Long)

    /** Lista recursivamente uma pasta escolhida pelo usuário (Storage Access Framework). */
    fun listarArvore(treeUri: Uri): Pair<String, List<ItemArvore>> {
        val raizId = DocumentsContract.getTreeDocumentId(treeUri)
        var nomeRaiz = "Pasta"
        runCatching {
            cr.query(DocumentsContract.buildDocumentUriUsingTree(treeUri, raizId),
                arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) nomeRaiz = c.getString(0)
            }
        }
        val itens = mutableListOf<ItemArvore>()
        fun percorrer(docId: String, prefixo: String, nivel: Int) {
            if (nivel > 24) return
            val filhos = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId)
            cr.query(filhos, arrayOf(
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE,
                DocumentsContract.Document.COLUMN_SIZE,
            ), null, null, null)?.use { c ->
                while (c.moveToNext()) {
                    val id = c.getString(0)
                    val nome = limparNome(c.getString(1) ?: continue)
                    val mime = c.getString(2)
                    val tam = if (c.isNull(3)) -1L else c.getLong(3)
                    if (mime == DocumentsContract.Document.MIME_TYPE_DIR) percorrer(id, "$prefixo$nome/", nivel + 1)
                    else itens += ItemArvore(prefixo + nome, DocumentsContract.buildDocumentUriUsingTree(treeUri, id), tam)
                }
            }
        }
        percorrer(raizId, "", 0)
        return nomeRaiz to itens
    }

    /** Importa uma pasta inteira mantendo a estrutura (referências relativas continuam válidas). */
    fun importarPasta(treeUri: Uri, progresso: Progresso?): Projeto {
        progresso?.informar("Lendo a pasta")
        val (nome, itens) = listarArvore(treeUri)
        if (itens.isEmpty()) throw IOException("A pasta está vazia")
        conferirEspaco(raizRecentes, itens.sumOf { maxOf(it.tamanho, 0L) })
        val p = novo(nome, "pasta")
        try {
            itens.forEachIndexed { i, it ->
                progresso?.informar("Copiando ${i + 1} de ${itens.size}: ${it.caminho}")
                copiar(it.uri, File(p.arquivosDir, it.caminho), null, it.caminho)
            }
            p.principal = escolherPrincipal(p)
            salvar(p)
            podarRecentes()
            return p
        } catch (e: Exception) {
            p.dir.deleteRecursively()
            throw e
        }
    }

    /**
     * Procura numa pasta escolhida os arquivos vinculados que faltam e copia cada um para
     * o caminho que o modelo espera. Retorna os nomes encontrados.
     */
    fun localizarFaltantes(p: Projeto, treeUri: Uri, progresso: Progresso?): List<String> {
        val faltas = arquivos(p).flatMap { a -> a.faltando.map { a to it } }
        if (faltas.isEmpty()) return emptyList()
        progresso?.informar("Procurando ${faltas.size} arquivo(s) na pasta")
        val (_, itens) = listarArvore(treeUri)
        val achados = mutableListOf<String>()
        for ((arq, uri) in faltas) {
            val destino = Gltf.resolver(p.arquivosDir, arq.arquivo, uri) ?: continue
            val alvoNorm = uri.replace('\\', '/').trimStart('.', '/').lowercase()
            val nomeArq = uri.substringAfterLast('/').lowercase()
            val candidato = itens.firstOrNull { it.caminho.lowercase().endsWith(alvoNorm) }
                ?: itens.firstOrNull { it.caminho.substringAfterLast('/').lowercase() == nomeArq }
                ?: continue
            conferirEspaco(p.arquivosDir, maxOf(candidato.tamanho, 0))
            progresso?.informar("Copiando ${candidato.caminho}")
            copiar(candidato.uri, destino, null, candidato.caminho)
            achados += uri
        }
        p.principal = p.principal ?: escolherPrincipal(p)
        if (p.offline) { p.offline = false; p.resumoVerificacao = "Conteúdo alterado; disponibilize para a obra de novo" }
        salvar(p)
        return achados
    }

    private fun podarRecentes(manter: Int = 30) {
        val recentes = raizRecentes.listFiles().orEmpty().filter { File(it, "projeto.json").isFile }
            .sortedByDescending { File(it, "projeto.json").lastModified() }
        recentes.drop(manter).forEach { it.deleteRecursively() }
    }

    fun remover(p: Projeto) { p.dir.deleteRecursively() }

    // ---------- Conteúdo ----------

    fun arquivos(p: Projeto): List<ArquivoProjeto> {
        val raiz = p.arquivosDir
        return Manifesto.listarArquivos(raiz).map { f ->
            val cam = Manifesto.relativo(raiz, f)
            val fmt = Formatos.detectar(f.name, runCatching { cabecalho(f) }.getOrDefault(ByteArray(0)))
            var faltando = emptyList<String>()
            var erro: String? = null
            if (fmt == Formatos.GLB || fmt == Formatos.GLTF) {
                try {
                    faltando = Gltf.referenciasDoArquivo(f).map { it.uri }.filter { uri ->
                        val alvo = Gltf.resolver(raiz, f, uri)
                        alvo == null || !alvo.isFile
                    }
                } catch (e: Exception) { erro = "Modelo inválido: ${e.message}" }
            }
            ArquivoProjeto(cam, f, fmt, faltando, erro)
        }
    }

    fun escolherPrincipal(p: Projeto): String? {
        val lista = arquivos(p).filter { it.formato?.abre == true }
        return (lista.firstOrNull { it.formato?.visualizador == Visualizador.MODELO }
            ?: lista.firstOrNull { it.formato == Formatos.PDF }
            ?: lista.firstOrNull())?.caminho
    }

    /** Teste de abertura real de cada arquivo visualizável (sem depender de rede). */
    private fun testarAbertura(a: ArquivoProjeto): String? = try {
        when (a.formato?.visualizador) {
            Visualizador.PLANTA -> if (a.formato == Formatos.PDF) {
                ParcelFileDescriptor.open(a.arquivo, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
                    PdfRenderer(fd).use { r -> if (r.pageCount < 1) "PDF sem páginas" else null }
                }
            } else {
                val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeFile(a.arquivo.path, o)
                if (o.outWidth <= 0) "Imagem ilegível" else null
            }
            Visualizador.MODELO -> { Gltf.referenciasDoArquivo(a.arquivo); null }
            else -> null
        }
    } catch (e: Exception) { e.message ?: e.javaClass.simpleName }

    /**
     * "Disponibilizar para a obra": confere espaço, move para o armazenamento permanente,
     * exige todas as referências presentes, gera o manifesto, relê tudo e só então marca offline.
     */
    fun disponibilizarOffline(p: Projeto, progresso: Progresso?): Manifesto.Verificacao {
        progresso?.informar("Conferindo arquivos vinculados")
        val arqs = arquivos(p)
        val faltas = arqs.filter { it.faltando.isNotEmpty() }
        if (faltas.isNotEmpty()) throw FalhaOffline("Faltam arquivos vinculados: " +
            faltas.flatMap { it.faltando }.distinct().joinToString() + ". Use \"Localizar pasta\" antes.")
        val visualizaveis = arqs.filter { it.formato?.abre == true }
        if (visualizaveis.isEmpty()) throw FalhaOffline("Nenhum arquivo deste projeto abre neste app ainda")

        val tamanho = Manifesto.listarArquivos(p.dir).sumOf { it.length() }
        progresso?.informar("Conferindo espaço livre (${mb(tamanho)} necessários)")
        conferirEspaco(raizOffline, tamanho)

        if (!p.dir.path.startsWith(raizOffline.path)) {
            raizOffline.mkdirs()
            val novo = File(raizOffline, p.id)
            progresso?.informar("Salvando no armazenamento permanente")
            if (!p.dir.renameTo(novo)) {
                p.dir.copyRecursively(novo, overwrite = true)
                p.dir.deleteRecursively()
            }
            p.dir = novo
        }
        p.offline = false
        salvar(p)

        val itens = Manifesto.gerar(p.arquivosDir) { i, n -> progresso?.informar("Calculando assinatura $i de $n") }
        p.manifestoArq.writeText(Manifesto.paraJson(itens))
        progresso?.informar("Relendo e conferindo ${itens.size} arquivo(s)")
        val v = Manifesto.verificar(p.arquivosDir, Manifesto.deJson(p.manifestoArq.readText()), completo = true)
        val falhasAbertura = visualizaveis.mapNotNull { a -> testarAbertura(a)?.let { "${a.caminho}: $it" } }
        val ok = v.ok && falhasAbertura.isEmpty()
        p.offline = ok
        p.verificadoEm = if (ok) System.currentTimeMillis() else 0
        p.resumoVerificacao = if (ok) v.resumo else (v.resumo + " " + falhasAbertura.joinToString("; ")).trim()
        salvar(p)
        if (!ok) throw FalhaOffline("A verificação falhou: ${p.resumoVerificacao}")
        return v
    }

    /** Conferência do estado offline. Rápida (presença e tamanho) ou completa (SHA-256). */
    fun conferirOffline(p: Projeto, completo: Boolean): Manifesto.Verificacao? {
        if (!p.offline || !p.manifestoArq.isFile) return null
        return runCatching {
            Manifesto.verificar(p.arquivosDir, Manifesto.deJson(p.manifestoArq.readText()), completo)
        }.getOrNull()
    }
}
