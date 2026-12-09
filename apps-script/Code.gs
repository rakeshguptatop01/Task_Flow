/**
 * TaskFlow — Google Apps Script Backend API
 * Spreadsheet ID: 1mS7KBCBjfN5RtTFilhwHaw5IW-LiIpqMWAxpY_KrysU
 *
 * Deploy as Web App:
 *   Execute as: Me
 *   Who has access: Anyone (so the PWA can call it directly without OAuth popups)
 */

const SPREADSHEET_ID = '1mS7KBCBjfN5RtTFilhwHaw5IW-LiIpqMWAxpY_KrysU';

const CATEGORY_TO_SHEET = {
  'Quick Capture': 'Quick_Capture',
  'To-be Schedule': 'To_Be_Schedule',
  'Waiting List': 'Waiting_List',
  'Some Day': 'Some_Day',
  'Delegation': 'Delegation',
  'Scheduled': 'Scheduled_Tasks',
};

const ALL_SHEETS = [
  'Quick_Capture',
  'To_Be_Schedule',
  'Waiting_List',
  'Some_Day',
  'Delegation',
  'Scheduled_Tasks',
];

const HEADERS = [
  'ID',
  'S.No',
  'Noted On',
  'Task',
  'Category',
  'Scheduled Date',
  'Delegated To',
  'Priority',
  'Status',
  'Done At',
  'Remarks',
  'Updated At',
];

function getSpreadsheet_() {
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {}
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function setupSheets() {
  const ss = getSpreadsheet_();
  ALL_SHEETS.forEach((name) => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    const firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
    const hasHeaders = firstRow[0] === 'ID' && firstRow[3] === 'Task';
    if (!hasHeaders) {
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
      const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
      headerRange.setBackground('#171717');
      headerRange.setFontColor('#ffffff');
      headerRange.setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  });
  return { ok: true, sheets: ALL_SHEETS };
}

function sheetNameForTask_(category, scheduledDate) {
  if (scheduledDate && String(scheduledDate).trim() !== '') {
    return 'Scheduled_Tasks';
  }
  return CATEGORY_TO_SHEET[category] || 'Quick_Capture';
}

function formatDateCell_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(val);
}

function formatTimestampCell_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return val.toISOString();
  }
  return String(val);
}

function rowToTask_(row, sheetName) {
  return {
    id: String(row[0] || ''),
    sNo: Number(row[1] || 0),
    notedOn: formatTimestampCell_(row[2]),
    task: String(row[3] || ''),
    category: String(row[4] || 'Quick Capture'),
    scheduledDate: formatDateCell_(row[5]),
    delegatedTo: String(row[6] || ''),
    priority: String(row[7] || 'Medium'),
    status: String(row[8] || 'Pending'),
    doneAt: formatTimestampCell_(row[9]),
    remarks: String(row[10] || ''),
    updatedAt: formatTimestampCell_(row[11]),
    _sheet: sheetName,
  };
}

function taskToRow_(task, sNo) {
  return [
    task.id || Utilities.getUuid().slice(0, 8),
    sNo,
    task.notedOn || new Date().toISOString(),
    task.task || '',
    task.category || 'Quick Capture',
    task.scheduledDate || '',
    task.delegatedTo || '',
    task.priority || 'Medium',
    task.status || 'Pending',
    task.doneAt || '',
    task.remarks || '',
    task.updatedAt || new Date().toISOString(),
  ];
}

function getAllTasks_() {
  const ss = getSpreadsheet_();
  setupSheets();
  const byId = {};
  const orderedIds = [];

  ALL_SHEETS.forEach((sheetName) => {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;
    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    values.forEach((row) => {
      if ((row[0] || row[3]) && String(row[8] || '') !== 'Void') {
        const task = rowToTask_(row, sheetName);
        if (!task.id) return;
        if (!byId[task.id]) {
          byId[task.id] = task;
          orderedIds.push(task.id);
        } else {
          const prevTime = new Date(byId[task.id].updatedAt || byId[task.id].notedOn || 0).getTime();
          const nextTime = new Date(task.updatedAt || task.notedOn || 0).getTime();
          if (nextTime >= prevTime) {
            byId[task.id] = task;
          }
        }
      }
    });
  });

  return orderedIds.map((id) => byId[id]);
}

function findAllTaskRows_(ss, id) {
  const matches = [];
  if (!id) return matches;
  for (let i = 0; i < ALL_SHEETS.length; i++) {
    const sheetName = ALL_SHEETS[i];
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) continue;
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) continue;
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let r = 0; r < ids.length; r++) {
      if (String(ids[r][0]) === String(id)) {
        matches.push({ sheet, sheetName, rowIndex: r + 2 });
      }
    }
  }
  return matches;
}

function findTaskRow_(ss, id) {
  const matches = findAllTaskRows_(ss, id);
  return matches.length > 0 ? matches[0] : null;
}

function renumberSheet_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const nums = [];
  for (let i = 1; i <= lastRow - 1; i++) {
    nums.push([i]);
  }
  sheet.getRange(2, 2, lastRow - 1, 1).setValues(nums);
}

