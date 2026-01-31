import type View from "sap/ui/core/mvc/View";
import Base, { serviceUrl3 } from "./Base.controller";
import type Component from "../Component";
import type Table from "sap/m/Table";
import type TreeTable from "sap/ui/table/TreeTable";
import type Dialog from "sap/m/Dialog";
import JSONModel from "sap/ui/model/json/JSONModel";
import type UploadSetItem from "sap/m/upload/UploadSetItem";
import type UploadSet from "sap/m/upload/UploadSet";
import type { Route$MatchedEvent } from "sap/ui/core/routing/Route";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import groupBy from "lodash.groupby";
import { VisibleRowCountMode } from "sap/ui/table/library";
import type { Button$PressEvent } from "sap/m/Button";
import MessageBox from "sap/m/MessageBox";
import type { ScoreDetailType } from "../types/pages/main";
import sumBy from "lodash.sumby";
import { roundToTwoDecimals, trimLeadingSlash } from "../utils/shared";
import type ListBinding from "sap/ui/model/ListBinding";
import type { Select$ChangeEvent } from "sap/m/Select";
import type TableRow from "sap/ui/webc/main/TableRow";
import type { Categories, ParentData } from "../types";
import flatMapDeep from "lodash.flatmapdeep";
import { isArray } from "lodash";
import type Select from "sap/m/Select";
import type { Input$ChangeEvent } from "sap/ui/webc/main/Input";
import numeral from "numeral";

/**
 * @namespace com.sphinxjsc.sp3.controller
 */
export default class ChamDiem extends Base {
    // #region Tạo biến
    private view: View;
    private component: Component;
    private table: Table;
    private tree: TreeTable;
    private isChamDiemCompleted: boolean = false;
    private scorCard: number = 0;
    private navScorCard: number = 0;
    private navItemScorCard: number = 0;
    private visibleRowCounts: { [key: string]: number } = {};
    private WorkflowId: string;
    private tableColumns: any[] = [];
    private treeTableColumns: any[] = [];
    private dailogBaoGia: Dialog;
    // #endregion
    public override onInit(): void {
        this.getRouter()
            .getRoute("RouteScore")
            ?.attachMatched(this._onRouteMatched, this);

        this.view = <View>this.getView();
        this.component = <Component>this.getOwnerComponent();
        this.table = this.getControlById("tableBaoGia");
        this.tree.setProperty("visibleRowCountMode", VisibleRowCountMode.Auto);
        this.tree.setFixedColumnCount(1);
        this.tree.setFixedRowCount(2);

        this.setModel(
            new JSONModel({
                Magms: "",
                Mancc: "",
                TenNcc: "",
                scorecards: { catalog: [] },
                headers: [
                    { PassFail: "", TotalTytrong: "", TotalScore: 0, TotalConvScore: 0 },
                ],
            }),
            "gmsHeader"
        );

        this.setModel(
            new JSONModel({
                catalog: [],
            }),
            "LichSuBaoGia"
        );

        this.setModel(
            new JSONModel({
                files: [],
                fileTCs: [],
            }),
            "BaoGiaFiles"
        );

        this.setModel(
            new JSONModel({
                thongTinGoiMuaSam: [],
            }),
            "detailGMS"
        );

        this.setModel(
            new JSONModel({
                items: [],
            }),
            "BangDiem"
        );
    }

    /**
     * Đồng bộ chiều rộng cột giữa bảng tổng điểm và bảng cây sau khi render
     */
    public override onAfterRendering(): void | undefined {
        const oTable = this.byId("tableTotalScore") as Table;
        const oTreeTable = this.byId("tableScores") as Table;
        this.tableColumns = oTable.getColumns();
        this.treeTableColumns = oTreeTable.getColumns();

        for (let i = 0; i < this.treeTableColumns.length; i++) {
            const treeColumn = this.treeTableColumns[i];
            const tableColumn = this.tableColumns[i];
            const width = treeColumn.getWidth();
            if (width) {
                tableColumn.setWidth(width);
            }
        }
    }

    /**
     * Xử lý tải file báo giá khi người dùng click item trong UploadSet
     */
    public onColumnResize(event: any) {
        event.preventDefault();

        const item = event.getSource() as UploadSetItem;
        const parent = item.getParent() as UploadSet;
        const context = item?.getBindingContext("BaoGiaFiles");
        const filename = context?.getProperty("Filename");
        const objectKey = context?.getProperty("ObjectKey");
        const Magms = context?.getProperty("Magms");
        const Mancc = context?.getProperty("Mancc");

        if (objectKey && Magms && Mancc) {
            const path = `${serviceUrl3}/FILE_NCCBGSet(Filename='${Magms}|${Mancc}|${objectKey}',Wiid='${this.WorkflowId}')/$value`;

            parent?.setBusy(true);
            this.downloadFile(path, filename, parent);
        }
    }

    /**
     * Xử lý khi route được match: lấy tham số URL và load toàn bộ dữ liệu chi tiết GMS
     */
    private async _onRouteMatched(event: Route$MatchedEvent) {
        const oArgs = <any>event.getParameter("arguments");

        const url = window.location.href;
        const WorkflowId = url.split("&/WorkitemId=")[1];
        const Magms = <string>oArgs?.Magms ?? "";
        const Mancc = <string>oArgs?.Mancc ?? "";

        this.Mancc = Mancc;
        this.Magms = Magms;
        this.WorkflowId = WorkflowId;

        if (this.Magms) {
            this.getBaoGia(this.Magms, this.Mancc);
            this.loadNhomTc(this.Magms);
            this.getLSBG();

            this.getGMSNCCHeader(this.Magms, this.Mancc);
            this.getBaoGiaFiles(this.Magms, this.Mancc);
            this.getBaoGiaFilesTC(this.Magms, this.Mancc);
            this.detailGmsCD___D(this.Magms);
        }
    }

