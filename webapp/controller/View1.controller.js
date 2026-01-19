sap.ui.define([
    "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast"
], (Controller, JSONModel, MessageToast) => {
    "use strict";

    return Controller.extend("fileuploadnsp.fileuploadapp.controller.View1", {
        onInit: function () {
      this.getView().setModel(new JSONModel({
    ExcelData: [],
    TotalEfforts: 0
  }));
    },

    onFileUpload: function (oEvent) {
      const file = oEvent.getParameter("files")[0];
      if (!file) {
        return;
      }

      const fileName = file.name.toLowerCase();
      const reader = new FileReader();

      reader.onload = (e) => {
        let workbook;

        if (fileName.endsWith(".csv")) {
          workbook = XLSX.read(e.target.result, { type: "string" });
        } else {
          workbook = XLSX.read(e.target.result, { type: "array" });
        }

        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        const rawData = XLSX.utils.sheet_to_json(worksheet, {
          defval: ""
        });

        const mappedData = rawData.map(row => ({
          date:  this._convertExcelDate(row["Date"]),
          billingMonth: this._convertExcelDate(row["Billing Month"]),
          ticketProject: row["ME Ticket / Project"],
          objectId: row["Object Id (Tech,)"],
          description: row["Description"],
          techMod: row["Tech / Mod"],
          consultantName: row["Consultant name"],
          funcTech: row["Functional/Technical"],
          effortCategory: row["Effort Category"],
          efforts:  Number(row["Efforts (in hrs 0.25,0.5,0.75 or whole numbers)"]) || 0
        }));
        // ✅ Calculate total
const totalEfforts = mappedData.reduce((sum, row) => {
  return sum + row.efforts;
}, 0);

// ---- Day-wise summary ----
const dayTotalsMap = {}; // { yyyy-mm-dd: total }

mappedData.forEach(item => {
  if (!item.date) return;

  const dayKey = item.date.toISOString().split("T")[0];
  dayTotalsMap[dayKey] = (dayTotalsMap[dayKey] || 0) + item.efforts;
});

// Convert map → array (for table binding)
const dayWiseTotals = Object.keys(dayTotalsMap).map(key => ({
  date: new Date(key),
  totalEfforts: dayTotalsMap[key]
}));

// Sort by date
dayWiseTotals.sort((a, b) => a.date - b.date);

// Set model data
const oModel = this.getView().getModel();
oModel.setProperty("/ExcelData", mappedData);
oModel.setProperty("/DayWiseTotals", dayWiseTotals);


        this.getView().getModel().setProperty("/ExcelData", mappedData);
        this.getView().getModel().setProperty("/TotalEfforts", totalEfforts.toFixed(2));


        MessageToast.show("File uploaded successfully");
      };

      if (fileName.endsWith(".csv")) {
        reader.readAsText(file);
      } else {
        reader.readAsArrayBuffer(file);
      }
    },

    _convertExcelDate: function (excelDate) {
  if (!excelDate) {
    return null;
  }

  // If already a Date object
  if (excelDate instanceof Date) {
    return excelDate;
  }

  // Excel serial number → JS Date
  if (typeof excelDate === "number") {
    const utcDays = excelDate - 25569;
    const utcValue = utcDays * 86400;
    return new Date(utcValue * 1000);
  }

  // If string date (CSV case)
  return new Date(excelDate);
}

    });
});