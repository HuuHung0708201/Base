export type Dict<T = any> = { [key: string]: T };

export interface ComponentData {
  startupParameters: Dict<string>;
}

export interface SelectOption<T = string> {
  key: T;
  text: string;
  descr?: string;
}
