import Formatter from "com/sphinxjsc/sp4/utils/Formatter";
import type ResourceBundle from "sap/base/i18n/ResourceBundle";
import type Control from "sap/ui/core/Control";
import UI5Element from "sap/ui/core/Element";
import Controller from "sap/ui/core/mvc/Controller";
import type View from "sap/ui/core/mvc/View";
import syncStyleClass from "sap/ui/core/syncStyleClass";
import UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import Model from "sap/ui/model/Model";
import ODataModel from "sap/ui/model/odata/v2/ODataModel";
import ResourceModel from "sap/ui/model/resource/ResourceModel";
import type Component from "../Component";
import Messaging from "sap/ui/core/Messaging";
import { Salary } from "../utils/dataTypes/Number";
import { FieldId, Phone } from "../utils/dataTypes/String";
import { URLHelper } from "sap/m/library";
import type { Dict } from "../types/utils";
import PropertyBinding from "sap/ui/model/PropertyBinding";
import type Input from "sap/m/Input";
import type MultiInput from "sap/m/MultiInput";
import type ComboBox from "sap/m/ComboBox";
import type MultiComboBox from "sap/m/MultiComboBox";
import type { BindingTarget } from "../types/control";
import SimpleType from "sap/ui/model/SimpleType";
import type InputBase from "sap/m/InputBase";
import Message from "sap/ui/core/message/Message";
import BusyIndicator from "sap/ui/core/BusyIndicator";
import type Dialog from "sap/m/Dialog";
import { ValueState } from "sap/ui/core/library";
import DatePicker from "sap/m/DatePicker";
import type { ODataBatchChangeError, ODataBatchChangeResponse } from "../types/odata";
import type Button from "sap/m/Button";
import Fragment from "sap/ui/core/Fragment";
import MessageBox from "sap/m/MessageBox";
import type TreeTable from "sap/ui/table/TreeTable";
import { formatSAPDateDash } from "../utils/shared";
import ValidateException from "sap/ui/model/ValidateException";
import type Select from "sap/m/Select";

export const serviceUrl: string = "/sap/opu/odata/sap/ZODATA_MSTT_SP1_SRV";
export const serviceUrl2: string = "/sap/opu/odata/sap/ZODATA_MSTT_SP2_SRV";
export const serviceUrl3: string = "/sap/opu/odata/sap/ZODATA_MSTT_SP3_SRV";
export const serviceUrl5: string = "/sap/opu/odata/sap/ZODATA_MSTT_SP5_SRV";

/**
 * @namespace com.sphinxjsc.sp4.controller
 */
export default class Base extends Controller {
  public formatter = Formatter;
  public dataType = {
    Salary,
    FieldId,
    Phone,
  };

  protected component: Component;
  protected resourceBundle: ResourceBundle;
  protected oDataModel: ODataModel;
  protected csrfToken: string | undefined;

  protected oDataModel2: ODataModel;
  protected csrfToken2: string | undefined;

  protected oDataModel3: ODataModel;
  protected csrfToken3: string | undefined;

  protected oDataModel4: ODataModel;
  protected csrfToken4: string | undefined;

  protected HTMS: any[];

  protected Magms: string | null = null;
  protected FileName: string | null = null;
  protected Manhomcv: string | null = null;
  protected Mancc: string | null = null;
  protected dataLoaded: Promise<void>;
  protected oMM = Messaging;

  protected userLocale: string = "vi-VN";
  protected Matkl: string | null = null;

  public override onInit() {
    this.oDataModel = new ODataModel(serviceUrl, {
      tokenHandling: true,
      useBatch: false,
    });

    this.oDataModel2 = new ODataModel(serviceUrl2, {
      tokenHandling: true,
      useBatch: false,
    });

    this.csrfToken2 = this.oDataModel2.getSecurityToken();
    this.oDataModel3 = new ODataModel(serviceUrl3, {
      tokenHandling: true,
      useBatch: false,
    });
    this.csrfToken3 = this.oDataModel3.getSecurityToken();
    this.oDataModel4 = new ODataModel(serviceUrl5, {
      tokenHandling: true,
      useBatch: false,
    });
    this.csrfToken4 = this.oDataModel4.getSecurityToken();

    this.dataLoaded = new Promise((resolve, reject) => {
      this.oDataModel.read("/HTMS_MDSet", {
        success: (oData: any) => {
          this.HTMS = oData.result;
          resolve();
        },
        error: (error: any) => {
          reject(error);
        },
      });
    });
  }

