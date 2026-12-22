export const readingMinutes = (body) => Math.max(1, Math.round(String(body ?? '').split(/\s+/).filter(Boolean).length / 200));

// The same words on the server and in every browser, whatever its language.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = (iso) => {
  const [year, month, day] = String(iso ?? '').split('-').map(Number);
  return year && month && day ? `${day} ${MONTHS[month - 1]} ${year}` : '';
};

const month = (value) => {
  const [year, m] = String(value ?? '').split('-').map(Number);
  return m ? `${MONTHS[m - 1].slice(0, 3)} ${year}` : String(value ?? '');
};
// "Apr 2025 – May 2025". Entries without a start date show what was typed instead.
export const period = ({ start, end, current, duration }) => {
  if (!start) return duration || (current ? 'Present' : '');
  const to = current ? 'Present' : month(end);
  return to ? `${month(start)} – ${to}` : month(start);
};
