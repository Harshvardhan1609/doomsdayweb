-- SINVERSE DOOMSDAY — Draft Seed (All edition/commercial records status = 'draft' / 'unapproved')
-- Timestamps seeded explicitly in Asia/Kolkata (stored in UTC timestamptz).
-- No real people, no sample sponsors, no fake applicants.

BEGIN;

-- 1. Feature Flags (fail-closed defaults matching lib/config/flags.ts)
INSERT INTO public.feature_flags (key, enabled, description, updated_reason) VALUES
  ('immersive_enabled', true, 'Enables progressive WebGL/3D experience with 2D fallback', 'Initial draft seed'),
  ('paid_sales_enabled', false, 'Gates paid pass checkout and payment initiation', 'Fail-closed until launch gates pass'),
  ('volunteer_web_intake_enabled', false, 'Gates web volunteer form alongside official email route', 'Fail-closed until organizer approves web replacement'),
  ('esports_sales_enabled', false, 'Gates BGMI and VALORANT paid entries pending publisher clearance', 'Fail-closed pending Riot/Krafton permission'),
  ('public_results_enabled', false, 'Gates public competition results and institutional trophy leaderboard', 'Fail-closed until verified results sign-off'),
  ('franchise_names_enabled', false, 'Toggles internal franchise aliases vs cleared original public names', 'Fail-closed pending legal clearance')
ON CONFLICT (key) DO NOTHING;

-- 2. Festival Edition (Proposed, unconfirmed venue, draft status)
INSERT INTO public.festival_editions (
  id, slug, name, subtitle, city, venue_name, venue_address, venue_confirmed, timezone,
  starts_at, ends_at, lifecycle_status, deadline_config, is_published
) VALUES (
  '11111111-1111-4111-8111-111111112026',
  'sinverse-doomsday-2026',
  'SINVERSE DOOMSDAY',
  'THE LAST PROTOCOL',
  'Jodhpur',
  'Jodhpur campus to be announced (proposed)',
  NULL,
  false,
  'Asia/Kolkata',
  '2026-12-24 09:00:00 Asia/Kolkata'::timestamptz,
  '2026-12-25 19:00:00 Asia/Kolkata'::timestamptz,
  'draft',
  jsonb_build_object(
    'volunteer_email_deadline', '2026-11-28 23:59:59 Asia/Kolkata',
    'refund_cutoff', '2026-12-10 18:00:00 Asia/Kolkata',
    'auditions_close', '2026-12-10 23:59:59 Asia/Kolkata',
    'booking_close', '2026-12-18 23:59:59 Asia/Kolkata',
    'roster_transfer_freeze', '2026-12-20 18:00:00 Asia/Kolkata',
    'timetables_release', '2026-12-21 18:00:00 Asia/Kolkata',
    'status_note', 'Proposed dates and deadlines; subject to host and launch-gate confirmation'
  ),
  false
)
ON CONFLICT (slug) DO NOTHING;

-- 3. Six Zones (from lib/config/zones.ts)
INSERT INTO public.zones (
  id, public_name, public_name_hi, internal_alias, discipline, discipline_hi,
  accent, story_role, story_role_hi, motif, city_map_panel, city_map_panel_hi,
  permission_status, sort_order, is_published
) VALUES
  ('invention', 'Forge', 'फ़ोर्ज', 'Wakanda', 'Invention — Hackathon', 'आविष्कार — हैकाथॉन', '#2EE06F', 'Restore invention', 'आविष्कार की पुनर्स्थापना', 'Circuit tracery in emerald stained glass', 'Water and power lines', 'जल और ऊर्जा नेटवर्क', 'pending', 1, true),
  ('ideas', 'Sanctum', 'सैंक्टम', 'Kamar-Taj', 'Ideas — Ideathon', 'विचार — आइडियाथॉन', '#7FD3C8', 'Restore ideas', 'विचारों की पुनर्स्थापना', 'Rotating geometric mandala of light', 'The stepwell of ideas', 'विचारों की बावड़ी', 'pending', 2, true),
  ('gaming', 'Arena', 'एरीना', 'Sakaar', 'Gaming — BGMI & VALORANT', 'गेमिंग — BGMI और VALORANT', '#E0A43A', 'Restore strategy', 'रणनीति की पुनर्स्थापना', 'Arena rings and scoreboard pillars', 'The clocktower square', 'घंटाघर चौक', 'pending', 3, true),
  ('machines', 'Foundry', 'फाउंड्री', 'Nidavellir', 'Machines — Robotics', 'मशीनें — रोबोटिक्स', '#E2733A', 'Restore machines', 'मशीनों की पुनर्स्थापना', 'Molten forge and gear rose window', 'The fort gates', 'किले के द्वार', 'pending', 4, true),
  ('culture', 'Citadel', 'सिटाडेल', 'Asgard', 'Culture — Singing, Dance, Finale', 'संस्कृति — गायन, नृत्य, समापन', '#F3E6C7', 'Restore expression', 'अभिव्यक्ति की पुनर्स्थापना', 'Great hall, empty throne, sound waves', 'The main stage and palace', 'मुख्य मंच और महल', 'pending', 5, true),
  ('fandom', 'Bazaar', 'बाज़ार', 'Knowhere', 'Fandom — Cosplay, Comics, Art, Stalls', 'फैंडम — कॉसप्ले, कॉमिक्स, कला, स्टॉल', '#B48CF0', 'Restore imagination', 'कल्पना की पुनर्स्थापना', 'Floating comic panels and ink', 'The bazaar streets', 'बाज़ार की गलियाँ', 'pending', 6, true)
ON CONFLICT (id) DO NOTHING;

-- 4. Story Panels (separate from judged competition results)
INSERT INTO public.story_panels (edition_id, zone_id, panel_title, panel_title_hi, city_landmark, city_landmark_hi, restoration_status, sort_order) VALUES
  ('11111111-1111-4111-8111-111111112026', 'invention', 'System I: Water & Power Grid', 'प्रणाली I: जल एवं ऊर्जा नेटवर्क', 'Water and power lines', 'जल और ऊर्जा नेटवर्क', 'fractured', 1),
  ('11111111-1111-4111-8111-111111112026', 'ideas', 'System II: Stepwell of Ideas', 'प्रणाली II: विचारों की बावड़ी', 'The stepwell of ideas', 'विचारों की बावड़ी', 'fractured', 2),
  ('11111111-1111-4111-8111-111111112026', 'gaming', 'System III: Clocktower Strategy', 'प्रणाली III: घंटाघर रणनीति', 'The clocktower square', 'घंटाघर चौक', 'fractured', 3),
  ('11111111-1111-4111-8111-111111112026', 'machines', 'System IV: Fort Gates Foundry', 'प्रणाली IV: किले के द्वार', 'The fort gates', 'किले के द्वार', 'fractured', 4),
  ('11111111-1111-4111-8111-111111112026', 'culture', 'System V: Main Stage Hall', 'प्रणाली V: मुख्य मंच और महल', 'The main stage and palace', 'मुख्य मंच और महल', 'fractured', 5),
  ('11111111-1111-4111-8111-111111112026', 'fandom', 'System VI: Bazaar of Imagination', 'प्रणाली VI: बाज़ार की गलियाँ', 'The bazaar streets', 'बाज़ार की गलियाँ', 'fractured', 6)
