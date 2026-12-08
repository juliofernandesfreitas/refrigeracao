package app.refrigeracao.campo;

import android.content.Context;
import android.os.Build;
import io.github.muntashirakon.adb.AbsAdbConnectionManager;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.ByteArrayOutputStream;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.spec.PKCS8EncodedKeySpec;
import java.io.ByteArrayInputStream;

/**
 * Cliente ADB do app (depuração sem fio do relógio). A chave e o certificado são criados uma vez e guardados
 * na pasta do app: o relógio lembra deste celular depois de parear com o código.
 */
final class AdbRelogio extends AbsAdbConnectionManager {
    private static AdbRelogio instancia;

    private final PrivateKey chave;
    private final Certificate certificado;

    static synchronized AdbRelogio obter(Context ctx) throws Exception {
        if (instancia == null) instancia = new AdbRelogio(ctx.getApplicationContext());
        return instancia;
    }

    private AdbRelogio(Context ctx) throws Exception {
        setApi(Build.VERSION.SDK_INT);
        File pasta = new File(ctx.getFilesDir(), "adb");
        File arqChave = new File(pasta, "chave.pk8");
        File arqCert = new File(pasta, "certificado.der");
        if (arqChave.exists() && arqCert.exists()) {
            chave = KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(ler(arqChave)));
            certificado = CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(ler(arqCert)));
        } else {
            KeyPairGenerator g = KeyPairGenerator.getInstance("RSA");
            g.initialize(2048);
            KeyPair par = g.generateKeyPair();
            X509Certificate c = CertificadoProprio.gerar(par, "Refrigeracao", 3650);
            pasta.mkdirs();
            gravar(arqChave, par.getPrivate().getEncoded());
            gravar(arqCert, c.getEncoded());
            chave = par.getPrivate();
            certificado = c;
        }
    }

    private static byte[] ler(File f) throws Exception {
        try (FileInputStream in = new FileInputStream(f); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] b = new byte[4096];
            int n;
            while ((n = in.read(b)) > 0) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    private static void gravar(File f, byte[] dados) throws Exception {
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(dados); }
    }

    @Override
    protected PrivateKey getPrivateKey() { return chave; }

    @Override
    protected Certificate getCertificate() { return certificado; }

    @Override
    protected String getDeviceName() { return "Refrigeracao"; }
}
