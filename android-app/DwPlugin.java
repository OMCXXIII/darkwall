package br.darkwall.app;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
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
