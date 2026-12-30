import { DashboardRequest } from "../../generated/graphql";
import { ColDef, ICellRendererParams } from "@ag-grid-community/core";
import { Button } from "react-bootstrap";
import { RecordValidation } from "../../components/RecordValidation";
import { REQUEST_STATUS_MAP } from "../../configs/recordValidationMaps";
import { Check } from "@material-ui/icons";
import {
  getAgGridBooleanColFilterConfigs,
  getAgGridBooleanValueFormatter,
  getAgGridDateColFilterConfigs,
} from "../../utils/agGrid";
import { DownloadOption } from "../../hooks/useDownload";
import { BuildDownloadOptionsParamsBase } from "../../types/shared";
import {
  createCustomHeader,
  lockIcon,
  toolTipIcon,
} from "../../configs/gridIcons";
import { buildFieldToHeaderName } from "../../utils/fieldToHeaderName";
import { setupEditableFields } from "../../utils/setupEditableFields";

type BuildDownloadOptionsParams = BuildDownloadOptionsParamsBase & {
  // Put additional parameters here if needed
};

export function buildDownloadOptions({
  getCurrentData,
  currentColDefs,
}: BuildDownloadOptionsParams): Array<DownloadOption> {
  return [
    {
      buttonLabel: "Download as TSV",
      files: [
        { columnDefsForDownload: currentColDefs, dataGetter: getCurrentData },
      ],
    },
  ];
}

export const requestColDefs: ColDef<DashboardRequest>[] = [
  {
    headerName: "View Samples",
    cellRenderer: (params: ICellRendererParams) => {
      return (
        <div style={{ display: "flex", alignItems: "center", height: "100%" }}>
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => {
              if (params.data.igoRequestId !== undefined) {
                params.context.navigateFunction(
                  `/requests/${params.data.igoRequestId}`
                );
              }
            }}
          >
            View
          </Button>
        </div>
      );
    },
    sortable: false,
  },
  {
    headerName: "Status",
    cellRenderer: (params: ICellRendererParams<DashboardRequest>) => {
      if (!params.data) return null;
      const {
        igoRequestId,
        validationStatus,
        validationReport,
        toleratedSampleErrors,
      } = params.data;
      // add check for toleratedSampleErrors if ultimately deciding to displaying tolerated errors always
      // even on the request validation error popup
      return validationReport !== null && validationReport !== "{}" ? (
        <RecordValidation
          validationStatus={validationStatus}
          validationReport={validationReport}
          toleratedSampleErrors={toleratedSampleErrors}
          modalTitle={`Error report for request ${igoRequestId}`}
          recordStatusMap={REQUEST_STATUS_MAP}
        />
      ) : (
        <Check className="check-icon" />
      );
    },
    sortable: false,
  },
  {
    field: "igoRequestId",
    headerName: "IGO Request ID",
  },
  {
    field: "igoProjectId",
    headerName: "IGO Project ID",
  },
  {
    field: "igoDeliveryDate",
    headerName: "IGO Delivery Date",
    ...getAgGridDateColFilterConfigs(),
  },
  {
    field: "ilabRequestId",
    headerName: "iLab Request ID",
  },
  {
    field: "importDate",
    headerName: "Last Updated",
    ...getAgGridDateColFilterConfigs(),
  },
  {
    field: "totalSampleCount",
    headerName: "# Samples",
  },
  {
    field: "investigatorName",
    headerName: "Investigator Name",
  },
  {
    field: "investigatorEmail",
    headerName: "Investigator Email",
  },
  {
    field: "genePanel",
    headerName: "Gene Panel",
  },
  {
    field: "labHeadName",
    headerName: "Lab Head Name",
  },
  {
    field: "labHeadEmail",
    headerName: "Lab Head Email",
  },
  {
    field: "qcAccessEmails",
    headerName: "QC Access Emails",
  },
  {
    field: "dataAccessEmails",
    headerName: "Data Access Emails",
  },
  {
    field: "bicAnalysis",
    headerName: "BIC Analysis",
    ...getAgGridBooleanColFilterConfigs(),
    ...getAgGridBooleanValueFormatter({
      trueVal: true,
      falseVal: false,
    }),
  },
  {
    field: "isCmoRequest",
    headerName: "CMO Request?",
    ...getAgGridBooleanColFilterConfigs(),
    ...getAgGridBooleanValueFormatter({
      trueVal: true,
      falseVal: false,
    }),
  },
  {
    field: "otherContactEmails",
    headerName: "Other Contact Emails",
  },
  {
    field: "projectManagerName",
    headerName: "Project Manager Name",
  },
  {
    field: "piEmail",
    headerName: "PI Email",
  },
  {
    field: "dataAnalystName",
    headerName: "Data Analyst Name",
  },
  {
    field: "dataAnalystEmail",
    headerName: "Data Analyst Email",
  },
  {
    field: "changelog",
    headerName: "Reason for Change",
    headerTooltip:
      "Mandatory description of reason for making changes to request metadata (used for auditing purposes).",
    headerComponentParams: createCustomHeader(lockIcon + toolTipIcon),
    maxWidth: 600,
  },
];

export const editableRequestFields = new Set([
  "piEmail",
  "investigatorName",
  "investigatorEmail",
  "genePanel",
]);

export function setupEditableRequestFields(
  requestColDefs: Array<ColDef>,
  editableFieldsList: Set<string>
) {
  setupEditableFields({
    colDefs: requestColDefs,
    editableFieldsList,
    getRecordId: (data) => data?.igoRequestId,
  });
}

setupEditableRequestFields(requestColDefs, editableRequestFields);

export const fieldToHeaderName = buildFieldToHeaderName(requestColDefs);