ON CONFLICT (edition_id, zone_id) DO NOTHING;

-- 5. Venue Rooms (unconfirmed planning placeholders from guide pp.17, 35)
INSERT INTO public.venue_rooms (id, edition_id, zone_id, name, name_hi, planned_capacity, is_confirmed, notes) VALUES
  ('main-stage', '11111111-1111-4111-8111-111111112026', 'culture', 'Main Stage Hall (Unconfirmed)', 'मुख्य मंच सभागार (प्रस्तावित)', 500, false, 'Approx 30x20 ft stage, 500 seated places, overflow management required'),
  ('forge-lab', '11111111-1111-4111-8111-111111112026', 'invention', 'Invention Lab (Unconfirmed)', 'आविष्कार प्रयोगशाला (प्रस्तावित)', 110, false, '100 participant seats + 10 mentor/judge seats'),
  ('sanctum-panel-a', '11111111-1111-4111-8111-111111112026', 'ideas', 'Pitch Room A (Unconfirmed)', 'पिच कक्ष A (प्रस्तावित)', 30, false, 'Quiet judging room A'),
  ('sanctum-panel-b', '11111111-1111-4111-8111-111111112026', 'ideas', 'Pitch Room B (Unconfirmed)', 'पिच कक्ष B (प्रस्तावित)', 30, false, 'Simultaneous quiet judging room B'),
  ('arena-bgmi', '11111111-1111-4111-8111-111111112026', 'gaming', 'Mobile Esports Room (Unconfirmed)', 'मोबाइल ई-स्पोर्ट्स कक्ष (प्रस्तावित)', 80, false, 'Separate from VALORANT room; 64 players + reserves'),
  ('arena-valorant', '11111111-1111-4111-8111-111111112026', 'gaming', 'PC Esports Room (Unconfirmed)', 'पीसी ई-स्पोर्ट्स कक्ष (प्रस्तावित)', 30, false, '10 equivalent PCs + 2 spares, wired LAN'),
  ('foundry-arena', '11111111-1111-4111-8111-111111112026', 'machines', 'Robotics Enclosure (Unconfirmed)', 'रोबोटिक्स क्षेत्र (प्रस्तावित)', 80, false, 'Covered ~10x8 m arena with supervised charging'),
  ('bazaar-studio', '11111111-1111-4111-8111-111111112026', 'fandom', 'Art & Creator Studio (Unconfirmed)', 'कला एवं क्रिएटर कक्ष (प्रस्तावित)', 50, false, '40 painting places / 50 quiz & comic jam seats in separate blocks'),
  ('marketplace-hall', '11111111-1111-4111-8111-111111112026', 'fandom', 'Marketplace Courtyard (Unconfirmed)', 'मार्केटप्लेस प्रांगण (प्रस्तावित)', 200, false, '24 marked bays (20 paid + 4 sponsor)'),
  ('online-lobby', '11111111-1111-4111-8111-111111112026', 'gaming', 'Online Qualifier Servers', 'ऑनलाइन क्वालीफ़ायर सर्वर', 64, false, 'Online VALORANT quarterfinals 19 Dec / reserve 20 Dec')
ON CONFLICT (id) DO NOTHING;

-- 6. Divisions
INSERT INTO public.divisions (id, name, name_hi, min_viable_entries, description) VALUES
  ('school', 'School (Classes 6–12)', 'विद्यालय (कक्षा 6–12)', 6, 'Enrolled school students in classes 6–12; requires guardian consent and faculty escort'),
  ('college', 'College / Open Student', 'महाविद्यालय / मुक्त छात्र', 6, 'Enrolled college, university, or recognized training-institute students'),
  ('open', 'Open Public', 'मुक्त सार्वजनिक', 6, 'Adult public competitors and independent creators')
ON CONFLICT (id) DO NOTHING;

