export const sleep = (delay: number) =>
  new Promise((resolve) => setTimeout(resolve, delay));

export const noop = () => {};

export const formatSAPDate = (date: Date) => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");

  return `${year}${month}${day}`;
};

export const formatSAPDateDash = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export function setProperty<T, K extends keyof T>(obj: T, key: K, value: T[K]) {
  obj[key] = value;
}

export const roundToTwoDecimals = (num: any) => {
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const trimLeadingSlash = (str: any) => {
  return str.replace(/^\+/, "");
};
