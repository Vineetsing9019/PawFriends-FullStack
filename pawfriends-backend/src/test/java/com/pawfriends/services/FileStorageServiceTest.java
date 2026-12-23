package com.pawfriends.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;

class FileStorageServiceTest {

    // a 40 x 20 picture: left half red, right half blue
    private static BufferedImage redLeftBlueRight(int type) {
        BufferedImage img = new BufferedImage(40, 20, type);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, 20, 20);
        g.setColor(Color.BLUE);
        g.fillRect(20, 0, 20, 20);
        g.dispose();
        return img;
    }

    private static byte[] bytes(BufferedImage img, String format) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, format, out);
        return out.toByteArray();
    }

    // puts a phone-style EXIF block (orientation + a GPS text) right after the start of a JPG
    private static byte[] withExif(byte[] jpg, int orientation) {
        byte[] gps = "GPSLatitude=19.2183N;GPSLongitude=72.9781E".getBytes(StandardCharsets.US_ASCII);
        ByteArrayOutputStream tiff = new ByteArrayOutputStream();
        tiff.writeBytes(new byte[] { 'M', 'M', 0, 42, 0, 0, 0, 8 });                    // big-endian TIFF, first directory at 8
        tiff.writeBytes(new byte[] { 0, 1 });                                           // one entry
        tiff.writeBytes(new byte[] { 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, (byte) orientation, 0, 0 });   // Orientation
        tiff.writeBytes(new byte[] { 0, 0, 0, 0 });
        tiff.writeBytes(gps);
        int len = 2 + 6 + tiff.size();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(0xFF);
        out.write(0xD8);
        out.write(0xFF);
        out.write(0xE1);
        out.write(len >> 8);
        out.write(len & 0xFF);
        out.writeBytes(new byte[] { 'E', 'x', 'i', 'f', 0, 0 });
        out.writeBytes(tiff.toByteArray());
        out.write(jpg, 2, jpg.length - 2);
        return out.toByteArray();
    }

    private static boolean isRed(int rgb) {
        Color c = new Color(rgb);
        return c.getRed() > 180 && c.getBlue() < 90;
    }

    private static boolean isBlue(int rgb) {
        Color c = new Color(rgb);
        return c.getBlue() > 180 && c.getRed() < 90;
    }

    @Test
    void onlyRealPhotoBytesPass() throws Exception {
        assertThat(FileStorageService.looksLikePhoto(bytes(redLeftBlueRight(BufferedImage.TYPE_INT_RGB), "jpg"))).isTrue();
        assertThat(FileStorageService.looksLikePhoto(bytes(redLeftBlueRight(BufferedImage.TYPE_INT_ARGB), "png"))).isTrue();
        assertThat(FileStorageService.looksLikePhoto("RIFF\0\0\0\0WEBPVP8 ".getBytes(StandardCharsets.US_ASCII))).isTrue();
        assertThat(FileStorageService.looksLikePhoto("<html><script>alert(1)</script></html>".getBytes(StandardCharsets.US_ASCII))).isFalse();
        assertThat(FileStorageService.looksLikePhoto("<svg onload=alert(1)>".getBytes(StandardCharsets.US_ASCII))).isFalse();
        assertThat(FileStorageService.looksLikePhoto("GIF89a".getBytes(StandardCharsets.US_ASCII))).isFalse();
        assertThat(FileStorageService.looksLikePhoto(new byte[0])).isFalse();
    }

    @Test
    void theSavedCopyHasNoExifAndNoGpsInside() throws Exception {
        byte[] phonePhoto = withExif(bytes(redLeftBlueRight(BufferedImage.TYPE_INT_RGB), "jpg"), 1);
        assertThat(new String(phonePhoto, StandardCharsets.ISO_8859_1)).contains("Exif").contains("GPSLatitude=19.2183N");

        byte[] saved = FileStorageService.toCleanJpeg(phonePhoto);

        String text = new String(saved, StandardCharsets.ISO_8859_1);
        assertThat(text).doesNotContain("Exif").doesNotContain("GPSLatitude").doesNotContain("19.2183");
        BufferedImage img = ImageIO.read(new ByteArrayInputStream(saved));
        assertThat(img.getWidth()).isEqualTo(40);
        assertThat(img.getHeight()).isEqualTo(20);
        assertThat(isRed(img.getRGB(8, 10))).isTrue();
        assertThat(isBlue(img.getRGB(32, 10))).isTrue();
    }

    @Test
    void aSidewaysPhonePhotoIsTurnedUprightBeforeTheNoteIsThrownAway() throws Exception {
        byte[] jpg = bytes(redLeftBlueRight(BufferedImage.TYPE_INT_RGB), "jpg");
        assertThat(FileStorageService.exifOrientation(jpg)).isEqualTo(1);
        assertThat(FileStorageService.exifOrientation(withExif(jpg, 6))).isEqualTo(6);

        // 6 = "turn me a quarter clockwise": the left (red) side becomes the top
        BufferedImage six = ImageIO.read(new ByteArrayInputStream(FileStorageService.toCleanJpeg(withExif(jpg, 6))));
        assertThat(six.getWidth()).isEqualTo(20);
        assertThat(six.getHeight()).isEqualTo(40);
        assertThat(isRed(six.getRGB(10, 8))).isTrue();
        assertThat(isBlue(six.getRGB(10, 32))).isTrue();

        // 8 = a quarter the other way: red at the bottom
        BufferedImage eight = ImageIO.read(new ByteArrayInputStream(FileStorageService.toCleanJpeg(withExif(jpg, 8))));
        assertThat(eight.getHeight()).isEqualTo(40);
        assertThat(isBlue(eight.getRGB(10, 8))).isTrue();
        assertThat(isRed(eight.getRGB(10, 32))).isTrue();

        // 3 = upside down: red on the right
        BufferedImage three = ImageIO.read(new ByteArrayInputStream(FileStorageService.toCleanJpeg(withExif(jpg, 3))));
        assertThat(three.getWidth()).isEqualTo(40);
        assertThat(isBlue(three.getRGB(8, 10))).isTrue();
        assertThat(isRed(three.getRGB(32, 10))).isTrue();
    }

    @Test
    void aBigPhotoIsMadeSmallerAndASeeThroughPngGetsAWhiteBackground() throws Exception {
        BufferedImage big = new BufferedImage(5000, 2500, BufferedImage.TYPE_INT_RGB);
        BufferedImage saved = ImageIO.read(new ByteArrayInputStream(FileStorageService.toCleanJpeg(bytes(big, "jpg"))));
        assertThat(saved.getWidth()).isEqualTo(FileStorageService.MAX_SIDE);
        assertThat(saved.getHeight()).isEqualTo(800);

        BufferedImage clear = new BufferedImage(30, 30, BufferedImage.TYPE_INT_ARGB);     // fully see-through
        BufferedImage onWhite = ImageIO.read(new ByteArrayInputStream(FileStorageService.toCleanJpeg(bytes(clear, "png"))));
        Color c = new Color(onWhite.getRGB(15, 15));
        assertThat(c.getRed()).isGreaterThan(240);
        assertThat(c.getGreen()).isGreaterThan(240);
        assertThat(c.getBlue()).isGreaterThan(240);
    }

    @Test
    void aFileThatOnlyStartsLikeAPhotoIsRefused() {
        byte[] fake = new byte[200];
        fake[0] = (byte) 0xFF;
        fake[1] = (byte) 0xD8;
        fake[2] = (byte) 0xFF;

        assertThatThrownBy(() -> FileStorageService.toCleanJpeg(fake)).hasMessageContaining("photo");
    }
}
