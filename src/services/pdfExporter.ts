import { jsPDF } from 'jspdf';
import { Message } from './storage';
import { ConversationSummary } from '../types/summary';

export type PdfLanguageMode = 'original' | 'translated' | 'summary-only';

export interface PdfExportOptions {
  documentTitle?: string;
  authorName?: string;
  includeSummary?: boolean;
  includeTimestamps?: boolean;
  includeMediaDetails?: boolean;
  pinnedOnly?: boolean;
  paperSize?: 'a4' | 'letter';
  languageMode?: PdfLanguageMode;
  targetLanguageName?: string; // e.g. "English", "Afaan Oromoo", "Afaan Amaaraa"
}

/**
 * Strips markdown symbols and non-WinAnsi emojis for crisp jsPDF Helvetica rendering
 */
function cleanTextForPdf(text: string): string {
  if (!text) return '';
  return text
    // Normalize common typographic punctuation to WinAnsi-safe characters
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[✓✔]/g, '[OK]')
    .replace(/[⚠️]/g, '[!]')
    // Strip surrogate-pair / pictographic emojis that jsPDF built-in fonts cannot encode
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '')
    // Replace markdown headers (### Header -> Header)
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold/italic markers (**text** or *text* -> text)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/_(.*?)_/g, '$1')
    // Remove inline code ticks (`code` -> code)
    .replace(/`(.*?)`/g, '$1')
    // Remove code fences
    .replace(/```[a-z]*\n?/gi, '')
    .replace(/ +/g, ' ')
    .trim();
}

/**
 * Professional PDF Exporter for Afaan Oromoo AI Assistant Conversations
 */
export async function exportConversationToPdf(
  messages: Message[],
  summary: ConversationSummary | null,
  options: PdfExportOptions = {}
): Promise<void> {
  const {
    documentTitle,
    includeSummary = true,
    includeTimestamps = true,
    includeMediaDetails = true,
    pinnedOnly = false,
    paperSize = 'a4',
    languageMode = 'original',
    targetLanguageName = 'English'
  } = options;

  const isSummaryOnly = languageMode === 'summary-only';

  // Filter messages if pinnedOnly is selected and not in summary-only mode
  const targetMessages = pinnedOnly ? messages.filter(m => m.isPinned) : messages;

  if (!isSummaryOnly && targetMessages.length === 0) {
    throw new Error("Ergaan waraqaa PDF keessatti baafamu hin jiru (No messages to export).");
  }

  if (isSummaryOnly && !summary) {
    throw new Error("Cuunfaan marii hin argamne. Maaloo dura cuunfaa qopheessaa (No summary found. Please generate summary first).");
  }

  // Initialize jsPDF instance
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: paperSize
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Page Margins
  const marginLeft = 15;
  const marginRight = 15;
  const marginTop = 18;
  const marginBottom = 18;
  const printableWidth = pageWidth - marginLeft - marginRight;

  let currentY = marginTop;

  // Helper: Render running header on subsequent pages
  const renderRunningHeader = () => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 145);
    const headerTitle = isSummaryOnly
      ? "Afaan Oromoo AI Assistant - Waraqaa Cuunfaa Marii"
      : `Afaan Oromoo AI Assistant - Galmee Marii (${languageMode === 'translated' ? targetLanguageName : 'Original'})`;
    doc.text(headerTitle, marginLeft, marginTop - 6);

    // Header divider line
    doc.setDrawColor(225, 230, 235);
    doc.setLineWidth(0.2);
    doc.line(marginLeft, marginTop - 4, pageWidth - marginRight, marginTop - 4);

    currentY = marginTop;
  };

  // Helper: Check space and add page if needed
  const ensureSpace = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - marginBottom) {
      doc.addPage();
      renderRunningHeader();
    }
  };

  // ----------------------------------------------------
  // 1. COVER / HEADER BANNER (Page 1)
  // ----------------------------------------------------
  // Emerald Accent Stripe
  doc.setFillColor(5, 150, 105); // emerald-600
  doc.rect(marginLeft, currentY, printableWidth, 3, 'F');
  currentY += 8;

  // Default Document Title depending on mode
  const resolvedTitle = cleanTextForPdf(documentTitle?.trim() || '') || (
    isSummaryOnly
      ? "Waraqaa Cuunfaa Marii fi Qabxiilee Ijoo"
      : languageMode === 'translated'
        ? `Galmee Marii Hiikkame (${targetLanguageName})`
        : "Waraqaa Galmee Marii Afaan Oromoo AI"
  );

  // Brand Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42); // slate-900
  const titleLines = doc.splitTextToSize(resolvedTitle, printableWidth);
  doc.text(titleLines, marginLeft, currentY);
  currentY += titleLines.length * 6.5;

  // Subtitle / English Title
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(80, 90, 105);
  const resolvedSubtitle = isSummaryOnly
    ? "Executive Briefing, Key Topics, Vocabulary Glossary & Actionable Takeaways"
    : languageMode === 'translated'
      ? `Translated Conversation Transcript in ${targetLanguageName} - Preserved Structure`
      : "Official Conversation Transcript & Afaan Oromoo Study Record";
  doc.text(resolvedSubtitle, marginLeft, currentY);
  currentY += 8;

  // Metadata Card
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.3);
  doc.roundedRect(marginLeft, currentY, printableWidth, 22, 2, 2, 'FD');

  const now = new Date();
  const dateFormatted = now.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text("Guyyaa (Date):", marginLeft + 4, currentY + 6);
  doc.text(isSummaryOnly ? "Marii Qoratame:" : "Baay'ina Ergaa:", marginLeft + 4, currentY + 12);
  doc.text("Gosa Waraqaa (Mode):", marginLeft + 4, currentY + 18);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(dateFormatted, marginLeft + 46, currentY + 6);
  doc.text(
    isSummaryOnly
      ? `${messages.length} messages analyzed`
      : `${targetMessages.length} ergaa (${messages.filter(m => m.role === 'user').length} user, ${messages.filter(m => m.role === 'model').length} AI)`,
    marginLeft + 46,
    currentY + 12
  );

  const modeBadgeText = isSummaryOnly
    ? "Cuunfaa Qofa (Summary Only)"
    : languageMode === 'translated'
      ? `Hiikkame (${targetLanguageName})`
      : "Original (Afaan Oromoo / Native)";
  doc.text(modeBadgeText, marginLeft + 46, currentY + 18);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text("Mootora AI (Engine):", marginLeft + 110, currentY + 6);
  doc.text("Afaan (Language):", marginLeft + 110, currentY + 12);
  doc.text("Haala Galmee (Status):", marginLeft + 110, currentY + 18);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(5, 150, 105);
  doc.text("Gemini AI", marginLeft + 152, currentY + 6);
  doc.setTextColor(71, 85, 105);
  doc.text(
    languageMode === 'translated' ? targetLanguageName : 'Afaan Oromoo / Bilingual',
    marginLeft + 152,
    currentY + 12
  );
  doc.text(
    isSummaryOnly ? "Executive Brief" : pinnedOnly ? "Pinned Messages Only" : "Full Conversation",
    marginLeft + 152,
    currentY + 18
  );

  currentY += 28;

  // ----------------------------------------------------
  // 2. CONVERSATION SUMMARY SECTION
  // ----------------------------------------------------
  if (summary && (includeSummary || isSummaryOnly)) {
    ensureSpace(40);

    // Section Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(4, 120, 87); // emerald-700
    doc.text(
      isSummaryOnly
        ? "Cuunfaa Marii fi Xiinxala (Executive Summary & Synthesis)"
        : "Cuunfaa Marii (Executive Summary)",
      marginLeft,
      currentY
    );
    currentY += 5;

    // Summary Box Background
    const oromooSummaryClean = cleanTextForPdf(summary.summaryOromoo);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const oromooLines = doc.splitTextToSize(oromooSummaryClean, printableWidth - 8);

    const englishSummaryClean = cleanTextForPdf(summary.summaryEnglish);
    doc.setFont('helvetica', 'italic');
    const englishLines = doc.splitTextToSize(`English Overview: ${englishSummaryClean}`, printableWidth - 8);

    const summaryBoxHeight = 10 + (oromooLines.length * 4.2) + (englishLines.length * 3.8) + 8;

    ensureSpace(summaryBoxHeight + 6);

    doc.setFillColor(240, 253, 244); // emerald-50
    doc.setDrawColor(167, 243, 208); // emerald-200
    doc.setLineWidth(0.3);
    doc.roundedRect(marginLeft, currentY, printableWidth, summaryBoxHeight, 2, 2, 'FD');

    let textY = currentY + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(6, 78, 59); // emerald-900
    doc.text(oromooLines, marginLeft + 4, textY);
    textY += (oromooLines.length * 4.2) + 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(englishLines, marginLeft + 4, textY);

    currentY += summaryBoxHeight + 6;

    // Key Topics
    if (summary.keyTopics && summary.keyTopics.length > 0) {
      ensureSpace(24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("Mata-dureewwan Ijoo (Key Topics & Concepts):", marginLeft, currentY);
      currentY += 5.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const topicsToRender = isSummaryOnly ? summary.keyTopics : summary.keyTopics.slice(0, 4);

      for (const topic of topicsToRender) {
        const bulletText = cleanTextForPdf(`- ${topic.topicOromoo} (${topic.topicEnglish}): ${topic.description}`);
        const bulletLines = doc.splitTextToSize(bulletText, printableWidth - 4);
        ensureSpace(bulletLines.length * 4.2 + 2);
        doc.setTextColor(51, 65, 85);
        doc.text(bulletLines, marginLeft + 3, currentY);
        currentY += bulletLines.length * 4.2 + 1;
      }
      currentY += 3;
    }

    // Key Vocabulary Glossary (Especially detailed in Summary-Only mode)
    if (summary.keyVocabulary && summary.keyVocabulary.length > 0) {
      ensureSpace(24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("Jechoota Furtuu fi Hiika Isaanii (Key Vocabulary Glossary):", marginLeft, currentY);
      currentY += 5.5;

      const vocabToRender = isSummaryOnly ? summary.keyVocabulary : summary.keyVocabulary.slice(0, 4);

      for (const item of vocabToRender) {
        const meaningText = cleanTextForPdf(`  - Afaan Oromoo: ${item.meaningOromoo} | English: ${item.meaningEnglish}`);
        const meaningLines = doc.splitTextToSize(meaningText, printableWidth - 6);
        const exLines = item.example
          ? doc.splitTextToSize(cleanTextForPdf(`  Fakkeenya: "${item.example}"`), printableWidth - 6)
          : [];
        const neededH = 6 + meaningLines.length * 3.8 + exLines.length * 3.8 + 2;

        ensureSpace(neededH);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(4, 120, 87);
        doc.text(cleanTextForPdf(`* ${item.term}`), marginLeft + 3, currentY);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text(meaningLines, marginLeft + 3, currentY + 4);
        currentY += 4 + meaningLines.length * 3.8;

        if (exLines.length > 0) {
          doc.setFont('helvetica', 'italic');
          doc.setTextColor(100, 116, 139);
          doc.text(exLines, marginLeft + 3, currentY);
          currentY += exLines.length * 3.8;
        }
        currentY += 2;
      }
      currentY += 3;
    }

    // Key Takeaways & Conclusions
    if (summary.keyTakeaways && summary.keyTakeaways.length > 0) {
      ensureSpace(20);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("Qabxiilee Ijoo fi Guduunfaa (Key Takeaways):", marginLeft, currentY);
      currentY += 5.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      for (const takeaway of summary.keyTakeaways) {
        const takeawayClean = cleanTextForPdf(`[+] ${takeaway}`);
        const takeawayLines = doc.splitTextToSize(takeawayClean, printableWidth - 4);
        ensureSpace(takeawayLines.length * 4.2 + 2);
        doc.setTextColor(5, 150, 105);
        doc.text(takeawayLines, marginLeft + 3, currentY);
        currentY += takeawayLines.length * 4.2;
      }
      currentY += 4;
    }

    // If Summary-only mode, also include Quantitative Activity Metrics summary card
    if (isSummaryOnly) {
      ensureSpace(32);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.roundedRect(marginLeft, currentY, printableWidth, 24, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("Xiinxala Marii (Conversation Analytics):", marginLeft + 4, currentY + 6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      const userMsgs = messages.filter(m => m.role === 'user').length;
      const aiMsgs = messages.filter(m => m.role === 'model').length;
      const pinnedMsgs = messages.filter(m => m.isPinned).length;
      const mediaMsgs = messages.filter(m => !!m.media).length;

      doc.text(`- Total Messages Exchanged: ${messages.length}`, marginLeft + 6, currentY + 12);
      doc.text(`- User Questions: ${userMsgs}`, marginLeft + 6, currentY + 18);
      doc.text(`- AI Scholar Responses: ${aiMsgs}`, marginLeft + 70, currentY + 12);
      doc.text(`- Pinned Important Points: ${pinnedMsgs}`, marginLeft + 70, currentY + 18);
      doc.text(`- Generated Visual Media: ${mediaMsgs}`, marginLeft + 125, currentY + 12);
      doc.text(`- Language Mode: Summary Only`, marginLeft + 125, currentY + 18);

      currentY += 30;
    }

    // Divider Line after summary
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
    currentY += 7;
  }

  // ----------------------------------------------------
  // 3. CONVERSATION TRANSCRIPT LOG (Skipped if Summary-Only)
  // ----------------------------------------------------
  if (!isSummaryOnly) {
    ensureSpace(15);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    const transcriptTitle = languageMode === 'translated'
      ? `Galmee Marii Hiikkame (Conversation Log in ${targetLanguageName})`
      : "Galmee Gaaffii fi Deebii (Conversation Log)";
    doc.text(transcriptTitle, marginLeft, currentY);
    currentY += 6;

    for (let idx = 0; idx < targetMessages.length; idx++) {
      const msg = targetMessages[idx];
      const isUser = msg.role === 'user';

      // Parse clean text
      const rawLines = msg.text.split('\n').filter(l => l.trim().length > 0);

      // Compute formatted line groups
      doc.setFontSize(8.5);
      const allFormattedLines: { text: string[]; isHeader: boolean; isBullet: boolean }[] = [];

      for (const rawLine of rawLines) {
        const trimmed = rawLine.trim();
        const isHeader = trimmed.startsWith('#') || /^[0-9]+\.\s+[A-Z]/.test(trimmed);
        const isBullet = trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ');
        const cleanLine = cleanTextForPdf(trimmed.replace(/^[#\*\-•]\s*/, ''));
        if (!cleanLine) continue;

        const split = doc.splitTextToSize(
          isBullet ? `- ${cleanLine}` : cleanLine,
          printableWidth - 12
        );

        allFormattedLines.push({
          text: split,
          isHeader,
          isBullet
        });
      }

      // Flatten into individual printable lines with metadata for page-safe card drawing
      const printableRows: { text: string; isHeader: boolean; isBullet: boolean; lineHeight: number }[] = [];
      for (const group of allFormattedLines) {
        const lh = group.isHeader ? 4.6 : 4.0;
        for (const line of group.text) {
          printableRows.push({
            text: line,
            isHeader: group.isHeader,
            isBullet: group.isBullet,
            lineHeight: lh
          });
        }
      }
      if (printableRows.length === 0) {
        printableRows.push({ text: '(No text content)', isHeader: false, isBullet: false, lineHeight: 4.0 });
      }

      const hasMedia = includeMediaDetails && !!msg.media;

      // Ensure at least card header + first couple lines fit on current page
      ensureSpace(26);

      // Helper to start a card segment on the current page
      const drawCardSegmentBox = (startY: number, height: number) => {
        if (isUser) {
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(203, 213, 225);
        } else {
          doc.setFillColor(240, 253, 250);
          doc.setDrawColor(167, 243, 208);
        }
        doc.setLineWidth(0.25);
        doc.roundedRect(marginLeft, startY, printableWidth, height, 2, 2, 'FD');

        if (isUser) {
          doc.setFillColor(71, 85, 105);
        } else {
          doc.setFillColor(5, 150, 105);
        }
        doc.rect(marginLeft, startY, 2.5, height, 'F');
      };

      const renderCardHeader = (startY: number, isContinuation: boolean) => {
        const headerY = startY + 5;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        if (isUser) {
          doc.setTextColor(30, 41, 59);
          doc.text(isContinuation ? "Fayyadamaa (User - continued)" : "Fayyadamaa (User)", marginLeft + 5, headerY);
        } else {
          doc.setTextColor(4, 120, 87);
          const aiLabel = languageMode === 'translated'
            ? `Gemini AI Assistant (${targetLanguageName})`
            : "Gemini AI Assistant";
          doc.text(isContinuation ? `${aiLabel} (continued)` : aiLabel, marginLeft + 5, headerY);
        }

        if (!isContinuation) {
          let badgeOffsetX = marginLeft + (isUser ? 42 : 55);
          if (msg.isVoiceInput) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(180, 83, 9);
            doc.text("[Sagalee / Voice]", badgeOffsetX, headerY);
            badgeOffsetX += 25;
          }
          if (msg.isPinned) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(190, 24, 93);
            doc.text("[Pinned]", badgeOffsetX, headerY);
          }
          if (includeTimestamps && msg.timestamp) {
            const timeStr = new Date(msg.timestamp).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit'
            });
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(148, 163, 184);
            doc.text(timeStr, pageWidth - marginRight - 4, headerY, { align: 'right' });
          }
        }

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.15);
        doc.line(marginLeft + 4, headerY + 2, pageWidth - marginRight - 4, headerY + 2);
      };

      // Paginate message rows cleanly into page-bounded card segments
      let rowCursor = 0;
      let isContinuation = false;

      while (rowCursor < printableRows.length) {
        const segmentStartY = currentY;
        const headerOffset = 11;
        const maxBottomY = pageHeight - marginBottom - 4;
        const availableBodyHeight = maxBottomY - (segmentStartY + headerOffset + 3);

        // Determine how many rows fit in this page segment
        let consumedBodyHeight = 0;
        let segmentEnd = rowCursor;
        while (segmentEnd < printableRows.length) {
          const nextH = printableRows[segmentEnd].lineHeight;
          if (consumedBodyHeight + nextH > availableBodyHeight && segmentEnd > rowCursor) {
            break;
          }
          consumedBodyHeight += nextH;
          segmentEnd++;
        }

        const isLastSegment = segmentEnd >= printableRows.length;
        const mediaHeight = isLastSegment && hasMedia ? 18 : 0;
        const canFitMediaHere = segmentStartY + headerOffset + consumedBodyHeight + mediaHeight + 4 <= pageHeight - marginBottom;
        const boxMediaHeight = isLastSegment && hasMedia && canFitMediaHere ? 18 : 0;
        const segmentHeight = headerOffset + consumedBodyHeight + boxMediaHeight + 3;

        // Draw card box first, then header and text on top
        drawCardSegmentBox(segmentStartY, segmentHeight);
        renderCardHeader(segmentStartY, isContinuation);

        let textCursorY = segmentStartY + headerOffset;
        for (let r = rowCursor; r < segmentEnd; r++) {
          const row = printableRows[r];
          if (row.isHeader) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(15, 23, 42);
            doc.text(row.text, marginLeft + 5, textCursorY);
          } else if (row.isBullet) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(30, 41, 59);
            doc.text(row.text, marginLeft + 7, textCursorY);
          } else {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(51, 65, 85);
            doc.text(row.text, marginLeft + 5, textCursorY);
          }
          textCursorY += row.lineHeight;
        }

        // Render Media box inside segment if it fits
        if (isLastSegment && hasMedia && msg.media) {
          if (!canFitMediaHere) {
            doc.addPage();
            renderRunningHeader();
            textCursorY = currentY + 2;
          } else {
            textCursorY += 1;
          }

          doc.setFillColor(254, 252, 232); // yellow-50
          doc.setDrawColor(253, 224, 71); // yellow-300
          doc.setLineWidth(0.2);
          doc.roundedRect(marginLeft + 5, textCursorY, printableWidth - 10, 14, 1.5, 1.5, 'FD');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(133, 77, 14);
          doc.text(
            cleanTextForPdf(`AI Media (${msg.media.type.toUpperCase()}): ${msg.media.titleOromoo}`),
            marginLeft + 8,
            textCursorY + 4.5
          );

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(113, 63, 18);
          const descLines = doc.splitTextToSize(cleanTextForPdf(msg.media.descriptionOromoo), printableWidth - 16);
          doc.text(descLines.slice(0, 2), marginLeft + 8, textCursorY + 9);

          currentY = canFitMediaHere ? segmentStartY + segmentHeight + 4 : textCursorY + 18;
        } else {
          currentY = segmentStartY + segmentHeight + 4;
        }

        rowCursor = segmentEnd;
        if (rowCursor < printableRows.length) {
          doc.addPage();
          renderRunningHeader();
          isContinuation = true;
        }
      }
    }
  }

  // ----------------------------------------------------
  // 4. FOOTER & PAGE NUMBERING (Applied to all pages)
  // ----------------------------------------------------
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Footer divider line
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginLeft, pageHeight - marginBottom + 4, pageWidth - marginRight, pageHeight - marginBottom + 4);

    // Footer text
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text("Afaan Oromoo AI Assistant - Powered by Google Gemini", marginLeft, pageHeight - marginBottom + 8);

    // Page numbers: Fuula {i} / {totalPages}
    doc.text(
      `Fuula ${i} / ${totalPages} (Page ${i} of ${totalPages})`,
      pageWidth - marginRight,
      pageHeight - marginBottom + 8,
      { align: 'right' }
    );
  }

  // ----------------------------------------------------
  // 5. SAVE & DOWNLOAD
  // ----------------------------------------------------
  const dateStr = now.toISOString().slice(0, 10);
  const cleanFilename = isSummaryOnly
    ? `Cuunfaa_Marii_Afaan_Oromoo_${dateStr}.pdf`
    : languageMode === 'translated'
      ? `Galmee_Marii_${targetLanguageName.replace(/\s+/g, '_')}_${dateStr}.pdf`
      : `Galmee_Marii_Afaan_Oromoo_${dateStr}.pdf`;
  doc.save(cleanFilename);
}
