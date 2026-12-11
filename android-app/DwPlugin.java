package br.darkwall.app;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ContentValues;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "DwWallpaper")
public class DwPlugin extends Plugin {
    @PluginMethod
    public void getVersion(PluginCall call) {
        try {
            android.content.pm.PackageInfo info = getContext().getPackageManager()
                    .getPackageInfo(getContext().getPackageName(), 0);
            JSObject result = new JSObject();
            result.put("versionCode", info.versionCode);
            result.put("versionName", info.versionName);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Não foi possível consultar a versão: " + e.getMessage());
        }
    }

    @PluginMethod
    public void apply(PluginCall call) {
        String url = call.getString("url");
        String type = call.getString("type", "mp4");
        boolean localMp4 = url != null && url.startsWith("data:video/mp4;base64,");
        if (url == null || (!url.startsWith("https://") && !localMp4)) {
            call.reject("Link inválido. Use HTTPS ou um MP4 exportado pelo DarkWall Studio.");
            return;
        }
        new Thread(() -> {
            try {
                if (localMp4) {
                    String encoded = url.substring("data:video/mp4;base64,".length());
                    if (encoded.length() > 56_000_000) throw new Exception("Vídeo muito grande para aplicar no aparelho (máximo 40 MB).");
                    byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                    if (bytes.length == 0 || bytes.length > 40 * 1024 * 1024) throw new Exception("Vídeo muito grande ou inválido (máximo 40 MB).");
                    save(new ByteArrayInputStream(bytes), "mp4");
                } else {
                    HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
                    con.setConnectTimeout(20000);
                    con.setReadTimeout(30000);
                    if (con.getResponseCode() != 200) throw new Exception("HTTP " + con.getResponseCode());
                    save(con.getInputStream(), type);
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("Não foi possível aplicar: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void applyLocalVideo(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.trim().isEmpty()) {
            call.reject("Vídeo local inválido.");
            return;
        }
        new Thread(() -> {
            try {
                File base = getContext().getCacheDir().getCanonicalFile();
                File selected = new File(path).getCanonicalFile();
                if (!selected.getPath().startsWith(base.getPath() + File.separator) || !selected.isFile()) {
                    throw new Exception("O vídeo selecionado não está disponível no cache seguro do aplicativo.");
                }
                if (selected.length() <= 0 || selected.length() > 500L * 1024L * 1024L) {
                    throw new Exception("Vídeo vazio ou maior que 500 MB.");
                }
                String ext = "mp4";
                int dot = selected.getName().lastIndexOf('.');
                if (dot > 0) {
                    String candidate = selected.getName().substring(dot + 1).toLowerCase();
                    if (candidate.matches("mp4|webm|mov|3gp|m4v")) ext = candidate;
                }
                try (InputStream in = new java.io.FileInputStream(selected)) {
                    save(in, ext);
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("Não foi possível aplicar o vídeo escolhido: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void saveMedia(PluginCall call) {
        String data = call.getString("data");
        String name = call.getString("fileName", "darkwall-export.mp4");
        String mime = call.getString("mimeType", "video/mp4");
        if (data == null || !data.startsWith("data:") || !data.contains(";base64,")) {
            call.reject("Arquivo inválido.");
            return;
        }
        if (!("video/mp4".equals(mime) || "video/webm".equals(mime) || "image/png".equals(mime))) {
            call.reject("Formato não permitido.");
            return;
        }
        String encoded = data.substring(data.indexOf(",") + 1);
        if (encoded.length() > 56_000_000) {
            call.reject("Arquivo muito grande para salvar pelo aplicativo (máximo 40 MB).");
            return;
        }
        new Thread(() -> {
            try {
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                if (bytes.length == 0 || bytes.length > 40 * 1024 * 1024) throw new Exception("Arquivo muito grande ou inválido (máximo 40 MB).");
                String safeName = name.replaceAll("[^A-Za-z0-9._-]", "_");
                if (safeName.isEmpty()) safeName = "darkwall-export";
                JSObject result = new JSObject();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DarkWall Studio");
                    values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    android.net.Uri uri = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) throw new Exception("Não foi possível criar o arquivo em Downloads.");
                    try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
                        if (out == null) throw new Exception("Não foi possível gravar o arquivo.");
                        out.write(bytes);
                    }
                    ContentValues done = new ContentValues();
                    done.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    getContext().getContentResolver().update(uri, done, null, null);
                    result.put("uri", uri.toString());
                } else {
                    File base = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (base == null) throw new Exception("Pasta de downloads indisponível.");
                    File dir = new File(base, "DarkWall Studio");
                    if (!dir.exists() && !dir.mkdirs()) throw new Exception("Não foi possível criar a pasta.");
                    File target = new File(dir, safeName);
                    try (OutputStream out = new FileOutputStream(target)) { out.write(bytes); }
                    result.put("path", target.getAbsolutePath());
                }
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Não foi possível salvar o arquivo: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void setMotion(PluginCall call) {
        getContext().getSharedPreferences("dw", Context.MODE_PRIVATE).edit()
                .putBoolean("motion", Boolean.TRUE.equals(call.getBoolean("on", true))).apply();
        call.resolve();
    }

    @PluginMethod
    public void pick(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("image/*");
        startActivityForResult(call, i, "picked");
    }

    @PluginMethod
    public void pickVideo(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("video/*");
        startActivityForResult(call, i, "pickedVideo");
    }

    @ActivityCallback
    private void pickedVideo(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            JSObject cancelled = new JSObject();
            cancelled.put("cancelled", true);
            call.resolve(cancelled);
            return;
        }
        Uri uri = data.getData();
        new Thread(() -> {
            File copy = null;
            try {
                String name = uri.getLastPathSegment();
                try (Cursor cursor = getContext().getContentResolver().query(uri, null, null, null, null)) {
                    if (cursor != null && cursor.moveToFirst()) {
                        int column = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                        if (column >= 0) name = cursor.getString(column);
                    }
                }
                String mime = getContext().getContentResolver().getType(uri);
                if (mime == null || !mime.startsWith("video/")) mime = "video/mp4";
                String ext = "mp4";
                if (name != null && name.lastIndexOf('.') > 0) {
                    String candidate = name.substring(name.lastIndexOf('.') + 1).toLowerCase();
                    if (candidate.matches("mp4|webm|mov|3gp|m4v|mkv|avi")) ext = candidate;
                }
                if ("video/webm".equals(mime)) ext = "webm";
                else if ("video/quicktime".equals(mime)) ext = "mov";
                copy = new File(getContext().getCacheDir(), "dw-video-" + System.currentTimeMillis() + "." + ext);
                try (InputStream in = getContext().getContentResolver().openInputStream(uri);
                     OutputStream out = new FileOutputStream(copy)) {
                    if (in == null) throw new Exception("Não foi possível ler o vídeo selecionado.");
                    byte[] buffer = new byte[16384];
                    long total = 0;
                    int n;
                    while ((n = in.read(buffer)) > 0) {
                        total += n;
                        if (total > 500L * 1024L * 1024L) throw new Exception("Vídeo ultrapassa 500 MB.");
                        out.write(buffer, 0, n);
                    }
                }
                JSObject picked = new JSObject();
                picked.put("path", copy.getAbsolutePath());
                picked.put("name", name == null ? "video.mp4" : name);
                picked.put("mimeType", mime);
                picked.put("size", copy.length());
                call.resolve(picked);
            } catch (Exception e) {
                if (copy != null) copy.delete();
                call.reject("Não foi possível importar o vídeo: " + e.getMessage());
            }
        }).start();
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.resolve();
            return;
        }
        Uri uri = data.getData();
        new Thread(() -> {
            try {
                save(getContext().getContentResolver().openInputStream(uri), "image");
                call.resolve();
            } catch (Exception e) {
                call.reject("Não foi possível usar a foto: " + e.getMessage());
            }
        }).start();
    }

    private void save(InputStream source, String type) throws Exception {
        Context c = getContext();
        String name = "wall_" + System.currentTimeMillis() + "." + ("gif".equals(type) ? "gif" : "video");
        try (InputStream in = source; OutputStream os = new FileOutputStream(new File(c.getFilesDir(), name))) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
        }
        c.getSharedPreferences("dw", Context.MODE_PRIVATE).edit()
                .putString("file", name).putString("type", type).apply();
        Intent i = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
        i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, new ComponentName(c, DwService.class));
        getActivity().startActivity(i);
    }
}
