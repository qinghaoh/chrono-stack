/**
 * Reading and writing CSV tables of timeline entries
 */

export const CSV_COLUMNS = ['category', 'name', 'start', 'end', 'note'];

// Other headings that people use for the same columns
const COLUMN_ALIASES = {
  category: ['category', 'group', '類別', '类别', '分類', '分类'],
  name: ['name', 'title', 'event', '名稱', '名称', '姓名'],
  start: ['start', 'from', 'begin', '開始', '开始', '起始'],
  end: ['end', 'to', 'until', '結束', '结束'],
  note: ['note', 'notes', 'comment', '備註', '备注', '註', '注'],
};

// Excel uses semicolons in some countries, and copying cells gives tabs
const DELIMITERS = [',', '\t', ';'];

const PLAIN_DATE = /^-?\d+(?:[-/]\d{1,2}){0,2}$/;

/**
 * Split CSV text into rows of cells: [{ line, cells }]. Quoted cells may contain
 * delimiters, line breaks and doubled quotes. Blank rows are left out.
 */
function parseRows(text, delimiter) {
  const rows = [];
  let cells = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;

  const endRow = () => {
    cells.push(cell.trim());
    if (cells.some(value => value)) rows.push({ line: rowLine, cells });
    cells = [];
    cell = '';
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '\n') line++;

    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (char === delimiter) {
      cells.push(cell.trim());
      cell = '';
    } else if (char === '\n') {
      endRow();
      rowLine = line;
    } else {
      cell += char;
    }
  }
  endRow();
  return rows;
}

/**
 * Column positions from a heading row, or null if it is not one
 */
function readHeading(cells) {
  const headings = cells.map(cell =>
    cell.toLowerCase().replace(/[\s_]/g, '').replace(/(?<=.)(year|date|年|日期)$/, '')
  );
  const columns = {};
  for (const [column, aliases] of Object.entries(COLUMN_ALIASES)) {
    const index = headings.findIndex(heading => aliases.includes(heading));
    if (index >= 0) columns[column] = index;
  }
  return 'name' in columns && 'start' in columns && 'end' in columns ? columns : null;
}

/**
 * Without a heading, the columns can still be told from where the two dates are
 */
function guessColumns(cells) {
  const isDate = index => PLAIN_DATE.test(cells[index] ?? '');
  if (isDate(2) && isDate(3)) return { category: 0, name: 1, start: 2, end: 3, note: 4 };
  if (isDate(1) && isDate(2)) return { name: 0, start: 1, end: 2, note: 3 };
  return null;
}

/**
 * Read a table of entries: [{ line, text, category, name, start, end, note }],
 * or null if the text is not a table
 */
export function readCsv(text) {
  const firstLine = text.trimStart().split('\n', 1)[0];
  for (const delimiter of DELIMITERS) {
    const firstCells = parseRows(firstLine, delimiter)[0]?.cells ?? [];
    const heading = readHeading(firstCells);
    const columns = heading ?? guessColumns(firstCells);
    if (!columns) continue;

    return parseRows(text, delimiter).slice(heading ? 1 : 0).map(({ line, cells }) => ({
      line,
      text: cells.join(delimiter === '\t' ? ' ' : delimiter),
      ...Object.fromEntries(CSV_COLUMNS.map(column => [column, cells[columns[column]] ?? ''])),
    }));
  }
  return null;
}

export function writeCsv(rows) {
  const quote = value => /[",;\t\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  return rows.map(row => `${row.map(quote).join(',')}\r\n`).join('');
}
