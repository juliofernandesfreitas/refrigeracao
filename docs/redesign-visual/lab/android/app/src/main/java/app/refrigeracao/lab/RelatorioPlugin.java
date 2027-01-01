package app.refrigeracao.lab;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.view.PixelCopy;
import android.view.View;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONException;

/** Relatórios em Downloads › Refrigeração Lab, sem permissão (Android 10+), e envio pelo compartilhamento do Android. */
@CapacitorPlugin(name = "Relatorio")
public class RelatorioPlugin extends Plugin {
    static final String PASTA = Environment.DIRECTORY_DOWNLOADS + "/Refrigeração Lab";
    interface Escreve { void em(OutputStream o) throws IOException; }

    static JSObject gravar(ContentResolver cr, String nome, String mime, Escreve e) throws IOException {
        if (Build.VERSION.SDK_INT < 29) throw new IOException("Salvar em Downloads sem permissão exige Android 10 ou mais novo");
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, nome); v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, PASTA); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (u == null) throw new IOException("O Android não criou o arquivo");
        try (OutputStream o = cr.openOutputStream(u)) {
            if (o == null) throw new IOException("O Android não abriu o arquivo");
            e.em(o);
        } catch (IOException | RuntimeException x) { cr.delete(u, null, null); throw x; }
        v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); cr.update(u, v, null, null);
        JSObject r = new JSObject(); r.put("uri", u.toString()); r.put("onde", "Downloads › Refrigeração Lab › " + nome); r.put("mime", mime);
        return r;
    }

    static JSObject copiar(ContentResolver cr, File f, String nome, String mime) throws IOException {
        return gravar(cr, nome, mime, (o) -> { try (InputStream i = new FileInputStream(f)) { byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); } });
    }

    private static String limpo(String n) { return n == null ? "relatorio.txt" : n.replaceAll("[^\\p{L}\\p{N}._-]", "-"); }

    @PluginMethod
    public void salvar(PluginCall call) {
        String t = call.getString("texto");
        if (t == null) { call.reject("Sem conteúdo"); return; }
        try { call.resolve(gravar(getContext().getContentResolver(), limpo(call.getString("nome")), call.getString("mime", "text/plain"), (o) -> o.write(t.getBytes(StandardCharsets.UTF_8)))); }
        catch (IOException | RuntimeException e) { call.reject("Não salvou: " + e.getMessage()); }
    }

    /** Arquivos da pasta do Lab. Sem permissão, o Android só mostra os que o próprio Lab criou. */
    private static List<JSObject> daPasta(ContentResolver cr) {
        List<JSObject> l = new ArrayList<>(); if (Build.VERSION.SDK_INT < 29) return l;
        String[] c = {MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_MODIFIED};
        try (Cursor q = cr.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c, MediaStore.MediaColumns.RELATIVE_PATH + " = ? OR " + MediaStore.MediaColumns.RELATIVE_PATH + " = ?", new String[]{PASTA + "/", PASTA}, MediaStore.MediaColumns.DATE_MODIFIED + " DESC")) {
            while (q != null && q.moveToNext()) { JSObject o = new JSObject(); o.put("uri", ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, q.getLong(0)).toString()); o.put("nome", q.getString(1)); o.put("bytes", q.getLong(2)); o.put("quando", q.getLong(3) * 1000); l.add(o); }
        }
        return l;
    }

    @PluginMethod
    public void listar(PluginCall call) {
        try { JSArray a = new JSArray(); for (JSObject o : daPasta(getContext().getContentResolver())) a.put(o); JSObject r = new JSObject(); r.put("arquivos", a); call.resolve(r); }
        catch (RuntimeException e) { call.reject("Não li a pasta: " + e.getMessage()); }
    }

    /** Apaga só o que está na pasta do Lab e foi criado por ele. Endereço de qualquer outro arquivo é recusado. */
    @PluginMethod
    public void apagar(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) { call.reject("Exige Android 10 ou mais novo"); return; }
        ContentResolver cr = getContext().getContentResolver(); JSArray pedidos = call.getArray("uris", new JSArray()), foi = new JSArray(), falhas = new JSArray();
        try {
            Set<String> meus = new HashSet<>(); for (JSObject o : daPasta(cr)) meus.add(o.getString("uri"));
            for (int i = 0; i < pedidos.length(); i++) {
                String u = pedidos.getString(i), motivo = null;
                if (!meus.contains(u)) motivo = "sumido";
                else try { if (cr.delete(Uri.parse(u), null, null) != 1) motivo = "O Android não apagou"; } catch (RuntimeException e) { motivo = e instanceof SecurityException ? "O Android não deixou: o arquivo não é desta instalação do Lab" : String.valueOf(e.getMessage()); }
                if (motivo == null) foi.put(u); else { JSObject f = new JSObject(); f.put("uri", u); f.put("motivo", motivo); falhas.put(f); }
            }
            JSObject r = new JSObject(); r.put("apagados", foi); r.put("falhas", falhas); call.resolve(r);
        } catch (JSONException | RuntimeException e) { call.reject("Não apagou: " + e.getMessage()); }
    }

    /** Foto só da janela do Lab. */
    @PluginMethod
    public void foto(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) { call.reject("Exige Android 10 ou mais novo"); return; }
        getActivity().runOnUiThread(() -> {
            View d = getActivity().getWindow().getDecorView();
            Bitmap b = Bitmap.createBitmap(d.getWidth(), d.getHeight(), Bitmap.Config.ARGB_8888);
            PixelCopy.request(getActivity().getWindow(), b, (r) -> {
                if (r != PixelCopy.SUCCESS) { call.reject("O Android não copiou a tela (código " + r + ")"); return; }
                new Thread(() -> {
                    try { call.resolve(gravar(getContext().getContentResolver(), limpo(call.getString("nome")), "image/png", (o) -> { if (!b.compress(Bitmap.CompressFormat.PNG, 100, o)) throw new IOException("imagem"); })); }
                    catch (IOException | RuntimeException e) { call.reject("Não salvou: " + e.getMessage()); }
                }).start();
            }, new Handler(Looper.getMainLooper()));
        });
    }

    @PluginMethod
    public void compartilhar(PluginCall call) {
        JSArray a = call.getArray("uris", new JSArray());
        ArrayList<Uri> u = new ArrayList<>();
        try { for (int i = 0; i < a.length(); i++) { Uri x = Uri.parse(a.getString(i)); if ("content".equals(x.getScheme()) && MediaStore.AUTHORITY.equals(x.getAuthority())) u.add(x); } }
        catch (JSONException e) { call.reject("Lista inválida"); return; }
        if (u.isEmpty()) { call.reject("Nada para enviar"); return; }
        Intent i = new Intent(u.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE).setType(u.size() == 1 ? call.getString("mime", "*/*") : "*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        if (u.size() == 1) i.putExtra(Intent.EXTRA_STREAM, u.get(0)); else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, u);
        ClipData c = ClipData.newRawUri("Refrigeração Lab", u.get(0)); for (int k = 1; k < u.size(); k++) c.addItem(new ClipData.Item(u.get(k))); i.setClipData(c);
        try { getActivity().startActivity(Intent.createChooser(i, "Enviar relatório")); call.resolve(); } catch (RuntimeException e) { call.reject("Não abriu o envio: " + e.getMessage()); }
    }
}
