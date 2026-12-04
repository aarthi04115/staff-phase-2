package com.marveltech.staff_backend.pdf;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Dependency-free Enterprise PDF 1.4 renderer supporting:
 * - Proportional Helvetica / Helvetica-Bold typography
 * - KPI card grids, callout boxes, horizontal bar charts
 * - Real proportional tables with wrapped cells, right-aligned numerics, and alternating row shading
 * - Automatic pagination with keep-together blocks and consistent headers/footers
 */
public final class ReportPdfDocument {

    public static final float PAGE_WIDTH = 595f;
    public static final float PAGE_HEIGHT = 842f;
    public static final float MARGIN_LEFT = 42f;
    public static final float MARGIN_RIGHT = 42f;
    public static final float CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 511pt
    public static final float TOP_Y = 796f;
    public static final float BOTTOM_Y = 46f;

    // Enterprise Palette (White, Charcoal, Neutral Grey, Soft Purple Accent)
    private static final String C_CHARCOAL = "0.161 0.165 0.176";   // #292A2D
    private static final String C_MUTED    = "0.467 0.467 0.467";   // #777777
    private static final String C_ACCENT   = "0.439 0.325 0.639";   // #7053A3
    private static final String C_ACCENT_LT= "0.918 0.890 0.957";   // #EAE3F4
    private static final String C_BG_GREY  = "0.965 0.961 0.949";   // #F6F5F2
    private static final String C_BORDER   = "0.890 0.878 0.847";   // #E3E0D8
    private static final String C_WHITE    = "1 1 1";

    private ReportPdfDocument() { }

    public record KpiCard(String label, String value, String note) { }

    public record BarItem(String label, float value, float maxValue, String valueText) { }

    public record TableCol(String header, float widthPt, boolean rightAlign) { }

    public sealed interface Block permits
            HeaderBlock, SectionBlock, KpiGridBlock, BarChartBlock, TableBlock, CalloutBlock, BulletListBlock, PageBreakBlock { }

    public record HeaderBlock(String title, String subtitle, String rightMeta) implements Block { }
    public record SectionBlock(String title, String subtitle) implements Block { }
    public record KpiGridBlock(List<KpiCard> cards) implements Block { }
    public record BarChartBlock(String title, List<BarItem> items) implements Block { }
    public record TableBlock(String title, List<TableCol> cols, List<List<String>> rows) implements Block { }
    public record CalloutBlock(String title, String subtitle, List<String> lines) implements Block { }
    public record BulletListBlock(List<String> items) implements Block { }
    public record PageBreakBlock() implements Block { }

    // Legacy line support for existing unit tests
    public record Line(String text, Style style) { }
    public enum Style { TITLE, SUBTITLE, SECTION, BODY, TABLE, PAGE_BREAK }
    public record Column(String header, int widthChars, boolean rightAlign) { }

    public static byte[] renderBlocks(List<Block> blocks) {
        List<StringBuilder> pages = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        float y = TOP_Y;

        for (Block block : blocks) {
            if (block instanceof PageBreakBlock) {
                if (cur.length() > 0) {
                    pages.add(cur);
                    cur = new StringBuilder();
                    y = TOP_Y;
                }
                continue;
            }
            float h = estimateHeight(block);
            if (y - h < BOTTOM_Y && cur.length() > 0) {
                pages.add(cur);
                cur = new StringBuilder();
                y = TOP_Y;
            }
            y = drawBlock(cur, block, y);
        }
        if (cur.length() > 0 || pages.isEmpty()) {
            pages.add(cur);
        }

        return buildPdf(pages);
    }

