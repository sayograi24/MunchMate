-- Publish the requested contact details once. Later edits remain under Admin Settings.
INSERT INTO system_settings (setting_key, setting_value) VALUES
  ('business_email', 'kathayatinternationl@gmail.com'),
  ('business_phone', '9803333504')
ON CONFLICT(setting_key) DO UPDATE SET
  setting_value = excluded.setting_value,
  updated_by = NULL,
  updated_at = CURRENT_TIMESTAMP
WHERE system_settings.setting_value <> excluded.setting_value;
