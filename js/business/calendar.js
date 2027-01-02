export const localDate = (now=Date.now()) => {
  const d=new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
export function endOfDay(now) {
  const d=new Date(now);
  return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime();
}
