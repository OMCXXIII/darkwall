package br.darkwall.app;

import android.graphics.*;
import android.os.Build;
import android.util.Log;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.segmentation.subject.*;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.TimeUnit;

/** Separa a foto em duas camadas: <arquivo>.fg.png (objeto) e <arquivo>.bg.jpg (fundo preenchido). */
final class DwDepth {
    static void prepare(File f) {
        if (Build.VERSION.SDK_INT < 28) return;
        SubjectSegmenter seg = null;
        try {
            Bitmap src = ImageDecoder.decodeBitmap(ImageDecoder.createSource(f), (d, info, s) -> {
                d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                int max = Math.max(info.getSize().getWidth(), info.getSize().getHeight()), n = 1;
                while (max / n > 2048) n *= 2;
                d.setTargetSampleSize(n);
            }).copy(Bitmap.Config.ARGB_8888, false);
            seg = SubjectSegmentation.getClient(
                    new SubjectSegmenterOptions.Builder().enableForegroundBitmap().build());
            Bitmap fg = Tasks.await(seg.process(InputImage.fromBitmap(src, 0)), 30, TimeUnit.SECONDS)
                    .getForegroundBitmap();
            if (fg == null) return;
            int w = src.getWidth(), h = src.getHeight();

            // objeto pequeno demais ou ocupando quase tudo: fica o movimento simples
            Bitmap probe = Bitmap.createScaledBitmap(fg, 64, 64, true);
            int cheio = 0;
            for (int y = 0; y < 64; y++)
                for (int x = 0; x < 64; x++) if (Color.alpha(probe.getPixel(x, y)) > 128) cheio++;
            if (cheio < 120 || cheio > 3100) return;

            // abre um buraco no fundo, um pouco maior que o objeto
            Bitmap holed = src.copy(Bitmap.Config.ARGB_8888, true);
            Canvas hc = new Canvas(holed);
            Paint cut = new Paint();
            cut.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.DST_OUT));
            float r = w * 0.012f;
            for (int dx = -1; dx <= 1; dx++)
                for (int dy = -1; dy <= 1; dy++) hc.drawBitmap(fg, dx * r, dy * r, cut);

            Bitmap bg = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(bg);
            Paint smooth = new Paint(Paint.FILTER_BITMAP_FLAG);
            c.drawBitmap(fill(holed), null, new Rect(0, 0, w, h), smooth);
            c.drawBitmap(holed, 0, 0, null);

            write(bg, new File(f.getPath() + ".bg.jpg"), Bitmap.CompressFormat.JPEG);
            write(fg, new File(f.getPath() + ".fg.png"), Bitmap.CompressFormat.PNG);
        } catch (Exception | OutOfMemoryError e) {
            Log.w("DarkWall", "sem camadas, usando movimento simples", e);
        } finally {
            if (seg != null) seg.close();
        }
    }

    /** Preenche o buraco espalhando as cores vizinhas numa versão pequena da imagem. */
    private static Bitmap fill(Bitmap holed) {
        int w = 96, h = Math.max(1, 96 * holed.getHeight() / holed.getWidth());
        Bitmap s = Bitmap.createScaledBitmap(holed, w, h, true);
        int[] p = new int[w * h];
        s.getPixels(p, 0, w, 0, 0, w, h);
        boolean falta = true;
        for (int pass = 0; falta && pass < w + h; pass++) {
            falta = false;
            int[] q = p.clone();
            for (int i = 0; i < p.length; i++) {
                if (Color.alpha(p[i]) > 240) { q[i] = p[i] | 0xFF000000; continue; }
                int x = i % w, y = i / w, n = 0, rr = 0, g = 0, b = 0;
                int[] viz = {x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1};
                for (int j : viz) {
                    if (j < 0 || Color.alpha(p[j]) <= 240) continue;
                    rr += Color.red(p[j]); g += Color.green(p[j]); b += Color.blue(p[j]); n++;
                }
                if (n > 0) q[i] = Color.rgb(rr / n, g / n, b / n);
                else falta = true;
            }
            p = q;
        }
        return Bitmap.createBitmap(p, w, h, Bitmap.Config.ARGB_8888);
    }

    private static void write(Bitmap b, File f, Bitmap.CompressFormat t) throws Exception {
        try (FileOutputStream o = new FileOutputStream(f)) {
            b.compress(t, 92, o);
        }
    }
}