-- 7. Events & Caps (all draft / proposed; esports permission hold)
INSERT INTO public.events (
  id, edition_id, zone_id, title, title_hi, summary, summary_hi,
  booking_unit, team_min_size, team_max_size, reserve_allowed, cap_total,
  is_competitive, is_common_activity, requires_both_days, requires_audition,
  requires_18_plus, permission_status, status, prize_confirmed, is_published
) VALUES
  ('hackathon', '11111111-1111-4111-8111-111111112026', 'invention', 'Hackathon', 'हैकाथॉन', 'Two-day supervised daytime build challenge for resilient communities (proposed).', 'समुदाय-केंद्रित दो दिवसीय दिवाकालीन निर्माण चुनौती (प्रस्तावित)।', 'team', 5, 5, 0, 20, true, false, true, false, false, 'open', 'draft', false, false),
  ('ideathon', '11111111-1111-4111-8111-111111112026', 'ideas', 'Ideathon', 'आइडियाथॉन', 'Common activity pitch competition across Day 1 heats and Day 2 final (proposed).', 'दिन 1 हीट्स और दिन 2 फाइनल में आयोजित विचार प्रस्तुति प्रतियोगिता (प्रस्तावित)।', 'team', 2, 5, 0, 24, false, true, true, false, false, 'open', 'draft', false, false),
  ('bgmi', '11111111-1111-4111-8111-111111112026', 'gaming', 'BGMI Tournament', 'BGMI टूर्नामेंट', '16-squad four-match lobby (proposed 18+, permission hold).', '16-स्क्वाड चार-मैच लॉबी (प्रस्तावित 18+, अनुमति लंबित)।', 'team', 4, 4, 1, 16, true, false, false, false, true, 'hold', 'draft', false, false),
  ('valorant', '11111111-1111-4111-8111-111111112026', 'gaming', 'VALORANT Tournament', 'VALORANT टूर्नामेंट', '8-team bracket with 19 Dec online quarters and campus semis/final (proposed 18+, permission hold).', '19 दिसंबर ऑनलाइन क्वार्टर व परिसर सेमी/फाइनल (प्रस्तावित 18+, अनुमति लंबित)।', 'team', 5, 5, 1, 8, true, false, true, false, true, 'hold', 'draft', false, false),
  ('robotics', '11111111-1111-4111-8111-111111112026', 'machines', 'Robotics (Line Follower / Obstacle Rescue)', 'रोबोटिक्स (लाइन फॉलोअर / ऑब्स्टैकल रेस्क्यू)', 'Choose one non-combat course; max 2kg, 30x30cm proposed.', 'एक गैर-लड़ाकू ट्रैक चुनें; प्रस्तावित अधिकतम 2 किग्रा, 30x30 सेमी।', 'team', 2, 5, 0, 20, true, false, true, false, false, 'open', 'draft', false, false),
  ('solo-singing', '11111111-1111-4111-8111-111111112026', 'culture', 'Solo Singing', 'एकल गायन', '20 audition-shortlisted finalists performing 3 minutes + 2-minute turnaround (proposed).', 'ऑडिशन से चयनित 20 फाइनलिस्ट; 3 मिनट प्रस्तुति + 2 मिनट परिवर्तन (प्रस्तावित)।', 'person', 1, 1, 0, 20, true, false, false, true, false, 'open', 'draft', false, false),
  ('solo-dance', '11111111-1111-4111-8111-111111112026', 'culture', 'Solo Dance', 'एकल नृत्य', '20 audition-shortlisted finalists performing 3 minutes + 2-minute turnaround (proposed).', 'ऑडिशन से चयनित 20 फाइनलिस्ट; 3 मिनट प्रस्तुति + 2 मिनट परिवर्तन (प्रस्तावित)।', 'person', 1, 1, 0, 20, true, false, false, true, false, 'open', 'draft', false, false),
  ('group-dance', '11111111-1111-4111-8111-111111112026', 'culture', 'Group Dance', 'समूह नृत्य', '12 audition-shortlisted groups of 5–10 performers on Day 2 (proposed).', 'दिन 2 पर 5–10 कलाकारों के 12 चयनित समूह (प्रस्तावित)।', 'team', 5, 10, 0, 12, true, false, false, true, false, 'open', 'draft', false, false),
  ('painting', '11111111-1111-4111-8111-111111112026', 'fandom', 'Painting', 'चित्रकला', '90-minute on-theme original artwork (common activity, 40 reserved seats).', 'निर्धारित विषय पर 90 मिनट की मौलिक कलाकृति (सामान्य गतिविधि, 40 स्थान)।', 'seat', 1, 1, 0, 40, false, true, false, false, false, 'open', 'draft', false, false),
  ('fandom-quiz', '11111111-1111-4111-8111-111111112026', 'fandom', 'Fandom Quiz', 'फैंडम क्विज़', 'Individual reserved common activity on Day 1 (50 seats).', 'दिन 1 पर व्यक्तिगत आरक्षित सामान्य गतिविधि (50 सीटें)।', 'seat', 1, 1, 0, 50, false, true, false, false, false, 'open', 'draft', false, false),
  ('comic-jam', '11111111-1111-4111-8111-111111112026', 'fandom', 'Comic Jam', 'कॉमिक जैम', 'Individual reserved common activity on Day 2 (50 seats).', 'दिन 2 पर व्यक्तिगत आरक्षित सामान्य गतिविधि (50 सीटें)।', 'seat', 1, 1, 0, 50, false, true, false, false, false, 'open', 'draft', false, false),
  ('judged-cosplay', '11111111-1111-4111-8111-111111112026', 'fandom', 'Judged Cosplay', 'निर्णायक कॉसप्ले', 'Solo or group (2–5) craftsmanship prejudging and stage show (20 acts).', 'एकल या समूह (2–5) शिल्प पूर्व-मूल्यांकन और मंच प्रस्तुति (20 प्रस्तुतियाँ)।', 'act', 1, 5, 0, 20, true, false, false, false, false, 'open', 'draft', false, false),
  ('opening-orientation', '11111111-1111-4111-8111-111111112026', 'culture', 'Opening & Orientation', 'उद्घाटन एवं परिचय', 'Opening story narration and festival orientation included with valid pass.', 'वैध पास के साथ उद्घाटन कथा एवं महोत्सव परिचय।', 'audience', 1, 1, 0, NULL, false, false, false, false, false, 'open', 'draft', false, false),
  ('casual-cosplay-parade', '11111111-1111-4111-8111-111111112026', 'culture', 'Casual Cosplay Parade', 'कैज़ुअल कॉसप्ले परेड', 'Non-competitive parade included with all valid festival passes.', 'सभी वैध पासों में शामिल गैर-प्रतियोगी परेड।', 'audience', 1, 1, 0, NULL, false, false, false, false, false, 'open', 'draft', false, false),
  ('creator-talks-showcase', '11111111-1111-4111-8111-111111112026', 'culture', 'Creator Talks & Student Showcase', 'क्रिएटर संवाद एवं छात्र प्रदर्शन', 'Stage audience access included with valid pass.', 'वैध पास के साथ मंच दर्शक प्रवेश।', 'audience', 1, 1, 0, NULL, false, false, false, false, false, 'open', 'draft', false, false),
  ('comic-pop-culture-area', '11111111-1111-4111-8111-111111112026', 'fandom', 'Comic & Pop-Culture Area & Art Display', 'कॉमिक एवं पॉप-कल्चर क्षेत्र व कला प्रदर्शनी', 'Browsing and audience missions included on valid pass dates.', 'वैध पास तिथियों पर प्रदर्शनी एवं दर्शक मिशन।', 'audience', 1, 1, 0, NULL, false, false, false, false, false, 'open', 'draft', false, false),
  ('marketplace-stalls', '11111111-1111-4111-8111-111111112026', 'fandom', 'Food, Retail & Creator Stalls', 'भोजन, खुदरा एवं क्रिएटर स्टॉल', 'Open 10:00–18:30 IST both days; purchases separate.', 'दोनों दिन 10:00–18:30 IST तक खुले; खरीदारी अलग।', 'audience', 1, 1, 0, NULL, false, false, false, false, false, 'open', 'draft', false, false),
  ('sponsor-activations', '11111111-1111-4111-8111-111111112026', 'fandom', 'Sponsor Activations', 'प्रायोजक सक्रियण क्षेत्र', 'Included within approved public hours at allocated sponsor bays.', 'स्वीकृत जन समय के भीतर आवंटित प्रायोजक बे में।', 'audience', 1, 1, 0, NULL, false, false, false, false, false, 'open', 'draft', false, false),
  ('finale-awards', '11111111-1111-4111-8111-111111112026', 'culture', 'The Last Protocol Finale & Awards', 'द लास्ट प्रोटोकॉल समापन एवं पुरस्कार', 'Closing city-map reveal, category awards, and institutional trophies (25 Dec 17:00–18:15 IST).', 'शहर मानचित्र अनावरण, श्रेणी पुरस्कार और संस्थान ट्रॉफ़ी।', 'audience', 1, 1, 0, NULL, false, false, false, false, false, 'open', 'draft', false, false)
ON CONFLICT (id) DO NOTHING;

