export type Polarity = "higher" | "lower" | "neutral";

// "lower"  = decrease is good (green), increase is bad (red)
// "higher" = increase is good (green), decrease is bad (red)
// Anything omitted defaults to "neutral" (slate gray)
export const VARIABLE_POLARITY: Record<string, Polarity> = {
  // --- Patient characteristics ---
  nihss_score: "lower",
  sys_blood_pressure: "lower",
  dis_blood_pressure: "lower",
  glucose: "lower",
  cholesterol: "lower",
  prestroke_mrs: "lower",
  covid_test: "lower",
  hospital_stroke: "lower",
  prenotification: "higher",
  risk_hypertension: "lower",
  risk_diabetes: "lower",
  risk_hyperlipidemia: "lower",
  risk_smoker: "lower",
  risk_previous_ischemic_stroke: "lower",
  risk_previous_hemorrhagic_stroke: "lower",
  risk_coronary_artery_disease_or_myocardial_infarction: "lower",
  risk_congestive_heart_failure: "lower",
  risk_hiv: "lower",
  before_onset_antidiabetics: "lower",
  before_onset_cilostazol: "lower",
  before_onset_clopidrogel: "lower",
  before_onset_ticagrelor: "lower",
  before_onset_ticlopidine: "lower",
  before_onset_prasugrel: "lower",
  before_onset_dipyridamol: "lower",
  before_onset_warfarin: "lower",

  // --- Bleeding ---
  bleeding_source: "higher",
  ich_score: "higher",

  // --- Imaging ---
  imaging_done: "higher",
  door_to_imaging: "lower",

  // --- Treatment ---
  thrombolysis: "higher",
  onset_to_door: "lower",
  door_to_needle: "lower",
  door_to_groin: "lower",

  // --- Patient outcome ---
  qi1: "higher",
  qi4: "higher",
  qi5: "higher",
  qi6: "higher",
  qi7: "higher",
  occup_physiotherapy_received: "higher",

  // --- Discharge ---
  discharge_antidiabetics: "higher",
  discharge_cilostazol: "higher",
  discharge_clopidrogel: "higher",
  discharge_ticagrelor: "higher",
  discharge_ticlopidine: "higher",
  discharge_prasugrel: "higher",
  discharge_dipyridamol: "higher",
  discharge_warfarin: "higher",
  discharge_heparin: "higher",
  discharge_dabigatran: "higher",
  discharge_rivaroxaban: "higher",
  discharge_apixaban: "higher",
  discharge_edoxaban: "higher",
  discharge_nihss_score: "lower",

  // --- Angel Awards (included in case you enable them later) ---
  door_to_needle_60: "lower",
  door_to_needle_45: "lower",
  door_to_groin_120: "lower",
  door_to_groin_90: "lower",
  imaging_ct: "higher",
  stroke_undergoing_dysphagia_screening: "higher",
};

export function getDeltaColorClass(
  variableName?: string,
  direction?: string,
  delta?: string
): string {
  if (!direction || direction === "neutral") return "text-gray-500";

  let polarity: Polarity = variableName
    ? VARIABLE_POLARITY[variableName.toLowerCase()] ?? "neutral"
    : "neutral";

  if (polarity === "neutral") return "text-slate-600";

  // If a binary variable's delta is reporting the "0" (No) category, invert the polarity
  if (delta?.trim().startsWith("0:")) {
    polarity = polarity === "higher" ? "lower" : "higher";
  }

  if (polarity === "higher") {
    return direction === "up" ? "text-emerald-600" : "text-rose-600";
  }

  return direction === "down" ? "text-emerald-600" : "text-rose-600";
}