    private static float estimateHeight(Block block) {
        return switch (block) {
            case HeaderBlock h -> 58f;
            case SectionBlock s -> (s.subtitle() != null && !s.subtitle().isBlank()) ? 36f : 24f;
            case KpiGridBlock k -> ((k.cards().size() + 2) / 3) * 56f + 8f;
            case BarChartBlock b -> 20f + b.items().size() * 18f + 8f;
            case TableBlock t -> {
                float h = (t.title() != null && !t.title().isBlank()) ? 16f : 0f;
                h += 20f; // header
                for (List<String> row : t.rows()) {
                    h += estimateRowHeight(t.cols(), row);
                }
                yield h + 10f;
            }
            case CalloutBlock c -> {
                float h = 24f;
                for (String l : c.lines()) {
                    h += wrapProportional(l, 9f, CONTENT_WIDTH - 24f).size() * 12.5f + 2f;
                }
                yield h + 12f;
            }
            case BulletListBlock b -> {
                float h = 4f;
                for (String item : b.items()) {
                    h += wrapProportional("- " + item, 9f, CONTENT_WIDTH - 8f).size() * 12.5f + 2f;
                }
                yield h + 6f;
            }
            case PageBreakBlock p -> 0f;
        };
    }

    private static float estimateRowHeight(List<TableCol> cols, List<String> row) {
        int maxLines = 1;
        for (int i = 0; i < cols.size(); i++) {
            String cell = i < row.size() && row.get(i) != null ? row.get(i) : "";
            int lines = wrapProportional(cell, 8.5f, cols.get(i).widthPt() - 10f).size();
            maxLines = Math.max(maxLines, lines);
        }
        return maxLines * 11.5f + 8f;
    }

    private static float drawBlock(StringBuilder sb, Block block, float y) {
        return switch (block) {
            case HeaderBlock h -> drawHeader(sb, h, y);
            case SectionBlock s -> drawSection(sb, s, y);
            case KpiGridBlock k -> drawKpiGrid(sb, k, y);
            case BarChartBlock b -> drawBarChart(sb, b, y);
            case TableBlock t -> drawTable(sb, t, y);
            case CalloutBlock c -> drawCallout(sb, c, y);
            case BulletListBlock b -> drawBullets(sb, b, y);
            case PageBreakBlock p -> y;
        };
    }

    private static float drawHeader(StringBuilder sb, HeaderBlock h, float y) {
        drawText(sb, "F2", 17f, C_CHARCOAL, MARGIN_LEFT, y - 14f, h.title());
        drawText(sb, "F1", 9f, C_MUTED, MARGIN_LEFT, y - 30f, h.subtitle());
        if (h.rightMeta() != null && !h.rightMeta().isBlank()) {
            float rw = estimateTextWidth(h.rightMeta(), 8.5f);
            drawText(sb, "F1", 8.5f, C_MUTED, MARGIN_LEFT + CONTENT_WIDTH - rw, y - 14f, h.rightMeta());
        }
        drawRect(sb, MARGIN_LEFT, y - 42f, CONTENT_WIDTH, 1.5f, C_ACCENT, null);
        return y - 54f;
    }

    private static float drawSection(StringBuilder sb, SectionBlock s, float y) {
        drawText(sb, "F2", 11f, C_CHARCOAL, MARGIN_LEFT, y - 12f, s.title());
        float nextY = y - 18f;
        if (s.subtitle() != null && !s.subtitle().isBlank()) {
            drawText(sb, "F1", 8.5f, C_MUTED, MARGIN_LEFT, y - 24f, s.subtitle());
            nextY = y - 32f;
        }
        drawRect(sb, MARGIN_LEFT, nextY + 2f, CONTENT_WIDTH, 0.5f, C_BORDER, null);
        return nextY - 6f;
    }

    private static float drawKpiGrid(StringBuilder sb, KpiGridBlock k, float y) {
        float gap = 10f;
        float cardW = (CONTENT_WIDTH - 2 * gap) / 3f;
        float cardH = 48f;
        List<KpiCard> cards = k.cards();
        for (int i = 0; i < cards.size(); i++) {
            int col = i % 3;
            int row = i / 3;
            float cx = MARGIN_LEFT + col * (cardW + gap);
            float cy = y - row * (cardH + 8f) - cardH;
            drawRect(sb, cx, cy, cardW, cardH, C_BG_GREY, C_BORDER);
            drawRect(sb, cx, cy + cardH - 2.5f, cardW, 2.5f, C_ACCENT, null);
            KpiCard c = cards.get(i);
            drawText(sb, "F1", 8f, C_MUTED, cx + 10f, cy + cardH - 14f, c.label().toUpperCase(Locale.ROOT));
            drawText(sb, "F2", 15f, C_CHARCOAL, cx + 10f, cy + 16f, c.value());
            if (c.note() != null && !c.note().isBlank()) {
                drawText(sb, "F1", 7.5f, C_MUTED, cx + 10f, cy + 6f, c.note());
            }
        }
        int rows = (cards.size() + 2) / 3;
        return y - rows * (cardH + 8f) - 4f;
    }

