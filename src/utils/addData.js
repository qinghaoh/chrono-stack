import { getCategoryName, isTable } from './timelineParser';
import { toCsv, toText } from './timelineFiles';
import { readData } from './work';

const getKey = ({ category, name, startStr, endStr }) =>
  JSON.stringify([getCategoryName(category), name, startStr, endStr]);
const getContents = events => events.map(event => getKey(event) + (event.note ?? '')).sort().join('\n');

/**
 * Data without any categories gets its name as one, so that it stays apart from the other data
 */
function nameCategory(events, name) {
  if (!name || events.some(event => event.category !== null)) return events;
  const category = name.replaceAll(',', '，').replaceAll('|', '｜'); // these separate entries in text
  return events.map(event => ({ ...event, category }));
}

/**
 * Text that holds the `events`, of which the last ones were `added` to the current data. If
 * possible, the text of the user stays as it is and gets new lines at the end.
 */
function writeTogether(current, events, added, title, resolution) {
  const extended = (current.title === null && title ? `# ${title}\n` : '') + current.text.trimEnd();
  const lines = toText(added);
  const all = toText(events, title);
  const candidates = [
    lines.replacedCount === 0 && `${extended}\n${lines.text}`,
    !isTable(current.text) && all.replacedCount === 0 && all.text,
  ];

  // Lines mean something else in some texts, such as a table, so make sure that nothing is lost
  const contents = getContents(events);
  const isComplete = (text) => {
    const data = readData(text, resolution);
    return data.title === title && getContents(data.events) === contents && data.problems.length <= current.problems.length;
  };
  return candidates.find(text => text && isComplete(text))
    ?? (title ? `# ${title}\n` : '') + toCsv(events).replaceAll('\r\n', '\n');
}

/** @import { Data } from './work' */

/**
 * Add the entries of `other` to the `current` data. Categories with the same name become one,
 * and entries that are already there are left out. `title` and `otherName` are the names of the
 * two, and may be null. Returns
 * - data: everything together, titled `title`. New categories come after those arranged before.
 * - visible: the ids of the categories to show, if only those in `visible` were shown so far
 * - count: how many entries were added. With 0, nothing else is returned.
 * @param {Data} current
 * @param {Data} other
 * @returns {{ count: number, data?: Data, visible?: number[] | null }}
 */
export function addData(current, other, { title, otherName, visible, resolution }) {
  const events = nameCategory(current.events, title);
  const known = new Set(events.map(getKey));
  const added = nameCategory(other.events, other.title ?? otherName).filter(event => !known.has(getKey(event)));
  if (added.length === 0) return { count: 0 };

  const data = readData(writeTogether(current, [...events, ...added], added, title, resolution), resolution);
  const names = [...new Set(data.events.map(event => event.category))].map(getCategoryName);
  const { categoryOrder } = current;
  const oldNames = new Set(events.map(event => getCategoryName(event.category)));
  const newIds = [...names.keys()].filter(id => !oldNames.has(names[id]));
  const addedNames = new Set(added.map(event => getCategoryName(event.category)));
  const addedIds = [...names.keys()].filter(id => addedNames.has(names[id]));

  return {
    count: added.length,
    data: { ...data, categoryOrder: categoryOrder && [...categoryOrder, ...newIds] },
    visible: visible && [...new Set([...visible, ...addedIds])],
  };
}
