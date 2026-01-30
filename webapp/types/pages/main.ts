export interface PRItem {
  Magms: string;
  Banfn: string;
  Bnfpo: string;
  Erdat: string;
  StartDate: string;
  Loekz: string;
  Txz01: string;
  Wgbez: string;
  Status: string;
  BanfnText: string;
}

export interface GMSHdrType {
  saveable?: boolean;
  submitable?: boolean;
  Magms?: string | null;
  Tengms?: string | null;
  PrQuantity?: string | null;
  StartDate?: string | null;
  Status?: string | null;
  Substatus?: string | null;
  Note?: string | null;
  Htms: string | null;
  Hscg: string | null;
  Ptms: string | null;
}

export interface ApprovalLineType {
  Magms: string | null;
  Manhomcv: string | null;
  ParticiUnit: string | null;
  ParticiUnitText: string | null;
  buildRequire?: string | null;
  OpenFolder?: string | null;
  Supervisor?: string | null;
  Score?: string | null;
  Tdkq?: string | null;
  Tdncc?: string | null;
  CreateHd?: string | null;
  PreApprovers: { key: string; text: string }[];
  Approve1: string | null;
  Approve2: string | null;
  Announce?: string | null;
  bFieldsFilled?: { [key: string]: boolean };
  check?: boolean;
}

export interface ScoreDetailType {
  Magms: string;
  Manhomtc: string;
  Matieuchi: string;
  TieuchiH?: string;
  Tieuchi?: string;
  Ycchitiet1?: string;
  Ycchitiet2?: string;
  Yctoithieu?: string;
  Cancuchamdiem?: string;
  Cosochamdiem?: string;
  Tytrong: string;
  Nguoicham?: string;
  Ghichu?: string;
  FolderType?: string;
  categories?: ScoreDetailType[];
}

export interface ScoreCriteriaGroup {
  Magms: string;
  Manhomtc?: string;
  Nhomtc: string;
  TyTrong?: string;
  TytrongTxt?: string;
  FolderType: string;
  SCORECARD?: ScoreDetailType[];
}

export interface GMSBodyType {
  HEADER: GMSHdrType;
  TIMELINE: {
    TL_StartDate1: string;
    TL_EndDate1: string;
    TL_StartDate2: string;
    TL_EndDate2: string;
    TL_StartDate3: string;
    TL_EndDate3: string;
    TL_StartDate4: string;
    TL_EndDate4: string;
  };
  ATTACHMENTS: { mimetype: string; filename: string; objectkey: string }[];
  APRVMATRIX?: {
    Magms: string | null;
    TOINIT_MT: ApprovalLineType[];
    TOCDDP_MT: ApprovalLineType[];
    TOCNCC_MT: ApprovalLineType[];
    TOHD_MT: ApprovalLineType[];
  };
  DAUBAI_LIST?: { mimetype: string; filename: string; objectkey: string }[];
  SCORECARD?: { categories: ScoreDetailType[] };
}

export interface DataNCC {
  Mancc: string;
  Tencc: string;
  Diemnl: string;
  Danhgia: string;
  Solanmua: string;
  Diachincc: string;
}

export interface GMS {
  CreateDate: string;
  EndDate: string;
  Hscg: string;
  Htms: string;
  Magms: string;
  Ptms: string;
  StartDate: string;
  Status: string;
  Substatus: string;
  Tengms: string;
}
