package br.darkwall.app;

import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.drawable.AnimatedImageDrawable;
import android.graphics.drawable.Drawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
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
        /** Ampliação extra do modo "com profundidade": dá folga para a foto se mexer sem mostrar borda. */
        private static final float PARALLAX_ZOOM = 1.06f;

        private final Handler handler = new Handler(Looper.getMainLooper());
        private final Paint photoPaint = new Paint(Paint.FILTER_BITMAP_FLAG);
        private SharedPreferences prefs;
        private MediaPlayer player;
        private Drawable gif;
        private Bitmap photo;
        private boolean ready;
        // parallax: leitura suavizada, posição neutra e deslocamento (-1 a 1)
        private float fx, fy, bx, by, ox, oy;
        private boolean first = true;
        private final SensorEventListener tilt = new SensorEventListener() {
            @Override
            public void onSensorChanged(SensorEvent e) {
                if (first) { fx = bx = e.values[0]; fy = by = e.values[1]; first = false; }
                fx += (e.values[0] - fx) * 0.12f;
                fy += (e.values[1] - fy) * 0.12f;
                // a posição neutra acompanha devagar o jeito que a pessoa segura o aparelho
                bx += (fx - bx) * 0.01f;
                by += (fy - by) * 0.01f;
                float nx = Math.max(-1f, Math.min(1f, (fx - bx) / 3f));
                float ny = Math.max(-1f, Math.min(1f, (fy - by) / 3f));
                if (Math.abs(nx - ox) + Math.abs(ny - oy) > 0.004f) {
                    ox = nx;
                    oy = ny;
                    if (photo != null && isVisible()) drawPhoto();
                }
            }
            @Override
            public void onAccuracyChanged(Sensor sensor, int accuracy) { }
        };

        private void sensor(boolean on) {
            SensorManager sm = (SensorManager) getSystemService(SENSOR_SERVICE);
            sm.unregisterListener(tilt);
            if (!on || photo == null || !prefs.getBoolean("motion", false)) return;
            Sensor a = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            first = true;
            if (a != null) sm.registerListener(tilt, a, SensorManager.SENSOR_DELAY_GAME);
        }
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
            if (ready && "motion".equals(key)) {
                ox = oy = 0;
                sensor(isVisible());
                draw();
            }
        }

        private void load() {
            release();
            ready = true;
            String name = prefs.getString("file", null);
            if (name == null) return;
            File f = new File(getFilesDir(), name);
            String type = prefs.getString("type", "mp4");
            try {
                if ("image".equals(type)) {
                    if (Build.VERSION.SDK_INT >= 28) {
                        // ImageDecoder respeita a rotação das fotos da câmera
                        photo = ImageDecoder.decodeBitmap(ImageDecoder.createSource(f), (d, info, src) -> {
                            int max = Math.max(info.getSize().getWidth(), info.getSize().getHeight());
                            int sample = 1;
                            while (max / sample > 2560) sample *= 2;
                            d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                            d.setTargetSampleSize(sample);
                        });
                    } else {
                        BitmapFactory.Options o = new BitmapFactory.Options();
                        o.inJustDecodeBounds = true;
                        BitmapFactory.decodeFile(f.getAbsolutePath(), o);
                        int sample = 1;
                        while (Math.max(o.outWidth, o.outHeight) / sample > 2560) sample *= 2;
                        o.inJustDecodeBounds = false;
                        o.inSampleSize = sample;
                        photo = BitmapFactory.decodeFile(f.getAbsolutePath(), o);
                    }
                    sensor(isVisible());
                    draw();
                } else if ("gif".equals(type)) {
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
            if (!isVisible()) return;
            if (photo != null) {
                drawPhoto();
                return;
            }
            if (gif == null || Build.VERSION.SDK_INT < 28) return;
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

        /**
         * A foto preenche a tela inteira, igual ao vídeo e ao GIF (o excedente de um dos eixos é recortado).
         * Imagem fixa: foto centralizada. Com profundidade: foto um pouco maior (PARALLAX_ZOOM) e a inclinação
         * move dentro dessa folga, então nunca aparece borda nem faixa preta.
         */
        private void drawPhoto() {
            Bitmap p = photo;
            if (p == null) return;
            Canvas c = null;
            try {
                c = getSurfaceHolder().getSurface().lockHardwareCanvas();
                float cw = c.getWidth(), ch = c.getHeight();
                boolean motion = prefs.getBoolean("motion", true);
                float s = Math.max(cw / p.getWidth(), ch / p.getHeight());
                if (motion) s *= PARALLAX_ZOOM;
                float w = p.getWidth() * s, h = p.getHeight() * s;
                // folga de cada lado: com ox/oy entre -1 e 1 a foto continua cobrindo a tela toda
                float ovX = (w - cw) / 2f, ovY = (h - ch) / 2f;
                float x = -ovX + (motion ? ox * ovX : 0f);
                float y = -ovY - (motion ? oy * ovY : 0f);
                c.drawColor(0xFF000000);
                c.drawBitmap(p, null, new RectF(x, y, x + w, y + h), photoPaint);
            } catch (Exception e) {
                Log.e("DarkWall", "falha ao desenhar a foto", e);
            } finally {
                if (c != null) {
                    try {
                        getSurfaceHolder().getSurface().unlockCanvasAndPost(c);
                    } catch (Exception ignored) { }
                }
            }
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            if (player != null) {
                try {
                    if (visible) player.start(); else player.pause();
                } catch (IllegalStateException ignored) { }
            }
            sensor(visible);
            if (visible) draw(); else handler.removeCallbacks(frame);
        }

        private void release() {
            handler.removeCallbacks(frame);
            if (player != null) { player.release(); player = null; }
            gif = null;
            photo = null;
            sensor(false);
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
