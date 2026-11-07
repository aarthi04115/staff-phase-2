package com.marveltech.staff_backend.pdf;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;

public class SimplePdfGenerator {

    private static final String PROJECT_DIR = "C:\\Users\\sanjay\\Downloads\\staff-backend\\staff-backend";
    private int objectCount = 0;
    private final List<String> objects = new ArrayList<>();
    private final List<Integer> pageObjectRefs = new ArrayList<>();

    public static void main(String[] args) throws Exception {
        SimplePdfGenerator gen = new SimplePdfGenerator();

        // Convert PROJECT_REPORT.md
        gen.createPdf(
            Paths.get(PROJECT_DIR, "PROJECT_REPORT.md"),
            Paths.get(PROJECT_DIR, "PROJECT_REPORT.pdf"),
            "STAFF Backend - Project Report"
        );

        // Convert PITCH_DECK.md
        gen.createPdf(
            Paths.get(PROJECT_DIR, "PITCH_DECK.md"),
            Paths.get(PROJECT_DIR, "PITCH_DECK.pdf"),
            "STAFF Backend - Pitch Deck"
        );

        System.out.println("PDFs generated successfully!");
    }

    void createPdf(Path mdPath, Path pdfPath, String title) throws Exception {
        String mdContent = Files.readString(mdPath);
        List<PageContent> pages = parseMarkdownToPages(mdContent, title);
        buildPdf(pages, pdfPath.toFile());
        System.out.println("Generated: " + pdfPath + " (" + pages.size() + " pages)");
    }

    /**
     * Parses markdown into pages with text content.
     * Each page is a list of text lines with style info.
     */
    List<PageContent> parseMarkdownToPages(String md, String title) {
        List<PageContent> pages = new ArrayList<>();
        PageContent currentPage = new PageContent();
        currentPage.addLine(title, "title");
        currentPage.addLine("========================================", "sub");
        currentPage.addLine("", "normal");

        String[] lines = md.split("\n");
        int linesPerPage = 55; // Approximate lines per page
        int lineCount = 0;

        for (String line : lines) {
            String trimmed = line.trim();

            if (trimmed.isEmpty()) {
                currentPage.addLine("", "normal");
                lineCount++;
            } else if (trimmed.startsWith("# ")) {
                currentPage.addLine(trimmed.substring(2), "h1");
                currentPage.addLine("", "normal");
                lineCount += 2;
            } else if (trimmed.startsWith("## ")) {
                currentPage.addLine(trimmed.substring(3), "h2");
                currentPage.addLine("", "normal");
                lineCount += 2;
            } else if (trimmed.startsWith("### ")) {
                currentPage.addLine(trimmed.substring(4), "h3");
                lineCount++;
            } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                currentPage.addLine("  " + trimmed.substring(2), "list");
                lineCount++;
            } else if (trimmed.startsWith("|")) {
                // Table row - simplify
                String[] cells = trimmed.split("\\|");
                StringBuilder row = new StringBuilder();
                for (String cell : cells) {
                    String c = cell.trim();
                    if (!c.isEmpty() && !c.equals("---")) {
                        row.append(c).append(" | ");
                    }
                }
                if (row.length() > 0) {
                    currentPage.addLine(row.toString().trim(), "table");
                    lineCount++;
                }
            } else if (trimmed.startsWith("```")) {
                // Skip code block markers, but include content
                continue;
            } else if (trimmed.startsWith("> ")) {
                currentPage.addLine("> " + trimmed.substring(2), "quote");
                lineCount++;
            } else {
                currentPage.addLine(trimmed, "normal");
                lineCount++;
            }

            if (lineCount >= linesPerPage) {
                pages.add(currentPage);
                currentPage = new PageContent();
                lineCount = 0;
            }
        }

        if (currentPage.lineCount > 0 || !currentPage.lines.isEmpty()) {
            pages.add(currentPage);
        }