  public controlTypes: string[] = [
    "sap.m.Input",
    "sap.m.ComboBox",
    "sap.m.Select",
    "sap.m.MultiComboBox",
    "sap.m.MultiInput",
    "sap.m.DatePicker",
  ];

  protected getRouter() {
    return UIComponent.getRouterFor(this);
  }

  protected getModel<T = JSONModel>(name?: string) {
    return this.getView()?.getModel(name) as T;
  }

  protected setModel(model: Model, name?: string) {
    this.getView()?.setModel(model, name);
  }

  protected getGlobalModel() {
    return this.getComponentModel("global");
  }

  protected getControlById<T = UI5Element>(id: string) {
    return this.getView()?.byId(id) as T;
  }

  protected getControlId<T = string>(control: UI5Element): T;
  // eslint-disable-next-line no-dupe-class-members
  protected getControlId<T = string | null>(control?: UI5Element): T;
  // eslint-disable-next-line no-dupe-class-members
  protected getControlId<T = string | null>(control?: UI5Element) {
    if (!control) return null;
    return this.getView()?.getLocalId(control.getId()) as T;
  }

  protected reload() {
    // eslint-disable-next-line fiori-custom/sap-no-location-reload
    window.location.reload();
  }

  protected getResourceBundle() {
    const resourceModel = <ResourceModel>this.getComponent().getModel("i18n");
    return <ResourceBundle>resourceModel.getResourceBundle();
  }

  protected getBundleText(i18nKey: string, placeholders?: string[]) {
    return this.getResourceBundle().getText(i18nKey, placeholders) || i18nKey;
  }

  protected getComponent() {
    return this.getOwnerComponent() as Component;
  }

  protected getComponentModel<T = ODataModel>(name?: string) {
    return this.getComponent().getModel(name) as T;
  }

  protected setComponentModel(model: Model, name?: string) {
    this.getComponent().setModel(model, name);
  }

  protected getMetadataLoaded() {
    return this.getComponentModel().metadataLoaded();
  }

  protected attachControl(control: Control) {
    const view = <View>this.getView();

    const styleClass = this.getComponent().getContentDensityClass();

    syncStyleClass(styleClass, view, control);

    view.addDependent(control);
  }

  protected async loadView<T extends Control>(viewName: string) {
    const fragment = <Promise<T>>this.loadFragment({
      name: `${this.getAppID()}.view.fragments.${viewName}`,
    });

    fragment
      .then((control) => {
        this.attachControl(control);
      })
      .catch((error) => {
        console.log(error);
      });

    return fragment;
  }

  protected getAppID() {
    return <string>this.getComponent().getManifestEntry("/sap.app/id");
  }

  protected getControlName<T extends Control>(control: T): string {
    return control.getMetadata().getName();
  }

  protected isControl<T extends Control>(control: unknown, name: string): control is T {
    return this.getControlName(<Control>control) === name;
  }

  // Code thêm
  protected navigate(url: string, newWindow?: boolean) {
    URLHelper.redirect(url, newWindow);
  }

  protected navigateTo(route: string) {
    void this.getRouter().getTargets()?.display(route);
  }

  protected getBindingTarget<T extends Dict>(source: Control) {
    let binding: PropertyBinding | null = null;

    if (source.isA<Input | MultiInput>("sap.m.Input")) {
      if (source.isA<MultiInput>("sap.m.MultiInput")) {
        binding = <PropertyBinding>source.getBinding("tokens");
      } else {
        binding = <PropertyBinding>source.getBinding("value");
      }
    } else if (source.isA<ComboBox>(["sap.m.ComboBox", "sap.m.Select"])) {
      binding = <PropertyBinding>source.getBinding("selectedKey");
    } else if (source.isA<MultiComboBox>("sap.m.MultiComboBox")) {
      binding = <PropertyBinding>source.getBinding("selectedKeys");
    } else if (source.isA("sap.m.DatePicker")) {
      binding = <PropertyBinding>source.getBinding("value");
    }

    const context = binding?.getContext();

    const value: BindingTarget<T> = {
      name: binding?.getPath() ?? "", // Property name
      path: context?.getPath() ?? "", // Value binding path
      processor: context?.getModel(), // Binding model
      bindingType: <SimpleType>binding?.getType?.(), // Input data type
      data: context?.getObject() as T, // Binding object value
      binding,
      get target() {
        const path = this.path;
        const name = this.name;
        return `${path}${path === "/" ? "" : "/"}${name}`;
      },
    };

    return value;
  }

