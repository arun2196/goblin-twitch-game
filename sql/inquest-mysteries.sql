CREATE TABLE IF NOT EXISTS inquest_mysteries (
  mystery_key TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  answer TEXT NOT NULL,
  aliases_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(aliases_json)),
  opening_line TEXT NOT NULL CHECK (length(opening_line) BETWEEN 1 AND 480),
  witness_guidance TEXT NOT NULL
);

INSERT INTO inquest_mysteries
  (mystery_key, category, answer, aliases_json, opening_line, witness_guidance)
VALUES
  ('isaac-clarke', 'Character', 'Isaac Clarke', '["Isac Clark"]',
   'A character for the court. I saw his work order. It said repair the ship. Nobody mentioned what happened to the crew.',
   'Confirm engineering if asked about work. A tool found a second use. Give at most one clue per reply. Withhold the name of the ship.'),
  ('freddie-mercury', 'Person', 'Freddie Mercury', '["Freddy Mercury","Farrokh Bulsara"]',
   'A real person this time. I saw him raise one hand and a stadium full of strangers waited for their turn to sing.',
   'Confirm a singer. If asked about instruments, recall a piano. Keep the band name for the reveal.'),
  ('jurassic-park', 'Film', 'Jurassic Park', '["Jurassic Park 1993"]',
   'A film. I took the preview tour. When the power went out, something beyond the fence noticed before our guide did.',
   'Target the original film. Answer questions about the island or the extinct animals one detail at a time. Sequels are distinct.'),
  ('one-ring', 'Fictional object', 'The One Ring', '["One Ring","Isildur''s Bane"]',
   'An object small enough for my pocket. Its previous owner has filed several hundred missing property reports.',
   'Confirm it can be worn. Hint that giving it away takes considerable effort. Withhold the inscription.'),
  ('we-will-rock-you', 'Song', 'We Will Rock You', '["Queen We Will Rock You"]',
   'A song. Half the audience claimed to be percussionists. Having seen the state of the floorboards, I believe them.',
   'Confirm that a crowd can perform the rhythm. Guitar does appear. Avoid lyrics and keep the full beat for the reveal.')
ON CONFLICT(mystery_key) DO NOTHING;
