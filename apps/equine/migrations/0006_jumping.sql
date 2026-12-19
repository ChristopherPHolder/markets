-- Equine focuses on show jumping. The old mixed demo data (dressage, western, tack listings,
-- property) is cleared; 0007 brings jumping stables, horses, transport and the village.
DELETE FROM posts WHERE user_id IN (SELECT id FROM users WHERE demo = 1);
DELETE FROM horse_results WHERE horse_id IN (
  SELECT h.id FROM horses h JOIN users u ON u.id = h.user_id WHERE u.demo = 1);
DELETE FROM listings WHERE demo = 1 OR user_id IN (SELECT id FROM users WHERE demo = 1);
DELETE FROM horses WHERE user_id IN (SELECT id FROM users WHERE demo = 1);
DELETE FROM users WHERE demo = 1;

-- A jumping horse: the height it has jumped at shows and the height it is schooled over,
-- in centimetres (130 = a 1.30 m class), the third generation of its pedigree, its dam line
-- ("stam"), breeder, character, and whether a trial ride is possible.
ALTER TABLE listings ADD COLUMN level_competed_cm INTEGER;
ALTER TABLE listings ADD COLUMN level_schooled_cm INTEGER;
ALTER TABLE listings ADD COLUMN sire_sire TEXT;
ALTER TABLE listings ADD COLUMN sire_dam TEXT;
ALTER TABLE listings ADD COLUMN dam_dam TEXT;
ALTER TABLE listings ADD COLUMN dam_line TEXT;
ALTER TABLE listings ADD COLUMN breeder TEXT;
-- JSON array of trait slugs, e.g. ["careful","scopey","loads"].
ALTER TABLE listings ADD COLUMN traits TEXT NOT NULL DEFAULT '[]';
ALTER TABLE listings ADD COLUMN trial INTEGER;
-- 1 when the price is plus VAT (dealers and businesses), 0 or NULL when it includes it.
ALTER TABLE listings ADD COLUMN plus_vat INTEGER;
CREATE INDEX listings_level ON listings(level_competed_cm);

-- Transport: trailers, horseboxes and trucks.
-- vehicle_type: trailer, gooseneck, lq-trailer, box-35, box-75, truck.
ALTER TABLE listings ADD COLUMN vehicle_type TEXT;
ALTER TABLE listings ADD COLUMN horse_capacity INTEGER;
ALTER TABLE listings ADD COLUMN vehicle_year INTEGER;
ALTER TABLE listings ADD COLUMN mileage_km INTEGER;
-- Gross vehicle weight and payload, in kilograms.
ALTER TABLE listings ADD COLUMN gvw_kg INTEGER;
ALTER TABLE listings ADD COLUMN payload_kg INTEGER;
-- Make and model (a trailer's brand, a truck's chassis), and the coachbuilder.
ALTER TABLE listings ADD COLUMN make TEXT;
ALTER TABLE listings ADD COLUMN builder TEXT;
-- Living area: none, day (seating, kitchenette) or full (beds, shower, toilet).
ALTER TABLE listings ADD COLUMN living TEXT;
ALTER TABLE listings ADD COLUMN berths INTEGER;
-- JSON array of feature slugs, e.g. ["front-unload","tack-room","shower"].
ALTER TABLE listings ADD COLUMN features TEXT NOT NULL DEFAULT '[]';
CREATE INDEX listings_vehicle ON listings(vehicle_type);

-- A stable's horse: its level, third generation and dam line; stallions' stud fee and the
-- semen they stand with (JSON array: "fresh", "frozen").
ALTER TABLE horses ADD COLUMN level_cm INTEGER;
ALTER TABLE horses ADD COLUMN sire_sire TEXT;
ALTER TABLE horses ADD COLUMN sire_dam TEXT;
ALTER TABLE horses ADD COLUMN dam_dam TEXT;
ALTER TABLE horses ADD COLUMN dam_line TEXT;
ALTER TABLE horses ADD COLUMN stud_fee REAL;
ALTER TABLE horses ADD COLUMN stud_currency TEXT;
ALTER TABLE horses ADD COLUMN semen TEXT NOT NULL DEFAULT '[]';
