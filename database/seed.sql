-- ============================================================================
-- CivicLens AI - Seed Data (Roles, Categories, Municipal Departments)
-- Note: Default demo users (Admin, Officer, Citizen) are seeded safely at app
-- startup by DataInitializer using BCryptPasswordEncoder if not yet present.
-- ============================================================================

USE civiclens_ai;

INSERT IGNORE INTO roles (name, description) VALUES
  ('CITIZEN', 'Citizen who reports and tracks civic issues'),
  ('OFFICER', 'Field officer who manages and resolves assigned complaints'),
  ('ADMIN', 'System administrator who oversees complaints, officers, and citizens');

INSERT IGNORE INTO complaint_categories (code, prefix, name, name_hi, description, icon_name, active, display_order) VALUES
  ('ROAD_DAMAGE', 'RD', 'Road Damage & Potholes', 'सड़क पर गड्ढे', 'Potholes, broken pavement, damaged roads, and speed breakers', 'road', TRUE, 1),
  ('GARBAGE_WASTE', 'SWM', 'Garbage & Waste', 'सड़क किनारे / खाली पड़ी जमीन पर कूड़े का अवैध डालना', 'Illegal dumping, uncollected garbage, overflowing bins', 'trash', TRUE, 2),
  ('WATER_SUPPLY', 'WTR', 'Water Supply Problems', 'पेयजल एवं पाइपलाइन समस्या', 'Water leakage, low pressure, contaminated supply, burst pipes', 'droplets', TRUE, 3),
  ('DRAINAGE', 'DRN', 'Drainage & Sewage Issues', 'जलभराव और सीवरेज समस्या', 'Blocked drains, waterlogging, open manholes, sewage overflow', 'waves', TRUE, 4),
  ('STREETLIGHTS', 'STL', 'Streetlights', 'स्ट्रीट लाइट खराब', 'Broken, flickering, or non-functional streetlights', 'lightbulb', TRUE, 5),
  ('PUBLIC_SANITATION', 'SAN', 'Public Sanitation', 'स्वच्छता एवं कचरा जलाना', 'Cleaners not coming, biomass/plastic waste burning, dirty toilets', 'sparkles', TRUE, 6),
  ('INFRASTRUCTURE', 'INF', 'Public Infrastructure', 'निर्माण / मलबा और सड़क धूल', 'Construction debris, road dust, damaged parks, footpaths, benches', 'building', TRUE, 7),
  ('OTHER', 'CL', 'Other Civic Issues', 'अन्य नागरिक समस्या', 'Noise/air pollution, stray issues, and other civic concerns', 'alert', TRUE, 8);

INSERT IGNORE INTO departments (code, name, name_hi, description, active) VALUES
  ('PWD', 'Public Works Department (PWD)', 'लोक कार्य विभाग दिल्ली', 'Roads, potholes, bridges, and public buildings', TRUE),
  ('SWM_NORTH', 'North Municipal Corporation', 'उत्तरी दिल्ली नगर निगम', 'Sanitation, waste collection, and local drainage', TRUE),
  ('SWM_SOUTH', 'South Municipal Corporation', 'दक्षिणी दिल्ली नगर निगम', 'Solid waste, street sweeping, and civic upkeep', TRUE),
  ('SWM_EAST', 'East Municipal Corporation', 'पूर्वी दिल्ली नगर निगम', 'Garbage disposal, drainage, and ward maintenance', TRUE),
  ('NDMC', 'New Delhi Municipal Council', 'नई दिल्ली नगरपालिका परिषद', 'Water, streetlights, sanitation, and civic services', TRUE),
  ('DDA', 'Development Authority', 'दिल्ली विकास प्राधिकरण', 'Parks, public land, and urban infrastructure', TRUE),
  ('DCB', 'Cantonment Board', 'दिल्ली छावनी परिषद', 'Cantonment civic amenities and utilities', TRUE),
  ('AUTO_ASSIGN', 'Unknown / Auto-Assign Department', 'विभाग की जानकारी नहीं', 'Let CivicLens Admin route this complaint to the right department', TRUE);

