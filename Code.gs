/**
 * Google Apps Script API สำหรับ "คลังเก็บรายละเอียดและไฟล์คลิป AI (Clip Studio Vault)"
 *
 * รองรับ:
 * 1. ซิงก์ข้อมูล 2 ทางกับ Google Sheets (Title, Description, Tags, 3 ช็อต: บท/พากย์/Prompt ภาพ/Prompt Flow, CTA, หัวข้อถัดไป, และลิงก์สื่อทั้งหมด)
 * 2. สร้างโฟลเดอร์ Google Drive แยกอัตโนมัติตามชื่อคลิปภายใต้โฟลเดอร์หลัก "Clip Studio Vault"
 * 3. อัปโหลดไฟล์คลิปเต็ม / คลิปแยก 3 ช็อต / ภาพที่เจนได้ จากหน้าเว็บแอปตรงขึ้น Google Drive
 * 4. สแกนดึงลิงก์ไฟล์จากโฟลเดอร์ Drive ของคลิปนั้นกลับมาใส่ในเว็บแอปอัตโนมัติ (เหมาะสำหรับไฟล์วิดีโอขนาดใหญ่ > 35MB ที่อัปโหลดตรงใน Drive)
 *
 * วิธีติดตั้งใน Google Sheets:
 * 1. เปิด Google Sheet ของคุณ → เมนู ส่วนขยาย (Extensions) → Apps Script
 * 2. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป แล้วกดบันทึก (Ctrl+S)
 * 3. กดปุ่ม "ทำให้ใช้งานได้" (Deploy) มุมขวาบน → "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 * 4. เลือกประเภทเป็น "เว็บแอป" (Web app)
 *    - คำอธิบาย: Clip Studio Vault API
 *    - ดำเนินการในฐานะ (Execute as): ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 * 5. กด "ทำให้ใช้งานได้" (Deploy) และกดอนุญาตสิทธิ์ (Authorize access)
 * 6. คัดลอก "URL ของเว็บแอป" (ลงท้ายด้วย /exec) ไปวางในปุ่ม "เชื่อม Google" บนหน้าเว็บแอป
 */

const SHEET_NAME = 'Clips';
const TIMEZONE = 'Asia/Bangkok';

// โฟลเดอร์หลักบน Google Drive ที่สร้างไว้ให้แล้ว (หากหาไม่พบ ระบบจะสร้างโฟลเดอร์ชื่อ "Clip Studio Vault" ให้อัตโนมัติ)
const DRIVE_ROOT_FOLDER_ID = '1KFXbnW90WrAoBSebFuObQItPO0qGQp2p';
const DRIVE_ROOT_FOLDER_NAME = 'Clip Studio Vault';

// (ไม่บังคับ) ตั้งรหัส PIN ป้องกันการเข้าถึง API เช่น '1234' (ปล่อยว่างไว้หากไม่ต้องการใช้ PIN)
const API_PIN = '';

const HEADERS = [
  'ID',
  'วันที่สร้าง',
  'สถานะ',
  'แพลตฟอร์ม',
  'ชื่อคลิป (Title)',
  'คำอธิบาย (Description)',
  'แท็ก (Tags)',
  'ลิงก์อ้างอิง / เผยแพร่',
  'ช็อต 1: 📝 บท',
  'ช็อต 1: 🎙️ พากย์',
  'ช็อต 1: Prompt ภาพ',
  'ช็อต 1: Prompt Flow',
  'ช็อต 2: 📝 บท',
  'ช็อต 2: 🎙️ พากย์',
  'ช็อต 2: Prompt ภาพ',
  'ช็อต 2: Prompt Flow',
  'ช็อต 3: 📝 บท',
  'ช็อต 3: 🎙️ พากย์',
  'ช็อต 3: Prompt ภาพ',
  'ช็อต 3: Prompt Flow',
  'CTA',
  'หัวข้อที่แนะนำต่อไป',
  'โฟลเดอร์ Drive',
  'คลิปเต็ม (Full Video)',
  'คลิปช็อต 1',
  'คลิปช็อต 2',
  'คลิปช็อต 3',
  'ภาพช็อต 1',
  'ภาพช็อต 2',
  'ภาพช็อต 3',
  'ภาพเพิ่มเติม',
  'อัปเดตล่าสุด',
  'Drive Folder ID'
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🎬 Clip Studio Vault')
    .addItem('✨ จัดรูปแบบตารางและหัวคอลัมน์', 'formatVaultSheet')
    .addItem('📁 ตรวจสอบโฟลเดอร์หลักบน Google Drive', 'checkRootDriveFolder')
    .addToUi();
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    setupSheetHeaders(sheet);
  } else if (sheet.getLastRow() === 0) {
    setupSheetHeaders(sheet);
  }
  return sheet;
}

