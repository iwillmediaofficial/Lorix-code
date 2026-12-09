-- Questions on the public /faq page. Visitors read active rows; staff manage them from /admin/faqs.
-- Answers are plain text (also used in FAQPage structured data), so no HTML or markdown.
create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (char_length(topic) between 2 and 60),
  question text not null unique check (char_length(question) between 5 and 200),
  answer text not null check (char_length(answer) between 10 and 1500),
  sort_order int not null default 10000,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index faqs_order_idx on public.faqs (active, sort_order);
alter table public.faqs enable row level security;

create policy "public reads active faqs" on public.faqs for select to anon, authenticated using (active);
create policy "staff read all faqs" on public.faqs for select to authenticated using (public.is_staff());
create policy "staff insert faqs" on public.faqs for insert to authenticated with check (public.is_staff());
create policy "staff update faqs" on public.faqs for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admins delete faqs" on public.faqs for delete to authenticated using (public.is_staff('admin'));

create trigger faqs_touch before update on public.faqs for each row execute function public.touch_updated_at();

-- Seed: the 24 questions that launched with /faq (content/faq.ts, PR 9).
insert into public.faqs (topic, question, answer, sort_order) values
  ('LFP batteries', 'What is an LFP battery?', 'LFP stands for lithium iron phosphate (LiFePO4). It is a lithium-ion chemistry known for thermal stability and long cycle life, which makes it well suited to home energy storage in warm Indian climates. LORIX LFP batteries use prismatic LFP cells with a smart BMS.', 10),
  ('LFP batteries', 'Which LORIX battery sizes are available?', 'LORIX Solar LFP batteries come in 5 kWh, 10 kWh and 16 kWh. All are 51.2 V systems: the 5 kWh model is 51.2 V 100 Ah, the 10 kWh model is 51.2 V 200 Ah and the 16 kWh model is 51.2 V 314 Ah.', 20),
  ('LFP batteries', 'How long does a LORIX LFP battery last?', 'LORIX LFP batteries are rated for 6000 cycles at 95% depth of discharge (25 °C, 0.5C charge and discharge), and they carry a 10-year warranty.', 30),
  ('LFP batteries', 'Can a LORIX battery be wall mounted?', 'The 5 kWh battery is wall mounted (400 × 183 × 653 mm, about 57 kg). The 16 kWh battery is ground mounted. Each has a touch-screen LCD, RS485 communication and IP20 protection, so it should be installed indoors or in a sheltered area.', 40),
  ('LFP batteries', 'Can LORIX batteries work with other hybrid inverters?', 'Often, but not always. Compatibility depends on battery voltage, BMS communication protocol, inverter firmware and the inverter maker’s approved battery list. LORIX batteries are 51.2 V with RS485 communication. Share your inverter model with us and we will confirm before you buy.', 50),
  ('Hybrid inverter', 'What does a hybrid solar inverter do?', 'A hybrid inverter combines a solar inverter and a battery inverter in one unit. It decides when solar energy powers the home, when it charges the battery and when the grid is used.', 60),
  ('Hybrid inverter', 'What sizes does the LORIX hybrid inverter come in?', 'The LORIX hybrid solar inverter comes in 3 kW, 5 kW and 10 kW models. All are 48 V battery systems with a 230 V AC, 50 Hz pure sine wave output, Wi-Fi app monitoring and wall mounting. Detailed figures on the product page are indicative until the final datasheet is published.', 70),
  ('Hybrid inverter', 'Will my home have power during a power cut?', 'Yes, with a hybrid inverter and battery. In backup operation the inverter isolates the home from the grid and supplies your selected loads from the battery and solar, according to the model’s capability. Transfer time is under 10 ms, so most appliances keep running without interruption.', 80),
  ('Hybrid inverter', 'Where is my monitoring data stored?', 'LORIX monitoring applications, control servers and system data are designed to be hosted within India. You can track solar generation, battery performance, consumption and system status from your phone.', 90),
  ('Sizing your system', 'What size battery and inverter does my home need?', 'It depends on what you want to run during a power cut and for how long. As a guide, a 3 kW inverter suits apartments and small homes (lights, fans, TV, fridge), 5 kW suits independent homes with one AC or a water pump, and 10 kW suits large homes and small businesses with multiple ACs. The free sizing tool on our Products page gives an estimate in under a minute.', 100),
  ('Sizing your system', 'How many hours of backup will I get?', 'Backup hours equal the usable battery energy divided by your running load. For example, a 5 kWh battery running about 500 W of lights, fans, a TV and a fridge will last several hours. Heavy loads such as air conditioners shorten backup a lot. Our sizing tool calculates this for your appliances.', 110),
  ('Sizing your system', 'Can I add more battery capacity later?', 'Yes, if your system uses a hybrid inverter. Battery compatibility depends on voltage and communication protocol, and LORIX LFP batteries are designed to pair with LORIX inverters. Tell us your plans at the start so the inverter is sized for future storage.', 120),
  ('Subsidy and net metering', 'Can I get the PM Surya Ghar subsidy with a battery system?', 'The PM Surya Ghar: Muft Bijli Yojana central subsidy is for grid-connected residential rooftop solar, applied for through the national portal (pmsuryaghar.gov.in) and installed by a registered vendor. The subsidy is for the solar system and does not cover battery storage. You can still add a LORIX battery and hybrid inverter to store your solar energy. Check current eligibility and amounts on the official portal.', 130),
  ('Subsidy and net metering', 'Does net metering work in Kerala with a battery?', 'KSEB offers metering for grid-connected rooftop solar under the Kerala State Electricity Regulatory Commission (KSERC) rules. These rules have been revised recently and terms depend on system size and connection date, so check the current KSEB terms before you plan. A hybrid inverter can export surplus solar where net metering applies and store energy in the battery for evenings and power cuts.', 140),
  ('Sodium-ion', 'Can I buy a LORIX sodium-ion battery now?', 'Not yet. LORIX Energy is preparing a sodium-ion range to sit alongside our LFP systems. Specifications, pricing and availability will be shared when confirmed. You can register your interest on the sodium-ion page to hear first.', 150),
  ('Sodium-ion', 'Should I wait for sodium-ion or buy LFP now?', 'If you need storage today, choose LFP. LORIX LFP batteries are available now with 6000 rated cycles and a 10-year warranty. Sodium-ion uses abundant materials and typically performs better in the cold, but final LORIX figures will only be published at launch.', 160),
  ('Warranty, installation and service', 'What warranty do LORIX batteries have?', 'LORIX Solar LFP batteries carry a 10-year warranty. Full warranty terms are set out in the warranty card supplied with each product.', 170),
  ('Warranty, installation and service', 'Who installs a LORIX system?', 'LORIX products are installed through our network of solar installers and channel partners. Installation must be done by a qualified electrician or solar installer following electrical codes and the product manual. Contact us and we will connect you with an installer near you.', 180),
  ('Warranty, installation and service', 'How quickly does LORIX respond to service requests?', 'LORIX Energy commits to responding to every service request within 24 hours. You can reach us by phone, email or WhatsApp.', 190),
  ('Warranty, installation and service', 'Where is LORIX Energy located?', 'LORIX Energy Private Limited has its office in Kalamassery, Kochi (Ernakulam, Kerala) and a regional office in Ram Nagar, Coimbatore (Tamil Nadu). Full addresses are on our Contact page.', 200),
  ('Warranty, installation and service', 'Do you supply outside Kerala and Tamil Nadu?', 'LORIX Energy is building a pan-India network of distributors and installers. Contact us to confirm current availability and service coverage in your area.', 210),
  ('Buying and partnerships', 'How do I buy a LORIX battery or inverter?', 'Send an enquiry through our Contact page, call +91 96333 40051 or message us on WhatsApp. Tell us about your home or project and we will recommend a system and connect you with a partner, with a response within 24 hours.', 220),
  ('Buying and partnerships', 'How much does a LORIX system cost?', 'The price depends on battery capacity, inverter size, installation and your location, so we quote per project. Share your requirements and we will send a quotation.', 230),
  ('Buying and partnerships', 'How can I become a LORIX distributor or installer partner?', 'Use the “Become a partner” option on our Contact page. Partners get product training, technical documentation, compatibility guidance and responsive support.', 240);