-- 8. Eligibility Policies
INSERT INTO public.eligibility_policies (event_id, allowed_divisions, min_age, requires_18_plus, requires_guardian_if_minor, requires_faculty_escort_if_school) VALUES
  ('hackathon', ARRAY['school','college','open'], NULL, false, true, true),
  ('ideathon', ARRAY['school','college','open'], NULL, false, true, true),
  ('bgmi', ARRAY['college','open'], 18, true, true, true),
  ('valorant', ARRAY['college','open'], 18, true, true, true),
  ('robotics', ARRAY['school','college','open'], NULL, false, true, true),
  ('solo-singing', ARRAY['school','college','open'], NULL, false, true, true),
  ('solo-dance', ARRAY['school','college','open'], NULL, false, true, true),
  ('group-dance', ARRAY['school','college','open'], NULL, false, true, true),
  ('painting', ARRAY['school','college','open'], NULL, false, true, true),
  ('fandom-quiz', ARRAY['school','college','open'], NULL, false, true, true),
  ('comic-jam', ARRAY['school','college','open'], NULL, false, true, true),
  ('judged-cosplay', ARRAY['school','college','open'], NULL, false, true, true)
ON CONFLICT (event_id) DO NOTHING;

-- 9. Event Sessions (Guide pp.15–16 and p.36 exact IST slots; 20m stage report, 10m movement buffers)
INSERT INTO public.event_sessions (
  edition_id, event_id, room_id, title, title_hi, session_kind,
  starts_at, ends_at, reporting_buffer_minutes, movement_buffer_minutes,
  is_potential_final, is_online, is_published
) VALUES
  -- Pre-show Online VALORANT Quarters (19 Dec + 20 Dec reserve)
  ('11111111-1111-4111-8111-111111112026', 'valorant', 'online-lobby', 'VALORANT Online Quarterfinals (BO1)', 'VALORANT ऑनलाइन क्वार्टरफ़ाइनल', 'heats', '2026-12-19 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-19 18:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, true, false),
  ('11111111-1111-4111-8111-111111112026', 'valorant', 'online-lobby', 'VALORANT Online Quarterfinals Reserve', 'VALORANT ऑनलाइन क्वार्टरफ़ाइनल रिज़र्व', 'buffer', '2026-12-20 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-20 18:00:00 Asia/Kolkata'::timestamptz, 20, 10, true, true, false),

  -- Day 1 (24 Dec 2026 IST) — Main Stage & Public Programme
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Day 1 Staff Checks (No Public Access)', 'दिन 1 स्टाफ़ जाँच (जन प्रवेश नहीं)', 'operations', '2026-12-24 08:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 09:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'opening-orientation', 'main-stage', 'Staggered Entry & Orientation', 'क्रमिक प्रवेश एवं परिचय', 'stage', '2026-12-24 09:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 09:30:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'opening-orientation', 'main-stage', 'Opening & Original Story Film', 'उद्घाटन एवं मूल कथा फिल्म', 'stage', '2026-12-24 09:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 09:50:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'solo-singing', 'main-stage', 'Solo Singing Final (20 x 5 min)', 'एकल गायन फाइनल (20 x 5 मि)', 'final', '2026-12-24 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 11:40:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Stage Reset & Accessibility Break', 'मंच रीसेट एवं सुगम्यता विराम', 'break', '2026-12-24 11:40:00 Asia/Kolkata'::timestamptz, '2026-12-24 12:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'solo-dance', 'main-stage', 'Solo Dance Final (20 x 5 min)', 'एकल नृत्य फाइनल (20 x 5 मि)', 'final', '2026-12-24 12:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 13:40:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Day 1 Lunch Break & Creator Browsing', 'मध्याह्न भोजन एवं क्रिएटर भ्रमण', 'break', '2026-12-24 13:40:00 Asia/Kolkata'::timestamptz, '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'creator-talks-showcase', 'main-stage', 'Creator Talks (Day 1)', 'क्रिएटर संवाद (दिन 1)', 'stage', '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 16:10:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Break & Stage Check', 'विराम एवं मंच जाँच', 'break', '2026-12-24 16:10:00 Asia/Kolkata'::timestamptz, '2026-12-24 16:30:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'casual-cosplay-parade', 'main-stage', 'Non-Competitive Casual Cosplay Parade', 'गैर-प्रतियोगी कैज़ुअल कॉसप्ले परेड', 'stage', '2026-12-24 16:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 17:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'creator-talks-showcase', 'main-stage', 'Local Student Showcase', 'स्थानीय छात्र प्रदर्शन', 'stage', '2026-12-24 17:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 18:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'opening-orientation', 'main-stage', 'Day-One Results & Story Update', 'दिन-1 परिणाम एवं कथा अद्यतन', 'stage', '2026-12-24 18:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 18:30:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Day 1 Controlled Exit & Escort Counts', 'नियंत्रित निकास एवं एस्कॉर्ट गणना', 'operations', '2026-12-24 18:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 19:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),

  -- Day 1 (24 Dec 2026 IST) — Parallel Competition Rooms & Stalls
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'forge-lab', 'Hackathon Day 1 Build & 17:00 Snapshot', 'हैकाथॉन दिन 1 निर्माण एवं 17:00 स्नैपशॉट', 'competition', '2026-12-24 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 17:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'ideathon', 'sanctum-panel-a', 'Ideathon Heats — Panel A (12 teams)', 'आइडियाथॉन हीट्स — पैनल A', 'heats', '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 16:10:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'ideathon', 'sanctum-panel-b', 'Ideathon Heats — Panel B (12 teams)', 'आइडियाथॉन हीट्स — पैनल B', 'heats', '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 16:10:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'bgmi', 'arena-bgmi', 'BGMI 16-Squad On-Site Lobby (4 matches)', 'BGMI 16-स्क्वाड लॉबी', 'competition', '2026-12-24 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 13:30:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'bgmi', 'arena-bgmi', 'BGMI Contingency Buffer', 'BGMI आकस्मिक बफ़र', 'buffer', '2026-12-24 13:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, 0, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'valorant', 'arena-valorant', 'VALORANT Campus Semifinals (2 x BO1)', 'VALORANT सेमीफ़ाइनल', 'competition', '2026-12-24 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 13:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'valorant', 'arena-valorant', 'VALORANT Technical Buffer', 'VALORANT तकनीकी बफ़र', 'buffer', '2026-12-24 13:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 14:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'robotics', 'foundry-arena', 'Robotics Inspection & Practice', 'रोबोटिक्स निरीक्षण एवं अभ्यास', 'inspection', '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 16:30:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'robotics', 'foundry-arena', 'Robotics Day 1 Qualifying Attempts', 'रोबोटिक्स दिन 1 क्वालीफ़ाइंग प्रयास', 'heats', '2026-12-24 16:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 18:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'painting', 'bazaar-studio', 'Painting Competition (90 min, 40 seats)', 'चित्रकला प्रतियोगिता (90 मि)', 'common', '2026-12-24 12:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 13:30:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'fandom-quiz', 'bazaar-studio', 'Fandom Quiz (50 reserved seats)', 'फैंडम क्विज़ (50 आरक्षित सीटें)', 'common', '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 15:30:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'marketplace-stalls', 'marketplace-hall', 'Stalls & Sponsor Activations (Day 1)', 'स्टॉल एवं प्रायोजक सक्रियण (दिन 1)', 'operations', '2026-12-24 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 18:30:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),

  -- Day 2 (25 Dec 2026 IST) — Main Stage & Public Programme
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Day 2 Staff & Vendor Checks', 'दिन 2 स्टाफ़ एवं विक्रेता जाँच', 'operations', '2026-12-25 08:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 09:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'opening-orientation', 'main-stage', 'Day 2 Entry & Recap', 'दिन 2 प्रवेश एवं सारांश', 'operations', '2026-12-25 09:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 09:30:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'creator-talks-showcase', 'main-stage', 'Open Campus Showcases', 'मुक्त परिसर प्रदर्शन', 'stage', '2026-12-25 09:30:00 Asia/Kolkata'::timestamptz, '2026-12-25 10:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'group-dance', 'main-stage', 'Group Dance Final (12 x 10 min)', 'समूह नृत्य फाइनल (12 x 10 मि)', 'final', '2026-12-25 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 12:00:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'ideathon', 'main-stage', 'Six-Team Ideathon Final (Report 11:40 IST)', 'छह-टीम आइडियाथॉन फाइनल', 'final', '2026-12-25 12:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 13:00:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Day 2 Lunch & Art Viewing', 'मध्याह्न भोजन एवं कला दर्शन', 'break', '2026-12-25 13:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 14:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'judged-cosplay', 'main-stage', 'Judged Cosplay Stage Show (Call 13:40 IST, 20 acts)', 'निर्णायक कॉसप्ले मंच प्रस्तुति', 'final', '2026-12-25 14:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 15:15:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'comic-pop-culture-area', 'main-stage', 'Audience Missions', 'दर्शक मिशन', 'stage', '2026-12-25 15:15:00 Asia/Kolkata'::timestamptz, '2026-12-25 16:15:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Final Story Rehearsal, Score Audit & Appeals', 'अंतिम कथा पूर्वाभ्यास एवं स्कोर ऑडिट', 'break', '2026-12-25 16:15:00 Asia/Kolkata'::timestamptz, '2026-12-25 17:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'finale-awards', 'main-stage', 'The Last Protocol Finale & Awards', 'द लास्ट प्रोटोकॉल समापन एवं पुरस्कार', 'stage', '2026-12-25 17:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 18:15:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', NULL, 'main-stage', 'Photos, Staggered Departures & Escort Handover', 'फ़ोटो, क्रमिक प्रस्थान एवं एस्कॉर्ट हैंडओवर', 'operations', '2026-12-25 18:15:00 Asia/Kolkata'::timestamptz, '2026-12-25 19:00:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false),

  -- Day 2 (25 Dec 2026 IST) — Parallel Competition Rooms & Stalls
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'forge-lab', 'Hackathon Day 2 Build (Freeze 13:00 IST)', 'हैकाथॉन दिन 2 निर्माण (सबमिशन 13:00)', 'competition', '2026-12-25 09:30:00 Asia/Kolkata'::timestamptz, '2026-12-25 13:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'forge-lab', 'Hackathon Expo Judging (2 panels)', 'हैकाथॉन एक्सपो निर्णायक मूल्यांकन', 'competition', '2026-12-25 14:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 15:30:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'forge-lab', 'Hackathon Common Final Panel', 'हैकाथॉन अंतिम निर्णायक पैनल', 'final', '2026-12-25 15:30:00 Asia/Kolkata'::timestamptz, '2026-12-25 16:10:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'valorant', 'arena-valorant', 'VALORANT Best-of-Three Final', 'VALORANT बेस्ट-ऑफ़-थ्री फाइनल', 'final', '2026-12-25 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 14:00:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'valorant', 'arena-valorant', 'VALORANT Overrun Reserve Window', 'VALORANT ओवररन रिज़र्व विंडो', 'buffer', '2026-12-25 14:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 16:00:00 Asia/Kolkata'::timestamptz, 0, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'robotics', 'foundry-arena', 'Robotics Scored Attempts', 'रोबोटिक्स स्कोर किए गए प्रयास', 'final', '2026-12-25 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 12:00:00 Asia/Kolkata'::timestamptz, 20, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'robotics', 'foundry-arena', 'Robotics Contingency Buffer', 'रोबोटिक्स आकस्मिक बफ़र', 'buffer', '2026-12-25 12:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 12:30:00 Asia/Kolkata'::timestamptz, 0, 10, true, false, false),
  ('11111111-1111-4111-8111-111111112026', 'judged-cosplay', 'bazaar-studio', 'Cosplay Craftsmanship Prejudging', 'कॉसप्ले शिल्प पूर्व-मूल्यांकन', 'prejudging', '2026-12-25 12:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 13:00:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'comic-jam', 'bazaar-studio', 'Comic Jam (50 reserved seats)', 'कॉमिक जैम (50 आरक्षित सीटें)', 'common', '2026-12-25 15:15:00 Asia/Kolkata'::timestamptz, '2026-12-25 16:15:00 Asia/Kolkata'::timestamptz, 20, 10, false, false, false),
  ('11111111-1111-4111-8111-111111112026', 'marketplace-stalls', 'marketplace-hall', 'Stalls & Sponsor Activations (Day 2)', 'स्टॉल एवं प्रायोजक सक्रियण (दिन 2)', 'operations', '2026-12-25 10:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 18:30:00 Asia/Kolkata'::timestamptz, 0, 10, false, false, false);

-- 10. Capacity Buckets (800 public places/day including 50 complimentary/day; sponsor guests <= 10/day)
INSERT INTO public.capacity_buckets (edition_id, bucket_type, bucket_key, target_date, event_id, room_id, total_capacity, committed_count, sponsor_subcap) VALUES
  ('11111111-1111-4111-8111-111111112026', 'day', 'day-2026-12-24', '2026-12-24', NULL, NULL, 800, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'day', 'day-2026-12-25', '2026-12-25', NULL, NULL, 800, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'complimentary', 'comp-2026-12-24', '2026-12-24', NULL, NULL, 50, 0, 10),
  ('11111111-1111-4111-8111-111111112026', 'complimentary', 'comp-2026-12-25', '2026-12-25', NULL, NULL, 50, 0, 10),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-hackathon', NULL, 'hackathon', 'forge-lab', 20, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-ideathon', NULL, 'ideathon', 'sanctum-panel-a', 24, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-bgmi', NULL, 'bgmi', 'arena-bgmi', 16, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-valorant', NULL, 'valorant', 'arena-valorant', 8, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-robotics', NULL, 'robotics', 'foundry-arena', 20, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-solo-singing', NULL, 'solo-singing', 'main-stage', 20, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-solo-dance', NULL, 'solo-dance', 'main-stage', 20, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-group-dance', NULL, 'group-dance', 'main-stage', 12, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-painting', NULL, 'painting', 'bazaar-studio', 40, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-fandom-quiz', NULL, 'fandom-quiz', 'bazaar-studio', 50, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-comic-jam', NULL, 'comic-jam', 'bazaar-studio', 50, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'competition', 'event-judged-cosplay', NULL, 'judged-cosplay', 'main-stage', 20, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'room', 'room-main-stage', NULL, NULL, 'main-stage', 500, 0, NULL),
  ('11111111-1111-4111-8111-111111112026', 'room', 'room-forge-lab', NULL, NULL, 'forge-lab', 110, 0, NULL)
ON CONFLICT (edition_id, bucket_type, bucket_key) DO NOTHING;

-- 11. Pass Types & Proposed Price Versions (paise INR, draft status)
INSERT INTO public.pass_types (id, public_name, public_name_hi, internal_alias, validity_days, competitive_choices, summary, summary_hi, sort_order, is_published) VALUES
  ('day', 'Day Access', 'एक दिवसीय पास', 'S.H.I.E.L.D. Day', 1, 0, 'One chosen date, stage audiences, stalls and reserved common activities.', 'एक चयनित तिथि, मंच दर्शक, स्टॉल और आरक्षित सामान्य गतिविधियाँ।', 1, false),
  ('two_day', 'Two-Day Access', 'दो दिवसीय पास', 'Bifrost Two-Day', 2, 0, 'Both dates, stage audiences, stalls and reserved common activities.', 'दोनों तिथियाँ, मंच दर्शक, स्टॉल और आरक्षित सामान्य गतिविधियाँ।', 2, false),
  ('competitor', 'Competitor', 'प्रतियोगी पास', 'Avenger Competitor', 2, 1, 'Both dates plus one reserved competition category.', 'दोनों तिथियाँ और एक आरक्षित प्रतियोगिता श्रेणी।', 3, false),
  ('multi', 'Multi-Event', 'मल्टी-इवेंट पास', 'Infinity Multi-Event', 2, 2, 'Both dates plus two compatible reserved competition categories.', 'दोनों तिथियाँ और दो संगत आरक्षित प्रतियोगिता श्रेणियाँ।', 4, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.pass_price_versions (edition_id, pass_type_id, version, currency, public_price_paise, institution_price_paise, institution_min_members, status) VALUES
  ('11111111-1111-4111-8111-111111112026', 'day', 1, 'INR', 19900, 19900, 5, 'draft'),
  ('11111111-1111-4111-8111-111111112026', 'two_day', 1, 'INR', 32900, 27900, 5, 'draft'),
  ('11111111-1111-4111-8111-111111112026', 'competitor', 1, 'INR', 39900, 34900, 5, 'draft'),
  ('11111111-1111-4111-8111-111111112026', 'multi', 1, 'INR', 49900, 44900, 5, 'draft')
ON CONFLICT (edition_id, pass_type_id, version) DO NOTHING;

-- 12. Compatibility Seed Fixtures (canonical order event_a_id < event_b_id)
INSERT INTO public.compatibility_rules (edition_id, event_a_id, event_b_id, is_compatible, reason) VALUES
  ('11111111-1111-4111-8111-111111112026', 'bgmi', 'valorant', false, 'Both occupy Day 1 morning slots'),
  ('11111111-1111-4111-8111-111111112026', 'robotics', 'valorant', false, 'VALORANT final and overrun reserve overlap Day 2 Robotics'),
  ('11111111-1111-4111-8111-111111112026', 'group-dance', 'valorant', false, 'VALORANT final overlaps Day 2 Group Dance'),
  ('11111111-1111-4111-8111-111111112026', 'judged-cosplay', 'valorant', false, 'VALORANT overrun reserve potentially overlaps Day 2 Cosplay'),
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'valorant', false, 'Hackathon spans nearly all competitive windows'),
  ('11111111-1111-4111-8111-111111112026', 'bgmi', 'hackathon', false, 'Hackathon spans Day 1 build window'),
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'robotics', false, 'Hackathon spans both days'),
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'solo-singing', false, 'Hackathon spans Day 1 morning'),
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'solo-dance', false, 'Hackathon spans Day 1 midday'),
  ('11111111-1111-4111-8111-111111112026', 'group-dance', 'hackathon', false, 'Hackathon spans Day 2 morning'),
  ('11111111-1111-4111-8111-111111112026', 'hackathon', 'judged-cosplay', false, 'Hackathon spans Day 2 afternoon'),
  ('11111111-1111-4111-8111-111111112026', 'group-dance', 'solo-singing', true, 'Day 1 singing and Day 2 group dance fit after rehearsals'),
  ('11111111-1111-4111-8111-111111112026', 'bgmi', 'group-dance', true, 'Different dates (Day 1 BGMI, Day 2 group dance)'),
  ('11111111-1111-4111-8111-111111112026', 'judged-cosplay', 'solo-singing', true, 'Different dates (Day 1 singing, Day 2 cosplay)')