function setupSheetHeaders(sheet) {
  if (sheet.getMaxColumns() < HEADERS.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), HEADERS.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.getRange(1, 1, 1, HEADERS.length)
    .setFontWeight('bold')
    .setBackground('#1E242B')
    .setFontColor('#FFFFFF')
    .setHorizontalAlignment('center')
    .setWrap(true);
  // แยกสีกลุ่มช็อต 1, 2, 3 และคลังสื่อให้ดูง่าย
  sheet.getRange(1, 9, 1, 4).setBackground('#9A3412');
  sheet.getRange(1, 13, 1, 4).setBackground('#1E40AF');
  sheet.getRange(1, 17, 1, 4).setBackground('#0F766E');
  sheet.getRange(1, 23, 1, 9).setBackground('#3F6212');
  sheet.setFrozenRows(1);
}

function formatVaultSheet() {
  const sheet = getOrCreateSheet();
  setupSheetHeaders(sheet);
  SpreadsheetApp.getUi().alert('จัดรูปแบบตาราง Clip Studio Vault เรียบร้อยแล้ว');
}

function checkRootDriveFolder() {
  const folder = getOrCreateRootFolder();
  SpreadsheetApp.getUi().alert('โฟลเดอร์หลักพร้อมใช้งาน:\n' + folder.getName() + '\n' + folder.getUrl());
}

function getOrCreateRootFolder() {
  if (DRIVE_ROOT_FOLDER_ID) {
    try {
      const existing = DriveApp.getFolderById(DRIVE_ROOT_FOLDER_ID);
      if (existing && !existing.isTrashed()) {
        return existing;
      }
    } catch (err) {
      // Fallback to search/create by name
    }
  }
  const it = DriveApp.getFoldersByName(DRIVE_ROOT_FOLDER_NAME);
  if (it.hasNext()) {
    return it.next();
  }
  return DriveApp.createFolder(DRIVE_ROOT_FOLDER_NAME);
}

function sanitizeFolderName(name) {
  const cleaned = String(name || 'Untitled Clip')
    .replace(/[\\/:*?"<>|#\[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'Untitled Clip').substring(0, 75);
}

function getOrCreateClipFolder(clipTitle, existingFolderId) {
  if (existingFolderId) {
    try {
      const existing = DriveApp.getFolderById(String(existingFolderId).trim());
      if (existing && !existing.isTrashed()) {
        return existing;
      }
    } catch (err) {
      // Folder may have been deleted; recreate below
    }
  }
  const root = getOrCreateRootFolder();
  const datePrefix = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const folderName = datePrefix + ' - ' + sanitizeFolderName(clipTitle);
  const existingByName = root.getFoldersByName(folderName);
  if (existingByName.hasNext()) {
    return existingByName.next();
  }
  return root.createFolder(folderName);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isAuthorized(pin) {
  if (!API_PIN) return true;
  return String(pin || '') === String(API_PIN);
}

function formatDateCell(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd HH:mm');
  }
  return String(val || '').trim();
}

function parseExtraImages(rawVal) {
  const str = String(rawVal || '').trim();
  if (!str) return [];
  try {
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed)) {
      return parsed
        .map(function (item) {
          if (typeof item === 'string') return { name: '', url: item.trim() };
          return {
            name: String(item.name || '').trim(),
            url: String(item.url || '').trim()
          };
        })
        .filter(function (x) { return !!x.url; });
    }
  } catch (e) {
    // Fallback: newline or comma separated URLs
  }
  return str
    .split(/\r?\n/)
    .map(function (line) { return line.trim(); })
    .filter(function (line) { return !!line; })
    .map(function (url) { return { name: '', url: url }; });
}

