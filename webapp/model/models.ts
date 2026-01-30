import JSONModel from "sap/ui/model/json/JSONModel";
import Device from "sap/ui/Device";
import type { Dict } from "../types/utils";
import type { ApprovalLineType } from "../types/pages/main";

export function createDeviceModel() {
  const model = new JSONModel(Device);
  model.setDefaultBindingMode("OneWay");
  return model;
}

export const numRegex = /^(I{1,3}|IV|V|VI|VII|VIII|IX|X[a-zA-Z])[\.\)]?\s?/;

export const DEPARTMENTS: Dict<string>[] = [
  { MSTT: "Mua sắm tập trung" },
  { DVDX: "Đơn vị đề xuất" },
  { DVCM: "Đơn vị chuyên môn" },
  { KTC: "Khối tài chính" },
  { DUAN: "Dự án" },
];

export function createAprvMatrixModel() {
  return {
    Magms: "",
    TOINIT_MT: createAprvMatrix("TOINIT_MT"),
    TOCDDP_MT: createAprvMatrix("TOCDDP_MT"),
    TODDP2_MT: createAprvMatrix("TODDP2_MT"),
    TOHD_MT: createAprvMatrix("TOHD_MT"),
    TOCNCC_MT: createAprvMatrix("TOCNCC_MT"),
  };
}

export function createApprovalLine(giaidoan: string, donvi: string, donviText: string) {
  switch (giaidoan) {
    case "TOINIT_MT":
      return <ApprovalLineType>{
        Magms: "",
        Manhomcv: "",
        ParticiUnit: donvi,
        ParticiUnitText: donviText,
        buildRequire: "",
        PreApprovers: [],
        Approve1: "",
        Approve2: "",
        Announce: "",
        bFieldsFilled: {},
      };
    case "TOCDDP2_MT":
      return <ApprovalLineType>{
        Magms: "",
        Manhomcv: "",
        ParticiUnit: donvi,
        ParticiUnitText: donviText,
        OpenFolder: "",
        Supervisor: "",
        Score: "",
        Tdkq: "",
        PreApprovers: [],
        Approve1: "",
        Approve2: "",
      };
    case "TOCNCC_MT":
      return <ApprovalLineType>{
        Magms: "",
        Manhomcv: "",
        ParticiUnit: donvi,
        ParticiUnitText: donviText,
        Tdncc: "",
        PreApprovers: [],
        Approve1: "",
        Approve2: "",
      };
    case "TOHD_MT":
      return <ApprovalLineType>{
        Magms: "",
        Manhomcv: "",
        ParticiUnit: donvi,
        ParticiUnitText: donviText,
        CreateHd: "",
        PreApprovers: [],
        Approve1: "",
        Approve2: "",
        Announce: "",
      };
  }

  return <ApprovalLineType>{
    Magms: "",
    Manhomcv: "",
    ParticiUnit: donvi,
    ParticiUnitText: donviText,
  };
}

export const createAprvMatrix = (giaidoan: string) => {
  let aMatrix: ApprovalLineType[] = [];

  DEPARTMENTS.forEach((department) => {
    const key = Object.keys(department)[0];
    const value = department[key];

    const oRow: ApprovalLineType = createApprovalLine(giaidoan, key, value);
    if (giaidoan == "TOINIT_MT") {
      if (oRow.bFieldsFilled) {
        oRow.bFieldsFilled["BuildRequire"] = false;
        oRow.bFieldsFilled["Sign"] = false;
        oRow.bFieldsFilled["Approve1"] = false;
        oRow.bFieldsFilled["Announce"] = false;
      }
    }
    aMatrix.push(oRow);
  });

  aMatrix.forEach((item) => (item.check = true));
  delete aMatrix[0].check;

  return aMatrix;
};