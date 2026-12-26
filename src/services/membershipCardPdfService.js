import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";
import PDFDocument from "pdfkit";
import moment from "moment";

import { UPLOAD_DIR } from "../config/constants.js";
import {
  buildMembershipCardWatermarkRepeat,
  createMembershipVerificationQrDataUrl,
  MEMBERSHIP_CARD_HEIGHT_PX,
  MEMBERSHIP_CARD_PDF_HEIGHT_MM,
  MEMBERSHIP_CARD_PDF_WIDTH_MM,
  MEMBERSHIP_CARD_WIDTH_PX,
} from "./membershipCardVisual.js";

const resolveSafeUploadPath = (baseDir, userInput) => {
  const basePath = path.resolve(baseDir);
  const resolvedPath = path.resolve(basePath, userInput);

  if (!resolvedPath.startsWith(basePath + path.sep)) {
    throw new Error("Path traversal detected");
  }

  return resolvedPath;
};

const loadImageAsDataUrl = (filePath, mime = "image/jpeg") => {
  const buffer = fs.readFileSync(filePath);
  return `data:${mime};base64,${buffer.toString("base64")}`;
};

const resolveMemberAvatarDataUrl = (avatarFilename) => {
  if (!avatarFilename || typeof avatarFilename !== "string") {
    return null;
  }

  const safeName = path.basename(avatarFilename);

  try {
    const filePath = resolveSafeUploadPath(UPLOAD_DIR, safeName);

    if (!fs.existsSync(filePath)) {
      return null;
    }

    const ext = path.extname(safeName).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";

    return loadImageAsDataUrl(filePath, mime);
  } catch {
    return null;
  }
};

