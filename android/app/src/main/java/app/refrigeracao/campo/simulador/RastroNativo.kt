package app.refrigeracao.campo.simulador

/**
 * Le do registro de queda do Android (tombstone.proto, protobuf) so o que diz onde o motor ou o driver caiu: o
 * sinal, a mensagem e a pilha da thread que caiu. O resto (memoria, registradores, outras threads) e descartado.
 */
object RastroNativo {
    private const val MAX_QUADROS = 14

    fun resumir(bytes: ByteArray): List<String> = try {
        ler(bytes)
    } catch (e: IndexOutOfBoundsException) {
        emptyList()  // formato diferente do esperado: fica so o motivo dado pelo Android
    }

    private fun ler(bytes: ByteArray): List<String> {
        var tid = -1L
        var sinal = ""
        var mensagem = ""
        val threads = ArrayList<Campo>()
        campos(bytes, 0, bytes.size) { c ->
            when (c.numero) {
                6 -> tid = c.valor
                10 -> campos(bytes, c.inicio, c.fim) { if (it.numero == 2) sinal = it.texto(bytes) }
                14 -> mensagem = c.texto(bytes)
                16 -> threads += c
            }
        }
        val saida = ArrayList<String>()
        if (sinal.isNotEmpty()) saida += sinal
        if (mensagem.isNotEmpty()) saida += mensagem.take(300)
        for (t in threads) {
            var chave = -1L
            var corpo: Campo? = null
            campos(bytes, t.inicio, t.fim) { if (it.numero == 1) chave = it.valor else if (it.numero == 2) corpo = it }
            val c = corpo ?: continue
            if (chave != tid) continue
            campos(bytes, c.inicio, c.fim) { q ->
                if (q.numero == 2) saida += "thread ${q.texto(bytes)}"
                if (q.numero == 4 && saida.size < MAX_QUADROS + 3) saida += quadro(bytes, q)
            }
        }
        return saida
    }

    private fun quadro(bytes: ByteArray, q: Campo): String {
        var pc = 0L
        var funcao = ""
        var arquivo = "?"
        campos(bytes, q.inicio, q.fim) {
            when (it.numero) {
                1 -> pc = it.valor
                4 -> funcao = it.texto(bytes)
                6 -> arquivo = it.texto(bytes).substringAfterLast('/')
            }
        }
        return "$arquivo ${java.lang.Long.toHexString(pc)} ${funcao.take(100)}".trimEnd()
    }

    private class Campo(val numero: Int, val valor: Long, val inicio: Int, val fim: Int) {
        fun texto(b: ByteArray) = String(b, inicio, fim - inicio, Charsets.UTF_8)
    }

    private fun campos(b: ByteArray, inicio: Int, fim: Int, usar: (Campo) -> Unit) {
        var i = inicio
        fun varint(): Long {
            var v = 0L
            var desloca = 0
            while (true) {
                if (i >= fim || desloca > 63) throw IndexOutOfBoundsException()
                val x = b[i++].toInt()
                v = v or ((x and 0x7f).toLong() shl desloca)
                if (x and 0x80 == 0) return v
                desloca += 7
            }
        }
        while (i < fim) {
            val chave = varint()
            val numero = (chave ushr 3).toInt()
            when ((chave and 7).toInt()) {
                0 -> usar(Campo(numero, varint(), 0, 0))
                1 -> i += 8
                2 -> {
                    val n = varint()
                    if (n < 0 || n > fim - i) throw IndexOutOfBoundsException()
                    val ini = i
                    i += n.toInt()
                    usar(Campo(numero, 0, ini, i))
                }
                5 -> i += 4
                else -> throw IndexOutOfBoundsException()
            }
        }
    }
}
