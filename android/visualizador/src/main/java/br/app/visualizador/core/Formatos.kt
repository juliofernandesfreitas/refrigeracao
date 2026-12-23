package br.app.visualizador.core

import java.util.Locale

/** Situação de cada formato neste app. A interface só anuncia como compatível o que for [FUNCIONA]. */
enum class Suporte(val rotulo: String) {
    FUNCIONA("Abre neste app"),
    LOCAL_PLANEJADO("Leitor local planejado"),
    LICENCA("Exige leitor com licença comercial"),
    CONVERSAO("Exige conversão (PC ou nuvem)"),
    AUXILIAR("Arquivo de apoio"),
}

enum class Grupo(val rotulo: String) {
    PRANCHA("Pranchas e imagens"),
    CAD("CAD 2D e 3D"),
    BIM("BIM e coordenação"),
    MODELO3D("Arquitetura e visualização 3D"),
    MECANICO("Projetos mecânicos"),
    NUVEM("Nuvens de pontos"),
    PACOTE("Pacote"),
    APOIO("Apoio"),
}

/** Qual tela abre o arquivo. */
enum class Visualizador { PLANTA, MODELO, NENHUM }

data class Formato(
    val id: String,
    val nome: String,
    val extensoes: Set<String>,
    val grupo: Grupo,
    val suporte: Suporte,
    val visualizador: Visualizador,
    val observacao: String,
) {
    val abre: Boolean get() = suporte == Suporte.FUNCIONA && visualizador != Visualizador.NENHUM
}

/**
 * Registro central de formatos. Para acrescentar um leitor novo, inclua o formato aqui,
 * implemente a tela/leitor e mude o suporte para [Suporte.FUNCIONA].
 */
object Formatos {
    val PDF = Formato("pdf", "PDF", setOf("pdf"), Grupo.PRANCHA, Suporte.FUNCIONA, Visualizador.PLANTA,
        "Vetorial ou escaneado. Texto pesquisável quando o PDF tem texto.")
    val JPG = Formato("jpg", "JPG", setOf("jpg", "jpeg"), Grupo.PRANCHA, Suporte.FUNCIONA, Visualizador.PLANTA,
        "Imagem. Medição só depois de calibrar com uma cota conhecida.")
    val PNG = Formato("png", "PNG", setOf("png"), Grupo.PRANCHA, Suporte.FUNCIONA, Visualizador.PLANTA,
        "Imagem. Medição só depois de calibrar com uma cota conhecida.")
    val WEBP = Formato("webp", "WebP", setOf("webp"), Grupo.PRANCHA, Suporte.FUNCIONA, Visualizador.PLANTA,
        "Imagem.")
    val TIFF = Formato("tiff", "TIFF", setOf("tif", "tiff"), Grupo.PRANCHA, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
        "O Android não decodifica TIFF. Leitor local (libtiff) planejado.")
    val GLB = Formato("glb", "GLB (glTF binário)", setOf("glb"), Grupo.MODELO3D, Suporte.FUNCIONA, Visualizador.MODELO,
        "Modelo 3D completo em um arquivo.")
    val GLTF = Formato("gltf", "glTF", setOf("gltf"), Grupo.MODELO3D, Suporte.FUNCIONA, Visualizador.MODELO,
        "Modelo 3D com .bin e texturas em arquivos separados. Abra a pasta ou o ZIP inteiro.")
    val ZIP = Formato("zip", "ZIP", setOf("zip"), Grupo.PACOTE, Suporte.FUNCIONA, Visualizador.NENHUM,
        "Pacote da obra. É extraído para dentro do app.")

