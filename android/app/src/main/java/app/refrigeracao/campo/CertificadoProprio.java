package app.refrigeracao.campo;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.security.KeyPair;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Certificado X.509 autoassinado mínimo para a depuração sem fio (o ADB do relógio só olha a chave pública).
 * Montado à mão em DER para não precisar de BouncyCastle nem de classes internas do Java.
 */
final class CertificadoProprio {
    private CertificadoProprio() {}

    // OIDs já codificados (tag 06 + tamanho + valor).
    private static final byte[] OID_SHA256_RSA = { 0x06, 0x09, 0x2a, (byte) 0x86, 0x48, (byte) 0x86, (byte) 0xf7, 0x0d, 0x01, 0x01, 0x0b };
    private static final byte[] OID_CN = { 0x06, 0x03, 0x55, 0x04, 0x03 };

    static X509Certificate gerar(KeyPair par, String nome, long validadeDias) throws Exception {
        byte[] algoritmo = seq(OID_SHA256_RSA, new byte[] { 0x05, 0x00 });
        byte[] nomeDer = seq(set(seq(OID_CN, tlv(0x0c, nome.getBytes("UTF-8")))));
        long agora = System.currentTimeMillis();
        byte[] validade = seq(hora(new Date(agora - 86_400_000L)), hora(new Date(agora + validadeDias * 86_400_000L)));
        byte[] versao = tlv(0xa0, inteiro(BigInteger.valueOf(2))); // v3
        byte[] serie = inteiro(BigInteger.valueOf(agora));
        byte[] tbs = seq(versao, serie, algoritmo, nomeDer, validade, nomeDer, par.getPublic().getEncoded());

        Signature s = Signature.getInstance("SHA256withRSA");
        s.initSign(par.getPrivate());
        s.update(tbs);
        byte[] assinatura = s.sign();
        byte[] bits = new byte[assinatura.length + 1];
        System.arraycopy(assinatura, 0, bits, 1, assinatura.length); // 0 bits sobrando
        byte[] der = seq(tbs, algoritmo, tlv(0x03, bits));
        return (X509Certificate) CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(der));
    }

    private static byte[] hora(Date d) throws Exception {
        SimpleDateFormat f = new SimpleDateFormat("yyMMddHHmmss'Z'", Locale.ROOT);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return tlv(0x17, f.format(d).getBytes("US-ASCII")); // UTCTime
    }

    private static byte[] inteiro(BigInteger v) { return tlv(0x02, v.toByteArray()); }

    private static byte[] seq(byte[]... partes) { return tlv(0x30, juntar(partes)); }

    private static byte[] set(byte[]... partes) { return tlv(0x31, juntar(partes)); }

    private static byte[] juntar(byte[]... partes) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        for (byte[] p : partes) o.write(p, 0, p.length);
        return o.toByteArray();
    }

    private static byte[] tlv(int tag, byte[] valor) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        o.write(tag);
        int n = valor.length;
        if (n < 0x80) {
            o.write(n);
        } else if (n < 0x100) {
            o.write(0x81); o.write(n);
        } else if (n < 0x10000) {
            o.write(0x82); o.write(n >> 8); o.write(n & 0xff);
        } else {
            o.write(0x83); o.write(n >> 16); o.write((n >> 8) & 0xff); o.write(n & 0xff);
        }
        o.write(valor, 0, valor.length);
        return o.toByteArray();
    }
}
