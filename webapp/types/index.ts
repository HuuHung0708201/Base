export interface ParentData {
  ConversionScore: number;
  Dvdm: string;
  FolderType: string;
  Magms: string;
  Manhomtc: string;
  Nhomtc: string;
  PassFail: string;
  Score: number;
  Tieuchi: string;
  Tytrong: string;
  Wiid: string;
  categories: Categories[];
}

export interface DataNCC {
  Mancc: string;
  Tenncc: string;
  Diemnl: string;
  Danhgia: string;
  Diachincc: string;
}

export interface Categories {
  ConversionScore: number;
  Dvdm: string;
  FolderType: string;
  Magms: string;
  Manhomtc: string;
  Nhomtc: string;
  PassFail: string;
  Score: number;
  Tieuchi: string;
  Tytrong: string;
  Wiid: string;
  categories: CategoriesNode[];
}

export interface CategoriesNode {
  ConversionScore: number;
  Dvdm: string;
  FolderType: string;
  Magms: string;
  Manhomtc: string;
  Nhomtc: string;
  PassFail: string;
  Score: number;
  Tieuchi: string;
  Tytrong: string;
  Wiid: string;
  categories: [];
}
