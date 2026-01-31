import type View from "sap/ui/core/mvc/View";
import Base, { serviceUrl3 } from "./Base.controller";
import type Component from "../Component";
import Dialog from "sap/m/Dialog";
import type Router from "sap/ui/core/routing/Router";
import type Table from "sap/m/Table";
import type ResourceBundle from "sap/base/i18n/ResourceBundle";
import type UIComponent from "sap/ui/core/UIComponent";
import type Input from "sap/m/Input";
import JSONModel from "sap/ui/model/json/JSONModel";
import type { Route$MatchedEvent } from "sap/ui/core/routing/Route";
import Button, { type Button$PressEvent } from "sap/m/Button";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import type { ODataResponse } from "../types/odata";
import type { Table$RowSelectionChangeEvent, Table$RowsUpdatedEvent } from "sap/ui/table/Table";
import type TreeTable from "sap/ui/table/TreeTable";
import type { ScoreDetailType } from "../types/pages/main";
import { VisibleRowCountMode } from "sap/ui/table/library";
import MessageBox from "sap/m/MessageBox";
import { DialogType } from "sap/m/library";
import { ValueState } from "sap/ui/core/library";
import TextArea from "sap/m/TextArea";
import VBox from "sap/m/VBox";
import type { InputBase$ChangeEvent } from "sap/m/InputBase";
import DateTimePicker from "sap/m/DateTimePicker";
import type { SearchField$SearchEvent } from "sap/m/SearchField";
import type ListBinding from "sap/ui/model/ListBinding";
import type CheckBox from "sap/m/CheckBox";
import type UploadSetItem from "sap/m/upload/UploadSetItem";
import type UploadSet from "sap/m/upload/UploadSet";
import type Control from "sap/ui/core/Control";
import type InputBase from "sap/m/InputBase";
import type SimpleForm from "sap/ui/layout/form/SimpleForm";
import Label from "sap/m/Label";

/**
 * @namespace com.sphinxjsc.sp3.controller
 */
export default class GMS extends Base {
  // #region Tạo biến
  private view: View;
  private component: Component;

  private sLastSelectedNTC: string | null = null;
  private sIsFinancial: string | null = null;

  private dialogGui: Dialog;
  private dialogDongThuan: Dialog;
  private dialogPheDuyet: Dialog;
  private WorkflowId: string;
  private NCCPromises: Promise<any>[] = [];
  private dialogMoHoSoBaoGia: Dialog;
  private userPromises: Promise<any>[] = [];
  private router: Router;
  private table: Table;
  private dailogUpdateTime: Dialog;
  // #endregion
  public override onInit(): void {
    this.getRouter()
      .getRoute("RouterGMS")
      ?.attachMatched(this._onRouteMatched, this);
    this.getRouter()
      .getRoute("RouterWorkflow")
      ?.attachMatched(this._onRouteMatchedWorkflowMatched, this);

    this.view = <View>this.getView();
    this.component = <Component>this.getOwnerComponent();
    this.router = (<UIComponent>this.getOwnerComponent()).getRouter();

    const input = this.getControlById<Input>("gia");

    this.table = this.getControlById<Table>("prTable");

    this.setModel(
      new JSONModel({
        checkBox: [],
        button: {},
        test: {},
        thongTinGoiMuaSam: {},
        thongTinChiTietGMS: [],
        trangThaiPheDuyet: [],
        lichSuPheDuyet: [],
        listPRItems: [],
        dialogMoHoSoBaoGia: {},
        danhSachNCCBaoGia: [],
        danhSachNCCDaChon: [],
        lichSuChamDiem: [],
        lichSuPheDuyetLuaChonNhaCungCap: [],
        yKienPheDuyet: "",
        yKienPheDuyet1: "",
        user: {},
        showDiem: false,
        danhGiaFrom: {
          DanhGiaTC: "",
          DanhGiaPTC: "",
          LyDo: "",
          MucTieuDP: "",
          DPGia: "",
          DPTamUngTT: "",
          DPPhat: "",
          DPKhac: "",
          CoSoDamPhan: "",
          PADamPhan: "",
        },
        ketQuaDamPhanFrom: {
          GiaMoThau: "",
          DanhGia: "",
          MTDPGia: "",
          MTDPHopDong: "",
          KQDPGia: "",
          KQDPHopDong: "",
          QTDamPhan: "",
          HienTrang: "",
          Dexuat: "",
        },
      }),
      "detailGMS"
    );

    this.setModel(
      new JSONModel({
        files: [],
      }),
      "PheDuyetFiles"
    );
  }

  /**
   * Tách hàm bất đồng bộ
   */
  public async isAsyncinit() {
    this.resourceBundle = <ResourceBundle>await this.getResourceBundle();

    await this.dataLoaded;
  }

  /**
   * Xử lý khi route được match: lấy tham số URL, gán biến ngữ cảnh và load toàn bộ dữ liệu chi tiết theo WorkitemId & Magms
   */
  private async _onRouteMatched(event: Route$MatchedEvent) {
    const oArgs = <any>event.getParameter("arguments");
    const url = window.location.href;
    const WorkitemId = url.split("&/WorkitemId=")[1];
    const Magms = oArgs?.Magms ?? "";
    const Manhomcv = oArgs.Manhomcv ?? "";
    const text = oArgs.text ?? "";

    const buttonUpdateDate = this.getControlById<Button>("buttonEditDate");

    this.Manhomcv = Manhomcv;
    this.Magms = Magms;
    this.WorkflowId = WorkitemId;
    this.text = text;

    if (WorkitemId) {
      buttonUpdateDate.setVisible(true);
    } else {
      buttonUpdateDate.setVisible(false);
    }

    if (this.Magms) {
      await this.dataLoaded;
      await this.detailGmsCD___D(this.Magms);
      this.getCheckBox(Magms);
      this.getListPRItem();
      this.getDataDialogHoSoChaoGia();
      this.getNCCBaoGia();
      this.getPheDuyetFiles("GMS24.10.09.006", "0030000009");
      this.getStatusPheDuyet();
      this.checkEnableButton();
      this.getScoringApprovalHistory(Magms);
      this.getLSLCNCC(Magms);
      this.checkUser();
      this.getNCCDuocChon();
      this.getTotrinh1();
      this.getTotrinh2();
    }
  }

  /**
   * Xử lý khi route workflow được match: load dữ liệu chi tiết theo Magms (không phụ thuộc WorkitemId)
   */
  private async _onRouteMatchedWorkflowMatched(event: Route$MatchedEvent) {
    const oArgs = <any>event.getParameter("arguments");
    const Magms = oArgs?.Magms ?? "";
    const Manhomcv = oArgs.Manhomcv ?? "";

    this.Manhomcv = Manhomcv;
    this.Magms = Magms;

    if (this.Magms) {
      await this.dataLoaded;
      await this.detailGmsCD___D(this.Magms);
      this.getCheckBox(Magms);
      this.getListPRItem();
      this.getDataDialogHoSoChaoGia();
      this.getNCCBaoGia();
      this.getStatusPheDuyet();
      this.checkEnableButton();
      this.checkUser();
      this.getNCCDuocChon();
      this.getTotrinh1();
      this.getTotrinh2();
    }
  }

  public override onExit(): void | undefined { }

  public onRefresh() { }

  /**
   * Load chi tiết gói mua sắm theo Magms & WorkflowId và điều khiển hiển thị nút đàm phán
   */
  private async detailGmsCD___D(magms: string) {
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
    ];
    const path = "/GMSHeaderDTSet";
    const model = this.getModel("detailGMS");

