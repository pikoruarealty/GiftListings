/**
 * The exact wording of the one-time-code message.
 *
 * Indian operators only deliver a transactional SMS whose text matches a template
 * registered on the DLT platform (TRAI). The registered template uses the variable
 * markers `{#var#}`; this function produces the same text with the values filled in.
 * Change the wording here only together with a new DLT registration and the
 * template id the provider is configured with: an unregistered message is silently
 * dropped. See PropCompare `docs/deployment/sms-dlt-preparation.md`.
 */
export const OTP_VALID_MINUTES = 5;

export const OTP_DLT_TEMPLATE =
  '{#var#} is your GIFT Listings verification code. It is valid for {#var#} minutes. Do not share it with anyone.';

export const renderOtpMessage = (code: string): string =>
  OTP_DLT_TEMPLATE.replace('{#var#}', code).replace('{#var#}', String(OTP_VALID_MINUTES));
