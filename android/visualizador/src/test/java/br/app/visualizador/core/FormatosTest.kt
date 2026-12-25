package br.app.visualizador.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FormatosTest {
    @Test fun detectaPorAssinaturaMesmoSemExtensao() {
        assertEquals(Formatos.PDF, Formatos.detectar("DOC-20261209-WA0003", "%PDF-1.7".toByteArray()))
        assertEquals(Formatos.GLB, Formatos.detectar("arquivo.bin", byteArrayOf(0x67, 0x6C, 0x54, 0x46, 2, 0, 0, 0)))
        assertEquals(Formatos.PNG, Formatos.detectar("x", byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47)))
        assertEquals(Formatos.JPG, Formatos.detectar("x", byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte(), 0xE0.toByte())))
    }

    @Test fun detectaPorExtensaoQuandoNaoHaAssinatura() {
        assertEquals("dwg", Formatos.detectar("PLANTA BAIXA.DWG", "AC1032".toByteArray())?.id)
        assertEquals(Formatos.GLTF, Formatos.detectar("modelo.gltf", "{\"asset\":{}}".toByteArray()))
        assertNull(Formatos.detectar("leia-me.xyz", ByteArray(0)))
    }

    @Test fun soAnunciaComoCompativelOQueTemLeitor() {
        val abrem = Formatos.todos.filter { it.abre }.map { it.id }.toSet()
        assertEquals(setOf("pdf", "jpg", "png", "webp", "glb", "gltf"), abrem)
        assertFalse(Formatos.porNome("a.dwg")!!.abre)
        assertFalse(Formatos.porNome("a.rvt")!!.abre)
        assertFalse(Formatos.porNome("a.ifc")!!.abre)
        assertTrue(Formatos.resumoCompativeis().contains("PDF"))
        assertFalse(Formatos.resumoCompativeis().contains("DWG"))
    }

    @Test fun todosOsGruposPedidosEstaoNoRegistro() {
        val exts = Formatos.todos.flatMap { it.extensoes }.toSet()
        for (e in listOf("pdf", "jpg", "png", "tif", "dwg", "dxf", "dwf", "dgn", "ifc", "rvt", "rfa", "nwd", "nwc", "nwf",
            "skp", "obj", "mtl", "fbx", "glb", "gltf", "step", "stp", "iges", "igs", "stl", "sldprt", "sldasm",
            "e57", "las", "rcp", "rcs", "zip")) assertTrue("falta $e", e in exts)
    }
}