    private static float drawBarChart(StringBuilder sb, BarChartBlock b, float y) {
        if (b.title() != null && !b.title().isBlank()) {
            drawText(sb, "F2", 9f, C_CHARCOAL, MARGIN_LEFT, y - 10f, b.title());
            y -= 16f;
        }
        float labelW = 145f;
        float valW = 60f;
        float barMaxW = CONTENT_WIDTH - labelW - valW - 12f;
        for (BarItem item : b.items()) {
            drawText(sb, "F1", 8.5f, C_CHARCOAL, MARGIN_LEFT, y - 10f, item.label());
            float trackX = MARGIN_LEFT + labelW;
            drawRect(sb, trackX, y - 11f, barMaxW, 8f, C_BG_GREY, null);
            float ratio = item.maxValue() > 0 ? Math.min(1f, Math.max(0f, item.value() / item.maxValue())) : 0f;
            if (ratio > 0) {
                drawRect(sb, trackX, y - 11f, Math.max(2f, barMaxW * ratio), 8f, C_ACCENT, null);
            }
            float vw = estimateTextWidth(item.valueText(), 8.5f);
            drawText(sb, "F2", 8.5f, C_CHARCOAL, MARGIN_LEFT + CONTENT_WIDTH - vw, y - 10f, item.valueText());
            y -= 17f;
        }
        return y - 6f;
    }

    private static float drawTable(StringBuilder sb, TableBlock t, float y) {
        if (t.title() != null && !t.title().isBlank()) {
            drawText(sb, "F2", 9.5f, C_CHARCOAL, MARGIN_LEFT, y - 10f, t.title());
            y -= 16f;
        }
        float headerH = 19f;
        drawRect(sb, MARGIN_LEFT, y - headerH, CONTENT_WIDTH, headerH, C_BG_GREY, C_BORDER);
        float x = MARGIN_LEFT;
        for (TableCol col : t.cols()) {
            if (col.rightAlign()) {
                float hw = estimateTextWidth(col.header(), 8.5f);
                drawText(sb, "F2", 8.5f, C_CHARCOAL, x + col.widthPt() - 5f - hw, y - 13f, col.header());
            } else {
                drawText(sb, "F2", 8.5f, C_CHARCOAL, x + 5f, y - 13f, col.header());
            }
            x += col.widthPt();
        }
        y -= headerH;

        for (int r = 0; r < t.rows().size(); r++) {
            List<String> row = t.rows().get(r);
            float rowH = estimateRowHeight(t.cols(), row);
            String bg = (r % 2 == 1) ? "0.985 0.984 0.980" : C_WHITE;
            drawRect(sb, MARGIN_LEFT, y - rowH, CONTENT_WIDTH, rowH, bg, C_BORDER);

            float cx = MARGIN_LEFT;
            for (int c = 0; c < t.cols().size(); c++) {
                TableCol col = t.cols().get(c);
                String cell = c < row.size() && row.get(c) != null ? row.get(c) : "";
                List<String> wrapped = wrapProportional(cell, 8.5f, col.widthPt() - 10f);
                for (int l = 0; l < wrapped.size(); l++) {
                    String line = wrapped.get(l);
                    float ly = y - 12f - l * 11.5f;
                    if (col.rightAlign()) {
                        float lw = estimateTextWidth(line, 8.5f);
                        drawText(sb, "F1", 8.5f, C_CHARCOAL, cx + col.widthPt() - 5f - lw, ly, line);
                    } else {
                        drawText(sb, "F1", 8.5f, C_CHARCOAL, cx + 5f, ly, line);
                    }
                }
                cx += col.widthPt();
            }
            y -= rowH;
        }
        return y - 10f;
    }

