export const CRM_STATUS_VALUES = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];

export const DATA_SOURCE_VALUES = [
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
];

/**
 * Shape reference for a CrmRecord (JS has no static types, this is documentation only):
 * {
 *   source_row_index, created_at, name, email, country_code,
 *   mobile_without_country_code, company, city, state, country, lead_owner,
 *   crm_status, crm_note, data_source, possession_time, description
 * }
 *
 * Shape reference for a SkippedRecord:
 * { source_row_index, raw_row: { [header]: value }, reason }
 *
 * Shape reference for an ImportResult:
 * { summary: { totalRows, totalImported, totalSkipped, totalBatches, failedBatches },
 *   imported: CrmRecord[], skipped: SkippedRecord[], warnings: string[] }
 */
