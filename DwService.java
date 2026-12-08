package br.darkwall.app;

import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.drawable.AnimatedImageDrawable;
import android.graphics.drawable.Drawable;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.service.wallpaper.WallpaperService;
import android.util.Log;
import android.view.SurfaceHolder;
import java.io.File;

public class DwService extends WallpaperService {
    @Override
    public Engine onCreateEngine() {
        return new DwEngine();
    }

    class DwEngine extends Engine implements SharedPreferences.OnSharedPreferenceChangeListener {
        private final Handler handler = new Handler(Looper.getMainLooper());
        private SharedPreferences prefs;
        private MediaPlayer player;
        private Drawable gif;
        private boolean ready;
        private final Runnable frame = this::draw;

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            prefs = getSharedPreferences("dw", MODE_PRIVATE);
            prefs.registerOnSharedPreferenceChangeListener(this);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder h, int format, int w, int height) {
            super.onSurfaceChanged(h, format, w, height);
            load();
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences p, String key) {
            if (ready && "file".equals(key)) load();
        }

        private void load() {
            release();
            ready = true;
            String name = prefs.getString("file", null);
            if (name == null) return;
            File f = new File(getFilesDir(), name);
            try {
                if ("gif".equals(prefs.getString("type", "mp4"))) {
                    if (Build.VERSION.SDK_INT < 28) return;
                    gif = ImageDecoder.decodeDrawable(ImageDecoder.createSource(f));
                    if (gif instanceof AnimatedImageDrawable) ((AnimatedImageDrawable) gif).start();
                    draw();
                } else {
                    player = new MediaPlayer();
                    player.setDataSource(f.getAbsolutePath());
                    player.setSurface(getSurfaceHolder().getSurface());
                    player.setLooping(true);
                    player.setVolume(0f, 0f);
                    player.setOnPreparedListener(mp -> {
                        mp.setVideoScalingMode(MediaPlayer.VIDEO_SCALING_MODE_SCALE_TO_FIT_WITH_CROPPING);
                        if (isVisible()) mp.start();
                    });
                    player.prepareAsync();
                }
            } catch (Exception e) {
                Log.e("DarkWall", "falha ao carregar", e);
            }
        }

        private void draw() {
            handler.removeCallbacks(frame);
            if (gif == null || !isVisible() || Build.VERSION.SDK_INT < 28) return;
            Canvas c = getSurfaceHolder().getSurface().lockHardwareCanvas();
            try {
                float s = Math.max((float) c.getWidth() / gif.getIntrinsicWidth(),
                        (float) c.getHeight() / gif.getIntrinsicHeight());
                c.drawColor(0xFF000000);
                c.translate((c.getWidth() - gif.getIntrinsicWidth() * s) / 2,
                        (c.getHeight() - gif.getIntrinsicHeight() * s) / 2);
                c.scale(s, s);
                gif.setBounds(0, 0, gif.getIntrinsicWidth(), gif.getIntrinsicHeight());
                gif.draw(c);
            } finally {
                getSurfaceHolder().getSurface().unlockCanvasAndPost(c);
            }
            handler.postDelayed(frame, 33);
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            if (player != null) {
                try {
                    if (visible) player.start(); else player.pause();
                } catch (IllegalStateException ignored) { }
            }
            if (visible) draw(); else handler.removeCallbacks(frame);
        }

        private void release() {
            handler.removeCallbacks(frame);
            if (player != null) { player.release(); player = null; }
            gif = null;
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder h) {
            ready = false;
            release();
            super.onSurfaceDestroyed(h);
        }

        @Override
        public void onDestroy() {
            prefs.unregisterOnSharedPreferenceChangeListener(this);
            release();
            super.onDestroy();
        }
    }
}
