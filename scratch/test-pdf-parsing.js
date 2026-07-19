const fs = require("fs");
const path = require("path");

async function testPdf() {
  try {
    const minimalPdfBase64 = 
      "JVBERi0xLjEKMSAwIG9iajw8L1R5cGUvQ2F0YWxvZy9QYWdlcyAyIDAgUj4+ZW5kb2JqMiAwIG9iajw8L1R5cGUvUGFnZXMvS2lkc1szIDAgUl0vQ291bnQgMT4+ZW5kb2JqMyAwIG9iajw8L1R5cGUvUGFnZS9QYXJlbnQgMiAwIFIvTWVkaWFCb3hbMCAwIDU5NSA4NDJdL0NvbnRlbnRzIDQgMCBSPj5lbmRvYmo0IDAgb2JqPDwvTGVuZ3RoIDU5Pj5zdHJlYW0KQlQgL0YxIDEyIFRmIDcwIDcwMCBUZCAoSGVsbG8gV29ybGQpIFRqIEVUCmVuZHN0cmVhbQplbmRvYmoKeHJlZgowIDUKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDA5IDAwMDAwIG4gCjAwMDAwMDAwNTYgMDAwMDAgbiAKMDAwMDAwMDExMSAwMDAwMCBuIAowMDAwMDAwMjEyIDAwMDAwIG4gCnRyYWlsZXIKPDwvU2l6ZSA1L1Jvb3QgMSAwIFI+PgpzdGFydHhyZWYKMzIwCiUlRU9GCg==";
    
    const buffer = Buffer.from(minimalPdfBase64, "base64");

    console.log("Testing with PDFParse constructor...");
    try {
      const { PDFParse } = require("pdf-parse");
      
      // Load parameters constructor expects LoadParameters: { data: Uint8Array | ArrayBuffer | string | ... }
      const pdfParser = new PDFParse({ data: new Uint8Array(buffer) });
      const data = await pdfParser.getText();
      console.log("✅ SUCCESS! Extracted text:", JSON.stringify(data.text));
    } catch (err) {
      console.log("❌ FAILED:", err);
    }
  } catch (err) {
    console.error("General error:", err);
  }
}

testPdf();
