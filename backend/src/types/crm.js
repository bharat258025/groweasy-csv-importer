const { z } = require('zod');

/**
 * Allowed enum values dictated by the assignment spec.
 * The AI is instructed to only ever emit one of these, or null for data_source.
 */
const CRM_STATUS_VALUES = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];

const DATA_SOURCE_VALUES = [
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
];

/**
 * A single CRM record as returned by the AI extraction pipeline.
 */
const CrmRecordSchema = z.object({
  source_row_index: z.number().int(),
  created_at: z.string().nullable(),
  name: z.string().nullable(),
  email: z.string().nullable(),
  country_code: z.string().nullable(),
  mobile_without_country_code: z.string().nullable(),
  company: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  lead_owner: z.string().nullable(),
  crm_status: z.enum(CRM_STATUS_VALUES).nullable(),
  crm_note: z.string().nullable(),
  data_source: z.enum(DATA_SOURCE_VALUES).nullable(),
  possession_time: z.string().nullable(),
  description: z.string().nullable(),
});

/**
 * A skipped record: the AI determined it lacked both email and mobile,
 * or the row could not be extracted at all.
 */
const SkippedRecordSchema = z.object({
  source_row_index: z.number().int(),
  reason: z.string(),
});

/**
 * The strict JSON shape we require Gemini to return for each batch.
 */
const AiBatchResponseSchema = z.object({
  imported: z.array(CrmRecordSchema),
  skipped: z.array(SkippedRecordSchema),
});

module.exports = {
  CRM_STATUS_VALUES,
  DATA_SOURCE_VALUES,
  CrmRecordSchema,
  SkippedRecordSchema,
  AiBatchResponseSchema,
};