  protected getControlsByFieldGroup<T extends Control>(props: {
    container?: Control;
    groupId: string | string[];
    visibility?: "all" | "visible";
    types?: string[];
  }) {
    const { container, groupId, visibility = "visible", types } = props;
    console.log(props);
    return container?.getControlsByFieldGroupId(groupId).filter((control) => {
      const hasGroup = control.checkFieldGroupIds(groupId);

      const isInput = control.isA<InputBase>(types || this.controlTypes);

      const isVisible = visibility === "visible" ? control.getVisible() : true;

      return hasGroup && isInput && isVisible;
    }) as T[];
  }

  protected getErrorHandler() {
    return this.getComponent().getErrorHandler();
  }

  protected getMessageManager() {
    return this.getComponent().getMessageManager();
  }

  protected addMessages(message: ConstructorParameters<typeof Message>[0]) {
    this.getMessageManager().addMessages(new Message(message));
  }

  protected showBusyIndicator() {
    BusyIndicator.show();
  }

  protected hideBusyIndicator() {
    BusyIndicator.hide();
  }

  protected getServiceUrl(dataSource?: string) {
    const entry = `/sap.app/dataSources/${dataSource || "mainService"}/uri`;
    const serviceUrl = <string>(<Component>this.getOwnerComponent()).getManifestEntry(entry);

    return serviceUrl;
  }

  // code lỏ

  protected getMineType = (fileName: string): string => {
    const extension = fileName.split(".").pop()?.toLocaleLowerCase();
    switch (extension) {
      case "pdf":
        return "application/pdf";
      case "doc":
        return "application/msword";
      case "docx":
        return "application/vnd.openxmlformats-officedocment.wordprocessingml.doctument";
      case "xls":
        return "application/vnd.ms-excel";
      case "xlsx":
        return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      case "jpeg":
        return "image/jpeg";
      case "jpg":
        return "image/jpg";
      case "png":
        return "image/pjpeg";
      case "ppt":
        return "application/vnd.ms-powerpoint";
      case "pptx":
        return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
      case "txt":
        return "text/plain";
      case "xml":
        return "text/xl";
      case "zip":
        return "application/x-zip-compressed";
      case "zip1":
        return "application/zip";
      case "rar":
      case "7z":
      default:
        return "application/octet-stream";
    }
  };

  protected getStatusText(id: string, Loaiht: string) {
    const results = this.HTMS?.filter((item) => item.Id === id && item.Loaiht === Loaiht);

    if (results && results.length) {
      let Name = results[0].Name;
      if (Name.endsWith("(QT03)")) {
        Name = Name.slice(0, -4);
      }

      return Name;
    }

    return "";
  }

  protected getState(status: string) {
    switch (status) {
      case "1":
        return "Information";
      case "2":
        return "Warning";
      case "3":
        return "Success";
      case "4":
        return "Error";
    }
    return "None";
  }

  protected getIconStatus(status: string) {
    switch (status) {
      case "1":
        return "sap-icon://information";
      case "2":
        return "sap-icon://in-progress";
      case "3":
        return "sap-icon://complete";
      case "4":
        return "sap-icon://error";
    }
    return "None";
  }

  protected formatNumber(number: number) {
    if (isNaN(number)) return "";
    return new Intl.NumberFormat(this.userLocale).format(number);
  }

  protected validateForm(oDialog: Dialog) {
    let bValidateError = false;
    const aInputs = oDialog
      .getControlsByFieldGroupId("validate")
      .filter(
        (c: any) =>
          c.isA("sap.m.Input") || c.isA("sap.m.MultiInput") || c.isA("sap.m.Select") || c.isA("sap.m.DatePicker")
      );
    aInputs.forEach((onInput) => {
      const bValid = this.validateInput(onInput as Input);

      bValidateError = bValid || bValidateError;
    });
    return bValidateError;
  }