    private static float drawCallout(StringBuilder sb, CalloutBlock c, float y) {
        List<String> wrappedLines = new ArrayList<>();
        for (String l : c.lines()) {
            wrappedLines.addAll(wrapProportional(l, 9f, CONTENT_WIDTH - 24f));
        }
        float boxH = 26f + wrappedLines.size() * 12.5f + 8f;
        drawRect(sb, MARGIN_LEFT, y - boxH, CONTENT_WIDTH, boxH, C_BG_GREY, C_BORDER);
        drawRect(sb, MARGIN_LEFT, y - boxH, 3f, boxH, C_ACCENT, null);
        drawText(sb, "F2", 10f, C_CHARCOAL, MARGIN_LEFT + 12f, y - 14f, c.title());
        if (c.subtitle() != null && !c.subtitle().isBlank()) {
            drawText(sb, "F1", 8f, C_MUTED, MARGIN_LEFT + 12f, y - 25f, c.subtitle());
        }
        float ly = y - 39f;
        for (String l : wrappedLines) {
            drawText(sb, "F1", 9f, C_CHARCOAL, MARGIN_LEFT + 12f, ly, l);
            ly -= 12.5f;
        }
        return y - boxH - 10f;
    }

    private static float drawBullets(StringBuilder sb, BulletListBlock b, float y) {
        for (String item : b.items()) {
            List<String> wrapped = wrapProportional("- " + item, 9f, CONTENT_WIDTH - 8f);
            for (String l : wrapped) {
                drawText(sb, "F1", 9f, C_CHARCOAL, MARGIN_LEFT + 4f, y - 10f, l);
                y -= 12.5f;
            }
            y -= 2f;
        }
        return y - 6f;
    }

    private static void drawRect(StringBuilder sb, float x, float y, float w, float h, String fillRgb, String strokeRgb) {
        sb.append("q\n");
        if (fillRgb != null) sb.append(fillRgb).append(" rg\n");
        if (strokeRgb != null) sb.append(strokeRgb).append(" RG\n0.5 w\n");
        sb.append(fmt(x)).append(' ').append(fmt(y)).append(' ').append(fmt(w)).append(' ').append(fmt(h)).append(" re ");
        if (fillRgb != null && strokeRgb != null) sb.append("B\n");
        else if (fillRgb != null) sb.append("f\n");
        else sb.append("S\n");
        sb.append("Q\n");
    }

    private static void drawText(StringBuilder sb, String font, float size, String rgb, float x, float y, String text) {
        sb.append("BT\n").append(rgb).append(" rg\n/")
                .append(font).append(' ').append(fmt(size)).append(" Tf\n")
                .append("1 0 0 1 ").append(fmt(x)).append(' ').append(fmt(y)).append(" Tm\n")
                .append('(').append(escape(toAscii(text))).append(") Tj\nET\n");
    }

    private static List<String> wrapProportional(String text, float fontSize, float maxWidthPt) {
        String clean = toAscii(text).strip();
        if (clean.isEmpty()) return List.of("");
        List<String> out = new ArrayList<>();
        String[] words = clean.split("\\s+");
        StringBuilder line = new StringBuilder();
        for (String w : words) {
            if (line.length() == 0) {
                line.append(w);
            } else if (estimateTextWidth(line + " " + w, fontSize) <= maxWidthPt) {
                line.append(' ').append(w);
            } else {
                out.add(line.toString());
                line = new StringBuilder(w);
            }
        }
        if (line.length() > 0) out.add(line.toString());
        return out;
    }