function serializeExtraImages(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return '';
  const cleaned = arr
    .map(function (item) {
      if (typeof item === 'string') return { name: '', url: item.trim() };
      return {
        name: String(item.name || '').trim(),
        url: String(item.url || '').trim()
      };
    })
    .filter(function (x) { return !!x.url; });
  return cleaned.length > 0 ? JSON.stringify(cleaned) : '';
}

function readAllRecords(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const records = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0] && !r[4]) continue;
    records.push({
      id: String(r[0] || ('clip_' + (i + 2))),
      createdAt: formatDateCell(r[1]),
      status: String(r[2] || 'ร่าง'),
      platform: String(r[3] || 'YouTube Shorts'),
      title: String(r[4] || ''),
      description: String(r[5] || ''),
      tags: String(r[6] || ''),
      sourceLink: String(r[7] || ''),
      shots: [
        {
          script: String(r[8] || ''),
          voiceover: String(r[9] || ''),
          imagePrompt: String(r[10] || ''),
          flowPrompt: String(r[11] || '')
        },
        {
          script: String(r[12] || ''),
          voiceover: String(r[13] || ''),
          imagePrompt: String(r[14] || ''),
          flowPrompt: String(r[15] || '')
        },
        {
          script: String(r[16] || ''),
          voiceover: String(r[17] || ''),
          imagePrompt: String(r[18] || ''),
          flowPrompt: String(r[19] || '')
        }
      ],
      cta: String(r[20] || ''),
      nextTopics: String(r[21] || ''),
      driveFolderUrl: String(r[22] || ''),
      media: {
        fullVideo: String(r[23] || ''),
        shot1Video: String(r[24] || ''),
        shot2Video: String(r[25] || ''),
        shot3Video: String(r[26] || ''),
        shot1Image: String(r[27] || ''),
        shot2Image: String(r[28] || ''),
        shot3Image: String(r[29] || ''),
        extraImages: parseExtraImages(r[30])
      },
      updatedAt: formatDateCell(r[31]),
      driveFolderId: String(r[32] || '')
    });
  }
  return records;
}

function buildRowValues(rec) {
  const nowStr = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm');
  const shots = Array.isArray(rec.shots) ? rec.shots : [];
  const s1 = shots[0] || {};
  const s2 = shots[1] || {};
  const s3 = shots[2] || {};
  const media = rec.media || {};

  return [
    String(rec.id || ''),
    String(rec.createdAt || nowStr),
    String(rec.status || 'ร่าง'),
    String(rec.platform || 'YouTube Shorts'),
    String(rec.title || ''),
    String(rec.description || ''),
    String(rec.tags || ''),
    String(rec.sourceLink || ''),
    String(s1.script || ''),
    String(s1.voiceover || ''),
    String(s1.imagePrompt || ''),
    String(s1.flowPrompt || ''),
    String(s2.script || ''),
    String(s2.voiceover || ''),
    String(s2.imagePrompt || ''),
    String(s2.flowPrompt || ''),
    String(s3.script || ''),
    String(s3.voiceover || ''),
    String(s3.imagePrompt || ''),
    String(s3.flowPrompt || ''),
    String(rec.cta || ''),
    String(rec.nextTopics || ''),
    String(rec.driveFolderUrl || ''),
    String(media.fullVideo || ''),
    String(media.shot1Video || ''),
    String(media.shot2Video || ''),
    String(media.shot3Video || ''),
    String(media.shot1Image || ''),
    String(media.shot2Image || ''),
    String(media.shot3Image || ''),
    serializeExtraImages(media.extraImages),
    nowStr,
    String(rec.driveFolderId || '')
  ];
}

function findRowById(sheet, targetId) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(targetId)) {
      return i + 2;
    }
  }
  return -1;
}