    /**
     * Lấy thông tin header GMS–NCC từ OData và bind vào model hiển thị
     */
    private getGMSNCCHeader(Magms: string, Mancc: string) {
        const filters: Filter[] = [
            new Filter("Magms", FilterOperator.EQ, Magms),
            new Filter("Magms", FilterOperator.EQ, Magms),
        ];

        const path = "/GMSNCC_HSet";
        const model = this.getModel("gmsHeader");

        this.oDataModel2.read(path, {
            filters: filters,
            success: (odata: any) => {
                if (odata.results && odata.results.length > 0) {
                    const sTenNcc = odata.results[0].Tenncc;
                    this.TenNcc = sTenNcc;
                    model.setProperty("/TenNcc", sTenNcc);
                    model.setProperty("/Magms", Magms);
                }
            },
            error: (error: Error) => {
                console.log(error);
            },
        });
    }

    /**
     * Lấy danh sách file báo giá tiêu chí (FolderType = 2) theo GMS, NCC và Workflow
     */
    private getBaoGiaFilesTC(Mamgs: string, Mancc: string) {
        const filters: Filter[] = [
            new Filter("Magms", FilterOperator.EQ, Mamgs),
            new Filter("Mancc", FilterOperator.EQ, Mancc),
            new Filter("FolderType", FilterOperator.EQ, "2"),
        ];

        if (this.WorkflowId) {
            filters.push(new Filter("WiId", FilterOperator.EQ, this.WorkflowId));
        }

        const filterAnd: Filter[] = [new Filter({ filters: filters, and: true })];

        const path = "/FILE_NCCBG_LISTSet";

        const model = this.getModel("BaoGiaFiles");
        this.oDataModel3.read(path, {
            filters: filterAnd,
            success: (odata: any) => {
                model.setProperty("/fileTCs", odata.results);
            },
            error: (error: Error) => {
                console.log("error", error);
            },
        });
    }

    /**
     * Lấy danh sách file báo giá (FolderType = 1) theo GMS, NCC và Workflow
     */
    private getBaoGiaFiles(Mamgs: string, Mancc: string) {
        const filters: Filter[] = [
            new Filter("Magms", FilterOperator.EQ, Mamgs),
            new Filter("Mancc", FilterOperator.EQ, Mancc),
            new Filter("FolderType", FilterOperator.EQ, "1"),
        ];

        if (this.WorkflowId) {
            filters.push(new Filter("WiId", FilterOperator.EQ, this.WorkflowId));
        }

        const filterAnd: Filter[] = [new Filter({ filters: filters, and: true })];

        const path = "/FILE_NCCBG_LISTSet";

        const model = this.getModel("BaoGiaFiles");
        this.oDataModel3.read(path, {
            filters: filterAnd,
            success: (odata: any) => {
                model.setProperty("/fileTCs", odata.results);
            },
            error: (error: Error) => {
                console.log("error", error);
            },
        });
    }

    /**
     * Lấy dữ liệu báo giá NCC theo GMS, nhóm theo PR và bind vào bảng dạng cây
     */
    private getBaoGia(Magms: string, Mancc: string) {
        const filters: Filter[] = [
            new Filter("Magms", FilterOperator.EQ, Magms),
            new Filter("Mancc", FilterOperator.EQ, Mancc),
            new Filter("Ekgrp", FilterOperator.EQ, ""),
        ];

        if (this.WorkflowId) {
            filters.push(new Filter("Wiid", FilterOperator.EQ, this.WorkflowId));
        }

        const path = "/NCCBSet";
        const model = this.getModel("BaoGia");
        this.oDataModel2.read(path, {
            filters: filters,
            success: (oData: any, response: any) => {
                const heaaders = response.headers;
                const items = oData.results;
                const grouped = groupBy(items, (item) => item.Banfn);

                const newGroupedItems = Object.values(grouped).map((items) => {
                    var root = { ...items[0] };

                    let thue;
                    let ck;
                    let thanhtien;

                    const catagories = items.map((item) => {
                        const newItem = { ...item };
                        newItem["BanfnText"] = "PR Item:" + newItem.Bnfpo;
                        thue = parseFloat(newItem.Thue);
                        if (isNaN(thue)) thue = 0.0;
                        thue = thue * 100;
                        newItem.Thue = thue;
                        ck = parseFloat(newItem.Chietkhau);
                        if (isNaN(ck)) ck = 0.0;
                        ck = ck * 100;
                        newItem.Chietkhau = ck;
                        thanhtien = parseFloat(newItem.Thanhtien);
                        if (isNaN(thanhtien)) thanhtien = 0;
                        newItem.Thanhtien = this.formatNumber(thanhtien);
                        newItem.visible = false;
                        delete newItem.__metadata;
                        delete newItem.Bsart;

                        return newItem;
                    });
                    root.visible = false;

                    delete root.__metadata;
                    delete root.Bnfpo;
                    delete root.Txz01;
                    delete root.Matkl;
                    delete root.Menge;
                    delete root.Meins;
                    delete root.Gia;
                    delete root.Thue;
                    delete root.Chietkhau;

                    if (root["Banfn"] === "Tổng cộng") {
                        root["BanfnText"] = `<strong>${root["Banfn"]}</strong>`;

                        thanhtien = parseFloat(root.Thanhtien);
                        if (isNaN(thanhtien)) thanhtien = 0;
                        root["Thanhtien"] =
                            "<strong>" + this.formatNumber(thanhtien) + "</strong>";
                    } else {
                        root["BanfnText"] = "PR:" + root["Banfn"];

                        root.Thanhtien = "";
                        root["categories"] = catagories;
                    }

                    return root;
                });

                const sTableId = this.table.getId();
                const iRowCount = newGroupedItems.length;
                this.visibleRowCounts[sTableId] = iRowCount;
                this.table.setProperty("visibleRowCountMode", VisibleRowCountMode.Auto);
                this.table.setProperty(
                    "visibleRowCount",
                    this.visibleRowCounts[sTableId]
                );

                model.setProperty("/catalog", newGroupedItems);
            },
            error: (error: Error) => {
                console.log(error);
            },
        });
    }

