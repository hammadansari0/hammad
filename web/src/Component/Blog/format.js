export const readingMinutes = (body) => Math.max(1, Math.round(String(body ?? '').split(/\s+/).filter(Boolean).length / 200));

// The same words on the server and in every browser, whatever its language.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = (iso) => {
  const [year, month, day] = String(iso ?? '').split('-').map(Number);
  return year && month && day ? `${day} ${MONTHS[month - 1]} ${year}` : '';
};
