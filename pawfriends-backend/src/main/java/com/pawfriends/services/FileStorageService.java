package com.pawfriends.services;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Iterator;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

// Saves an uploaded pet photo into the "uploads" folder and returns its URL path.
//
// The file the browser sends is never stored as it is:
//  1. the first bytes must really be a JPG, PNG or WEBP (the "Content-Type" the browser claims is not trusted);
//  2. the picture is opened, turned the right way up, made at most 1600 px wide/tall and saved again as a JPG.
// Saving it again throws away everything hidden inside the file: above all the GPS position
// a phone writes into a photo (EXIF), which would show where the family lives.
@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    public static final int MAX_SIDE = 1600;
    private static final long MAX_PIXELS = 40_000_000L;      // 40 megapixels: bigger is refused before it is opened
    private static final String NOT_A_PHOTO = "Only JPG, PNG or WEBP photos are allowed";
    private static final Pattern OWN_FILE = Pattern.compile("^/uploads/([0-9a-f-]{36}\\.(jpg|png|webp))$");

    private static final Object ONE_AT_A_TIME = new Object();    // opening a big photo needs memory: one at a time

    static {
        ImageIO.setUseCache(false);      // work in memory, no temp files
    }

    @Value("${app.upload-dir}")
    private String uploadDir;

    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a photo");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a photo");
        }
        if (!looksLikePhoto(bytes)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, NOT_A_PHOTO);
        }

        byte[] jpg;
        synchronized (ONE_AT_A_TIME) {
            jpg = toCleanJpeg(bytes);
        }
        try {
            Path folder = Paths.get(uploadDir).toAbsolutePath();
            Files.createDirectories(folder);
            String name = UUID.randomUUID() + ".jpg";      // random file name, no clashes
            Files.write(folder.resolve(name), jpg);
            return "/uploads/" + name;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the photo");
        }
    }

    // removes one of our own uploads (a photo the owner took off a listing). Sample photos and links are left alone.
    public void delete(String url) {
        if (url == null) return;
        Matcher m = OWN_FILE.matcher(url);
        if (!m.matches()) return;
        try {
            Files.deleteIfExists(Paths.get(uploadDir).toAbsolutePath().resolve(m.group(1)));
        } catch (IOException e) {
            log.warn("Could not delete {}: {}", url, e.getMessage());
        }
    }

    // the real first bytes of the three kinds we take
    static boolean looksLikePhoto(byte[] b) {
        if (b.length >= 3 && u(b, 0) == 0xFF && u(b, 1) == 0xD8 && u(b, 2) == 0xFF) return true;                 // JPG
        if (b.length >= 8 && u(b, 0) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && u(b, 4) == 0x0D && u(b, 5) == 0x0A && u(b, 6) == 0x1A && u(b, 7) == 0x0A) return true;        // PNG
        return b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';                                   // WEBP
    }

    // open -> turn upright -> shrink -> white background -> JPG bytes with nothing else inside
    static byte[] toCleanJpeg(byte[] bytes) {
        BufferedImage src;
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, NOT_A_PHOTO);
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(in, true, true);
                int w = reader.getWidth(0);
                int h = reader.getHeight(0);
                if (w < 1 || h < 1 || (long) w * h > MAX_PIXELS) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This photo is too large. Please choose a smaller one.");
                }
                // a very big photo is read at every 2nd / 3rd ... pixel, so it never fills the memory
                ImageReadParam param = reader.getDefaultReadParam();
                int step = Math.max(1, Math.max(w, h) / MAX_SIDE);
                param.setSourceSubsampling(step, step, 0, 0);
                src = reader.read(0, param);
            } finally {
                reader.dispose();
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            // broken file, or a kind of JPG Java cannot open
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "We could not open this photo. Please try another one.");
        }
        if (src == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, NOT_A_PHOTO);
        }

        int w = src.getWidth();
        int h = src.getHeight();
        int turn = exifOrientation(bytes);              // phones save the picture sideways and note "turn me"
        boolean sideways = turn >= 5;
        double scale = Math.min(1.0, (double) MAX_SIDE / Math.max(w, h));
        int outW = Math.max(1, (int) Math.round((sideways ? h : w) * scale));
        int outH = Math.max(1, (int) Math.round((sideways ? w : h) * scale));

        BufferedImage out = new BufferedImage(outW, outH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        try {
            g.setColor(Color.WHITE);                    // a see-through PNG gets a white background
            g.fillRect(0, 0, outW, outH);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.scale(scale, scale);
            g.transform(upright(turn, w, h));
            g.drawImage(src, 0, 0, null);
        } finally {
            g.dispose();
        }

        try {
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
            ImageWriteParam quality = writer.getDefaultWriteParam();
            quality.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            quality.setCompressionQuality(0.85f);
            try (MemoryCacheImageOutputStream stream = new MemoryCacheImageOutputStream(buffer)) {
                writer.setOutput(stream);
                writer.write(null, new IIOImage(out, null, null), quality);     // null = no metadata at all
            } finally {
                writer.dispose();
            }
            return buffer.toByteArray();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the photo");
        }
    }

    // EXIF "Orientation" of a JPG (1 = already upright ... 8), read straight from the bytes. 1 when there is none.
    static int exifOrientation(byte[] b) {
        if (b.length < 4 || u(b, 0) != 0xFF || u(b, 1) != 0xD8) return 1;
        int p = 2;
        while (p + 4 <= b.length) {
            if (u(b, p) != 0xFF) return 1;
            int marker = u(b, p + 1);
            if (marker == 0xDA || marker == 0xD9) return 1;          // the picture data starts: no EXIF before it
            int len = (u(b, p + 2) << 8) | u(b, p + 3);
            if (len < 2) return 1;
            int end = Math.min(b.length, p + 2 + len);
            if (marker == 0xE1 && p + 10 <= end && b[p + 4] == 'E' && b[p + 5] == 'x' && b[p + 6] == 'i' && b[p + 7] == 'f') {
                int t = p + 10;                                      // the small TIFF block inside
                if (t + 8 > end) return 1;
                boolean little = b[t] == 'I' && b[t + 1] == 'I';
                if (!little && !(b[t] == 'M' && b[t + 1] == 'M')) return 1;
                long dir = t + u32(b, t + 4, little);
                if (dir + 2 > end) return 1;
                int entries = u16(b, (int) dir, little);
                for (int i = 0; i < entries; i++) {
                    long e = dir + 2 + 12L * i;
                    if (e + 12 > end) return 1;
                    if (u16(b, (int) e, little) == 0x0112) {
                        int v = u16(b, (int) e + 8, little);
                        return v >= 1 && v <= 8 ? v : 1;
                    }
                }
                return 1;
            }
            p += 2 + len;
        }
        return 1;
    }

    // how to draw a w x h picture so that it ends up the right way up
    private static AffineTransform upright(int orientation, int w, int h) {
        AffineTransform t = new AffineTransform();
        switch (orientation) {
            case 2 -> { t.scale(-1, 1); t.translate(-w, 0); }
            case 3 -> { t.translate(w, h); t.rotate(Math.PI); }
            case 4 -> { t.scale(1, -1); t.translate(0, -h); }
            case 5 -> { t.rotate(-Math.PI / 2); t.scale(-1, 1); }
            case 6 -> { t.translate(h, 0); t.rotate(Math.PI / 2); }
            case 7 -> { t.scale(-1, 1); t.translate(-h, 0); t.translate(0, w); t.rotate(3 * Math.PI / 2); }
            case 8 -> { t.translate(0, w); t.rotate(3 * Math.PI / 2); }
            default -> { }
        }
        return t;
    }

    private static int u(byte[] b, int i) {
        return b[i] & 0xFF;
    }

    private static int u16(byte[] b, int i, boolean little) {
        return little ? u(b, i) | (u(b, i + 1) << 8) : (u(b, i) << 8) | u(b, i + 1);
    }

    private static long u32(byte[] b, int i, boolean little) {
        return little ? (long) u16(b, i, true) | ((long) u16(b, i + 2, true) << 16)
                      : ((long) u16(b, i, false) << 16) | u16(b, i + 2, false);
    }
}