    /**
     * Lấy lịch sử báo giá theo GMS, NCC và Workflow, xử lý nhóm dữ liệu để hiển thị dạng cây
     */
    private getLSBG() {
        const filters: Filter[] = [
            new Filter("Magms", FilterOperator.EQ, this, this.Magms),
            new Filter("Mancc", FilterOperator.EQ, this, this.Mancc),
        ];

        if (this.WorkflowId) {
            filters.push(new Filter("Wiid", FilterOperator.EQ, this.WorkflowId));
        }

        const path = "/NCCBGSet";
        const model = this.getModel("LichSuBaoGia");
        this.getComponentModel("ZODATA_MSTT_SP9_SRV").setUseBatch(false);

        this.getComponentModel("ZODATA_MSTT_SP9_SRV").read(path, {
            filters: filters,
            success: (oData: any, response: any) => {
                const items = oData.reuslts;

                const grouped = groupBy(items, (item) => item.Version);

                const newGroupedItems: any[] = [];

                Object.values(grouped).forEach((versionItems) => {
                    const totalRow = versionItems.find((i) => i.Bnfpo === "00000");

                    const prGroups = groupBy(
                        versionItems.filter((i) => i.Bnfpo !== "00000"),
                        (i) => i.Banfn
                    );

                    Object.values(prGroups).forEach((prItems) => {
                        const root = { ...prItems[0] };
                        root.visible = false;

                        delete root.__metadata;
                        delete root.Txz01;
                        delete root.Matkl;
                        delete root.Menge;
                        delete root.Meins;
                        delete root.Gia;
                        delete root.Thue;
                        delete root.Chietkhau;
                        delete root.Bnfpo;

                        const categories = prItems.map((item) => {
                            const newItem = { ...item };
                            newItem.BanfnText = "PR Item:  " + newItem.Bnfpo;

                            let thue = parseFloat(newItem.Thue) || 0;
                            newItem.Thue = thue * 100;

                            let ck = parseFloat(newItem.Chietkhau) || 0;
                            newItem.Chietkhau = ck * 100;

                            let thanhtien = parseFloat(newItem.Thanhtien) || 0;
                            newItem.Thanhtien = this.formatNumber(thanhtien);

                            newItem.visible = false;

                            delete newItem.___metadata;
                            delete newItem.Bsart;

                            return newItem;
                        });

                        root.categories = categories;
                        root.BanfnText = "PR: " + root.Banfn;
                        root.Thanhtien = "";
                        newGroupedItems.push(root);
                    });

                    if (totalRow) {
                        const total = { ...totalRow };
                        total.Bnfpo = "Tổng cộng";
                        total.BanfnText = `<strong>Tổng cộng</strong>`;
                        let thanhtien = parseFloat(totalRow.Thanhtien) || 0;
                        total.Thanhtien = `<strong>${this.formatNumber(
                            thanhtien
                        )}</strong>`;
                        total.visible = false;

                        delete total.___metadata;
                        delete total.Txz01;
                        delete total.Matkl;
                        delete total.Menge;
                        delete total.Menis;
                        delete total.Gia;
                        delete total.Thue;
                        delete total.Chietkhau;

                        newGroupedItems.push(total);
                    }
                });

                const sTableId = this.table.getId();
                const iRowCount = newGroupedItems.length;
                this.visibleRowCounts[sTableId] = iRowCount;
                this.table.setProperty("visibleRowCountMode", VisibleRowCountMode.Auto);
                this.table.setProperty(
                    "visibleRowCount",
                    this.visibleRowCounts[sTableId]
                );

                model.setProperty("/catalog", newGroupedItems);
            },
            error: (error: Error) => {
                console.log(error);
            },
        });
    }

