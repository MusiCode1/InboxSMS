/**
 * דגלי-מדידה. פקודת-המשימה §8ג: הדגל כבוי כשהמשתנה חסר או אינו `1`.
 * מודול טהור — ראו את הערת-הפתיחה ב-`phone.ts`.
 */
export function isDebugOn(value: string | undefined): boolean {
	return value === '1';
}
