// The @types/pdf-parse package only declares the main entry point.
// We import the implementation directly to avoid pdf-parse's debug-mode
// test-file read, so declare that subpath here.
declare module "pdf-parse/lib/pdf-parse.js" {
  interface PdfParseResult {
    text: string;
    numpages: number;
    numrender: number;
    info: unknown;
    metadata: unknown;
    version: string;
  }
  function pdfParse(dataBuffer: Buffer): Promise<PdfParseResult>;
  export default pdfParse;
}