ON CONFLICT (edition_id, event_a_id, event_b_id) DO NOTHING;

-- 13. Rubrics (web-experience §8, draft status)
INSERT INTO public.rubric_versions (id, event_id, version, status, max_total_score, tie_breaker_notes) VALUES
  ('22222222-2222-4222-8222-222222220001', 'hackathon', 1, 'draft', 100, 'Functionality, then user problem, then recorded panel decision'),
  ('22222222-2222-4222-8222-222222220002', 'ideathon', 1, 'draft', 100, 'Problem + feasibility'),
  ('22222222-2222-4222-8222-222222220003', 'painting', 1, 'draft', 100, 'Concept + originality'),
  ('22222222-2222-4222-8222-222222220004', 'solo-singing', 1, 'draft', 100, 'Pitch/rhythm + expression'),
  ('22222222-2222-4222-8222-222222220005', 'solo-dance', 1, 'draft', 100, 'Choreography + execution'),
  ('22222222-2222-4222-8222-222222220006', 'group-dance', 1, 'draft', 100, 'Synchronization + execution'),
  ('22222222-2222-4222-8222-222222220007', 'judged-cosplay', 1, 'draft', 100, 'Craftsmanship + interpretation')
ON CONFLICT (event_id, version) DO NOTHING;

INSERT INTO public.rubric_criteria (rubric_version_id, criterion_key, label, label_hi, weight_points, sort_order) VALUES
  ('22222222-2222-4222-8222-222222220001', 'problem', 'User problem', 'उपयोगकर्ता समस्या', 20, 1),
  ('22222222-2222-4222-8222-222222220001', 'functionality', 'Functionality', 'कार्यक्षमता', 30, 2),
  ('22222222-2222-4222-8222-222222220001', 'originality', 'Originality', 'मौलिकता', 15, 3),
  ('22222222-2222-4222-8222-222222220001', 'usability', 'Usability / accessibility', 'उपयोगिता / सुगम्यता', 15, 4),
  ('22222222-2222-4222-8222-222222220001', 'responsible_use', 'Responsible AI & tool disclosure', 'जिम्मेदार उपयोग एवं प्रकटीकरण', 10, 5),
  ('22222222-2222-4222-8222-222222220001', 'explanation', 'Explanation', 'स्पष्टीकरण', 10, 6),

  ('22222222-2222-4222-8222-222222220002', 'problem', 'Problem', 'समस्या', 25, 1),
  ('22222222-2222-4222-8222-222222220002', 'feasibility', 'Feasibility', 'व्यावहारिकता', 25, 2),
  ('22222222-2222-4222-8222-222222220002', 'originality', 'Originality', 'मौलिकता', 20, 3),
  ('22222222-2222-4222-8222-222222220002', 'impact', 'Impact', 'प्रभाव', 20, 4),
  ('22222222-2222-4222-8222-222222220002', 'clarity', 'Clarity', 'स्पष्टता', 10, 5),

  ('22222222-2222-4222-8222-222222220003', 'concept', 'Concept', 'संकल्पना', 30, 1),
  ('22222222-2222-4222-8222-222222220003', 'composition', 'Composition', 'संयोजन', 25, 2),
  ('22222222-2222-4222-8222-222222220003', 'technique', 'Technique', 'तकनीक', 25, 3),
  ('22222222-2222-4222-8222-222222220003', 'originality', 'Originality', 'मौलिकता', 20, 4),

  ('22222222-2222-4222-8222-222222220004', 'pitch_rhythm', 'Pitch & rhythm', 'सुर और ताल', 40, 1),
  ('22222222-2222-4222-8222-222222220004', 'expression', 'Expression', 'भाव-प्रकाशन', 30, 2),
  ('22222222-2222-4222-8222-222222220004', 'diction', 'Diction', 'उच्चारण', 15, 3),
  ('22222222-2222-4222-8222-222222220004', 'presentation', 'Presentation', 'प्रस्तुति', 15, 4),

  ('22222222-2222-4222-8222-222222220005', 'choreography', 'Choreography', 'नृत्य संरचना', 30, 1),
  ('22222222-2222-4222-8222-222222220005', 'execution', 'Execution', 'निष्पादन', 30, 2),
  ('22222222-2222-4222-8222-222222220005', 'expression', 'Expression', 'भाव', 20, 3),
  ('22222222-2222-4222-8222-222222220005', 'musicality', 'Synchronization / musicality', 'संगीत सामंजस्य', 20, 4),

  ('22222222-2222-4222-8222-222222220006', 'choreography', 'Choreography', 'नृत्य संरचना', 30, 1),
  ('22222222-2222-4222-8222-222222220006', 'execution', 'Execution', 'निष्पादन', 30, 2),
  ('22222222-2222-4222-8222-222222220006', 'expression', 'Expression', 'भाव', 20, 3),
  ('22222222-2222-4222-8222-222222220006', 'synchronization', 'Synchronization / musicality', 'समूह तालमेल', 20, 4),

  ('22222222-2222-4222-8222-222222220007', 'craftsmanship', 'Craftsmanship', 'शिल्प कौशल', 40, 1),
  ('22222222-2222-4222-8222-222222220007', 'interpretation', 'Interpretation', 'व्याख्या', 25, 2),
  ('22222222-2222-4222-8222-222222220007', 'performance', 'Performance', 'मंच प्रदर्शन', 20, 3),
  ('22222222-2222-4222-8222-222222220007', 'adaptation', 'Originality / adaptation', 'मौलिकता / रूपांतरण', 15, 4)
