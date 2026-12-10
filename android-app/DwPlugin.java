package br.darkwall.app;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.ContentValues;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "DwWallpaper")
public class DwPlugin extends Plugin {
    private static final int MAX_STUDIO_IMAGE_BYTES = 25 * 1024 * 1024;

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

        // O Studio trabalha com uma imagem Blob local. Aceita somente imagens raster
        // conhecidas em Data URL Base64, sem abrir acesso a esquemas arbitrários.
        if (url != null && (url.startsWith("data:image/") || url.startsWith("data:video/"))) {
            try {
                String[] parts = url.split(",", 2);
                if (parts.length != 2 || !parts[0].endsWith(";base64")) {
                    call.reject("Formato do Studio inválido.");
                    return;
                }
                boolean isImage = parts[0].matches("data:image/(png|jpeg|webp);base64");
                boolean isMp4 = parts[0].matches("data:video/mp4;base64");
                if (!isImage && !isMp4) {
                    call.reject("O Studio aceita imagens PNG/JPEG/WebP e vídeos MP4 para wallpaper.");
                    return;
                }
                byte[] bytes = Base64.decode(parts[1], Base64.DEFAULT);
                int maxBytes = isImage ? MAX_STUDIO_IMAGE_BYTES : 90 * 1024 * 1024;
                if (bytes.length == 0 || bytes.length > maxBytes) {
                    call.reject(isImage ? "A imagem precisa ter até 25 MB." : "O vídeo precisa ter até 90 MB.");
                    return;
                }
                new Thread(() -> {
                    try {
                        if (isImage) {
                            // Foto aplicada pelo Studio começa sempre estática.
                            getContext().getSharedPreferences("dw", Context.MODE_PRIVATE)
                                    .edit().putBoolean("motion", false).apply();
                        }
                        save(new ByteArrayInputStream(bytes), isImage ? "image" : "video");
                        call.resolve();
                    } catch (Exception e) {
                        call.reject("Não foi possível aplicar o arquivo: " + e.getMessage());
                    }
                }).start();
            } catch (IllegalArgumentException e) {
                call.reject("Arquivo do Studio inválido.");
            }
            return;
        }

        // Mantém o fluxo existente de wallpapers hospedados por HTTPS.
        if (url == null || !url.startsWith("https://")) {
            call.reject("Link inválido (precisa ser https).");
            return;
        }
        new Thread(() -> {
            try {
                HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
                con.setConnectTimeout(20000);
                con.setReadTimeout(30000);
                if (con.getResponseCode() != 200) throw new Exception("HTTP " + con.getResponseCode());
                save(con.getInputStream(), type);
                call.resolve();
            } catch (Exception e) {
                call.reject("Não foi possível aplicar: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void pickVideo(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("video/*");
        startActivityForResult(call, intent, "videoPicked");
    }

    @ActivityCallback
    private void videoPicked(PluginCall call, ActivityResult result) {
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
            File temp = null;
            try {
                String name = "video-" + System.currentTimeMillis() + ".mp4";
                String mime = getContext().getContentResolver().getType(uri);
                try (android.database.Cursor cursor = getContext().getContentResolver().query(
                        uri, new String[]{android.provider.OpenableColumns.DISPLAY_NAME},
                        null, null, null)) {
                    if (cursor != null && cursor.moveToFirst()) {
                        int index = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME);
                        if (index >= 0 && cursor.getString(index) != null) name = cursor.getString(index);
                    }
                }
                String ext = name.contains(".") ? name.substring(name.lastIndexOf('.')) : ".mp4";
                String safe = "dw_studio_video_" + System.currentTimeMillis() + ext.replaceAll("[^a-zA-Z0-9.]", "");
                temp = new File(getContext().getCacheDir(), safe);
                long total = 0;
                try (InputStream in = getContext().getContentResolver().openInputStream(uri);
                     OutputStream out = new FileOutputStream(temp)) {
                    if (in == null) throw new Exception("Não foi possível ler o vídeo selecionado.");
                    byte[] buffer = new byte[65536];
                    int count;
                    while ((count = in.read(buffer)) > 0) {
                        total += count;
                        if (total > 500L * 1024L * 1024L) throw new Exception("O vídeo ultrapassa 500 MB.");
                        out.write(buffer, 0, count);
                    }
                }
                JSObject picked = new JSObject();
                picked.put("path", temp.getAbsolutePath());
                picked.put("name", name);
                picked.put("size", temp.length());
                picked.put("mimeType", mime == null ? "video/mp4" : mime);
                call.resolve(picked);
            } catch (Exception e) {
                if (temp != null && temp.exists()) temp.delete();
                call.reject("Não foi possível abrir o vídeo: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void saveMedia(PluginCall call) {
        String data = call.getString("data");
        String fileName = call.getString("fileName", "DarkWall-export");
        String mimeType = call.getString("mimeType", "application/octet-stream");
        if (data == null || !data.startsWith("data:") || !data.contains(",")) {
            call.reject("Arquivo de exportação inválido.");
            return;
        }
        try {
            String[] parts = data.split(",", 2);
            if (!parts[0].endsWith(";base64")) {
                call.reject("Formato de exportação não suportado.");
                return;
            }
            byte[] bytes = Base64.decode(parts[1], Base64.DEFAULT);
            if (bytes.length == 0 || bytes.length > 90 * 1024 * 1024) {
                call.reject("O arquivo precisa ter até 90 MB.");
                return;
            }
            String safeName = fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
            new Thread(() -> {
                Uri saved = null;
                try {
                    if (Build.VERSION.SDK_INT < 29) {
                        throw new Exception("Salvar diretamente na galeria exige Android 10 ou superior. Use o compartilhamento do aparelho.");
                    }
                    boolean isImage = mimeType.startsWith("image/");
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, isImage
                            ? Environment.DIRECTORY_PICTURES + "/DarkWall Studio"
                            : Environment.DIRECTORY_DOWNLOADS + "/DarkWall Studio");
                    Uri collection = isImage
                            ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                            : MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                    saved = getContext().getContentResolver().insert(collection, values);
                    if (saved == null) throw new Exception("Não foi possível criar o arquivo no aparelho.");
                    try (OutputStream out = getContext().getContentResolver().openOutputStream(saved)) {
                        if (out == null) throw new Exception("Não foi possível gravar o arquivo.");
                        out.write(bytes);
                        out.flush();
                    }
                    JSObject result = new JSObject();
                    result.put("uri", saved.toString());
                    result.put("fileName", safeName);
                    call.resolve(result);
                } catch (Exception e) {
                    if (saved != null) {
                        try { getContext().getContentResolver().delete(saved, null, null); } catch (Exception ignored) { }
                    }
                    call.reject("Não foi possível salvar no aparelho: " + e.getMessage());
                }
            }).start();
        } catch (IllegalArgumentException e) {
            call.reject("O arquivo de exportação está corrompido.");
        }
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
        String extension = "gif".equals(type) ? "gif" : ("image".equals(type) ? "img" : "video");
        String name = "wall_" + System.currentTimeMillis() + "." + extension;
        try (InputStream in = source; OutputStream os = new FileOutputStream(new File(c.getFilesDir(), name))) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
        }
        c.getSharedPreferences("dw", Context.MODE_PRIVATE).edit()
                .putString("file", name).putString("type", type).apply();
        Intent i = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
        i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, new ComponentName(c, DwService.class));
        Activity activity = getActivity();
        activity.runOnUiThread(() -> activity.startActivity(i));
    }
}