const getInitials = (name) => {
  if (!name) return "M";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const buildMembershipCardHtml = async (member, verificationUrl) => {
  const logoPath = path.join(process.cwd(), "public", "ram.jpg");
  const logoDataUrl = fs.existsSync(logoPath)
    ? loadImageAsDataUrl(logoPath, "image/jpeg")
    : "";

  const avatarDataUrl = resolveMemberAvatarDataUrl(member.avatar);
  const qrDataUrl =
    await createMembershipVerificationQrDataUrl(verificationUrl);

  const fullName = member.fullName || "Member";
  const status = (member.membershipStatus || "PENDING").toUpperCase();
  const applicationNo = member.applicationNo || "N/A";
  const phone = member.phoneNumber || "N/A";
  const prakoshth = member.prakoshth?.nameEn || "N/A";
  const district = member.district?.nameEn || "N/A";
  const state = member.state?.nameEn || "N/A";
  const location = member.location || member.address || "India";
  const memberSince = member.createdAt
    ? moment(member.createdAt).format("DD MMM YYYY")
    : "N/A";

  const photoBlock = avatarDataUrl
    ? `<img src="${avatarDataUrl}" alt="" class="photo" />`
    : `<div class="photo-fallback">${escapeHtml(getInitials(fullName))}</div>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<style>
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  width: ${MEMBERSHIP_CARD_WIDTH_PX}px;
  height: ${MEMBERSHIP_CARD_HEIGHT_PX}px;
  overflow: hidden;
  background: #ffffff;
  font-family: Arial, Helvetica, sans-serif;
}
.card {
  position: relative;
  width: ${MEMBERSHIP_CARD_WIDTH_PX}px;
  height: ${MEMBERSHIP_CARD_HEIGHT_PX}px;
  overflow: hidden;
  border-radius: 26px;
  background: linear-gradient(135deg, #fffaf4 0%, #ffffff 55%, #fff3e5 100%);
}
.deco1 {
  position: absolute;
  right: -96px;
  top: -128px;
  width: 420px;
  height: 420px;
  border-radius: 9999px;
  background: #ff9933;
  opacity: 0.1;
}
.deco2 {
  position: absolute;
  left: -96px;
  bottom: -192px;
  width: 550px;
  height: 380px;
  border-radius: 9999px;
  background: #ff9933;
  opacity: 0.1;
}
.strip {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 15px;
  background: #ff9933;
}
.watermark {
  position: absolute;
  inset: -35% -25%;
  transform: rotate(-32deg);
  font-size: 23px;
  font-weight: 700;
  color: #e67e00;
  opacity: 0.06;
  white-space: pre;
  line-height: 46px;
  pointer-events: none;
  z-index: 2;
  text-align: center;
}
.content {
  position: relative;
  z-index: 3;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 40px;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #fed7aa;
  padding-bottom: 24px;
}
.brand {
  display: flex;
  gap: 20px;
  align-items: center;
}
.logo-wrap {
  width: 90px;
  height: 60px;
  border-radius: 16px;
  background: #fff;
  padding: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  display: flex;
  align-items: center;
  justify-content: center;
}
.logo-wrap img { max-width: 100%; max-height: 100%; object-fit: contain; }
.org h2 {
  margin: 0;
  font-size: 28px;
  line-height: 1.2;
  font-weight: 800;
  color: #111827;
  letter-spacing: 0.02em;
}
.org p {
  margin: 6px 0 0;
  font-size: 14px;
  color: #e67e00;
  font-weight: 600;
  letter-spacing: 3px;
  text-transform: uppercase;
}
.since-label {
  font-size: 13px;
  color: #9ca3af;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-align: right;
}
.since-value {
  margin-top: 8px;
  font-size: 20px;
  font-weight: 700;
  color: #1f2937;
  text-align: right;
}
.body {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 36px;
  padding: 20px 0;
  min-height: 0;
}
.photo-box {
  width: 160px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border: 2px solid #fed7aa;
  background: #fff7ed;
  border-radius: 16px;
  padding: 12px;
  text-align: center;
}
.photo-wrap {
  width: 100%;
  height: 130px;
  overflow: hidden;
  border-radius: 12px;
  border: 2px solid #fed7aa;
  background: #fff;
}
.photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
.photo-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #ff9933;
  color: #fff;
  font-size: 38px;
  font-weight: 700;
}
.photo-label {
  margin-top: 8px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #b96b15;
}
.details { flex: 1; min-width: 0; }
.name {
  margin: 0;
  font-size: 34px;
  font-weight: 800;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  background: #ffedd5;
  border-radius: 9999px;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 700;
  color: #a85c0b;
  text-transform: uppercase;
}
.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  background: #ff9933;
}
.grid {
  margin-top: 24px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px 32px;
}
.field-label {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #9ca3af;
}
.field-value {
  margin-top: 4px;
  font-size: 17px;
  font-weight: 700;
  color: #1f2937;
}
.footer {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 28px;
  align-items: end;
  border-top: 1px solid #fed7aa;
  padding-top: 20px;
}
.footer-location { min-width: 0; }
.footer-qr { text-align: center; }
.qr-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #9ca3af;
  margin-bottom: 6px;
}
.qr-wrap {
  width: 76px;
  height: 76px;
  padding: 6px;
  background: #fff;
  border: 1px solid #fed7aa;
  border-radius: 12px;
}
.qr-wrap img { width: 100%; height: 100%; display: block; }
.footer-right { text-align: right; min-width: 200px; }
.location-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 4px;
  font-size: 15px;
  font-weight: 700;
  color: #374151;
}
.pin { color: #ff9933; font-size: 16px; line-height: 1.2; }
.id-value {
  margin-top: 4px;
  font-size: 16px;
  font-weight: 800;
  color: #e67e00;
  letter-spacing: 0.06em;
}
</style>
</head>
<body>
<div class="card">
  <div class="strip"></div>
  <div class="deco1"></div>
  <div class="deco2"></div>
  <div class="watermark">${escapeHtml(buildMembershipCardWatermarkRepeat())}</div>
  <div class="content">
    <div class="header">
      <div class="brand">
        <div class="logo-wrap"><img src="${logoDataUrl}" alt=""/></div>
        <div class="org">
          <h2>RASHTRIYA ADHIKAR MORCHA</h2>
          <p>Membership Identity Card</p>
        </div>
      </div>
      <div>
        <div class="since-label">Member Since</div>
        <div class="since-value">${escapeHtml(memberSince)}</div>
      </div>
    </div>
    <div class="body">
      <div class="photo-box">
        <div class="photo-wrap">${photoBlock}</div>
        <div class="photo-label">Member</div>
      </div>
      <div class="details">
        <h3 class="name">${escapeHtml(fullName)}</h3>
        <div class="status-pill"><span class="status-dot"></span>${escapeHtml(status)}</div>
        <div class="grid">
          <div>
            <div class="field-label">Application Number</div>
            <div class="field-value">${escapeHtml(applicationNo)}</div>
          </div>
          <div>
            <div class="field-label">Phone Number</div>
            <div class="field-value">${escapeHtml(phone)}</div>
          </div>
          <div>
            <div class="field-label">Prakoshth / Cell</div>
            <div class="field-value">${escapeHtml(prakoshth)}</div>
          </div>
          <div>
            <div class="field-label">District / State</div>
            <div class="field-value">${escapeHtml(district)}, ${escapeHtml(state)}</div>
          </div>
        </div>
      </div>
    </div>
    <div class="footer">
      <div class="footer-location">
        <div class="field-label">Registered Location</div>
        <div class="location-row">
          <span class="pin">&#128205;</span>
          <span>${escapeHtml(location)}</span>
        </div>
      </div>
      <div class="footer-qr">
        <div class="qr-label">Scan to Verify</div>
        <div class="qr-wrap"><img src="${qrDataUrl}" alt="Verification QR"/></div>
      </div>
      <div class="footer-right">
        <div class="field-label">Membership ID</div>
        <div class="id-value">${escapeHtml(applicationNo)}</div>
      </div>
    </div>
  </div>
</div>
</body>
</html>`;
};

const mmToPdfPoints = (mm) => (mm / 25.4) * 72;

const embedPngInSinglePagePdf = (pngBuffer) =>
  new Promise((resolve, reject) => {
    const widthPt = mmToPdfPoints(MEMBERSHIP_CARD_PDF_WIDTH_MM);
    const heightPt = mmToPdfPoints(MEMBERSHIP_CARD_PDF_HEIGHT_MM);

    const doc = new PDFDocument({
      size: [widthPt, heightPt],
      margin: 0,
      autoFirstPage: true,
    });

    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.image(pngBuffer, 0, 0, {
      width: widthPt,
      height: heightPt,
    });
    doc.end();
  });

/** Renders HTML at preview pixel size, screenshots the card, embeds as one PDF page. */
export const generateMembershipCardPdfBuffer = async (member, verificationUrl) => {
  const html = await buildMembershipCardHtml(member, verificationUrl);

  const browser = await puppeteer.launch({
    headless: "new",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({
      width: MEMBERSHIP_CARD_WIDTH_PX,
      height: MEMBERSHIP_CARD_HEIGHT_PX,
      deviceScaleFactor: 2,
    });
    await page.setContent(html, { waitUntil: "networkidle0" });
    await page.emulateMediaType("screen");

    const cardHandle = await page.$(".card");

    if (!cardHandle) {
      throw new Error("Membership card render target not found");
    }

    const pngBuffer = await cardHandle.screenshot({
      type: "png",
      omitBackground: false,
    });

    return embedPngInSinglePagePdf(pngBuffer);
  } finally {
    await browser.close();
  }
};