        return pages;
    }

    void buildPdf(List<PageContent> pages, File outputFile) throws Exception {
        // Start building PDF
        objects.clear();
        pageObjectRefs.clear();

        // Object 1: Catalog
        addObject("<< /Type /Catalog /Pages 2 0 R >>");

        // Object 2: Pages
        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pages.size(); i++) {
            int pageObj = addPageObject(pages.get(i));
            pageObjectRefs.add(pageObj);
            kids.append(pageObj).append(" 0 R ");
        }
        addObject("<< /Type /Pages /Kids [" + kids.toString().trim() + "] /Count " + pages.size() + " >>");

        // Build cross-reference table
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PrintWriter pw = new PrintWriter(new OutputStreamWriter(baos, "UTF-8"));

        // Header
        pw.println("%PDF-1.4");
        pw.println("%\u00e2\u00e3\u00cf\u00d3");

        // Write all objects
        int xrefStart = 4; // After header + comment
        List<Long> xrefOffsets = new ArrayList<>();
        xrefOffsets.add((long) xrefStart); // Object 0 (null)

        // Write catalog (object 1)
        xrefOffsets.add((long) baos.size());
        pw.println("1 0 obj");
        pw.println(objects.get(0));
        pw.println("endobj");

        // Write pages (object 2)
        xrefOffsets.add((long) baos.size());
        pw.println("2 0 obj");
        pw.println(objects.get(1));
        pw.println("endobj");

        // Write page objects (objects 3+)
        for (int i = 2; i < objects.size(); i++) {
            xrefOffsets.add((long) baos.size());
            pw.println((i + 1) + " 0 obj");
            pw.println(objects.get(i));
            pw.println("endobj");
        }

        // Cross-reference table
        int xrefOffset = baos.size();
        pw.println("xref");
        pw.println("0 " + (objects.size() + 1));
        pw.println("0000000000 65535 f ");
        for (long offset : xrefOffsets.subList(1, xrefOffsets.size())) {
            pw.println(String.format("%010d 00000 n ", offset));
        }

        // Trailer
        pw.println("trailer");
        pw.println("<< /Size " + (objects.size() + 1) + " /Root 1 0 R >>");
        pw.println("startxref");
        pw.println(xrefOffset);
        pw.println("%%EOF");

        pw.flush();

        try (FileOutputStream fos = new FileOutputStream(outputFile)) {
            fos.write(baos.toByteArray());
        }
    }

    int addPageObject(PageContent page) {
        StringBuilder content = new StringBuilder();
        content.append("BT\n");
        content.append("/F1 12 Tf\n");
        content.append("14 842 Td\n");

        for (PageContent.Line line : page.lines) {
            switch (line.style) {
                case "title":
                    content.append("/F1 20 Tf\n");
                    break;
                case "sub":
                    content.append("/F1 14 Tf\n");
                    break;
                case "h1":
                    content.append("/F1 16 Tf\n");
                    break;
                case "h2":
                    content.append("/F1 14 Tf\n");
                    break;
                case "h3":
                    content.append("/F1 12 Tf\n");
                    break;
                default:
                    content.append("/F1 10 Tf\n");
                    break;
            }
            content.append("14 ").append(842 - (line.yPos * 14)).append(" Td\n");
            content.append("(").append(escapePdfString(line.text)).append(") Tj\n");
            content.append("0 -14 Td\n");
        }

        content.append("ET\n");

        int objNum = addObject("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents " + (objects.size() + 2) + " 0 R >>");

        // Add content stream object
        addObject("<< /Length " + content.length() + " >>\nstream\n" + content.toString() + "\nendstream");

        return objNum;
    }

    int addObject(String content) {
        objects.add(content);
        return objects.size();
    }

    String escapePdfString(String s) {
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }

    static class PageContent {
        List<Line> lines = new ArrayList<>();
        int lineCount = 0;

        void addLine(String text, String style) {
            lines.add(new Line(text, style, lines.size()));
            lineCount++;
        }

        static class Line {
            String text;
            String style;
            int yPos;

            Line(String text, String style, int yPos) {
                this.text = text;
                this.style = style;
                this.yPos = yPos;
            }
        }
    }
}
