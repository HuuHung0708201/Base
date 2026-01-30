import Dialog from "sap/m/Dialog";
import type Label from "sap/m/Label";
import type Engine from "sap/m/p13n/Engine";
import type FilterBar from "sap/ui/comp/filterbar/FilterBar";
import type SmartVariantManagement from "sap/ui/comp/smartvariants/SmartVariantManagement";
import type View from "sap/ui/core/mvc/View";
import type Router from "sap/ui/core/routing/Router";
import type TreeTable from "sap/ui/table/TreeTable";
import type Component from "../Component";
import Base from "./Base.controller";
import type ResourceBundle from "sap/base/i18n/ResourceBundle";
import type UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import PersonalizableInfo from "sap/ui/comp/smartvariants/PersonalizableInfo";
import { formatSAPDate, noop } from "../utils/shared";
import Filter from "sap/ui/model/Filter";
import type MultiInput from "sap/m/MultiInput";
import Token from "sap/m/Token";
import type { FilterPayload } from "../types/filter";
import type FilterGroupItem from "sap/ui/comp/filterbar/FilterGroupItem";
import type MultiComboBox from "sap/m/MultiComboBox";
import type Input from "sap/m/Input";
import type DatePicker from "sap/m/DatePicker";
import TextArea from "sap/m/TextArea";
import type ComboBox from "sap/m/ComboBox";
import type Select from "sap/m/Select";
import type { FilterBar$FilterChangeEventParameters } from "sap/ui/comp/filterbar/FilterBar";
import FilterOperator from "sap/ui/model/FilterOperator";
import type { SearchField$LiveChangeEvent } from "sap/m/SearchField";
import type ListBinding from "sap/ui/model/ListBinding";
import type { SelectOption } from "../types/utils";
import { ValueState } from "sap/ui/core/library";
import MessageBox from "sap/m/MessageBox";
import Button from "sap/m/Button";
import type { Link$PressEvent } from "sap/m/Link";
import type { InputBase$ChangeEvent } from "sap/m/InputBase";
import type Table from "sap/m/Table";
import type { GMS } from "../types/pages/main";
import VBox from "sap/m/VBox";
import Text from "sap/m/Text";
import Sorter from "sap/ui/model/Sorter";

interface PRItem {
  Magms: string;
  Banfn: string;
  Bnfpo: string;
  Erdat: string;
  StartDate: string;
  Loekz: string;
  Txz01: string;
  Matkl: string;
  Wgbez: string;
  Status: string;
  BanfnText: string;
}

/**
 * @namespace com.sphinxjsc.sp2.controller
 */
export default class Main extends Base {
  // #region khai báo biên
  private view: View;
  private table: TreeTable;
  private expandedLabel: Label;
  private snappedLabel: Label;
  private svm: SmartVariantManagement;
  private filterBar: FilterBar;
  private engine: Engine;
  private sort: boolean = true;

  private router: Router;
  private DialogPurchase: Dialog;
  private dialogHuyGMS: Dialog;
  private selectedTabIndex = 0;
  // #endregion

  public override onInit(): void {
    this.view = <View>this.getView();
    this.component = <Component>this.getOwnerComponent();

    this.router = (<UIComponent>this.getOwnerComponent()).getRouter();

    this.table = this.getControlById("tableGMS");
    this.sort = true;

    this.setModel(
      new JSONModel({
        selectedIndex: [],
      }),
      "PRItems"
    );

    this.setModel(new JSONModel({ rows: [] }), "tableGMS");

    const filterBar = this.getControlById<FilterBar>("filterBar");

    this.filterBar.addEventDelegate({
      onkeydown: (event: any) => {
        if (event.key === "Enter") {
          this.onSearch();
        }
      },
    });

    this.setModel(
      new JSONModel({
        PRType: [
          { key: "01", text: "Hợp đồng sự vụ" },
          { key: "02", text: "Hợp đồng nguyên tắc" },
          { key: "03", text: "Đơn mua hàng" },
          { key: "04", text: "Hợp đồng thuê địa điểm" },
        ],
        Status: [
          { key: "1", text: "Khởi tạo" },
          { key: "2", text: "Đang xử lý" },
          { key: "3", text: "Hoàn thành" },
          { key: "4", text: "Huỷ" },
        ],
      }),
      "searchHelp"
    );

    this.setModel(new JSONModel({ rows: [], sortCheck: true }), "tableGMS");
    this.setModel(new JSONModel({ value: "" }), "lydoHuy");

    this.getData([]);

    this.expandedLabel = this.getControlById<Label>("expandedLabel");
    this.snappedLabel = this.getControlById<Label>("snappedLabel");
    this.svm = this.getControlById<SmartVariantManagement>("svm");

    this.filterBar = this.getControlById("filterBar");
    this.addValidator();
    this.filterBar.registerFetchData(this.fetchData);
    this.filterBar.registerApplyData(this.applyData);
    this.filterBar.registerGetFiltersWithValues(this.getFiltersWithValues);

    this.svm.addPersonalizableControl(
      new PersonalizableInfo({
        type: "filterBar",
        keyName: "p13nPrTable",
        dataSource: "",
        control: this.filterBar,
      })
    );
    this.svm.initialise(noop, this.filterBar);
  }

