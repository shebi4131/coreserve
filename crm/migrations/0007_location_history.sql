-- Keep each location-sharing session's route, distance and update count, and let the live map be reset without losing history.
ALTER TABLE tracking_sessions ADD COLUMN path TEXT;
ALTER TABLE tracking_sessions ADD COLUMN points INTEGER NOT NULL DEFAULT 1;
ALTER TABLE tracking_sessions ADD COLUMN distance REAL NOT NULL DEFAULT 0;
ALTER TABLE tracking_sessions ADD COLUMN cleared TEXT;
UPDATE tracking_sessions SET path=json_array(json_array(lat,lng,round(accuracy),captured)) WHERE path IS NULL AND lat IS NOT NULL;
