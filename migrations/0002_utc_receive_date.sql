-- ‏שלב 1 — ‏ריפוי: ‏שורה ערומה שכבר קיבלה תאום-ISO.
-- ‏קורה כשהקוד נפרס ‏ומשיכה אחת נכנסה **‏לפני** ‏שהמיגרציה רצה. ‏בלי השלב הזה
-- ‏ה-UPDATE ‏שלמטה מתנגש ב-UNIQUE ‏ו**‏קורס** — ‏נמדד:
-- `D1_ERROR: UNIQUE constraint failed: messages.source, messages.receive_date, messages.provider`
DELETE FROM messages AS m
WHERE m.receive_date LIKE '____-__-__ __:__:__'
  AND EXISTS (
    SELECT 1 FROM messages t
    WHERE t.source = m.source
      AND t.provider = m.provider
      AND t.receive_date =
        CASE
          WHEN m.receive_date >= strftime('%Y-%m-%d 03:00:00', date(substr(m.receive_date, 1, 4) || '-04-01', 'weekday 0', '-9 days'))
           AND m.receive_date <  strftime('%Y-%m-%d 01:00:00', date(substr(m.receive_date, 1, 4) || '-11-01', 'weekday 0', '-7 days'))
          THEN strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(m.receive_date, '-3 hours'))
          ELSE strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(m.receive_date, '-2 hours'))
        END
  );

-- ‏שלב 2 — ‏ההמרה. `date(Y||'-04-01','weekday 0','-9 days')` ‏הוא "‏השישי שלפני יום
-- ‏ראשון האחרון במרץ"; `date(Y||'-11-01','weekday 0','-7 days')` ‏הוא "‏יום ראשון
-- ‏האחרון באוקטובר". ‏השעות 03:00/01:00 ‏אינן שרירותיות — ‏ראה סיכון 5.
UPDATE messages
SET receive_date =
  CASE
    WHEN receive_date >= strftime('%Y-%m-%d 03:00:00', date(substr(receive_date, 1, 4) || '-04-01', 'weekday 0', '-9 days'))
     AND receive_date <  strftime('%Y-%m-%d 01:00:00', date(substr(receive_date, 1, 4) || '-11-01', 'weekday 0', '-7 days'))
    THEN strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(receive_date, '-3 hours'))
    ELSE strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(receive_date, '-2 hours'))
  END
WHERE receive_date LIKE '____-__-__ __:__:__';
