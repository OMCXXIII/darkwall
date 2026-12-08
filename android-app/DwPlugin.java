package br.darkwall.app;

import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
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
    public void apply(PluginCall call) {
        String url = call.getString("url");
        String type = call.getString("type", "mp4");
        if (url == null || !url.startsWith("https://")) {
            call.reject("Link inválido (precisa ser https).");
            return;
        }
        new Thread(() -> {
            try {
                Context c = getContext();
                String name = "wall_" + System.currentTimeMillis() + "." + ("gif".equals(type) ? "gif" : "video");
                File out = new File(c.getFilesDir(), name);
                HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
                con.setConnectTimeout(20000);
                con.setReadTimeout(30000);
                if (con.getResponseCode() != 200) throw new Exception("HTTP " + con.getResponseCode());
                try (InputStream in = con.getInputStream(); OutputStream os = new FileOutputStream(out)) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
                }
                c.getSharedPreferences("dw", Context.MODE_PRIVATE).edit()
                        .putString("file", name).putString("type", type).apply();
                Intent i = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
                i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, new ComponentName(c, DwService.class));
                getActivity().startActivity(i);
                call.resolve();
            } catch (Exception e) {
                call.reject("Não foi possível aplicar: " + e.getMessage());
            }
        }).start();
    }
}
