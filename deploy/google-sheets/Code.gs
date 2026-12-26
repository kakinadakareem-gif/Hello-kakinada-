/* Hello Kakinada: writes each enquiry into the first tab named "Leads".
   1. Open the Google Sheet, then Extensions > Apps Script, and paste this file.
   2. Project Settings > Script properties: add SECRET with the same value as LEAD_WEBHOOK_SECRET on the server.
   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
   4. Copy the /exec address into LEAD_WEBHOOK_URL.
   Anyone can reach the address, but without the secret nothing is written. */
function doPost(e) {
  var lock = LockService.getScriptLock()
  try {
    var b = JSON.parse(e.postData.contents), secret = PropertiesService.getScriptProperties().getProperty('SECRET')
    if (!secret || b.secret !== secret) return reply({ ok: false, error: 'Wrong secret' })
    var book = SpreadsheetApp.getActiveSpreadsheet()
    if (b.action === 'ping') return reply({ ok: true, sheet: book.getName() })
    if (b.action !== 'lead' || !b.row || !b.row.id) return reply({ ok: false, error: 'Nothing to write' })
    lock.waitLock(20000)
    var tab = book.getSheetByName('Leads') || book.insertSheet('Leads')
    if (tab.getLastRow() === 0) tab.appendRow(b.columns)
    var heads = tab.getRange(1, 1, 1, tab.getLastColumn()).getValues()[0], idCol = heads.indexOf('id') + 1
    if (!idCol) return reply({ ok: false, error: 'The Leads tab has no "id" column' })
    /* A repeat of the same lead is confirmed without writing it again. */
    var found = tab.getLastRow() > 1 && tab.getRange(2, idCol, tab.getLastRow() - 1, 1).createTextFinder(b.row.id).matchEntireCell(true).findNext()
    if (!found) {
      var row = tab.getLastRow() + 1, cells = tab.getRange(row, 1, 1, heads.length)
      cells.setNumberFormat('@').setValues([heads.map(function (h) { var v = b.row[h] == null ? '' : String(b.row[h]); return /^[=+\-@]/.test(v) && h !== 'phone' ? "'" + v : v })])
      SpreadsheetApp.flush()
    }
    return reply({ ok: true, id: b.row.id, duplicate: !!found })
  } catch (err) { return reply({ ok: false, error: String(err) }) } finally { lock.releaseLock() }
}
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON) }