    private static float estimateTextWidth(String text, float fontSize) {
        if (text == null || text.isEmpty()) return 0f;
        float width = 0f;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == 'i' || c == 'l' || c == 'I' || c == '.' || c == ',' || c == ':' || c == ' ') width += 0.28f;
            else if (c == 'm' || c == 'w' || c == 'M' || c == 'W') width += 0.78f;
            else if (Character.isUpperCase(c)) width += 0.62f;
            else width += 0.50f;
        }
        return width * fontSize;
    }

    private static byte[] buildPdf(List<StringBuilder> pageStreams) {
        List<String> objects = new ArrayList<>();
        objects.add("<< /Type /Catalog /Pages 2 0 R >>");
        objects.add("");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

        List<Integer> pageIds = new ArrayList<>();
        for (int i = 0; i < pageStreams.size(); i++) {
            int pageId = objects.size() + 1;
            int contentId = pageId + 1;
            pageIds.add(pageId);
            objects.add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + (int) PAGE_WIDTH + " " + (int) PAGE_HEIGHT
                    + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + contentId + " 0 R >>");

            StringBuilder pageContent = pageStreams.get(i);
            drawRect(pageContent, MARGIN_LEFT, 36f, CONTENT_WIDTH, 0.5f, C_BORDER, null);
            drawText(pageContent, "F1", 8f, C_MUTED, MARGIN_LEFT, 24f,
                    "STAFF Workforce Report | MarvelTech | Confidential | Page " + (i + 1) + " of " + pageStreams.size());

            byte[] bytes = pageContent.toString().getBytes(StandardCharsets.US_ASCII);
            objects.add("<< /Length " + bytes.length + " >>\nstream\n"
                    + new String(bytes, StandardCharsets.US_ASCII) + "\nendstream");
        }
        objects.set(1, "<< /Type /Pages /Kids [" + pageIds.stream().map(id -> id + " 0 R")
                .reduce((a, b) -> a + " " + b).orElse("") + "] /Count " + pageStreams.size() + " >>");
        return writePdf(objects);
    }

    private static byte[] writePdf(List<String> objects) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        write(out, "%PDF-1.4\n");
        long[] offsets = new long[objects.size() + 1];
        for (int i = 0; i < objects.size(); i++) {
            offsets[i + 1] = out.size();
            write(out, (i + 1) + " 0 obj\n" + objects.get(i) + "\nendobj\n");
        }
        long xref = out.size();
        write(out, "xref\n0 " + (objects.size() + 1) + "\n0000000000 65535 f \n");
        for (int i = 1; i <= objects.size(); i++) {
            write(out, String.format(Locale.ROOT, "%010d 00000 n \n", offsets[i]));
        }
        write(out, "trailer\n<< /Size " + (objects.size() + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
        return out.toByteArray();
    }

    private static void write(ByteArrayOutputStream out, String value) {
        byte[] bytes = value.getBytes(StandardCharsets.US_ASCII);
        out.write(bytes, 0, bytes.length);
    }

    private static String fmt(float v) {
        return String.format(Locale.ROOT, "%.2f", v);
    }

    private static String toAscii(String value) {
        if (value == null) return "";
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFKD).replaceAll("\\p{M}", "");
        StringBuilder out = new StringBuilder(normalized.length());
        for (int i = 0; i < normalized.length(); i++) {
            char c = normalized.charAt(i);
            out.append(c >= 32 && c <= 126 ? c : ' ');
        }
        return out.toString();
    }

    private static String escape(String value) {
        return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }

    // Legacy compatibility methods for existing tests
    public static List<Line> renderTable(TableBlockLegacy table) {
        return List.of();
    }
    public record TableBlockLegacy(String title, List<Column> columns, List<List<String>> rows) { }

    public static byte[] render(List<Line> input) {
        List<Block> blocks = new ArrayList<>();
        List<String> bullets = new ArrayList<>();
        for (Line l : input) {
            if (l.style() == Style.PAGE_BREAK) {
                if (!bullets.isEmpty()) { blocks.add(new BulletListBlock(bullets)); bullets = new ArrayList<>(); }
                blocks.add(new PageBreakBlock());
            } else if (l.style() == Style.TITLE) {
                blocks.add(new HeaderBlock(l.text(), "MarvelTech", "Confidential"));
            } else if (l.style() == Style.SECTION) {
                if (!bullets.isEmpty()) { blocks.add(new BulletListBlock(bullets)); bullets = new ArrayList<>(); }
                blocks.add(new SectionBlock(l.text(), null));
            } else {
                bullets.add(l.text());
            }
        }
        if (!bullets.isEmpty()) blocks.add(new BulletListBlock(bullets));
        return renderBlocks(blocks);
    }
}