    val todos: List<Formato> = listOf(
        PDF, JPG, PNG, WEBP, TIFF,
        Formato("dxf", "DXF", setOf("dxf"), Grupo.CAD, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Formato aberto. Leitor próprio planejado (camadas, cotas, textos, unidades, encaixe)."),
        Formato("dwg", "DWG", setOf("dwg"), Grupo.CAD, Suporte.LICENCA, Visualizador.NENHUM,
            "Requer ODA Drawings SDK (pago) ou LibreDWG (GPLv3). Alternativa: peça DXF ou PDF ao cliente."),
        Formato("dwf", "DWF / DWFx", setOf("dwf", "dwfx"), Grupo.CAD, Suporte.LICENCA, Visualizador.NENHUM,
            "Requer ODA Drawings SDK (pago)."),
        Formato("dgn", "DGN", setOf("dgn"), Grupo.CAD, Suporte.LICENCA, Visualizador.NENHUM,
            "Requer ODA Drawings SDK (pago)."),
        Formato("ifc", "IFC", setOf("ifc", "ifczip"), Grupo.BIM, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Leitor local livre planejado (web-ifc / IfcOpenShell): pavimentos e propriedades."),
        Formato("rvt", "Revit RVT / RFA", setOf("rvt", "rfa", "rte"), Grupo.BIM, Suporte.CONVERSAO, Visualizador.NENHUM,
            "Sem leitor para Android. Exporte IFC ou NWC no Revit, ou converta na nuvem (com sua autorização)."),
        Formato("nwd", "Navisworks NWD / NWC", setOf("nwd", "nwc"), Grupo.BIM, Suporte.CONVERSAO, Visualizador.NENHUM,
            "Sem leitor para Android. Exporte FBX/IFC no Navisworks, ou converta na nuvem (com sua autorização)."),
        Formato("nwf", "Navisworks NWF", setOf("nwf"), Grupo.BIM, Suporte.CONVERSAO, Visualizador.NENHUM,
            "Contém só vínculos para outros arquivos; traga também os NWC/NWD/RVT vinculados."),
        Formato("skp", "SketchUp SKP", setOf("skp"), Grupo.MODELO3D, Suporte.CONVERSAO, Visualizador.NENHUM,
            "O SDK do SketchUp só existe para Windows/macOS. Exporte glTF/OBJ no SketchUp."),
        Formato("obj", "OBJ", setOf("obj"), Grupo.MODELO3D, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Conversão local para glTF planejada (Assimp). Traga junto o .mtl e as texturas."),
        Formato("fbx", "FBX", setOf("fbx"), Grupo.MODELO3D, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Conversão local para glTF planejada (Assimp)."),
        GLB, GLTF,
        Formato("step", "STEP", setOf("step", "stp", "p21"), Grupo.MECANICO, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Leitor local livre planejado (Open CASCADE)."),
        Formato("iges", "IGES", setOf("iges", "igs"), Grupo.MECANICO, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Leitor local livre planejado (Open CASCADE)."),
        Formato("stl", "STL", setOf("stl"), Grupo.MECANICO, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Leitor local planejado."),
        Formato("solidworks", "SolidWorks", setOf("sldprt", "sldasm", "slddrw"), Grupo.MECANICO, Suporte.CONVERSAO, Visualizador.NENHUM,
            "Sem leitor livre. Exporte STEP no SolidWorks, ou converta na nuvem (com sua autorização)."),
        Formato("e57", "E57", setOf("e57"), Grupo.NUVEM, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Leitor local livre planejado (libE57Format)."),
        Formato("las", "LAS / LAZ", setOf("las", "laz"), Grupo.NUVEM, Suporte.LOCAL_PLANEJADO, Visualizador.NENHUM,
            "Leitor local livre planejado (LASzip)."),
        Formato("recap", "ReCap RCP / RCS", setOf("rcp", "rcs"), Grupo.NUVEM, Suporte.CONVERSAO, Visualizador.NENHUM,
            "SDK só para Windows. Exporte E57 no ReCap."),
        ZIP,
        Formato("bin", "Dados do glTF", setOf("bin"), Grupo.APOIO, Suporte.AUXILIAR, Visualizador.NENHUM,
            "Geometria usada por um arquivo .gltf."),
        Formato("mtl", "Materiais OBJ", setOf("mtl"), Grupo.APOIO, Suporte.AUXILIAR, Visualizador.NENHUM,
            "Materiais usados por um arquivo .obj."),
        Formato("ktx", "Textura", setOf("ktx", "ktx2", "basis"), Grupo.APOIO, Suporte.AUXILIAR, Visualizador.NENHUM,
            "Textura de modelo 3D."),
    )

    private val porExt: Map<String, Formato> = buildMap {
        for (f in todos) for (e in f.extensoes) put(e, f)
    }

    fun extensao(nome: String): String =
        nome.substringAfterLast('/').substringAfterLast('.', "").lowercase(Locale.ROOT)

    fun porNome(nome: String): Formato? = porExt[extensao(nome)]

    /**
     * Detecta o formato pela assinatura do conteúdo e, se não der, pela extensão.
     * Arquivos do WhatsApp às vezes chegam sem extensão ou com tipo genérico.
     */
    fun detectar(nome: String, cabecalho: ByteArray): Formato? {
        assinatura(cabecalho)?.let { return it }
        return porNome(nome)
    }

    fun assinatura(c: ByteArray): Formato? {
        fun comeca(vararg b: Int) = c.size >= b.size && b.indices.all { (c[it].toInt() and 0xFF) == b[it] }
        return when {
            comeca(0x25, 0x50, 0x44, 0x46) -> PDF                     // %PDF
            comeca(0x67, 0x6C, 0x54, 0x46) -> GLB                     // glTF
            comeca(0x50, 0x4B, 0x03, 0x04) -> null                    // ZIP, mas também IFCZIP/DWFx/NWD antigos: decide pela extensão
            comeca(0xFF, 0xD8, 0xFF) -> JPG
            comeca(0x89, 0x50, 0x4E, 0x47) -> PNG
            comeca(0x49, 0x49, 0x2A, 0x00) || comeca(0x4D, 0x4D, 0x00, 0x2A) -> TIFF
            c.size >= 12 && comeca(0x52, 0x49, 0x46, 0x46) &&
                c[8] == 'W'.code.toByte() && c[9] == 'E'.code.toByte() && c[10] == 'B'.code.toByte() -> WEBP
            else -> null
        }
    }

    /** É um ZIP? (para decidir extrair quando a extensão não ajuda) */
    fun ehZip(c: ByteArray): Boolean =
        c.size >= 4 && c[0] == 0x50.toByte() && c[1] == 0x4B.toByte() && c[2] == 0x03.toByte() && c[3] == 0x04.toByte()

    /** Tipos MIME aceitos pelo "Abrir com". */
    val mimeAbrir = listOf(
        "application/pdf", "image/jpeg", "image/png", "image/webp",
        "model/gltf-binary", "model/gltf+json", "application/zip", "application/x-zip-compressed",
        "application/octet-stream",
    )

    /** Texto curto para a interface: lista só o que realmente abre. */
    fun resumoCompativeis(): String =
        todos.filter { it.abre }.joinToString(", ") { it.nome } + ", além de pastas e ZIPs contendo esses arquivos"
}
