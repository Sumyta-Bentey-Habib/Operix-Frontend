const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDisplayDate = (value: string): string => dateFormatter.format(new Date(value));
export const formatDisplayDateTime = (value: string): string =>
  dateTimeFormatter.format(new Date(value));
export const formatDate = formatDisplayDate;
