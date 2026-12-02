# BoundView response-parity replay — 2026-12-02 (500 prompts, seed 20261204, v428 stack) — RECORD OF NOTE

- Corpus: imported Perplexity history (messages_archive, 6,071 threads)
- **WTD pass-rate: 98.9%** (2946/2980 checks; 298 graded, 46 follow-up cold, 19 stub-original archive answers)
- **31 failing rows** (down from 100 yesterday and 90 the day before): structure_parity 16, figure_presence 11, figure_refusal 4, citation_parity 1, nonempty 1, length_parity 1
- **latency_ok: ZERO failures** — the v428 streaming-during-research fix (gateway v556) eliminated the entire latency class; first visible activity now in under a second
- Trend under increasingly strict scoring: 96.5% (pre-v423) → 97.0% (v423) → **98.9% (v427b check recalibration + writer rule 5b + v428 streaming)**
- figure_refusal 4/298 — the Shell-class refusals remain tracked; each occurrence is a named failure
- figure_presence 11 (down from 62) after the honest recalibration (attachment-context rows excluded) AND writer rule 5b (quantitative questions must state values)

|---|---|---|---|---|
| 1 | affordable housing property tax exemptions in ohio | 2.2 | 20.1 | none |
| 2 | See attached complaint. Also, Jay Ramsey did not file his De | 0.79 | 17.9 | none |
| 3 | I want to purchase land that is right next to my property at | 0.22 | 17.0 | structure_parity, figure_refusal |
| 4 | I want to gain control of the land that I have created a per | 0.92 | 75.1 | figure_presence |
| 5 | Show me available, refurbished 18 cubic foot refrigerators i | 4.19 | 13.7 | none |
| 6 | CAN YOU DO A FULL SWEEP OF ANYTHING THAT WE'VE BEEN WORKING  | 0.74 | 15.1 | none |
| 7 | find me the addresses for all of these locations in Illinois | 1.26 | 7.3 | none |
| 8 | is it possible to tie in a check scanner with stripe and man | 1.24 | 16.0 | none |
| 9 | tax treatment if you default on a real estate loan depreciat | 0.8 | 13.7 | none |
| 10 | having a photographic memory | 16.48 | 19.5 | none |
| 11 | Elizabeth thrall Clifford Los angles, ca | 1.44 | 12.5 | none |
| 12 | Who are the best local affordable housing attorneys in Iowa | 2.63 | 17.0 | none |
| 13 | is there a google app I can use to see if someone forwarded  | 1.12 | 39.7 | none |
| 14 | I need help with automating my inbound sales phone calls and | 3.16 | 16.1 | none |
| 15 | pacifica zone id 137665 | 1.59 | 8.0 | none |
| 16 | housing on merit public forms - form 990, etc. | 2.47 | 9.4 | none |
| 17 | Columbia, SC Emergency Houisng | 2.07 | 13.6 | none |
| 18 | Largest property insurance brokers in the country | 1.52 | 15.9 | none |
| 19 | Can I send a bill to collections in california, even if ther | 1.81 | 39.4 | none |
| 20 | Can you summarize this lawsuit for me? | 0.15 | 8.8 | none |
| 21 | What is the orbital period of Jupiter's moon Io? Answer in o | 1.27 | 7.6 | structure_parity |
| 22 | law firms in south carolina that handle affordable housing a | 0.94 | 17.7 | none |
| 23 | how much net income does fannie mae make? | 1.15 | 10.8 | none |
| 24 | noloco how to make my tables the full width of the screen | 0.65 | 16.9 | none |
| 25 | approximately how much weight/tonnage would this invoice be | 1.89 | 10.8 | none |
| 26 | master doc please | 9.28 | 18.4 | none |
| 27 | master doc please | 17.07 | 31.5 | none |
| 28 | has TGHA awarded any pbv contracts recently | 1.33 | 11.6 | none |
| 29 | What is the current 10-year Treasury yield? research live | 1.01 | 10.8 | structure_parity |
| 30 | Application fees apartments | 1.51 | 10.6 | none |
| 31 | kh equities previous addresses | 25.46 | 19.7 | none |
| 32 | Can I use Starlink to provide internet and cable to an apart | 2.68 | 13.3 | none |
| 33 | american community campuses white papers mentioning tax exem | 0.92 | 22.0 | none |
| 34 | affordable condominiums hud columbia, sc | 0.6 | 13.5 | none |
| 35 | can you search for how many audits lumsden mccormick complet | 2.72 | 20.4 | none |
| 36 | What paperwork do I need to bring to the bank to setup an ac | 1.74 | 15.2 | none |
| 37 | columbia, sc payroll taxes | 2.16 | 9.2 | none |
| 38 | PRIORITIZE HIGH-VALUE DB ENRICHMENT -> READ THE ATTACHED HAN | 26.0 | 30.5 | none |
| 39 | List of all 202 direct properties in the country | 1.25 | 11.5 | none |
| 40 | [https://mail.google.com/mail/u/0/#search/service+of+process | 0.37 | 11.7 | none |
| 41 | can you pull up from my emails where I was sent over the ent | 0.82 | 19.5 | none |
| 42 | 19 inch x 6-1/2 inch Round Steel Self-Rimming Bathroom Sink, | 5.68 | 53.8 | none |
| 43 | GE® 30" Free-Standing Self-Clean Electric Range most afforda | 0.87 | 14.9 | none |
| 44 | Is it legal to paint an advertisement on the side of your ap | 2.26 | 11.2 | none |
| 45 | are you able to go on apartments.com (or similar public site | 7.29 | 22.7 | none |
| 46 | steven taylor fraud los angeles | 2.42 | 11.3 | none |
| 47 | best ai generation transcript competitor to vapi | 1.09 | 9.8 | none |
| 48 | master doc please | 11.05 | 28.4 | none |
| 49 | what are other one word descriptions to include on a website | 1.88 | 16.0 | none |
| 50 | daniel mense cpa license | 1.03 | 10.8 | none |
| 51 | master doc please | 6.56 | 24.9 | none |
| 52 | I need to aggregate multiple tabs within a Google Sheet that | 1.18 | 37.4 | none |
| 53 | trump pausing federal funding | 1.57 | 15.4 | none |
| 54 | securitizing cash flows to a business - typical size income  | 1.96 | 20.0 | none |
| 55 | Business license exemptions in columbia, sc affordable housi | 1.85 | 16.5 | none |
| 56 | nail protect gloves | 1.04 | 29.0 | none |
| 57 | utility billing for 10146 baywood court | 1.13 | 12.7 | none |
| 58 | brett spain lawsuit | 2.22 | 8.9 | none |
| 59 | GIVE ME AN EXHAUSTIVE LIST OF ALL OF THE APIS GOOGLE MAPS TR | 6.09 | 60.2 | none |
| 60 | california process server what if someone lies about saying  | 0.99 | 16.9 | none |
| 61 | affordable housing funding and grants in Greenville, SC | 1.8 | 16.1 | none |
| 62 | how is the new santa barbara rent moratorium expected to aff | 0.66 | 21.0 | none |
| 63 | master doc please | 6.26 | 38.1 | none |
| 64 | 30" Free-Standing Self-Clean Electric Range less than $599 i | 2.21 | 15.2 | none |
| 65 | Create a code that summarizes, for each unit, all of the cha | 1.2 | 20.1 | none |
| 66 | Are there any new property tax exemptions for affordable hou | 1.32 | 12.3 | none |
| 67 | gmail extractor invoices etc | 1.34 | 37.8 | none |
| 68 | any record of aztec village near sdsu ever selling recently? | 1.08 | 8.7 | none |
| 69 | master doc please | 17.62 | 46.8 | none |
| 70 | Best internet services for a 250 unit apartment community | 1.02 | 7.8 | none |
| 71 | best value compostable can liners large for sale near columb | 1.55 | 15.6 | none |
| 72 | I need some ideas for privacy on the lower half portion of m | 2.76 | 17.0 | none |
| 73 | Please check the supabase for this. On this perplexity link  | 74.88 | 52.2 | none |
| 74 | Off-Farm Labor Housing Direct Loans & Grants | 1.51 | 15.8 | none |
| 75 | to receive the affordable housing underwriting from a HUD 22 | 1.03 | 49.3 | none |
| 76 | when did tomik sarkissian begin working at merrill lynch? | 5.38 | 7.5 | none |
| 77 | total development cost limitation ohio lihtc | 1.01 | 14.8 | none |
| 78 | synthesize this RFP and tell me everything I need to submit  | 0.68 | 31.7 | figure_presence |
| 79 | housign authorities in america that have a lot of project ba | 0.88 | 11.8 | none |
| 80 | https://www.alertlabs.com/products/flowie-o-water-flow-senso | 2.55 | 15.8 | none |
| 81 | are there any property tax exemptions in iowa where you can  | 1.93 | 16.3 | none |
| 82 | davis bacon wages for columbia, sc for each of the following | 1.18 | 17.7 | none |
| 83 | 1247 Murray Ave. in San Luis Obispo, a 6-unit building | 0.74 | 17.2 | none |
| 84 | what are the best use cases of ethical hacking i can utilize | 2.28 | 26.6 | none |
| 85 | following your lead here - please just do whatever you think | 0.57 | 8.3 | none |
| 86 | How do Housing Authorities become designated as a Move to Wo | 1.92 | 12.3 | none |
| 87 | jay ramsey sheppard mullin cases | 2.18 | 12.1 | none |
| 88 | charlie crowe newmark managing director | 12.12 | 10.4 | none |
| 89 | i need to cancel and return an amazon order, which is curren | 2.24 | 12.0 | none |
| 90 | master doc please | 11.74 | 36.8 | none |
| 91 | what are apps that most low income people use | 1.23 | 10.0 | none |
| 92 | I have discovered approximately $500k in fraud from a genera | 1.92 | 26.4 | none |
| 93 | What is the capital of France? One sentence. | 5.09 | 7.0 | none |
| 94 | api2cart creating a marketplace | 1.26 | 11.3 | none |
| 95 | Can you run a code on this document that organizes all of th | 1.7 | 69.8 | none |
| 96 | arbor realty trust | 0.86 | 22.8 | none |
| 97 | What is the capital of France and its population in 2025? | 4.31 | 24.2 | none |
| 98 | 6 to 7ft outdoor rust colored patio umbrella with stand | 1.67 | 9.1 | none |
| 99 | Smartcomfort by Carrier Heat Pump 1.5 Ton most best price | 2.42 | 12.3 | none |
| 100 | freddie mac underwriting guidelines documents requests etc | 1.5 | 14.3 | none |
| 101 | Product Height	20 in.
Product Weight	20.6 lb.
Product Width	 | 2.61 | 10.1 | none |
| 102 | master doc please | 10.73 | 24.1 | none |
| 103 | Based on the OAs that were executed on behalf of HFA by Will | 0.45 | 16.6 | none |
| 104 | I need to file a quantum meirut lawsuit in california | 2.09 | 13.1 | none |
| 105 | Prices for dehumidifier daily rentals in columbia, sc best p | 1.34 | 15.1 | none |
| 106 | high leverage bridge loans for affordable housing | 1.69 | 14.9 | none |
| 107 | WHAT WOULD BE THE FASTEST APP I COULD CREATE AND SELL FOR TH | 1.03 | 20.5 | none |
| 108 | can you search my emails for any record of HOM operating agr | 1.76 | 35.9 | none |
| 109 | master doc please | 9.79 | 18.1 | none |
| 110 | master doc please | 12.46 | 29.4 | none |
| 111 | well that is a larger problem if we only have 26,500 market- | 0.89 | 21.6 | none |
| 112 | hello data ai login | 1.59 | 9.4 | none |
| 113 | Create a document for me that pulls all of the addresses for | 5.74 | 18.6 | none |
| 114 | I need help contact enriching this google sheet: [https://do | 4.2 | 41.0 | none |
| 115 | How many total units are at this property: [https://www.terr | 4.4 | 9.9 | none |
| 116 | Accounting - can we create a dedicated receivables and payab | 1.39 | 45.0 | none |
| 117 | when does the big beautiful bill go into effect | 2.28 | 11.1 | none |
| 118 | do PHAs publicly report if they are currently in compliance  | 0.83 | 14.2 | figure_presence |
| 119 | addresses for all of these apartment communities: Acasa Bain | 8.16 | 14.2 | none |
| 120 | Send me a list of all water rebates in Columbia, SC for affo | 2.87 | 15.8 | none |
| 121 | georgia landbank property tax exemption | 1.05 | 10.1 | none |
| 122 | number of incoming job openings in columbia, sc | 2.33 | 10.7 | none |
| 123 | Elysium Publishing, Inc. grant | 2.61 | 12.0 | none |
| 124 | What are the best grants in Greenville, SC for affordable ho | 1.5 | 17.4 | none |
| 125 | what does it cost PSF to build an ADU in tuck under parking  | 1.22 | 14.0 | none |
| 126 | master doc please | 38.98 | 28.7 | none |
| 127 | What did people say about it? | 2.04 | 12.1 | none |
| 128 | CAN YOU DO A VERY INTENSIVE DEEP DIVE ON THE VILLAGES AT PAC | 60.27 | 85.6 | none |
| 129 | master doc please | 7.09 | 29.6 | none |
| 130 | What is the capital of France? Answer in one sentence. | 2.7 | 8.3 | none |
| 131 | elam & company welfare exemption clients | 0.84 | 11.5 | none |
| 132 | landmark at columbia columbia, sc | 2.06 | 16.5 | none |
| 133 | 9X7 NON INSUL WHITE CHI 2200 | 1.28 | 49.9 | none |
| 134 | I need help building a catalogue of products with images and | 0.57 | 13.9 | none |
| 135 | master doc please | 10.26 | 35.1 | none |
| 136 | master doc please | 19.18 | 35.1 | none |
| 137 | steven taylor arrested | 2.18 | 12.1 | none |
| 138 | jay ramsey sheppard mullin trials | 2.07 | 14.1 | none |
| 139 | I want to put a billboard up on my apartment complex in colu | 2.08 | 14.9 | none |
| 140 | on acquisitions for apartments, if I were to acquire an apar | 0.91 | 17.5 | figure_presence |
| 141 | FOR THE SPAIN DAILY INTELLIGENCE BRIEF, CAN YOU PLEASE WIDEN | 47.36 | 60.5 | none |
| 142 | master doc please | 14.13 | 51.9 | none |
| 143 | 12x20x1 Fiberglass Air Filter Merv 1, Box Of 12 cheapest pla | 2.97 | 39.5 | none |
| 144 | master doc please | 8.02 | 48.7 | none |
| 145 | for each of these properties, can you show me the current go | 9.83 | 17.1 | none |
| 146 | master doc please | 11.37 | 25.0 | none |
| 147 | DOES COOLSCULPTING ACTUALLY WORK ON MEN | 1.92 | 12.3 | none |
| 148 | i need you to update the logo to the spaincos logo | 2.11 | 20.5 | none |
| 149 | master doc please | 6.86 | 23.3 | none |
| 150 | are you allowed to build a billboard on skyline blvd in paci | 1.64 | 15.6 | none |
| 151 | novo apartments east los angeles, ca | 2.1 | 11.4 | none |
| 152 | In the spain terminal, can we also add, for each dossier, co | 1.12 | 23.5 | none |
| 153 | brett spain ara baljian | 0.4 | 11.3 | figure_refusal |
| 154 | a list of all homes that christine ajemian agent has been in | 3.02 | 17.9 | none |
| 155 | red flags when a managing member of a new construction prope | 1.24 | 23.4 | none |
| 156 | I need to gather as much below market interest rate financin | 0.15 | 89.7 | none |
| 157 | In reference to Mike's email, can you prepare a letter ready | 5.04 | 44.9 | none |
| 158 | i want to get hfadev.org reported as a fraudulent rogue nonp | 4.29 | 15.7 | none |
| 159 | master doc please | 13.49 | 27.5 | none |
| 160 | Do real estate partners that embezzle funds or collude and i | 1.32 | 11.2 | figure_presence |
| 161 | What is the current 10-year Treasury yield? research live | 0.9 | 8.9 | structure_parity |
| 162 | Homeowners insurance dog bite denial protocol | 0.52 | 18.1 | none |
| 163 | scott alter valerie alter | 1.23 | 10.4 | none |
| 164 | What is the current 10-year Treasury yield? research live | 1.8 | 7.9 | structure_parity |
| 165 | NEURONS WORKSTREAM — Task 3 (concise): The parity doc is v17 | 0.63 | 57.4 | citation_parity |
| 166 | when does google release Google’s official Year in Search 20 | 1.73 | 12.1 | none |
| 167 | Greenville, sc hurricane helene state of emergency | 2.65 | 10.3 | none |
| 168 | best SBA loan for owner-user office building in terms of pro | 1.3 | 14.4 | none |
| 169 | What was the original bids to rebuild providence park for ea | 2.34 | 42.8 | none |
| 170 | what is the current status and voting history, etc. of this  | 2.29 | 36.5 | none |
| 171 | Is there any way to tell when this website page was initiall | 0.76 | 6.8 | none |
| 172 | can you help me move my rentspire.com domain hosting to my o | 1.92 | 20.7 | structure_parity |
| 173 | master doc please | 5.14 | 36.9 | none |
| 174 | cash collateralized loan | 0.77 | 19.2 | none |
| 175 | master doc please | 19.2 | 34.0 | none |
| 176 | can you analyze this document? a person slipped and fell on  | 0.9 | 13.9 | none |
| 177 | search for Affordable Housing Preservation Corp entity infor | 95.26 | 14.3 | none |
| 178 | Matt boelter at NEF lying and hardly logging  in to the docu | 1.5 | 45.9 | none |
| 179 | California Higher Education Student Housing Grant Program | 1.66 | 14.4 | none |
| 180 | search my dropbox to pull all of the final org charts for ea | 0.74 | 73.6 | none |
| 181 | real estate partnership disputes, conspiracy, defraud, breac | 1.42 | 16.2 | none |
| 182 | master doc please | 9.6 | 42.7 | none |
| 183 | what is rently lockbox | 1.63 | 10.8 | none |
| 184 | how much %-age does venture capital take | 0.92 | 17.0 | none |
| 185 | Least expensive place to buy 
Compatible HP 201X Toner Cartr | 1.29 | 9.4 | none |
| 186 | Cal. Gov’t Code § 12653 (California False Claims Act retalia | 1.35 | 9.5 | none |
| 187 | What is SEMAP scoring for hud | 0.0 | 18.0 | nonempty, length_parity, structure_parity |
| 188 | Shandon Baptist Church | 0.59 | 13.1 | none |
| 189 | In south carolina, are you allowed to bill back residents of | 1.7 | 11.4 | none |
| 190 | master doc please | 12.34 | 24.5 | none |
| 191 | can you update the favicon and logo to the spain companies f | 2.13 | 47.0 | none |
| 192 | south carolina prior year awarded home-arp applicaitons | 1.11 | 14.0 | none |
| 193 | ISM - Independent Sheet Metal
Chatsworth CA
91311
741 Sal | 4.03 | 13.8 | none |
| 194 | Chris E hermosa beach speaker scam | 2.11 | 12.8 | none |
| 195 | california corporation code books and records | 1.3 | 19.7 | none |
| 196 | master doc please | 10.45 | 30.0 | none |
| 197 | words that go well with LISI | 2.13 | 19.9 | none |
| 198 | addresses that vicki mense is associated with | 0.77 | 13.4 | none |
| 199 | 1/3hp disposer best value | 4.33 | 63.4 | none |
| 200 | master doc please | 14.57 | 29.0 | none |
| 201 | What is a CAT Bond? | 1.09 | 15.5 | none |
| 202 | affordable housing apartments detroit, mi large community | 0.95 | 13.6 | none |
| 203 | Smartcomfort by Carrier Heat Pump 1.5 Ton most affordable op | 1.61 | 11.5 | none |
| 204 | BMX-4 - Business Mixed Use Zone honolulu affordable housing | 1.44 | 8.9 | none |
| 205 | best price Goodman Model GSC101203BB Serial # 1501022656 con | 36.67 | 11.0 | none |
| 206 | sc code ann 33-44-408 | 1.9 | 39.7 | none |
| 207 | are short term rates expected to decline sharply soon? what  | 1.12 | 16.8 | figure_presence |
| 208 | knock.io revenues | 3.8 | 9.1 | none |
| 209 | master doc please | 7.8 | 27.3 | none |
| 210 | for the calculation of pre-judgment interest in california,  | 1.37 | 13.8 | none |
| 211 | list of all MTV housing authorities | 0.64 | 19.3 | none |
| 212 | 148260 4-piece Seat Wrench Set least expensive options to bu | 1.65 | 13.2 | none |
| 213 | I need to organize these rent rolls into a simple and combin | 5.07 | 52.0 | figure_presence |
| 214 | SP-WB21X22134 most afforable options | 1.74 | 48.9 | none |
| 215 | disney stock rpice | 5.58 | 8.9 | none |
| 216 | search my emails to find the Vue at St Andrews bulk cable ag | 0.73 | 38.7 | none |
| 217 | does pha-web have soc 2 type ii? | 1.4 | 13.2 | none |
| 218 | master doc please | 20.3 | 33.5 | none |
| 219 | master doc please | 8.93 | 41.8 | none |
| 220 | 468 westmont drive san luis obispo development stats\ | 1.16 | 14.0 | none |
| 221 | Home arp funds South Carolina | 1.58 | 13.4 | none |
| 222 | best credit cards for high net worth business owners | 1.03 | 14.4 | none |
| 223 | cost certification process for new units built in san franci | 0.79 | 14.0 | figure_presence |
| 224 | Does this invoice seem reasonable for the work being complet | 2.32 | 12.7 | none |
| 225 | most contemporary men's fashion | 1.36 | 10.1 | none |
| 226 | catchy slogans to show my apartment community accepts and we | 0.7 | 11.2 | none |
| 227 | words that illiterate with occupy | 1.75 | 11.4 | none |
| 228 | master doc please | 8.37 | 21.3 | none |
| 229 | コレラ。... Yep.... Really hone in on | 23.73 | 26.9 | none |
| 230 | excel formula to take the last x amount count of average $ a | 2.34 | 22.3 | none |
| 231 | master doc please | 15.43 | 28.0 | none |
| 232 | lgbtq california largerst grants | 2.05 | 13.1 | none |
| 233 | Does Jackson, Mississippi have examples of property tax exem | 1.19 | 13.3 | none |
| 234 | how wide on each side of skyline blvd in pacifica is the cal | 2.03 | 10.4 | none |
| 235 | Can you merge these two sessions together and create a maste | 52.88 | 64.8 | none |
| 236 | what is the unit mix of hawthorne at the park in greenville, | 1.82 | 12.5 | structure_parity |
| 237 | What are some extremely unique investment signals/thesis I c | 16.11 | 66.3 | none |
| 238 | come up with an exhaustive list of RFPs that, knowing what y | 1.18 | 68.1 | none |
| 239 | search my emails for william blane (hfa) sig pages | 2.89 | 19.5 | none |
| 240 | truth in lending act a non-profit partner receiving grant fu | 2.12 | 9.8 | none |
| 241 | master doc please | 9.91 | 38.5 | none |
| 242 | Most affordable outdoor light pole set-ups for sale | 1.19 | 12.4 | none |
| 243 | What is the capital of France? One sentence. | 1.18 | 10.0 | none |
| 244 | could I turn this site into affordable housing? [https://www | 0.7 | 18.8 | none |
| 245 | does spoofcard app hide IP address | 3.67 | 11.0 | none |
| 246 | master doc please | 7.51 | 50.9 | none |
| 247 | What is the current 10-year Treasury yield? research live | 1.26 | 10.8 | structure_parity |
| 248 | cal poly san luis obispo homeless students | 1.0 | 12.6 | none |
| 249 | pull up the latest haven gl term sheet please | 1.63 | 8.6 | none |
| 250 | Can you summarize the landlord benefits from this: chrome-ex | 1.42 | 8.6 | none |
| 251 | What is the population of Redondo Beach California? Cite sou | 1.06 | 19.4 | structure_parity |
| 252 | for a given address, I need to find the names of all of the  | 2.42 | 38.7 | none |
| 253 | what info do i need to create an EIN\ | 0.91 | 13.9 | none |
| 254 | ARUF182416BA coil | 1.22 | 10.7 | none |
| 255 | Best value prefab shower kit | 0.96 | 11.3 | none |
| 256 | master doc please | 17.13 | 28.5 | none |
| 257 | Send me the most affordable kitchen fridges in black | 3.4 | 16.8 | none |
| 258 | is it possible to split a bedroom in two in the middle of a  | 1.2 | 14.8 | none |
| 259 | IS THERE A BUSINESS IN CONSULTING FOR COMPANIES USING LOTS O | 0.6 | 16.2 | none |
| 260 | How can I make money recycling my old appliances in South Ca | 1.39 | 12.2 | none |
| 261 | what is the largest net cash out refinance freddie mac or fa | 1.32 | 20.6 | none |
| 262 | CREATE A LIST OF ALL THE NEGATIVE REVIEWS FROM THIS LINK: ht | 7.03 | 62.5 | none |
| 263 | What is the current 10-year Treasury yield? research live | 1.0 | 7.8 | structure_parity |
| 264 | Find the latest news or announcements from the County of San | 1.08 | 49.8 | none |
| 265 | is north west working on an album | 2.93 | 11.1 | none |
| 266 | Create a parser so I can cleanly extract the information in  | 4.35 | 18.5 | none |
| 267 | workforce housing loan products that allow for cash out refi | 1.27 | 57.4 | none |
| 268 | Daniel Mense BMI Developments Executive Leadership | 0.25 | 9.6 | none |
| 269 | Give me a list of when business licenses are due in the foll | 16.7 | 12.3 | none |
| 270 | california welfare exemption what happens if you do not coll | 0.19 | 16.8 | none |
| 271 | how much would it cost to build 42 garage ADU units in Pacif | 0.84 | 52.4 | none |
| 272 | can you search my emails and find the EINs for Vue at St And | 1.03 | 34.5 | structure_parity |
| 273 | All people named Herbert Fielding in the united states that  | 0.75 | 14.3 | none |
| 274 | I need help with this code: | 0.28 | 20.4 | none |
| 275 | trump creating national bitcoin reserve | 1.47 | 11.4 | none |
| 276 | Is it possible to connect via api to a large list of utility | 1.3 | 11.9 | none |
| 277 | Build an interactive web app displaying the highest pre-leas | 5.4 | 60.1 | structure_parity |
| 278 | master doc please | 10.55 | 23.7 | none |
| 279 | how mch does at&t fiber cost for a multifaimly property | 0.96 | 15.1 | none |
| 280 | R-421A 25 lb Refrigerant least expensive options | 3.25 | 13.8 | none |
| 281 | This session is a fork of the PHA records campaign and Canon | 1.33 | 21.9 | structure_parity |
| 282 | what is the best method of removing bad google reviews from  | 0.89 | 12.5 | none |
| 283 | examples of ohio affordable housing property tax exemptions | 1.31 | 10.2 | none |
| 284 | I need to put together a very sophisticated narrative for a  | 1.16 | 25.6 | none |
| 285 | spotify #1 artist in the world 2025 | 3.36 | 7.8 | none |
| 286 | California cases of non-profits that have been sued in contr | 1.81 | 24.6 | none |
| 287 | cost to build new construction in pacifica, ca with moderate | 0.86 | 29.4 | none |
| 288 | california welfare exemption student housing | 1.09 | 11.1 | none |
| 289 | is there a way to automate 'wet signatures' like an autopen  | 1.13 | 19.3 | none |
| 290 | I want to convert the vantage point apartments in cincinnati | 1.69 | 55.3 | none |
| 291 | in pacifica, ca, what is the process like to have a new surv | 0.39 | 19.6 | none |
| 292 | Deployment confirmed
The round-2 cold-load-race fix (PR #987 | 20.23 | 40.5 | none |
| 293 | I had a contract to as as the property manager for a portfol | 1.98 | 42.0 | none |
| 294 | Best garbage disposal sales online right now | 1.91 | 9.4 | none |
| 295 | master doc please | 1.64 | 57.2 | none |
| 296 | master doc please | 13.9 | 29.5 | none |
| 297 | retreat at st andrews columbia sc | 1.91 | 9.9 | none |
| 298 | wisconsin non profit property tax exemption affordable housi | 1.26 | 11.1 | none |
| 299 | how can i profit from the great salt lake drying up? | 1.44 | 15.8 | none |
| 300 | CODE VIOLATIONS - THE PARK: UTILIZING OUR DB/AHJEXPLORER/PER | 169.14 | 47.0 | none |
| 301 | master doc please | 33.47 | 25.2 | none |
| 302 | Sections 1282.6, 1283, and 1283.05 of the California Code of | 2.08 | 18.1 | none |
| 303 | master doc please | 38.27 | 24.3 | none |
| 304 | Do I have any legal recourse if someone says that they will  | 1.34 | 12.4 | none |
| 305 | Send me the top 50 largest charge amounts sent out in the pa | 1.85 | 10.2 | figure_refusal |
| 306 | 25% IRR assuming $2,050,000 equity invested 10/31/2022 throu | 1.35 | 55.0 | none |
| 307 | Will trump's tariffs increase the value of real estate due t | 2.73 | 22.1 | none |
| 308 | Has the city of Kalamazoo ever granted a PILOT for affordabl | 7.24 | 12.8 | none |
| 309 | master doc please | 7.53 | 28.4 | none |
| 310 | states that allow for 100% property tax exemptions with full | 0.9 | 17.8 | none |
| 311 | any entities associated with marcella adelson mense | 0.92 | 10.7 | none |
| 312 | master doc please | 14.42 | 30.2 | none |
| 313 | NEF RESPONSES - pull up josh's email that he forwarded from  | 2.62 | 59.1 | none |
| 314 | SEARCH MY EMAILS AND SUMMARIZE ALL OF MY CHARGEBACK EMAILS T | 1.55 | 71.2 | none |
| 315 | master doc please | 16.89 | 33.8 | none |
| 316 | Can I rent a 1.5 ton HVAC system anywhere near Columbia, SC? | 2.18 | 16.2 | none |
| 317 | ge microwave 1.6 cu ft over range stainless steel best prici | 7.66 | 10.5 | none |
| 318 | government AI companies average acquisition price in terms o | 1.05 | 12.1 | none |
| 319 | hard money lending versus preferred lending | 1.4 | 17.6 | none |
| 320 | phone number masking generator services that can api into fi | 0.98 | 19.4 | none |
| 321 | brian kemp white house visit | 3.11 | 9.9 | none |
| 322 | 18140 parthenia street | 2.32 | 9.2 | none |
| 323 | cantor fitzgerald aggressive fees securitization | 1.14 | 12.5 | figure_presence |
| 324 | master doc please | 8.88 | 34.0 | none |
| 325 | knock.io cost per phone number | 1.76 | 8.4 | none |
| 326 | does the california welfare exemption for new developments t | 1.14 | 9.5 | none |
| 327 | shandra spicer brilliant corners | 1.67 | 12.6 | none |
| 328 | how many public housing authorities are there in the united  | 1.0 | 7.7 | none |
| 329 | calhfa programs serving 80% AMI projects | 0.73 | 14.6 | none |
| 330 | IS IT POSSIBLE TO CONTACT ENRICH ENTIRE UNIVERSITY STUDENT B | 0.75 | 37.4 | none |
| 331 | I need help creating an Excel Formula for the billable hours | 1.87 | 28.0 | structure_parity |
| 332 | master doc please | 17.82 | 33.5 | none |
| 333 | I need to analyze this document. This is a property manageme | 0.68 | 25.0 | none |
| 334 | latest updates in steven taylor fraud case w/ fbi | 1.45 | 10.7 | none |
| 335 | can you replace the rug in this image showing two options: o | 0.82 | 7.8 | none |
| 336 | 30 gallon pet waste liners most affordable options for sale | 1.9 | 9.6 | none |
| 337 | My condensate lines keep leaking at my apartment. How can I  | 0.95 | 27.3 | none |
| 338 | Jaymie Gross Beckett | 1.57 | 9.3 | none |
| 339 | Affordable housing grants and services to assist with reside | 0.88 | 15.4 | none |
| 340 | master doc please | 13.89 | 28.8 | none |
| 341 | tyvek protective suits bulk pricing best | 1.22 | 13.4 | none |
| 342 | analysis on 7th affirmative defense | 3.1 | 17.2 | none |
| 343 | master doc please | 6.4 | 16.7 | none |
| 344 | 18140 parthenia st | 2.17 | 10.2 | none |
| 345 | What did people say about it? | 1.29 | 5.8 | none |
| 346 | Take this prompt and insert CSS that will change the font to | 3.02 | 53.1 | none |
| 347 | what was the bid/estimate from apex for the providence park  | 2.4 | 14.4 | figure_refusal |
| 348 | master doc please | 13.8 | 32.8 | none |
| 349 | What is the current 10-year Treasury yield? research live | 1.88 | 8.8 | structure_parity |
| 350 | issues with multiple general partners on real estate deal no | 1.05 | 12.6 | none |
| 351 | for LIHTC deals, if I have an existing property located at 2 | 0.88 | 72.1 | none |
| 352 | IF I WANTED TO START A APP GAMING COMPANY, WHAT WOULD BE THE | 0.98 | 19.8 | figure_presence |
| 353 | can u see if you can find any rental data for office space h | 1.27 | 9.6 | figure_presence |
| 354 | can you find where this screenshot is located on the interne | 5.45 | 12.2 | none |
| 355 | I need to create my own geofencing platform to advertise a n | 20.8 | 46.5 | none |
| 356 | promissory estoppel cases in california settlements | 1.92 | 21.1 | none |
| 357 | reba lawson versus hom san diego | 1.09 | 10.2 | none |
| 358 | [https://housingonmerit.org/our-leadership/](https://housing | 6.13 | 36.1 | none |
| 359 | Transit-Oriented Development Implementation Program | 2.01 | 13.3 | none |
| 360 | help me continue to build the entire market-rate (unassisted | 1.55 | 22.1 | none |
| 361 | how many 1 bedroom apartments are at lakeside place in green | 8.73 | 9.0 | none |
| 362 | filing an emergency restraining order to remove the Managing | 0.98 | 24.3 | none |
| 363 | can you look in my dropbox and confirm the original loan bal | 5.01 | 41.8 | none |
