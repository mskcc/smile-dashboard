import { CohortBuilderSample } from "../components/CohortBuilderContainer";
import { TempoCohortRequest } from "../generated/graphql";

const SELECTABLE_COHORT_TYPES = ["investigator", "operational"];
// MSKWESRP is not selectable in the dropdown but is valid when passed through
const VALID_COHORT_TYPES = new Set([...SELECTABLE_COHORT_TYPES, "MSKWESRP"]);

export function validateCohortBuilderInput(
  tempoCohortRequest: TempoCohortRequest,
  cohortSamples: CohortBuilderSample[]
) {
  // Simple validation: check required fields are filled and at least one sample
  if (
    tempoCohortRequest.cohortId.trim() === "" ||
    tempoCohortRequest.projectTitle.trim() === "" ||
    tempoCohortRequest.projectSubtitle.trim() === "" ||
    tempoCohortRequest.endUsers.length === 0 ||
    tempoCohortRequest.pmUsers.length === 0 ||
    tempoCohortRequest.type.trim() === ""
  ) {
    alert("Missing one or more required fields.");
    return false;
  }
  if (!VALID_COHORT_TYPES.has(tempoCohortRequest.type)) {
    // these are fixed options so if this check fails then something is seriously wrong
    alert(
      `Invalid project type: ${
        tempoCohortRequest.type
      }\nMust be one of: ${SELECTABLE_COHORT_TYPES.join(", ")}`
    );
    return false;
  }
  if (cohortSamples.length === 0) {
    alert("Cohort must contain at least one sample.");
    return false;
  }
  const samplesMissingCmoId = cohortSamples.filter(
    (sample) => !sample.cmoSampleName?.trim()
  );
  if (samplesMissingCmoId.length > 0) {
    alert(
      `Found samples with missing CMO Sample Names: ${samplesMissingCmoId.length}\n\nPlease remove or fix sample metadata before including in cohort.`
    );
    return false;
  }
  return true;
}