    /**
     * Chuyển đổi dữ liệu chấm điểm sang payload chuẩn trước khi gửi OData
     */
    private transformScoreItem(Magms: string, Mancc: string, item: any) {
        let tytrong;

        if (item.Tytrong && item.Tytrong.trim().length > 0) {
            tytrong = <number>numeral(item.Tytrong).value();
            if (tytrong > 0) {
                if (item.DiemTxt == "PASS") {
                    item.DiemNcc = 5;
                }
                if (item.DiemTxt == "FAIL") {
                    item.DiemNcc = 0;
                }
            }

            tytrong = tytrong.toFixed(4);
        } else {
            tytrong = "0.0";
        }
        let diemNcc = `${item.DiemNcc}`;
        const newItem = {
            Mancc: Mancc,
            Magms: Magms,
            Manhomtc: item.Manhomtc,
            FolterType: item.FolderType,
            Matieuchi: item.Matieuchi,
            Nguoicham: item.Nguoicham,
            Diemtxt: item.DiemTxt,
            DiemNcc: diemNcc,
            Tytrong: `${tytrong}`,
            Ghichu: item.Ghichu,
        };

        return newItem;
    }

    /**
     * Validate dữ liệu chấm điểm và lưu kết quả theo batch OData
     */
    private async onSave(event: Button$PressEvent) {
        let aBatchEntries: { path: string; data: any }[] = [];

        const oData = this.getModel("gmsHeader")?.getProperty(
            "/scorecards/catalog"
        );

        oData?.forEach((parentItem: any) => {
            const Magms = <string>this.Magms;
            const Manhomtc = parentItem.Manhomtc;
            const Mancc = <string>this.Mancc;
            const Wiid = <string>this.WorkflowId;
            let aToChamDiem: any[] = [];

            const categories = parentItem.categories;
            categories?.forEach((aItems: any) => {
                if (aItems.hasOwnProperty("DiemNcc")) {
                    aToChamDiem.push(this.transformScoreItem(Magms, Mancc, aItems));
                }

                const aChildScores = aItems.categories?.map((item: any) => {
                    this.transformScoreItem(Magms, Mancc, item);
                });

                if (aChildScores && aChildScores.length > 0) {
                    aToChamDiem.push(...aChildScores);
                }
            });

            const isError = aToChamDiem.some(
                (item) => item.DiemTxt !== "" && item.Ghichu === ""
            );

            if (isError) {
                MessageBox.error("Không được để trống ghi chú khi đã chấm pas fail");

                return;
            }

            const path = "/ChamDiemHeaderSet";

            if (aToChamDiem.length > 0) {
                const oScoreBody = {
                    Magms: Magms,
                    Mancc: Mancc,
                    Manhomtc: Manhomtc,
                    Wiid: Wiid,
                    ToChamDiem: aToChamDiem,
                };

                aBatchEntries.push({ path: path, data: oScoreBody });
            }
        });

        if (aBatchEntries.length) {
            var response = await this.submitBatchEntries(...aBatchEntries);

            if (response[0].statusCode == 201) {
                const msg = <string>(
                    // eslint-disable-next-line @typescript-eslint/await-thenable
                    await this.getBundleText("chamdiemSaved", [
                        "phi tài chính",
                        <string>this.TenNcc,
                    ])
                );

                MessageBox.success(msg);
            } else {
                const err = <string>await this.getBundleText("chamdiemSaveFailed", []);

                MessageBox.error(err);
            }
        } else {
        }
    }

    /**
     * Format và chuẩn hoá item thẻ điểm (tiêu chí, tỷ trọng, hiển thị HTML) trước khi bind
     */
    private formatScoreCardItem(item: any) {
        const isChildItem = item.hasOwnProperty("DiemNcc");
        var sTytrong = "";
        var sTieuchi = item.Tieuchi;

        if (item.TytrongTxt && item.TytrongTxt.length > 0) {
            sTytrong = this.formatYesNoText(item.TytrongTxt);
        } else {
            var tytrong: number = parseFloat(item.Tytrong);
            if (!isNaN(tytrong)) {
                const formatTytrong = (tytrong * 100).toFixed(2);
                if (formatTytrong.endsWith(".00")) {
                    sTytrong = tytrong > 0 ? (tytrong * 100).toFixed(0) + " %" : "";
                } else {
                    sTytrong = tytrong > 0 ? (tytrong * 100).toFixed(2) + " %" : "";
                }
            }
        }

        if (!isChildItem) {
            if (item.FolderType === "2") {
                sTieuchi = `<strong>${sTieuchi}&nbsp;</strong><span class='sapUiIcon' style='font-family: SAP_icons;color:blue'>&#xe26</span>`;
            } else {
                sTieuchi = `<strong style='white-space'>${sTieuchi}</strong>`;
            }
        }
        sTieuchi = `<p style='white-space: normal'>${sTieuchi}</p>`;

        item.Tieuchi = sTieuchi;
        item.Tytrong = sTytrong;

        delete item.TytrongTxt;
        delete item.___metadata;

        item.categories = [];

        return item;
    }

