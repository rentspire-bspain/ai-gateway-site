# BoundView response-parity replay — 2026-12-02 (500 prompts, seed 20261205, v428c stack) — LATEST

- Corpus: imported Perplexity history (messages_archive, 6,071 threads)
- **WTD pass-rate: 98.8%** (2707/2740 checks; 274 graded, 36 follow-up cold, 10 stub-original archive answers)
- **28 failing rows**: structure_parity 19, figure_refusal 3, citation_parity 3, figure_presence 3, nonempty 1, length_parity 1, stream_terminated 1, latency_ok 1
- figure_presence 11 → 3 (the full-extract fix — writer now sees 400-char source bodies, not pubDates)
- Trend: 96.5% → 97.0% → 98.9% → 98.8% (within noise of the prior run; this run sampled different prompts — seed 20261205 vs 20261204)
- Remaining gap to 99.9%: 19 structure rows (writer drops the original's headings/lists), 3 refusals, 3 citations, 3 figure-presence, plus edge singles

|---|---|---|---|---|
| 1 | master doc please | 8.75 | 29.3 | none |
| 2 | INFLATE CRONS, AGENTS ETC. | 15.03 | 18.1 | none |
| 3 | master doc please | 9.06 | 27.2 | none |
| 4 | based on my settlement with hom, can i do anything here, kno | 0.67 | 17.2 | figure_refusal |
| 5 | jams arbitration rules | 0.56 | 22.2 | none |
| 6 | According to HUD guidelines, is a for profit developer allow | 2.55 | 13.9 | none |
| 7 | master doc please | 7.98 | 58.1 | none |
| 8 | shandra spicer brilliant corners | 2.41 | 14.4 | none |
| 9 | Give me a list of when business licenses are due in the foll | 5.45 | 30.7 | none |
| 10 | master doc please | 8.65 | 30.1 | none |
| 11 | 680530 30" FULL LOUVER BIFOLD 2-DOOR 1" PRIMED WHITE cheapes | 2.47 | 20.8 | none |
| 12 | license plate lookup california | 1.14 | 12.4 | none |
| 13 | examples of master lease subsidy agreements in greenville, s | 2.75 | 17.4 | none |
| 14 | how much insurance would a general contractor, like BMI deve | 0.39 | 17.6 | none |
| 15 | master doc please | 10.65 | 30.6 | none |
| 16 | Create a code that summarizes, for each unit, all of the cha | 0.71 | 16.4 | structure_parity |
| 17 | master doc please | 11.04 | 31.2 | none |
| 18 | master doc please | 8.42 | 24.1 | none |
| 19 | master doc please | 8.33 | 30.3 | none |
| 20 | CAN YOU FOCUS ON GATHERING THE ENTIRE UNIVERSE OF DIGITAL MA | 115.26 | 74.3 | none |
| 21 | What is the current 10-year Treasury yield? research live | 0.64 | 9.4 | structure_parity |
| 22 | NEURONS WORKSTREAM — Task 2 of 3: Wire the merchant console  | 0.91 | 124.4 | none |
| 23 | Screenshot-2025-09-27-124540.jpg | 1.8 | 41.5 | none |
| 24 | help me write a slogan for a supply company that carries eve | 2.27 | 32.2 | none |
| 25 | hud 223(f) are you allowed to add subordinate financing? | 2.14 | 16.5 | none |
| 26 | What is the current 10-year Treasury yield? research live | 1.2 | 8.8 | structure_parity |
| 27 | Are there any renter's insurance policies that will cover a  | 2.54 | 13.8 | none |
| 28 | What is the most expensive way to reline the inside of my wa | 1.45 | 18.7 | none |
| 29 | current tax-exempt bond rates | 1.22 | 12.8 | none |
| 30 | connecting to utility companies to provide actual water and  | 0.64 | 16.8 | none |
| 31 | who bought the parking meters in chicago | 4.54 | 8.9 | none |
| 32 | master doc please | 9.87 | 40.4 | none |
| 33 | Put a solid white border around the Submit Button and the Br | 0.99 | 32.3 | structure_parity |
| 34 | ayesha bratton columbia, sc | 2.32 | 9.8 | none |
| 35 | what executive orders did trump sign on day 1 | 2.15 | 15.8 | none |
| 36 | create/find the comprehensive list of certifications I shoul | 2.54 | 20.9 | none |
| 37 | Cheapest place for 32W G10Q Fluorescent Light Bulb with 4-Pi | 4.24 | 10.8 | none |
| 38 | master doc please | 8.53 | 71.7 | none |
| 39 | google's 2025 algorithm to determine top person search | 0.91 | 16.0 | none |
| 40 | master doc please | 10.01 | 24.1 | none |
| 41 | master doc please | 10.03 | 24.0 | none |
| 42 | NEURONS WORKSTREAM — Task 3 (concise): The parity doc is v17 | 0.48 | 67.9 | citation_parity |
| 43 | Can you put all of this information into a table? Can you al | 0.3 | 15.3 | none |
| 44 | if i spoof a number to get info about someone in a lawsuit i | 1.28 | 11.9 | none |
| 45 | 30" Full Louver Bifold 2-Door, 1" Primed White | 6.23 | 14.4 | none |
| 46 | does pittsburgh, pa have high property taxes for multifamiol | 0.56 | 23.1 | none |
| 47 | Can amazon ship in different packaging? | 1.07 | 9.5 | none |
| 48 | Hotpoint 30 Freestanding Whit Elec Range | 1.01 | 9.9 | none |
| 49 | FRONT DOOR REPLACEMENT GREENVILLE, SC | 1.67 | 14.1 | none |
| 50 | examples of affordable housing property tax exemption in neb | 2.49 | 17.1 | none |
| 51 | Write a google apps script that reads my emails for subject  | 1.41 | 41.9 | none |
| 52 | canopy design 6ft patio fringe or scallop umbrella | 2.77 | 15.4 | none |
| 53 | can you summarize the civil and criminal remedies for all th | 0.54 | 58.0 | none |
| 54 | Split Systm Ac 14.5 SEER 2.5ton 208/230v | 1.46 | 58.2 | none |
| 55 | what is a fair markup % for equipment rentals in columbia, s | 0.94 | 16.2 | none |
| 56 | wisconsin non profit property tax exemption affordable housi | 1.38 | 13.8 | none |
| 57 | master doc please | 4.97 | 32.4 | none |
| 58 | south carolina law Non-members have NO STATUTORY INSPECTION  | 0.71 | 57.3 | none |
| 59 | Who is the primary contact for housing development at the Gr | 1.49 | 19.2 | none |
| 60 | 2023, 2024 AUDITS - PUT TOGETHER A TABLE OF MEMBER DISTRIBUT | 2.33 | 68.2 | none |
| 61 | GRACE HILL COMPETITORS - I WANT TO SELL MY HELLODATA.AI TEAR | 90.11 | 25.8 | none |
| 62 | public record mail forwarding address from 141 south clark d | 2.6 | 11.3 | none |
| 63 | haslo below market rate interest loans | 1.25 | 23.8 | none |
| 64 | MTW housing authorities PBV awards on new deals; conversion  | 1.41 | 16.7 | none |
| 65 | master doc please | 18.35 | 30.4 | none |
| 66 | Cheapest place to buy Nitrile Gloves, Box of 50, XL, Blue De | 13.29 | 12.6 | none |
| 67 | original par amounts of every single loan w/ nef | 1.6 | 13.1 | none |
| 68 | now that I have my fly.io account set-up, are there more eff | 0.49 | 17.7 | none |
| 69 | can jennifer wood dictate who I communicate to here? given t | 1.33 | 16.0 | none |
| 70 | pull up all info relating to the fee income from my december | 7.93 | 13.6 | none |
| 71 | what is the tallest mountain in North America | 3.43 | 13.1 | none |
| 72 | best phone number for 100 E Ave G 8 | 2.49 | 9.9 | none |
| 73 | products that offer these features: Easy Installation: The d | 2.35 | 60.3 | none |
| 74 | 468 westmont drive san luis obispo development stats\ | 1.06 | 11.1 | none |
| 75 | i googled daniel mense and it appears he's trying to make my | 1.1 | 18.9 | none |
| 76 | cheapest way to reline pipes apartment community. I've heard | 1.71 | 27.6 | none |
| 77 | columbia, sc converting Genercial Commercial Land use to Rei | 1.71 | 17.8 | none |
| 78 | For Chris Walker's email ("We need to see basic financial in | 6.78 | 45.9 | figure_refusal |
| 79 | How do I handle financially supporting my parents entire lif | 1.81 | 21.2 | none |
| 80 | master doc please | 8.06 | 22.6 | none |
| 81 | most lucrative grants (both public and private) available fo | 0.7 | 29.5 | none |
| 82 | list of all nofas in columbia, sc relating to affordable and | 2.01 | 15.0 | none |
| 83 | we need help getting light poles installed with dominion ene | 2.38 | 25.5 | none |
| 84 | Cheapest place to buy 24 pack AA batteries | 2.29 | 16.2 | none |
| 85 | Jaymie Gross Beckett | 1.02 | 11.7 | none |
| 86 | highest rated red light therapy mask | 0.74 | 12.8 | none |
| 87 | how does hud calculate qct areas | 1.88 | 58.8 | none |
| 88 | master doc please | 16.08 | 31.3 | none |
| 89 | Can you run a code on this document that organizes all of th | 0.99 | 58.8 | structure_parity |
| 90 | disney stock rpice | 1.2 | 7.7 | structure_parity |
| 91 | south carolina trip hazard negligence for person who fell -  | 2.04 | 19.4 | none |
| 92 | spotify current top songs | 3.81 | 16.1 | none |
| 93 | lax to boston this wednesday and return saturday | 56.51 | 13.3 | none |
| 94 | master doc please | 8.11 | 28.2 | none |
| 95 | words that go well with LISI | 1.38 | 16.1 | none |
| 96 | statute of limitations to sue a contractor that has inflated | 1.01 | 15.3 | none |
| 97 | promissory estoppel california | 1.12 | 15.3 | none |
| 98 | how can i create my own local perplexity orchestrator/comput | 1.34 | 18.0 | none |
| 99 | provide all attachments for providence park insurance fire d | 1.32 | 17.1 | figure_refusal |
| 100 | jeremy bronfman private jet | 1.8 | 10.4 | none |
| 101 | SP-WB21X22134 most afforable options | 2.66 | 47.5 | none |
| 102 | In California, how do I get out of a lease I co-signed? | 1.7 | 16.0 | none |
| 103 | 1247 Murray Ave. in San Luis Obispo, a 6-unit building | 1.09 | 9.6 | none |
| 104 | net population change san mateo county, ca | 1.15 | 7.9 | none |
| 105 | Can you change this logo for me | 2.02 | 36.4 | none |
| 106 | Can you analyze this document and tell me if you notice any  | 0.83 | 41.5 | none |
| 107 | cincinnati ordinance 275-2017 | 2.98 | 33.7 | none |
| 108 | Latest sales comps for Columbia, SC apartments | 3.27 | 20.9 | none |
| 109 | Who is the primary contact for HOME funding HUD in Dallas, T | 4.03 | 10.9 | none |
| 110 | words that illiterate with occupy | 3.79 | 15.6 | none |
| 111 | WHO IS THIS BENCROSS EMAIL THAT KEEPS GETTING INVITED TO VER | 1.92 | 37.0 | none |
| 112 | OPERATIONS/PROPERTY OPS PORTAL/MODULE - WHAT ARE ANY AND ALL | 5.19 | 67.7 | none |
| 113 | promissory estoppel cases in california settlements | 1.75 | 17.5 | none |
| 114 | Impact Investor Mezzanine funding | 1.08 | 12.4 | none |
| 115 | Fill in the cities for each of the addresses within this tab | 0.67 | 14.2 | none |
| 116 | search the news for 2023-2026 for any 501c3s in California t | 1.26 | 61.7 | none |
| 117 | can you compare these 2 documents? The AMC standard form PMA | 0.08 | 12.7 | structure_parity |
| 118 | jeffrey jaeger standard communities | 1.08 | 10.0 | none |
| 119 | alison mackenzie los angeles judge | 2.52 | 12.0 | none |
| 120 | Who does Columbia Housing Authority in Columbia, SC use for  | 1.35 | 16.3 | none |
| 121 | issues with multiple general partners on real estate deal no | 1.16 | 19.2 | none |
| 122 | can you check this for any typos or inconsistencies? | 0.19 | 8.8 | none |
| 123 | master doc please | 10.84 | 42.1 | none |
| 124 | kh equities previous addresses | 25.01 | 16.1 | none |
| 125 | I need to file a nuisance complaint for a business in columb | 3.19 | 17.2 | none |
| 126 | master doc please | 11.63 | 25.5 | none |
| 127 | how can I dramatically reduce my electricity costs at my aff | 1.61 | 24.3 | none |
| 128 | who is anna nicole smith | 0.43 | 23.0 | none |
| 129 | if a property qualifies as an 100% affordable project - and  | 0.17 | 15.7 | none |
| 130 | cost per acre for flat land in San Mateo County, CA | 5.44 | 11.9 | none |
| 131 | law firms in south carolina that handle affordable housing a | 0.74 | 12.5 | none |
| 132 | Availability of funding for displaced residents in Columbia, | 1.78 | 17.8 | none |
| 133 | can you pull, for 42/5000, Providence Park, and Ashland Comm | 1.88 | 70.0 | none |
| 134 | Wages - Administrative Maintenance, etc. - I  want to gather | 2.32 | 25.7 | none |
| 135 | What is brian chaaban's address | 6.93 | 12.6 | none |
| 136 | affordable housing property tax exemptions in ohio | 1.25 | 15.4 | none |
| 137 | what is skip tracing | 0.58 | 19.8 | structure_parity |
| 138 | Product Height	20 in.
Product Weight	20.6 lb.
Product Width	 | 1.59 | 13.8 | none |
| 139 | master doc please | 13.73 | 46.6 | none |
| 140 | Dehumidifier (100–140 AHAM) (per day) rental cost | 2.2 | 12.7 | none |
| 141 | How can I find all of the phone numbers for a given zip code | 1.07 | 10.8 | none |
| 142 | arcc stock price | 2.63 | 8.1 | none |
| 143 | current municipal bond market strength | 1.97 | 12.9 | none |
| 144 | other combos for domain names similar to my existing brands: | 0.75 | 15.9 | none |
| 145 | industries similar to geofencing that are growing as fast as | 0.62 | 16.2 | none |
| 146 | based on this document what fees was this person charged upo | 4.97 | 11.3 | none |
| 147 | Do you have exampes in San Luis Obispo or San Luis Obispo co | 0.65 | 21.2 | none |
| 148 | master doc please | 8.49 | 41.0 | none |
| 149 | since I have a max account, I want to use the new perplexity | 2.24 | 13.7 | none |
| 150 | write me a paragraph with the funniest smut story you can th | 1.76 | 14.7 | none |
| 151 | I need help getting this PDF into an organized table format | 0.13 | 23.3 | none |
| 152 | SDSU master leases | 0.0 | 2606.3 | nonempty, length_parity, structure_parity, stream_terminated, latency_ok |
| 153 | Open a new thread and paste in a short handoff. Everything n | 1.69 | 56.9 | citation_parity |
| 154 | master doc please | 12.5 | 35.2 | none |
| 155 | cody holmes shangri-la lawsuit | 2.03 | 11.6 | none |
| 156 | What are the top selling products on hdsupplysolutions.com? | 3.07 | 14.5 | none |
| 157 | search the date a url was created | 17.13 | 13.3 | none |
| 158 | How much would all of this lumber weigh? | 1.57 | 67.7 | none |
| 159 | costs of locally hosting perplexity? is that an option? | 1.84 | 15.3 | none |
| 160 | List of businesses that have been shut down as a nuisance by | 3.73 | 14.3 | none |
| 161 | civil harassment suit filed against me in retaliation for fi | 1.18 | 18.4 | structure_parity |
| 162 | simple irr calculator excel between 2 days | 3.69 | 78.5 | none |
| 163 | southern california edison - setting up electricity | 1.12 | 13.0 | none |
| 164 | CAN YOU LOOK AT MY GODADDY AND THE DOMAIN NAMES WE HAVE RECE | 2.55 | 17.0 | none |
| 165 | master doc please | 8.43 | 26.9 | none |
| 166 | current student housing cap rates california | 2.45 | 11.9 | none |
| 167 | search my emails for my discussions w/ ray jones at parker p | 1.2 | 28.4 | none |
| 168 | Most affordable electric ranges for sale less than $500 only | 2.16 | 14.3 | none |
| 169 | What is the current 10-year Treasury yield? research live | 1.41 | 8.4 | structure_parity |
| 170 | Can you take this Excel model and make it more institutional | 1.65 | 9.2 | none |
| 171 | help me write Real Housewives intros as if I was a really sa | 1.26 | 10.1 | none |
| 172 | Show me the best options for a commercial pool sand vacuum | 1.71 | 16.9 | none |
| 173 | master doc please | 9.19 | 32.4 | none |
| 174 | Extract all of the information from this table and put it in | 0.06 | 16.1 | none |
| 175 | honey founder app | 1.23 | 10.2 | none |
| 176 | WOULD IT BE LEGAL AND POSSIBLE FOR THE EARNED INCOME CREDIT  | 0.64 | 12.6 | none |
| 177 | how are property taxes on multifamily in maryland calculated | 0.96 | 28.5 | none |
| 178 | Recommend software that can accurately scan and email govern | 1.07 | 50.2 | none |
| 179 | examples of nonprofits in california losing their 501c3 exem | 0.63 | 17.3 | none |
| 180 | can you find any record anywhere of villages at pacifica bei | 2.01 | 18.9 | none |
| 181 | I need help with this code: function importCSVFromEmail() {
 | 1.1 | 53.3 | none |
| 182 | what are the best use cases of ethical hacking i can utilize | 1.69 | 21.9 | none |
| 183 | I have a former business partner whom I am suing. The busine | 0.34 | 80.1 | none |
| 184 | master doc please | 8.74 | 40.4 | none |
| 185 | could I turn this site into affordable housing? [https://www | 0.6 | 19.8 | none |
| 186 | Show me the most affordable options to purchase 55-60 Gallon | 1.97 | 64.7 | none |
| 187 | What is this? EN6 40 DOLBS 38 GAL SHORT ELECTRIC W/HEATER BL | 2.45 | 17.9 | none |
| 188 | what percentage of alcoholics get sober and stay sober | 3.98 | 11.7 | none |
| 189 | make comet dark mode | 1.85 | 14.6 | none |
| 190 | cincinnati affordable housing property tax exemptions | 1.59 | 14.7 | none |
| 191 | how to calculate LTC on a prior loan based on a new refinanc | 1.93 | 57.8 | none |
| 192 | daniel mense homeless shelter funds | 5.87 | 9.4 | none |
| 193 | with regards to these indenmnification docs (assume we were  | 0.84 | 44.4 | none |
| 194 | FEHA Retaliation (CA Gov Code § 12940(h)) can this apply in  | 1.23 | 16.2 | none |
| 195 | Can you help me create a database of building maintenance su | 1.39 | 20.8 | none |
| 196 | Elizabeth thrall Clifford Los angles, ca | 2.52 | 13.9 | none |
| 197 | how to convert a balcony into additional enclosed interior s | 1.06 | 18.8 | none |
| 198 | [https://mail.google.com/mail/u/0/#search/service+of+process | 0.32 | 16.6 | none |
| 199 | create a table of all of the attached - make sure to create  | 0.98 | 86.0 | none |
| 200 | chicago parking meters purchase private equity | 2.27 | 13.8 | none |
| 201 | california statute to inspect books and records property par | 1.72 | 13.7 | none |
| 202 | list of all cdfis in south carolina | 2.76 | 12.6 | none |
| 203 | is it possible to split a bedroom in two in the middle of a  | 0.93 | 15.4 | none |
| 204 | affordable refurbished appliances in south carolina | 1.17 | 14.7 | none |
| 205 | what are all of the services i currently use/pay for, or bas | 2.48 | 17.1 | none |
| 206 | how does buying call options work? | 1.02 | 23.2 | none |
| 207 | pacifica zoning map | 1.11 | 26.9 | none |
| 208 | Send me the addresses of all of these apartment communities  | 2.58 | 38.2 | none |
| 209 | list of CHDO property tax exempt deals in Iowa | 3.74 | 38.1 | none |
| 210 | list of all nonprofits that help provide rental assistance t | 2.83 | 27.2 | none |
| 211 | what are apps that most low income people use | 1.33 | 13.9 | none |
| 212 | find in my emails any contracts relating to the trip hazards | 2.33 | 30.4 | none |
| 213 | Affordable housing grants and services to assist with reside | 1.1 | 10.0 | none |
| 214 | recent Financial Elder Abuse cases is los angeles county | 1.71 | 20.1 | none |
| 215 | Can you help create a list of all multifamily/student housin | 0.59 | 12.1 | none |
| 216 | help me come up with a macro and micro investment game plan  | 0.97 | 35.8 | none |
| 217 | What is the current 10-year Treasury yield? research live | 0.91 | 8.5 | structure_parity |
| 218 | What is the current 10-year Treasury yield? research live | 0.84 | 8.3 | structure_parity |
| 219 | odds of taylor swift being top spotify artist this year | 1.61 | 11.5 | none |
| 220 | SEARCH MY EMAILS AND SUMMARIZE ALL OF MY CHARGEBACK EMAILS T | 1.43 | 41.0 | none |
| 221 | Are any entities exempt from sales tax in South Carolina? | 0.96 | 10.7 | none |
| 222 | Can you go through this email and put into table format the  | 2.07 | 37.3 | none |
| 223 | master doc please | 16.32 | 24.9 | none |
| 224 | What are the best natural hair blonding sprays? IT NEEDS TO  | 1.61 | 16.8 | none |
| 225 | I need to write some copy for a website that provides online | 1.89 | 18.0 | none |
| 226 | best dividend stocks | 0.88 | 17.3 | none |
| 227 | master doc please | 8.33 | 34.7 | none |
| 228 | All people named Herbert Fielding in the united states that  | 1.2 | 16.3 | none |
| 229 | What is the current 10-year Treasury yield? research live | 3.03 | 16.0 | structure_parity |
| 230 | Here is a list of emails and phone numbers for plumbers loca | 3.47 | 42.8 | none |
| 231 | CAN YOU PLEASE SCAN THROUGH ALL OF MY UNOPENED EMAILS AND TE | 0.32 | 49.8 | none |
| 232 | DO YOU HAVE FULL AND COMPLETE HISTORY AND CONTEXT AND API CO | 0.6 | 38.2 | citation_parity |
| 233 | design a 150sqft SRO unit with a murphy bed - needs to have  | 1.1 | 18.2 | none |
| 234 | srdp hud funding for pre-fab units | 3.27 | 14.4 | none |
| 235 | What is the capital of France? Answer in one sentence. | 0.78 | 7.7 | none |
| 236 | Some vindictive and perfectionistic narcissists | 0.57 | 7.4 | none |
| 237 | costs to build/manage a water tank for a large apartment bui | 1.3 | 19.0 | none |
| 238 | What is the current 10-year Treasury yield? research live | 2.28 | 9.3 | structure_parity |
| 239 | I need to take this comprehensive fraud complaint and includ | 1.49 | 48.3 | figure_presence |
| 240 | What is the quadratic formula? Write it with LaTeX. | 2.19 | 13.3 | structure_parity |
| 241 | Can you find any records of any of these people working with | 1.81 | 46.2 | none |
| 242 | CAN U FIX THESE THINGS. | 5.23 | 12.8 | none |
| 243 | California Higher Education Student Housing Grant Program | 1.3 | 25.3 | none |
| 244 | What is a word for someone who is being cheeky or not humble | 2.65 | 13.4 | none |
| 245 | What is the capital of France? Answer in one sentence. | 4.86 | 9.9 | none |
| 246 | how do california county property tax assessors assessors de | 0.33 | 22.4 | figure_presence |
| 247 | can you figure out what needs to be completed here: Migratio | 1.06 | 58.5 | none |
| 248 | remove all rows in google sheet that contain certain text | 4.7 | 36.5 | none |
| 249 | Can fireflies.ai automatically join phone calls and record? | 1.14 | 12.8 | none |
| 250 | i need to cancel and return an amazon order, which is curren | 1.96 | 12.9 | none |
| 251 | can you look in my dropbox and confirm the original loan bal | 3.86 | 42.7 | none |
| 252 | outdoor seating that pairs well with blue stripe fringe umbr | 1.6 | 15.1 | none |
| 253 | Funding availability for affordable housing properties in Co | 1.65 | 18.0 | none |
| 254 | Perform an analysis on each of these reports and present it  | 0.19 | 12.3 | none |
| 255 | Virtus Construction in Columbia, SC reviews | 6.36 | 10.2 | none |
| 256 | how can I get my m/w/db certification for my LLC? | 0.8 | 16.7 | none |
| 257 | least expensive garage disposals for sale in the united stat | 2.07 | 10.6 | none |
| 258 | when is ea sports next earnings call | 2.45 | 11.5 | none |
| 259 | different types of fees as a general partner in real estate, | 3.58 | 21.6 | none |
| 260 | What is the current 10-year Treasury yield? research live | 1.95 | 8.8 | structure_parity |
| 261 | best price for bulk sie wmm 125a 5g 3p in 1p out bulk online | 2.23 | 16.3 | none |
| 262 | Delinquency & Occupancy & Poverty Levels by tract/submarket/ | 3.69 | 75.1 | none |
| 263 | I need help with this code: | 0.25 | 12.2 | none |
| 264 | free apliances for low income residents in greenville, sc | 1.31 | 14.0 | figure_presence |
| 265 | housingfinance.com sponsorship pricing | 1.28 | 11.2 | none |
| 266 | I need to aggregate multiple tabs within a Google Sheet that | 1.32 | 43.2 | none |
| 267 | master doc please | 8.66 | 22.4 | none |
| 268 | is there anything else to say here | 0.72 | 9.2 | none |
| 269 | steven taylor fraud los angeles | 1.32 | 10.5 | none |
| 270 | Is it possible to text from email gmail | 0.63 | 30.8 | structure_parity |
| 271 | Sections 1282.6, 1283, and 1283.05 of the California Code of | 1.58 | 15.0 | none |
| 272 | total number of housing authorities that administer over 1,0 | 1.66 | 9.7 | none |
| 273 | lakeside place greenville, sc hours | 1.47 | 7.6 | none |
| 274 | master doc please | 8.57 | 23.7 | none |
| 275 | Can you summarize this document? | 0.46 | 12.1 | none |
| 276 | how can i profit from the great salt lake drying up? | 1.66 | 18.8 | none |
| 277 | 55783940 cabinets | 0.96 | 21.2 | none |
| 278 | https://www.timeandmaterial.com/ reviews | 0.97 | 9.7 | none |
| 279 | steve goon rutan | 0.51 | 18.7 | none |
| 280 | is there a google app I can use to see if someone forwarded  | 1.17 | 34.0 | none |
| 281 | CHECK AGAIN W/ COMPUTER MODE. YOU ARE NOT BEING ACCURATE WIT | 0.58 | 10.1 | none |
| 282 | can I utilize swiss bonds to purchase real estate in the uni | 0.7 | 14.7 | none |
| 283 | callrail revenues | 1.51 | 9.1 | none |
| 284 | I need to file a complaint against a Physician Services Mana | 3.32 | 21.8 | none |
| 285 | I need help coming with creative ways to get out of these co | 0.89 | 15.3 | none |
| 286 | brett spain lawsuit | 0.6 | 10.0 | none |
| 287 | what are the economics of setting up your own managed wifi a | 1.12 | 26.9 | none |
| 288 | Transit-Oriented Development Implementation Program | 1.7 | 14.7 | none |
| 289 | Show me the most affordable option for refrigerators in 18 c | 2.63 | 9.0 | none |
| 290 | Home arp funds South Carolina | 2.27 | 14.5 | none |
| 291 | pope leo xiv google searches 2025 | 2.05 | 11.2 | none |
| 292 | countersuing someone for $1 | 0.78 | 18.2 | none |
| 293 | 108236
AIR MOVER/CARPET BLOWERS
178761
AIR MOVER/CARPET BLOW | 6.81 | 55.5 | structure_parity |
| 294 | kristin foye hud | 0.77 | 21.5 | none |
| 295 | Do real estate partners that embezzle funds or collude and i | 1.34 | 13.1 | none |
| 296 | how many streams does bad bunny have versus taylor swift | 2.1 | 10.0 | none |
| 297 | How much does it cost to build ADUs in pacifica, ca in 2025  | 1.0 | 54.2 | none |
| 298 | master doc please | 7.07 | 39.9 | none |
| 299 | I have a lot of VERY large excel files I need to perform ana | 1.84 | 18.6 | none |
| 300 | master doc please | 11.23 | 73.5 | none |
| 301 | daniel mense lawsuit | 1.0 | 11.4 | none |
| 302 | can you replace the rug in this image showing two options: o | 0.84 | 10.0 | none |
| 303 | move to work new landlord bonus incentives TGHA | 1.79 | 11.0 | none |
| 304 | the lotus homeless shelter project homekey | 1.54 | 11.2 | none |
| 305 | can you do a deepdive audit on where (i) we are still missin | 1.59 | 27.6 | none |
| 306 | well known pharmaceutical company with founders who live in  | 2.94 | 14.8 | none |
| 307 | master doc please | 8.34 | 55.2 | none |
| 308 | how fast is the hvac services industry growing? | 1.16 | 13.4 | none |
| 309 | In south carolina, are you allowed to bill back residents of | 1.34 | 14.5 | none |
| 310 | utility billing for 10146 baywood court | 0.54 | 10.3 | none |
| 311 | how much would it cost to build 42 garage ADU units in Pacif | 0.66 | 69.1 | none |
| 312 | master doc please | 7.68 | 33.6 | none |
| 313 | check this for any errors | 48.41 | 15.2 | none |
| 314 | If my dog eats a grap | 1.57 | 9.4 | none |
| 315 | I need some ideas for privacy on the lower half portion of m | 1.92 | 12.6 | none |
| 316 | master doc please | 9.22 | 27.9 | none |
| 317 | cheapest white 1.0gpm shower heads | 4.03 | 17.3 | none |
| 318 | see my attached amended complaint and baljian's responses. g | 0.26 | 14.8 | none |
| 319 | What is the current 10-year Treasury yield? research live | 0.83 | 9.2 | structure_parity |
| 320 | find emails with patrice meepos talking about my will with a | 1.31 | 40.6 | none |