  protected validateInput(oInput: Input): boolean {
    let sValueState: ValueState = ValueState.None;
    let bValidateError = false;

    const oBinding = oInput.getBinding("value");
    if (oBinding instanceof PropertyBinding) {
      const oType = oBinding.getType() as SimpleType;

      if (oType) {
        try {
          if (oInput instanceof DatePicker) {
            if (!oInput.getValue()) {
              throw new Error("Date is required");
            }

            oType.validateValue(oInput.getValue());

            const sInputId = oInput.getId();

            if (sInputId.includes("End")) {
              const sStartId = sInputId.replace("End", "Start");

              const oStartDatePicker = <DatePicker>sap.ui.getCore().byId(sStartId);

              if (oStartDatePicker) {
                const endValue = (<DatePicker>oInput).getDateValue();
                const startValue = oStartDatePicker.getDateValue();

                if (startValue > endValue) {
                  const sDateLE = this.getBundleText("dateMustLessEqual", []);
                  oInput.setValueStateText(sDateLE);
                  throw new Error("Invalid Date");
                }
              }
            }
          } else {
            void oType.validateValue(oInput.getValue());
          }
        } catch (Exception) {
          sValueState = ValueState.Error;
          bValidateError = true;

          console.log("Error validate");
        }
      }
    } else {
      console.log("Binding isnot instanceof PropertyBinding", oBinding);
    }

    oInput.setValueState(sValueState);
    return bValidateError;
  }

  protected submitBatchEntries(...entries: { path: string; data: any }[]): Promise<any> {
    return new Promise((resolve, reject) => {
      var oHeaders = {
        "Content-Type": "application/json",
      };
      var params = {
        groupId: "SubmitProcess",
        changeSetId: "SubmitProcess",
      };

      this.oDataModel.setChangeGroups({
        "*": {
          groupId: "SubmitProcess",
          changeSetId: "SubmitProcess",
          single: false,
        },
      });
      this.oDataModel.setRefreshAfterChange(true);
      this.oDataModel.setDeferredGroups(["SubmitProcess"]);

      entries.forEach((entry, index) => {
        const { path, data } = entry;
        this.oDataModel.create(path, data, params);
      });

      this.oDataModel.setUseBatch(true);
      this.oDataModel.submitChanges({
        groupId: "SubmitProcess",
        success: (response: ODataBatchChangeResponse) => {
          const changeResponse = response.__batchResponses[0].__changeResponses;

          if (changeResponse) {
            resolve(response.__batchResponses[0].__changeResponses);
          }
        },
        error: (error: ODataBatchChangeError) => {
          reject(error);
        },
      });
    });
  }

  protected toggleButton(btnId: string, enabled: boolean) {
    var button = this.getControlById<Button>(btnId);
    button?.setEnabled(enabled);
  }

  protected getFormFragment(fragmentName: string): Promise<Fragment> {
    const view = this.getView();
    const formFragment: Promise<Fragment> = Fragment.load({
      id: view?.getId(),
      name: `mstt.sp4.view.fragments.${fragmentName}`,
      controller: this,
    }).then((fragment: any) => {
      this.getView()?.addDependent(fragment);
      return fragment;
    });

    return formFragment;
  }

  protected regValidationMessenging(dialog: Dialog) {
    const inputs = dialog
      .getControlsByFieldGroupId("validate")
      .filter((c: any) => c.isA("sap.m.Input") || c.isA("sap.m.MultiInput") || c.isA("sap.m.Select"));

    inputs.forEach((input: Control) => {
      this.oMM.registerObject(input, true);
    });
  }

  protected formatYesNoText(text: string) {
    if (text.includes("/")) {
      const parts = text.split("/");
      const firstWord = parts[0];
      const secondWord = parts[1];
      return `<span style='color:green;'>${firstWord}</span>/<span style='color:red;'>${secondWord}</span>`;
    }

    return text;
  }