    return new Promise<void>((resolve, reject) => {
      this.oDataModel3.read(path, {
        filters: filters,
        success: (odata: any) => {
          if (odata.results[0].FoldeerTytpe !== "1") {
            const damphan = this.getControlById<Button>("damphan");
            damphan.setVisible(true);
          } else {
            const damphan = this.getControlById<Button>("damphan");
            damphan.setVisible(false);
          }
          model.setProperty("/thongTinGoiMuaSam", odata.results);
          resolve();
        },
        error: (err: Error) => {
          console.log(err);
          reject();
        },
      });
    });
  }

  /**
   * Lấy lịch sử phê duyệt workflow theo Magms và WorkflowId
   */
  public approvalHistory(Magms: string, Manhomcv?: string) {
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "1"),
      new Filter("WiId", FilterOperator.EQ, this.WorkflowId),
    ];
    const path = `/WF_STEPSet`;
    const model = this.getModel("detailGMS");

    this.oDataModel2.read(path, {
      filters: filters,
      success: (odata: ODataResponse) => {
        model.setProperty("/lichSuPheDuyet", odata.results);
      },
      error: (err: Error) => {
        console.log(err);
      },
    });
  }

  /**
   * Trả về icon tương ứng với trạng thái phê duyệt
   */
  public getAppovalHistory(text: string) {
    if (text === "Đồng ý") {
      return "sap-icon://information";
    }
    if (text === "Phê duyệt") {
      return "sap-icon://information";
    }
    if (text === "Chờ duyệt") {
      return "sap-icon://warning";
    }
    if (text === "Không đồng ý") {
      return "sap-icon://error";
    }
    if (text === "Từ chối") {
      return "sap-icon://error";
    }
  }

  /**
   * Trả về ValueState tương ứng với trạng thái phê duyệt
   */
  public getSatusAppovalHistory(text: string) {
    if (text === "Đồng ý") {
      return "Information";
    }
    if (text === "Phê duyệt") {
      return "Information";
    }
    if (text === "Chờ duyệt") {
      return "Warning";
    }
    if (text === "Không đồng ý") {
      return "Error";
    }
    if (text === "Từ chối") {
      return "Error";
    }
  }

  /**
   * Cập nhật trạng thái enable/disable checkbox của từng dòng trong scorecard tree
   */
  private onScoreCardRowsUpdated(event: Table$RowsUpdatedEvent) {
    const oTable = <TreeTable>this.byId("scoreCardTree");
    const oRows = oTable.getRows();

    oRows.forEach((oRow: any, index: number) => {
      const sRowId = oRow.getId();
      const sCheckBoxId = sRowId.replace("rows-row", "rowsel");
      const $checkbox = jQuery("#", sCheckBoxId);
      const context = oRow.getBindingContext("GoiMS");
      const oRowdata = context?.getObject();

      if (oRowdata?.hasOwnProperty("FolderType")) {
        $checkbox.removeClass("sapMBtnDisabled");
        $checkbox.off("click");
      } else {
        $checkbox.addClass("sapMbtnDisabled");
        $checkbox.off("click").on("click", (e: JQuery.ClickEvent) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          return false;
        });
      }
    });
  }

  /**
   * Xử lý chọn dòng scorecard, xác định quyền chỉnh sửa và bật/tắt các nút chức năng
   */
  private onScoreCardSelectChange(event: Table$RowSelectionChangeEvent) {
    const iRowIndex = <number>event.getParameter("rowIndex");
    const oRowContext = event.getParameter("rowContext");
    const oRowData = <ScoreDetailType>oRowContext?.getObject();
    const oTable = event.getSource();

    const aSelectedIndices = oTable.getSelectedIndices();

    let bCanEdit = false;
    let maNTC = null;
    let isFinance = "";

    if (aSelectedIndices.includes(iRowIndex)) {
      aSelectedIndices.forEach((iSelectedIndex) => {
        oTable.removeSelectionInterval(iSelectedIndex, iSelectedIndex);
      });
      bCanEdit = oRowData.hasOwnProperty("FolderType");

      if (bCanEdit) {
        maNTC = oRowData.Manhomtc;
        isFinance = <string>oRowData.FolderType;
      }
    } else {
      bCanEdit = false;
    }

    this.sLastSelectedNTC = maNTC;
    this.sIsFinancial = isFinance;

    this.toggleButton("btnEditNhomTC", bCanEdit);
    this.toggleButton("btnDeleteNhomTC", bCanEdit);
    this.toggleButton("fileUploader", bCanEdit);
  }

  /**
   * Xóa toàn bộ selection trên scorecard tree và disable các nút thao tác liên quan
   */
  private clearScoreCardSelect() {
    const oTable = this.getControlById<TreeTable>("scoreCardTree");
    const aSelectedIndices = oTable.getSelectedIndices();
    aSelectedIndices.forEach((iSelectedIndex) => {
      oTable.removeSelectionInterval(iSelectedIndex, iSelectedIndex);
    });

    this.sLastSelectedNTC = null;
    this.sIsFinancial = "";

    this.toggleButton("btnEditNhomTC", false);
    this.toggleButton("btnDeleteNhomTC", false);
    this.toggleButton("fileUploader", false);
  }

  /**
   * Lấy danh sách PR Item theo Magms & WorkflowId và bind lên bảng
   */
  public getListPRItem() {
    const model = this.getModel("detailGMS");
    const path = "/GMSPRSet";

    const filters: Filter[] = [
      new Filter("WiId", FilterOperator.EQ, this.WorkflowId),
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Ekgrp", FilterOperator.EQ, ""),
    ];

    const filterAnd: Filter[] = [new Filter({ filters: filters, and: true })];
    this.oDataModel3.read(path, {
      filters: filterAnd,
      success: (response: any) => {
        const oData = response.results.map((item: any) => {
          return {
            ...item,
            Menge: item.Menge.replace(/\./g, "").replace(/000/, ""),
          };
        });

        if (oData) {
          let nRowNum = oData?.length ?? 0;
          this.table.setProperty(
            "visibleRowCountMode",
            VisibleRowCountMode.Fixed
          );
          this.table.setProperty("visibleRowCount", nRowNum);
          model.setProperty("/listPRItems", oData);
        }
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Trả về icon tương ứng với mã trạng thái
   */
  public getIcon(text: string) {
    switch (text) {
      case "1":
        return "sap-icon://sys-enter-2";
      case "2":
        return "sap-icon://alert";
      case "3":
        return "sap-icon://information";
      case "4":
        return "sap-icon://error";
    }
    return "";
  }

  /**
   * Trả về ValueState theo trạng thái xử lý
   */
  public getStatus(status: string) {
    if (status === "1") {
      return "Success";
    }
    if (status === "2") {
      return "Warning";
    }
    if (status === "3") {
      return "Infirmation";
    }

    return "Error";
  }

  /**
   * Lấy dữ liệu mở hồ sơ chào giá và chuẩn hóa ngày giờ hiển thị
   */
  public getDataDialogHoSoChaoGia() {
    const path = "/MoHSCGSet";
    const model = this.getModel("detailGMS");

    const filters: Filter[] = [
      new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
      new Filter("Magms", FilterOperator.EQ, this.Magms),
    ];
    this.oDataModel3.setUseBatch(false);
    this.oDataModel3.read(path, {
      filters: filters,
      success: (response: any) => {
        const data = response.results.map((item: any) => {
          const dateTime = `${item.Date} ${item.Time}`;
          return {
            Hscg: item.Hscg,
            Htms: item.Htms,
            Magms: item.Magms,
            UserCheck: item.UserCheck,
            dateTime: dateTime,
          };
        });

        model.setProperty("/dialogMoHoSoChaoGia", data);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Xử lý mở dialog / xác nhận mở hồ sơ chào giá theo từng bước workflow
   */
  private openDialogHoSoChaoGia() {
    const path = "/CheckChamDiemSet";
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
    ];
    const filterAnd: Filter[] = [new Filter({ filters: filters, and: true })];
    Promise.all(this.userPromises)
      .then(async () => {
        const model = this.getModel("detailGMS");
        const user = model.getProperty("/user");
        const button = this.getControlById<Button>("buttonMoHoSo");

        switch (user.Workstep) {
          case "MHSCG":
            if (!this.dialogMoHoSoBaoGia) {
              this.dialogMoHoSoBaoGia = await (<Promise<Dialog>>(
                this.loadFragment({ name: "sp3.view.fragments.DialogCD___D" })
              ));
            }

            this.dialogMoHoSoBaoGia.open();
            break;

          case "CKMHS":
            MessageBox.confirm(
              `Xác nhận chứng kiến mở hồ sơ chào giá gói mua sắm mã số${this.Magms}`,
              {
                actions: ["Xác nhận", "Huỷ"],
                emphasizedAction: "Xác nhận",
                onClose: (action: string) => {
                  if (action === "Xác nhận") {
                    this.oDataModel2.create(
                      "/PROCESS_EXECUTESet",
                      {
                        Magms: this.Magms,
                        Mancv: "2",
                        Wi_ID: this.WorkflowId,
                        Action: "Y",
                        Comment: "",
                      },
                      {
                        success: () => {
                          MessageBox.success("Xác nhận thành công");
                          button.setEnabled(false);
                        },
                        error: (error: Error) => {
                          console.log(error);
                        },
                      }
                    );
                  }
                },
              }
            );
            break;

          case "GCD":
            MessageBox.confirm(`Xác nhận gửi chấm điểm`, {
              actions: ["Xác nhận", "Huỷ"],
              emphasizedAction: "Xác nhận",
              onClose: (action: string) => {
                if (action === "Xác nhận") {
                  this.oDataModel2.create(
                    "/PROCESS_EXECUTESet",
                    {
                      Magms: this.Magms,
                      Mancv: "2",
                      Wi_ID: this.WorkflowId,
                      Action: "Y",
                      Comment: "",
                    },
                    {
                      success: () => {
                        MessageBox.success("Gửi chấm điểm thành công");
                        button.setEnabled(false);
                      },
                      error: (error: any) => {
                        console.log(error);
                        const mess =
                          error.responseText.match(/"value":"(.*?)"/)[1];
                        MessageBox.error(mess);
                      },
                    }
                  );
                }
              },
            });
            break;

          default:
            MessageBox.confirm(`Xác nhận gửi chấm điểm`, {
              actions: ["Xác nhận", "Huỷ"],
              emphasizedAction: "Xác nhận",
              onClose: (action: string) => {
                if (action === "Xác nhận") {
                  this.oDataModel3.read(path, {
                    filters: filterAnd,
                    success: (response: ODataResponse<any[]>) => {
                      const data = response.results[0];
                      if (data.Done === true && data.Send === false) {
                        this.oDataModel2.create(
                          "/PROCESS_EXECUTESet",
                          {
                            Magms: this.Magms,
                            Mancv: "2",
                            Wi_ID: this.WorkflowId,
                            Action: "Y",
                            Comment: "",
                          },
                          {
                            success: () => {
                              MessageBox.success("Gửi chấm điểm thành công");
                              button.setEnabled(false);
                            },
                            error: (error: Error) => {
                              console.log(error);
                            },
                          }
                        );
                      } else {
                        MessageBox.error(
                          "Vui lòng hoàn thành chấm điểm trước khi gửi!"
                        );
                      }
                    },
                    error: (err: any) => {
                      const responText = JSON.parse(err.responseText);
                      const message = responText.error.innererror.errordetails;
                      const err1 = message
                        .map((item: any) => item.message)
                        .join("\n");

                      MessageBox.error(err1);
                    },
                  });
                }
              },
            });
            break;
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }

  /**
   * Đóng dialog mở hồ sơ chào giá
   */
  private closeDialogHoSoChaoGia() {
    this.dialogMoHoSoBaoGia.close();
  }

  /**
   * Lấy danh sách nhà cung cấp tham gia báo giá theo Magms
   */
  private getNCCBaoGia() {
    const model = this.getModel("deailGMS");
    const path = "/NhaCungCapSet";
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
    ];

    const filterAnd: Filter[] = [new Filter({ filters: filters, and: true })];

    this.oDataModel3.setUseBatch(false);

    this.NCCPromises.push(
      new Promise((resolve, reject) => {
        this.oDataModel3.read(path, {
          filters: filterAnd,
          success: (repsonse: ODataResponse) => {
            model.setProperty("/danhSachNCCBaoGia", repsonse.results);
            resolve(repsonse.results);
          },
          error: (err: Error) => {
            console.log(err);
            reject(err);
          },
        });
      })
    );
  }

  /**
   * Kiểm tra dữ liệu NCC để enable nút mở hồ sơ
   */
  private checkEnableButton() {
    Promise.all(this.NCCPromises)
      .then(() => {
        const model = this.getModel("detailGMS");
        const button = this.getControlById<Button>("buttonMoHoSo");
        const values = model.getProperty("/danhSachNCCBaoGia");
        const checks = values.filter((item: any) => {
          return item.NccStatus === "2";
        });

        button.setEnabled(true);
      })
      .catch((error) => {
        console.log(error);
      });
  }

  /**
   * Lấy trạng thái phê duyệt chấm điểm và lựa chọn NCC theo workflow
   */
  private getStatusPheDuyet() {
    const model = this.getModel("detailGMS");
    const path = "/WF_CheckSet";
    const filters = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "2"),
      new Filter("WI_ID", FilterOperator.EQ, this.WorkflowId),
    ];

    const filters1 = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "3"),
      new Filter("WI_ID", FilterOperator.EQ, this.WorkflowId),
    ];

    const orFilters = [new Filter({ filters: filters, and: true })];
    const orFilters1 = [new Filter({ filters: filters1, and: true })];

    this.oDataModel2.read(path, {
      filters: orFilters,
      success: (response: ODataResponse) => {
        model.setProperty("/trangThaiPheDuyetChamDiem", response.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
    this.oDataModel2.read(path, {
      filters: orFilters1,
      success: (response: ODataResponse) => {
        model.setProperty("/trangThaiPheDuyetLuaChonNCC", response.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Xác định trạng thái hiển thị checkbox phê duyệt theo bước, folder và workflow
   */
  public checkbox(text: string) {
    const model = this.getModel("detailGMS");
    const value = model.getProperty("/thongTinGoiMuaSam");
    const folderType = value[0]?.FolderType;

    const valueCheckbox = model.getData().checkBox.PheduyetCD;

    const valueWstep = value[0]?.Step;

    if (
      (text === "01" || text === "02") &&
      (valueCheckbox === "" || valueCheckbox === "X") &&
      (folderType === "1" || folderType === "2" || folderType === "3")
    ) {
      return true;
    } else if (
      (text === "03" &&
        valueCheckbox === "" &&
        folderType === "3" &&
        (valueWstep === "XDDB" ||
          valueWstep === "TBMCG" ||
          valueWstep === "MHSCG" ||
          valueWstep === "GCD" ||
          valueWstep === "CKMHS" ||
          valueWstep === "CD" ||
          valueWstep === "TDKQ")) ||
      (text === "03" &&
        valueCheckbox === "" &&
        folderType === "2" &&
        (valueWstep === "XDDB" ||
          valueWstep === "TBMCG" ||
          valueWstep === "MHSCG" ||
          valueWstep === "GCD" ||
          valueWstep === "CKMHS" ||
          valueWstep === "CD" ||
          valueWstep === "TDKQ")) ||
      (text === "03" && valueCheckbox === "" && folderType === "1")
    ) {
      return true;
    } else if (
      (text === "03" && valueCheckbox === "X" && folderType === "3") ||
      (text === "03" && valueCheckbox === "X" && folderType === "2")
    ) {
      return true;
    }

    return false;
  }

  /**
   * Trả về text hiển thị cho nút theo bước xử lý và loại folder
   */
  public setTextButton(text: string) {
    const model = this.getModel("detailGMS");
    const value = model.getProperty("/thongTinGoiMuaSam");
    const folderType = value[0]?.FolderType;
    const valueCheckbox = model.getData().checkBox.PheduyetCD;
    if (text === "01") {
      return "Gửi";
    } else if (text === "02") {
      return "Đồng ý";
    } else if (text === "03" && folderType === "1") {
      return "Phê Duyệt";
    } else if (text === "03" && folderType === "2") {
      return "Duyệt giá sau đàm phán";
    } else if (text === "03" && folderType === "3") {
      return "Duyệt giá sau đàm phán";
    }
  }

  /**
   * Trả về text nút phê duyệt rút gọn theo bước
   */
  public setTextButton1(text: string) {
    if (text === "01") {
      return "Gửi";
    } else if (text === "02") {
      return "Đồng ý";
    } else if (text === "03") {
      return "Phê Duyệt";
    } else {
      return "Gửi";
    }
  }

  /**
   * Xác định type (Emphasized/Accept) cho nút phê duyệt
   */
  public setTypeButtonPheDuyet(text: string) {
    if (text === "01" || text === "04") {
      return "Emphasized";
    }
    return "Accept";
  }

  /**
   * Xác định ẩn/hiện nút phê duyệt theo bước
   */
  public setVisibleButtonPheDuyet(text: string) {
    if (text === "01" || text === "04") {
      return false;
    }
    return true;
  }

  /**
   * Xác định ẩn/hiện nút phê duyệt đàm phán theo bước, folder và checkbox
   */
  public setVisibleButtonPheDuyetDamOPhan(text: string) {
    const model = this.getModel("detailGMS");
    const value = model.getProperty("/thongTinGoiMuaSam") || [];
    const folderType = value[0]?.FolderType;

    const valueCheckbox = model.getData().checkBox.PheduyetCD;

    if (
      (text === "03" && folderType === "1") ||
      (text === "01" && folderType === "1") ||
      (text === "02" && folderType === "1") ||
      (text === "02" && folderType === "2") ||
      (text === "01" && folderType === "2") ||
      (text === "01" && folderType === "3") ||
      (text === "02" && folderType === "3") ||
      valueCheckbox === "X"
    ) {
      return false;
    }
    return true;
  }

  /**
   * Mở popup nhập ý kiến và thực hiện action phê duyệt/từ chối
   */
  public popUpPheDuyet(btn: string, index: number, dialog: Dialog) {
    const path = "/PROCESS_EXECUTESet";
    const model = this.getModel("detailGMS");
    const valueCheckbox = model.getData().checkBox.PheduyetCD;
    if (!dialog) {
      dialog = new Dialog({
        contentWidth: "600px",
        contentHeight: "200px",
        type: DialogType.Message,
        state: ValueState.Information,
        title: "Ý kiến",
        content: new VBox({
          items: [
            new TextArea({
              id: this.createId("inputPheDuyet"),
              placeholder: "Nhập ý kiến",
              liveChange: this.onChangeValue.bind(this),
              width: "100%",
              height: "150px",
              value: "{detailGMS>/yKienPheDuyet}",
            }),
          ],
        }),
        beginButton: new Button({
          text: "Gửi",
          type: "Emphasized",
          press: () => {
            const value =
              this.getModel("detailGMS").getProperty("/yKienPheDuyet");
            const input = this.getControlById<TextArea>("inputPheDuyet");
            if (!value && (btn === "N" || btn === "R" || btn === "B")) {
              input.setValueState("Error");
              input.setValueStateText("this fied is required!");
              return;
            }

            const newValue = value.replace(/[<>\/"']/g, "");

            this.oDataModel2.create(
              path,
              {
                Magms: this.Magms,
                Mancv: "4",
                Wi_ID: this.WorkflowId,
                Action: btn,
                Comment: value,
              },
              {
                success: (response: any) => {
                  if (response.Status === "S") {
                    model.setProperty(
                      `/trangThaiPheDuyet/${index}/Aciton`,
                      false
                    );
                    MessageBox.success("Gửi thành công");
                  } else {
                    MessageBox.error(response.Message);
                  }
                  input.destroy();
                },
                error: (error: Error) => {
                  console.log(error);
                },
              }
            );
            dialog.close();
          },
        }),
        endButton: new Button({
          text: "Huỷ",
          type: "Default",
          press: () => {
            const input = this.getControlById<TextArea>("inputPheDuyet");
            dialog.close();
            input.destroy();
          },
        }),
      });
    }

    dialog.open();
  }

  /**
   * Cập nhật và validate nội dung ý kiến phê duyệt khi người dùng nhập
   */
  public onChangeValue(event: InputBase$ChangeEvent) {
    const model = this.getModel("detailGMS");
    const input = this.getControlById<TextArea>("inputPheDuyet");
    const value = event.getSource().getValue();
    model.setProperty("/yKienPheDuyet", value);

    if (!value) {
      input.setValueState("Error");
      input.setValueStateText("this fied is required");
    } else {
      input.setValueState("None");
    }
  }

  /**
   * Xử lý submit trạng thái phê duyệt/từ chối/quay lại theo nút thao tác
   */
  public onSubmitStatus(event: Button$PressEvent) {
    const oCheckBox = this.byId("checkPD") as any;
    const bSelected = oCheckBox.getSelected();
    const control = event.getSource();
    const btn = control.data("buttonData");
    const model = this.getModel("detailGMS");
    const valueCheckbox = model.getData().checkBox.PheduyetCD;
    const value = model.getProperty("/user").Workstep;
    const pheDuyetValue = bSelected ? "X" : "";

    switch (btn) {
      case "approve01":
        if (pheDuyetValue && value === "TDKQ") {
          this.oDataModel3.create(
            "/PheduyetChamdiemSet",
            {
              Magms: this.Magms,
              PheduyetCD: pheDuyetValue,
            },
            {
              success: () => {
                this.popUpPheDuyet("Y", 0, this.dialogGui);
              },
              error: (error: any) => {
                const responseText = JSON.parse(error.responseText);
                const mess = responseText.error.message.value;
                MessageBox.error(mess);
              },
            }
          );
        } else {
          this.popUpPheDuyet("Y", 0, this.dialogGui);
        }

        break;
      case "approve02":
        this.popUpPheDuyet("Y", 1, this.dialogDongThuan);
        break;
      case "approve03":
        this.popUpPheDuyet("A", 2, this.dialogPheDuyet);

        break;
      case "reject02":
        this.popUpPheDuyet("N", 1, this.dialogDongThuan);
        break;
      case "reject03":
        this.popUpPheDuyet("R", 2, this.dialogPheDuyet);
        break;
      case "back03":
        this.popUpPheDuyet("D", 2, this.dialogPheDuyet);
        break;
      default:
        break;
    }
  }

  /**
   * Enable/disable nút chọn NCC khi thay đổi selection trong bảng
   */
  private selectNCC() {
    const table = this.getControlById<Table>("tableNCC");
    const button = this.getControlById<Button>("buttonSelectNCC");
    const selected = table.getSelectedContexts();
    if (selected.length > 0) {
      button.setEnabled(true);
    } else {
      button.setEnabled(false);
    }
  }

  /**
   * Thực hiện chọn nhà cung cấp và lưu thông tin lựa chọn
   */
  private selectedNCC() {
    const table = this.getControlById<Table>("tableNCC");
    const model = this.getModel("detailGMS");
    const rows: any[] = table.getSelectedContexts().map((item) => {
      return item.getObject();
    });
    const satus = rows[0].NccStatus;
    if (satus === "2" || satus === "3" || satus === "4") {
      MessageBox.error("Vui lòng chọn nhà cung cấp đã gửi báo giá!");
      return;
    }

    model.setProperty("/danhSachNCCDaChon", rows);
    const path = "/HDheaderSet";
    this.oDataModel4.create(
      path,
      {
        Magms: this.Magms,
        Mancc: rows[0].Mancc,
        Wiid: this.WorkflowId,
      },
      {
        success: () => {
          MessageBox.success("Chọn nhà cung cấp thành coong");
        },
        error: (error: any) => {
          MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
        },
      }
    );
  }

  /**
   * Enable/disable nút chọn NCC ký hợp đồng theo selection
   */
  private selectNCCKyHD() {
    const table = this.getControlById<Table>("tableNCCDC");
    const button = this.getControlById<Button>("buttonNCCKyHD");
    const selected = table.getSelectedContexts();

    if (selected.length > 0) {
      button.setEnabled(true);
    } else {
      button.setEnabled(false);
    }
  }

  /**
   * Lưu danh sách nhà cung cấp được chọn để ký hợp đồng
   */
  private selectedNCCKyHD() {
    const table = this.getControlById<Table>("tableNCCDC");
    const model = this.getModel("detailGMS");
    const rows = table.getSelectedContexts().map((item) => {
      return item.getObject();
    });

    model.setProperty("/danhSachNCCKyHD", rows);
  }

  /**
   * Xem chi tiết NCC, kiểm tra quyền và trạng thái trước khi điều hướng sang màn hình chấm điểm
   */
  private viewNCC(event: any) {
    const item = event
      .getParameter("listItem")
      .getBindingContext("detailGMS")
      .getObject();

    const model = this.getModel("detailGMS");
    const user = model.getProperty("/user").Workstep;
    if (user === "MHSCG" || user === "CKMHS") {
      MessageBox.error("Bạn không có quyền truy cập NCC!");
      return;
    }

    if (item.NccStatus !== "2" || item.NccStatus !== "3") {
      this.getRouter().navTo("RouteScore", {
        Magms: item?.Magms,
        Mancc: item?.Mancc,
      });
    } else {
      MessageBox.error("Nhà cung cấp chưa gửi báo giá!");
    }
  }

  /**
   * Bắt sự kiện thay đổi ngày giờ mở hồ sơ chào giá và enable/disable nút thao tác
   */
  private onChangeDateTimeHoSoChaoGia() {
    const control = this.getControlById<DateTimePicker>("dateTimeHoSOChaoGia");
    const model = this.getModel("detailGMS");
    const button = this.getControlById<Button>("buttonMHS");

    const value = control.getValue();
    if (value) {
      button.setEnabled(true);
    } else {
      button.setEnabled(false);
    }
    model.setProperty("/valueDateTime", value);
  }

  /**
   * Gửi yêu cầu mở hồ sơ chào giá và cập nhật workflow liên quan
   */
  private submitHoSOChaoGia() {
    const path = "/MoHSCGSet";
    const model = this.getModel("detailGMS");
    const value = model.getProperty("/dialogMoHoSoChaoGia");
    const dateTime = model.getProperty("/valueDateTime");
    const date = dateTime.split("T")[0];
    const time = dateTime.sllit("T")[1];
    const button = this.getControlById<Button>("buttonMoHoSo");
    const stateDate = `${model.getProperty("/thongTinGoiMuaSam/0/StartTime")}`;
    this.oDataModel3.setUseBatch(false);
    const endDate = new Date();

    this.oDataModel3.create(
      path,
      {
        Magms: this.Magms,
        Hscg: value[0].Hscg,
        Date: date,
        Time: time,
        Wiid: this.WorkflowId,
      },
      {
        success: () => {
          this.oDataModel2.create(
            "/PROCESS_EXECUETSet",
            {
              Magms: this.Magms,
              Mancv: "2",
              Wi_ID: this.WorkflowId,
              Action: "Y",
              Comment: "",
            },
            {
              success: (response: any) => {
                if (response.Status === "E") {
                  MessageBox.error(response.Message);
                } else {
                  MessageBox.success(
                    "Gửi yêu cầu chứng kiến mở hồ sơ thành công"
                  );
                  button.setEnabled(false);
                  this.oDataModel2.create("/TimeNCCGuiBGSet", {
                    Magms: this.Magms,
                    StartDate: model.getProperty(
                      "/thongTinGoiMuaSam/0/StartDate"
                    ),
                    EndDate: endDate.toISOString().split("T")[0],
                    StartTime: model.getProperty(
                      "/thongTinGoiMuaSam/0/Start/Time"
                    ),
                    Wiid: this.WorkflowId,
                  });
                }
              },
              error: (error: any) => {
                MessageBox.error(
                  JSON.parse(error.responseText).error.message.value
                );
              },
            }
          );
        },
        error: (error: any) => {
          const mess = error.responseText.match(/"value":"(.*?)"/)[1];
          MessageBox.error(mess);
        },
      }
    );

    this.closeDialogHoSoChaoGia();
  }

  /**
   * Lấy lịch sử chấm điểm/phê duyệt theo Magms và workflow
   */
  private getScoringApprovalHistory(Magms: string) {
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "2"),
      new Filter("WiId", FilterOperator.EQ, this.WorkflowId),
    ];

    const path = "/WF_STEPSet";
    const model = this.getModel("detailGMS");
    this.oDataModel3.read(path, {
      filters: filters,
      success: (odata: any) => {
        model.setProperty("/lichSuChamDiem", odata.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy lịch sử phê duyệt lựa chọn nhà cung cấp
   */
  private getLSLCNCC(Magms: string) {
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "3"),
      new Filter("WiId", FilterOperator.EQ, this.WorkflowId),
    ];

    const path = "/WF_STEPSet";
    const model = this.getModel("detailGMS");
    this.oDataModel3.read(path, {
      filters: filters,
      success: (odata: any) => {
        model.setProperty("/lichSuPheDuyetLuaChonNhaCungCap", odata.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Tìm kiếm/lọc danh sách lịch sử phê duyệt chấm điểm theo Version
   */
  public onSearchLSPDCD(event: SearchField$SearchEvent) {
    const table = this.getControlById("listLSPDVCD");
    const input = event.getSource();
    const filters: Filter[] = [
      new Filter("VersionNo", FilterOperator.EQ, input),
    ];
    const filter: Filter[] = [new Filter({ filters: filters, and: false })];
    const binding = <ListBinding>table?.getBinding("items");
    if (input) {
      binding?.filter(filter);
    } else {
      binding?.filter([]);
    }
  }

  /**
   * Tìm kiếm danh sách phê duyệt lựa chọn NCC theo VersionNo
   */
  public onSearchLSPDLCDNCC(event: SearchField$SearchEvent) {
    const filters: Filter[] = [];
    const query = event.getParameter("query");

    if (query) {
      filters.push(
        new Filter({
          filters: [new Filter("VersionNo", FilterOperator.EQ, query)],
          and: false,
        })
      );
    }

    const table = this.getControlById("listLSPDLCNCC");
    const binding = <ListBinding>table?.getBinding("items");

    binding?.filter(filters);
  }

  /**
   * Kiểm tra vai trò người dùng theo workflow để khóa/mở quyền thao tác và cấu hình giao diện
   */
  private checkUser() {
    if (!this.WorkflowId) return;

    const control = this.getControlById<Button>("buttonMoHoSo");
    const model = this.getModel("detailGMS");
    const path = `/WFMagmsSet('${this.WorkflowId}')`;
    const value = model.getProperty("/thongTinGoiMuaSam");
    const folderType = value[0]?.FolderType;
    this.userPromises.push(
      new Promise((resolve, reject) => {
        this.oDataModel2.read(path, {
          success: (response: any) => {
            const data = response.Workstep;
            const view = this.getView();
            const inputs = view
              ?.findElements(true)
              .filter(
                (control: any) =>
                  typeof control.getFieldGroupIds === "function" &&
                  control.getFieldGroupIds()?.includes("formFiel1")
              );

            const inputs2 = view
              ?.findElements(true)
              .filter(
                (control: any) =>
                  typeof control.getFieldGroupIds === "function" &&
                  control.getFieldGroupIds()?.includes("formField")
              );
            if (data === "TDNCC") {
              inputs?.forEach((input: any) => {
                input.setEditable(false);
              });
            } else if (data === "TDKQ") {
              inputs2?.forEach((input: any) => {
                input.setEditable(false);
              });
            } else {
              inputs?.forEach((input: any) => {
                input.setEditable(false);
              });
              inputs2?.forEach((input: any) => {
                input.setEditable(false);
              });
            }

            if (data === "TDKQ" && (folderType === "2" || folderType === "3")) {
              const checkPD = this.getControlById<CheckBox>("checkPD");
              checkPD.setVisible(true);
            } else {
              const checkPD = this.getControlById<CheckBox>("checkPD");
              checkPD.setVisible(false);
            }

            model.setProperty("/user", response);

            switch (data) {
              case "MHSCG":
                control.setText("Mở hồ sở báo giá");
              case "CKMHS":
                control.setText("Xác nhận");
              case "GCD":
                control.setText("Gửi chấm điểm");

              default:
                control.setText("Gửi");
                break;
            }
            resolve(response);
          },
          error: (err: any) => {
            reject(err);
          },
        });
      })
    );
  }

  /**
   * Lấy trạng thái checkbox phê duyệt chấm điểm của gói mua sắm
   */
  public getCheckBox(Magms: string) {
    const path = `/PheduyetChamdiemSet('${Magms}')`;
    const model = this.getModel("detailGMS");
    this.oDataModel3.read(path, {
      success: (odata: any) => {
        const valueCheckbox = odata.PheduyetCD;
        model.setProperty("/checkBox", odata);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Format giá trị checkbox từ backend (X/khác) sang boolean
   */
  public formatCheckBoxSelected(value: string) {
    if (value === "X") {
      return true;
    } else {
      return false;
    }
  }

  /**
   * Xác định trạng thái enable/disable nút thao tác theo bước workflow
   */
  public activeTablebtn(item: any) {
    const check = item.Workstep;

    if (
      check === "MHSCG" ||
      check === "CKMHS" ||
      check === "GCD" ||
      check === "CD"
    ) {
      return false;
    }
    return true;
  }

  /**
   * Xử lý các hành động phê duyệt/từ chối/quay lại theo từng nút được nhấn
   */
  public onSubmitStatus1(event: Button$PressEvent) {
    const control = event.getSource();
    const btn = control.data("buttonData");
    switch (btn) {
      case "approve01":
        {
          const model = this.getModel("detailGMS");
          const arr = model.getProperty("/danhSachNCCDaChon");
          if (arr.length === 0) {
            MessageBox.error("Vui lòng chọn nhà cung cấp trước khi guwir");
            return;
          }
        }

        this.popUpPheDuyet("Y", 0, this.dialogGui);
        break;
      case "approve02":
        this.popUpPheDuyet("Y", 1, this.dialogDongThuan);
        break;
      case "approve03":
        this.popUpPheDuyet("A", 2, this.dialogPheDuyet);

        break;
      case "reject02":
        this.popUpPheDuyet("N", 1, this.dialogDongThuan);
        break;
      case "reject03":
        this.popUpPheDuyet("R", 2, this.dialogPheDuyet);
        break;
      case "back03":
        this.popUpPheDuyet("B", 2, this.dialogPheDuyet);
        break;
      default:
        break;
    }
  }

  /**
   * Hiển thị popup nhập ý kiến phê duyệt và gửi hành động xử lý workflow
   */
  public popUpPheDuyet1(btn: string, index: number, dialog: Dialog) {
    const path = "/PROCESS_EXECUTESet";
    const model = this.getModel("detailGMS");
    if (!dialog) {
      dialog = new Dialog({
        contentWidth: "600px",
        contentHeight: "200px",
        type: DialogType.Message,
        state: ValueState.Information,
        title: "Ý kiến",
        content: new VBox({
          items: [
            new TextArea({
              id: this.createId("inputPheDuyet"),
              placeholder: "Nhập ý kiến",
              liveChange: this.onChangeValue.bind(this),
              width: "100%",
              height: "150px",
              value: "{detailGMS>/yKienPheDuyet}",
            }),
          ],
        }),
        beginButton: new Button({
          text: "Gửi",
          type: "Emphasized",
          press: () => {
            const value =
              this.getModel("detailGMS").getProperty("/yKienPheDuyet1");
            const input = this.getControlById<Input>("inputPheDuyet");
            if (!value && (btn === "N" || btn === "R" || btn === "B")) {
              input.setValueState("Error");
              input.setValueStateText("this fied is required!");
              return;
            }

            const newValue = value.replace(/[<>\/"']/g, "");

            this.oDataModel2.create(
              path,
              {
                Magms: this.Magms,
                Mancv: "3",
                Wi_ID: this.WorkflowId,
                Action: btn,
                Comment: newValue,
              },
              {
                success: (response: any) => {
                  if (response.Status === "S") {
                    model.setProperty(`/levels/${index}/Aciton`, false);
                    MessageBox.success("Gửi thành công");
                  } else {
                    MessageBox.error(response.Message);
                  }
                  input.destroy();
                },
                error: (error: Error) => {
                  console.log(error);
                },
              }
            );
            dialog.close();
          },
        }),
        endButton: new Button({
          text: "Huỷ",
          type: "Default",
          press: () => {
            const input = this.getControlById<TextArea>("inputPheDuyet");
            dialog.close();
            input.destroy();
          },
        }),
      });
    }

    dialog.open();
  }

  /**
   * Xử lý thay đổi giá trị ý kiến phê duyệt và validate bắt buộc nhập
   */
  public onChangeValue1(event: InputBase$ChangeEvent) {
    const model = this.getModel("detailGMS");
    const input = this.getControlById<Input>("inputPheDuyet");
    const value = event.getSource().getValue();
    model.setProperty("/yKienPheDuyet1", value);

    if (!value) {
      input.setValueState("Error");
      input.setValueStateText("this fied is required");
    } else {
      input.setValueState("None");
    }
  }

  /**
   * Kiểm tra trạng thái workflow để bật/tắt nút thao tác trên bảng
   */
  public activeTablebtn1(item: any) {
    const check = item.Workstep;

    if (
      check === "MHSCG" ||
      check === "CKMHS" ||
      check === "GCD" ||
      check === "CD"
    ) {
      return false;
    }
    return true;
  }

  /**
   * Xoá một nhà cung cấp khỏi danh sách đã chọn và bỏ chọn trên bảng
   */
  private onDeleteRow(event: Button$PressEvent) {
    const tableModel = this.getModel("detailGMS");
    const tableSelected = this.getControlById<Table>("tableNCC");
    const table = tableModel.getProperty("/danhSachNCCDaChon");
    const selected = event
      .getSource()
      .getBindingContext("detailGMS")
      ?.getProperty("Mancc");

    const newItemSelected = table.filter(
      (item: any) => item.Mancc !== selected
    );

    tableModel.setProperty("/danhSachNCCDaChon", newItemSelected);
    const item = tableSelected.getItems();

    item.forEach((item: any) => {
      const id = item.getBindingContext("detailGMS")?.getProperty("Mancc");
      if ([selected].includes(id)) {
        item.setSelected(false);
      }
    });
  }

  /**
   * Lấy danh sách file báo giá NCC phục vụ phê duyệt theo Magms và workflow
   */
  private getPheDuyetFiles(Magms: string, Mancc: string) {
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Magms", FilterOperator.EQ, Magms),
    ];

    if (this.WorkflowId) {
      filters.push(new Filter("WiId", FilterOperator.EQ, this.WorkflowId));
    }

    const filterAnd: Filter[] = [new Filter({ filters: filters, and: true })];
    const sPath = "/FILE_NCCBG_LISTSet";

    const model = this.getModel("PheDuyetFiles");
    this.oDataModel3.read(sPath, {
      filters: filterAnd,
      success: (odata: any) => {
        model.setProperty("/files", odata.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Xử lý mở và tải file đính kèm báo giá của NCC
   */
  private onOpenPressed(event: any) {
    event?.preventDefault();

    const API_ENDPOINT = "FILE_NCCBGSet";

    const item = event.getSource() as UploadSetItem;
    const parent = event.getSource() as UploadSet;

    const context = item?.getBindingContext("PheDuyetFiles");
    const fileName = context?.getProperty("Filename");
    const objectKey = context?.getProperty("ObjectKey");

    const Magms = context?.getProperty("Magms");
    const Mancc = context?.getProperty("Mancc");

    if (objectKey && Magms && Mancc) {
      const sPath = `${serviceUrl3}/${API_ENDPOINT}(Filename='${Magms}|${Mancc}|${objectKey}',WiId=${this.WorkflowId})/$value`;
      parent.setBusy(true);
      this.downloadFile(sPath, fileName, parent);
    }
  }

  /**
   * Lấy danh sách nhà cung cấp được chọn từ kết quả phê duyệt hợp đồng
   */
  private getNCCDuocChon() {
    const path = `/HDHeaderSet(Magms='${this.Magms}',Wiid='${this.WorkflowId}')`;
    const model = this.getModel("detailGMS");
    this.oDataModel4.read(path, {
      success: (response: any) => {
        const Mancc = response.Mancc;
        const filters: Filter[] = [
          new Filter("Magms", FilterOperator.EQ, this.Magms),
          new Filter("Mancc", FilterOperator.EQ, Mancc),
        ];

        if (this.WorkflowId) {
          filters.push(new Filter("WiId", FilterOperator.EQ, this.WorkflowId));
        }
        const filterAnd: Filter[] = [
          new Filter({ filters: filters, and: true }),
        ];
        this.oDataModel3.read("/NhaCungCapSet", {
          filters: filterAnd,
          success: (response: ODataResponse) => {
            model.setProperty("/danhSachNCCDaChon", response.results);
          },
          error: (error: Error) => {
            console.log(error);
          },
        });
      },
    });
  }

  /**
   * Tải file tờ trình CNCC theo Magms và WorkflowId
   */
  private downloadToTrinh() {
    const WiId = this.WorkflowId ?? "00000000000";
    const path = `/sap/opu/odata/sap/ZODATA_MSTT_SP5_SRV/ToTrinhCNCCSet(Filename='${this.Magms}',WiId='${WiId}')/$value`;
    this.downloadFile(path);
  }

  /**
   * Tải file tờ trình CNCC (phiên bản/thao tác thứ hai)
   */
  private downloadToTrinh2() {
    const WiId = this.WorkflowId ?? "00000000000";
    const path = `/sap/opu/odata/sap/ZODATA_MSTT_SP5_SRV/ToTrinhCNCCSet(Filename='${this.Magms}',WiId='${WiId}')/$value`;
    this.downloadFile(path);
  }

  /**
   * Lấy dữ liệu xây dựng tờ trình chấm điểm và gán vào model danhGiaForm
   */
  private getTotrinh1() {
    const WiId = this.WorkflowId ?? "00000000000";

    const path = `/XayDungTTCDSet(Magms='${this.Magms}',WiId='${WiId}')`;
    const model = this.getModel("detailGMS");
    this.oDataModel5.setUseBatch(false);
    this.oDataModel5.read(path, {
      success: (response: any) => {
        model.setProperty("/danhGaiFrom", response);
        model.refresh();
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy dữ liệu xây dựng tờ trình kết quả đàm phán và gán vào model ketQuaDamPhanForm
   */
  private getTotrinh2() {
    const WiId = this.WorkflowId ?? "00000000000";

    const path = `/XayDungTTCDSet(Magms='${this.Magms}',WiId='${WiId}')`;
    const model = this.getModel("detailGMS");
    const data = model.getProperty("/ketQuaDamPhanFrom");
    this.oDataModel5.setUseBatch(false);
    this.oDataModel5.read(path, {
      success: (response: any) => {
        model.setProperty("/ketQuaDamPhanFrom", response);
        model.refresh();
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy danh sách control hiển thị theo FieldGroupId trong container
   */
  private getControlsByFieldGroupss<T extends Control>(props: {
    container?: Control;
    groupId: string;
  }) {
    const { container, groupId } = props;

    const controls = container
      ?.getControlsByFieldGroupId(groupId)
      .filter((control) => {
        const isVisible = control.getVisible();
        const isValidInput = control.getVisible();

        return isVisible && isValidInput;
      }) as T[];

    return controls;
  }

  /**
   * Validate danh sách control và trả về kết quả hợp lệ tổng thể
   */
  private validateControls(controls: InputBase[]) {
    let isValid = false;
    let isError = false;

    controls.forEach((control) => {
      isError = this.validateControl(control);
      isValid = isValid || isError;
    });

    return !isValid;
  }

  /**
   * Validate một control đơn lẻ theo required, kiểu dữ liệu và trạng thái hiển thị
   */
  private validateControl(source: InputBase): boolean {
    if (!source.getVisible()) {
      return false;
    }

    let isError = false;
    let isRequiredError = false;
    let checkNumber = false;

    source.setValueState(ValueState.None);
    source.setValueStateText("");

    const isRequired = source.getRequired();

    if (source.isA<Input>("sap.m.Input")) {
      const value = source.getValue();
      const type = source.getType();
      if (type === "Number") {
        checkNumber = true;
      }
      if (!value && isRequired) {
        isRequiredError = true;
      }
    } else if (source.isA<TextArea>("sap.m.TextArea")) {
      const value = source.getValue();
      if (!value && isRequired) {
        isRequiredError = true;
      }
    }

    if (isRequiredError && checkNumber) {
      source.setValueState(ValueState.Error);
      source.setValueStateText("Vui lòng nhập dữ liệu là số!");
      isError = true;
    }

    if (isRequiredError && checkNumber === false) {
      source.setValueState(ValueState.Error);
      source.setValueStateText("Vui lòng nhập dữ liệu là số!");
      isError = true;
    }

    return isError;
  }

  /**
   * Xử lý validate lại control khi người dùng thay đổi giá trị
   */
  private changeValue(event: InputBase$ChangeEvent) {
    const source = event.getSource();
    if (source.getVisible()) {
      this.validateControl(source);
    }
  }

  /**
   * Lưu dữ liệu tờ trình chấm điểm sau khi validate form và làm sạch dữ liệu
   */
  private saveToTrinh() {
    const path = "/XayDungTTCDSet";
    const model = this.getModel("detailGMS");
    const control = this.getControlById<SimpleForm>("fromToTinh2");

    const controls = this.getControlsByFieldGroupss<InputBase>({
      container: control,
      groupId: "formField",
    });

    const isValid = this.validateControls(controls);
    if (!isValid) return;

    const data = model.getProperty("/danhGiaFrom");
    data.DanhGiaTC = data.DanhGiaTC.replace(/[<>\/"']/g, "");
    data.DanhGiaPTC = data.DanhGiaPTC.replace(/[<>\/"']/g, "");
    data.LyDo = data.LyDo.replace(/[<>\/"']/g, "");
    data.Magms = this.Magms;
    data.WiId = this.WorkflowId ?? "00000000000";
    this.oDataModel5.create(path, data, {
      success: (response: any, jqXHR: any) => {
        if (response.Magms === "") {
          MessageBox.error("Luư thất bại");
        } else {
          MessageBox.success("Lưu thành coong");
        }
      },
      error: (error: any) => {
        MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
      },
    });
  }

  /**
   * Lưu kết quả đánh giá/đàm phán NCC sau khi validate form
   */
  private onSaveDanhGia() {
    const path = "/XayDungTTCNCCSet";
    const model = this.getModel("detailGMS");
    const control = this.getControlById<SimpleForm>("fromToTinh3");

    const controls = this.getControlsByFieldGroup<InputBase>({
      container: control,
      groupId: "formField",
    });

    const isValid = this.validateControls(controls);
    if (!isValid) return;

    const data = model.getProperty("/ketQuaDamPhanFrom");
    data.DanhGiaTC = data.DanhGia.replace(/[<>\/"']/g, "");
    data.DanhGiaPTC = data.QTDamPhan.replace(/[<>\/"']/g, "");

    data.Magms = this.Magms;
    data.WiId = this.WorkflowId ?? "00000000000";
    this.oDataModel5.create(path, data, {
      success: (response: any, jqXHR: any) => {
        if (response.Magms === "") {
          MessageBox.error("Luư thất bại");
        } else {
          MessageBox.success("Lưu thành coong");
        }
      },
      error: (error: any) => {
        MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
      },
    });
  }

  /**
   * Format số lượng bằng cách loại bỏ phần thập phân .0 nếu có
   */
  private formatquantity(quantity: string) {
    if (!quantity) {
      return;
    }

    const result = quantity.replace(/\.0$/, "");

    return result;
  }

  /**
   * Chấp nhận yêu cầu nhà cung cấp nộp lại hồ sơ báo giá
   */
  private confirmQueteAgain(event: Button$PressEvent) {
    const context = event.getSource().getBindingContext("detailGMS");
    let row: any = context?.getObject();
    const maNCC = row.Mancc;
    this.oDataModel3.create(
      "/NhaCungCapSet",
      {
        WiId: this.WorkflowId,
        Magms: this.Magms,
        Mancc: maNCC,
      },
      {
        success: () => {
          MessageBox.success("Chấp nhận yêu cầu nộp hồ sơ lại");
        },
        error: (error: any) => {
          const responseText = JSON.parse(error.responseText);
          const mess = responseText.error.messsage.value;
          MessageBox.error(mess);
        },
      }
    );
  }

  /**
   * Mở dialog cập nhật lại thời gian kết thúc nhận hồ sơ
   */
  private onOpenDailogUpdateTime() {
    const model = this.getModel("detailGMS");
    const startDate = `${model.getProperty(
      "/thongTinGoiMuaSam/0/StartDate"
    )}T${model.getProperty("/thongTinGoiMuaSam/0/StartTime")}`;
    const endDate = `${model.getProperty(
      "/thongTinGoiMuaSam/0/EndDate"
    )}T${model.getProperty("/thongTinGoiMuaSam/0/EndTime")}`;

    if (!this.dailogUpdateTime) {
      this.dailogUpdateTime = new Dialog({
        contentHeight: "600px",
        type: DialogType.Message,
        state: ValueState.Information,
        title: "Cập nhật ngày kết thúc nhận hồ sơ",
        content: new VBox({
          items: [
            new Label({
              text: "Bắt đầu nhận hồ sơ",
              design: "Bold",
            }),
            new DateTimePicker({
              width: "100%",
              value: startDate,
              valueFormat: "yyyy-MM-dd'T'HH:mm:ss",
              displayFormat: "dd.MM.yyyy HH:mm:ss",
              editable: false,
            }).addStyleClass("sapUiSmallMarginBottom"),
            new Label({ text: "Kết thúc nhận hồ sơ", design: "Bold" }),
            new DateTimePicker({
              id: this.createId("endDate"),
              width: "100%",
              valueFormat: "yyyy-MM-dd'T'HH:mm:ss",
              displayFormat: "dd.MM.yyyy HH:mm:ss",
              value: endDate,
            }).addStyleClass("sapUiSmallMarginBottom"),
          ],
        }),
        beginButton: new Button({
          text: "Xác nhận",
          type: "Emphasized",
          press: () => {
            const controlEndDate =
              this.getControlById<DateTimePicker>("endDate");
            const valueEndDate = controlEndDate.getValue();
            const endDate = valueEndDate.split("T")[0];
            const endTime = valueEndDate.split("T")[1];
            this.oDataModel2.create(
              "/TimeNCCGuiBGSet",
              {
                Magms: this.Magms,
                StartDate: model.getProperty("/thongTinGoiMuaSam/0/StartDate"),
                EndDate: endDate,
                StartTime: model.getProperty("/thongTinGOiMuaSam/0/StartTime"),
                EndTime: endTime,
                Wiid: this.WorkflowId,
              },
              {
                success: () => {
                  MessageBox.success(
                    "Cập nhật ngày kết thúc nhận hồ sơ thành công!"
                  );
                  this.detailGmsCD___D(<string>this.Magms);
                },
                error: (error: any) => {
                  MessageBox.error(
                    error.responseText.match(/"value":"(.*?)"/)[1]
                  );
                },
              }
            );

            this.dailogUpdateTime.close();
          },
        }),
        endButton: new Button({
          text: "Huỷ",
          type: "Default",
          press: () => {
            this.dailogUpdateTime.close();
          },
        }),
      });
    }

    this.dailogUpdateTime.open();
  }

  /**
   * Xác định hiển thị nút theo Workstep và trạng thái Workflow
   */
  public getVisibleButton(item: any) {
    if (this.WorkflowId) {
      if (item.Workstep === "MHSCG") {
        return true;
      }
    }
    return false;
  }
}
