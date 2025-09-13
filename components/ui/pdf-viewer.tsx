// components/pdf-viewer.tsx
'use client'; // This component MUST be a client component

import React, { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
    ).toString();

interface PdfViewerProps {
  pdfFile: string | null;
}

export function PdfViewer({ pdfFile }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPageNumber(1); // Reset to first page when new PDF is loaded
  };

  const goToPreviousPage = () => {
    setPageNumber((prevPageNumber) => Math.max(1, prevPageNumber - 1));
  };

  const goToNextPage = () => {
    setPageNumber((prevPageNumber) => Math.min(numPages || 1, prevPageNumber + 1));
  };

  if (!pdfFile) {
    return (
      <div className="flex flex-1 items-center justify-center text-gray-400">
        Upload a PDF to see a preview
      </div>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <ScrollArea className="flex-1 p-4">
        <Document
          file={pdfFile}
          onLoadSuccess={onDocumentLoadSuccess}
          className="flex justify-center"
          loading={<div className="text-center text-gray-500">Loading PDF...</div>}
          error={<div className="text-center text-red-500">Failed to load PDF.</div>}
        >
          <Page
            pageNumber={pageNumber}
            renderTextLayer={true}
            renderAnnotationLayer={true}
            width={300} // Adjust width as needed for your layout
          />
        </Document>
      </ScrollArea>
      {numPages && (
        <div className="flex justify-center items-center gap-2 p-2 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={goToPreviousPage}
            disabled={pageNumber <= 1}
          >
            Previous
          </Button>
          <span>Page {pageNumber} of {numPages}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={goToNextPage}
            disabled={pageNumber >= numPages}
          >
            Next
          </Button>
        </div>
      )}
    </Card>
  );
}