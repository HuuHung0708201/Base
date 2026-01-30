import type View from "sap/ui/core/mvc/View";
import Base, { serviceUrl } from "./Base.controller";
import type TreeTable from "sap/ui/table/TreeTable";
import type Table from "sap/m/Table";
import Dialog from "sap/m/Dialog";
import type { DataNCC, GMSBodyType, GMSHdrType, ScoreDetailType } from "../types/pages/main";
import type SmartVariantManagement from "sap/ui/comp/smartvariants/SmartVariantManagement";
import type FilterBar from "sap/ui/comp/filterbar/FilterBar";
import type Component from "../Component";
import { VisibleItemCountMode } from "sap/ui/ux3/library";
import JSONModel from "sap/ui/model/json/JSONModel";
import type ResourceBundle from "sap/base/i18n/ResourceBundle";
import type { FilterBar$FilterChangeEventParameters } from "sap/ui/comp/filterbar/FilterBar";
import { ValueState } from "sap/ui/core/library";
import type { Route$MatchedEvent } from "sap/ui/core/routing/Route";
import Button, { type Button$PressEvent } from "sap/m/Button";
import type UploadSetItem from "sap/m/upload/UploadSetItem";
import CustomData from "sap/ui/core/CustomData";
import MessageBox from "sap/m/MessageBox";
import type UploadSet from "sap/m/upload/UploadSet";
import type { UploadSet$BeforeItemRemovedEvent } from "sap/m/upload/UploadSet";
import type { ODataResponse } from "../types/odata";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import type SearchField from "sap/m/SearchField";
import type Input from "sap/m/Input";
import type { Input$LiveChangeEvent } from "sap/m/Input";
import type { FileUploader$ChangeEvent } from "sap/ui/unified/FileUploader";
import { removeConsecutiveBlanks, removeVietnameseTones, roundToTwoDecimals } from "../utils/shared";
import Column from "sap/m/Column";
import Label from "sap/m/Label";
import ColumnListItem from "sap/m/ColumnListItem";
import type Control from "sap/ui/core/Control";
import { numRegex } from "../model/models";
import { DialogType } from "sap/m/library";
import VBox from "sap/m/VBox";
import TextArea from "sap/m/TextArea";
import type { InputBase$ChangeEvent } from "sap/m/InputBase";
import type { Table$RowSelectionChangeEvent, Table$RowsUpdatedEvent } from "sap/ui/table/Table";
import type DateTimePicker from "sap/m/DateTimePicker";
import type { DatePicker$ChangeEvent } from "sap/m/DatePicker";
import type { RichTextEditor$ChangeEvent } from "sap/ui/richtexteditor/RichTextEditor";
import sumBy from "lodash/sumBy";
import { isArray } from "lodash";
import numeral from "numeral";
import * as XLSX from "xlsx";

/**
 * @namespace com.sphinxjsc.sp2.controller
 */
export default class GMS extends Base {
  // #region Tạo biến
  private view: View;
  private table: TreeTable;
  private prTable: Table;
  private approvalTable: Table;

  private sLastSelectedNTC: string | null = null;
  private sIsFinancial: string | null = null;
  private oUploadDialog: Dialog;
  private oNTCDialog: Dialog;
  private dialogGui: Dialog;
  private dialogDongThuan: Dialog;
  private dialogPheDuyet: Dialog;

  private WorkflowId: string;
  private dialogGuiNCC: Dialog;
  private dialogChonNCCKhac: Dialog;
  private NCCPromises: Promise<any>[] = [];
  private userPromises: Promise<any>[] = [];
  private statusButtonPromises: Promise<any>[] = [];
  private visibleRowCounts: number = 0;

  private isXDDB: boolean = false;
  private dailogDeleteNCC: Dialog;
  private checkButtonSaveNCC: boolean = false;
  private rowIndexCollapse: number = 0;
  private NCCDaChon: DataNCC[] = [];
  private navScoreCard: number = 0;
  private navItemScoreCard: number = 0;
  private svm: SmartVariantManagement;
  private filterBar: FilterBar;
  // #endregion

  public override onInit(): void {
    this.getRouter().getRoute("RouterGMS")?.attachMatched(this._onRouteMatched, this);
    this.getRouter().getRoute("RouterWorkflow")?.attachMatched(this._onRouterWorkflowMatched, this);

    this.view = <View>this.getView();
    this.component = <Component>this.getOwnerComponent();

    this.prTable = this.getControlById<Table>("prTable");
    this.prTable.setProperty("visibleRowCountMode", VisibleItemCountMode.Auto);

    this.table = this.getControlById<TreeTable>("ScoreCardTree");
    this.table.setProperty("visibleRowCountMode", VisibleItemCountMode.Auto);
    this.table.setFixedColumnCount(1);
    this.table.setFixedRowCount(2);

    this.approvalTable = this.getControlById<Table>("approvalTable");
    this.approvalTable.setProperty("visibleRowCountMode", VisibleItemCountMode.Auto);

    this.setModel(new JSONModel({ rows: [] }), "DSNCCDaChon");
    this.setModel(new JSONModel({ rows: [] }), "DSNCCGoiY");

    this.setModel(new JSONModel({ rows: {} }), "detailHeader");
    this.setModel(new JSONModel({ rows: {} }), "detailTable");

    this.setModel(new JSONModel({ rows: {} }), "approvalHistory");
    this.setModel(new JSONModel({ levels: [], value: "" }), "trangThaiPheDuyet");

    this.setModel(new JSONModel({ rows: {} }), "dauMoi");

    this.setModel(new JSONModel({ date: { startDate: "", endDate: "" }, value: "" }), "GuiNCC");

    this.setModel(new JSONModel({ rows: [], value: "" }), "DSNCCKhac");

    this.setModel(new JSONModel({ check: false }), "checkButton");
    this.setModel(new JSONModel({ check: {} }), "checkSaveNCC");
    this.setModel(new JSONModel({ items: [] }), "nhomTCList");
    this.setModel(new JSONModel({ user: [] }), "checkUser");
    this.setModel(new JSONModel({ danhSachNCCBaoGia: [] }), "detailGMS");
    this.setModel(new JSONModel({ data: [] }), "lspdncc");

    this.setModel(
      new JSONModel({
        CCRFI: "",
        CCKhac: "",
        rows: [
          {
            steps: "Bước 1",
            content:
              "Mở hồ sơ phí tài chính. Các NCC Đạt hết các tiêu chí bắt buộc (M) sẽ được tiếp tục đánh giá ở bước 2",
            text: true,
            input: false,
          },
          {
            steps: "Bước 2",
            content: "Các NCC Đạt hết các tiêu chí bắt buộc (M) sẽ được tiếp tục đánh giá ở bước 3",
            text: true,
            input: false,
          },
          {
            steps: "Bước 3",
            content:
              "Mở giá và chấm điểm tài chính. Tổng hợp điểm phi tài chính và điểm tài chính. 2 NCC có tổng quan cao nhất sẽ được vào vòng đàm phán ở Bước 4",
            text: true,
            input: false,
          },
          {
            steps: "Bước 4",
            content:
              "Đàm phán với các NCC. Lựa chọn nhà cung cấp có tổng điểm sau đàm phán cao nhất để đề xuất ký hợp đồng",
            text: true,
            input: false,
          },
        ],
      }),
      "toTrinh"
    );

    if (!this.oUploadDialog) {
      this.getFormFragment("Upload")
        .then((dialog: any) => {
          this.view.addDependent(dialog);
          this.oUploadDialog = dialog;
        })
        .catch((err: Error) => {
          console.error("Error getting fragment", err);
        });
    }

    if (!this.oNTCDialog) {
      this.getFormFragment("CreateNTCDialog")
        .then((dialog: any) => {
          this.regValidationMessenging(dialog);
          this.view.addDependent(dialog);

          this.oNTCDialog = dialog;
        })
        .catch((err: Error) => {
          console.error("Error getting fragment", err);
        });
    }

    const oModel = this.getModel("nhomTCList");

    this.oDataModel2.read("/NTCConfigSet", {
      success: (oData: any) => {
        const aNTC = oData.results.map((item: any) => {
          delete item.__metedata;
          return item;
        });
        oModel.setProperty("/items", aNTC);
      },
      error: (error: any) => {
        console.error(error);
      },
    });

    this.createIntialGMSModel();
  }

  /**
   * Tách hàm bất đồng bộ
   */
  public async isAssyncinit() {
    this.resourceBundle = <ResourceBundle>await this.getResourceBundle();

    await this.dataLoaded;
  }

  /**
   * Đánh dấu variant filter đã thay đổi và phát sự kiện filterChange
   */
  public onFieldChange(event: FilterBar$FilterChangeEventParameters) {
    this.svm.currentVariantSetModified(true);
    this.filterBar.fireEvent("filterChange", event);
  }

  /**
   * Khởi tạo model GMS ban đầu với cấu trúc header, timeline và dữ liệu mặc định
   */
  private createIntialGMSModel() {
    var GMSHdr: GMSHdrType = {
      Magms: "",
      Htms: null,
      Hscg: null,
      Ptms: null,
    };

    const oModel = new JSONModel({
      HEADER: GMSHdr,
      TIMELINE: {
        TL_StartDate1: "",
        TL_EndDate1: "",
        TL_StartDate2: "",
        TL_EndDate2: "",
        TL_StartDate3: "",
        TL_EndDate3: "",
        TL_StartDate4: "",
        TL_EndDate4: "",
      },
      ATTACHMENTS: [],
      DAUBAI_LIST: [],
      SCORECARD: { categories: [] },
    } as GMSBodyType);

    this.getView()?.setModel(oModel, "GoiMS");
  }

