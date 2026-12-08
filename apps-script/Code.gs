/**
 * Lift Log ↔ Google Sheet sync.
 * Setup: Extensions → Apps Script → paste this file.
 * Project Settings → Script properties → add TOKEN = <a long random secret>.
 * Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 * Paste the /exec URL and the token into Lift Log → Settings.
 */
var SHEET_NAME = 'Log';
var COLUMNS = ['session_id', 'date', 'day_id', 'day_name', 'exercise_id', 'exercise', 'set',
               'weight', 'reps', 'rir', 'start', 'end', 'notes'];

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function checkToken_(token) {
  var expected = PropertiesService.getScriptProperties().getProperty('TOKEN');
  return expected && token && String(token) === String(expected);
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

/** GET ?token=... → { ok, rows: [ {session_id, date, ...}, ... ] } */
function doGet(e) {
  if (!checkToken_(e && e.parameter && e.parameter.token)) return json_({ ok: false, error: 'bad token' });
  var sh = sheet_();
  var values = sh.getDataRange().getDisplayValues();
  if (values.length < 2) return json_({ ok: true, rows: [] });
  var header = values[0];
  var rows = values.slice(1).filter(function (r) { return r[0]; }).map(function (r) {
    var o = {};
    header.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  });
  return json_({ ok: true, rows: rows });
}

/** POST (text/plain body) { token, rows: [[...], ...] } → replaces the Log sheet. */
function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  if (!checkToken_(body.token)) return json_({ ok: false, error: 'bad token' });
  var rows = body.rows || [];
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy, try again' });
  try {
    var sh = sheet_();
    sh.clearContents();
    var data = [COLUMNS].concat(rows.map(function (r) {
      var row = r.slice(0, COLUMNS.length);
      while (row.length < COLUMNS.length) row.push('');
      return row;
    }));
    sh.getRange(1, 1, data.length, 2).setNumberFormat('@');  // session_id, date stay text
    sh.getRange(1, 11, data.length, 2).setNumberFormat('@'); // start, end stay text
    sh.getRange(1, 1, data.length, COLUMNS.length).setValues(data);
    sh.setFrozenRows(1);
    return json_({ ok: true, rows: rows.length });
  } finally {
    lock.releaseLock();
  }
}
