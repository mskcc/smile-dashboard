import { AgGridReact } from "@ag-grid-community/react";
import { AgGridReact as AgGridReactType } from "@ag-grid-community/react";
import { RefObject, ClipboardEvent, useEffect } from "react";
import {
  CellDoubleClickedEvent,
  CellEditRequestEvent,
  ColDef,
  ITooltipParams,
  RowClassRules,
} from "@ag-grid-community/core";
import { useNavigate } from "react-router-dom";
import { createCustomHeader, lockIcon } from "../configs/gridIcons";
import { RecordChange } from "../types/shared";
import { CACHE_BLOCK_SIZE } from "../configs/shared";
import { allEditableSampleFields } from "../pages/samples/config";
import { editableRequestFields } from "../pages/requests/config";
import { CohortBuilderSample } from "./CohortBuilderContainer";
import { useUserEmail } from "../contexts/UserEmailContext";

const allEditableSampleAndRequestFields = new Set([
  ...Array.from(allEditableSampleFields),
  ...Array.from(editableRequestFields),
]);

function getTooltipValue(params: ITooltipParams) {
  if (!params.colDef || !("field" in params.colDef)) return undefined;
  const field = params.colDef.field;
  if (
    (field === "cancerType" || field === "cancerTypeDetailed") &&
    params.value === "N/A"
  ) {
    return (
      "This code might have changed between different versions of the Oncotree API. " +
      "For more details, visit oncotree.mskcc.org/mapping"
    );
  }
  if (
    allEditableSampleFields.has(field!) &&
    params.data?.sampleCategory === "clinical"
  ) {
    return "Clinical samples are not editable";
  }
  if (
    allEditableSampleAndRequestFields.has(field!) &&
    !params.context?.userEmail
  ) {
    if (field === "billed") {
      return "Click to log in and mark sample as billed";
    }
    return "Must be logged in to make changes to this data";
  }
  if (!allEditableSampleAndRequestFields.has(field!)) {
    return "This column is read-only";
  }
}

export function AgGridCustomTooltip(props: ITooltipParams) {
  return (
    <div className="ag-custom-tooltip">
      <span>{props.value}</span>
    </div>
  );
}

const defaultColDef: ColDef = {
  sortable: true,
  resizable: true,
  editable: false,
  headerComponentParams: createCustomHeader(lockIcon),
  tooltipValueGetter: (params: ITooltipParams) => getTooltipValue(params),
  tooltipComponent: AgGridCustomTooltip,
};

interface EditableGridProps {
  changes: Array<RecordChange>;
  handleCellEditRequest: (params: CellEditRequestEvent) => Promise<void>;
  handlePaste: (e: ClipboardEvent<HTMLDivElement>) => void;
}

interface NonEditableGridProps {
  changes?: undefined;
  handleCellEditRequest?: undefined;
  handlePaste?: undefined;
}

interface DataGridPropsBase {
  gridRef: RefObject<AgGridReactType<any>>;
  colDefs: Array<ColDef<any>>;
  refreshData: () => void;
  selectedRowIds: CohortBuilderSample[];
  onSelectionChanged: (
    ids:
      | CohortBuilderSample[]
      | ((prev: CohortBuilderSample[]) => CohortBuilderSample[])
  ) => void;
  onCellDoubleClicked?: (params: CellDoubleClickedEvent) => void;
  rowClassRules?: RowClassRules;
  // Optional hook for callers to enrich a freshly (re)selected row with data that isn't
  // part of the underlying grid row (e.g. cohort validation issues).
  enrichSelectedRow?: (row: CohortBuilderSample) => CohortBuilderSample;
}

type DataGridProps = DataGridPropsBase &
  // Ensure that either all editing props are used or none are
  (EditableGridProps | NonEditableGridProps);

