package com.marveltech.staff_backend.pdf;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;

/** Small, dependency-free PDF writer for the generated dashboard report. */
public final class ReportPdfDocument {

    private static final int PAGE_WIDTH = 595;
    private static final int PAGE_HEIGHT = 842;
    private static final int LEFT = 46;
    private static final int TOP = 792;
    private static final int FOOTER = 38;
    private static final int MAX_TEXT_CHARS = 104;

    private ReportPdfDocument() { }

    public record Line(String text, Style style) { }

    public enum Style { TITLE, SUBTITLE, SECTION, BODY, TABLE }

    public static byte[] render(List<Line> input) {
        List<Line> wrapped = input.stream().flatMap(line -> wrap(line).stream()).toList();
        List<List<Line>> pages = paginate(wrapped);
        List<String> objects = new ArrayList<>();
        objects.add("<< /Type /Catalog /Pages 2 0 R >>");
        objects.add("");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");

        List<Integer> pageIds = new ArrayList<>();
        for (int pageIndex = 0; pageIndex < pages.size(); pageIndex++) {
            int pageId = objects.size() + 1;
            int contentId = pageId + 1;
            pageIds.add(pageId);
            objects.add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PAGE_WIDTH + " " + PAGE_HEIGHT
                    + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents "
                    + contentId + " 0 R >>");

            byte[] content = pageContent(pages.get(pageIndex), pageIndex + 1, pages.size());
            objects.add("<< /Length " + content.length + " >>\nstream\n"
                    + new String(content, StandardCharsets.US_ASCII) + "\nendstream");
        }
        objects.set(1, "<< /Type /Pages /Kids [" + pageIds.stream().map(id -> id + " 0 R")
                .reduce((left, right) -> left + " " + right).orElse("") + "] /Count " + pages.size() + " >>");

        return writePdf(objects);
    }

    private static List<Line> wrap(Line line) {
        String text = toAscii(line.text()).strip();
        if (text.isEmpty()) return List.of(new Line("", line.style()));
        List<Line> wrapped = new ArrayList<>();
        while (text.length() > MAX_TEXT_CHARS) {
            int splitAt = text.lastIndexOf(' ', MAX_TEXT_CHARS);
            if (splitAt < 1) splitAt = MAX_TEXT_CHARS;
            wrapped.add(new Line(text.substring(0, splitAt), line.style()));
            text = text.substring(splitAt).stripLeading();
        }
        wrapped.add(new Line(text, line.style()));
        return wrapped;
    }

    private static List<List<Line>> paginate(List<Line> lines) {
        List<List<Line>> pages = new ArrayList<>();
        List<Line> page = new ArrayList<>();
        int y = TOP;
        for (Line line : lines) {
            int step = line.style() == Style.TITLE ? 27
                    : line.style() == Style.SECTION ? 22
                    : line.style() == Style.SUBTITLE ? 18 : 14;
            if (!page.isEmpty() && y - step < FOOTER + 22) {
                pages.add(page);
                page = new ArrayList<>();
                y = TOP;
            }
            page.add(line);
            y -= step;
        }
        if (!page.isEmpty() || pages.isEmpty()) pages.add(page);
        return pages;
    }

    private static byte[] pageContent(List<Line> lines, int pageNumber, int pageCount) {
        StringBuilder content = new StringBuilder("BT\n");
        int y = TOP;
        for (Line line : lines) {
            String font;
            int size;
            int step;
            switch (line.style()) {
                case TITLE -> { font = "F2"; size = 18; step = 27; }
                case SUBTITLE -> { font = "F1"; size = 9; step = 18; }
                case SECTION -> { font = "F2"; size = 12; step = 22; }
                case TABLE -> { font = "F3"; size = 8; step = 14; }
                default -> { font = "F1"; size = 9; step = 14; }
            }
            content.append('/').append(font).append(' ').append(size).append(" Tf\n")
                    .append("1 0 0 1 ").append(LEFT).append(' ').append(y).append(" Tm\n")
                    .append('(').append(escape(line.text())).append(") Tj\n");
            y -= step;
        }
        content.append("/F1 8 Tf\n1 0 0 1 ").append(LEFT).append(" 24 Tm\n")
                .append("(STAFF Workforce Report | Page ").append(pageNumber).append(" of ").append(pageCount)
                .append(") Tj\nET\n");
        return content.toString().getBytes(StandardCharsets.US_ASCII);
    }

    private static byte[] writePdf(List<String> objects) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        write(out, "%PDF-1.4\n");
        long[] offsets = new long[objects.size() + 1];
        for (int i = 0; i < objects.size(); i++) {
            offsets[i + 1] = out.size();
            write(out, (i + 1) + " 0 obj\n" + objects.get(i) + "\nendobj\n");
        }
        long xrefOffset = out.size();
        write(out, "xref\n0 " + (objects.size() + 1) + "\n0000000000 65535 f \n");
        for (int i = 1; i < offsets.length; i++) {
            write(out, String.format(java.util.Locale.ROOT, "%010d 00000 n \n", offsets[i]));
        }
        write(out, "trailer\n<< /Size " + (objects.size() + 1) + " /Root 1 0 R >>\nstartxref\n"
                + xrefOffset + "\n%%EOF\n");
        return out.toByteArray();
    }

    private static void write(ByteArrayOutputStream out, String text) {
        out.writeBytes(text.getBytes(StandardCharsets.US_ASCII));
    }

    private static String escape(String text) {
        return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }

    private static String toAscii(String text) {
        String normalized = Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFKD)
                .replace("–", "-").replace("—", "-").replace("’", "'")
                .replace("“", "\"").replace("”", "\"");
        return normalized.replaceAll("\\p{M}+", "").replaceAll("[^\\x20-\\x7E]", "?");
    }
}
