/**
 * Google Apps Script Collector for XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan
 *
 * SETUP (45 seconds):
 * 1. Open XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan in Google Sheets.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any starter code, paste this entire file, and press Ctrl+S / Cmd+S.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Click Deploy, authorize, and copy the Web app URL (ends in /exec).
 */
function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Survey Responses');
    if (!sheet) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Missing Survey Responses tab' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var joinArr = function(arr) {
      return Array.isArray(arr) ? arr.join('; ') : '';
    };

    var row = [
      data.submittedAtIso || new Date().toISOString(),
      data.householdLabel || data.householdId || '',
      data.respondentName || '',
      data.wakeVibe || '',
      joinArr(data.coffee),
      joinArr(data.tea),
      joinArr(data.milk),
      joinArr(data.juice),
      joinArr(data.fruit),
      joinArr(data.yogurt),
      joinArr(data.bakery),
      joinArr(data.spreads),
      joinArr(data.dietary),
      data.notes || '',
      data.submissionId || ''
    ];

    sheet.appendRow(row);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, rowAppended: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'Fairmont Continental Breakfast Collector', version: 'v1' })
  ).setMimeType(ContentService.MimeType.JSON);
}