  /**
   * Trả về ValueState dựa trên trạng thái GMS để hiển thị UI
   */
  public getStatus(status: string): ValueState {
    if (status === "đã huỷ") {
      return ValueState.Error;
    }

    return ValueState.None;
  }

  /**
   * Xử lý khi route GMS được match, load dữ liệu chi tiết, NCC và lịch sử phê duyệt
   */
  private async _onRouteMatched(event: Route$MatchedEvent) {
    const oArgs = <any>event.getParameter("arguments");
    const url = window.location.href;
    const WorkitemId = url.split("&/WorkitemId=")[1];
    const Magms = oArgs?.Magms ?? "";
    const Manhomcv = oArgs.Manhomcv ?? "";
    const table = this.getControlById<TreeTable>("scoreCardTree");
    const button = this.getControlById<Button>("btnAddNhomTC");

    this.Manhomcv = Manhomcv;
    this.Magms = Magms;
    this.WorkflowId = WorkitemId;

    if (!this.WorkflowId) {
      table.setSelectionMode("None");
      button.setEnabled(false);
    }

    if (this.Magms) {
      await this.dataLoaded;
      this.checkUser();
      this.getStatusPheDuyet();
      this.getNCCDC();
      Promise.all(this.NCCPromises)
        .then(() => {
          this.getDataNCC();
        })
        .catch((error) => {
          console.error("getData loi:", error);
        });
      this.getNCCBaoGia();

      this.detailHeader(this.Magms);
      this.getDetailTable(this.Magms);
      if (this.WorkflowId) {
        Promise.all(this.userPromises)
          .then(() => {
            this.approvalHistory(Magms, Manhomcv);
          })
          .catch((error) => {
            console.error("getData loi:", error);
          });
      } else {
        this.approvalHistory(Magms, Manhomcv);
      }
      this.getDauMoi();
      this.getToTrinh();
      this.lspdncc(this.Magms);
    }
  }

  /**
   * Xử lý khi route workflow được match để load chi tiết GMS trong luồng phê duyệt
   */
  private async _onRouterWorkflowMatched(event: Route$MatchedEvent) {
    const oArgs = <any>event.getParameter("arguments");
    const Magms = oArgs?.Magms ?? "";
    const Manhomcv = oArgs?.Manhomcv ?? "";

    this.Manhomcv = Manhomcv;
    this.Magms = Magms;

    if (this.Magms) {
      await this.dataLoaded;
      this.checkUser();
      this.loadGMSDetail(this.Magms);
      this.getDataNCC();
      this.detailHeader(this.Magms);
      this.getDetailTable(this.Magms);
      Promise.all(this.userPromises)
        .then(() => {
          this.approvalHistory(Magms, Manhomcv);
        })
        .catch((error) => {
          console.error("getData loi:", error);
        });
      this.getNCCDC();
      this.getToTrinh();
      this.lspdncc(Magms);
    }
  }

  /**
   * Upload file gốc lên backend bằng AJAX với CSRF token và gán metadata cho item
   */
  protected uploadFileOrgin(uploadUrl: string, item: UploadSetItem) {
    const file = item?.getFileObject() as File;

    if (!file) return;

    const reader = new FileReader();
    const fileName = file.name;
    const contentType = this.getMineType(fileName);

    reader.onload = (event: ProgressEvent<FileReader>) => {
      const arrayBuffer = event.target?.result as ArrayBuffer;

      const slug = `${this.Magms}${fileName}`;

      var headers: Record<string, string> = {
        "Content-Type": contentType,
        "x-csrf-token": <string>this.csrfToken,
        slug: encodeURIComponent(slug),
      };

      const blob = new Blob([arrayBuffer], { type: contentType });
      $.ajax({
        url: `${serviceUrl}${uploadUrl}`,
        method: "POST",
        headers: headers,
        data: blob,
        processData: false,
        success: async (data, textStatus, jqXHR) => {
          const objectKey = jqXHR.getResponseHeader("object-key");

          if (objectKey) {
            item.addCustomData(new CustomData({ key: "objectKeyData", value: objectKey }));
          }
          item.addCustomData(new CustomData({ key: "maGmsData", value: this.Magms }));
          const msg = await (<string>this.getBundleText("uploadSuccess", []));
          MessageBox.success(msg);
        },
        error: async (error: any) => {
          const msg = <string>await this.getBundleText("uploadFailed", []);
          MessageBox.error(msg);
        },
      });
    };

    reader.readAsArrayBuffer(file);
  }

  /**
   * Xử lý trước khi thêm file vào UploadSet và thực hiện upload thủ công
   */
  public onBeforeItemAdded(event: any) {
    event.preventDefault();

    const uploadSet = <UploadSet>event.getSource();
    const path = "/DAUBAI_FILESet";
    const item = <UploadSetItem>event.getParameter("item");
    const file = item?.getFileObject() as File;

    if (file) {
      uploadSet.setBusy(true);
      this.uploadFile(path, this.WorkflowId, file)
        .then((response: any) => {
          const msg = <string>this.getBundleText("uploadSuccess", []);

          this.loadDAUBAIFiles(<string>this.Magms);
          MessageBox.success(msg);
        })
        .catch((err) => {
          const msg = <string>this.getBundleText("uploadFailed", []);
          console.log(err);
          MessageBox.error(msg);
        })
        .finally(() => {
          uploadSet.setBusy(false);
        });
    }
  }

  /**
   * Xử lý mở file đính kèm và thực hiện download khi người dùng click
   */
  private onOpenPressed(event: any) {
    event?.preventDefault();

    const item = event.getSource() as UploadSetItem;
    const parent = event.getSource() as UploadSet;

    const context = item?.getBindingContext("GoiMS");
    const fileName = context?.getProperty("Filename");
    const path = context?.getProperty("Url");
    if (path) {
      parent?.setBusy(true);
      void this.downloadFile(path, fileName, parent);
    }
  }

  /**
   * Xác nhận và xử lý xoá file đính kèm khỏi UploadSet và backend
   */
  public onBeforeItemRemoved(event: UploadSet$BeforeItemRemovedEvent) {
    event.preventDefault();
    const uploadSet = event.getSource();
    const item = event.getParameter("item") as UploadSetItem;
    const context = item?.getBindingContext("GoiMS");
    const fileName = context?.getProperty("Magms");
    const Magms = context?.getProperty("ObjectKey");
    const ObjectKey = context?.getProperty("ObjectKey");
    const confirm = <string>this.getBundleText("fileRemoveCfm", []);

    MessageBox.confirm(confirm, {
      actions: [MessageBox.Action.YES, MessageBox.Action.NO],
      onClose: (action: any) => {
        if (action === MessageBox.Action.YES) {
          const path = `/DAUBAI_FILESet(Filename='${Magms}|${ObjectKey}',Wiid='${this.WorkflowId}')/$value`;

          this.oDataModel2.remove(path, {
            success: (oData: ODataResponse) => {
              uploadSet?.removeItem(item);
              const msg = <string>this.getBundleText("fileRemoved", [fileName]);
              MessageBox.success(msg);
            },
            error: (error: any) => {
              const err = <string>this.getBundleText("fileRemoveFailed", [fileName]);
              MessageBox.error(err);
            },
          });
        }
      },
    });
  }

  /**
   * Kiểm tra thông tin user theo workflow và set quyền chỉnh sửa cho các control
   */
  private checkUser() {
    const model = this.getModel("checkUser");
    const modelStatus = this.getModel("trangThaiPheDuyet");
    const path = `/WFMagmsSet('${this.WorkflowId}')`;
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
                  typeof control.getFieldGroupIds === "function" && control.getFieldGroupIds?.includes("sp2")
              );
            const inputs2 = view
              ?.findElements(true)
              .filter(
                (control: any) =>
                  typeof control.getFieldGroupIds === "function" && control.getFieldGroupIds?.includes("sp2")
              );
            if (data === "XDDB") {
              inputs?.forEach((input: any) => {
                input.setEditable(true);
              });
            } else {
              inputs?.forEach((input: any) => {
                input.setEditable(true);
              });
            }
            model.setProperty("/user", response);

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
   * Load chi tiết thông tin GMS (header, timeline, file, nhóm tiêu chí)
   */
  private loadGMSDetail(Magms: string) {
    const path1 = "/HTMSSet";
    const path2 = "/TLINESet";

    const oGMSModel = this.getModel("GoiMS");
    const filters: Filter[] = [new Filter("Magms", FilterOperator.EQ, Magms)];

    this.oDataModel.read(path1, {
      filters: filters,
      success: (oData: any) => {
        const header = oData.results[0];

        oGMSModel.setProperty("/HEADER/Magms", header.Magms);
        oGMSModel.setProperty("/HEADER/Hscg", header.Hscg);
        oGMSModel.setProperty("/HEADER/Htms", header.Htms);
        oGMSModel.setProperty("/HEADER/Ptms", header.Ptms);
      },
    });

    this.oDataModel.read(path2, {
      filters: filters,
      success: (oData: any) => {
        const timelines = oData.results;
        timelines.forEach((item: any, index: number) => {
          oGMSModel.setProperty(`/TIMELINE/TL_StartDate${index + 1}`, item.Begda);

          oGMSModel.setProperty(`/TIMELINE/TL_EndDate${index + 1}`, item.Endda);
        });
      },
    });

    this.loadAttachment(Magms);

    this.loadDAUBAIFiles(Magms);

    this.loadNhomTC(Magms);
  }

