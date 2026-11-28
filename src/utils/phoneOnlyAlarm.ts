/** Shared with TaskNotes Companion's phone-only alarm marker. */
export const PHONE_ONLY_ALARM_FIELD = "companion_alarm";

export function isPhoneOnlyAlarmValue(value: unknown): boolean {
	return value === true || (typeof value === "string" && value.trim().toLowerCase() === "true");
}