    /**
     * Gom các tiêu chí con theo nhóm TieuchiH để hiển thị dạng cây
     */
    private tranformcategories(data: any) {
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

            groupedCategories[tieuChiH].categories.push(item);
        });

        const newCategories = Object.values(groupedCategories);
        return newCategories;
    }

    /**
     * Load nhóm tiêu chí chấm điểm, xử lý tính điểm – tỷ trọng và bind vào TreeTable
     */
    private loadNhomTc(Magms: string) {
        const oGMSModel = this.getModel("gmsHeader");
        const filters: Filter[] = this.WorkflowId
            ? [
                new Filter("Magms", FilterOperator.EQ, Magms),
                new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
            ]
            : [new Filter("Magms", FilterOperator.EQ, Magms)];

        const path1 = "/ScoreacardHeaderSet";
        const path2 = "/ChamDiemSet";

        const aScoreCardPromises: Promise<any>[] = [];

        this.oDataModel3.read(path1, {
            filters: filters,
            success: (oData: any) => {
                this.scorCard = oData.results.length;

                const aScoreCard: ScoreDetailType[] = oData.results.map((item: any) => {
                    item.Tieuchi = item.Nhomtc;
                    item.Tytrong = item.TyTrong;
                    delete item.TyTrong;

                    return this.formatScoreCardItem(item);
                });

                this.tree.collapseAll();
                this.tree.setProperty("visibleRowCount", aScoreCard.length);

                aScoreCard.forEach((item: any) => {
                    if (item.Manhomtc && item.Manhomtc.length > 0) {
                        const filters: Filter[] = [
                            new Filter("Magms", FilterOperator.EQ, <string>this.Magms),
                            new Filter("Mancc", FilterOperator.EQ, <string>this.Mancc),
                            new Filter("Manhomtc", FilterOperator.EQ, item.Manhomtc),
                        ];

                        if (this.WorkflowId) {
                            filters.push(
                                new Filter("WiId", FilterOperator.EQ, this.WorkflowId)
                            );
                        }
                        const filterScoreCards = new Filter({
                            filters: filters,
                            and: true,
                        });
                        aScoreCardPromises.push(
                            new Promise((resolve, reject) => {
                                this.oDataModel3.read(path2, {
                                    filters: [filterScoreCards],
                                    success: (oDataDetail: any) => {
                                        this.navScorCard += oDataDetail.results.length;
                                        resolve({
                                            ScoreCard: oDataDetail,
                                            Manhomtc: item.Manhomtc,
                                        });
                                    },
                                    error: (error: Error) => {
                                        reject(error);
                                    },
                                });
                            })
                        );
                    }
                });
                Promise.all(aScoreCardPromises)
                    .then((aResults: any) => {
                        let aScoreCards: any[] = [];
                        let nTotalScore = 0;
                        let nTotalConvScore = 0;
                        let nToltalTytrong = 0;

                        let sScrCardPassFail = "";
                        aResults.forEach((detail: any) => {
                            let sPassFail = "";
                            let scItems = detail.ScoreCard.results.map((item: any) => {
                                delete item.___metadata;
                                item.categories = [];
                                let newItem = { ...item };

                                if (this.isYesNoValue(newItem["Cosochamdiem"])) {
                                    newItem["level"] = 4;
                                } else {
                                    newItem["level"] = 3;
                                }
                                newItem = this.formatScoreCardItem(newItem);

                                let sTytrong = newItem.Tytrong;
                                let tytrong: number = 0;
                                let score: number = 0;
                                let DiemNcc = newItem.DiemNcc;
                                let diem = parseFloat(DiemNcc);
                                if (isNaN(diem)) diem = 0;

                                if (sTytrong && sTytrong.trim().length > 0) {
                                    tytrong = <number>numeral(sTytrong).value();
                                }

                                if (tytrong > 0) {
                                    score = diem * tytrong;
                                } else {
                                    score = diem;
                                }

                                newItem.DiemNcc = diem;
                                newItem.Score = score;
                                if (sPassFail != newItem.DiemTxt) {
                                    if (sPassFail != "FAIL") {
                                        if (newItem.DiemTxt !== "") sPassFail = newItem.DiemTxt;
                                    }
                                }

                                return newItem;
                            });

                            const totalScore = sumBy(scItems, "Score");

                            if (scItems.length) {
                                if (
                                    scItems[0].hasOwnProperty("TieuchiH") &&
                                    scItems[0].TieuchiH.length > 0
                                ) {
                                    const scNewItems = this.tranformcategories(scItems);
                                    scItems = scNewItems;
                                }
                                this.navItemScorCard += scItems.length;
                            }

                            const value = aScoreCard[aScoreCard.length - 1];

                            const model = this.getModel("detailGMS");
                            const valueStep = model.getProperty("/thongTinGoiMuaSam");
                            const step = valueStep[0].Step;
                            if (value.FolderType === "1" && step === "CD") {
                                const luuCD = this.getView()?.byId("btnSaveScore") as any;
                                luuCD.setEnabled(true);
                            } else {
                                const luuCD = this.getView()?.byId("btnSaveScore") as any;
                                luuCD.setEnabled(false);
                            }

                            aScoreCards.map((item: any) => {
                                console.log(item.FolderType);
                            });

                            let parent: ScoreDetailType[] = aScoreCards.filter(
                                (item) => item.Manhomtc == detail.Manhomtc
                            );

                            parent[0].categories = scItems;
                            let newParent: any = { ...parent[0] };

                            let tytrong = 0;
                            let convScore = 0;
                            const sTytrong = newParent.Tytrong;

                            newParent.level = 1;
                            newParent.Score = roundToTwoDecimals(totalScore);
                            newParent.PassFail = sPassFail;

                            if (sTytrong && sTytrong.trim().length > 0) {
                                tytrong = <number>numeral(sTytrong).value();

                                convScore = roundToTwoDecimals(totalScore * tytrong);

                                newParent.CoversionScore = convScore;
                                nTotalScore += tytrong;
                            }

                            if (sScrCardPassFail != sPassFail) {
                                if (sScrCardPassFail != "FAIL") {
                                    if (sPassFail !== "") sScrCardPassFail = sPassFail;
                                }
                            }

                            if (newParent.Manhomtc === "01") {
                                newParent.categories = [];
                            }
                            aScoreCards.push(newParent);
                        });

                        nToltalTytrong = sumBy(aScoreCards, "Score");
                        const total = nTotalScore.toFixed(2);
                        nTotalConvScore = sumBy(aScoreCards, "ConversionScore");
                        if (nToltalTytrong) {
                            const total2 = nToltalTytrong.toFixed(2);
                            const tytrong = (nToltalTytrong * 100)
                                .toFixed(2)
                                .replace(".00", "");
                            const sTotalTytrong = `<strong>${tytrong} %<strong>`;

                            oGMSModel.setProperty(`/scorecards/catalog`, aScoreCards);
                            const value = oGMSModel.getProperty("/scorecards/catalog");
                            const model =
                                this.getModel("detailGMS").getProperty("/thongTinGoiMuaSam");
                            oGMSModel.setProperty(`/headers/0/PassFail`, aScoreCards);
                            oGMSModel.setProperty(`/headers/0/TotalTytrong`, sTotalTytrong);
                            oGMSModel.setProperty(
                                `/headers/0/TotalScore`,
                                `<strong>${total}</strong>`
                            );
                            oGMSModel.setProperty(
                                `/headers/0/TotalCovScore`,
                                `<strong>${total2}</strong>`
                            );

                            const sTableId = this.tree.getId();
                            const iRowCount = aScoreCard.length;

                            this.visibleRowCounts[sTableId] = iRowCount;
                        } else {
                            const total2 = 0;

                            const tyTrong = 0;
                            const sTotalTytrong = `<strong>${tyTrong} %</strong>`;
                            oGMSModel.setProperty(`/scorecards/catalog`, aScoreCards);
                            const value = oGMSModel.getProperty("/scorecards/catalog");
                            const model =
                                this.getModel("detailGMS").getProperty("/thongTinGoiMuaSam");

                            model.map((item: any) => {
                                console.log(item.FolderType);
                            });
                            oGMSModel.setProperty(`/headers/0/PassFail`, sScrCardPassFail);
                            oGMSModel.setProperty(`headers/0/TotalTytrong`, sTotalTytrong);
                            oGMSModel.setProperty(
                                `headers/0/TotalScore`,
                                `<strong>${total}</strong>`
                            );
                            oGMSModel.setProperty(
                                `headers/0/TotalConvScore`,
                                `<strong>${total2}</strong>`
                            );

                            const sTableId = this.tree.getId();
                            const iRowCount = aScoreCards.length;

                            this.visibleRowCounts[sTableId] = iRowCount;
                        }
                    })
                    .catch((error: Error) => {
                        console.error(error);
                    });
            },
        });
    }

    /**
     * Cập nhật số dòng hiển thị tự động cho TreeTable sau khi dữ liệu thay đổi
     */
    public onRowsUpdate(event: any) {
        const oTable = <TreeTable>event.getSource();
        const sTableId: string | null = oTable?.getId() ?? null;

        if (sTableId && !(sTableId in this.visibleRowCounts)) {
            const oBinding = <ListBinding>oTable.getBinding("rows");

            let iRowCount = oBinding?.getLength() ?? 0;

            this.visibleRowCounts[sTableId] = iRowCount;
            oTable.setProperty("visibleRowCountMode", VisibleRowCountMode.Auto);
            oTable.setProperty(
                "visibleRowCountMode",
                this.visibleRowCounts[sTableId]
            );
            oTable.setFixedColumnCount(1);
        }
    }

    /**
     * Cập nhật số dòng hiển thị khi người dùng mở/đóng node trong TreeTable
     */
    public onToggleOpenState(event: any) {
        const bExpanded = event.getParameter("expanded") as boolean;
        const iRowIndex = event.getParameter("rowIndex") as number;

        const oTable = event.getSource();
        const sTableId: string | null = oTable?.getId() ?? null;

        if (!sTableId) return;

        const iChildCount = this.getChildCount(oTable, iRowIndex);

        if (bExpanded) {
            this.visibleRowCounts[sTableId] += iChildCount;
        } else {
            this.visibleRowCounts[sTableId] += iChildCount;
        }

        oTable.setProperty("visibleRowCount", this.visibleRowCounts[sTableId]);
    }

    /**
     * Format text hiển thị dạng in đậm
     */
    public setTextBold(value: any) {
        return `<strong>${value}</strong>`;
    }

    /**
     * Xác định điều kiện hiển thị điểm theo level và loại folder
     */
    public setScoreVisible(part1: number, part2: string) {
        return part1 === 3 && part2 === "1";
    }

    /**
     * Format text PASS/FAIL/N-A với style hiển thị tương ứng
     */
    public getPassFailText(sValue: any) {
        let sFormattedVal = "Không xác định";

        if (!sValue || sValue == "") {
            sFormattedVal = "N/A";
        } else if (sValue == "PASS") {
            sFormattedVal = `<span style="font-weight:bold; color:green;">PASS</span>`;
        } else if (sValue) {
            sFormattedVal = `<span style="font-weight:bold; color:green;">FAIL</span>`;
        }

        return sFormattedVal;
    }

    /**
     * Tính lại điểm, tổng điểm và điểm quy đổi khi người dùng thay đổi giá trị chấm điểm
     */
    public onInputChange(event: Select$ChangeEvent) {
        const input = event.getSource();

        const oModel = this.getModel("gmsHeader");
        const oRow = <TableRow>input.getParent();

        const oContext = oRow.getBindingContext("gmsHeader");

        const sPath = oContext?.getPath();
        let nToltalScore = 0;

        let nTotalConvScore = 0;
        let sTytrong = <string>oContext?.getProperty("Tytrong");
        let tytrong: number = 0;
        let score: number = 0;
        let convScore: number = 0;
        let DiemNcc = oContext?.getProperty("DiemNcc");
        let diem = parseInt(DiemNcc);

        if (isNaN(diem)) diem = 0;

        if (sTytrong && sTytrong.trim().length > 0) {
            tytrong = <number>numeral(sTytrong).value();
        }

        score = parseFloat((diem * tytrong).toFixed(2));

        if (sPath) {
            oModel.setProperty(`${sPath}/Score`, score);

            const sParentPath = "/scorecards/catalog";

            let parentData = <ParentData[]>oModel.getProperty(sParentPath);

            let bChanged = false;

            parentData.forEach((parent) => {
                let totalScore: number = 0;

                const level3Cat = flatMapDeep(parent.categories, "categories");

                if (level3Cat && level3Cat.length > 0) {
                    const validLevel3Cat = level3Cat.filter((child: Categories) => {
                        const isValid = child.Tytrong && child.Tytrong.trim() !== "";

                        if (!isValid) {
                            console.warn("Bỏ qua node không có Tytrong:", child);
                        }

                        return isValid;
                    });
                    totalScore = sumBy(validLevel3Cat, "Score");

                    parent.categories = parent.categories.map((cat) => {
                        if (cat.categories) {
                            cat.categories = cat.categories.filter(
                                (c: ParentData) => c.Tytrong && c.Tytrong.trim() !== ""
                            );
                        }

                        return cat;
                    });
                } else {
                    const level2Cat = parent.categories;

                    if (isArray(level2Cat) && level2Cat.length > 0) {
                        const validLevel2Cat = level2Cat.filter(
                            (child) => child.Tytrong && child.Tytrong.trim() !== ""
                        );

                        totalScore = sumBy(validLevel2Cat, "Score");
                    }
                }

                const sTytrongParent = parent.Tytrong;

                parent.Score = roundToTwoDecimals(totalScore);

                nToltalScore = roundToTwoDecimals(nToltalScore + totalScore);

                if (sTytrongParent && sTytrongParent.trim().length > 0) {
                    tytrong = <number>numeral(sTytrongParent).value();

                    convScore = totalScore * tytrong;

                    parent.ConversionScore = roundToTwoDecimals(convScore);

                    nToltalScore = roundToTwoDecimals(nToltalScore + convScore);

                    nTotalConvScore = roundToTwoDecimals(nTotalConvScore + convScore);
                }

                bChanged = true;
            });

            if (bChanged) {
                oModel.setProperty(sParentPath, parentData);
                oModel.setProperty(
                    `headers/0/TotalScore`,
                    `<strong>${nToltalScore}</strong>`
                );
                oModel.setProperty(
                    `headers/0/TotalConvScore`,
                    `<strong>${nTotalConvScore}</strong>`
                );
            }
        }
    }

    /**
     * Làm tròn số đến 2 chữ số thập phân
     */
    public roundToTwoDecimals(num: number) {
        return Math.round((num + Number.EPSILON) * 100) / 100;
    }

    /**
     * Xử lý thay đổi PASS/FAIL, validate ghi chú và cập nhật trạng thái PassFail cho node cha và header
     */
    public onDiemTxtChange(event: any) {
        let select = event.getSource();
        let c = select.getParent();

        let cell = c.getParent();
        let selectKey = select.getSelectedKey();
        let textArea = cell.getCells()[10];

        let value = textArea.getValue().trim();

        if (select === "PASS" || selectKey === "FAIL") {
            if (!value) {
                textArea.setValueState("Error");
                textArea.setValueStateText("Không được để trống");
            } else {
                textArea.setValueState("None");
            }
        } else {
            textArea.setValueState("None");
        }

        const oInput = <Select>event.getSource();

        const oModel = this.getModel("gmsHeader");
        const oRow = <TableRow>oInput.getParent();
        const oContext = oRow.getBindingContext("gmsHeader");
        const sPath = oContext?.getPath();

        const parts = trimLeadingSlash(sPath).split("/");
        const sParentPath = "/" + parts[0] + "/" + parts[1] + "/" + parts[2];

        let parent = oModel.getProperty(sParentPath);

        let bChanged = false;
        let sPassFail = "";
        let sScrCardPassFail = "";

        const level3Cat = flatMapDeep(parent.categories, "categories");

        if (isArray(level3Cat) && level3Cat.length > 0) {
            level3Cat.forEach((item: any, index: number) => {
                if (sParentPath != item.DiemTxt) {
                    if (sParentPath != "FAIL") {
                        if (item.DiemTxt !== "") sPassFail = item.DiemTxt;
                        bChanged = true;
                    }
                }
            });
        } else {
            const level2Cat = parent.categories;
            level2Cat.forEach((item: any, index: number) => {
                if (sPassFail != item.DiemTxt) {
                    if (sPassFail != "FAIL") {
                        if (item.DiemTxt !== "") sPassFail = item.DiemTxt;
                        bChanged = true;
                    }
                }
            });
        }

        if (bChanged) {
            oModel.setProperty(`${sParentPath}/PassFail`, sParentPath);

            const parents = oModel.getProperty("/scorecrad/catalog");

            let textArea = parents.getCe;

            parents.forEach((parent: any, index: number) => {
                if (sScrCardPassFail != parent.PassFail) {
                    if (sScrCardPassFail != "FAIL") {
                        if (parent.PassFail !== "") sScrCardPassFail = parent.PassFail;
                    }
                }
            });

            oModel.setProperty(`/headers/0/PassFail`, sScrCardPassFail);
        }
    }

    /**
     * Quyết định hiển thị cột ghi chú theo level (chỉ hiện level 3 và 4)
     */
    public setVisibleGhiChu(level: any) {
        return level === 3 || level === 4;
    }

    /**
     * Thu gọn toàn bộ TreeTable và reset số dòng hiển thị
     */
    private onCollapseAll() {
        this.tree.collapseAll();
        const sTableId = this.tree.getId() ?? null;
        this.tree.setProperty("visibleRowCount", this.scorCard);
        this.visibleRowCounts[sTableId] = this.scorCard;
    }

    /**
     * Mở rộng toàn bộ TreeTable và cập nhật lại visibleRowCount
     */
    public onExpandAll() {
        this.tree.expandToLevel(1998);
        const sTableId = this.tree.getId() ?? null;
        this.visibleRowCounts[sTableId] =
            this.scorCard + this.navScorCard + this.navItemScorCard;

        this.tree.setProperty("visibleRowCout", this.visibleRowCounts[sTableId]);
    }

    /**
     * Mở dialog cập nhật báo giá và set trạng thái hiển thị các category
     */
    private onOpenDailogUpdateGia() {
        const model = this.getModel("BaoGia");
        const modelBaoGiaEdit = this.getModel("BaoGiaEdit");
        modelBaoGiaEdit.setProperty("/check", false);
        const catelog = model.getProperty("/catalog");
        const categories = catelog[0].categories;
        categories.map((item: any) => (item.visible = true));
        model.refresh();
    }

    /**
     * Lưu báo giá mới, chuẩn hóa thuế/chiết khấu và gửi dữ liệu lên OData
     */
    private onSaveNewBaoGia() {
        const model = this.getModel("BaoGia");
        const modelBaoGiaEdit = this.getModel("BaoGiaEdit");
        const catalog = model.getProperty("/catalog");
        const categories = catalog[0].categories;
        categories.map((item: any) => (item.visible = false));

        const data = categories.map((item: any, index: any) => {
            let thue = parseFloat(categories[index].Thue);
            let ck = parseFloat(categories[index].ChietKhau);
            if (isNaN(thue)) {
                thue = 0;
            }

            if (thue >= 1) thue = thue / 100;
            if (isNaN(ck)) {
                ck = 0;
            }
            if (ck >= 1) ck = ck / 100;

            return {
                Magms: item.Magms,
                Banfn: item.Banfn,
                Bnfpo: item.Bnfpo,
                Mancc: item.Mancc,
                Gia: categories[index].Gia,
                Thue: `${thue}`,
                ChietKhau: `${ck}`,
                Waers: item.Waers,
                Menge: item.Menge,
            };
        });

        this.oDataModel2.create("/NCCBGHeaderSet", {
            Magms: this.Magms,
            Mancc: this.Mancc,
            Wiid: this.WorkflowId,
            ToNCCBG: data,
        });
        model.refresh();
        modelBaoGiaEdit.setProperty("/check", true);
    }

    /**
     * Format số lượng, loại bỏ phần thập phân .000
     */
    private formaquantity(quantity: string) {
        if (!quantity) return;

        const result = quantity.replace(/\.000$/, "");

        return result;
    }

    /**
     * Tính lại thành tiền khi thay đổi số lượng, giá, thuế hoặc chiết khấu
     */
    public changeTotal(event: Input$ChangeEvent) {
        const model = this.getModel("BaoGia");

        const path = event
            .getSource()
            .getParent()
            ?.getParent()
            ?.getBindingContext("BaoGia") as any;

        const soluong = model.getProperty(`${path}/Menge`);
        const gia = model.getProperty(`${path}/Gia`);
        const thue = model.getProperty(`${path}/Thue`);
        const chietkhau = model.getProperty(`${path}/ChietKhau`);
        const giaTruoc = soluong * gia;
        const giaSauCk = giaTruoc - giaTruoc * (chietkhau / 100);
        const total = giaSauCk + giaSauCk * (thue / 100);

        model.setProperty(`${path}/ThanhTien`, total);
    }

    /**
     * Clear trạng thái lỗi của TextArea khi người dùng bắt đầu nhập ghi chú
     */
    public onTextAraLiveChange(event: any) {
        let textArea = event.getSource();
        let value = textArea.getValue().trim();

        if (value) {
            textArea.setValueState("None");
        }
    }

    /**
     * Load chi tiết gói mua sắm theo Magms và WorkflowId
     */
    public detailGmsCD___D(Magms: string) {
        const filters: Filter[] = [
            new Filter("Magms", FilterOperator.EQ, Magms),
            new Filter("Wiid", FilterOperator.EQ, this.WorkflowId),
        ];
        const path = "/GMSHeaderDTSet";
        const model = this.getModel("detailGMS");
        this.oDataModel3.read(path, {
            filters: filters,
            success: (odata: any) => {
                model.setProperty("/thongTinGoiMuaSam", odata.results);
            },
            error: (error: Error) => {
                console.log(error);
            },
        });
    }
}
