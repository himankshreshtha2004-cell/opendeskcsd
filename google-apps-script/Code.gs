/**
 * OpsDesk by CSD – Google Drive + Google Sheet receiver
 * Paste this into a new Apps Script project (script.google.com) under the COMPANY Google account,
 * change KEY below, then Deploy → New deployment → Web app
 *   Execute as: Me        Who has access: Anyone
 * Copy the Web app URL into OpsDesk → Museums & settings → Google Drive (or js/config.js).
 *
 * It can only CREATE files/folders inside "OpsDesk by CSD" and ADD rows to the "OpsDesk records" sheet.
 * It cannot read, list or delete anything, so a leaked key cannot expose or wipe your data.
 */
const KEY = 'CHANGE-THIS-TO-A-LONG-SECRET';
const ROOT_NAME = 'OpsDesk by CSD';
const SHEET_NAME = 'OpsDesk records';

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.key !== KEY) return out({ ok: false, error: 'Wrong key' });
    if (b.action === 'ping') return out({ ok: true, folder: root_().getUrl() });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (b.action === 'upload') {
        const folder = path_(b.path || []);
        const blob = Utilities.newBlob(Utilities.base64Decode(b.data), b.mime || 'application/octet-stream', b.name || 'file');
        const f = folder.createFile(blob);
        if (b.desc) f.setDescription(b.desc);
        return out({ ok: true, id: f.getId(), url: f.getUrl() });
      }
      if (b.action === 'log') {
        const ss = sheet_();
        let sh = ss.getSheetByName(b.sheet);
        if (!sh) { sh = ss.insertSheet(b.sheet); if (b.header) { sh.appendRow(b.header); sh.setFrozenRows(1); } }
        sh.appendRow(b.row || []);
        return out({ ok: true });
      }
    } finally { lock.releaseLock(); }
    return out({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function root_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('ROOT');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(ROOT_NAME);
  p.setProperty('ROOT', f.getId());
  return f;
}

function path_(parts) {
  let f = root_();
  parts.forEach(function (n) {
    n = String(n || '').slice(0, 100) || 'Other';
    const it = f.getFoldersByName(n);
    f = it.hasNext() ? it.next() : f.createFolder(n);
  });
  return f;
}

function sheet_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('SHEET');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create(SHEET_NAME);
  DriveApp.getFileById(ss.getId()).moveTo(root_());
  p.setProperty('SHEET', ss.getId());
  return ss;
}
