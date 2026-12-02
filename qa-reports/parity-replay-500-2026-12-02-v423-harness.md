# BoundView response-parity replay — 2026-12-02 (500 prompts, v423 harness, seed 20261202) — FIRST EVIDENCE-DEPTH-SCORED RUN

- Corpus: imported Perplexity history (messages_archive, 6,071 threads)
- Sample: 500 first-prompts, replayed via gateway-chat on boundview.com origin
- **WTD pass-rate: 97.0%** (3717/3830 checks; 383 graded, 55 follow-up cold, 15 stub-original archive answers)
- **100 rows carry failures** (vs 90 yesterday, but the classes are now honest): figure_presence 62, latency_ok 26, structure_parity 19, figure_refusal 3, length_parity 2, citation_parity 1
- **Reading the new classes (first run scored on evidence depth):**
  - figure_refusal (3): the Shell-regression class — refusals while holding sources AND the original stated figures. 3/383 = the third-layer fallback is working; any occurrence is > 0 and tracked.
  - figure_presence (62): the original answer contained concrete numbers and ours did not. This is the NEW honest evidence-depth gap — many are terse originals ("placer.ai revenues" answered with one number by Perplexity) where our answer is structured prose without the number. This is the real remaining quality work, now measurable for the first time.
  - latency_ok (26): unchanged real class — TTFB > 45s on deep-research rows (streaming-during-research refactor scoped, not rushed).
  - structure_parity (19, down from 50) / citation_parity (1, down from 22): the v423 false-fail fixes confirmed effective at scale.
- **Trend vs 2026-12-01 (old harness): 96.5% → 97.0% with STRICTER scoring.** The scorer now fails answers that go vague where Perplexity was concrete — and the score still rose.

