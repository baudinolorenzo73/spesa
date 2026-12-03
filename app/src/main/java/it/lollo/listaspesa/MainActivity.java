package it.lollo.listaspesa;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.documentfile.provider.DocumentFile;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Lista della Spesa - guscio Android (WebView). by Lollo ®2026
 *
 * Carica l'app web dagli asset (offline) e le dà un ponte "NativeStore":
 *  - leggi/salva: i file di dati (lista, storico, menu, impostazioni) nella cartella scelta dall'utente
 *    (selettore di cartelle di Android) oppure, finché non ne scegli una, nella memoria dell'app;
 *  - fileInizia/fileAggiungi/fileFine: salva Excel, PDF, DOCX, JSON in Download/ListaSpesa;
 *  - stampa: finestra di stampa di Android.
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String URL_APP = "https://" + HOST + "/assets/www/index.html";
    private static final int RC_CARTELLA = 41;
    private static final String PREFS = "listaspesa";
    private static final String K_ALBERO = "albero_uri";
    private static final String K_EXPORT = "cartella_download";

    private WebView web;
    private OutputStream fileOut;   // file in corso di salvataggio (download)

    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);

        FrameLayout radice = new FrameLayout(this);
        radice.setBackgroundColor(Color.parseColor("#059669"));
        web = new WebView(this);
        radice.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(radice);

        // Android 15: l'app disegna sotto le barre di sistema, quindi si aggiunge lo spazio dei loro bordi
        radice.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));   // link esterni: nel browser
                } catch (Exception e) {
                    // nessuna app per aprirlo: si ignora
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Ponte(), "NativeStore");
        web.loadUrl(URL_APP);
    }

    // ---------- tasto Indietro: prima chiude le finestre dell'app, poi esce ----------
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.indietroAndroid ? window.indietroAndroid() : false)", valore -> {
            if (!"true".equals(valore)) finish();
        });
    }

    // ---------- cartella dei dati ----------
    private boolean nomeValido(String n) {
        return "lista".equals(n) || "storico".equals(n) || "menu".equals(n) || "impostazioni".equals(n) || "note".equals(n);
    }

    private DocumentFile cartellaScelta() {
        String uri = getSharedPreferences(PREFS, MODE_PRIVATE).getString(K_ALBERO, null);
        if (uri == null) return null;
        try {
            DocumentFile d = DocumentFile.fromTreeUri(this, Uri.parse(uri));
            if (d != null && d.exists() && d.canWrite()) return d;
        } catch (Exception e) {
            // permesso perso o cartella cancellata: si torna alla memoria dell'app
        }
        return null;
    }

    private File cartellaInterna() {
        File d = new File(getFilesDir(), "dati");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    private String leggiTutto(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    private String leggiDati(String nome) {
        if (!nomeValido(nome)) return null;
        try {
            InputStream in;
            DocumentFile dir = cartellaScelta();
            if (dir != null) {
                DocumentFile f = dir.findFile(nome + ".json");
                if (f == null || !f.isFile()) return null;
                in = getContentResolver().openInputStream(f.getUri());
            } else {
                File f = new File(cartellaInterna(), nome + ".json");
                if (!f.exists()) return null;
                in = new FileInputStream(f);
            }
            if (in == null) return null;
            try {
                return leggiTutto(in);
            } finally {
                in.close();
            }
        } catch (Exception e) {
            return null;
        }
    }

    private boolean scriviDati(String nome, String testo) {
        if (!nomeValido(nome) || testo == null) return false;
        byte[] dati = testo.getBytes(StandardCharsets.UTF_8);
        try {
            DocumentFile dir = cartellaScelta();
            if (dir != null) {
                DocumentFile f = dir.findFile(nome + ".json");
                if (f == null) f = dir.createFile("application/json", nome + ".json");
                if (f == null) return false;
                OutputStream o = getContentResolver().openOutputStream(f.getUri(), "wt");
                if (o == null) return false;
                try {
                    o.write(dati);
                } finally {
                    o.close();
                }
            } else {
                // scrittura atomica: file temporaneo, poi rinomina
                File d = cartellaInterna();
                File tmp = new File(d, nome + ".json.tmp");
                FileOutputStream o = new FileOutputStream(tmp);
                try {
                    o.write(dati);
                    o.getFD().sync();
                } finally {
                    o.close();
                }
                if (!tmp.renameTo(new File(d, nome + ".json"))) return false;
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private String descrizioneCartella() {
        DocumentFile d = cartellaScelta();
        if (d != null && d.getName() != null) return d.getName();
        return "dati nell'app";
    }

    private String cartellaDownload() {
        String nome = getSharedPreferences(PREFS, MODE_PRIVATE).getString(K_EXPORT, "ListaSpesa");
        return nome != null && nome.matches("[\\p{L}\\p{N} _-]{1,48}") ? nome : "ListaSpesa";
    }

    @Override
    protected void onActivityResult(int richiesta, int esito, Intent dati) {
        super.onActivityResult(richiesta, esito, dati);
        if (richiesta != RC_CARTELLA || esito != RESULT_OK || dati == null || dati.getData() == null) return;
        Uri u = dati.getData();
        try {
            getContentResolver().takePersistableUriPermission(u,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception e) {
            avviso("Permesso sulla cartella non concesso");
            return;
        }
        getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(K_ALBERO, u.toString()).apply();
        web.evaluateJavascript("window.cartellaScelta && window.cartellaScelta()", null);
    }

    private void avviso(final String testo) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, testo, Toast.LENGTH_LONG).show());
    }

    private void chiudiFile() {
        if (fileOut != null) {
            try {
                fileOut.close();
            } catch (IOException e) {
                // niente da fare
            }
            fileOut = null;
        }
    }

    // ---------- ponte verso la pagina: window.NativeStore ----------
    private class Ponte {

        @JavascriptInterface
        public String leggi(String nome) {
            return leggiDati(nome);
        }

        @JavascriptInterface
        public boolean salva(String nome, String testo) {
            return scriviDati(nome, testo);
        }

        @JavascriptInterface
        public String cartella() {
            return descrizioneCartella();
        }

        @JavascriptInterface
        public boolean impostaCartellaDownload(String nome) {
            if (nome == null || !nome.matches("[\\p{L}\\p{N} _-]{1,48}")) return false;
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(K_EXPORT, nome).apply();
            return true;
        }

        @JavascriptInterface
        public void scegliCartella() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
                startActivityForResult(i, RC_CARTELLA);
            });
        }

        // Salvataggio di un file nella sottocartella scelta di Download.
        @JavascriptInterface
        public boolean fileInizia(String nome, String mime) {
            chiudiFile();
            try {
                String pulito = nome.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, pulito);
                    v.put(MediaStore.Downloads.MIME_TYPE, mime);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/" + cartellaDownload());
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    fileOut = (u == null) ? null : getContentResolver().openOutputStream(u);
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir != null) {
                        dir.mkdirs();
                        fileOut = new FileOutputStream(new File(dir, pulito));
                    }
                }
            } catch (Exception e) {
                fileOut = null;
            }
            return fileOut != null;
        }

        @JavascriptInterface
        public boolean fileAggiungi(String base64) {
            if (fileOut == null) return false;
            try {
                fileOut.write(Base64.decode(base64, Base64.DEFAULT));
                return true;
            } catch (Exception e) {
                chiudiFile();
                return false;
            }
        }

        @JavascriptInterface
        public boolean fileFine() {
            if (fileOut == null) {
                avviso("Salvataggio del file non riuscito");
                return false;
            }
            chiudiFile();
            return true;
        }

        @JavascriptInterface
        public void stampa() {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                PrintDocumentAdapter adattatore = web.createPrintDocumentAdapter("Lista della spesa");
                pm.print("Lista della spesa", adattatore,
                        new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            });
        }
    }
}
