import type Dialog from "sap/m/Dialog";
import type Label from "sap/m/Label";
import type MessageStrip from "sap/m/MessageStrip";
import Token from "sap/m/Token";
import type FilterBar from "sap/ui/comp/filterbar/FilterBar";
import type SmartVariantManagement from "sap/ui/comp/smartvariants/SmartVariantManagement";
import Fragment from "sap/ui/core/Fragment";
import type View from "sap/ui/core/mvc/View";
import type TreeTable from "sap/ui/table/TreeTable";
import type Component from "../Component";
import type ResourceBundle from "sap/base/i18n/ResourceBundle";
import Base, { fileServiceUrl } from "./Base.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import type { ApprovalLineType, GMSBodyType, GMSHdrType, PRItem } from "../types/pages/main";
import { createAprvMatrix, createAprvMatrixModel } from "../model/models";
import Filter from "sap/ui/model/Filter";
import type Table from "sap/m/Table";
import MultiInput from "sap/m/MultiInput";
import type ColumnListItem from "sap/m/ColumnListItem";
import type { FilterPayload } from "../types/filter";
import type FilterGroupItem from "sap/ui/comp/filterbar/FilterGroupItem";
import type MultiComboBox from "sap/m/MultiComboBox";
import Input from "sap/m/Input";
import type TextArea from "sap/m/TextArea";
import type ComboBox from "sap/m/ComboBox";
import type Select from "sap/m/Select";
import type DatePicker from "sap/m/DatePicker";
import type { FilterBar$FilterChangeEventParameters } from "sap/ui/comp/filterbar/FilterBar";
import type { ODataResponse } from "../types/odata";
import FilterOperator from "sap/ui/model/FilterOperator";
import { formatSAPDate, setProperty } from "../utils/shared";
import groupBy from "lodash.groupby";
import type IconTabBar from "sap/m/IconTabBar";
import type Button from "sap/m/Button";
import MessageBox from "sap/m/MessageBox";
import type SearchField from "sap/m/SearchField";
import type { UploadSet$BeforeItemAddedEvent, UploadSet$BeforeItemRemovedEvent } from "sap/m/upload/UploadSet";
import type UploadSetItem from "sap/m/upload/UploadSetItem";
import type UploadSet from "sap/m/upload/UploadSet";
import type { Table$RowSelectionChangeEvent, Table$RowsUpdatedEvent } from "sap/ui/table/Table";
import type { IconTabBar$SelectEvent } from "sap/m/IconTabBar";
import type IconTabFilter from "sap/m/IconTabFilter";
import type Link from "sap/m/Link";
import type Event from "sap/ui/base/Event";
import dayjs from "dayjs";
import type Control from "sap/ui/core/Control";
import type { Select$ChangeEvent } from "sap/m/Select";
import type { SearchField$ChangeEvent } from "sap/m/SearchField";
import type { ComboBox$SelectionChangeEvent } from "sap/m/ComboBox";
import type { Input$ChangeEvent } from "sap/ui/webc/main/Input";
import type TableRow from "sap/ui/webc/main/TableRow";

/**
 * @namespace com.sphinxjsc.sp1.controller
 */
export default class Main extends Base {
  // #region khai báo các biến
  private view: View;
  private table: TreeTable;
  private _oFragment: Fragment;
  private expandedLabel: Label;
  private snappedLabel: Label;
  private svm: SmartVariantManagement;
  private filterBar: FilterBar;

  private DialogPurchase: Dialog;
  private selectDialog: Dialog;
  private selectDialog2: Dialog;
  private selectDialog3: Dialog;
  private curenInput: string = "";
  private selectField: string | null = null;
  private selectMatkl: string = "";

  private isNewGMS: boolean = false;
  private selectedTabIndex = 0;

  private tokenizer: (args: any) => Token;
  private _tabCount: number = 4;

  private bLastInvalidUser: boolean = false;
  private gsmMsgStrip: MessageStrip;
  private errMsgStrip: MessageStrip;

  private eventTrigger = false;

  private checkTap = false;
  private tap: string = "";
  private checkSearchGMS = true;

  private aRequiredFields: string[] = [];
  private aFilledFields: { [key: string]: boolean } = {};
  private Substatus: string | null = null;
  // #endregion

  public override onInit(): void {
    this.tokenizer = (args: any) => {
      const text = args.text;
      return new Token({ key: text, text: text });
    };

    this.isAsyncInit();

    this.view = <View>this.getView();
    this.component = <Component>this.getOwnerComponent();
    this.table = this.getControlById("prTable");
    const filterBar = this.getControlById<FilterBar>("filterBar");

    filterBar.addEventDelegate({
      onkeydown: (event: any) => {
        if (event.key === "Enter") {
          this.onSearch();
        }
      },
    });

    this.setModel(
      new JSONModel({
        htms: [],
        hscg: [],
        ptms: [],
        scope: [
          { key: "", text: "" },
          { key: "1", text: "Không dự án" },
          { key: "2", text: "Dự án" },
        ],
      }),
      "Selections"
    );

    this.setModel(new JSONModel({ check: false }), "checkEnable");

    this.setModel(
      new JSONModel({
        check: false,
      }),
      "checkButtonNext"
    );

    this.setModel(new JSONModel({ check: false }), "checkVisibleTap");

    this.setModel(
      new JSONModel({
        status: [
          { key: "0", saved: false },
          { key: "1", saved: false },
          { key: "2", saved: false },
          { key: "3", saved: false },
        ],
      }),
      "buttonNextStatus"
    );

    this.setModel(
      new JSONModel({
        data: { tenhh: "", gia: "", soluong: "", errortenhh: false, errorgia: false, errorsoluong: false },
      }),
      "tong"
    );

    const oSelections = this.getModel("Selections");
    const path: string = "/SHHtmsSet";

    console.log(this.oDataModel)

    this.oDataModel.setUseBatch(false);
    this.oDataModel.read(path, {
      success: (oData: any, response: any) => {
        const aHTMS = [{ Id: null, Name: "" }];
        const aHSCG = [{ Id: null, Name: "" }];
        const aPTMS = [{ Id: null, Name: "" }];

        this.HTMS = oData.results.map((item: any) => {
          const Loaiht = item.Loaiht;
          switch (Loaiht) {
            case "HTMS":
              aHTMS.push(item);
              break;

            case "HSCG":
              aHSCG.push(item);
              break;

            case "PTMS":
              aPTMS.push(item);
              break;
          }

          delete item.__metadata;
          return item;
        });

        oSelections.setProperty("/htms", aHTMS);
        oSelections.setProperty("/hscg", aHSCG);
        oSelections.setProperty("/ptms", aPTMS);
      },
    });

    this.createIntialGMSModel();

    this.setModel(new JSONModel({ selectedIndex: [] }), "PRItems");

    this.setModel(
      new JSONModel({
        rows: [
          {
            id: 0,
            tenHangHoa: "",
            materiaGroup: [],
            nhomVatLieu: [],
            purcharsingGroup: [],
            soLuong: "",
            DonVitinh: "",
            Txz01: "",
            gia: "",
            nhh: "",
            pcr: "",
            dvt: "",
            Ekgrp: "",
            MeinsListSet: [],
            Meins: "",
            MatklList: [],
            Matkl: "",
            Wgbez: "",
            MateriaSet: [],
            TenHangHoa: "",
            setMaterialSet: [],
            Mseht: [],
            MatklListSetTest: [],
            EkgrpListSet: [],
            vl_thh: "None",
            vl_xl: "None",
            vl_gia: "None",
            tengms: "None",
            vl_nhh: "None",
            vl_pcr: "None",
            vl_dvt: "None",
            thanhtien: "",
          },
        ],
      }),
      "PR"
    );

    this.setModel(new JSONModel({ Wgbez: "" }), "text");
    this.setModel(new JSONModel({ items: [] }), "tableItemSelect");
    this.setModel(new JSONModel({ rows: [] }), "matkl");
    this.setModel(new JSONModel({ rows: [] }), "Meins");
    this.setModel(new JSONModel({ rows: [] }), "Matkl");

    this.loadData([]);

    this.getMeinsListSet();

    this.expandedLabel = this.getControlById<Label>("expandedLabel");
    this.snappedLabel = this.getControlById<Label>("snappedLabel");

    this.filterBar = this.getControlById("filterBar");
    this.setFilterbarTokenizer();
    this.filterBar.registerFetchData(this.fetchData);
    this.filterBar.registerApplyData(this.applyData);
    this.filterBar.registerGetFiltersWithValues(this.getFiltersWithValues);

  }

  public async isAsyncInit() {
    this.resourceBundle = <ResourceBundle>await this.getResourceBundle();

    await this.dataLoaded;
  }

  private createIntialGMSModel() {
    var GMSHdr: GMSHdrType = {
      saveable: false,
      submitable: false,
      Tengms: "",
      Magms: "",
      Htms: null,
      Hscg: null,
      Ptms: null,
      PrQuantity: "",
      StartDate: "",
      Status: "",
      Substatus: "",
      Note: "",
      PhamviGms: "",
    };

    const oGMS: GMSBodyType = {
      HEADER: GMSHdr,
      TIMELINEB1: {
        TL_StartDate1: "",
        TL_EndDate1: "",
        TL_StartDate2: "",
        TL_EndDate2: "",
        TL_StartDate3: "",
        TL_EndDate3: "",
      },
      TIMELINE: {
        TL_StartDate1: "",
        TL_EndDate1: "",
        TL_StartDate2: "",
        TL_EndDate2: "",
        TL_StartDate3: "",
        TL_EndDate3: "",
        TL_StartDate4: "",
        TL_EndDate4: "",
        TL_StartDate5: "",
        TL_EndDate5: "",
        TL_StartDate6: "",
        TL_EndDate6: "",
        TL_StartDate7: "",
        TL_EndDate7: "",
        TL_StartDate8: "",
        TL_EndDate8: "",
        TL_StartDate9: "",
        TL_EndDate9: "",
        TL_StartDate10: "",
        TL_EndDate10: "",
        TL_StartDate11: "",
        TL_EndDate11: "",
        TL_StartDate12: "",
        TL_EndDate12: "",
        TL_StartDate13: "",
        TL_EndDate13: "",
        TL_StartDate14: "",
        TL_EndDate14: "",
        TL_StartDate15: "",
        TL_EndDate15: "",
        TL_StartDate16: "",
        TL_EndDate16: "",
        TL_StartDate17: "",
        TL_EndDate17: "",
        TL_StartDate18: "",
        TL_EndDate18: "",
        TL_StartDate19: "",
        TL_EndDate19: "",
        TL_StartDate20: "",
        TL_EndDate20: "",
        TL_StartDate21: "",
        TL_EndDate21: "",
      },
      ATTACHMENTS: [],
      APRVMATRIX: createAprvMatrixModel(),
    };

    this.setModel(new JSONModel(oGMS), "GoiMS");

    if (oGMS.APRVMATRIX) {
      if (oGMS.APRVMATRIX.TOINIT_MT[0].bFieldsFilled) {
        this.aFilledFields = oGMS.APRVMATRIX.TOINIT_MT[0].bFieldsFilled;
        this.aRequiredFields = Object.keys(this.aFilledFields);
      }
    }
    this.Substatus = null;
  }

  /**
   * Load dữ liệu theo bộ lọc và gán vào model PRList
   */
  private async loadData(filters: Filter[]) {
    var json = {
      rows: [],
      catalog: {
        categories: await this.getCategories(filters),
      },
    };

    this.setModel(new JSONModel(json), "PRList");
  }

