import type View from "sap/ui/core/mvc/View";
import type Component from "../Component";
import type TreeTable from "sap/ui/table/TreeTable";
import type Label from "sap/m/Label";
import type SmartVariantManagement from "sap/ui/comp/smartvariants/SmartVariantManagement";
import type FilterBar from "sap/ui/comp/filterbar/FilterBar";
import Engine from "sap/m/p13n/Engine";
import type Router from "sap/ui/core/routing/Router";
import type Dialog from "sap/m/Dialog";
import Base from "./Base.controller";
import type UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import PersonalizableInfo from "sap/ui/comp/smartvariants/PersonalizableInfo";
import { noop } from "../utils/shared";
import type { FilterPayload } from "../types/filter";
import type FilterGroupItem from "sap/ui/comp/filterbar/FilterGroupItem";
import type MultiComboBox from "sap/m/MultiComboBox";
import type Input from "sap/m/Input";
import type DatePicker from "sap/m/DatePicker";
import type MultiInput from "sap/m/MultiInput";
import type TextArea from "sap/m/TextArea";
import type Select from "sap/m/Select";
import type ComboBox from "sap/m/ComboBox";
import Token from "sap/m/Token";
import type { FilterBar$FilterChangeEventParameters } from "sap/ui/comp/filterbar/FilterBar";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import type ListBinding from "sap/ui/model/ListBinding";
import type { SearchField$LiveChangeEvent } from "sap/m/SearchField";
import type { SelectOption } from "../types/utils";
import { ValueState } from "sap/ui/core/library";
import type { Link$PressEvent } from "sap/m/Link";
import type { ODataResponse } from "../types/odata";

/**
 * @namespace com.sphinxjsc.sp3.controller
 */
export default class Main extends Base {
  // #region Tạo biến
  private view: View;
  private component: Component;
  private table: TreeTable;
  private expandedLabel: Label;
  private snappedLabel: Label;
  private svm: SmartVariantManagement;
  private filterBar: FilterBar;
  private engine: Engine;
  private sort: boolean = true;

  private router: Router;
  private DialogPurchase: Dialog;

  private selectedTabIndex = 0;
  // #endregion

  public override onInit(): void {
    this.isAsyncinit();

    this.view = <View>this.getView();
    this.component = <Component>this.getOwnerComponent();

    this.router = (<UIComponent>this.getOwnerComponent()).getRouter();
    this.table = this.getControlById("prTable");

    this.setModel(new JSONModel({ rows: [] }), "listGMS");

    this.setModel(
      new JSONModel({
        PRType: [
          { key: "01", text: "Hợp đồng sự vụ" },
          { key: "02", text: "Hợp đồng nguyên tắc" },
          { key: "03", text: "Đơn mua hàng" },
          { key: "04", text: "Hợp đồng thuê địa điểm" },
        ],
        Status: [
          { key: "1", text: "Mới tạo" },
          { key: "2", text: "Đang xử lý" },
          { key: "3", text: "Hoàn thành" },
          { key: "4", text: "Huỷ" },
        ],
        HTMS: [
          { key: "1", text: "QT03 Báo gía cạnh tranh" },
          { key: "2", text: "QT03 Chào gía cạnh tranh" },
          { key: "3", text: "QT04 Đấu thầu hạn chế" },
          { key: "4", text: "QT04 Đấu thầu rộng rãi" },
          { key: "5", text: "Chỉ định đối tác/Chỉ định thầu" },
        ],
        HSCG: [
          { key: "1", text: "Mở chào giá 1 túi hồ sơ" },
          { key: "2", text: "Mở chào giá 2 túi hồ sơ" },
        ],
        PTMS: [
          { key: "1", text: "Phương thức mua sắm đơn giản" },
          { key: "2", text: "Phương thức mua sắm phức tạp" },
          { key: "3", text: "Phương thức mua sắm rất phức tạp" },
        ],
      }),
      "searchHelp"
    );

    this.getListGmsandSearch();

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

    this.engine = Engine.getInstance();
  }

  /**
   * Tách bất đồng bộ thành hàm riêng
   */
  public async isAsyncinit() {
    await this.dataLoaded;
  }

  public override onExit(): void | undefined { }

  public onRefresh() { }