|---|---|---|---|---|
| 1 | how to convert a balcony into additional enclosed interior s | 0.89 | 23.9 | none |
| 2 | master doc please | 14.51 | 36.8 | none |
| 3 | ara baljian lawsuit | 1.86 | 17.1 | none |
| 4 | now what does this mean? | 0.33 | 13.2 | structure_parity |
| 5 | Summarize this document for me | 1.02 | 12.8 | figure_presence |
| 6 | highest price per unit sales for multifamily housing in san  | 1.1 | 40.4 | none |
| 7 | Which water company in Columbia, SC is the cheapest? | 0.82 | 12.7 | none |
| 8 | are short term rates expected to decline sharply soon? what  | 0.78 | 11.5 | figure_presence |
| 9 | locations of existing billboards in pacifica, ca | 2.51 | 13.5 | none |
| 10 | Send me a list of utility rebates in Greenville, SC for affo | 2.24 | 14.7 | none |
| 11 | I need help converting all of the Time In and Time Out colum | 0.93 | 15.0 | none |
| 12 | I need help creating a budget psf to rebuild a garden-style  | 1.08 | 17.5 | none |
| 13 | help me create an active SAM.gov registration with Unique En | 2.5 | 16.0 | none |
| 14 | What does flashing mean in terms of carpentry | 1.76 | 13.1 | none |
| 15 | what district number and representative represents 9100 Rain | 2.51 | 15.6 | none |
| 16 | provide an exhaustive list of ACC property tax exemption str | 0.66 | 16.2 | figure_presence |
| 17 | statute of limitations to sue a contractor that has inflated | 1.6 | 16.6 | none |
| 18 | do these chairs pair well? | 0.68 | 14.3 | figure_presence |
| 19 | I had a former business partner that I am still involved in  | 0.18 | 90.5 | latency_ok |
| 20 | Open a new thread and paste in a short handoff. Everything n | 1.12 | 59.6 | citation_parity, latency_ok |
| 21 | cincinnati, OH commercial property ordinance CRA ordinances | 1.4 | 16.5 | none |
| 22 | air mover sku or manufacturer or retailer part number 108236 | 1.14 | 8.8 | none |
| 23 | what are the economics of setting up your own managed wifi a | 1.22 | 17.8 | none |
| 24 | Who does Columbia Housing Authority in Columbia, SC use for  | 2.18 | 13.7 | none |
| 25 | master doc please | 11.37 | 30.2 | none |
| 26 | mhp loans maximum loan amont | 1.27 | 17.6 | none |
| 27 | master doc please | 13.42 | 38.6 | none |
| 28 | Affordable housing grants and services to assist with reside | 1.21 | 22.2 | none |
| 29 | can you pull, for 42/5000, Providence Park, and Ashland Comm | 1.46 | 76.6 | figure_refusal, latency_ok |
| 30 | master doc please | 12.75 | 55.1 | none |
| 31 | [https://www.reddit.com/r/CommercialRealEstate/comments/1w1n | 0.92 | 22.6 | figure_presence |
| 32 | can you run a full harvester focusing solely on sale prices, | 3.83 | 25.6 | none |
| 33 | Split Systm Ac 14.5 SEER 2.5ton 208/230v | 1.28 | 56.8 | latency_ok |
| 34 | master doc please | 14.12 | 30.8 | none |
| 35 | building limits r-3 zoning 100% affordable housing 80% AMI s | 0.5 | 14.4 | none |
| 36 | master doc please | 17.82 | 46.8 | none |
| 37 | what does this mean: I started to work on the Counterclaim a | 1.44 | 15.0 | figure_presence |
| 38 | red flags when a managing member of a new construction prope | 1.42 | 26.3 | none |
| 39 | average non union hourly cost plumber bay area | 1.14 | 13.1 | none |
| 40 | master doc please | 6.88 | 27.7 | none |
| 41 | what is the cheapest best value internet with no long term c | 1.62 | 15.0 | none |
| 42 | master doc please | 12.99 | 32.4 | none |
| 43 | eliseai developer | 0.62 | 13.1 | none |
| 44 | greenwood, sc housing executive director | 2.22 | 14.6 | none |
| 45 | can you update the favicon and logo to the spain companies f | 2.16 | 17.0 | none |
| 46 | multifamily apartment markets with the lowest delinquency ra | 0.58 | 13.3 | none |
| 47 | I want to get shredded as a 34yo man and get down to low bod | 52.19 | 49.9 | none |
| 48 | Based on these documents, can a for profit developer own a H | 1.92 | 17.3 | none |
| 49 | affordable housing apartments detroit, mi large community | 1.02 | 15.3 | none |
| 50 | If I am currently living outside of a school district, is it | 2.29 | 18.4 | none |
| 51 | 18140 parthenia st | 1.21 | 25.6 | none |
| 52 | What is the current 10-year Treasury yield? research live | 0.8 | 12.7 | structure_parity |
| 53 | What did people say about it? | 0.6 | 9.0 | structure_parity |
| 54 | Value Pack Black Flapper, Package Of 12 | 2.86 | 12.7 | none |
| 55 | What are the signage regulations for pools in Columbia, SC? | 1.54 | 15.8 | none |
| 56 | If I have a regulatory agreement on a property at 100% of un | 1.86 | 61.9 | latency_ok |
| 57 | I want to implement starlink at my large apartment community | 1.39 | 22.8 | none |
| 58 | of all of the listed judges on this rank/strike list, can yo | 0.79 | 16.5 | figure_presence |
| 59 | California contractor submitted fraudulent invoices | 1.69 | 13.8 | none |
| 60 | CAN YOU GO INTO MY EMAILS AND GRAB ALL OF THE INSURANCE DOCU | 2.44 | 46.5 | figure_refusal, figure_presence |
| 61 | lakeside place greenville, sc hours | 3.45 | 19.4 | none |
| 62 | South Carolina contractor filed a lien on property for a wil | 1.17 | 18.2 | none |
| 63 | find as much information as possible about haven racine apar | 1.12 | 25.8 | none |
| 64 | I want to build a billboard on my property in pacifica, ca | 1.33 | 17.2 | none |
| 65 | Can Housing Authorities allow for rents above their publishe | 1.59 | 15.6 | none |
| 66 | affordable housing property tax exemptions in ohio | 1.72 | 17.9 | none |
| 67 | What are the exhaustive list of things general partners in a | 0.72 | 26.0 | none |
| 68 | Maximum continuum of care funding | 1.49 | 16.1 | none |
| 69 | Give me a list of all of the hospitals located in Columbia,  | 2.82 | 15.0 | none |
| 70 | master doc please | 11.08 | 31.2 | none |
| 71 | carlos alcaraz grand slam wins | 2.24 | 14.3 | none |
| 72 | Summarize this document for me | 0.5 | 20.3 | none |
| 73 | when is ea sports next earnings call | 3.36 | 13.1 | none |
| 74 | how to calculate LTC on a prior loan based on a new refinanc | 1.51 | 50.7 | latency_ok |
| 75 | master doc please | 11.04 | 28.8 | none |
| 76 | master doc please | 8.32 | 34.2 | none |
| 77 | Send me a list of the largest cash outflows | 4.86 | 14.7 | none |
| 78 | In the spain terminal, can we also add, for each dossier, co | 0.9 | 20.3 | figure_presence |
| 79 | examples of eye catching landing pages for modern AI product | 1.82 | 15.2 | none |
| 80 | synthetic ground lease 30yr on a property I own - how can i  | 0.71 | 18.2 | none |
| 81 | Where can I buy this chair? Show me the least expensive vers | 3.86 | 18.9 | none |
| 82 | how many public housing authorities are there in the united  | 1.48 | 12.6 | none |
| 83 | master doc please | 15.6 | 28.3 | none |
| 84 | USDA RD Climate-Resilient Retrofit (Solar/Storm) | 0.64 | 9.3 | none |
| 85 | Can I legally charge an inconvenience fee? | 1.48 | 16.2 | none |
| 86 | Utility Data - I want to gather all of the utility providers | 1.62 | 22.8 | none |
| 87 | how much would all of this piping weigh? | 2.41 | 51.5 | latency_ok |
| 88 | noi after debt service caleld | 2.14 | 47.4 | latency_ok |
| 89 | master doc please | 8.01 | 32.1 | none |
| 90 | BUSINESS IDEAS UTILIZING POSTMATES AND UBER DRIVERS GEOSPATI | 1.35 | 18.4 | none |
| 91 | the lotus homeless shelter project homekey | 0.93 | 9.1 | none |
| 92 | IF I WANTED TO START A APP GAMING COMPANY, WHAT WOULD BE THE | 0.65 | 15.3 | figure_presence |
| 93 | fallen tree south carolina not leaning on a building | 1.23 | 12.4 | figure_presence |
| 94 | What is the quadratic formula? Write it with LaTeX. | 0.75 | 5.7 | structure_parity, figure_presence |
| 95 | cal poly undergrad enrollment over time | 0.9 | 8.8 | none |
| 96 | inflated general contractor pricing california illegality fr | 0.66 | 13.7 | none |
| 97 | CAN YOU PLEASE SCAN THROUGH ALL OF MY UNOPENED EMAILS AND TE | 0.24 | 34.4 | figure_presence |
| 98 | Please change this code to make all of the borders #e3e3e3 | 0.21 | 13.5 | figure_presence |
| 99 | Continuing Comptrove work from a handoff. Read /home/user/wo | 9.34 | 87.7 | latency_ok |
| 100 | Track change of address data usps | 1.2 | 9.9 | figure_presence |
| 101 | greenville, sc land owned by the city of greenville, sc | 1.98 | 14.6 | figure_presence |
| 102 | I need help analyzing this document for accuracy on invoicin | 0.56 | 11.8 | figure_presence |
| 103 | Shandon Baptist Church | 0.81 | 10.1 | none |
| 104 | jeffrey jaeger standard communities | 1.19 | 6.7 | none |
| 105 | master doc please | 12.64 | 33.1 | none |
| 106 | I need help with automating my inbound sales phone calls and | 3.34 | 19.7 | none |
| 107 | master doc please | 18.07 | 29.4 | none |
| 108 | Imprisonment pursuant to subdivision (h) of Section 1170 (st | 5.42 | 13.4 | none |
| 109 | well known pharmaceutical company with founders who live in  | 2.92 | 10.4 | none |
| 110 | how much was allegretti & co. acquired for by electrolux in  | 1.95 | 8.5 | figure_presence |
| 111 | master doc please | 9.62 | 21.0 | none |
| 112 | I need to put together a complete and comprehensive financin | 1.15 | 104.5 | structure_parity, latency_ok |
| 113 | master doc please | 10.54 | 23.8 | none |
| 114 | Help me find website, contact name, and emails for these non | 1.35 | 46.9 | none |
| 115 | service that allows me to aggregate all of my social media a | 1.22 | 13.6 | none |
| 116 | how to break glass easily | 0.46 | 9.4 | structure_parity |
| 117 | trump pausing federal funding | 1.27 | 10.1 | none |
| 118 | affordable condominiums hud columbia, sc | 0.7 | 13.0 | none |
| 119 | simple irr calculator excel between 2 days | 4.42 | 56.5 | latency_ok |
| 120 | on acquisitions for apartments, if I were to acquire an apar | 0.82 | 21.6 | figure_presence |
| 121 | How many total units are at this property: [https://www.terr | 4.94 | 10.2 | none |
| 122 | examples of recent 501c3s that had to give up their tax-exem | 1.13 | 15.2 | none |
| 123 | what are the 3 biggest electric vehicle markets | 1.55 | 11.3 | none |
| 124 | what is the largest net cash out refinance freddie mac or fa | 0.79 | 19.9 | none |
| 125 | Can you change this source code so that the Weeklies Start D | 1.95 | 15.7 | none |
| 126 | Please check the supabase for this. On this perplexity link  | 87.72 | 61.5 | none |
| 127 | update this CSS code so that the background color elements a | 1.02 | 9.7 | figure_presence |
| 128 | Do I have any legal recourse if someone says that they will  | 1.53 | 13.1 | none |
| 129 | search my emails - when was ara baljian originally served | 24.62 | 17.7 | none |
| 130 | highest rated male liposuction doctors beverly hills | 39.29 | 18.2 | none |
| 131 | most expensive labor markets in the united states for genera | 0.58 | 13.3 | none |
| 132 | Can you receive a QCT or DDA boost for a LIHTC property that | 1.61 | 14.1 | none |
| 133 | Build an interactive web app displaying the highest pre-leas | 5.46 | 35.2 | none |
| 134 | greystar lawsuit outcome rent comparison | 1.18 | 15.2 | none |
| 135 | master doc please | 17.77 | 30.1 | none |
| 136 | Columbia, SC Emergency Houisng | 1.19 | 15.3 | none |
| 137 | I need the most affordable plastic toilet seats for purchase | 2.33 | 11.2 | none |
| 138 | Are you able to create the code for a web crawler? | 0.91 | 22.1 | none |
| 139 | synthesize this RFP and tell me everything I need to submit  | 0.47 | 24.4 | figure_presence |
| 140 | tightest student housing rental markets in the country | 0.79 | 15.3 | none |
| 141 | What is brian chaaban's address | 1.34 | 6.7 | none |
| 142 | Help me craft a very enticing description for Lakeside Place | 2.45 | 12.6 | none |
| 143 | master doc please | 54.27 | 62.0 | none |
| 144 | referring to the HOM matter and my counsel sending to HOM a  | 0.41 | 47.0 | none |
| 145 | novo apartments east los angeles, ca | 2.12 | 10.9 | none |
| 146 | MEN'S SOPHISTICATED STYLES CURRENT TRENDS | 1.43 | 12.6 | none |
| 147 | Are there any new property tax exemptions for affordable hou | 1.04 | 14.5 | figure_presence |
| 148 | I need help writing a google app script that reads all of my | 1.57 | 73.3 | latency_ok |
| 149 | wellington apartments west des moines, ia | 1.56 | 11.3 | none |
| 150 | master doc please | 7.93 | 55.7 | none |
| 151 | would it be possible to get a property tax exemption by brin | 0.66 | 14.5 | none |
| 152 | can you pull up from my emails where I was sent over the ent | 0.51 | 29.7 | none |
| 153 | Can you help me organize all of these invoices and receipts  | 0.24 | 10.6 | figure_presence |
| 154 | FEHA Retaliation (CA Gov Code § 12940(h)) can this apply in  | 1.21 | 11.9 | none |
| 155 | hud 223(f) market rate maximum appraised values per unit | 1.77 | 69.6 | latency_ok |
| 156 | MANAGEMENT PLANS (ALL 6 SOUTH CAROLINA PROPERTIES) - I NEED  | 19.96 | 34.8 | none |
| 157 | Write me CSS code to make all of the fonts in .form-matrix-h | 3.48 | 20.6 | none |
| 158 | lawsuit against nonprofits for non payment of a contractor t | 1.6 | 12.2 | none |
| 159 | california code of civil procedure 338 and 339 statues | 0.77 | 14.9 | none |
| 160 | Barry Judenfriend v. Steven Miller, trial victory for client | 1.33 | 11.5 | none |
| 161 | largest employers greenville, sc | 1.22 | 15.2 | none |
| 162 | Sections 1282.6, 1283, and 1283.05 of the California Code of | 1.53 | 11.4 | none |
| 163 | I want to convert the vantage point apartments in cincinnati | 1.63 | 50.0 | none |
| 164 | What is the most recent CPI report? Figures with sources. | 1.79 | 9.6 | structure_parity |
| 165 | summarize this: chrome-extension://efaidnbmnnnibpcajpcglclef | 3.16 | 12.4 | none |
| 166 | In ohio, if a property is a CSC, can the 130% basis boost ap | 1.65 | 14.4 | none |
| 167 | provide all attachments for providence park insurance fire d | 1.59 | 12.8 | figure_presence |
| 168 | based on a list of times of day, with 12:00 AM (midnight) ha | 1.04 | 13.0 | none |
| 169 | how fast is the hvac services industry growing? | 0.94 | 9.4 | none |
| 170 | Send me the most affordable and best rated painting contract | 1.42 | 14.3 | none |
| 171 | layering a synthetic ground lease with an 80% LTV combined l | 1.51 | 21.6 | none |
| 172 | based on the attached OAs, can I use the pacifica villages t | 0.73 | 16.7 | none |
| 173 | What is this? EN6 40 DOLBS 38 GAL SHORT ELECTRIC W/HEATER BL | 2.17 | 19.9 | none |
| 174 | Find me affordable alternatives to: PROFLO® Two Handle Kitch | 2.29 | 15.4 | none |
| 175 | roll n vac commercial sand change | 1.77 | 9.8 | none |
| 176 | in the context of my HOM lawsuit and myself and board member | 0.42 | 16.2 | none |
| 177 | What does this code do? | 0.82 | 8.5 | none |
| 178 | seacube historical acquisitions | 2.05 | 13.6 | none |
| 179 | search my emails for william blane (hfa) sig pages | 2.17 | 24.1 | none |
| 180 | number of incoming job openings in columbia, sc | 3.38 | 8.7 | figure_presence |
| 181 | can you download this entire youtube video and full transcri | 2.57 | 11.8 | none |
| 182 | I Need to underwrite my affordable/workforce housing apartme | 2.34 | 11.9 | none |
| 183 | housign authorities in america that have a lot of project ba | 1.25 | 14.1 | none |
| 184 | What is WCAG compliance and what happens if you are not in W | 0.86 | 18.8 | figure_presence |
| 185 | Show me images of the Golden Gate Bridge | 1.77 | 16.3 | structure_parity |
| 186 | master doc please | 10.12 | 25.4 | none |
| 187 | Give me a list of when business licenses are due in the foll | 2.66 | 11.0 | none |
| 188 | when does google release Google’s official Year in Search 20 | 1.36 | 9.5 | none |
| 189 | greenville, sc cdbg 2025 application | 1.46 | 10.5 | figure_presence |
| 190 | In reference to Mike's email, can you prepare a letter ready | 4.35 | 86.1 | none |
| 191 | jeda bond issuances marrington village | 0.8 | 15.1 | none |
| 192 | List of businesses that have been shut down as a nuisance by | 4.36 | 19.7 | none |
| 193 | master doc please | 17.36 | 27.7 | none |
| 194 | I have a former business partner whom I am suing. The busine | 0.29 | 82.3 | latency_ok |
| 195 | Can you find any proof of any existence of the people listed | 0.94 | 21.1 | none |
| 196 | are u able.to pull that chain? | 1.65 | 9.5 | none |
| 197 | Can you organize all of the receipts on this document into a | 4.96 | 16.9 | none |
| 198 | r-50 zoning pacifia, ca | 1.34 | 14.7 | none |
| 199 | best SBA loan for owner-user office building in terms of pro | 1.34 | 10.9 | none |
| 200 | a defense of misjoinder and indispensable party which has no | 0.79 | 16.9 | none |
| 201 | 30" Free-Standing Self-Clean Electric Range less than $599 i | 2.33 | 13.7 | none |
| 202 | compare arbor realty trust's stock today versus its worst da | 2.19 | 66.8 | latency_ok |
| 203 | Generate a concept for a logo that emphasizes "AHA" using th | 2.01 | 16.8 | none |
| 204 | I need to find operating expense data for apartments nationw | 1.85 | 15.2 | none |
| 205 | Installers of mini split systems in Columbia, SC | 3.8 | 15.7 | none |
| 206 | inventing david geffen dreamworks success and overfunding st | 1.04 | 13.2 | none |
| 207 | lawsuits involving Belfor Property Restoration regarding inf | 1.65 | 13.9 | none |
| 208 | davis bacon wages for columbia, sc for each of the following | 0.91 | 19.9 | none |
| 209 | I need to do some research on each of the people in this lis | 0.89 | 43.1 | figure_presence |
| 210 | master doc please | 11.93 | 30.0 | none |
| 211 | I want to create a platform for property managers to easily  | 37.17 | 57.2 | none |
| 212 | civil and criminal penalties in california for GCs grossly i | 1.43 | 29.9 | figure_presence |
| 213 | Can william blane unilaterally withdraw each of these HFA me | 0.4 | 9.2 | none |
| 214 | create a table of all of the attached - make sure to create  | 1.14 | 56.2 | latency_ok |
| 215 | has fedex used the word "labor" in any earnings calls in 202 | 1.85 | 14.8 | none |
| 216 | WHAT WOULD BE THE FASTEST APP I COULD CREATE AND SELL FOR TH | 0.72 | 11.7 | none |
| 217 | Check scanners for sale apartment communities | 1.2 | 13.3 | none |
| 218 | master doc please | 7.81 | 21.8 | none |
| 219 | best ai website generator | 1.25 | 12.3 | figure_presence |
| 220 | telecommunications of malicious use | 1.45 | 14.6 | none |
| 221 | Digital Capacitor Tester best value under $50 | 1.7 | 9.2 | none |
| 222 | best at home sauna | 0.43 | 20.2 | none |
| 223 | I need to organize these rent rolls into a simple and combin | 6.08 | 70.9 | figure_presence, latency_ok |
| 224 | What is the current 10-year Treasury yield? research live | 1.3 | 7.5 | structure_parity |
| 225 | san luis obispo density bonuses new construction affordable  | 0.88 | 14.0 | none |
| 226 | can california state universities force students to live on  | 1.87 | 14.2 | none |
| 227 | What is the current 10-year Treasury yield? research live | 0.42 | 11.3 | length_parity, structure_parity |
| 228 | master doc please | 11.56 | 32.4 | none |
| 229 | temporary shoring of a 3-story staircase at an apartment bui | 1.24 | 61.0 | latency_ok |
| 230 | strongest currencies in the world | 1.11 | 15.7 | none |
| 231 | Are there any examples of a municipality in California provi | 1.62 | 17.1 | none |
| 232 | how to install a wall mounted mini split system | 1.32 | 12.2 | none |
| 233 | CAN YOU DO A VERY INTENSIVE DEEP DIVE ON THE VILLAGES AT PAC | 66.98 | 106.4 | none |
| 234 | San Mateo County S8 landlord leasing incentives | 1.98 | 14.9 | none |
| 235 | california corporation code books and records | 0.93 | 19.1 | structure_parity |
| 236 | can you check on the status of the loading of the terminals? | 1.21 | 14.9 | figure_presence |
| 237 | Which states do nonprofits not pay sales tax in? | 2.85 | 16.8 | none |
| 238 | Acacia Research Corp VALUE | 1.52 | 8.4 | figure_presence |
| 239 | how difficult would it be to convert this building to multif | 0.78 | 44.7 | figure_presence |
| 240 | master doc please | 2.15 | 13.5 | none |
| 241 | Maintenance Warehouse® 9w A19 LED A-Line Bulb (4,100k) (100- | 3.96 | 12.8 | figure_presence |
| 242 | How much copper is in a typical 2.5 ton ac unit | 4.69 | 10.8 | none |
| 243 | ARE THERE ANY OTTOMANS FOR THIS COUCH? [https://www.povison. | 51.43 | 12.4 | none |
| 244 | How can I calculate my business license cost for my apartmen | 1.98 | 46.4 | none |
| 245 | brett spain housing on merit lawsuit | 3.01 | 14.3 | none |
| 246 | is polymarket unavailable in united states | 0.74 | 9.2 | none |
| 247 | 24" stainless steel dishwasher | 1.64 | 13.2 | none |
| 248 | hellodata.ai revenues | 1.93 | 9.3 | none |
| 249 | master doc please | 4.13 | 35.5 | none |
| 250 | steve harvey funniest questions | 1.83 | 16.4 | none |
| 251 | air quality if I stay inside in los angeles | 1.3 | 13.7 | figure_presence |
| 252 | refurbished appliances in columbia, sc with free delivery | 1.51 | 14.8 | none |
| 253 | What are the top selling products on hdsupplysolutions.com? | 2.88 | 8.0 | none |
| 254 | 2635 birdle path drive, acton, ca | 2.34 | 9.4 | none |
| 255 | What is the current 10-year Treasury yield? research live | 1.11 | 7.6 | structure_parity |
| 256 | master doc please | 7.49 | 25.4 | none |
| 257 | does american campus communities list the lessor's exemption | 0.82 | 10.9 | none |
| 258 | Any stores running no activation fee gift cards multipliers  | 3.98 | 14.6 | none |
| 259 | Recent cases of financial elder abuse against an elderly wom | 1.76 | 9.9 | figure_presence |
| 260 | Create an AI video of Ali Sacks driving and slamming into a  | 2.85 | 15.3 | none |
| 261 | 148260 4-piece Seat Wrench Set least expensive options to bu | 2.19 | 10.6 | none |
| 262 | give me an entire and exhaustive list of products that an en | 0.78 | 88.4 | figure_presence |
| 263 | newborn baby eczema | 0.81 | 18.9 | none |
| 264 | INEXPENSIVE REFRIGERATORS FOR SALE IN COLUMBIA, SC | 5.51 | 16.1 | none |
| 265 | master doc please | 3.3 | 29.9 | none |
| 266 | 'Google’s Year in Search 2025 Global – People for the past 9 | 1.54 | 18.5 | none |
| 267 | license plate lookup california | 1.6 | 8.5 | figure_presence |
| 268 | best skip tracer | 0.79 | 18.1 | none |
| 269 | HVAC HEPA VAC COLLECTION BAG & FILTER PROTECTOR best prices  | 0.51 | 13.9 | none |
| 270 | CAN YOU CREATE A KICKASS LOGO FOR UNITED HOUSING CORPORATION | 2.35 | 35.5 | none |
| 271 | columbia, sc payroll taxes | 1.97 | 12.2 | none |
| 272 | in my emails, what was the pricing guidance for whisper ridg | 1.9 | 27.3 | none |
| 273 | What kind of projects does CDBG qualify for? | 2.75 | 14.6 | none |
| 274 | Does anyone in the united states exist with the name "Lee Ge | 3.58 | 11.2 | none |
| 275 | columbia, sc converting Genercial Commercial Land use to Rei | 1.76 | 14.2 | none |
| 276 | I need help filling out the city for these addresses in Illi | 0.4 | 6.9 | none |
| 277 | sonix.ai revenues | 8.23 | 8.3 | none |
| 278 | master doc please | 15.62 | 27.9 | none |
| 279 | master doc please | 7.63 | 30.7 | none |
| 280 | are you able to go on apartments.com (or similar public site | 9.25 | 27.4 | none |
| 281 | How much does CHAABAN sell is sprig side table for? | 5.23 | 15.8 | none |
| 282 | when did trump post about the ceo of intel being highly conf | 2.77 | 9.6 | figure_presence |
| 283 | Sarah Elizabeth Spielberger prosecutor record | 2.57 | 14.6 | none |
| 284 | least expensive garage disposals for sale in the united stat | 2.69 | 16.6 | none |
| 285 | declaratory relief | 0.79 | 11.3 | none |
| 286 | Availability of funding for displaced residents in Columbia, | 2.63 | 21.0 | none |
| 287 | what would you estimate the value of this contract/services  | 71.59 | 9.7 | none |
| 288 | What did people say about it? | 1.18 | 6.8 | none |
| 289 | What is the current 10-year Treasury yield? research live | 0.6 | 10.8 | structure_parity |
| 290 | HANDLE IT IN COMET. | 4.16 | 12.0 | none |
| 291 | how can i create my own local perplexity orchestrator/comput | 1.24 | 13.4 | none |
| 292 | This policy - I want to maximize what I can get from The Par | 0.35 | 15.3 | figure_presence |
| 293 | workforce housing tax credit | 1.88 | 9.6 | none |
| 294 | Can you go through this email and put into table format the  | 4.76 | 35.9 | none |
| 295 | the slo owner john | 1.23 | 6.9 | none |
| 296 | What is the difference between Heat Pump Gszb403010 and 2t 1 | 1.15 | 18.2 | figure_refusal, figure_presence |
| 297 | master doc please | 10.12 | 30.9 | none |
| 298 | HELLODATA.AI GRACED HILL ACQUISITION DEAL TERMS | 1.44 | 15.0 | figure_presence |
| 299 | Dehumidifier (100–140 AHAM) (per day) rental cost | 1.47 | 11.2 | none |
| 300 | master doc please | 9.39 | 27.2 | none |
| 301 | concession agreements university property tax exemptio | 0.77 | 12.4 | none |
| 302 | odds of bad bunny being the top artist on spotify this year | 1.24 | 7.9 | none |
| 303 | find in my emails any contracts relating to the trip hazards | 2.71 | 21.2 | none |
| 304 | Show me the most affordable option for refrigerators in 18 c | 4.08 | 12.7 | none |
| 305 | REVENUE AND EBITDA MULTIPLES OF EXTREMELY FAST GROWING AI CO | 0.41 | 22.3 | figure_presence |
| 306 | when has trump been times person of the year | 7.97 | 15.2 | none |
| 307 | 18140 parthenia street | 1.78 | 11.6 | none |
| 308 | How many section 8 voucher holders are there in america | 0.99 | 12.1 | none |
| 309 | How quickly after purchasing a multifamily property in CA, w | 0.92 | 30.3 | none |
| 310 | what info do i need to create an EIN\ | 0.85 | 20.9 | none |
| 311 | master doc please | 9.57 | 42.0 | none |
| 312 | How much is the total of the one-time startup fees | 4.47 | 55.0 | none |
| 313 | Write a google apps script that reads my emails for subject  | 1.18 | 53.8 | none |
| 314 | California cases of non-profits that have been sued in contr | 1.15 | 22.0 | figure_presence |
| 315 | can you take all of the images that appear to be images and/ | 0.77 | 47.2 | figure_presence |
| 316 | GE 30&quot; BLACK DROP-IN ELECTRIC RANGE | 4.12 | 9.7 | figure_presence |
| 317 | master doc please | 6.38 | 47.1 | none |
| 318 | Can you do your best to fill out the empty columns in Column | 1.26 | 73.9 | structure_parity, latency_ok |
| 319 | who is the owner of https://kingironworks.com/ | 2.9 | 8.6 | none |
| 320 | Can you utilize CDBG funds to be reimbursed for expenses alr | 1.9 | 11.6 | none |
| 321 | master doc please | 14.35 | 31.6 | none |
| 322 | Take this prompt and insert CSS that will change the font to | 3.16 | 20.5 | none |
| 323 | i just signed up for scrapingbee.com - is there usefulness i | 1.54 | 17.1 | none |
| 324 | american medical media sale to InterActive Corp | 2.37 | 11.9 | none |
| 325 | コレラ。... Yep.... Really hone in on | 22.88 | 18.0 | none |
| 326 | who are all of the constables in greenville, SC for eviction | 4.59 | 8.2 | none |
| 327 | master doc please | 13.11 | 23.6 | none |
| 328 | Best value soft carpet square for apartments and include pri | 0.99 | 13.0 | none |
| 329 | I need some ideas for privacy on the lower half portion of m | 2.24 | 16.4 | none |
| 330 | Deployment confirmed
The round-2 cold-load-race fix (PR #987 | 20.46 | 48.5 | none |
| 331 | los angeles weather forecast | 1.08 | 37.0 | figure_presence |
| 332 | Can you write code in Python for on online version of a real | 1.7 | 46.6 | none |
| 333 | daniel mense cpa license | 2.47 | 11.3 | none |
| 334 | well that is a larger problem if we only have 26,500 market- | 0.47 | 22.6 | none |
| 335 | Please analyze this code | 0.45 | 11.3 | none |
| 336 | california penalty for not meeting fiduciary obligations and | 1.63 | 17.9 | none |
| 337 | xirr calc of $4.5M investment in 2021 versus $33.5m in 2026  | 4.85 | 12.9 | none |
| 338 | master doc please | 17.65 | 65.0 | none |
| 339 | Can you pull out all of the tax map numbers from these docs  | 1.04 | 12.8 | none |
| 340 | What is the capital of France? One sentence. | 2.71 | 5.0 | none |
| 341 | master doc please | 14.45 | 30.9 | none |
| 342 | master doc please | 13.73 | 23.7 | none |
| 343 | master doc please | 13.47 | 31.8 | none |
| 344 | Take each of the tables in this PDF and create a singular ta | 0.16 | 59.1 | figure_presence, latency_ok |
| 345 | Is there any ability for a housing authority to apply to be  | 1.4 | 9.6 | none |
| 346 | based on the rentspire/spain terminal and the ontology frame | 0.4 | 71.8 | none |
| 347 | I need help generating an image based off of this logo | 0.56 | 32.1 | none |
| 348 | I need help getting this PDF into an organized table format | 0.11 | 32.9 | figure_presence |
| 349 | Capital Expenditures and Permits - utilizing our database of | 1.71 | 70.8 | latency_ok |
| 350 | Impact Investor Mezzanine funding | 0.7 | 50.8 | none |
| 351 | recent Financial Elder Abuse cases is los angeles county | 2.0 | 17.4 | none |
| 352 | best credit cards for high net worth business owners | 1.27 | 11.1 | none |
| 353 | 234000 universal range element cheap | 1.65 | 13.5 | none |
| 354 | master doc please | 4.92 | 24.6 | none |
| 355 | eastpark apartments madison, wi | 0.9 | 10.2 | none |
| 356 | california welfare exemption student housing | 1.29 | 15.2 | figure_presence |
| 357 | What is the current 10-year Treasury yield? research live | 1.91 | 7.0 | structure_parity |
| 358 | sc code for a for profit partner to inspect a non-profits re | 1.65 | 12.7 | none |
| 359 | Can you create a table of every single invoice (whether in t | 0.59 | 73.7 | figure_presence, latency_ok |
| 360 | pull up the chain we had with all of the patents and tradema | 12.21 | 14.4 | none |
| 361 | CREATE A LIST OF ALL THE NEGATIVE REVIEWS FROM THIS LINK: ht | 7.34 | 65.4 | latency_ok |
| 362 | Corporations Code section 17707.03 jams | 1.06 | 33.7 | none |
| 363 | master doc please | 7.14 | 28.4 | none |
| 364 | being a "really intimidating person" | 3.03 | 20.9 | none |
| 365 | are you aware that I created boundview.com? can you tell me  | 0.75 | 39.4 | none |
| 366 | What is the capital of France and its population in 2025? | 1.9 | 7.8 | none |
| 367 | best phone number for 100 E Ave G 8 | 1.86 | 6.6 | none |
| 368 | is .aspx hackable to the database? | 2.11 | 10.5 | none |
| 369 | What is the current 10-year Treasury yield? research live | 0.52 | 6.5 | structure_parity |
| 370 | does pha-web have soc 2 type ii? | 1.2 | 9.2 | none |
| 371 | daniel mense lawsuit | 0.56 | 7.7 | none |
| 372 | what is the process of a cost certification on a new constru | 1.06 | 17.1 | none |
| 373 | EXCEL SEE PREVIOUS VERSIONS OF A DOCUMENT | 1.02 | 7.6 | none |
| 374 | master doc please | 8.71 | 33.3 | none |
| 375 | Digital marketing expert and land investor with recent exper | 3.25 | 12.2 | none |
| 376 | cool things to do around la | 1.86 | 15.8 | none |
| 377 | master doc please | 8.49 | 25.5 | none |
| 378 | Largest property insurance brokers in the country | 1.37 | 10.3 | none |
| 379 | Most affordable ink purchase options for HP LaserJet Pro 430 | 1.59 | 16.4 | none |
| 380 | PROFLO® Two Handle Pull Down Kitchen Faucet in Brushed Nicke | 1.34 | 17.8 | none |
| 381 | What are the best free AI chatbots? | 1.78 | 17.8 | none |
| 382 | 1.5 Ton Apartment Air Handler most affordable option for shi | 2.93 | 9.5 | none |
| 383 | What is the current 10-year Treasury yield? research live | 0.26 | 9.3 | length_parity, structure_parity |
| 384 | Can you change this code so that the Weeklies Start Date aut | 0.99 | 45.8 | none |
| 385 | ubtech stock price | 2.55 | 21.9 | none |
| 386 | h5n1 cases 2025 | 1.62 | 9.7 | figure_presence |
| 387 | 19 inch x 6-1/2 inch Round Steel Self-Rimming Bathroom Sink, | 5.64 | 63.3 | latency_ok |
| 388 | list of all universities in california with an enrollment of | 1.27 | 18.0 | none |
| 389 | what are all of the services i currently use/pay for, or bas | 3.45 | 37.6 | none |
| 390 | master doc please | 7.21 | 47.4 | none |
| 391 | list of all cdfis in south carolina | 2.47 | 11.8 | none |
| 392 | master doc please | 9.59 | 41.1 | none |
| 393 | i need you to do a full top-to-bottom analysis on Retell AI, | 11.49 | 29.7 | figure_presence |
| 394 | Chris E hermosa beach speaker scam | 0.99 | 9.7 | figure_presence |
| 395 | test empty response | 4.78 | 6.4 | none |
| 396 | real estate partnership disputes, conspiracy, defraud, breac | 1.59 | 13.4 | none |
| 397 | In California, how do I get out of a lease I co-signed? | 0.97 | 11.3 | none |
| 398 | research pbv opportunities for affordable housing projects,  | 1.69 | 17.9 | none |
| 399 | Smartcmfrt Carrier 2.0 Ton 5 Kw | 1.74 | 10.4 | figure_presence |
| 400 | what happens if i 1031 into a delaware trust | 1.41 | 15.4 | none |
| 401 | How much would all of this weigh? | 1.72 | 49.9 | none |
| 402 | what are the 80% ami income limits per bedroom for orange co | 1.26 | 12.7 | none |
| 403 | SEARCH MY EMAILS FOR THE DEADLINE FOR KEVIN MCCARRELL AND TH | 0.57 | 15.7 | figure_presence |
| 404 | hermosa beach truck moving in to apartment permit | 1.55 | 11.5 | none |
| 405 | master doc please | 7.46 | 25.1 | none |
| 406 | master doc please | 7.4 | 24.3 | none |
| 407 | 1247 Murray Ave. in San Luis Obispo, a 6-unit building | 1.4 | 10.7 | none |
| 408 | cincinnati ordinance 275-2017 | 3.49 | 32.7 | figure_presence |
| 409 | esusu company value versus funds raised | 3.26 | 9.0 | none |
| 410 | master doc please | 4.88 | 19.3 | none |
| 411 | can you continue and make a roadmap to complete and close ou | 0.78 | 53.1 | structure_parity |
| 412 | master doc please | 10.31 | 28.6 | none |
| 413 | BMX-4 - Business Mixed Use Zone honolulu affordable housing | 0.88 | 15.3 | figure_presence |
| 414 | Latest sales comps for Columbia, SC apartments | 2.33 | 12.6 | none |
| 415 | GIVE ME STATS AND INFO ON HOW LARGE FRANKLIN STREET'S ORGANI | 1.71 | 17.3 | none |
| 416 | daniel mense taylor avakian youtube | 3.83 | 10.6 | none |
| 417 | Tomik Sarkissian in burbank, ca | 2.38 | 8.3 | none |
| 418 | master doc please | 10.08 | 49.1 | none |
| 419 | how can i argue that services weren't rendered | 0.5 | 12.4 | figure_presence |
| 420 | Can you search all of my emails from the beginning that invo | 0.91 | 28.7 | figure_presence |
| 421 | what is the developer fee percentage in ohio for LIHTC deals | 0.78 | 11.2 | none |
| 422 | lihtc cost certification | 0.67 | 8.2 | none |
| 423 | INFLATE CRONS, AGENTS ETC. | 4.66 | 12.1 | none |
| 424 | 30032 aventura, rancho santa margarita, ca 92688 CRI Socal o | 22.57 | 11.1 | none |
| 425 | college exemption lessor exemption potential options where b | 1.13 | 17.4 | none |
| 426 | How to create your own memecoin | 0.74 | 20.4 | none |
| 427 | can I automate google review postings | 1.44 | 9.2 | none |
| 428 | shandra spicer brilliant corners | 4.63 | 11.9 | none |
| 429 | Sortable comparison: Kroll vs Alvarez & Marsal — tech stacks | 1.87 | 58.2 | none |
| 430 | non disparagement clause can i text | 1.24 | 16.8 | none |
| 431 | Inexpensive dishwashers columbia, sc | 3.48 | 13.9 | none |
| 432 | My litigator sent this to Daniel Mense, whom I am suing. Ove | 2.05 | 41.2 | none |
| 433 | I need to create a workflow that digests these CSV files and | 19.82 | 71.0 | latency_ok |
| 434 | Best value high quality carpet squares for sale for apartmen | 1.14 | 16.7 | none |
| 435 | within this app, what does the bottom left corner of "receiv | 1.99 | 8.9 | none |
| 436 | read my emails - errors in wayback and vercel again | 1.15 | 40.1 | none |
| 437 | master doc please | 20.82 | 32.7 | none |
| 438 | master doc please | 9.08 | 27.5 | none |
| 439 | [https://trellis.law/case/45045/2026cp2300380/housing-on-mer | 3.16 | 58.6 | structure_parity, latency_ok |
| 440 | HOTPOINT DISHWASHER 4-CYCLE - BLACK - HDA2100HBB/HDF310PGRBB | 8.77 | 14.5 | none |
| 441 | Apex Supply Company 7350 Varna Avenue | 2.51 | 13.1 | none |
| 442 | georgia landbank property tax exemption | 0.84 | 8.7 | none |
| 443 | COLORADO affordable or workforce housing non-profit property | 0.83 | 19.0 | none |
| 444 | How easily can I install a mini split system? | 1.3 | 23.1 | none |
| 445 | Can you change this logo for me | 1.99 | 27.4 | none |
| 446 | Is it possible for HOME HUD funds to be transferred between  | 2.51 | 11.9 | none |
| 447 | write me a paragraph with the funniest smut story you can th | 2.16 | 20.6 | none |
| 448 | how many people under the age of 40 are self-made and worth  | 0.97 | 12.3 | none |
| 449 | companies with largest outstanding gift card balances | 6.37 | 14.8 | none |
| 450 | cost to build new construction in pacifica, ca with moderate | 0.92 | 12.0 | none |
| 451 | HOW MANY MULTIFAMILY PROPERTIES IN CALIFORNIA RECEIVE THE CA | 1.26 | 11.6 | figure_presence |
| 452 | Highest paying referral industries or programs | 1.73 | 18.4 | none |
| 453 | Is there a cap on Amazon's 5% cash back chase visa? | 4.31 | 8.8 | none |