ON CONFLICT (rubric_version_id, criterion_key) DO NOTHING;

-- 14. Sponsor Packages (proposed, unconfirmed; no fake sponsors)
INSERT INTO public.sponsorship_packages (id, edition_id, tier, title, quantity_planned, ask_paise, currency, included_bays, deliverables_summary, is_published) VALUES
  ('presenting', '11111111-1111-4111-8111-111111112026', 'presenting', 'Presenting Partner (Proposed)', 1, 15000000, 'INR', 2, 'Top billing, 2 activation bays, 2 stage acknowledgements/day, 4 social features, post-event report', false),
  ('zone', '11111111-1111-4111-8111-111111112026', 'zone', 'Zone Partner (Proposed)', 2, 10000000, 'INR', 1, 'One non-game zone, 1 activation bay, 2 social features, daily stage thanks, report', false),
  ('community', '11111111-1111-4111-8111-111111112026', 'community', 'Community Partner (Proposed)', 2, 2500000, 'INR', 0, 'Partner panel, 1 social feature, stage thank-you, report; no included bay', false)
ON CONFLICT (id) DO NOTHING;

-- 15. Stalls (6 food ₹8,000, 8 retail ₹5,000, 6 creator ₹2,000, 4 sponsor bays; ₹1,000 deposit liability)
INSERT INTO public.stalls (id, edition_id, stall_code, stall_type, size_label, two_day_fee_paise, deposit_paise, is_paid_inventory) VALUES
  ('food-01', '11111111-1111-4111-8111-111111112026', 'F-01', 'food', '3 x 3 m', 800000, 100000, true),
  ('food-02', '11111111-1111-4111-8111-111111112026', 'F-02', 'food', '3 x 3 m', 800000, 100000, true),
  ('food-03', '11111111-1111-4111-8111-111111112026', 'F-03', 'food', '3 x 3 m', 800000, 100000, true),
  ('food-04', '11111111-1111-4111-8111-111111112026', 'F-04', 'food', '3 x 3 m', 800000, 100000, true),
  ('food-05', '11111111-1111-4111-8111-111111112026', 'F-05', 'food', '3 x 3 m', 800000, 100000, true),
  ('food-06', '11111111-1111-4111-8111-111111112026', 'F-06', 'food', '3 x 3 m', 800000, 100000, true),
  ('retail-01', '11111111-1111-4111-8111-111111112026', 'R-01', 'retail', '3 x 2 m', 500000, 100000, true),
  ('retail-02', '11111111-1111-4111-8111-111111112026', 'R-02', 'retail', '3 x 2 m', 500000, 100000, true),
  ('retail-03', '11111111-1111-4111-8111-111111112026', 'R-03', 'retail', '3 x 2 m', 500000, 100000, true),
  ('retail-04', '11111111-1111-4111-8111-111111112026', 'R-04', 'retail', '3 x 2 m', 500000, 100000, true),
  ('retail-05', '11111111-1111-4111-8111-111111112026', 'R-05', 'retail', '3 x 2 m', 500000, 100000, true),
  ('retail-06', '11111111-1111-4111-8111-111111112026', 'R-06', 'retail', '3 x 2 m', 500000, 100000, true),
  ('retail-07', '11111111-1111-4111-8111-111111112026', 'R-07', 'retail', '3 x 2 m', 500000, 100000, true),
  ('retail-08', '11111111-1111-4111-8111-111111112026', 'R-08', 'retail', '3 x 2 m', 500000, 100000, true),
  ('creator-01', '11111111-1111-4111-8111-111111112026', 'C-01', 'creator', '2 x 2 m', 200000, 100000, true),
  ('creator-02', '11111111-1111-4111-8111-111111112026', 'C-02', 'creator', '2 x 2 m', 200000, 100000, true),
  ('creator-03', '11111111-1111-4111-8111-111111112026', 'C-03', 'creator', '2 x 2 m', 200000, 100000, true),
  ('creator-04', '11111111-1111-4111-8111-111111112026', 'C-04', 'creator', '2 x 2 m', 200000, 100000, true),
  ('creator-05', '11111111-1111-4111-8111-111111112026', 'C-05', 'creator', '2 x 2 m', 200000, 100000, true),
  ('creator-06', '11111111-1111-4111-8111-111111112026', 'C-06', 'creator', '2 x 2 m', 200000, 100000, true),
  ('sponsor-01', '11111111-1111-4111-8111-111111112026', 'S-01', 'sponsor_bay', '3 x 3 m', 0, 0, false),
  ('sponsor-02', '11111111-1111-4111-8111-111111112026', 'S-02', 'sponsor_bay', '3 x 3 m', 0, 0, false),
  ('sponsor-03', '11111111-1111-4111-8111-111111112026', 'S-03', 'sponsor_bay', '3 x 3 m', 0, 0, false),
  ('sponsor-04', '11111111-1111-4111-8111-111111112026', 'S-04', 'sponsor_bay', '3 x 3 m', 0, 0, false)