export function DataGrid({
  gridRef,
  colDefs,
  refreshData,
  changes,
  handleCellEditRequest,
  handlePaste,
  selectedRowIds,
  onSelectionChanged,
  onCellDoubleClicked,
  rowClassRules,
  enrichSelectedRow,
}: DataGridProps) {
  const navigate = useNavigate();
  const { userEmail } = useUserEmail();

  // ensures that records removed from CohortBuilder table also updates selection in main DataGrid table
  useEffect(() => {
    if (gridRef.current && gridRef.current.api) {
      gridRef.current.api.forEachNode((node: any) => {
        const shouldBeSelected = selectedRowIds.some(
          (item) => item.primaryId === node.data?.primaryId
        );
        if (node.isSelected() !== shouldBeSelected) {
          node.setSelected(shouldBeSelected);
        }
      });
    }
  }, [selectedRowIds, gridRef, colDefs]);

  // Callback for selection change
  const handleGridSelectionChanged = (event: any) => {
    const selectedNodes = event.api.getSelectedNodes();
    const visibleSelected = selectedNodes.map((node: any) => {
      const rawSample: CohortBuilderSample = {
        primaryId: node.data?.primaryId,
        cmoSampleName: node.data?.cmoSampleName,
        mafCompleteStatus: node.data?.mafCompleteStatus,
        sampleCohortIds: node.data?.sampleCohortIds,
        initialPipelineRunDate: node.data?.initialPipelineRunDate,
        embargoDate: node.data?.embargoDate,
      };
      return enrichSelectedRow ? enrichSelectedRow(rawSample) : rawSample;
    });

    // compute set of primaryIds currently visible in the grid (loaded blocks)
    const visiblePrimaryIds: string[] = [];
    event.api.forEachNode((node: any) => {
      if (node.data?.primaryId) visiblePrimaryIds.push(node.data.primaryId);
    });

    onSelectionChanged(
      (
        prevSelected:
          | CohortBuilderSample[]
          | ((p: CohortBuilderSample[]) => CohortBuilderSample[])
      ) => {
        // support both functional and direct setter usage
        const prev =
          typeof prevSelected === "function" ? prevSelected([]) : prevSelected;

        // find visible rows from prev that were deselected (visible & not present in visibleSelected)
        const visibleDeselected = prev.filter(
          (p) =>
            visiblePrimaryIds.includes(p.primaryId) &&
            !visibleSelected.some(
              (v: { primaryId: string }) => v.primaryId === p.primaryId
            )
        );

        // keep previous selections except explicit visible deselections
        const keptSelections = prev.filter(
          (p) => !visibleDeselected.some((d) => d.primaryId === p.primaryId)
        );

        // add newly selected visible rows that aren't already kept
        const addedSelections = visibleSelected.filter(
          (id: { primaryId: string }) =>
            !keptSelections.some((k) => k.primaryId === id.primaryId)
        );

        return [...keptSelections, ...addedSelections];
      }
    );
  };

  const handleGetRowId = (params: any) => {
    return params.data?.primaryId
      ? params.data?.primaryId
      : params.data.cohortId
      ? params.data.cohortId
      : params.data.igoRequestId
      ? params.data.igoRequestId
      : params.data.smilePatientId
      ? params.data.smilePatientId
      : params.data.recordId
      ? params.data.recordId
      : undefined;
  };

  return (
    <div className="ag-theme-alpine flex-grow-1" onPaste={handlePaste}>
      <AgGridReact
        ref={gridRef}
        rowModelType="serverSide"
        serverSideInfiniteScroll={true}
        cacheBlockSize={CACHE_BLOCK_SIZE}
        columnDefs={colDefs}
        defaultColDef={defaultColDef}
        enableRangeSelection={true}
        onFirstDataRendered={(params) => params.columnApi.autoSizeAllColumns()}
        onGridColumnsChanged={() => refreshData()}
        context={{
          getChanges: () => changes,
          navigateFunction: navigate,
          userEmail,
        }}
        rowClassRules={{
          unlocked: (params) => params.data?.revisable === true,
          locked: (params) => params.data?.revisable === false,
          ...rowClassRules,
        }}
        onCellEditRequest={handleCellEditRequest}
        onCellDoubleClicked={onCellDoubleClicked}
        readOnlyEdit={true}
        tooltipShowDelay={0}
        tooltipHideDelay={60000}
        tooltipMouseTrack={true}
        suppressClipboardPaste={true}
        // these props are for checkbox selection
        getRowId={handleGetRowId}
        rowSelection="multiple"
        suppressRowClickSelection={true}
        onSelectionChanged={handleGridSelectionChanged}
      />
    </div>
  );
}