  /**
   * Tách hàm bất đồng bộ
   */
  public async isAsyncInit() {
    this.resourceBundle = <ResourceBundle>await this.getResourceBundle();

    await this.dataLoaded;
  }

  /**
   * Đọc dữ liệu từ OData với các filter và gán kết quả vào model tableGMS
   */
  public getData(filters: Filter[]) {
    const table = this.getModel("tableGMS");
    const path: string = "/GMSListSet";

    this.oDataModel2.read(path, {
      filters: filters,
      success: (response: any) => {
        table.setProperty("/rows", response.results);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }

  /**
   * Gắn validator cho tất cả MultiInput trong FilterBar để tự động tạo token
   */
  private addValidator() {
    this.filterBar.getFilterGroupItems().forEach((groupItem) => {
      const control = groupItem.getControl();

      if (control?.isA<MultiInput>("sap.m.MultiInput")) {
        control.addValidator(this.tokenValidator);
      }
    });
  }

  /**
   * Tạo Token từ text người dùng nhập trong MultiInput
   */
  private tokenValidator = (args: { text: string }) => {
    const { text } = args;
    return new Token({ key: text, text });
  };

  /**
   * Thu thập dữ liệu từ tất cả FilterBar control và convert thành FilterPayload[]
   */
  private fetchData = () => {
    return this.filterBar.getAllFilterItems(false).reduce<FilterPayload[]>((acc, item: FilterGroupItem) => {
      const control = item.getControl();

      if (control) {
        let fieldData: string | string[] = "";

        if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
          fieldData = control.getSelectedKeys();
        } else if (control.isA<Input>("sap.m.Input")) {
          fieldData = control.getValue();
        } else if (control.isA<DatePicker>("sap.m.DatePicker")) {
          fieldData = control.getValue();
        } else if (control.isA<MultiInput>("sap.m.MultiInput")) {
          fieldData = control.getTokens().map((token) => token.getKey());
        } else if (control.isA<TextArea>("sap.m.TextArea")) {
          fieldData = control.getValue();
        } else if (control.isA<ComboBox | Select>(["sap.m.ComboBox", "sap.m.Select"])) {
          fieldData = control.getSelectedKey();
        }
        // Add more cases here // Add more cases here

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
   * Áp dữ liệu filter đã lưu vào lại các control tương ứng trong FilterBar
   */
  private applyData = (data: unknown) => {
    (<FilterPayload[]>data).forEach((item) => {
      const { groupName, fieldName, fieldData } = item;

      const control = this.filterBar.determineControlByName(fieldName, groupName);

      if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
        control.setSelectedKeys(<string[]>fieldData);
      } else if (control.isA<Input>("sap.m.Input")) {
        control.setValue(<string>fieldData);
      }
    });
  };

  /**
   * Lấy danh sách FilterGroupItem hiện đang có giá trị
   */
  private getFiltersWithValues = () => {
    return this.filterBar.getFilterGroupItems().reduce<FilterGroupItem[]>((acc, item) => {
      const control = item.getControl();

      if (control) {
        if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
          if (control.getSelectedKeys().length) {
            acc.push(item);
          }
        } else if (control.isA<Input>("sap.m.Input")) {
          if (control.getValue()) {
            acc.push(item);
          }
        }
      }

      return acc;
    }, []);
  };

  /**
   * Đánh dấu variant đã thay đổi khi người dùng chỉnh filter
   */
  public onFieldChange(event: FilterBar$FilterChangeEventParameters) {
    this.svm.currentVariantSetModified(true);
    this.filterBar.fireEvent("filterChange", event);
  }

  /**
   * Xử lý khi filter thay đổi để cập nhật label và table
   */
  public onFilterChange() {
    this.updateLabelsAndTable();
  }

  /**
   * Xử lý sau khi load variant để đồng bộ lại label và table
   */
  public onAfterVariantLoad() {
    this.updateLabelsAndTable();
  }

  /**
   * Cập nhật text label filter và bật overlay cho table
   */
  private updateLabelsAndTable() {
    const expandedText = this.filterBar.retrieveFiltersWithValuesAsTextExpanded();
    const snappedText = this.filterBar.retrieveFiltersWithValuesAsText();

    this.expandedLabel.setText(expandedText);
    this.snappedLabel.setText(snappedText);

    this.table.setShowOverlay(true);
  }

  /**
   * Thực hiện tìm kiếm dữ liệu GMS dựa trên các điều kiện filter (Status, PRCode, ngày tạo)
   */
  public onSearch() {
    const filters: any = [];
    const oPRCode = this.getControlById<MultiComboBox>("GMSStatus");
    const aTokens = oPRCode.getSelectedKeys();
    const aFiltersMutiComboBox = aTokens.map((item) => {
      return new Filter("Status", FilterOperator.EQ, item);
    });

    const input = this.getControlById<MultiInput>("PRCode");
    const tokensInput = input.getTokens();
    const filtersInput = tokensInput
      .map((token: Token) => token.getText())
      .filter((text: string) => text.length === 15)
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

    if (!sStartDate) {
      if (!sToDate && aFiltersMutiComboBox.length === 0) {
        const filter: Filter[] = [new Filter({ filters: filtersInput, and: false })];
        this.getData(filter);
      } else if (!sToDate && filtersInput.length === 0) {
        const filter: Filter[] = [new Filter({ filters: filtersInput, and: false })];
        this.getData(filter);
      } else if (filtersInput.length === 0 && aFiltersMutiComboBox.length === 0) {
        const filter: Filter[] = [new Filter("CreateDate", FilterOperator.EQ, sToDate)];
        this.getData(filter);
      } else if (!sToDate) {
        const filter: Filter[] = [
          new Filter({ filters: filtersInput, and: false }),
          new Filter({ filters: aFiltersMutiComboBox, and: false }),
        ];

        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      } else if (aFiltersMutiComboBox.length === 0) {
        const filter: Filter[] = [
          new Filter("CreateDate", FilterOperator.EQ, sToDate),
          new Filter({ filters: filtersInput, and: false }),
        ];
        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      } else if (filtersInput.length === 0) {
        const filter: Filter[] = [
          new Filter("CreateDate", FilterOperator.EQ, sToDate),
          new Filter({ filters: aFiltersMutiComboBox, and: false }),
        ];
        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      } else {
        const filter: Filter[] = [
          new Filter("CreateDate", FilterOperator.EQ, sToDate),
          new Filter({ filters: filtersInput, and: false }),
          new Filter({ filters: aFiltersMutiComboBox, and: false }),
        ];
        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      }
    } else if (aFiltersMutiComboBox.length === 0) {
      if (filtersInput.length === 0) {
        const filter: Filter[] = [
          new Filter("CreateDate", FilterOperator.GE, sStartDate),
          new Filter("CreateDate", FilterOperator.LE, sToDate),
        ];
        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      } else {
        const filter: Filter[] = [
          new Filter("CreateDate", FilterOperator.GE, sStartDate),
          new Filter("CreateDate", FilterOperator.LE, sToDate),
          new Filter({ filters: filtersInput, and: false }),
        ];
        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      }
    } else if (filtersInput.length === 0) {
      if (aFiltersMutiComboBox.length === 0) {
        const filter: Filter[] = [
          new Filter("CreateDate", FilterOperator.GE, sStartDate),
          new Filter("CreateDate", FilterOperator.LE, sToDate),
        ];
        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      } else {
        const filter: Filter[] = [
          new Filter("CreateDate", FilterOperator.GE, sStartDate),
          new Filter("CreateDate", FilterOperator.LE, sToDate),
          new Filter({ filters: aFiltersMutiComboBox, and: false }),
        ];
        const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
        this.getData(andFilter);
      }
    } else {
      const filter: Filter[] = [
        new Filter("CreateDate", FilterOperator.GE, sStartDate),
        new Filter("CreateDate", FilterOperator.LE, sToDate),
        new Filter({ filters: aFiltersMutiComboBox, and: false }),
        new Filter({ filters: filtersInput, and: false }),
      ];
      const andFilter: Filter[] = [new Filter({ filters: filter, and: true })];
      this.getData(andFilter);
    }
    this.table.setShowOverlay(false);
  }

  /**
   * Tìm kiếm nhanh GMS theo tên hoặc mã GMS khi người dùng nhập vào SearchField
   */
  public onSearchTenGMS(event: SearchField$LiveChangeEvent) {
    const table = this.getControlById("tableGMS");
    const input = event.getSource().getValue();
    const filters: Filter[] = [
      new Filter("Tengms", FilterOperator.Contains, input),
      new Filter("Magms", FilterOperator.Contains, input),
    ];
    const andFilter: Filter[] = [new Filter({ filters: filters, and: true })];

    const binding = <ListBinding>table?.getBinding("items");
    if (input) {
      binding?.filter(filters);
    } else {
      binding?.filter([]);
    }
  }

  /**
   * Thu gọn toàn bộ các node trong TreeTable
   */
  public onCollapseAll() {
    this.table.collapseAll();
  }

  /**
   * Mở rộng toàn bộ các node trong TreeTable đến mức sâu tối đa
   */
  public onExpandAll() {
    this.table.expandToLevel(1998);
  }

  /**
   * Formatter chuyển trạng thái GMS sang ValueState để hiển thị màu sắc
   */
  public statusStateFormatter(value: string | null) {
    const searchHelpModel = this.getModel("searchModel");

    if (!value) return "";

    const items = <SelectOption[]>searchHelpModel.getProperty("/Status");

    const item = items.find((item) => item.key === value);

    switch (item?.key) {
      case "01":
        return ValueState.Information;
      case "02":
        return ValueState.Success;
      case "03":
        return ValueState.Information;
      case "04":
        return ValueState.Error;
      default:
        return ValueState.None;
    }
  }

  /**
   * Formatter chuyển trạng thái GMS sang icon tương ứng
   */
  public statusIconFormatter(value: string | null) {
    const searchHelpModel = this.getModel("searchModel");

    if (!value) return "";

    const items = <SelectOption[]>searchHelpModel.getProperty("/Status");

    const item = items.find((item) => item.key === value);

    switch (item?.key) {
      case "01":
        return "sap-icon://information";
      case "02":
        return "sap-icon://sys-enter-2";
      case "03":
        return "sap-icon://information";
      case "04":
        return "sap-icon://error";
      default:
        return "";
    }
  }

  /**
   * Mở dialog tạo gói mua sắm mới sau khi kiểm tra các PR Item được chọn
   */
  public onOpenDialogNewPurchase() {
    const table = <TreeTable>this.getView()?.byId("prTable");
    const indexSelected = table.getSelectedIndices();

    indexSelected.forEach((index) => {
      const context = table.getContextByIndex(index);

      if (context) {
        const rowData = context.getObject() as PRItem;

        if (rowData.Magms) {
          MessageBox.error("PR Item đã tạo gói mua sắm");
          return;
        }
      }
    });

    if (this.DialogPurchase) {
      const button = this.getControlById<Button>("btnSaveGMS");
      button.setText("Tạo gói mua sắm");
      this.toggleButton("btnSaveGMS", true);
      this.DialogPurchase.open();
    }
  }

  /**
   * Đóng dialog tạo gói mua sắm
   */
  public onClosePurchaseDialog() {
    this.DialogPurchase.close();
  }

  /**
   * Lấy danh sách chi tiết GMS từ OData và bind vào model tableGMS
   */
  private detailGms() {
    const detailModel = this.getModel("tableGMS");

    const pathDetail = "/GMSListSet";
    this.oDataModel2.read(pathDetail, {
      success: (oData: any) => {
        detailModel.setProperty("/rows", oData.results);
      },
    });
  }

  /**
   * Điều hướng sang trang chi tiết GMS khi click vào Link
   */
  public navGMSDetail(event: Link$PressEvent) {
    const link = event.getSource();
    const text = link.getText();
    this.router.navTo("RouterGMS", { Magms: text });
  }

  /**
   * Reset lý do huỷ và đóng dialog huỷ GMS
   */
  private closeDialogHuyGMS() {
    const value = this.getModel("lyDoHuy");
    value.setProperty("/value", "");
    this.dialogHuyGMS.close();
  }

  /**
   * Validate input lý do huỷ GMS khi người dùng thay đổi nội dung
   */
  public onchange(event: InputBase$ChangeEvent) {
    const input = <TextArea>this.byId("inputHuyGMS");
    const value = this.getModel("lyDoHuy");
    const valueInput = event.getSource().getValue();

    if (!valueInput) {
      input.setValueState(ValueState.Error);
      input.setValueStateText("this fied is required");
    } else {
      input.setValueState("None");
    }
  }

  /**
   * Điều hướng sang trang chi tiết GMS khi chọn một dòng trong bảng
   */
  public navRowGMSdetail(event: any) {
    const item = event.getParameter("listItem").getBindingContext("tableGMS").getObject();

    this.router.navTo("RouterGMS", { Magms: item.Magms });
  }

  /**
   * Bật/tắt nút huỷ dựa trên trạng thái chọn dòng trong bảng
   */
  public onSelectRow() {
    const control = this.getControlById<Table>("tableGMS");
    const selected = control.getSelectedItems().length > 0;
    this.getControlById<Button>("btnHuy").setEnabled(selected);
  }

  /**
   * Mở dialog huỷ GMS và kiểm tra trạng thái gói mua sắm trước khi huỷ
   */
  public onOpenDialogHuyGMS() {
    const table = this.getControlById<Table>("tableGMS");
    const selectIndex = <GMS>table.getSelectedItem().getBindingContext("tableGMS")?.getObject();
    this.Magms = selectIndex.Magms;

    if (selectIndex.Status === "4") {
      MessageBox.error(`Gói mua sắm ${selectIndex.Magms} đã huỷ, vui lòng chọn gói mua sắm khác!`);
      return;
    }

    if (!this.dialogHuyGMS) {
      this.dialogHuyGMS = new Dialog({
        contentWidth: "800px",
        contentHeight: "200px",
        type: "Message",
        state: ValueState.Warning,
        title: "Xác nhận huỷ",
        content: new VBox({
          items: [
            new Text({ text: "Xác nhận huỷ gói mua sắm?" }),
            new Text({
              id: this.createId("titleHuyGMs"),
              text: `Mã gói mua sắm ${this.Magms}`,
            }),
            new TextArea({
              id: this.createId("inputHuyGMS"),
              placeholder: "Nhập lý do huỷ",
              liveChange: this.onchange.bind(this),
              width: "100%",
              height: "100px",
              value: "{lyDoHuy>/value}",
            }),
          ],
        }),
        beginButton: new Button({
          text: "Xác nhận",
          type: "Emphasized",
          press: () => {
            const table = this.getControlById<Table>("tableGMS");
            const text = this.getModel("lyDoHuy").getProperty("/value");
            const input = this.getControlById<TextArea>("inputHuyGMS");
            if (!text) {
              input.setValueState("Error");
              input.setValueStateText("this fied is required");
              return;
            }
            table.setBusy(true);
            this.oDataModel2.update(
              `/GMSHeaderSet(Magms='${this.Magms}'),Wiid=''`,
              {
                Status: "4",
                CancelText: `${text}`,
              },
              {
                success: async (data: any, response: any) => {
                  table.setBusy(false);
                  const mess = response.headers.message;
                  if (mess === "Error") {
                    MessageBox.error("Huỷ gói mua sắm thất bại!");
                  } else {
                    MessageBox.success("Huỷ gói mua sắm thành coong");
                    await this.getData([]);
                    table.removeSelections(true);
                    this.onSelectRow(); // Removed because the method does not exist
                  }
                },
                error: (error: Error) => {
                  MessageBox.error("Huỷ gói mua sắm thất bại");
                  table.setBusy(false);
                },
              }
            );
            const control = this.getControlById<Text>("titleHuyGMS");
            control.setText(`Mã gói mua sắm: ${this.Magms}`);
            this.view.addDependent(this.dialogHuyGMS);
            this.closeDialogHuyGMS();
          },
        }),
      });
    }
  }

  /**
   * Sắp xếp danh sách GMS theo ngày tạo (CreateDate) tăng/giảm dần
   */
  private sortGMS() {
    const table = this.getControlById<Table>("tableGMS");
    const binding = table?.getBinding("items") as ListBinding;
    const sorter = new Sorter("CreateDate", this.sort);
    binding.sort(sorter);
    this.sort = !this.sort;
  }
}