  protected uploadFile(sUploadUrl: string, oFile: File): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!oFile) {
        resolve({});
        return;
      }
      const uploadUrl = `${serviceUrl}${sUploadUrl}`;
      const reader = new FileReader();
      const fileName = oFile.name;
      const contentType = this.getMineType(fileName);

      reader.onload = (event: ProgressEvent<FileReader>) => {
        const arrayBuffer = event.target?.result as ArrayBuffer;

        const slug = `${this.Magms}|${this.Mancc}|${fileName}`;

        var oHeaders: Record<string, string> = {
          "Content-Type": contentType,
          "x-csrf-token": <string>this.csrfToken,
          slug: encodeURIComponent(slug),
        };
        const blob = new Blob([arrayBuffer], { type: contentType });

        $.ajax({
          url: uploadUrl,
          method: "POST",
          headers: oHeaders,
          data: blob,
          processData: false,
          success: (data, textStatus, jqXHR) => {
            const objectKey = jqXHR.getResponseHeader("object-key");
            resolve({ objectKey });
            MessageBox.success("Upload File thành công");
          },
          error: (error: any) => {
            reject(error);
          },
        });
      };
      reader.onerror = (error: any) => {
        reject(error);
      };
      reader.readAsArrayBuffer(oFile);
    });
  }

  protected downloadFile(sPath: string, fileName: string | null = null, oBusy: any | null = null): Promise<void> {
    return new Promise((resolve, reject) => {
      this._download(sPath)
        .then((blob: any) => {
          var url = window.URL.createObjectURL(blob);
          var link = document.createElement("a");
          link.href = url;

          if (fileName) {
            link.setAttribute("download", fileName);
          }

          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        })
        .catch((error: any) => {
          console.log("Download error", error);
          reject(error);
        })
        .finally(() => {
          oBusy?.setBusy(false);
        });
    });
  }

  protected _download(url: string): Promise<any> {
    var settings: JQueryAjaxSettings = {
      url,
      method: "GET",
      xhrFields: {
        responseType: "blob",
      },
    };

    return new Promise((resolve: any, reject: any) => {
      $.ajax(settings)
        .done((result: any, textStatus, jqXHR) => {
          resolve(result);

          this.FileName = jqXHR
            .getResponseHeader("content-disposition")
            ?.split("filename=")[1]
            .replace(/[";]/g, "") as string;
        })
        .fail((err: any) => {
          reject(err);
        });
    });
  }

  protected showButton(btnId: string, visible: boolean) {
    var button = this.getControlById<Button>(btnId);
    button.setVisible(visible);
  }

  protected getChildCount(treeTable: TreeTable, rowIndex: number): number {
    const context = treeTable.getContextByIndex(rowIndex);
    const node: any = context?.getObject();
    const chilren = node.categories;

    return chilren ? chilren.length : 0;
  }

  protected getSAPDateValue = (id: string): string | null => {
    const toDate = this.getControlById<DatePicker>(id);
    var stoDate: string | null = null;

    if (toDate.getDateValue()) {
      stoDate = formatSAPDateDash(toDate.getDateValue());
    }

    return stoDate;
  };

  public customerNumberType = SimpleType.extend("number", {
    formatValue: function (oValue: number): number {
      return oValue;
    },
    parseValue: function (oValue: string): number {
      const parsedValue = parseFloat(oValue);

      if (isNaN(parsedValue)) {
        throw new ValidateException(`'${oValue}' is not valid number`);
      }
      return parsedValue;
    },
    validateValue: function (oValue: string): void {
      const parsedValue = parseFloat(oValue);
      if (isNaN(parsedValue) || parsedValue < 0) {
        throw new ValidateException(`The value '${oValue}' must be a number greater than 0`);
      }
    },
  });

  protected getTextStatus(text: string) {
    if (text === "1") {
      return "Đã gửi báo giá";
    }
    if (text === "2") {
      return "Chưa gửi báo giá";
    }
    if (text === "3") {
      return "Không gửi báo giá";
    }
    if (text === "4") {
      return "GMS bị huỷ";
    }
    if (text === "5") {
      return "Đang xử lý hợp đồng";
    }
    if (text === "6") {
      return "Hoàn thành giai đoạn MS";
    }
  }

  protected getSelectedKey = (id: string): string | null => {
    const oSelect = this.getControlById<Select>(id);

    if (oSelect) {
      return oSelect.getSelectedKey();
    }

    return null;
  };

  public getTextHD(text: string) {
    switch (text) {
      case "1":
        return "Chọn nhà cung cấp";
      case "2":
        return "Xử lý hợp đồng";
      case "3":
        return "Hoàn thành";
      case "4":
        return "Huỷ";
    }

    return "None";
  }
}
