-- One-time migration. Previously opened mysteries count as used.
ALTER TABLE inquest_mysteries ADD COLUMN used INTEGER NOT NULL DEFAULT 0 CHECK (used IN (0, 1));
UPDATE inquest_mysteries SET used=1 WHERE mystery_key IN (SELECT mystery_key FROM inquest_rounds);

-- Preserve useful facts from the retired JS testimony in the existing briefs.
UPDATE inquest_mysteries SET witness_guidance = witness_guidance || ' ' ||
  CASE mystery_key
    WHEN 'freddie-mercury' THEN 'He was a man, sang in a band, played piano and is deceased.'
    WHEN 'isaac-clarke' THEN 'The character was sent aboard a ship to make repairs.'
    WHEN 'jurassic-park' THEN 'The film depicts a park on an island populated with cloned dinosaurs.'
    WHEN 'one-ring' THEN 'This object is a ring that fits on a finger; its bearers can struggle to part with it.'
    WHEN 'we-will-rock-you' THEN 'The recording has vocals, crowd-style percussion and electric guitar.'
  END
WHERE mystery_key IN ('freddie-mercury','isaac-clarke','jurassic-park','one-ring','we-will-rock-you');
