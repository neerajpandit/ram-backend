import QRCode from "qrcode";

/** Must match frontend preview (`MembershipCard.jsx`) for WYSIWYG PDF output */
export const MEMBERSHIP_CARD_WIDTH_PX = 856;
export const MEMBERSHIP_CARD_HEIGHT_PX = 580;
export const MEMBERSHIP_CARD_PDF_WIDTH_MM = 85.6;
export const MEMBERSHIP_CARD_PDF_HEIGHT_MM =
  (MEMBERSHIP_CARD_PDF_WIDTH_MM * MEMBERSHIP_CARD_HEIGHT_PX) /
  MEMBERSHIP_CARD_WIDTH_PX;

export const MEMBERSHIP_CARD_WATERMARK_TEXT =
  "RASHTRIYA ADHIKAR MORCHA • OFFICIAL MEMBERSHIP • NON-TRANSFERABLE • ";

export const buildMembershipCardWatermarkRepeat = (rows = 8) =>
  Array.from({ length: rows }, () => MEMBERSHIP_CARD_WATERMARK_TEXT).join(
    "\n",
  );

export const createMembershipVerificationQrDataUrl = async (verificationUrl) =>
  QRCode.toDataURL(verificationUrl, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 200,
    color: { dark: "#1f2937", light: "#ffffff" },
  });