  /**
   * Load danh sách file đính kèm của GMS và bind vào model GoiMS
   */
  private loadAttachment(Magms: string) {
    const path = "/ATTACH_FILESet";
    const oGMSModel = this.getModel("GoiMS");
    const filters: Filter[] = [new Filter("Magms", FilterOperator.EQ, Magms)];
    this.oDataModel.read(path, {
      filters: filters,
      success: (oData: any) => {
        const attachments = oData.results.map((item: any) => {
          item.Url = `${serviceUrl}/UPLOAD_TEMPSet(Filename='${item.Magms}|${item.ObjectKey}')/$value`;
          delete item.__metedata;
          return item;
        });

        oGMSModel.setProperty(`/ATTACHMENTS`, attachments);
      },
    });
  }

  /**
   * Load danh sách file đấu bài theo GMS và workflow, build URL download và bind vào model
   */
  private loadDAUBAIFiles(Magms: string) {
    const path = "/DAUBAI_LISTSet";
    const oGMSModel = this.getModel("GoiMS");
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
    ];

    this.oDataModel2.read(path, {
      filters: filters,
      success: (oData: any) => {
        const attachments = oData.results.map((item: any) => {
          item.Url = `${serviceUrl}/DAUBAI_FILESet(Filename='${item.Magms}|${item.ObjectKey}',Wiid=${this.WorkflowId})/$value`;
          delete item.__metedata;
          return item;
        });

        oGMSModel.setProperty(`/DAUBAI_LIST`, attachments);
      },
    });
  }

  /**
   * Load nhóm tiêu chí và chi tiết scorecard của GMS, xử lý dữ liệu và bind vào model
   */
  private loadNhomTC(Magms: string) {
    const oGMSModel = this.getModel("GoiMS");
    const oMagmsFilter: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
    ];

    const filters = [oMagmsFilter];

    const path8 = "/ScorecardHeaderSet";
    const path9 = "/ScorecardGetSet";

    const aScoreCardPromises: Promise<any>[] = [];

    this.oDataModel2.read(path8, {
      filters: oMagmsFilter,
      success: (oData: any) => {
        const aScoreCard: ScoreDetailType[] = oData.results.map((item: any) => {
          item.Tieuchi = item.NhomTc;
          item.Tytrong = item.TyTrong;
          delete item.Tytrong;
          return this.formatScoreCardItem(item);
        });
        this.rowIndexCollapse = aScoreCard.length;

        aScoreCard.forEach((item: any) => {
          if (item.Manhomtc && item.Manhomtc.length > 0) {
            const filterScoreCards = new Filter({
              filters: [
                new Filter("Magms", FilterOperator.EQ, <string>this.Magms),
                new Filter("Manhomtc", FilterOperator.EQ, item.Manhomtc),
                new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
              ],
              and: true,
            });

            aScoreCardPromises.push(
              new Promise((resolve, reject) => {
                this.oDataModel2.read(path9, {
                  filters: [filterScoreCards],
                  success: (oDataDetail: any) => {
                    this.navScoreCard = oDataDetail.results.length;
                    resolve({
                      ScoreCard: oDataDetail,
                      Manhomtc: item.Manhomtc,
                    });
                  },
                  error: (err: any) => {
                    reject(err);
                  },
                });
              })
            );
          }
        });

        Promise.all(aScoreCardPromises)
          .then((aResults: any) => {
            aResults.forEach((detail: any) => {
              let scItems = detail.ScoreCard.results.map((item: any) => {
                delete item.__metadata;
                item.categories = [];
                let newItem = { ...item };

                newItem = this.formatScoreCardItem(newItem);
                return newItem;
              });

              if (scItems.length) {
                if (Object.prototype.hasOwnProperty.call(scItems[0], "TieuchiH") && scItems[0].TieuchiH.length > 0) {
                  const scNewItems = this.tranformCategories(scItems);
                  scItems = scNewItems;
                }
              }

              const parent: ScoreDetailType[] = aScoreCard.filter((item) => item.Manhomtc == detail.Manhomtc);

              parent[0].categories = scItems;
            });

            aScoreCard.forEach((item) => {
              if (item.categories) {
                this.navItemScoreCard += item.categories.length;
              }
            });

            this.table.setProperty("visibleRowCount", aScoreCard.length);

            this.visibleRowCounts = aScoreCard.length;
            const totalTytrong = sumBy(aScoreCard, "proportion");

            let total = 0;
            aScoreCard.forEach((item: any) => {
              total = total + item.proportion * 100;
            });

            const oScoreCard = {
              totalProportion: total / 100,
              categories: aScoreCard,
            };

            oGMSModel.setProperty("/SCORECARD", oScoreCard);
          })
          .catch((error) => {
            console.error("Lỗi đọc ScoreCard", error);
          });
      },
    });
  }

  /**
   * Format dữ liệu scorecard (tiêu chí, tỷ trọng, HTML hiển thị) cho TreeTable
   */
  private formatScoreCardItem(item: any) {
    const isNhomTC = Object.prototype.hasOwnProperty.call(item, "FolderType");
    var sTytrong = "";
    var tieuchi = item.Tieuchi;
    if (item.TytrongTxt && item.TytrongTxt.length > 0) {
      sTytrong = this.formatYesNoText(item.TytrongTxt);
    } else {
      var tytrong: number = parseFloat(item.Tytrong);
      if (!isNaN(tytrong)) {
        const formatTyTrong = (tytrong * 100).toFixed(2);
        if (formatTyTrong.endsWith(".00")) {
          sTytrong = tytrong > 0 ? (tytrong * 100).toFixed(0) + " %" : "";
        } else {
          sTytrong = tytrong > 0 ? (tytrong * 100).toFixed(2) + " %" : "";
        }
        item.proportion = tytrong;
      }
    }

    if (isNhomTC) {
      if (item.folderType === "2") {
        tieuchi = `<strong>${tieuchi}&ndsp;</strong><span class='sapUiIcon' style='font-family: SAP-icons;color:blue;'>&#xe026;</span>`;
      } else {
        tieuchi = `<strong style='white-space: normal'>${tieuchi}</strong>`;
      }

      sTytrong = `<strong>${sTytrong}</strong>`;
    }

    tieuchi = `<p style='white-space: normal'>${tieuchi}</p>`;
    item.Tieuchi = tieuchi;
    item.Tytrong = sTytrong;

    delete item.TytrongTxt;
    delete item.__metedata;

    item.categories = [];
    return item;
  }

  /**
   * Gom nhóm các tiêu chí con theo tiêu chí cha để hiển thị dạng cây
   */
  private tranformCategories(data: any): any {
    const categories = data;

    const groupedCategories: { [key: string]: any } = {};

    categories.forEach((item: any) => {
      const tieuChiH = item.TieuchiH.split(".")[1];

      if (!groupedCategories[tieuChiH]) {
        groupedCategories[tieuChiH] = {
          Tieuchi: `<p style='white-space: normal'>${tieuChiH}</p>`,
          Tytrong: "",
          categories: [],
        };
      }

      groupedCategories[tieuChiH].categorees.push(item);
    });

    const newCategories = Object.values(groupedCategories);
    return newCategories;
  }

  /**
   * Lấy trạng thái phê duyệt workflow và điều khiển trạng thái các nút chức năng
   */
  private getStatusPheDuyet() {
    const model = this.getModel("trangThaiPheDuyet");
    const path = "/WF_CheckSet";
    const Filters = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "1"),
      new Filter("WI_ID", FilterOperator.EQ, this.WorkflowId),
    ];

    const orFilters = [new Filter({ filters: Filters, and: true })];
    this.statusButtonPromises.push(
      new Promise((resolve, reject) => {
        this.oDataModel2.setUseBatch(false);
        this.oDataModel2.read(path, {
          filters: orFilters,
          success: (response: any) => {
            if (response?.results.lentgh > 0) {
              this.isXDDB = response?.results[0].Action;
              if (this.WorkflowId) {
                this.toggleButton("btnAddNhomTc", this.isXDDB);
              }
              this.toggleButton("buttonChonNCCKhac", this.isXDDB);
              model.setProperty("/levels", response.results);
              resolve(response);
            }
          },
          error: (error: Error) => {
            reject(error);
          },
        });
      })
    );
  }

  /**
   * Lấy danh sách nhà cung cấp đã được chọn theo GMS và workflow
   */
  private getNCCDC() {
    const model = this.getModel("DSNCCDaChon");
    const modelCheckButton = this.getModel("checkSaveNCC");
    const path = "/nCC_DA_CHONSet";
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
    ];

    this.NCCPromises.push(
      new Promise((resolve, reject) => {
        this.oDataModel2.read(path, {
          filters: filters,
          success: (response: ODataResponse<any>) => {
            model.setProperty("/rows", response.results);
            if (response.results.length > 0) {
              this.checkButtonSaveNCC = true;
            } else {
              this.checkButtonSaveNCC = false;
            }

            resolve(response.results);
          },
          error: (error: Error) => {
            reject(error);
          },
        });
      })
    );
  }

  /**
   * Lấy danh sách nhà cung cấp gợi ý và loại bỏ các NCC đã được chọn
   */
  private getDataNCC() {
    const table = this.getModel("DSNCCGoiY");
    const modelNCCDC = this.getModel("DSNCCDaChon");
    const arrNCCDC = modelNCCDC.getProperty("/rows");
    const path = "/NCC_GOI_Yset";
    const filters: Filter[] = [new Filter("Magms", FilterOperator.EQ, this.Magms)];
    const orFilter = [new Filter({ filters: filters, and: false })];

    this.oDataModel2.read(path, {
      filters: orFilter,
      success: (response: any) => {
        this.NCCDaChon.push(...response.results);
        const arrNCC = response.results;
        const result = arrNCC.filter((item: DataNCC) => !arrNCCDC.some((item1: DataNCC) => item1.Mancc === item.Mancc));
        table.setProperty("/rows", result);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy danh sách nhà cung cấp báo giá theo GMS và workflow
   */
  private getNCCBaoGia() {
    const model = this.getModel("detalGMS");
    const path = "/NhaCUngCapSet";
    const filters: Filter[] = [new Filter("Magms", FilterOperator.EQ, this.Magms)];

    if (this.WorkflowId) {
      filters.push(new Filter("WiId", FilterOperator.EQ, this.WorkflowId));
    }
    const filterAnd: Filter[] = [new Filter({ filters: filters, and: true })];

    this.oDataModel3.setUseBatch(false);
    this.NCCPromises.push(
      new Promise((resolve, reject) => {
        this.oDataModel3.read(path, {
          filters: filterAnd,
          success: (response: ODataResponse) => {
            model.setProperty("/danhSachNCCBaoGia", response.results);
            resolve(response.results);
          },
          error: (error: Error) => {
            console.log(error);
            reject(error);
          },
        });
      })
    );
  }

  /**
   * Lấy thông tin header chi tiết của GMS
   */
  private detailHeader(Magms: string) {
    const path = `/GMSHeaderSet(Magms='${Magms})',Wiid='${this.WorkflowId}'`;
    const model = this.getModel("detailHeader");
    this.oDataModel2.read(path, {
      success: (oData: any) => {
        model.setProperty("/rows", oData);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy dữ liệu chi tiết bảng PR của GMS và cập nhật số dòng hiển thị
   */
  private getDetailTable(Magms: string) {
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("WiId", FilterOperator.EQ, this.WorkflowId),
      new Filter("Ekgrp", FilterOperator.EQ, ""),
    ];

    const path = "/GMSPRSet";
    const model = this.getModel("detailTable");
    this.oDataModel2.read(path, {
      filters: filters,
      success: (odata: any) => {
        model.setProperty("/rows", odata.results);
        this.prTable.setProperty("visibleRowCount", odata.results.length + 1);
      },
      error: (error: Error) => {
        console.log("error");
      },
    });
  }

  /**
   * Lấy lịch sử phê duyệt và kiểm soát quyền thao tác theo bước workflow
   */
  public approvalHistory(Magms: string, Manhomcv: string) {
    const buttonSaveNCC = this.getControlById<Button>("buttonSaveNCC");
    const model1 = this.getModel("checkButton");
    const model2 = this.getModel("checkUser");
    const check = model2.getProperty("/user").Workstep;
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "1"),
      new Filter("WiId", FilterOperator.EQ, this.WorkflowId),
    ];

    const path = "/WF_STEPSet";
    const model = this.getModel("approvalHistory");
    this.oDataModel2.read(path, {
      filters: filters,
      success: (odata: any) => {
        const data = odata.results;
        const arr: any[] = data.filter((item: any) => item.Seq !== 1);

        data.map((item: any) => {
          if (check === "XDDB") {
            model1.setProperty("/check", true);
          } else if (check === "TBMCG" && arr[arr.length - 1].Seq !== 1) {
            model1.setProperty("/check", true);
          } else {
            model1.setProperty("/check", false);
          }
        });

        model.setProperty("/rows", odata.results);
        this.approvalTable.setProperty("visibleRowCount", odata.results.length + 1);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy thông tin đầu mối liên quan đến GMS trong workflow
   */
  private getDauMoi() {
    const model = this.getModel("dauMoi");
    const path = "/DauMoiSet";

    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("WiId", FilterOperator.EQ, this.WorkflowId),
      new Filter("Ekgrp", FilterOperator.EQ, ""),
    ];

    const andFilters: Filter[] = [new Filter({ filters: filters, and: true })];
    this.oDataModel2.read(path, {
      filters: andFilters,
      success: (response: ODataResponse) => {
        model.setProperty("/rows", response.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy dữ liệu tờ trình và cập nhật nội dung các bước xử lý
   */
  private getToTrinh() {
    const WiId = this.WorkflowId ?? "00000000000";
    const model = this.getModel("toTrinh");
    const data = model.getProperty("/rows");

    const path = `/XayDungTTXDDBSet(Magms='${this.Magms}',WiId='${WiId}')`;
    this.oDataModel5.read(path, {
      success: (response: any) => {
        model.setProperty("/CCKhac", response.CCKhac);
        model.setProperty("/CCRFI", response.CCRFI);
        data[2].content = response.BuocBa;
        model.refresh();
      },
      error: (err: any) => {
        console.log(JSON.parse(err.responseText).error.message.value);
      },
    });
  }

  /**
   * Lấy lịch sử phê duyệt nhà cung cấp theo workflow
   */
  private lspdncc(Magms: string) {
    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, Magms),
      new Filter("Manhomcv", FilterOperator.EQ, "1"),
      new Filter("Magms", FilterOperator.EQ, this.WorkflowId),
    ];

    const path = "/WF_STEPSete";
    const model = this.getModel("lspdncc");
    this.oDataModel2.read(path, {
      filters: filters,
      success: (odata: any) => {
        model.setProperty("/data", odata.results);
        this.approvalTable.setProperty("visibleRowCount", odata.results.length + 1);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Thêm các NCC được chọn từ danh sách gợi ý vào danh sách NCC đã chọn và cập nhật lại dữ liệu
   */
  public onSelectNCC() {
    const table = this.getControlById<Table>("DSNCCGoiY");
    const tableNCCDaChon = this.getModel("DSNCCDaChon");
    const modelNCCKhac = this.getModel("DSNCCKhac");
    const arrNCCKhac = modelNCCKhac.getProperty("/rows");
    const modelNCC = this.getModel("DSNCCGoiY");
    const arrNCC = modelNCC.getProperty("/rows");
    const item = tableNCCDaChon.getProperty("/rows");
    const selectItems = table.getSelectedContexts();

    const values = selectItems.map((item: any) => {
      return item.getObject();
    });

    item.push(...values);
    const result = arrNCC.filter((item: DataNCC) => !values.some((item1) => item1.Mancc === item.Mancc));

    const result1 = arrNCCKhac.filter((item: DataNCC) => !values.some((item1) => item1.Mancc === item.Mancc));

    table.removeSelections(true);
    modelNCC.setProperty("/rows", result);
    modelNCCKhac.setProperty("/rows", result1);
    tableNCCDaChon.setProperty("/rows", item);
  }

  /**
   * Xác nhận và lưu danh sách nhà cung cấp đã chọn vào backend
   */
  public onSubmitNCC() {
    MessageBox.confirm("BạN có chắnc chắn lưu lại những nhà cung cấp này không?", {
      title: "Xác nhận",
      actions: [MessageBox.Action.YES, MessageBox.Action.NO],
      emphasizedAction: MessageBox.Action.YES,
      onClose: (action: any) => {
        if (action === MessageBox.Action.YES) {
          const table = this.getModel("DSNCCDaChon");
          const values = table.getProperty("/rows");
          const model = this.getModel("checkSaveNCC");
          const data = values.map((item: DataNCC) => {
            return {
              Mancc: item.Mancc,
              Tenncc: item.Tencc,
              Diemnl: item.Diemnl,
              Danhgia: item.Danhgia,
              Solanmua: item.Solanmua,
              Diachincc: item.Diachincc,
            };
          });

          const path = "/NCCDC_HEADERSet";

          this.oDataModel2.setUseBatch(false);
          if (data.length === 0) {
            MessageBox.error("Bạn chưa chọn nhà cung cấp!");
            return;
          }

          this.oDataModel2.create(
            path,
            {
              Magms: this.Magms,
              Ncc: data,
              Wiid: this.WorkflowId,
            },
            {
              success: (response: any) => {
                MessageBox.success("Lưu nhà cung cấp thành công");

                this.checkButtonSaveNCC = true;
              },
              error: (error: any) => {
                MessageBox.error(error.respomseText.match(/"value":"(.*)"/)[1]);
              },
            }
          );
        }
      },
    });
  }

  /**
   * Xoá một nhà cung cấp khỏi danh sách đã chọn và cập nhật lại danh sách gợi ý
   */
  public onDeleteRow(event: any) {
    const tableModel = this.getModel("DSNCCDaChon");
    const tableSelected = this.getControlById<Table>("DSNCCGoiY");
    const modelNCC = this.getModel("DSNCCKhac");
    const modelNCCGoiY = this.getModel("DSNCCGoiY");
    const dataNCCGoiY = modelNCCGoiY.getProperty("/rows");
    const dataNCC = modelNCC.getProperty("/rows");
    const table = tableModel.getProperty("/rows");
    const dataNCCGY = this.NCCDaChon;
    const seletced = event.getSource().getBindingContext("DSNCCDaChon")?.getProperty("Mancc");

    const tenNCC = event.getSource().getBindingContext("DSNCCDaChon")?.getProperty("Tenncc");
    const NCC = event.getSource().getBindingContext("DSNCCDaChon")?.getObject();
    MessageBox.confirm(`Bạn chắc chắcn muốn xoá NCC${tenNCC}?`, {
      actions: ["Xác nhận", "Huỷ"],
      emphasizedAction: "Xác nhận",
      onClose: function (action: string) {
        if (action === "Xác nhận") {
          const newItemSelected = table.filter((item: DataNCC) => item.Mancc !== seletced);

          const newArr = dataNCCGY.filter((item) => item.Mancc === seletced);
          if (newArr.length > 0) {
            dataNCCGoiY.push(NCC);

            modelNCCGoiY.setProperty("/rows", dataNCCGoiY);
          }
          tableModel.setProperty("/rows", newItemSelected);
          const item = tableSelected.getItems();
          item.forEach((item: any) => {
            const id = item.getBindingContext("DSNCCGoiY").getProperty("Mancc");
            if ([seletced].includes(id)) {
              item.setSelected(false);
            }
          });
        }
      },
    });
  }

  /**
   * Mở dialog chọn NCC khác và đồng bộ trạng thái chọn giữa các bảng
   */
  public async openDialogChonNCCKhac() {
    if (!this.dialogChonNCCKhac) {
      this.dialogChonNCCKhac = await (<Promise<Dialog>>(
        this.loadFragment({ name: `sphinxjsc.com.sp2.view.fragments.ChonNCCKhac` })
      ));
    }

    this.dialogChonNCCKhac.open();
    const modelTableDC = this.getModel("DSNCCDaChon");
    const dataDC = modelTableDC.getProperty("/rows");
    const modelTableNCCKhac = this.getModel("DSNCCKhac");
    const dataTableNCCKhac = modelTableNCCKhac.getProperty("/rows");

    const tableNCCKhac = this.getControlById<Table>("dialogDSNCCGoiY");

    if (tableNCCKhac) {
      const rows = tableNCCKhac.getItems();
      rows.forEach((item) => {
        const context = <DataNCC>item.getBindingContext("DSNCCKhac")?.getObject();

        const itemID = context?.Mancc;

        const isdataNCCKhac = dataTableNCCKhac.some((item: DataNCC) => item.Mancc === itemID);
        const isdataNCCDC = dataDC.some((item: DataNCC) => item.Mancc === itemID);

        if (isdataNCCDC && isdataNCCKhac) {
          item.setSelected(true);
        } else {
          item.setSelected(false);
        }
      });
    }
  }

  /**
   * Tìm kiếm nhà cung cấp theo tên và loại bỏ các NCC đã được chọn
   */
  public onSearchNCC() {
    const tableNCCKhac = this.getControlById<Table>("dialogDSNCCGoiY");
    const model = this.getModel("DSNCCKhac");
    const modelNCCDC = this.getModel("DSNCCDaChon");
    const arrNCCDC = modelNCCDC.getProperty("/rows");
    const path = "/NCC_GOi_YSet";
    const input = this.getControlById<SearchField>("searchNCC");
    const text = input.getValue();
    if (!text) {
      return;
    }

    const filters: Filter[] = [
      new Filter("Magms", FilterOperator.EQ, this.Magms),
      new Filter("Tenncc", FilterOperator.EQ, text),
    ];
    const andfilters: Filter[] = [new Filter({ filters: filters, and: true })];
    this.NCCPromises.push(
      new Promise((resolve, reject) => {
        this.oDataModel2.read(path, {
          filters: andfilters,
          success: (response: ODataResponse<any>) => {
            const arrNCC = response.results;
            const result = arrNCC.filter(
              (item: DataNCC) => !arrNCCDC.some((item1: DataNCC) => item1.Mancc === item.Mancc)
            );
            model.setProperty("/rows", result);
            tableNCCKhac.removeSelections(true);
            resolve(response.results);
          },
          error: (error: Error) => {
            reject(error);
          },
        });
      })
    );
  }

  /**
   * Thêm các NCC được chọn từ dialog vào danh sách NCC đã chọn và cập nhật lại dữ liệu
   */
  public addNewNCC() {
    MessageBox.confirm(`Bạn chắc chắc chọn những nhà cung cấp này không`, {
      title: "Xác nhận",
      actions: [MessageBox.Action.YES, MessageBox.Action.NO],
      emphasizedAction: MessageBox.Action.YES,
      onClose: (action: unknown) => {
        if (action === MessageBox.Action.YES) {
          const table = this.getControlById<Table>("dialogDSNCCGoiY");
          const tableNCCDaChon = this.getModel("DSNCCDaChon");
          const modelNCCKhac = this.getModel("DSNCCKhac");
          const modelNCC = this.getModel("DSNCCGoiY");
          const arrNCC = modelNCC.getProperty("/rows");
          const item = tableNCCDaChon.getProperty("/rows");
          const selectItems = table.getSelectedContexts();
          const values = selectItems.map((item: any) => {
            return item.getObject();
          });
          item.push(...values);
          const result = arrNCC.filter((item: DataNCC) => !values.some((item1) => item1.Mancc === item.Mancc));
          modelNCC.setProperty("/rows", result);
          tableNCCDaChon.setProperty("/rows", item);
          this.onCloseDailogChonNCC();
        }
      },
    });
  }

  /**
   * Đóng dialog chọn NCC khác và reset trạng thái bảng, model và button
   */
  public onCloseDailogChonNCC() {
    const modelNCCKhac = this.getModel("DSNCCKhac");
    const tableNCCKhac = this.getControlById<Table>("dialogDSNCCGoiY");
    const button = this.getControlById<Button>("buttonDailogSaveNCC");
    button.setEnabled(false);
    tableNCCKhac.removeSelections(true);
    this.dialogChonNCCKhac.close();
    modelNCCKhac.setProperty("/rows", []);
    modelNCCKhac.setProperty("/value", "");
  }

  /**
   * Load và đồng bộ dữ liệu ma trận phê duyệt từ OData vào model nội bộ
   */
  private loadApprovalMatrix(sOdataPath: string, filters: any, oGMSModel: JSONModel, sModelPropertyName: string) {
    this.oDataModel.read(sOdataPath, {
      filters: filters,
      success: (oData: any) => {
        var readTOINIT_MT = oData.results;
        var TOINIT_MT = oGMSModel.getProperty(`/APRVMATRIX/${sModelPropertyName}`);

        for (let i = 0; i < TOINIT_MT.length, i < readTOINIT_MT.length; i++) {
          const remoteItem = readTOINIT_MT[i];
          const localItem = TOINIT_MT[i];

          Object.keys(remoteItem).forEach(function (key) {
            if (Object.prototype.hasOwnProperty.call(localItem, key)) {
              localItem[key] = remoteItem[key];
            } else {
              if (key.includes("Sign") && remoteItem[key] && remoteItem[key] !== "") {
                localItem["PreApprovers"].push({
                  key,
                  text: remoteItem[key],
                });
              }
            }
          });
        }
        oGMSModel.setProperty(`/APRVMAXTRIX/${sModelPropertyName}`, TOINIT_MT);
      },
    });
  }

  /**
   * Kiểm tra tổng tỷ trọng hiện tại trong scorecard
   */
  private checkTytrong() {
    const oGMSModel = this.getModel("GoiMS");
    return oGMSModel?.getProperty(`/SCORECARD/totalProportion`) ?? 0;
  }

  /**
   * Đếm số lượng file đính kèm hiện có
   */
  private countAttachedFiles() {
    const oGMSModel = this.getModel("GoiMS");

    const files = oGMSModel?.getProperty("/DAUBAI_LIST");
    if (files && isArray(files)) {
      return files.length;
    }

    return 0;
  }

  /**
   * Mở dialog thêm hoặc chỉnh sửa nhóm tiêu chí và khởi tạo dữ liệu tương ứng
   */
  private _openNhomTCDialog(isNew: boolean = true) {
    const tytrong = this.getControlById<Input>("inputTyTrong");
    if (isNew) {
      const model = this.getModel("nhomTCList");
      const NTC = model.getProperty("/items");

      let newModel;
      if (isArray(NTC) && NTC.length > 0) {
        newModel = {
          Magms: <string>this.Magms,
          Manhomtc: NTC[0].Manhomtc,
          Nhomtc: NTC[0].Nhomtc,
          TiTrongText: null,
          FolderType: NTC[0].NhomTcType,
          Dvdm: "",
          IsEdit: false,
        };
      } else {
        newModel = {
          Magms: <string>this.Magms,
          Manhomtc: null,
          Nhomtc: null,
          TiTrongText: null,
          FolderType: "1",
          Dvdm: "",
          IsEdit: false,
        };
      }
      this.setModel(new JSONModel(newModel), "nhomTC");
      this.toggleButton("selNhomTC", true);

      tytrong?.setFieldGroupIds(["validate"]);
    } else {
      tytrong?.setFieldGroupIds(["validate"]);

      const path = `/ScorecardHeaderSet("Magms='${this.Magms}',Manhomtc='${this.sLastSelectedNTC}',Wiid='${this.WorkflowId}')`;
      this.oDataModel2.read(path, {
        success: (oData: any) => {
          let tytrong: number = parseFloat(oData?.TyTrong);
          let tytrongtxt = oData.TyTrongTxt ?? "";
          if (isNaN(tytrong)) tytrong = 0;

          const model = new JSONModel({
            Manhomtc: oData.Manhomtc,
            Nhomtc: oData.Nhomtc,
            TyTrongTxt: tytrongtxt.length > 0 ? tytrongtxt : tytrong,
            FolderType: oData.FolderType,
            Dvdm: oData.Dvdm,
            IsEdit: true,
          });
          this.setModel(model, "nhomTC");
          this.toggleButton("selNhomTC", true);
        },
      });
    }
    this.oNTCDialog?.open();
  }

  /**
   * Khởi tạo dialog thêm mới nhóm tiêu chí
   */
  protected onAddNhomTc() {
    this.sLastSelectedNTC = null;
    this._openNhomTCDialog();
  }

  /**
   * Mở dialog chỉnh sửa nhóm tiêu chí đã chọn
   */
  protected onEditNhomTC() {
    this._openNhomTCDialog(false);
  }

  /**
   * Xoá nhóm tiêu chí đã chọn và cập nhật lại scorecard
   */
  protected onDeleteNhomTC() {
    const path = `/ScorecardHeaderSet(Magms='${this.Magms}',Manhomtc='${this.sLastSelectedNTC}',Wiid='${this.WorkflowId}')`;
    this.oDataModel2.remove(path, {
      success: (oData: any) => {
        this.loadNhomTC(<string>this.Magms);
        const msg = <string>this.getBundleText("ntcDeleted", []);
        this.clearScoreCardSelect();
        this.table.collapseAll();

        MessageBox.success(msg);
      },
      error: (error: any) => {
        MessageBox.error(error.responseText.math(/"value":"(.*?)"/)[1]);
      },
    });
  }

  /**
   * Xoá trạng thái chọn nhóm tiêu chí và reset các nút chức năng
   */
  private clearScoreCardSelect() {
    const selectedIndices = this.table.getSelectedIndices();
    selectedIndices.forEach((iSelectedIndex) => {
      this.table.removeSelectionInterval(iSelectedIndex, iSelectedIndex);
    });
    this.sLastSelectedNTC = null;
    this.sIsFinancial = "";
    this.toggleButton("btnEditNhomTC", false);
    this.toggleButton("btnDeleteNhomTC", false);
    this.toggleButton("fileUploader", false);
  }

  /**
   * Điều chỉnh độ dài input tỷ trọng theo giá trị nhập
   */
  private changInput(event: Input$LiveChangeEvent) {
    const value = event.getParameter("value");
    const input = event.getSource();

    if (value?.startsWith("0.")) {
      input.setMaxLength(6);
    } else {
      input.setMaxLength(5);
    }
  }

  /**
   * Lưu thông tin nhóm tiêu chí (tạo mới hoặc cập nhật)
   */
  protected onSaveNTC(event: Event) {
    const dialog = this.getControlById<Dialog>("dlgCreateNTC");

    const bValidateError = this.validateForm(dialog);

    if (bValidateError) {
      return;
    }

    const oData = this.getModel("nhomTC")?.getData();

    const tytrong = <string>oData?.TyTrongTxt;

    let parsedTyTrong = parseFloat(tytrong);

    if (isNaN(parsedTyTrong)) {
      oData.TyTrongTxt = tytrong;
    } else {
      if (parsedTyTrong > 1) {
        if (parsedTyTrong.toString().includes(".")) {
          parsedTyTrong = parsedTyTrong / 100;
          oData.TyTrong = parsedTyTrong.toFixed(4);
        } else {
          oData.TyTrong = "0." + parsedTyTrong;
        }
      } else {
        oData.TyTrong = parsedTyTrong.toString();
      }

      delete oData.TyTrongTxt;
    }
    oData.Wiid = this.WorkflowId;
    this.oDataModel2.setUseBatch(false);

    if (this.sLastSelectedNTC == null) {
      const creatPath = "/ScorecardHeaderSet";

      delete oData.IsEdit;
      delete oData.TiTrongText;
      this.oDataModel2.create(creatPath, oData, {
        success: (response: any) => {
          this.loadNhomTC(<string>this.Magms);
          const msg = <string>this.getBundleText("ntcCreated", []);
          this.clearScoreCardSelect();
          MessageBox.success(msg);
          dialog?.close();
          this.table.collapseAll();
        },
        error: (error: any) => {
          dialog?.close();
          MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
        },
      });
    } else {
      const sUpdatePath = `/ScorecardHeaderSet(Magms='${this.Magms}',Manhomtc='${this.sLastSelectedNTC}',Wiid='${this.WorkflowId}'`;

      delete oData.IsEdit;
      this.oDataModel2.update(sUpdatePath, oData, {
        success: () => {
          this.loadNhomTC(<string>this.Magms);
          const msg = <string>this.getBundleText("ntcUpdated", []);
          this.clearScoreCardSelect();
          this.table.collapseAll();

          MessageBox.success(msg);
          dialog?.close();
        },

        error: (error: any) => {
          dialog?.close();
          MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
        },
      });
    }
  }

  /**
   * Đóng dialog nhóm tiêu chí
   */
  protected onCloseNTCDialog() {
    this.oNTCDialog?.close();
  }

  /**
   * Xử lý chọn file import và mở dialog upload
   */
  protected onImport(event: FileUploader$ChangeEvent) {
    const files = event.getParameter("files") as File[];
    if (files && files.length > 0) {
      const file = files[0];
      this._import(file);

      this.oUploadDialog?.open();
    }
  }

  /**
   * Đọc file Excel, parse dữ liệu scorecard và chuẩn bị preview upload
   */
  private _import(file: File) {
    if (file && window.FileReader) {
      const reader = new FileReader();
      reader.onload = (event: ProgressEvent<FileReader>) => {
        const data = event.target?.result as ArrayBuffer;
        const workbook = XLSX.read(data, { type: "buffer" });

        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        const excelData: any[][] = XLSX.utils.sheet_to_json(sheet, {
          header: 1,
        });

        let idxTytrong: number | null = null;

        if (excelData.length > 0) {
          const filtetedData = excelData.filter((row) =>
            row.some((cell) => cell !== undefined && cell !== null && cell !== "")
          );

          const headers = filtetedData[1]?.map((value, index) => {
            let tempStr = value.replace(/[\r\n\t]/g, "");
            tempStr = removeVietnameseTones(tempStr);
            tempStr = tempStr.trim().toLocaleUpperCase();
            tempStr = removeConsecutiveBlanks(tempStr);

            if (tempStr === "TY TRONG") {
              idxTytrong = index;
            }
            return value;
          });

          let items: any[][] = filtetedData.slice(2);

          let totalTytrong: number = 0;
          let totalRows = 0;
          // If you need to process items, do it here, otherwise remove this block
          items = items.map((item: any[]) => {
            totalRows = totalRows + 1;

            if (idxTytrong !== null && idxTytrong < item.length) {
              const sTytrong = item[idxTytrong];

              if (sTytrong) {
                const tytrong = <number>numeral(sTytrong).value();

                totalTytrong += tytrong;
              }
            }
            return item;
          });

          totalTytrong = roundToTwoDecimals(totalTytrong.toFixed(0));

          const oModel = new JSONModel();
          oModel.setData({ headers: headers, items: items });

          const oTable = this.getControlById<Table>("tableScore");
          this.setModel(oModel, "excelModel");
          this._createTableColumns(headers);
          let uploadable = totalTytrong == 0 || totalTytrong == 1;

          this.showButton("btnClear", true);
          this.showButton("fileUploader2", false);
          this.showButton("btnUpload", true);
          this.showButton("msgTotalTytrong", !uploadable);
          this.toggleButton("btnUpload", uploadable);
        }
      };

      reader.onerror = (ex: ProgressEvent<FileReader>) => {
        const err = this.getBundleText("readExcelError", []) as string;
        MessageBox.error(err);
      };
      reader.readAsArrayBuffer(file);
    }
  }

  /**
   * Tạo động các cột và bind dữ liệu cho bảng preview scorecard
   */
  private _createTableColumns(headers: string[]) {
    const table = this.getControlById<Table>("tableScore");

    if (!table) return;
    table?.removeAllColumns();

    headers.forEach((header: string, index: number) => {
      const column = new Column({
        header: new Label({ text: header, wrapping: true }).addStyleClass("sapMTableTH"),
      });

      switch (index) {
        case 0:
          column.setWidth("3rem");
          break;
        case 1:
        case 2:
        case 3:
        case 5:
        case 6:
          column.setWidth("10rem");
          break;
      }
      table?.addColumn(column);
    });

    const template = new ColumnListItem({
      cells: headers.map((header, index): Control => {
        return new Label({ text: `{excelModel>${index}}`, wrapping: true });
      }),
    });

    table.bindItems({
      path: "excelModel>/items",
      template: template,
    });
  }

  /**
   * Đóng dialog upload và reset trạng thái scorecard
   */
  private onCloseUploadDialog() {
    this.showButton("btnAddNhomTC", this.isXDDB);

    this.clearScoreCardSelect();
    this.oUploadDialog?.open();
  }

  /**
   * Xoá dữ liệu Excel đã import và reset bảng preview
   */
  private onClear() {
    const table = this.getControlById<Table>("tableScore");
    table.removeAllColumns();
    this.setModel(new JSONModel({}), "excelModel");
    this.showButton("fileUploader2", true);
  }

  /**
   * Upload dữ liệu scorecard từ Excel lên backend
   */
  private onUpload() {
    const oData = this.getModel("excelModel")?.getData();
    let ToScorecard_DT: ScoreDetailType[] = [];
    let sHeader = "";

    oData?.items.forEach((item: any) => {
      if (numRegex.test(item[0])) {
        sHeader = `${item[0]}.${item[1]}`;
      } else {
        const newItem = {
          Magms: <string>this.Magms,
          Manhomtc: `${this.sLastSelectedNTC}`,
          Matieuchi: `${item[0]}`,
          TieuchiH: sHeader,
          Tieuchi: <string>item[1],
          Ycchitiet1: item[2],
          Ycchitiet2: item[3],
          Yctoithieu: item[4],
          Cancuchamdiem: item[5],
          Cosochamdiem: item[6],
          Tytrong: item[7] ? `${item[7]}` : "",
          Nguoicham: item[8],
          Ghichu: item[9],
        } as ScoreDetailType;

        ToScorecard_DT.push(newItem);
      }
    });

    const path = "/UploadScorecardSet";
    const SCORECARD = {
      Magms: this.Magms,
      Manhomtc: this.sLastSelectedNTC,
      ToScorecard_DT: ToScorecard_DT,
      Wiid: this.WorkflowId,
    };

    this.oDataModel2.create(path, SCORECARD, {
      success: () => {
        const msg = <string>this.getBundleText("scoreCardUploaded", []);
        MessageBox.success(msg);

        this.loadNhomTC(<string>this.Magms);
        this.table.collapseAll();
        this.onCloseUploadDialog();
      },
      error: (error: any) => {
        this.onCloseUploadDialog();

        MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
      },
    });
  }

  /**
   * Hiển thị popup nhập ý kiến phê duyệt theo hành động workflow
   */
  public popUpPheDuyet(btn: string, index: number, dialog: Dialog) {
    const path = "/PROCESS_EXECUTESet";
    const model = this.getModel("trangThaiPheDuyet");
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
              id: this.createId("YKien"),
              placeholder: "Nhập ý kiến",
              liveChange: this.onChangeValue.bind(this),
              width: "100%",
              height: "150px",
            }),
          ],
        }),
        beginButton: new Button({
          text: "Gửi",
          type: "Emphasized",
          press: () => {
            const value = this.getModel("trangThaiPheDuyet").getProperty("/value");
            const input = this.getControlById<TextArea>("YKien");
            if (!value && (btn === "N" || btn === "R" || btn === "B")) {
              input.setValueState("Error");
              input.setValueStateText("vui lòng nhập ý kiến");
              return;
            }
            const newValue = value.replace(/[<>/"']/g, "");

            this.oDataModel2.create(
              path,
              {
                Magms: this.Magms,
                Mancv: "1",
                Wi_ID: this.WorkflowId,
                Action: btn,
                Comment: newValue,
              },
              {
                success: (response: any) => {
                  this.isXDDB = false;
                  if (response.Status === "S") {
                    model.setProperty(`/levels/${index}/Aciton`, false);
                    MessageBox.success("Gửi thành coong");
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
            const input = this.getControlById<TextArea>("YKien");
            dialog.close();
            input.destroy();
          },
        }),
      });
    }

    dialog.open();
  }

  /**
   * Validate nội dung ý kiến khi người dùng nhập
   */
  public onChangeValue(event: InputBase$ChangeEvent) {
    const model = this.getModel("trnagThaiPheDuyet");
    const input = this.getControlById<TextArea>("YKien");
    const value = event.getSource().getValue();
    if (!value) {
      input.setValueState("Error");
      input.setValueStateText("vui lòng nhập ý kiến");
    } else {
      input.setValueState("None");
    }
    model.setProperty("/value", value);
  }

  /**
   * Format lại chỉ số index hiển thị (hiện chưa sử dụng)
   */
  public formatIndex(value: any, context: any) {
    return "";
  }

  /**
   * 
   */
  public getAppovalHistory(text: string) {
    if (text === "Đồng ý") {
      return "sap-icon://information";
    }
    if (text === "Phê duyệt") {
      return "sap-icon://information";
    }
    if (text === "Không đồng ý") {
      return "sap-icon://error";
    }
    if (text === "Từ chối") {
      return "sap-icon://error";
    }
  }

  /**
   * Trả về icon tương ứng cho lịch sử phê duyệt
   */
  public getSatusAppovalHistory(text: string) {
    if (text === "Đồng ý") {
      return "Information";
    }
    if (text === "Phê duyệt") {
      return "Information";
    }
    if (text === "Không đồng ý") {
      return "Error";
    }
    if (text === "Từ chối") {
      return "Error";
    }
  }

  /**
   * Trả về trạng thái (ValueState) cho lịch sử phê duyệt
   */
  public setTypeButtonPheDuyet(text: string) {
    if (text === "01" || text === "04") {
      return "Emphasized";
    }
    return "Accept";
  }

  /**
   * Xác định hiển thị nút phê duyệt theo trạng thái
   */
  public setVisibleButtonPheDuyet(text: string) {
    if (text === "01" || text === "04") {
      return false;
    }
    return true;
  }

  /**
   * Disable checkbox chọn dòng đối với các dòng không phải nhóm tiêu chí
   */
  private onSocreCardRowsUpdated(event: Table$RowsUpdatedEvent) {
    const rows = this.table.getRows();

    rows.forEach((row: any, index: number) => {
      const rowId = row.getId();
      const checkBoxId = rowId.replace("rows-row", "rowsel");
      const $checkbox = jQuery("#" + checkBoxId);
      const context = row.getBindingContext("GoiMS");

      const rowData = context?.getObject();

      if (rowData?.hasOwnProperty("FolderType")) {
        $checkbox.removeClass("sapMBtnDisabled");
        $checkbox.off("click");
      } else {
        $checkbox.addClass("sapMBtnDisabled");
        $checkbox.off("click").on("click", (e: JQuery.ClickEvent) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          return false;
        });
      }
    });
  }

  /**
   * Xử lý chọn dòng scorecard và bật/tắt các nút chức năng liên quan
   */
  private onScoreCardSelectChange(event: Table$RowSelectionChangeEvent) {
    const rowIndex = <number>event.getParameter("rowIndex");
    const rowContext = event.getParameter("rowContext");
    const rowData = <ScoreDetailType>rowContext?.getObject();
    const table = event.getSource();

    const selectedIndices = table.getSelectedIndices();
    let canEdit = false;
    let isDefault = false;
    let maNTC = null;
    let isFinance = "";

    if (selectedIndices.includes(rowIndex)) {
      selectedIndices.forEach((selectedIndex) => {
        if (selectedIndex !== rowIndex) {
          table.removeSelectionInterval(selectedIndex, selectedIndex);
        }
      });
      canEdit = Object.prototype.hasOwnProperty.call(rowData, "FolderType");

      isDefault = rowData.Manhomtc == "01";
      if (canEdit) {
        maNTC = rowData.Manhomtc;
        isFinance = <string>rowData.FolderType;
      }
    } else {
      canEdit = false;
    }

    this.sLastSelectedNTC = maNTC;
    this.sIsFinancial = isFinance;

    if (this.WorkflowId) {
      this.toggleButton("btnAddNhomTC", !canEdit && this.isXDDB);
    }

    this.toggleButton("btnEditNhomTC", canEdit && this.isXDDB);
    this.toggleButton("btnDeleteNhomTC", canEdit && !isDefault && this.isXDDB);
    this.toggleButton("fileUploader", canEdit && !isDefault && this.isXDDB);
  }

  /**
   * Mở dialog gửi báo giá cho nhà cung cấp
   */
  private async dialogGuiBaoGiaNCC() {
    const path = "/PROCESS_EXECUTESet";
    const model = this.getModel("trangThaiPheDuyet");
    if (!this.dialogGuiNCC) {
      this.dialogGuiNCC = await (<Promise<Dialog>>this.loadFragment({
        name: `sphinxjsc.com.sp2.view.fragments.GuiBaoGiaNCC`,
      }));
    }
    this.dialogGuiNCC.open();
  }

  /**
   * Validate dữ liệu bắt buộc trong dialog gửi báo giá NCC
   */
  public validateGBGNCC() {
    const view = this.getView();
    let isValid = true;
    const inputs = view
      ?.findElements(true)
      .filter(
        (control: any) =>
          typeof control.getFieldGroupIds === "function" && control.getFieldGroupIds()?.includes("fieldGroupIdsGBGNCC")
      );
    inputs?.forEach((input: any) => {
      const value = input.getValue() || "";
      const fieldGroupIds = input.getFieldGroupIds();
      if (!value.trim()) {
        input.setValueState("Error");
        input.setValueStateText("");
        isValid = false;
      } else {
        input.setValueState("None");
      }
    });
    return isValid;
  }

  /**
   * Gửi yêu cầu báo giá tới danh sách nhà cung cấp đã chọn
   */
  public guiBaoGiaNCC() {
    if (!this.validateGBGNCC()) {
      MessageBox.error("Vui lòng nhập đủ thông tin");
      return;
    }

    const modelGuiNCC = this.getModel("GuiNCC");
    const value = modelGuiNCC.getProperty("/value");
    const ValueDate = modelGuiNCC.getProperty("/date");
    const startDate = this.getControlById<DateTimePicker>("BDBaoGia");
    const endDate = this.getControlById<DateTimePicker>("KTBaoGia");
    const valueStartDate = startDate.getValue().split("T")[0];
    const valueStartTime = startDate.getValue().split("T")[1];
    const valueEndDate = endDate.getValue().split("T")[0];
    const valueEndTime = endDate.getValue().split("T")[1];

    const table = this.getModel("DSNCCDaChon");
    const values = table.getProperty("/rows");
    const model = this.getModel("trangThaiPheDuyet");
    const data = values.map((item: DataNCC) => {
      return {
        Mancc: item.Mancc,
        Tenncc: item.Tencc,
        Diemnl: item.Diemnl,
        Danhgia: item.Danhgia,
        Solanmua: item.Solanmua,
        Diachincc: item.Diachincc,
      };
    });

    const path = "/GuiNCCSet";
    this.oDataModel2.create(
      path,
      {
        Magms: this.Magms,
        Manhomcv: "1",
        WiID: this.WorkflowId,
        Action: "Y",
        StartDate: valueStartDate,
        EndDate: valueEndDate,
        Text: value,
        NCCShortList: data,
        StartTime: valueStartTime,
        EndTime: valueEndTime,
      },
      {
        success: () => {
          model.setProperty(`/levels/3/Action`, false);
          MessageBox.success("Gửi nhà cung cấp thành công");
        },
        error: (error: any) => {
          MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
        },
      }
    );

    this.onCloseDialogGuiBaoGiaNCC();
  }

  /**
   * Đóng dialog gửi báo giá nhà cung cấp
   */
  public onCloseDialogGuiBaoGiaNCC() {
    this.dialogGuiNCC.close();
  }

  /**
   * Reset trạng thái lỗi khi thay đổi ngày
   */
  public onChangeDate(event: DatePicker$ChangeEvent) {
    const datePicker = event.getSource();
    datePicker.setValueState(ValueState.None);
    datePicker.setValueStateText("");
  }

  /**
   * Cập nhật nội dung rich text editor vào model
   */
  public onChangeValueRichTextEditor(event: RichTextEditor$ChangeEvent) {
    const model = this.getModel("GuiNCC");
    const value = event.getSource().getValue();

    model.setProperty("/value", value);
  }

  /**
   * Clear trạng thái lỗi khi người dùng nhập nội dung textarea
   */
  public liveChangeArea(event: any) {
    const value = this.getControlById<TextArea>("textEditorGuiNCC");
    const value1 = value.getValue();
    if (value1) {
      value.setValueState("None");
    }
  }

  /**
   * Trả về text hiển thị cho nút hành động theo trạng thái workflow
   */
  public setTextButton(text: string) {
    if (text === "01") {
      return "Gửi";
    } else if (text === "02") {
      return "Đồng ý";
    } else if (text === "03") {
      return "Phê Duyệt";
    } else {
      return "Gửi nhà cung cấp";
    }
  }

  /**
   * Xử lý submit các hành động phê duyệt / từ chối / gửi NCC
   */
  public onSubmitStatus(event: Button$PressEvent) {
    const control = event.getSource();
    const btn = control.data("buttonData");
    switch (btn) {
      case "approve01":
        {
          const model = this.getModel("checkSaveNCC");
          const check = model.getProperty("/check")?.Done ?? "false";
          const modelTable = this.getModel("DSNCCDaChon");
          const length = modelTable.getProperty("/rows")?.length ?? 0;

          const tytrong = this.checkTytrong();

          const filesNum = this.countAttachedFiles();
          if (tytrong < 1 || tytrong > 1) {
            MessageBox.error("Tổng tỷ trọng ScoreCard phải bằng 100%");
            return;
          }

          if (filesNum == 0) {
            MessageBox.error("Vui lòng upload đầu bài mua sắm trước khi gửi");
            return;
          }

          if (this.checkButtonSaveNCC === false) {
            MessageBox.error("Vui lòng thực hiện xây dựng đầu bài trước khi gửi!");

            return;
          }
          if (length === 0) {
            MessageBox.error("Vui lòng thực hiện xây dựng đầu trước khi gửi");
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
      case "approve04":
        this.dialogGuiBaoGiaNCC();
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
   * Đồng bộ trạng thái chọn NCC giữa danh sách gợi ý và danh sách đã chọn
   */
  private checkNCCDC() {
    Promise.all(this.NCCPromises)
      .then(() => {
        const controlTableDaChon = this.getModel("DSNCCDaChon");
        const tableGoiY = <Table>this.getControlById("DSNCCGoiY");
        const controlTableGoiY = this.getModel("DSNCCGoiY");
        const rows = tableGoiY.getItems();
        const dataNCCGoiY = controlTableGoiY.getProperty("/rows");
        const dataNCCDC = controlTableDaChon.getProperty("/rows");

        rows.forEach((item) => {
          const context = <DataNCC>item.getBindingContext("DSNCCGoiY")?.getObject();

          const itemID = context?.Mancc;
          const isdataNCCGoiY = dataNCCGoiY.some((selected: DataNCC) => selected.Mancc === itemID);

          const isdataNCCDC = dataNCCDC.some((selected: DataNCC) => selected.Mancc === itemID);

          if (isdataNCCDC && isdataNCCDC) {
            item.setSelected(true);
          } else {
            item.setSelected(false);
          }
        });
      })
      .catch((error) => {
        console.error(error);
      });
  }

  /**
   * Cập nhật visibleRowCount khi expand / collapse tree scorecard
   */
  public onToggleOpenState(event: any) {
    const expanded = event.getParameter("expanded") as boolean;
    const rowIndex = event.getParameter("rowIndex") as number;
    const table = event.getSource();

    const childCount = this.getChildCount(table, rowIndex);

    if (expanded) {
      this.visibleRowCounts += childCount;
    } else {
      this.visibleRowCounts -= childCount;
    }

    this.table.setProperty("visibleRowCount", this.visibleRowCounts);
  }

  /**
   * Trả về text hiển thị theo loại nhóm tiêu chí (tài chính / phi tài chính)
   */
  public getFolderTypeText(value: any) {
    const evalVal: string = <string>value;

    switch (evalVal) {
      case "1":
        return "Phi tài chính";
      case "2":
        return "Tài chisnh";
    }

    return "Không xác định";
  }

  /**
   * Xử lý thay đổi nhóm tiêu chí và cập nhật model nhomTC
   */
  public onNhomTCChange(event: any) {
    const selectedItem = event.getParameter("selectedItem");
    const bindingContext = selectedItem?.getBindingContext("nhomTCList");
    const key = bindingContext?.getProperty("Manhomtc");
    const text = bindingContext?.getProperty("Nhomtc");
    const type = bindingContext?.getProperty("NhomtcType");

    const model = this.getModel("nhomTC");
    model.setProperty("/Manhomtc", key);
    model.setProperty("/Nhomtc", text);
    model.setProperty("/FolderType", type);
  }

  /**
   * Tải file tờ trình theo Magms và WorkflowId
   */
  private downloadToTring() {
    const WiId = this.WorkflowId ?? "00000000000";
    const path = `/sap/odata/sap/ZODATA_MSTT_SP5_SRV/ToTrinhSet(Filename='${this.Magms}',WiId='${WiId}')/$value`;
    this.downloadFile(path);
  }

  /**
   * Lưu nội dung tờ trình xây dựng đầu bài mua sắm
   */
  public saveToTrinh() {
    const path = "/XayDungTTXDDBSet";
    const model = this.getModel("toTrinh");
    const value = model.getProperty("/rows/2/content");
    const CCRFI = (<TextArea>this.getControlById("RIF")).getValue();
    const CCKhac = (<TextArea>this.getControlById("canCuKhac")).getValue();

    this.oDataModel5.setUseBatch(false);
    this.oDataModel5.create(
      path,
      {
        Magms: this.Magms,
        BuocBa: value,
        CCRFI: CCRFI,
        CCKhac: CCKhac,
        WiId: this.WorkflowId ?? "00000000000",
      },
      {
        success: (response: any, jqXHR: any) => {
          if (response.Magms === "") {
            MessageBox.error("Lưu thất bại!");
          } else {
            MessageBox.success("Lưu thất công!");
          }
        },
        error: (error: any) => {
          MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
        },
      }
    );
  }

  /**
   * Collapse toàn bộ tree scorecard và reset số dòng hiển thị
   */
  private onCollapseAll() {
    this.table.collapseAll();
    this.table.setProperty("visibleRowCount", this.rowIndexCollapse);
    this.visibleRowCounts = this.rowIndexCollapse;
  }

  /**
   * Expand toàn bộ tree scorecard và tính lại số dòng hiển thị
   */
  private onExpandAll() {
    this.table.expandToLevel(1998);
    this.visibleRowCounts = this.navScoreCard + this.rowIndexCollapse + this.navItemScoreCard;
    this.table.setProperty("visibleRowCount", this.rowIndexCollapse);
  }

  /**
   * Format số lượng bằng cách loại bỏ phần thập phân .000
   */
  private formatquantity(quantity: string) {
    if (!quantity) {
      return;
    }

    const result = quantity.replace(/\.000$/, "");

    return result;
  }

  /**
   * Trả về icon theo trạng thái xử lý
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
   * Trả về trạng thái ValueState theo mã trạng thái
   */
  public getStatus1(status: string) {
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

}
