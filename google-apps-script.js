// ============================================================
//  GOOGLE APPS SCRIPT — Paste this into your Google Sheet
// ============================================================
//
//  SETUP STEPS:
//  1. Create a new Google Sheet
//  2. Go to Extensions > Apps Script
//  3. Delete any code in the editor and paste ALL of this code
//  4. Click "Deploy" > "New deployment"
//  5. Select type: "Web app"
//  6. Set "Execute as": Me
//  7. Set "Who has access": Anyone
//  8. Click "Deploy" and copy the URL
//  9. Paste that URL into index.html where it says YOUR_APPS_SCRIPT_URL_HERE
//
// ============================================================

// Column headers — these match the form field names
const HEADERS = [
  'timestamp',
  'role',
  // Teacher fields
  't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8',
  // Parent fields
  'p1', 'p2', 'p3', 'p4', 'p5', 'p6',
  // Student fields
  's1', 's2', 's3', 's4', 's5', 's6',
  // Shared fields
  'd1', 'm1', 'm2', 'm3', 'm4', 'm5', 'd3', 'd4', 'd5'
];

// Friendly header names for the sheet
const HEADER_LABELS = [
  'Timestamp',
  'Role',
  // Teacher
  'T-CBE Familiarity', 'T-Implementation Duration', 'T-Challenges', 'T-Workload Impact',
  'T-Greatest Challenge', 'T-Support Types Needed', 'T-Openness to Digital', 'T-Must Have Feature',
  // Parent
  'P-CBE Awareness', 'P-Communication Channels', 'P-Challenges', 'P-Support Needs',
  'P-Mobile App Interest', 'P-Biggest Concern',
  // Student
  'S-CBE Feeling', 'S-Difficulties', 'S-What Would Help', 'S-Device Access',
  'S-App Interest', 'S-One Thing Better',
  // Shared
  'D-Top Support Needs', 'M-Affordable/Free', 'M-Swahili', 'M-Works Offline',
  'M-Easy to Use', 'M-Ministry Endorsed', 'D-Recommendation', 'D-Follow Up Interest', 'D-Contact'
];

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    // Add headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADER_LABELS);
      // Bold and freeze header row
      sheet.getRange(1, 1, 1, HEADER_LABELS.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }

    // Parse the incoming data
    var data = JSON.parse(e.postData.contents);

    // Build row in correct column order
    var row = HEADERS.map(function(key) {
      return data[key] || '';
    });

    // Append to sheet
    sheet.appendRow(row);

    // Return success
    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Required for GET requests (Apps Script health check)
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'CBE Survey endpoint is running' }))
    .setMimeType(ContentService.MimeType.JSON);
}