ON CONFLICT (id) DO NOTHING;

-- 16. Volunteer Posts (total 40 per shift) & Shifts A/B on 24–25 Dec 2026
INSERT INTO public.volunteer_posts (id, edition_id, title, title_hi, posts_per_shift, requires_adult) VALUES
  ('entry-scanning', '11111111-1111-4111-8111-111111112026', 'Entry scanning, queues and exception desk', 'प्रवेश स्कैनिंग व सहायता डेस्क', 8, false),
  ('info-accessibility', '11111111-1111-4111-8111-111111112026', 'Information and accessibility desk', 'सूचना एवं सुगम्यता डेस्क', 2, false),
  ('main-stage', '11111111-1111-4111-8111-111111112026', 'Main stage, backstage and movement', 'मुख्य मंच एवं बैकस्टेज प्रबंधन', 6, false),
  ('hackathon-room', '11111111-1111-4111-8111-111111112026', 'Hackathon room', 'हैकाथॉन कक्ष', 4, false),
  ('ideathon-judging', '11111111-1111-4111-8111-111111112026', 'Ideathon / judging room support', 'आइडियाथॉन / निर्णायक कक्ष सहयोग', 2, false),
  ('esports-rooms', '11111111-1111-4111-8111-111111112026', 'Esports support across two rooms', 'ई-स्पोर्ट्स कक्ष सहयोग', 4, true),
  ('robotics-queue', '11111111-1111-4111-8111-111111112026', 'Robotics queue and results', 'रोबोटिक्स कतार व परिणाम', 3, false),
  ('painting-creators', '11111111-1111-4111-8111-111111112026', 'Painting / creator activities', 'चित्रकला / क्रिएटर गतिविधियाँ', 2, false),
  ('cosplay-desk', '11111111-1111-4111-8111-111111112026', 'Cosplay desk and prop-check assistance', 'कॉसप्ले व प्रॉप जाँच सहायता', 2, false),
  ('stalls-hospitality', '11111111-1111-4111-8111-111111112026', 'Stall and hospitality support', 'स्टॉल एवं आतिथ्य सहयोग', 3, true),
  ('runners-logistics', '11111111-1111-4111-8111-111111112026', 'Runners and equipment logistics', 'लॉजिस्टिक्स एवं उपकरण सहयोग', 2, true),
  ('welfare-escort', '11111111-1111-4111-8111-111111112026', 'Welfare referral and escort support', 'कल्याण एवं एस्कॉर्ट सहयोग', 2, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.shifts (edition_id, shift_code, shift_date, starts_at, ends_at, handover_minutes) VALUES
  ('11111111-1111-4111-8111-111111112026', 'A', '2026-12-24', '2026-12-24 08:30:00 Asia/Kolkata'::timestamptz, '2026-12-24 14:30:00 Asia/Kolkata'::timestamptz, 30),
  ('11111111-1111-4111-8111-111111112026', 'B', '2026-12-24', '2026-12-24 14:00:00 Asia/Kolkata'::timestamptz, '2026-12-24 20:00:00 Asia/Kolkata'::timestamptz, 30),
  ('11111111-1111-4111-8111-111111112026', 'A', '2026-12-25', '2026-12-25 08:30:00 Asia/Kolkata'::timestamptz, '2026-12-25 14:30:00 Asia/Kolkata'::timestamptz, 30),
  ('11111111-1111-4111-8111-111111112026', 'B', '2026-12-25', '2026-12-25 14:00:00 Asia/Kolkata'::timestamptz, '2026-12-25 20:00:00 Asia/Kolkata'::timestamptz, 30)
ON CONFLICT (edition_id, shift_date, shift_code) DO NOTHING;

-- 17. Launch Gates (all unapproved)
INSERT INTO public.launch_gates (edition_id, slug, name, due_at, status) VALUES
  ('11111111-1111-4111-8111-111111112026', 'gate-25nov-host-funding', '25 Nov Host & Funding Review (Overdue 24 Nov Target)', '2026-11-25 18:00:00 Asia/Kolkata'::timestamptz, 'unapproved'),
  ('11111111-1111-4111-8111-111111112026', 'gate-28nov-rules-prizes-publishers', '28 Nov Rules, Prize Ring-Fencing & Publisher Status', '2026-11-28 23:59:59 Asia/Kolkata'::timestamptz, 'unapproved'),
  ('11111111-1111-4111-8111-111111112026', 'gate-07dec-funding-demand', '7 Dec Full-Size Funding & Demand Gate (₹3L sponsor + ₹1,40,250 passes + ₹50k stalls)', '2026-12-07 18:00:00 Asia/Kolkata'::timestamptz, 'unapproved'),
  ('11111111-1111-4111-8111-111111112026', 'gate-15dec-balances-permissions', '15 Dec Sponsor/Stall Balances & Permissions Gate', '2026-12-15 18:00:00 Asia/Kolkata'::timestamptz, 'unapproved'),
  ('11111111-1111-4111-8111-111111112026', 'gate-18dec-booking-close-drill', '18 Dec Booking Close & Department Drills', '2026-12-18 23:59:59 Asia/Kolkata'::timestamptz, 'unapproved'),
  ('11111111-1111-4111-8111-111111112026', 'gate-20dec-roster-safety', '20 Dec Roster/Transfer Lock & Safety Readiness', '2026-12-20 18:00:00 Asia/Kolkata'::timestamptz, 'unapproved'),
  ('11111111-1111-4111-8111-111111112026', 'gate-23dec-rehearsal', '23 Dec Site Walkthrough & Technical Rehearsal', '2026-12-23 19:00:00 Asia/Kolkata'::timestamptz, 'unapproved')
ON CONFLICT (slug) DO NOTHING;

COMMIT;