function getSlotPrefixAndColumn(slot) {
  const map = {
    fullVideo: { prefix: '[Full] ', col: 24 },
    shot1Video: { prefix: '[Shot1_Video] ', col: 25 },
    shot2Video: { prefix: '[Shot2_Video] ', col: 26 },
    shot3Video: { prefix: '[Shot3_Video] ', col: 27 },
    shot1Image: { prefix: '[Shot1_Image] ', col: 28 },
    shot2Image: { prefix: '[Shot2_Image] ', col: 29 },
    shot3Image: { prefix: '[Shot3_Image] ', col: 30 },
    extraImage: { prefix: '[Image] ', col: 31 }
  };
  return map[slot] || { prefix: '[Media] ', col: 31 };
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (!isAuthorized(params.pin)) {
      return jsonResponse({ ok: false, error: 'รหัส PIN ไม่ถูกต้อง' });
    }
    const sheet = getOrCreateSheet();
    const records = readAllRecords(sheet);
    let rootFolderUrl = '';
    try {
      rootFolderUrl = getOrCreateRootFolder().getUrl();
    } catch (err) {
      rootFolderUrl = '';
    }
    return jsonResponse({
      ok: true,
      sheetName: sheet.getName(),
      rootFolderUrl: rootFolderUrl,
      count: records.length,
      records: records
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!isAuthorized(body.pin)) {
      return jsonResponse({ ok: false, error: 'รหัส PIN ไม่ถูกต้อง' });
    }

    const sheet = getOrCreateSheet();
    const action = body.action;

    if (action === 'upsert') {
      const rec = body.record;
      if (!rec || !rec.id) {
        return jsonResponse({ ok: false, error: 'ข้อมูลไม่ครบถ้วน (ไม่มี ID)' });
      }
      const rowValues = buildRowValues(rec);
      const foundRow = findRowById(sheet, rec.id);
      const targetRow = foundRow !== -1 ? foundRow : sheet.getLastRow() + 1;

      sheet.getRange(targetRow, 2).setNumberFormat('@');
      sheet.getRange(targetRow, 32).setNumberFormat('@');
      sheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);

      return jsonResponse({
        ok: true,
        action: foundRow !== -1 ? 'updated' : 'inserted',
        id: rec.id,
        updatedAt: rowValues[31]
      });
    }

    if (action === 'delete') {
      const targetId = String(body.id || '');
      if (!targetId) {
        return jsonResponse({ ok: false, error: 'ไม่พบ ID ที่ต้องการลบ' });
      }
      const foundRow = findRowById(sheet, targetId);
      if (foundRow !== -1) {
        sheet.deleteRow(foundRow);
        return jsonResponse({ ok: true, action: 'deleted', id: targetId });
      }
      return jsonResponse({ ok: true, action: 'not_found', id: targetId });
    }

    if (action === 'replace_all') {
      const records = Array.isArray(body.records) ? body.records : [];
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        sheet.deleteRows(2, lastRow - 1);
      }
      if (records.length > 0) {
        const rows = records.map(buildRowValues);
        sheet.getRange(2, 2, rows.length, 1).setNumberFormat('@');
        sheet.getRange(2, 32, rows.length, 1).setNumberFormat('@');
        sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
      }
      return jsonResponse({ ok: true, action: 'replaced', count: records.length });
    }

    if (action === 'ensure_folder') {
      const folder = getOrCreateClipFolder(body.title || body.clipId, body.driveFolderId);
      const folderId = folder.getId();
      const folderUrl = folder.getUrl();

      if (body.clipId) {
        const row = findRowById(sheet, body.clipId);
        if (row !== -1) {
          sheet.getRange(row, 23).setValue(folderUrl);
          sheet.getRange(row, 33).setValue(folderId);
        }
      }

      return jsonResponse({
        ok: true,
        folderId: folderId,
        folderUrl: folderUrl,
        folderName: folder.getName()
      });
    }

    if (action === 'upload_media') {
      const base64Data = String(body.base64Data || '');
      const rawName = String(body.fileName || 'file');
      const mimeType = String(body.mimeType || 'application/octet-stream');
      const slot = String(body.slot || 'extraImage');

      if (!base64Data) {
        return jsonResponse({ ok: false, error: 'ไม่พบข้อมูลไฟล์สำหรับอัปโหลด' });
      }

      const folder = getOrCreateClipFolder(body.title || body.clipId, body.driveFolderId);
      const slotInfo = getSlotPrefixAndColumn(slot);
      const safeFileName = rawName.replace(/[\\/:*?"<>|]+/g, '_');
      const finalName = safeFileName.indexOf(slotInfo.prefix.trim()) === 0
        ? safeFileName
        : slotInfo.prefix + safeFileName;

      const bytes = Utilities.base64Decode(base64Data);
      const blob = Utilities.newBlob(bytes, mimeType, finalName);
      const createdFile = folder.createFile(blob);

      const fileId = createdFile.getId();
      const fileUrl = createdFile.getUrl();
      const folderId = folder.getId();
      const folderUrl = folder.getUrl();

      // อัปเดตคอลัมน์ใน Sheet อัตโนมัติหากมีแถวของคลิปนี้อยู่แล้ว
      if (body.clipId) {
        const row = findRowById(sheet, body.clipId);
        if (row !== -1) {
          sheet.getRange(row, 23).setValue(folderUrl);
          sheet.getRange(row, 33).setValue(folderId);
          if (slot === 'extraImage') {
            const existing = parseExtraImages(sheet.getRange(row, 31).getValue());
            existing.push({ name: finalName, url: fileUrl });
            sheet.getRange(row, 31).setValue(serializeExtraImages(existing));
          } else {
            sheet.getRange(row, slotInfo.col).setValue(fileUrl);
          }
          const nowStr = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm');
          sheet.getRange(row, 32).setNumberFormat('@').setValue(nowStr);
        }
      }

      return jsonResponse({
        ok: true,
        slot: slot,
        fileId: fileId,
        fileName: finalName,
        fileUrl: fileUrl,
        mimeType: mimeType,
        folderId: folderId,
        folderUrl: folderUrl
      });
    }

    if (action === 'scan_folder') {
      const folder = getOrCreateClipFolder(body.title || body.clipId, body.driveFolderId);
      const filesIt = folder.getFiles();
      const files = [];
      const matched = {
        fullVideo: '',
        shot1Video: '',
        shot2Video: '',
        shot3Video: '',
        shot1Image: '',
        shot2Image: '',
        shot3Image: '',
        extraImages: []
      };

      while (filesIt.hasNext()) {
        const f = filesIt.next();
        if (f.isTrashed()) continue;
        const name = f.getName();
        const url = f.getUrl();
        const mime = f.getMimeType();
        const lower = name.toLowerCase();

        files.push({
          id: f.getId(),
          name: name,
          url: url,
          mimeType: mime,
          size: f.getSize()
        });

        if (/^\[full\]/i.test(name) || (/full|เต็ม/i.test(lower) && mime.indexOf('video/') === 0)) {
          if (!matched.fullVideo) matched.fullVideo = url;
        } else if (/^\[shot1_video\]/i.test(name) || (/shot\s*1|ช็อต\s*1/i.test(lower) && mime.indexOf('video/') === 0)) {
          if (!matched.shot1Video) matched.shot1Video = url;
        } else if (/^\[shot2_video\]/i.test(name) || (/shot\s*2|ช็อต\s*2/i.test(lower) && mime.indexOf('video/') === 0)) {
          if (!matched.shot2Video) matched.shot2Video = url;
        } else if (/^\[shot3_video\]/i.test(name) || (/shot\s*3|ช็อต\s*3/i.test(lower) && mime.indexOf('video/') === 0)) {
          if (!matched.shot3Video) matched.shot3Video = url;
        } else if (/^\[shot1_image\]/i.test(name) || (/shot\s*1|ช็อต\s*1/i.test(lower) && mime.indexOf('image/') === 0)) {
          if (!matched.shot1Image) matched.shot1Image = url;
        } else if (/^\[shot2_image\]/i.test(name) || (/shot\s*2|ช็อต\s*2/i.test(lower) && mime.indexOf('image/') === 0)) {
          if (!matched.shot2Image) matched.shot2Image = url;
        } else if (/^\[shot3_image\]/i.test(name) || (/shot\s*3|ช็อต\s*3/i.test(lower) && mime.indexOf('image/') === 0)) {
          if (!matched.shot3Image) matched.shot3Image = url;
        } else if (mime.indexOf('image/') === 0) {
          matched.extraImages.push({ name: name, url: url });
        }
      }

      return jsonResponse({
        ok: true,
        folderId: folder.getId(),
        folderUrl: folder.getUrl(),
        folderName: folder.getName(),
        files: files,
        matched: matched
      });
    }

    return jsonResponse({ ok: false, error: 'ไม่รู้จักคำสั่ง: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}