function createTask_(payload) {
  const ss = getSpreadsheet_();
  setupSheets();

  // Idempotency guard: if this task ID already exists (active or Void), do not append a duplicate row
  if (payload && payload.id) {
    const existingMatch = findTaskRow_(ss, payload.id);
    if (existingMatch) {
      const currentRow = existingMatch.sheet
        .getRange(existingMatch.rowIndex, 1, 1, HEADERS.length)
        .getValues()[0];
      return {
        ok: true,
        task: rowToTask_(currentRow, existingMatch.sheetName),
        deduplicated: true,
      };
    }
  }

  const targetSheetName = sheetNameForTask_(payload.category, payload.scheduledDate);
  const sheet = ss.getSheetByName(targetSheetName);
  const sNo = Math.max(1, sheet.getLastRow());
  const row = taskToRow_(payload, sNo);
  sheet.appendRow(row);
  return { ok: true, task: rowToTask_(row, targetSheetName) };
}

function updateTask_(payload) {
  const ss = getSpreadsheet_();
  const matches = findAllTaskRows_(ss, payload.id);
  if (matches.length === 0) {
    return createTask_(payload);
  }

  // Prefer the first non-Void row if duplicates exist; void any extra duplicate rows
  let primaryIndex = 0;
  for (let i = 0; i < matches.length; i++) {
    const statusVal = String(matches[i].sheet.getRange(matches[i].rowIndex, 9).getValue() || '');
    if (statusVal !== 'Void') {
      primaryIndex = i;
      break;
    }
  }

  const found = matches[primaryIndex];
  const now = new Date().toISOString();
  for (let i = 0; i < matches.length; i++) {
    if (i === primaryIndex) continue;
    matches[i].sheet.getRange(matches[i].rowIndex, 9).setValue('Void');
    matches[i].sheet.getRange(matches[i].rowIndex, 12).setValue(now);
  }

  const currentRow = found.sheet.getRange(found.rowIndex, 1, 1, HEADERS.length).getValues()[0];
  const existing = rowToTask_(currentRow, found.sheetName);

  const merged = {
    id: existing.id,
    notedOn: payload.notedOn !== undefined ? payload.notedOn : existing.notedOn,
    task: payload.task !== undefined ? payload.task : existing.task,
    category: payload.category !== undefined ? payload.category : existing.category,
    scheduledDate: payload.scheduledDate !== undefined ? payload.scheduledDate : existing.scheduledDate,
    delegatedTo: payload.delegatedTo !== undefined ? payload.delegatedTo : existing.delegatedTo,
    priority: payload.priority !== undefined ? payload.priority : existing.priority,
    status: payload.status !== undefined ? payload.status : existing.status,
    doneAt: payload.doneAt !== undefined ? payload.doneAt : existing.doneAt,
    remarks: payload.remarks !== undefined ? payload.remarks : existing.remarks,
    updatedAt: payload.updatedAt || now,
  };

  const targetSheetName = sheetNameForTask_(merged.category, merged.scheduledDate);

  if (targetSheetName === found.sheetName) {
    const updatedRow = taskToRow_(merged, existing.sNo || found.rowIndex - 1);
    found.sheet.getRange(found.rowIndex, 1, 1, HEADERS.length).setValues([updatedRow]);
    return { ok: true, task: rowToTask_(updatedRow, targetSheetName) };
  } else {
    found.sheet.deleteRow(found.rowIndex);
    renumberSheet_(found.sheet);
    const destSheet = ss.getSheetByName(targetSheetName);
    const sNo = Math.max(1, destSheet.getLastRow());
    const newRow = taskToRow_(merged, sNo);
    destSheet.appendRow(newRow);
    return { ok: true, task: rowToTask_(newRow, targetSheetName) };
  }
}

function deleteTask_(id) {
  const ss = getSpreadsheet_();
  const matches = findAllTaskRows_(ss, id);
  if (matches.length === 0) return { ok: true, deleted: false };
  const now = new Date().toISOString();
  matches.forEach((found) => {
    found.sheet.getRange(found.rowIndex, 9).setValue('Void'); // Status column
    found.sheet.getRange(found.rowIndex, 12).setValue(now);   // Updated At column
  });
  return { ok: true, deleted: true, status: 'Void', count: matches.length };
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'list';
  try {
    if (action === 'setup') {
      return jsonResponse_(setupSheets());
    }
    const tasks = getAllTasks_();
    return jsonResponse_({
      ok: true,
      tasks: tasks,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action;

    if (action === 'create') {
      return jsonResponse_(createTask_(body.task));
    }
    if (action === 'update' || action === 'reschedule') {
      return jsonResponse_(updateTask_(body.task));
    }
    if (action === 'delete') {
      return jsonResponse_(deleteTask_(body.id));
    }
    if (action === 'setup') {
      return jsonResponse_(setupSheets());
    }
    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  } finally {
    try {
      lock.releaseLock();
    } catch (e2) {}
  }
}
