/**
 * Google Apps Script Collector (v2) for XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan
 *
 * SETUP (45 seconds):
 * 1. Open XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan in Google Sheets.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any starter code, paste this entire file, and press Ctrl+S / Cmd+S.
 * 4. Click Deploy -> New deployment (or Manage deployments -> Edit -> New version) -> Web app.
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

    var formatRank = function(arr) {
      if (!Array.isArray(arr) || arr.length === 0) return '';
      var parts = [];
      for (var i = 0; i < arr.length; i++) {
        parts.push((i + 1) + '. ' + arr[i]);
      }
      return parts.join(' > ');
    };

    var row = [
      data.submittedAtIso || new Date().toISOString(),
      joinArr(data.households),
      joinArr(data.selectedPeople),
      typeof data.peopleCount === 'number' ? data.peopleCount : (Array.isArray(data.selectedPeople) ? data.selectedPeople.length : 0),
      data.wakeVibe || '',
      formatRank(data.stationRanking),
      data.rankCustomized ? 'Yes' : 'Default order',
      joinArr(data.wouldEatDrinks),
      joinArr(data.wouldEatFood),
      joinArr(data.hardPassItems),
      joinArr(data.milk),
      joinArr(data.dietary),
      data.realisticMorning || '',
      data.skipsAndBrands || '',
      data.schemaVersion || 'v2',
      data.submissionId || ''
    ];

    sheet.appendRow(row);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, rowAppended: true, schemaVersion: data.schemaVersion || 'v2' })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'Fairmont Continental Breakfast Collector', version: 'v2' })
  ).setMimeType(ContentService.MimeType.JSON);
}