  /**
   * Thu thập toàn bộ giá trị filter từ FilterBar và trả về dưới dạng payload chuẩn
   */
  private fetchData = () => {
    return this.filterBar
      .getAllFilterItems(false)
      .reduce<FilterPayload[]>((acc, item: FilterGroupItem) => {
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
          } else if (
            control.isA<ComboBox | Select>(["sap.m.ComboBox", "sap.m.Select"])
          ) {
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
   * Áp lại dữ liệu filter đã lưu vào các control tương ứng trong FilterBar
   */
  private applyData = (data: unknown) => {
    (<FilterPayload[]>data).forEach((item) => {
      const { groupName, fieldName, fieldData } = item;

      const control = this.filterBar.determineControlByName(
        fieldName,
        groupName
      );

      if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
        control.setSelectedKeys(<string[]>fieldData);
      } else if (
        control.isA<ComboBox | Select>(["sap.m.ComboBox", "sap.m.Select"])
      ) {
        control.setSelectedKey(<string>fieldData);
      } else if (control.isA<MultiInput>("sap.m.MultiInput")) {
        const tokens = (<string[]>fieldData).map(
          (item) => new Token({ key: item, text: item })
        );

        control.setTokens(tokens);
      } else if (
        control.isA<Input | TextArea>(["sap.m.Input", "sap.m.TextArea"])
      ) {
        control.setValue(<string>fieldData);
      } else if (control.isA<DatePicker>("sap.m.DatePicker")) {
        control.setValue(<string>fieldData);
      }
    });
  };

  /**
   * Lấy danh sách các FilterGroupItem hiện đang có giá trị được nhập/chọn
   */
  private getFiltersWithValues = () => {
    return this.filterBar
      .getFilterGroupItems()
      .reduce<FilterGroupItem[]>((acc, item) => {
        const control = item.getControl();

        if (control) {
          if (control.isA<MultiComboBox>("sap.m.MultiComboBox")) {
            if (control.getSelectedKeys().length) {
              acc.push(item);
            }
          } else if (
            control.isA<ComboBox | Select>(["sap.m.ComboBox", "sap.m.Select"])
          ) {
            if (control.getSelectedKey()) {
              acc.push(item);
            }
          } else if (control.isA<MultiInput>("sap.m.MultiComboBox")) {
            if (control.getTokens().map((token) => token.getKey())) {
              acc.push(item);
            }
          } else if (
            control.isA<Input | TextArea>(["sap.m.Input", "sap.m.TextArea"])
          ) {
            if (control.getValue()) {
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
   * Gắn validator cho tất cả MultiInput trong FilterBar để tự động tạo Token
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
   * Validator chuyển text người dùng nhập thành Token cho MultiInput
   */
  private tokenValidator = (args: { text: string }) => {
    const { text } = args;
    return new Token({ key: text, text });
  };

  /**
   * Đánh dấu variant đã bị thay đổi và phát sự kiện filterChange khi field thay đổi
   */
  public onFieldChange(event: FilterBar$FilterChangeEventParameters) {
    this.svm.currentVariantSetModified(true);
    this.filterBar.fireEvent("filterChange", event);
  }

  /**
   * Cập nhật label hiển thị filter và trạng thái bảng khi filter thay đổi
   */
  public onFilterChange() {
    this.updateLabelsAndTable();
  }

  /**
   * Cập nhật label hiển thị filter và bảng sau khi load xong variant
   */
  public onAfterVariantLoad() {
    this.updateLabelsAndTable();
  }

  /**
   * Đồng bộ text filter (expanded/snapped) lên label và bật overlay cho bảng
   */
  private updateLabelsAndTable() {
    const expandedText =
      this.filterBar.retrieveFiltersWithValuesAsTextExpanded();
    const snappedText = this.filterBar.retrieveFiltersWithValuesAsText();

    this.expandedLabel.setText(expandedText);
    this.snappedLabel.setText(snappedText);

    this.table.setShowOverlay(true);
  }

  /**
   * Tạo và áp dụng filter tìm kiếm theo trạng thái, nghiệp vụ và người tạo cho danh sách GMS
   */
  public onSearch() {
    const filters: any = [];
    const status = this.getControlById<MultiComboBox>("trangThai");
    const HTMSGMS = this.getControlById<MultiComboBox>("HTMSGMS");
    const HSCGGMS = this.getControlById<MultiComboBox>("HSCGGMS");
    const PTMSGMS = this.getControlById<MultiComboBox>("PTMSGMS");
    const ntk = this.getControlById<Input>("NTK");

    const selectStatus = status.getSelectedKeys();
    const selectHTMSGMS = HTMSGMS.getSelectedKeys();
    const selectHSCGGMS = HSCGGMS.getSelectedKeys();
    const selectPTMSGMS = PTMSGMS.getSelectedKeys();
    const valueNtk = ntk.getValue().trim();

    if (selectStatus.length > 0) {
      selectStatus.forEach((item) => {
        filters.push(new Filter("Status", FilterOperator.EQ, item));
      });
    }

    if (selectHTMSGMS.length > 0) {
      selectHTMSGMS.forEach((item) => {
        filters.push(new Filter("Htms", FilterOperator.EQ, item));
      });
    }

    if (selectHSCGGMS.length > 0) {
      selectHSCGGMS.forEach((item) => {
        filters.push(new Filter("Hscg", FilterOperator.EQ, item));
      });
    }

    if (selectPTMSGMS.length > 0) {
      selectPTMSGMS.forEach((item) => {
        filters.push(new Filter("Ptms", FilterOperator.EQ, item));
      });
    }

    if (valueNtk) {
      filters.push(
        new Filter("CreateBy", FilterOperator.EQ, valueNtk.toUpperCase())
      );
    }

    const list = this.byId("listGms");
    const binding = <ListBinding>list?.getBinding("items");
    binding?.filter(filters);
  }

  /**
   * Tìm kiếm nhanh GMS theo tên hoặc mã trong bảng khi người dùng nhập
   */
  public onSearchTenGMS(event: SearchField$LiveChangeEvent) {
    const table = this.getControlById("tableGMS");
    const input = event.getSource().getValue();
    const filters: Filter[] = [
      new Filter("Tengms", FilterOperator.Contains, input),
      new Filter("Magms", FilterOperator.Contains, input),
    ];
    const filter: Filter[] = [new Filter({ filters: filters, and: true })];

    const binding = <ListBinding>table?.getBinding("items");
    if (input) {
      binding?.filter(filter);
    } else {
      binding?.filter([]);
    }
  }

  /**
   * Thu gọn toàn bộ các node trong bảng dạng cây
   */
  public onCollapseAll() {
    this.table.collapseAll();
  }

  /**
   * Mở rộng toàn bộ các node trong bảng dạng cây đến mức tối đa
   */
  public onExpandAll() {
    this.table.expandToLevel(1998);
  }

  /**
   * Format ValueState hiển thị theo mã trạng thái GMS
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
   * Format icon hiển thị theo mã trạng thái GMS
   */
  public statusIconFormatter(value: string | null) {
    const searchHelpModel = this.getModel("searchHelp");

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
   * Đóng dialog mua sắm GMS
   */
  public onClosePurchaseDialog() {
    this.DialogPurchase.close();
  }

  /**
   * Điều hướng sang trang chi tiết GMS từ link được click
   */
  public navGMSDetail(event: Link$PressEvent) {
    const link = event.getSource();
    const text = link.getText();

    this.router.navTo("RouterGMS", { Magms: text });
  }

  /**
   * Chuyển mã trạng thái sang chuỗi ValueState tương ứng
   */
  public getStatus(status: string) {
    if (status === "1") {
      return "Information";
    }
    if (status === "2") {
      return "Warning";
    }
    if (status === "3") {
      return "Success";
    }
    return "Error";
  }

  /**
   * Lấy danh sách GMS từ OData và bind vào model để hiển thị và tìm kiếm
   */
  public getListGmsandSearch() {
    const path = "/GMSListSet";
    const listGms = this.getModel("listGMS");
    this.oDataModel3.setUseBatch(false);
    this.oDataModel3.read(path, {
      success: (repsonse: ODataResponse) => {
        listGms.setProperty("/rows", repsonse.results);
      },
      error: (err: Error) => {
        console.log(err);
      },
    });
  }

  /**
   * Điều hướng sang màn hình GMS khi chọn một item trong danh sách
   */
  public navGMS(event: any) {
    const item = event
      .getParameter("listItem")
      .getBindingContext("listGMS")
      .getObject();

    this.router.navTo("RouteGMS", { Magms: item.Magms });
  }
}