  /**
   * Cập nhật ma trận phê duyệt theo dữ liệu MultiInput của từng dòng trong bảng
   */
  private updateApprovalMatrix(tableName: string, colNo: number) {
    const table = this.getControlById<Table>(tableName);
    const items = table.getItems();

    const oGMSModel = this.getModel("GoiMS");
    items.forEach((item, index) => {
      const multiInput = <MultiInput>(item as ColumnListItem).getCells()[colNo];
      const tokens = multiInput.getTokens();

      const updatedPreApprovers = tokens.map((token: Token) => {
        return {
          key: token.getKey(),
          text: token.getText(),
        };
      });

      oGMSModel.setProperty(`/APRVMATRIX/${tableName}/${index}/Magms`, this.Magms);
      oGMSModel.setProperty(`/APRVMATRIX/${tableName}/${index}/PreApprovers`, updatedPreApprovers);
    });
  }

  public override onExit(): void | undefined { }

  public onRefresh() { }

  /**
   * Thu thập dữ liệu filter từ FilterBar và chuyển thành payload phục vụ xử lý
   */
  private fetchData = () => {
    return this.filterBar.getAllFilterItems(false).reduce<FilterPayload[]>((acc, item: FilterGroupItem) => {
      const control = item.getControl();

      if (control) {
        let fieldData: string | string[] = "";

        if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
          fieldData = control.getSelectedKeys();
        } else if (control.isA<Input | TextArea>(["sap.m.Input", "sap.m.TextArea"])) {
          fieldData = control.getValue();
        } else if (control.isA<ComboBox | Select>(["sap.m.ComboBox", "sap.m.Select"])) {
          fieldData = control.getSelectedKey();
        } else if (control.isA<DatePicker>("sap.m.DatePicker")) {
          fieldData = control.getValue();
        } else if (control.isA<MultiInput>("sap.m.MultiInput")) {
          fieldData = control.getTokens().map((token) => token.getKey());
        }

        acc.push({
          groupName: item.getGroupName(),
          fieldName: item.getName(),
          fieldData,
        });
      }

      return acc;
    }, []);
  };

  /**
   * Áp dụng dữ liệu payload vào các control tương ứng trong FilterBar
   */
  private applyData = (data: unknown) => {
    (<FilterPayload[]>data).forEach((item) => {
      const { groupName, fieldName, fieldData } = item;

      const control = this.filterBar.determineControlByName(fieldName, groupName);

      if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
        control.setSelectedKeys(<string[]>fieldData);
      } else if (control.isA<Input | TextArea>(["sap.m.Input", "sap.m.TextArea"])) {
        control.setValue(<string>fieldData);
      } else if (control.isA<MultiInput>("sap.m.MultiInput")) {
        const tokens = (<string[]>fieldData).map((item) => new Token({ key: item, text: item }));
        control.setTokens(tokens);
      } else if (control.isA<ComboBox | Select>(["sap.m.ComboBox", "sap.m.Select"])) {
        control.setSelectedKey(<string>fieldData);
      } else if (control.isA<DatePicker>("sap.m.DatePicker")) {
        control.setValue(<string>fieldData);
      } // Add more cases here
    });
  };

  /**
   * Lấy danh sách các filter đang có giá trị được người dùng nhập
   */
  private getFiltersWithValues = () => {
    return this.filterBar.getFilterGroupItems().reduce<FilterGroupItem[]>((acc, item) => {
      const control = item.getControl();

      if (control) {
        if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
          if (control.getSelectedKeys().length) {
            acc.push(item);
          }
        } else if (control.isA<MultiInput>("sap.m.MultiInput")) {
          if (control.getTokens().map((token) => token.getKey())) {
            acc.push(item);
          }
        } else if (control.isA<Input | TextArea>(["sap.m.Input", "sap.m.TextArea"])) {
          if (control.getValue()) {
            acc.push(item);
          }
        } else if (control.isA<ComboBox | Select>(["sap.m.ComboBox", "sap.m.Select"])) {
          if (control.getSelectedKey()) {
            acc.push(item);
          }
        } else if (control.isA<DatePicker>("sap.m.DatePicker")) {
          if (control.getValue()) {
            acc.push(item);
          }
        }
      }

      return acc;
    }, []);
  };

  /**
   * Gắn validator tokenizer cho các trường MultiInput trong FilterBar
   */
  private setFilterbarTokenizer() {
    this.filterBar.getFilterGroupItems().forEach((groupItem) => {
      const control = groupItem.getControl();

      if (control?.isA<MultiInput>("sap.m.MultiInput")) {
        control.addValidator(this.tokenizer);
      }
    });
  }

  /**
  * Đánh dấu variant đã thay đổi và phát sự kiện filterChange khi người dùng chỉnh sửa filter
  */
  public onFieldChange(event: FilterBar$FilterChangeEventParameters) {
    this.svm.currentVariantSetModified(true);
    this.filterBar.fireEvent("filterChange", event);
  }

  /**
   * Cập nhật label và bảng dữ liệu khi filter thay đổi
   */
  public onFilterChange() {
    this.updateLabelsAndTable();
  }

  /**
   * Cập nhật lại label và bảng dữ liệu sau khi load variant
   */
  public onAfterVariantLoad() {
    this.updateLabelsAndTable();
  }

  /**
   * Cập nhật nội dung label filter (expanded/snapped) và hiển thị overlay cho bảng
   */
  private updateLabelsAndTable() {
    const expandedText = this.filterBar.retrieveFiltersWithValuesAsTextExpanded();
    const snappedText = this.filterBar.retrieveFiltersWithValuesAsText();

    this.expandedLabel.setText(expandedText);
    this.snappedLabel.setText(snappedText);

    this.table.setShowOverlay(true);
  }

  /**
   * Lấy danh sách nhóm vật tư (Matkl) và gán vào model PR
   */
  private getMatkl() {
    const path = "/MatklListSet";
    const model = this.getModel("PR");
    this.oDataModel.read(path, {
      success: (reponse: ODataResponse<any[]>) => {
        model.setProperty("/MatklListSetTest", reponse.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy danh sách đơn vị tính (Meins) và gán vào model PR
   */
  private getMeinsListSet() {
    const path = "/SHParticiUnitSet";
    const model = this.getModel("PR");
    this.oDataModel.read(path, {
      success: (reponse: ODataResponse<any[]>) => {
        model.setProperty("/MeinsListSet", reponse.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy danh sách vật tư (Material) và gán vào model PR
   */
  private getMNVL() {
    const path = "/MaterialSet";
    const model = this.getModel("PR");
    this.oDataModel.read(path, {
      success: (response: ODataResponse<any[]>) => {
        model.setProperty("/MaterialSet", response.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Lấy danh sách nhóm mua hàng (Ekgrp) và gán vào model PR
   */
  private getMate() {
    const path = "/EkgrpListSet";
    const model = this.getModel("PR");
    this.oDataModel.read(path, {
      success: (response: ODataResponse<any[]>) => {
        model.setProperty("/EkgrpListSet", response.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Thu thập dữ liệu tìm kiếm từ FilterBar, tạo filter OData và load dữ liệu vào bảng
   */
  public onSearch() {
    const filters: any = [];
    const oPRCode = this.getControlById<MultiInput>("PRCode");
    const ekgrp = this.getControlById<MultiInput>("Ekgrp");
    const maGMS = this.getControlById<MultiInput>("MaGMS");

    const aTokens = oPRCode.getTokens();
    const ekgrpTokens = ekgrp.getTokens();
    const maGMSTokens = maGMS.getTokens();

    const aFilters = aTokens
      .map((oToken: Token) => oToken.getText())
      .filter((text: string) => text.length === 10)
      .map((text: string) => {
        return new Filter("Banfn", FilterOperator.EQ, text);
      });

    const filterEkgrp = ekgrpTokens
      .map((oToken: Token) => oToken.getText())
      .filter((text: string) => text.length === 3)
      .map((text: string) => {
        return new Filter("Ekgrp", FilterOperator.EQ, text);
      });

    const filterMaGMS = maGMSTokens
      .map((oToken: Token) => oToken.getText())
      .map((text: string) => {
        return new Filter("Magms", FilterOperator.EQ, text);
      });

    const startDate = this.getControlById<DatePicker>("FormDate");
    var sStartDate: string | null = null;
    if (startDate.getDateValue()) {
      sStartDate = formatSAPDate(startDate.getDateValue());
    }

    const toDate = this.getControlById<DatePicker>("ToDate");
    var sToDate: string | null = null;
    if (toDate.getDateValue()) {
      sToDate = formatSAPDate(toDate.getDateValue());
    }

    if (sStartDate) {
      filters.push(new Filter("Erdat", FilterOperator.EQ, sStartDate));
    }

    if (sToDate) {
      filters.push(new Filter("Erdat", FilterOperator.EQ, sToDate));
    }

    if (aTokens.length > 0) {
      filters.push(new Filter({ filters: aFilters, and: false }));
    }
    if (ekgrpTokens.length > 0) {
      filters.push(new Filter({ filters: filterEkgrp, and: false }));
    }
    if (maGMSTokens.length > 0) {
      filters.push(new Filter({ filters: filterMaGMS, and: false }));
    }

    this.loadData([new Filter({ filters: filters, and: true })]);

    this.table.setShowOverlay(false);
  }

  /**
   * Đọc dữ liệu PR từ OData, nhóm theo Banfn và xử lý thành cấu trúc category–item để hiển thị
   */
  private getCategories(filters: Filter[]): Promise<any> {
    const path: string = "/PR_LISTSET";

    return new Promise((resolve, reject) => {
      this.oDataModel.setUseBatch(false);
      this.oDataModel.read(path, {
        filters: filters,
        success: function (oData: any, reponse: any) {
          console.log(oData);
          const items = oData.results;
          const grouped = groupBy(items, (item) => item.Banfn);
          const arr = Object.values(grouped);
          arr.sort((a, b) => (b[0].Erdat > a[0].Erdat ? 1 : -1));

          const newGroupedItems = arr.map((items) => {
            var root = { ...items[0] };
            var usedItems = 0;
            root["IsParent"] = 1;
            root["BanfnText"] = "PR: " + root["Banfn"];

            const categories = items.map((item) => {
              const newItem = { ...item };
              newItem["IsParent"] = 0;

              if (newItem.Magms.length > 0) {
                usedItems = usedItems + 1;
                newItem["IsUsed"] = 1;
              } else {
                newItem["IsUsed"] = 0;
              }
              newItem["BanfnText"] = "PR Item: " + newItem.Bnfpo;
              delete newItem.__metadata;
              delete newItem.Bsart;
              delete newItem.StartDate;
              delete newItem.EndDate;
              return newItem;
            });

            root["ItemCount"] = categories.length;
            root["UsedItems"] = usedItems;
            if (usedItems >= categories.length) {
              root["IsAllItemUsed"] = 1;
            } else {
              root["IsAllItemUsed"] = 0;
            }
            root["categories"] = categories;

            delete root.__metadata;
            delete root.Bnfpo;
            delete root.Txz01;
            delete root.Matkl;

            return root;
          });
          resolve(newGroupedItems);
        }.bind(this),
        error: function (error: any) {
          reject(error);
        },
      });
    });
  }

  /**
   * Thu gọn toàn bộ các node trong bảng
   */
  public onCollapseAll() {
    this.table.collapseAll();
  }

  /**
   * Mở rộng toàn bộ các node trong bảng
   */
  public onExapndAll() {
    this.table.expandToLevel(1998);
  }

  /**
   * Khởi tạo và mở dialog tạo GMS, đồng thời thiết lập validator, message và trạng thái ban đầu
   */
  private async getFormDialog() {
    if (!this.DialogPurchase) {
      this.DialogPurchase = await (<Promise<Dialog>>this.loadFragment({
        name: `sphinxjsc.com.sp1.view.fragments.CreateGMSDialog`,
      }));
    }

    this.DialogPurchase.open();
    const validator = (args: any) => {
      const text = args.text;
      return new Token({ key: text, text });
    };

    const multiInputs = this.DialogPurchase.getControlsByFieldGroupId("multiInputGroup").filter((c: any) =>
      c.isA("sap.m.MultiInput")
    );
    multiInputs.forEach((input: any) => {
      input.addValidator(this.tokenizer);
    });

    this.regValidationMessenging(this.DialogPurchase);

    this.gsmMsgStrip = this.getControlById<MessageStrip>("msgGMS");
    this.errMsgStrip = this.getControlById<MessageStrip>("msgInvalidUsers");

    this.DialogPurchase = this.DialogPurchase;
    this._updateButtonStates();
    this.getView()?.addDependent(this.DialogPurchase);
    const tabbar = this.getControlById<IconTabBar>("tabGMS");
    const setSelectedKey = tabbar.getSelectedKey();
  }

  /**
   * Cập nhật trạng thái hiển thị và enable của các nút theo tab hiện tại
   */
  public _updateButtonStates() {
    const prevButton = this.getControlById<Button>("prevButton");
    const nextButton = this.getControlById<Button>("nextButton");
    const sendButton = this.getControlById<Button>("btnSend");
    const checkTap = this.getModel("checkVissibleTap")?.getProperty("/check");

    prevButton.setEnabled(this.selectedTabIndex > 0);

    if (checkTap) {
      switch (this.selectedTabIndex) {
        case 0:
          nextButton.setVisible(true);
          sendButton.setVisible(false);
          break;
        case 1:
          nextButton.setVisible(true);
          sendButton.setVisible(false);
          break;
        case 2:
          nextButton.setVisible(true);
          sendButton.setVisible(false);
          break;
        case 3:
          nextButton.setVisible(true);
          sendButton.setVisible(false);
          break;
        default:
          nextButton.setVisible(false);
          sendButton.setVisible(true);
      }
    } else {
      switch (this.selectedTabIndex) {
        case 0:
          nextButton.setVisible(true);
          sendButton.setVisible(false);
          break;
        case 1:
          nextButton.setVisible(true);
          sendButton.setVisible(false);
          break;
        case 2:
          nextButton.setVisible(true);
          sendButton.setVisible(false);
          break;
        case 3:
          nextButton.setVisible(false);
          sendButton.setVisible(true);
          break;
      }
    }
  }

  /**
   * Mở dialog tạo mới Purchase/GMS và khởi tạo lại toàn bộ trạng thái, dữ liệu ban đầu
   */
  public async onOpenDialogNewPurchase() {
    await this.getFormDialog();
    this.tap = "";
    this.checkTap = false;
    this.getModel("checkButtonNext")?.setProperty("/check", false);
    this.isNewGMS = true;

    const checkVisibleTap = this.getModel("checkVisibleTap");
    const rowSelect = this.getModel("PRItems").getProperty("/selectedIndex");

    if (rowSelect.length > 0) {
      checkVisibleTap.setProperty("/check", false);
    } else {
      checkVisibleTap?.setProperty("/check", true);
    }

    const input1 = this.getControlById<Input>("tenGMS");
    input1.setValue("");

    const table = this.getControlById<any>("TablePR");
    const items = table.getRows();

    items.forEach((item: any) => {
      item.getCells().forEach((cell: any) => {
        if (typeof cell.setValue === "function") {
          cell.setValue("");
        }
      });
    });

    this.Magms = null;
    this.createIntialGMSModel();

    this.showButton("btnSaveGMS", true);
    this.toggleButton("btnSaveGMS", true);

    this.onFirst();
  }

  /**
   * Chuyển về tab đầu tiên và cập nhật trạng thái các nút điều hướng
   */
  public onFirst() {
    const tabBar = this.getControlById<IconTabBar>("tabGMS");
    const newkey = "0";
    this.selectedTabIndex = 0;
    tabBar.setSelectedKey(newkey);

    this._updateButtonStates();
  }

  /**
   * Đóng dialog Purchase và reset dữ liệu bảng PR về trạng thái mặc định
   */
  public onClosePurchaseDialog() {
    this.getModel("PR")?.setProperty("/rows", [
      {
        id: 0,
        tenhanghoa: "",
        materialGroup: [],
        nhomVatLieu: [],
        purcharsingGroup: [],
        soLuong: "",
        DonVitinh: "",
        Txz01: "",
        Wgbez: "",
        Ekgrp: "",
        MeinsListSet: [],
        Meins: "",
        Matkl: "",
      },
    ]);

    const table = this.getControlById<Table>("TablePR");
    table.setProperty("visibleRowCount", 1);
    this.DialogPurchase.close();
    this.getModel("checkVisibleTap").setProperty("/check", true);
  }

  /**
   * Kiểm tra validate các field bắt buộc trong nhóm "pr" và trả về trạng thái hợp lệ
   */
  public validateFiles() {
    let isValid = true;
    const inputs = (<View>this.getView())
      .findElements(true)
      .filter(
        (control: any) => typeof control.getFieldGroupIds === "function" && control.getFieldGroupIds()?.includes("pr")
      );
    inputs.forEach((input: any) => {
      const value = input.getValue() || "";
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
   * Validate dữ liệu PR, tạo PR và gửi batch OData để tạo gói mua sắm
   */
  private async createPR() {
    const tableModel = this.getModel("PR");
    const rows = tableModel.getProperty("/rows");
    let isValid = true;

    rows.forEach((item: any, index: any) => {
      if (!item.dvt) {
        item.vl_dvt = "Error";
        isValid = false;
      } else {
        item.vl_dvt = "None";
      }

      if (!item.pcr) {
        item.vl_pcr = "Error";
        isValid = false;
      } else {
        item.vl_pcr = "None";
      }

      if (!item.nhh) {
        item.vl_nhh = "Error";
        isValid = false;
      } else {
        item.vl_nhh = "None";
      }

      if (!item.tenHangHoa) {
        item.vl_thh = "Error";
        isValid = false;
      } else if (item.tenHangHoa.length > 50) {
        item.vl_thh = "Không được nhập quá 50 kí tự";
      } else {
        item.vl_thh = "None";
      }

      if (!item.gia) {
        item.vl_gia = "Error";
        isValid = false;
      } else {
        item.vl_gia = "None";
      }

      if (!item.soLuong) {
        item.vl_sl = "Error";
        isValid = false;
      } else {
        item.vl_sl = "None";
      }
    });

    tableModel.setProperty("/rows", rows);
    const input = this.getControlById<Input>("tenGMS");
    const value = input.getValue();

    if (!value) {
      input.setValueState("Error");
      input.setValueStateText("Không được để trống");
      isValid = false;
    } else if (value.length > 50) {
      input.setValueState("Error");
      input.setValueStateText("Không được vượt quá 50 ký tự");
      isValid = false;
    } else {
      input.setValueState("None");
    }

    if (!isValid) {
      MessageBox.error("Hãy nhập đúng và đủ thông tin");
      return;
    }

    const values = rows.map((item: any) => {
      return {
        Txz01: item.tenHangHoa,
        Ekgrp: item.pcr,
        Matkl: item.nhh,
        Menge: item.soLuong,
        Meins: item.dvt,
        Preis: item.gia,
        Waers: "VND",
      };
    });

    const entry = {
      Tengms: this.getModel("GoiMS").getProperty("/HEADER/Tengms"),
      ToPRList2: values,
    };

    const path = "/PrHeader2Set";

    try {
      const response = await this.submitBatchEntries({ path, data: entry });

      const changeResponse = response.__changeResponses;
      if (changeResponse && changeResponse[0].statusCode === "201") {
        const newMagms = changeResponse[0]?.data?.Magms;
        MessageBox.success(`Tạo gói mua sắm thành công ${newMagms}`);

        if (newMagms) {
          const oModel = this.getModel("GoiMS");
          oModel.setProperty("/HEADER/Magms", newMagms);
        }
      } else {
        MessageBox.error("Tạo gói mua sắm thất bại");
      }
    } catch (error) {
      MessageBox.error("Đã xảy ra lỗi khi tạo gói mua sắm");
      console.error(error);
    }
  }

  /**
   * Tạo hoặc cập nhật header GMS, xử lý batch OData và cấu hình phạm vi/DatePicker theo kết quả trả về
   */
  private async createGMSHeader() {
    const checkVisibleTap = this.getModel("checkVisibleTap").getProperty("/check");

    const GMSHeader = this.getModel("GoiMS")?.getProperty("/HEADER");
    const input = this.getControlById<Input>("InputTenGMS");
    const selectHTMS = this.getControlById<Select>("selectHTMS");
    const selectHSCG = this.getControlById<Select>("selectHSCG");
    const selectPTMS = this.getControlById<Select>("selectPTMS");

    input.setValueState("None");
    input.setValueStateText("");

    if (GMSHeader.Hscg && GMSHeader.Htms && GMSHeader.Ptms && GMSHeader.Tengms) {
      const indexSelected: int[] = this.getModel("PRItems").getProperty("/selectedIndex");

      const prList: { Banfn: string; Bnfpo: string; Ekgrp: string }[] = [];
      indexSelected.forEach((index) => {
        const context = this.table.getContextByIndex(index);

        if (context) {
          const rowData = context.getObject() as PRItem;
          if (rowData.Banfn && rowData.Bnfpo) {
            prList.push({
              Banfn: rowData.Banfn,
              Bnfpo: rowData.Bnfpo,
              Ekgrp: "",
            });
          }
        }
      });

      const oEntry1 = {
        Tengms: GMSHeader?.Tengms,
        PR_LIST: prList,
      };

      const phamvi = this.getControlById<Select>("selectPhamvi");
      const valuePhamvi = phamvi.getSelectedKey();

      if (!valuePhamvi) {
        return;
      }

      var oEntry2: GMSHdrType = {
        Htms: GMSHeader?.Htms,
        Hscg: GMSHeader?.Hscg,
        Ptms: GMSHeader?.Ptms,
        Note: GMSHeader?.Note,
      };

      const sPath1 = "/PR_HEADERSet";
      const sPath2 = "/HTMSSet";

      if (this.Magms) {
        oEntry2["Magms"] = this.Magms;
      }
      if (checkVisibleTap) {
        var response = await this.submitBatchEntries({
          path: sPath2,
          data: oEntry2,
        });
      } else {
        var response = await this.submitBatchEntries(
          {
            path: sPath1,
            data: oEntry1,
          },
          { path: sPath2, data: oEntry2 }
        );
      }

      const scope = response.__changeResponses[0].data.PhamviGms;
      if (response.response) {
        const message = response.response.body;
        const meserr = message.match(/"value":"(.*?)"/);
        MessageBox.error(message[1]);
        return;
      }

      response = response.__changeResponses;
      if (response[0].statusCode === "201") {
        const newMagms = response[0]?.data?.Magms;

        if (newMagms) {
          this.Magms = newMagms;
          const model = this.getModel("GoiMS");
          model.setProperty("/HEADER/Magms", newMagms);
        }
      }

      try {
        const allDatePickerIds: string[] = [];

        for (let i = 0; i <= 25; i++) {
          allDatePickerIds.push(`TL_StartDate${i}`);
          allDatePickerIds.push(`TL_EndDate${i}`);
        }

        if (scope === "1") {
          allDatePickerIds.forEach((id) => {
            const datePicker = this.getControlById<DatePicker>(id);
            if (datePicker) {
              if (id === "TL_StartDate1" || id === "TL_StartDate5") {
                datePicker.setEnabled(true);
              } else {
                datePicker.setEnabled(false);
              }
            }
          });
        } else {
          allDatePickerIds.forEach((id) => {
            const datePicker = this.getControlById<DatePicker>(id);
            if (datePicker) {
              datePicker.setEnabled(true);
              datePicker.setEnabled(false);
            }
          });
        }
      } catch (error) {
        console.error("Lỗi khi xử lý hiện thị DatePicker:", error);
      }

      return response;
    }
  }

  /**
   * Tạo và lưu timeline GMS dựa trên ngày bắt đầu/kết thúc của các bước công việc
   */
  private async createGMSTimeline() {
    try {
      const sPath1 = "/TLINE_HEADERSet";

      const getSAPDateValue = (controlId: string): string => {
        const control = this.getControlById<DatePicker>(controlId);
        if (!control || !control.getDateValue()) {
          return "";
        }

        const date = control.getDateValue();

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
      };

      const workGroups = [
        {
          id: "5",
          name: "Xây dựng gói mua sắm",
          prefix: "1.",
          startIndex: 1,
          steps: 3,
        },
        {
          id: "1",
          name: "Xây dựng gói mua sắm",
          prefix: "2.",
          startIndex: 5,
          steps: 3,
        },
        {
          id: "2",
          name: "Chấm điểm và đàm phám",
          prefix: "3.",
          startIndex: 9,
          steps: 3,
        },
        {
          id: "3",
          name: "Lựa chọn NCC",
          prefix: "4.",
          startIndex: 14,
          steps: 3,
        },
        {
          id: "4",
          name: "Hợp đồng",
          prefix: "5.",
          startIndex: 18,
          steps: 3,
        },
      ];

      const timelineEntries = [];

      for (const group of workGroups) {
        timelineEntries.push({
          Magms: this.Magms,
          TlineStep: "",
          Manhomcv: group.id,
          Tennhomcv: group.name,
          Begda: getSAPDateValue(`TL_StartDate${group.startIndex}`),
          Endda: getSAPDateValue(`TL_EndDate${group.startIndex}`),
        });

        for (let i = 1; i <= group.steps; i++) {
          const dateIndex = group.startIndex + i;
          timelineEntries.push({
            Magms: this.Magms,
            TlineStep: `${group.prefix}${i}`,
            Manhomcv: group.id,
            Tennhomcv: group.name,
            Begda: getSAPDateValue(`TL_StartDate${dateIndex}`),
            Endda: getSAPDateValue(`TL_EndDate${dateIndex}`),
          });
        }
      }

      const validTimelineEntries = timelineEntries.filter((entry) => entry.Begda && entry.Endda);

      const oEntry1 = {
        Magms: this.Magms,
        TOTLINE: validTimelineEntries,
      };

      let response = await this.submitBatchEntries({
        path: sPath1,
        data: oEntry1,
      });

      if (response.response) {
        const message = response.response.body;
        const meserr = message.match(/"value":"(.*?)"/);
        if (meserr && meserr[1]) {
          MessageBox.error(meserr[1]);
        } else {
          MessageBox.error("Đã xảy ra lỗi không xác định");
        }
        return;
      }

      const msg = <string>this.getBundleText("timelineUpdate", [this.Magms as string]);

      MessageBox.success(msg);
    } catch (error) {
      console.error("Lỗi khi tạo GMS timeline:", error);
      MessageBox.error(`Đã xảy ra lỗi khi tạo timeline`);
    }
  }

  /**
   * Chuyển danh sách approver từ token sang cấu trúc field phục vụ lưu ma trận phê duyệt
   */
  private mapTokensToProperties(Magms: string, Manhomcv: string, item: any) {
    var copyItem = { ...item };
    copyItem.PreApprovers = [...item.PreApprovers];
    copyItem.forEach((approver: { key: string; text: string }, index: number) => {
      copyItem[`SubSign${index + 1}`] = approver.text;
    });

    delete copyItem.PreApprovers;
    delete copyItem.ParticiUnitText;

    delete copyItem.bFieldsFilled;

    copyItem["Magms"] = Magms;
    copyItem["Manhomcv"] = Manhomcv;

    return copyItem;
  }

  /**
   * Tạo và lưu ma trận phê duyệt GMS, đồng thời xử lý validate và hiển thị thông báo lỗi
   */
  private async createGMSMatrix() {
    const sPath2 = "/MT_HEADERSet";

    const oGMSModel = this.getModel("GoiMS").getData();
    let checkMessageStrip = false;

    this.updateApprovalMatrix("TOINIT_MT", 2);
    this.updateApprovalMatrix("TOCDDP_MT", 5);
    this.updateApprovalMatrix("TOCDDP2_MT", 5);
    this.updateApprovalMatrix("TOCNCC_MT", 2);
    this.updateApprovalMatrix("TOHD_MT", 2);

    const checkLength = [];

    var TOINIT_MT = oGMSModel.APRVMATRIX.TOINIT_MT.map((item: any) => {
      if (item.check) {
        delete item.check;
      }

      return this.mapTokensToProperties(<string>this.Magms, "1", item);
    });

    var TOCDDP_MT = oGMSModel.APRVMATRIX.TOCDDP_MT.map((item: any) => {
      if (item.check) {
        delete item.check;
      }

      return this.mapTokensToProperties(<string>this.Magms, "2", item);
    });

    var TOCDDP2_MT = oGMSModel.APRVMATRIX.TOCDDP2_MT.map((item: any) => {
      if (item.check) {
        delete item.check;
      }

      return this.mapTokensToProperties(<string>this.Magms, "2", item);
    });

    var TOCNCC_MT = oGMSModel.APRVMATRIX.TOCNCC_MT.map((item: any) => {
      if (item.check) {
        delete item.check;
      }

      return this.mapTokensToProperties(<string>this.Magms, "3", item);
    });
    var TOHD_MT = oGMSModel.APRVMATRIX.TOHD_MT.map((item: any) => {
      if (item.check) {
        delete item.check;
      }

      return this.mapTokensToProperties(<string>this.Magms, "4", item);
    });

    const oEntry2 = {
      Magms: this.Magms,
      TOINIT_MT: TOINIT_MT,
      TOCDDP_MT: TOCDDP_MT,
      TOCDDP2_MT: TOCDDP2_MT,
      TOCNCC_MT: TOCNCC_MT,
      TOHD_MT: TOHD_MT,
    };

    const response = await this.submitBatchEntries({
      path: sPath2,
      data: oEntry2,
    });

    if (response?.__batchResponses) {
      const invalidUsers = response?.__changeResponses[0]?.data?.InvalidUser ?? "";
      this.bLastInvalidUser = invalidUsers.length > 0;
      checkMessageStrip = true;

      if (this.bLastInvalidUser) {
        const msg = this.getBundleText("invalidUser", [invalidUsers]) as string;

        this.errMsgStrip.setText(msg);
      }
    } else if (response.response) {
      const errValueArr: string[] = [];

      const lengthErr = response.response.body.match(/value\s([^\s,]+)/);

      if (lengthErr) {
        const errValue = lengthErr[1].replace(/["'{}]/g, "");
        errValueArr.push(errValue);
        this.bLastInvalidUser = errValueArr.length > 0;
        checkMessageStrip = true;

        if (this.bLastInvalidUser) {
          const msg = this.getBundleText("maxLengthUsers", [errValue]) as string;
          this.errMsgStrip.setText(msg);
        }
      } else {
        const message = response.response.body;
        const meserr = message.match(/"value":"(.*?)"/);
        MessageBox.error(meserr[1]);
        this.bLastInvalidUser = true;
        checkMessageStrip = false;
      }
    }

    if (checkMessageStrip === true) {
      this.gsmMsgStrip.setVisible(!this.bLastInvalidUser);
      this.errMsgStrip.setVisible(this.bLastInvalidUser);
    } else {
      this.gsmMsgStrip.setVisible(!checkMessageStrip);
      this.errMsgStrip.setVisible(checkMessageStrip);
    }

    return !this.bLastInvalidUser;
  }

  /**
   * Xử lý lưu dữ liệu theo từng bước (tab) của quy trình tạo/cập nhật GMS
   */
  public async onSave() {
    let response;
    const oDialog = this.getControlById<Dialog>("dlgCreateGMS");
    const checkTap = this.getModel("checkVisibleTap").getProperty("/check");

    const modelStatusButtonNext = this.getModel("buttonNextStatus");
    if (checkTap) {
      switch (this.selectedTabIndex) {
        case 0:
          {
            let checkValue = false;
            const tenGMS = this.getControlById<Input>("tenGMS");
            const tenHH = this.getControlById<Input>("tenHH");
            const select = this.getControlById<Input>("select");
            const nhomVatLieu = this.getControlById<Input>("nhomVatLieu");
            const PRGroup = this.getControlById<Input>("PRGroup");
            const sl = this.getControlById<Input>("sl");

            if (checkValue) {
              return;
            }

            response = await this.createPR();
            this.loadData([]);
            this.getModel("checkButtonNext").setProperty("/check", true);
            modelStatusButtonNext.setProperty(`/status/${this.selectedTabIndex}/saved`, true);
          }
          break;
        case 1:
          response = await this.createGMSHeader();
          if (response[0].statusCode === "201") {
            const Magms = this.Magms as string;
            const msg = this.isNewGMS
              ? (this.getBundleText("createGMS", [Magms]) as string)
              : (this.getBundleText("updateGMS", [Magms]) as string);

            this.loadData([]);
            MessageBox.success(msg);
            this.isNewGMS = false;
            this.getModel("checkButtonNext").setProperty("/check", true);
            const input = this.getControlById<Input>("inputTenGMS");
            input.setEnabled(false);
            modelStatusButtonNext.setProperty(`/status/${this.selectedTabIndex}/saved`, true);
          } else {
            MessageBox.error("Error");
          }
          break;
        case 2:
          const bValidateError = this.validateForm(oDialog);

          if (bValidateError) {
            return;
          }

          let check = false;
          const startDate2 = this.getControlById<DatePicker>("TL_StartDate1");
          const startDate3 = this.getControlById<DatePicker>("TL_StartDate2");
          const startDate4 = this.getControlById<DatePicker>("TL_StartDate3");
          const startDate5 = this.getControlById<DatePicker>("TL_StartDate4");

          if (startDate2.getValue() > startDate3.getValue()) {
            startDate2.setValueState("Error");
            startDate2.setValueStateText("Ngày bắt đầu bước 2 bé hơn ngày bắt đầu bước 3");
            check = true;
          }
          if (startDate3.getValue() > startDate4.getValue()) {
            startDate3.setValueState("Error");
            startDate3.setValueStateText("Ngày bắt đầu bước 3 bé hơn ngày bắt đầu bước 4");
            check = true;
          }
          if (startDate4.getValue() > startDate5.getValue()) {
            startDate4.setValueState("Error");
            startDate4.setValueStateText("Ngày bắt đầu bước 4 bé hơn ngày bắt đầu bước 5");
            check = true;
          }

          if (check) {
            return;
          }

          if (!this.Magms) {
            const response = await this.createGMSHeader();

            if (response[0].startCode != "201") {
              const msg = this.getBundleText("createGMSFailed", []) as string;
              MessageBox.error(msg);
              break;
            } else {
              this.Magms = response[0]?.data?.PR_LIST?.results[0]?.Magms;

              this.loadData([]);
            }
          }
          if (this.Magms) {
            this.createGMSTimeline();

            this.getModel("checkButonNext").setProperty("/check", true);
            modelStatusButtonNext.setProperty(`/status/${this.selectedTabIndex}/saved`, true);
          }
          break;

        case 3:
          if (!this.Magms) break;
          break;
        case 4:
          if (!this.Magms) break;
          const bSuccess = await this.createGMSMatrix();

          if (bSuccess) {
            const msg = <string>this.getBundleText("approveMatrixUpdated", [this.Magms]);

            MessageBox.success(msg);
          }

          break;
      }
    } else {
      switch (this.selectedTabIndex) {
        case 0:
          response = await this.createGMSHeader();

          if (response?.length == 2) {
            const Magms = this.Magms as string;
            const msg = this.isNewGMS
              ? (this.getBundleText("createGMS", [Magms]) as string)
              : (this.getBundleText("updatedGMS", [Magms]) as string);

            this.loadData([]);
            MessageBox.success(msg);
            this.isNewGMS = false;
            this.getModel("checkButtonNext").setProperty("/check", true);
            const input = this.getControlById<Input>("inputTenGMS");
            input.setEnabled(false);
            modelStatusButtonNext.setProperty(`/status/${this.selectedTabIndex}/saved`, true);
          } else {
            MessageBox.error("Error");
          }
          break;
        case 1:
          const bValidateError = this.validateForm(oDialog);

          if (bValidateError) {
            return;
          }

          let check = false;
          const startDate2 = this.getControlById<DatePicker>("TL_StartDate1");
          const startDate3 = this.getControlById<DatePicker>("TL_StartDate2");
          const startDate4 = this.getControlById<DatePicker>("TL_StartDate3");
          const startDate5 = this.getControlById<DatePicker>("TL_StartDate4");

          if (startDate2.getValue() > startDate3.getValue()) {
            startDate2.setValueState("Error");
            startDate2.setValueStateText("Ngày bắt đầu bước 2 phải bé hơn ngày bắt đầu bước 3");
            check = true;
          }

          if (startDate3.getValue() > startDate4.getValue()) {
            startDate3.setValueState("Error");
            startDate3.setValueStateText("Ngày bắt đầu bước 3 phải bé hơn ngày bắt đầu bước 4");
            check = true;
          }

          if (startDate4.getValue() > startDate5.getValue()) {
            startDate4.setValueState("Error");
            startDate4.setValueStateText("Ngày bắt đầu bước 4 phải bé hơn ngày bắt đầu bước 5");
            check = true;
          }

          if (check) {
            return;
          }

          if (!this.Magms) {
            const response = await this.createGMSHeader();

            if (response.length != 2) {
              const msg = this.getBundleText("createGMSFailed", []) as string;
              MessageBox.error(msg);
              break;
            } else {
              this.Magms = response[0]?.data?.PR_LIST?.results[0]?.Magms;
              this.loadData([]);
            }
          }
          if (this.Magms) {
            this.createGMSTimeline();

            this.getModel("checkButtonNext").setProperty("/check", true);
            modelStatusButtonNext.setProperty(`/status/${this.selectedTabIndex}/saved`, true);
          }
          break;
        case 2:
          if (!this.Magms) break;
          break;
        case 3:
          if (!this.Magms) break;
          const bSuccess = await this.createGMSMatrix();

          if (bSuccess) {
            const msg = <string>this.getBundleText("approveMatrixUpdated", [this.Magms]);

            MessageBox.success(msg);
          }

          break;
      }
    }
  }

  /**
   * Gửi gói GMS để khởi động quy trình phê duyệt trên hệ thống
   */
  public async onSubmit() {
    const bSuccess = await this.createGMSMatrix();
    const oGMSModel = this.getModel("GoiMS");

    if (!bSuccess) {
      return;
    }

    const sPath = "/StartProcessSet";
    this.oDataModel.setUseBatch(false);
    this.oDataModel.create(
      sPath,
      { Magms: this.Magms, ObjectKey: "00047787" },
      {
        success: async (oData: any) => {
          if (oData.Status == "E") {
            MessageBox.error(oData.Message);
          } else if (oData.Status == "2") {
            this.Substatus = oData.Status;

            oGMSModel.setProperty(`/HEADER/submitable`, false);
            const msg = <string>this.getBundleText("processStarted", []);

            MessageBox.success(msg, {
              onClose: () => {
                const input = this.getControlById<SearchField>("searchGMS");
                input.setValue("");
                this.onClosePurchaseDialog();
              },
            });
          }
        },
        error: (error: any) => {
          const mess = error.responseText.match(/"value":"(.*?)"/)[1];
          MessageBox.error(mess);
        },
      }
    );
  }

  /**
   * Xác nhận và xử lý xóa file đính kèm khỏi UploadSet và backend
   */
  public onItemDeleted(event: UploadSet$BeforeItemRemovedEvent) {
    event.preventDefault();

    const item = event.getParameter("item") as UploadSetItem;
    const uploadSet = item.getParent() as UploadSet;

    const context = item.getBindingContext("GoiMS");
    const objectKey = context?.getProperty("ObjectKey");
    const Magms = context?.getProperty("/HEADER/Magms");
    const fileName = context?.getProperty("Filename");
    const confirm = <string>this.getBundleText("fileRemoveCfm", []);

    MessageBox.confirm(confirm, {
      actions: [MessageBox.Action.YES, MessageBox.Action.NO],
      onClose: (action: any) => {
        const path = `/UPLOAD_TEMPSet(Filename='${Magms}|${objectKey}')/$value`;

        this.oFileModel.remove(path, {
          success: (oData: ODataResponse) => {
            uploadSet.removeItem(item);
            this.loadAttachments(<string>this.Magms);
            const msg = <string>this.getBundleText("fileRemoved", [fileName]);

            MessageBox.success(msg);
          },
          error: (error: any) => {
            MessageBox.error(error.respomseText.match(/"value":"(.*?)"/)[1]);
          },
        });
      },
    });
  }

  /**
   * Chặn upload mặc định và xử lý upload file thủ công trước khi thêm vào UploadSet
   */
  public onBeforeItemAdded(event: UploadSet$BeforeItemAddedEvent) {
    event.preventDefault();
    const uploadUrl = "/UPLOAD_TEMPSet";
    const uploadSet = event.getSource();
    const item = <UploadSetItem>event.getParameter("item");
    const file = <File>item?.getFileObject();

    const modelStatusButtonNext = this.getModel("buttonNextStatus");

    if (file) {
      uploadSet.setBusy(true);
      this.uploadFile(uploadUrl, file)
        .then((response: any) => {
          this.loadAttachments(<string>this.Magms);
          const msg = <string>this.getBundleText("uploadSuccess", []);
          MessageBox.success(msg);
          modelStatusButtonNext.setProperty(`/status/${this.selectedTabIndex}/saved`, true);
          this.getModel("checkButtonNext").setProperty("/check", true);
        })
        .catch((error: any) => {
          const msg = <string>this.getBundleText("uploadFailed", []);
          const parser = new DOMParser();
          const xmlDoc = parser.parseFromString(error.responseText, "text/xml");
          const mgserr = xmlDoc.querySelector("message")?.textContent as string;
          MessageBox.error(mgserr);
        })
        .finally(() => {
          uploadSet.setBusy(false);
        });
    }
  }

  /**
   * Upload file gốc lên service OData bằng AJAX và CSRF token
   */
  private updaloadFileOrgin(item: UploadSetItem) {
    const file = item.getFileObject() as File;

    if (!file) return;

    const reader = new FileReader();
    const fileName = file.name;
    const contentType = this.getMineType(fileName);

    reader.onload = (event: ProgressEvent<FileReader>) => {
      const uploadUrl = "/UPLOAD_TEMPSet";
      const arrayBuffer = event.target?.result as ArrayBuffer;
      const unit8Array = new Uint8Array(arrayBuffer);
      const slug = `${this.Magms}${fileName}`;

      var oHeaders: Record<string, string> = {
        "Content-Type": contentType,
        "x-csrf-token": <string>this.csrfToken,
        slug: encodeURIComponent(slug),
      };

      const blob = new Blob([arrayBuffer], { type: contentType });
      $.ajax({
        url: `${fileServiceUrl}${uploadUrl}`,
        method: "POST",
        headers: oHeaders,
        data: blob,
        processData: false,
        success: (data, textStatus, jqXHR) => {
          const objectKey = jqXHR.getResponseHeader("object-key");
          // handle success if needed
          this.loadAttachments(<string>this.Magms);
          const msg = <string>this.getBundleText("uploadSuccess", []);
          MessageBox.success(msg);
        },
        error: (error: any) => {
          // handle error if needed
          const err = <string>this.getBundleText("uploadFailed", []);
          MessageBox.error(err);
        },
      });
    };

    reader.readAsArrayBuffer(file);
  }

  /**
   * Cập nhật trạng thái và style checkbox của từng dòng TreeTable sau khi render
   */
  private onRowsUpdated(event: Table$RowsUpdatedEvent) {
    const table = <TreeTable>event.getSource();

    const rows = table.getRows();
    rows.forEach((row: any, idnex: number) => {
      const rowId = row.getId();
      const checkboxId = rowId.replace("rows-row", "rowsel");

      const $checkbox = jQuery(`#${checkboxId}`);
      const context = row.getBindingContext("PRList");
      const oData = context.getObject() ?? null;
      if (oData?.IsParent) {
        if (oData?.IsAllItemUsed) {
          $checkbox.addClass("sapMBtnDisabled");
          $checkbox.removeClass("partially-completed-checkbox");
          $checkbox.addClass("completed-checkbox");
          $checkbox.off("click").on("click", (e: JQuery.ClickEvent) => {
            e.preventDefault();
            e.stopImmediatePropagation();
            return false;
          });
        } else {
          $checkbox.removeClass("sapMBtnDisabled");
          $checkbox.removeClass("completed-checkbox");
          $checkbox.off("click");
          if (oData?.UsedItems > 0) {
            $checkbox.addClass("partially-completed-checkbox");
          } else {
            $checkbox.removeClass("partially-completed-checkbox");
          }
        }
      } else {
        if (oData?.IsUsed) {
          $checkbox.removeClass("partially-completed-checkbox");
          $checkbox.addClass("completed-checkbox");
          $checkbox.addClass("sapMBtnDisabled");
          $checkbox.off("click").on("click", (e: JQuery.ClickEvent) => {
            e.preventDefault();
            e.stopImmediatePropagation();
            return false;
          });
        } else {
          $checkbox.removeClass("sapMBtnDisabled");
          $checkbox.removeClass("completed-checkbox");
          $checkbox.removeClass("partially-completed-checkbox");
          $checkbox.off("click");
        }
      }
    });

    this.eventTrigger = false;
  }

  /**
   * Xử lý chọn/bỏ chọn dòng TreeTable và đồng bộ danh sách PR Item được chọn
   */
  private onRowSelectionChange(event: Table$RowSelectionChangeEvent) {
    if (this.eventTrigger) return;
    const model = this.getModel("checkVisibleTap");
    const iRowIndex = <number>event.getParameter("rowIndex");
    const oRowContext = event.getParameter("rowContext");
    const oSelRowData: any = oRowContext?.getObject();
    const oTable = event.getSource();

    let aSelectedIndices = oTable.getSelectedIndices();
    const bSelected = aSelectedIndices.includes(iRowIndex);

    const indexPRItemSelected: any[] = [];
    if (oSelRowData?.IsParent) {
      this.eventTrigger = true;
      for (let i = iRowIndex; i < iRowIndex + oSelRowData?.ItemCount + 1; i++) {
        const context = oTable.getContextByIndex(i);

        const childRowData: any = oTable.getContextByIndex(i)?.getObject();
        const Magms = childRowData?.Magms ?? "";
        if (childRowData && childRowData.IsParent == 0 && Magms == "") {
          if (bSelected) {
            oTable.addSelectionInterval(i, i);
          } else {
            oTable.removeSelectionInterval(i, i);
          }
        }
      }
      this.eventTrigger = true;
    }
    aSelectedIndices = oTable.getSelectedIndices();
    aSelectedIndices.forEach((index) => {
      const context = oTable.getContextByIndex(index);
      const rowData = context?.getObject() as PRItem;

      if (rowData?.Bnfpo) {
        indexPRItemSelected.push(index);
      }
    });

    this.getModel("PRItems").setProperty("/selectedIndex", indexPRItemSelected);
    model.setProperty("/check", !(indexPRItemSelected.length > 0));

    this.Magms = null;
  }

  /**
   * Xử lý chuyển tab IconTabBar và cập nhật trạng thái nút theo điều kiện chọn
   */
  public onTabSelect(event: IconTabBar$SelectEvent) {
    const check = this.getModel("checkVisibleTap").getProperty("/check");
    if (this.checkTap) {
      if (check) {
        const oTab = event.getParameter("selectedItem") as IconTabFilter;

        const oIconTabBar = this.getControlById("tabGMS") as IconTabBar;
        const nIndex = <number>oIconTabBar.indexOfItem(oTab);
        this.selectedTabIndex = nIndex;
        this._updateButtonStates();
      } else {
        const oTab = event.getParameter("selectedItem") as IconTabFilter;
        const oIconTabBar = this.getControlById("tabGMS") as IconTabBar;
        const nIndex = <number>oIconTabBar.indexOfItem(oTab);
        this.selectedTabIndex = nIndex - 1;
        this._updateButtonStates();
      }
    } else {
      event.getSource().setSelectedKey(this.tap);
    }
  }

  /**
   * Mở chi tiết GMS theo mã được click, load dữ liệu và khởi tạo dialog
   */
  public async onOpenGMSDetail(event: Event) {
    this.getModel("checkVisibleTap").setProperty("/check", false);
    const oLink = event.getSource() as Link;
    const sText = oLink.getText()?.trim();
    if (sText) {
      this.Magms = sText;

      await this.loadGMSDetail(this.Magms);
      await this.getFormDialog();
      const input = this.getControlById<Input>("inputTenGMS");

      this.checkTap = true;
      this.tap = "";
      this.getModel("checkButtonNext").setProperty("/check", true);
      input.setEnabled(false);

      this.onFirst();
      this.gsmMsgStrip.setVisible(true);
      this.errMsgStrip.setVisible(false);

      if (this.DialogPurchase) {
      }
    } else {
      this.Magms = null;

      const err = <string>this.getBundleText("maGMSEmpaty", []);
      MessageBox.error(err);
    }
  }

  /**
   * Mở (download) file đính kèm từ UploadSet
   */
  public async onOpenPressed(event: any) {
    event?.preventDefault();

    const item = event?.getSource() as UploadSetItem;
    const parent = item?.getParent() as UploadSet;
    const context = item?.getBindingContext("GoiMS");
    const filename = context?.getProperty("FileName");
    const objectKey = context?.getProperty("ObjectKey");
    const Magms = context?.getProperty("/HEADER/Magms");

    if (objectKey && Magms) {
      const sPath = `${fileServiceUrl}/UPLOAD_TEMPSet(Filename='${Magms}|${objectKey}')/$value`;
      parent?.setBusy(true);
      this.downloadFile(sPath, filename, parent);
    }
  }

  /**
   * Load toàn bộ dữ liệu chi tiết GMS (header, timeline, approval matrix, attachment)
   */
  private async loadGMSDetail(Magms: string) {
    const sPath1 = "/HTMSSet";
    const sPath2 = "/TLINESet";
    const sPath4 = "/INIT_MTSet";
    const sPath5 = "/CDDP_MTSet";
    const sPath6 = "/CDDP2_MTSet";
    const sPath7 = "/CNCCSet";
    const sPath8 = "/HD_MTSet";
    const sPath9 = `/GMS_HEADERSet('${Magms}')`;

    const filters: Filter[] = [new Filter("Magms", FilterOperator.EQ, Magms)];
    const oGMSModel = this.getModel("GoiMS");
    const model = this.getModel("checkEnable");

    this.oDataModel.setUseBatch(false);
    this.oDataModel.read(sPath1, {
      filters: filters,
      success: (oData: any) => {
        const oHeader = oData.results[0];
        this.isNewGMS = false;

        oGMSModel.setProperty("/HEADER/Magms", oHeader.Magms);
        oGMSModel.setProperty("/HEADER/Hscg", oHeader.Hscg);
        oGMSModel.setProperty("/HEADER/Htms", oHeader.Htms);
        oGMSModel.setProperty("/HEADER/Ptms", oHeader.Ptms);
        oGMSModel.setProperty("/HEADER/Note", oHeader.Note);
        oGMSModel.setProperty("/HEADER/Note", oHeader.PhamviGms);
        const check = oGMSModel.getProperty("/HEADER/Hscg") === "2";
        model.setProperty("/check", check);

        setTimeout(() => {
          this.handleDatePickerVisibility(oHeader.PhamviGms);
        }, 100);
      },
      error: (error: any) => {
        console.error("Lỗi khi đọc dữ liệu:", error);
      },
    });

    this.oDataModel.read(sPath9, {
      filters: filters,
      success: (oData: any) => {
        oGMSModel.setProperty("/HEADER/Tengms", oData.Tengms);
        oGMSModel.setProperty("/HEADER/PrQuantity", oData.PrQuantity);
        oGMSModel.setProperty("/HEADER/StartDate", oData.StartDate);
        oGMSModel.setProperty("/HEADER/Status", oData.Status);
        oGMSModel.setProperty("/HEADER/Substatus", oData.Substatus);

        this.Substatus = oData.SubStatus;

        // this.toggleButton("btnSaveGMS", this.Substatus !== "2");
        this.toggleButton("btnSend", this.Substatus !== "2");
      },
      error: () => {
        MessageBox.error("Gói mua sắm không tồn tại , vui lòng nhập lại");
      },
    });

    this.oDataModel.read(sPath2, {
      filters: filters,
      success: (oData: any) => {
        const oTimeLines = oData.results;
        if (!oTimeLines || oTimeLines.length === 0 || !oTimeLines[0].Begda) {
          return;
        }

        const timelineMapping = [
          { manhomcv: "5", tlineStep: "", index: 1 },
          { manhomcv: "5", tlineStep: "1.1", index: 2 },
          { manhomcv: "5", tlineStep: "1.2", index: 3 },
          { manhomcv: "5", tlineStep: "1.3", index: 4 },
          { manhomcv: "1", tlineStep: "", index: 5 },
          { manhomcv: "1", tlineStep: "2.1", index: 6 },
          { manhomcv: "1", tlineStep: "2.2", index: 7 },
          { manhomcv: "1", tlineStep: "2.3", index: 8 },
          { manhomcv: "2", tlineStep: "", index: 9 },
          { manhomcv: "2", tlineStep: "3.1", index: 10 },
          { manhomcv: "2", tlineStep: "3.2", index: 11 },
          { manhomcv: "2", tlineStep: "3.3", index: 12 },
          { manhomcv: "3", tlineStep: "", index: 13 },
          { manhomcv: "3", tlineStep: "4.1", index: 14 },
          { manhomcv: "3", tlineStep: "4.2", index: 15 },
          { manhomcv: "3", tlineStep: "4.3", index: 16 },
          { manhomcv: "4", tlineStep: "", index: 17 },
          { manhomcv: "4", tlineStep: "5.1", index: 18 },
          { manhomcv: "4", tlineStep: "5.2", index: 19 },
          { manhomcv: "4", tlineStep: "5.3", index: 20 },
        ];

        oTimeLines.forEach((item: any) => {
          const startDate = dayjs(item.Begda, "YYYY-MM-DD").toDate();
          const endDate = dayjs(item.Endda, "YYYY-MM-DD").toDate();

          const mapping = timelineMapping.find((m) => m.manhomcv === item.Mahomcv && m.tlineStep === item.TlineShop);

          if (mapping) {
            oGMSModel.setProperty(`/TIMELINE/TL_StartDate${mapping.index}`, startDate);
            oGMSModel.setProperty(`/TIMELINE/TL_EndDate${mapping.index}`, endDate);
          }
        });
      },
      error: (error: any) => {
        console.error("Lỗi khi đọc dữ liệu timeline:", error);
      },
    });

    this.loadAttachments(Magms);

    this.loadApprovalMatrix(sPath4, filters, oGMSModel, "TOINIT_MT");
    this.loadApprovalMatrix(sPath5, filters, oGMSModel, "TOCDDP_MT");
    this.loadApprovalMatrix(sPath6, filters, oGMSModel, "TOCDDP2_MT");
    this.loadApprovalMatrix(sPath7, filters, oGMSModel, "TOCNCC_MT");
    this.loadApprovalMatrix(sPath8, filters, oGMSModel, "TOHD_MT");
  }

  /**
   * Load và map dữ liệu ma trận phê duyệt theo từng giai đoạn, đồng thời kiểm tra điều kiện submit
   */
  private loadApprovalMatrix(sOdataPath: string, filters: any, oGMSModel: JSONModel, sGiaiDoan: string) {
    const that = this;
    this.oDataModel.read(sOdataPath, {
      filters: filters,
      success: (oData: any) => {
        let readTOINIT_MT = oData.results;

        let MATRIX = createAprvMatrix(sGiaiDoan);
        for (let i = 0; i < MATRIX.length; i++) {
          const matrixItem = MATRIX[i];

          matrixItem["PreApprovers"] = [];

          if (i < readTOINIT_MT.length) {
            var newItem = { ...readTOINIT_MT[i] };
            Object.keys(newItem).forEach(function (key: string) {
              if (key.includes("Sign")) {
                if (newItem[key] && newItem[key] !== "") {
                  matrixItem["PreApprovers"].push({
                    key: key,
                    text: newItem[key],
                  });
                }
                if (that.aRequiredFields.includes("Sign")) {
                  if (matrixItem.bFieldsFilled) {
                    matrixItem.bFieldsFilled["Sign"] = matrixItem.bFieldsFilled["Sign"] || newItem[key].length > 0;
                    that.aFilledFields["Sign"] = that.aFilledFields["Sign"] || matrixItem.bFieldsFilled["Sign"];
                  }
                }
              } else if (key !== "__metadata") {
                setProperty(matrixItem, <keyof ApprovalLineType>key, newItem[key]);
              }
              if (that.aRequiredFields.includes(key)) {
                if (matrixItem.bFieldsFilled) {
                  matrixItem.bFieldsFilled[key] = newItem[key].length > 0;
                  that.aFilledFields[key] = that.aFilledFields[key] || matrixItem.bFieldsFilled[key];
                }
              }
            });
          }
        }

        if (sGiaiDoan == "TOINIT_MT") {
          let bAllFilled = true;
          Object.values(that.aFilledFields).forEach((value) => {
            bAllFilled = bAllFilled && value;
          });

          oGMSModel.setProperty(`/HEADER/submitable`, bAllFilled && this.Substatus !== "2");
        }

        oGMSModel.setProperty(`/APRVMATRIX/${sGiaiDoan}`, MATRIX);
      },
    });
  }

  /**
   * Load danh sách file đính kèm của GMS từ backend và bind vào model
   */
  private loadAttachments(Magms: string) {
    const sPath3 = "/ATTACH_FILESet";
    const filters: Filter[] = [new Filter("Magms", FilterOperator.EQ, Magms)];
    const oGMSModel = this.getModel("GoiMS");

    this.oFileModel.read(sPath3, {
      filters: filters,
      success: (oData: any) => {
        const attachments = oData.results.map((item: any) => {
          delete item.__metadata;
          return item;
        });

        oGMSModel.setProperty("/ATTACHMENTS", attachments);
        oGMSModel.refresh(true);
      },
      error: (error: any) => {
        MessageBox.error(error.responseText.match(/"value":"(.*?)"/)[1]);
      },
    });
  }

  /**
   * Chuyển về tab trước đó và cập nhật trạng thái nút điều hướng
   */
  public onPrevious() {
    const oTabbar = this.getControlById("tabGMS") as IconTabBar;
    const setSelectedKey = oTabbar.getSelectedKey();
    const key = parseInt(setSelectedKey) - 1;
    this.tap = key.toString();

    const iSelectedIndex = parseInt(setSelectedKey, 10);
    if (iSelectedIndex > 0) {
      this.selectedTabIndex = iSelectedIndex - 1;
      const sNewKey = this.selectedTabIndex.toString();
      oTabbar.setSelectedKey(sNewKey);
      this._updateButtonStates();
      if (this.checkTap === false) {
        this.getModel("checkButtonNext").setProperty("/check", true);
      }
    }
  }

  /**
   * Chuyển sang tab tiếp theo và kiểm soát trạng thái nút Next theo dữ liệu đã lưu
   */
  public onNext() {
    const tabBar = this.getControlById<IconTabBar>("tabGMS");
    const setSelectedKey = tabBar.getSelectedKey();
    parseInt(setSelectedKey);
    this.tap = parseInt(setSelectedKey + 1).toString();

    const iSelectedIndex = parseInt(setSelectedKey, 10);

    const checkVisibleTap = this.getModel("checkVisibleTap").getProperty("/check");
    if (checkVisibleTap) {
      this._tabCount = 5;
    } else {
      this._tabCount = 4;
    }

    if (iSelectedIndex < this._tabCount - 1) {
      this.selectedTabIndex = iSelectedIndex + 1;
      const sNewKey = this.selectedTabIndex.toString();
      tabBar.setSelectedKey(sNewKey);
      this._updateButtonStates();
      const statusButtonNext = this.getModel("buttonNextStatus").getProperty(`/status/${this.selectedTabIndex}/saved`);

      if (this.checkTap === false) {
        this.getModel("checkButtonNext").setProperty("/check", statusButtonNext);
      }
    }
  }

  /**
   * Xử lý live change input để validate dữ liệu, khóa/mở field và cập nhật điều kiện submit
   */
  private onInputLiveChange(event: any) {
    const input = <Input>event.getSource();

    let value = input.getValue();
    const isExclusive = value !== null && value !== undefined && value.length > 0;
    const aFieldGroupIds = input.getFieldGroupIds();
    const oGMSModel = this.getModel("GoiMS");

    if (aFieldGroupIds.length > 0) {
      const aEliteGroups = aFieldGroupIds.filter((item) => item.includes("eliteGroup"));

      if (aEliteGroups.length > 0) {
        const sFieldGroupId = aEliteGroups[0];

        const aControls = this.view.getControlsByFieldGroupId(sFieldGroupId);
        aControls.forEach((control: Control) => {
          if (control !== input && control instanceof Input) {
            control.setEnabled(!isExclusive);
          }
        });
      }

      const aRequredFields = aFieldGroupIds.filter((item) => item.includes("TOINIT_MT"));
      if (aRequredFields.length > 0) {
        var oMultiInput = event.getSource();
        var sColumnKey;
        var sRowPath;

        if (oMultiInput instanceof MultiInput) {
          var oTokenBinding = oMultiInput.getBinding("tokens");
          if (oTokenBinding) {
            sColumnKey = oTokenBinding.getPath();
          }
          var aRemovedTokens = event.getParameter("removedTokens");
          var tokens = oMultiInput.getTokens();
          if (aRemovedTokens.length > 0 && tokens.length === 1) {
            value = "";
          } else {
            value = tokens[0].getText();
          }
        } else {
          sColumnKey = input.getBindingContext("GoiMS")?.getPath();
          var sFilledPath;

          if (sColumnKey === "PreApprevers") {
            sFilledPath = sRowPath + "/bFieldsFilled/Sign";
          } else {
            sFilledPath = sRowPath + "/bFieldsFilled/" + sColumnKey;
          }

          if (value && value.trim() !== "") {
            oGMSModel.setProperty(sFilledPath, true);
          } else {
            oGMSModel.setProperty(sFilledPath, false);
          }

          const oData = <GMSBodyType>oGMSModel.getData();
          const aFilledFields =
            oData.APRVMATRIX?.TOCDDP_MT?.map((item) => {
              return item.bFieldsFilled;
            }) ?? [];

          let bAllFilled = true;

          this.aRequiredFields.forEach((key: string) => {
            let bColumnFilled = false;

            for (var i = 0; aFilledFields.length; i++) {
              const item = aFilledFields[i] ?? {};

              bColumnFilled = bColumnFilled || item[key];
            }
            bAllFilled = bAllFilled && bColumnFilled;
          });

          oGMSModel.setProperty(`/HEADER/submitable`, bAllFilled && this.Substatus !== "2");
        }
      }
    }
  }

  /**
   * Bật/tắt trạng thái enable theo giá trị MHSCG được chọn
   */
  private onChangeMHSCG(event: Select$ChangeEvent) {
    const model = this.getModel("checkEnable");
    const value = event.getParameter("selectedItem")?.getKey();
    if (value === "2") {
      model.setProperty("/check", true);
    } else {
      model.setProperty("/check", false);
    }
  }

  /**
   * Tìm kiếm GMS theo mã và load lại toàn bộ ma trận phê duyệt tương ứng
   */
  private searchGMS(event: SearchField$ChangeEvent) {
    const sPath4 = "/INIT_MTSet";
    const sPath5 = "/CDDP_MTSet";
    const sPath6 = "/CDDP2_MTSet";
    const sPath7 = "/CNCC_MTSet";
    const sPath8 = "/HD_MTSet";

    const value = event.getSource().getValue();
    const oGMSModel = this.getModel("GoiMS");
    const filters: Filter[] = [new Filter("Magms", FilterOperator.EQ, value)];

    if (value) {
      this.loadApprovalMatrix(sPath4, filters, oGMSModel, "TOINIT_MT");
      this.loadApprovalMatrix(sPath5, filters, oGMSModel, "TOCDDP_MT");
      this.loadApprovalMatrix(sPath6, filters, oGMSModel, "TOCDDP2_MT");
      this.loadApprovalMatrix(sPath7, filters, oGMSModel, "TOCNCC_MT");
      this.loadApprovalMatrix(sPath8, filters, oGMSModel, "TOHD_MT");
    }
  }

  /**
   * Thêm một dòng PR mới vào bảng và cập nhật số dòng hiển thị
   */
  private onAddNewRows() {
    const model = this.getModel("PR");
    const table = this.getControlById<Table>("TablePR");

    const rows = model.getProperty("/rows") || [];
    const rowCount = rows.length + 1 > 10 ? 10 : rows.length + 1;

    const newRows = [
      ...rows,
      {
        tenHangHoa: model.getProperty("/tenHangHoa"),
        materialGroup: model.getProperty("/EkgrpListSet"),
        gia: model.getProperty("/gia"),
        soLuong: model.getProperty("/soLuong"),
        DonVitinh: model.getProperty("/MeinsListSet"),
        nhomHH: model.getProperty("/EkgrpListSet"),
      },
    ];

    newRows.map((item: any, index: number) => (item.id = index));
    model.setProperty("/rows", newRows);
    model.refresh(true);
    table.setProperty("visibleRowCount", rowCount);
  }

  /**
   * Lưu danh sách các dòng được chọn trong bảng PR vào model
   */
  private selectionRows(event: Table$RowSelectionChangeEvent) {
    const model = this.getModel("tableItemSelect");
    const rowContext = event.getSource();
    const rowIndex = rowContext.getSelectedIndices();

    const rowSelected = rowIndex.map((item: any) => {
      const rowItem = rowContext.getContextByIndex(item);
      return rowItem?.getObject();
    });

    model.setProperty("/items", rowSelected);
  }

  /**
   * Xoá các dòng PR đã chọn sau khi người dùng xác nhận
   */
  private onDeleteRows() {
    MessageBox.confirm("Bạn có chắc chắn muốn xoá dòng này?", {
      title: "Xác nhận xoá",
      onClose: (action: any) => {
        if (action === MessageBox.Action.OK) {
          const table = this.getControlById<Table>("TablePR");
          const model = this.getModel("tableItemSelect");
          const model1 = this.getModel("PR");
          const arr = model.getProperty("/items");
          const arr1 = model1.getProperty("/rows");

          const newArr = arr1.filter((item: any) => !arr.some((item1: any) => item1.id === item.id));

          model1.setProperty("/rows", newArr);
          model1.refresh();
          const rowCount = newArr.length > 10 ? 10 : newArr.length;

          table.setProperty("visibleRowCount", rowCount);
        }
      },
      styleClass: "",
      initialFocus: MessageBox.Action.CANCEL,
      emphasizedAction: MessageBox.Action.OK,
    });
  }

  /**
   * Xóa giá trị hiển thị của ComboBox nếu không có key được chọn
   */
  public changeCombobox(event: ComboBox$SelectionChangeEvent) {
    let combobox = event.getSource();
    let selectedKey = combobox.getSelectedKey();

    if (!selectedKey) {
      combobox.setValue("");
    }
  }

  /**
   * Định dạng số lượng bằng cách loại bỏ phần thập phân .000
   */
  private fomarquantity(quantity: string) {
    if (!quantity) {
      return;
    }

    const result = quantity.replace(/\.000$/, "");
  }

  /**
   * Cập nhật tên GMS vào model khi người dùng thay đổi input
   */
  private changNameGMS(event: Input$ChangeEvent) {
    const name = event.getSource();
    this.getModel("GoiMS").setProperty("/HEADER/Tengms", name);
  }

  /**
   * Mở dialog chọn dữ liệu và lưu lại ID input đang thao tác
   */
  public async onOpenDialog(event: any) {
    this.curenInput = event.getSource().getId();

    if (!this.selectDialog) {
      this.selectDialog = await (<Promise<Dialog>>this.loadFragment({
        name: "sphinxjsc.com.sp1.view.fragments.selectDialog",
      }));

      this.getView()?.addDependent(this.selectDialog);
    }

    this.selectDialog.open();
  }

  /**
   * Đóng dialog chọn dữ liệu thứ nhất
   */
  public closeDialogSelect() {
    this.selectDialog.close();
  }

  /**
   * Gán giá trị được chọn từ dialog vào input tương ứng
   */
  public confim(event: any): void {
    const selectItem = event.getParameter("selectedItem");

    const selectData = selectItem.getBindingContext("PR")?.getProperty();

    if (this.curenInput) {
      (this.byId(this.curenInput) as any)?.setValue(`${selectData.Matkl}-${selectData.Wgbez}`);
    }
  }

  /**
   * Mở dialog chọn dữ liệu thứ hai và lưu ID input hiện tại
   */
  public async onOpenDialog2(event: any) {
    this.curenInput = event.getSource().getId();

    if (!this.selectDialog2) {
      this.selectDialog2 = await (<Promise<Dialog>>this.loadFragment({
        name: "sphinxjsc.com.sp1.view.fragments.selectDialog2",
      }));

      this.getView()?.addDependent(this.selectDialog2);
    }

    this.selectDialog2.open();
  }

  /**
   * Đóng dialog chọn dữ liệu thứ hai
   */
  public closeDialogSelect2() {
    this.selectDialog2.close();
  }

  /**
   * Gán tên hàng hóa được chọn từ dialog thứ hai vào input
   */
  public confim2(event: any): void {
    const selectItem = event.getParameter("selectedItem");

    const selectData = selectItem.getBindingContext("PR")?.getProperty();

    if (this.curenInput) {
      (this.byId(this.curenInput) as any)?.setValue(selectData.TenHangHoa);
    }
  }

  /**
   * Mở dialog chọn dữ liệu thứ ba và lưu ID input đang thao tác
   */
  public async onOpenDialog3(event: any) {
    this.curenInput = event.getSource().getId();

    if (!this.selectDialog3) {
      this.selectDialog3 = await (<Promise<Dialog>>this.loadFragment({
        name: "sphinxjsc.com.sp1.view.fragments.selectDialog3",
      }));

      this.getView()?.addDependent(this.selectDialog3);
    }

    this.selectDialog3.open();
  }

  /**
   * Đóng dialog chọn dữ liệu lần 3
   */
  public closeDialogSelect3() {
    this.selectDialog3.close();
  }

  /**
   * Xác nhận item được chọn, gán đơn vị tính (Meins) và reset trạng thái lỗi input
   */
  public confim3(event: any): void {
    const selectItem = event.getParameter("selectedItem");

    const selectData = selectItem.getBindingContext("PR")?.getProperty();

    if (this.curenInput) {
      const input = this.byId(this.curenInput) as any;
      (this.byId(this.curenInput) as any)?.setValue(`${selectData.Meins}`);
      input.setValueState("None");
    }
  }

  /**
   * Xác nhận item được chọn, gán nhóm mua hàng (Ekgrp) và reset trạng thái lỗi input
   */
  public confim4(event: any): void {
    const selectItem = event.getParameter("selectedItem");

    const selectData = selectItem.getBindingContext("PR")?.getProperty();

    if (this.curenInput) {
      const input = this.byId(this.curenInput) as any;
      (this.byId(this.curenInput) as any)?.setValue(`${selectData.Ekgrp}`);
      input.setValueState("None");
    }
  }

  /**
   * Xác nhận item được chọn, gán nhóm vật tư (Matkl) và reset trạng thái lỗi input
   */
  public confim5(event: any): void {
    const selectItem = event.getParameter("selectedItem");

    const selectData = selectItem.getBindingContext("PR")?.getProperty();

    if (this.curenInput) {
      const input = this.byId(this.curenInput) as any;
      (this.byId(this.curenInput) as any)?.setValue(`${selectData.Matkl}`);
      input.setValueState("None");
    }
  }

  /**
   * Tìm kiếm dữ liệu trong SelectDialog theo Ekgrp hoặc Eknam (OR condition)
   */
  public onSearchSelectDialog(event: any) {
    var value = event.getParameter("value");
    var filter = [
      new Filter("Ekgrp", FilterOperator.Contains, value),
      new Filter("Eknam", FilterOperator.Contains, value),
    ];

    var orFilter = new Filter({
      filters: filter,
      and: false,
    });

    var binding = event.event.getParameter("itemsBinding");
    binding.filter([orFilter]);
  }

  /**
   * Tìm kiếm SelectDialog theo nhóm vật tư (Matkl) hoặc mô tả vật tư (Wgbez)
   */
  public onSearchSelectDialog2(event: any) {
    var value = event.getParameter("value");
    var filter = [
      new Filter("Matkl", FilterOperator.Contains, value),
      new Filter("Wgbez", FilterOperator.Contains, value),
    ];

    var orFilter = new Filter({
      filters: filter,
      and: false,
    });

    var binding = event.event.getParameter("itemsBinding");
    binding.filter([orFilter]);
  }

  /**
   * Tìm kiếm SelectDialog theo đơn vị tính (Meins) hoặc mô tả đơn vị (Mseht)
   */
  public onSearchSelectDialog3(event: any) {
    var value = event.getParameter("value");
    var filter = [
      new Filter("Meins", FilterOperator.Contains, value),
      new Filter("Mseht", FilterOperator.Contains, value),
    ];

    var orFilter = new Filter({
      filters: filter,
      and: false,
    });

    var binding = event.event.getParameter("itemsBinding");
    binding.filter([orFilter]);
  }

  /**
   * Tự động tính và cập nhật thành tiền khi thay đổi giá hoặc số lượng
   */
  public onliveChange(event: any) {
    const input = event.getSource();
    const model = this.getModel("tong");
    var row = <TableRow>input.getParent();

    var context = row.getBindingContext("tong");
    var gia = context?.getProperty("gia");
    var sl = context?.getProperty("soluong");
    let total = gia * sl;
    model?.setProperty(context?.getPath() + "/ThanhtienTxt", this.formatNumber(total));
  }

  /**
   * Validate input khi nhập liệu: không rỗng và tối đa 50 ký tự
   */
  public livechange(event: any) {
    const input = event.getSource();
    const value = input.getValue();

    if (!value || value.trim() === "") {
      input.setValueState("Error");
      input.setValueStateText("Trường này không được để trống");
    } else if (value.length > 50) {
      input.setValueState("Error");
      input.setValueStateText("Không được nhập quá 50 ký tự");
    } else {
      input.setValueState("None");
      input.setValueStateText("");
    }
  }

  /**
   * Xóa giá trị input ngay khi người dùng thay đổi dữ liệu
   */
  public livechange1(event: any) {
    const value = event.getSource();
    value.setValue("");
  }

  /**
   * Chỉ cho phép nhập số lượng là số, tối đa 13 chữ số và tự động tính thành tiền
   */
  public livechangeSl(event: any) {
    const input = event.getSource();
    let value = input.getValue();
    const numberOnly = value.replace(/[^0-9]/g, "");

    const trimed = numberOnly.subString(0, 13);
    input.setValue(trimed);

    if (value.length === "0" || !/^\d{1,13}$/.test(value)) {
      input.setValueState("Error");
    } else {
      input.setValueState("None");
    }

    const row = input.getParent();
    const cell = row.getCells();
    let tong = 0;
    const soluong = cell[3].getValue();
    const gia = cell[5].getValue();
    const thanhtien = soluong * gia;
    const k = (tong += thanhtien);

    cell[6].setValue(thanhtien);
  }

  /** 
   * Chỉ cho phép nhập giá là số, tối đa 13 chữ số và cập nhật thành tiền theo số lượng
  */
  public livechangeGia(event: any) {
    const input = event.getSource();
    let value = input.getValue();
    const numberOnly = value.replace(/[^0-9]/g, "");

    const trimed = numberOnly.subString(0, 13);
    input.setValue(trimed);

    if (value.length === "0" || !/^\d{1,13}$/.test(value)) {
      input.setValueState("Error");
    } else {
      input.setValueState("None");
    }

    const row = input.getParent();
    const cell = row.getCells();
    let tong = 0;
    const soluong = parseFloat(cell[3].getValue().replace(/\.,/g, ""));
    const gia = parseFloat(cell[5].getValue().replace(/\.,/g, ""));
    const thanhtien = soluong * gia;
    const k = (tong += thanhtien);

    cell[6].setValue(thanhtien);
  }

  /**
   * Tính tổng tiền của tất cả dòng trong bảng và hiển thị vào ô tổng tiền
   */
  public onTongTien() {
    const table = this.byId("TablePR") as any;
    const item = table.getItems();
    let tong = 0;
    item.forEach((item: any) => {
      const cells = item.getCells();
      const thanhtien = parseFloat(cells[7].getValue());
      const k = (tong += thanhtien);
    });
    const input = this.getControlById<Input>("tongtien");
    input.setValue(tong.toFixed(2));
  }

  /**
   * Kiểm tra ngày bắt đầu và xử lý logic đếm ngày theo thông tin GMS
   */
  public onCountday() {
    console.log("ok");
    const oGMSModel = this.getModel("GoiMS");
    const magms = oGMSModel.getProperty("/HEADER/Magms");
    const datePicker = oGMSModel.getProperty("/TIMELINE/TL_StartDate1");
    const datePicker5 = oGMSModel.getProperty("/TIMELINE/TL_StartDate5");

    if (!datePicker) {
      MessageBox.error("Không được đê trống ngày bắt đầu Phê duyệ đầu bài chi tiết");

      return;
    }

    const timelineMapping = [
      { manhomcv: "5", tlineStep: "", dateIndex: 1 },
      { manhomcv: "5", tlineStep: "1.1", dateIndex: 2 },
      { manhomcv: "5", tlineStep: "1.2", dateIndex: 3 },
      { manhomcv: "5", tlineStep: "1.3", dateIndex: 4 },
      { manhomcv: "1", tlineStep: "", dateIndex: 5 },
      { manhomcv: "1", tlineStep: "2.1", dateIndex: 6 },
      { manhomcv: "1", tlineStep: "2.2", dateIndex: 7 },
      { manhomcv: "1", tlineStep: "2.3", dateIndex: 8 },
      { manhomcv: "2", tlineStep: "", dateIndex: 9 },
      { manhomcv: "2", tlineStep: "3.1", dateIndex: 10 },
      { manhomcv: "2", tlineStep: "3.2", dateIndex: 11 },
      { manhomcv: "2", tlineStep: "3.3", dateIndex: 12 },
      { manhomcv: "3", tlineStep: "", dateIndex: 13 },
      { manhomcv: "3", tlineStep: "4.1", dateIndex: 14 },
      { manhomcv: "3", tlineStep: "4.2", dateIndex: 15 },
      { manhomcv: "3", tlineStep: "4.3", dateIndex: 16 },
      { manhomcv: "4", tlineStep: "", dateIndex: 17 },
      { manhomcv: "4", tlineStep: "5.1", dateIndex: 18 },
      { manhomcv: "4", tlineStep: "5.2", dateIndex: 19 },
      { manhomcv: "4", tlineStep: "5.3", dateIndex: 20 },
    ];

    const formattedDate = datePicker ? dayjs(datePicker).format("YYYMMDD") : "";
    const formattedDate5 = dayjs(datePicker5).format("YYYYMMDD");

    let filters: Filter[];

    if (!datePicker) {
      filters = [
        new Filter("Magms", FilterOperator.EQ, magms),
        new Filter("TlineStep", FilterOperator.EQ, "2.1"),
        new Filter("Begda", FilterOperator.EQ, formattedDate5),
      ];
    } else {
      filters = [
        new Filter("Magms", FilterOperator.EQ, magms),
        new Filter(
          [new Filter("TlineStep", FilterOperator.EQ, "1.1"), new Filter("TlineStep", FilterOperator.EQ, "2.1")],
          false
        ),
        new Filter(
          [
            new Filter("Begda", FilterOperator.EQ, formattedDate),
            new Filter("Begda", FilterOperator.EQ, formattedDate5),
          ],
          false
        ),
      ];
    }

    const processTimelineData = (oData: any) => {
      const oTimelines = oData.results;

      if (!oTimelines || oTimelines.length === 0) {
        return;
      }

      oTimelines.forEach((item: any) => {
        const startDate = dayjs(item.Begda, "YYYY-MM-DD").toDate();
        const endDate = dayjs(item.Begda, "YYYY-MM-DD").toDate();

        const mapping = timelineMapping.find((m) => m.manhomcv === item.Manhomcv && m.tlineStep === item.TlineStep);

        if (mapping) {
          const index = mapping.dateIndex;
          oGMSModel.setProperty(`/TIMELINE/TL_StartDate${index}`, startDate);
          oGMSModel.setProperty(`/TIMELINE/TL_EndDate${index}`, endDate);
        }
      });
    };

    this.oDataModel.setUseBatch(false);
    this.oDataModel.read("/TLINESet", {
      filters: filters,
      success: processTimelineData,
      error: (error: any) => {
        MessageBox.error("Đã xảy ra lỗikhi đọc tài liệu timeline");
      },
    });
  }

  /**
   * Bật/tắt và hiển thị DatePicker theo giá trị phạm vi, xử lý cho cả View, Fragment và DOM fallback
   */
  private handleDatePickerVisibility(valuePhamvi: string): void {
    try {
      const specialDatePicker = ["TL_StartDate1", "TL_StartDate5"];
      for (let i = 0; i <= 25; i++) {
        ["TL_StartDate1", "TL_StartDate5"].forEach((prefix) => {
          const id = prefix + i;

          let datePicker = this.getView()?.byId(id) as DatePicker;

          if (!datePicker && this._oFragment) {
            datePicker = Fragment.byId(this._oFragment.getId(), id) as DatePicker;
          }

          if (!datePicker) {
            datePicker = sap.ui.getCore().byId(id) as DatePicker;
          }

          if (!datePicker) {
            const elements = document.querySelectorAll(`[id$='-${id}']`);
            if (elements.length > 0) {
              const fullId = elements[0].id;
              datePicker = sap.ui.getCore().byId(fullId) as DatePicker;
            }
          }

          if (datePicker) {
            if (valuePhamvi === "1") {
              if (specialDatePicker.includes(id)) {
                datePicker.setEnabled(true);
              } else {
                datePicker.setEnabled(false);
              }
            } else {
              datePicker.setEnabled(true);
              datePicker.setVisible(true);
            }
          } else {
            console.warn(`Không tìm thấy DatePicker: ${id}`);
          }
        });
      }
    } catch (error) {
      console.error(`Lỗi khi xử lý hiện thị DatePicker:`, error);
    }
  }

}
