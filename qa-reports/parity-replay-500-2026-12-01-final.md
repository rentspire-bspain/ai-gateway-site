# BoundView response-parity replay — 2026-12-01 (500 prompts, FINAL, seed 20261201)

- Corpus: imported Perplexity history (messages_archive, 6,071 threads)
- Sample: 500 first-prompts, replayed via gateway-chat on boundview.com origin
- **WTD pass-rate: 96.5%** (2826/2928 checks; 366 graded, 51 follow-up cold, 19 stub-original archive answers, 64 no-exchange)
- **90 rows carry failures**: structure_parity 50, latency_ok 27, citation_parity 22, brand_hygiene 3
- **Honest caveats (v423 scorer fixes landed mid-run and apply to the NEXT run, not this one):**
  1. This run scored with the pre-v423 harness. The citation_parity (22) and a large share of the structure_parity (50) fails are the two FALSE-FAIL classes fixed in v423: sources were only counted from the final SSE payload (mid-stream source events missed), and structure parity penalized answers that ADDED structure to terse prose originals.
  2. latency_ok (27) is real: TTFB > 45s on deep-research rows — the specced response-restructure (streaming steps during research) is the fix.
  3. brand_hygiene (3) is REAL and severe if confirmed: rows 114, 131, 242 — "spaincos" leaked into boundview.com answers. Owner rule: BOUNDVIEW.COM ONLY. Escalated for fix.
  4. The v423 evidence-depth checks (figure_refusal / figure_presence) did not exist for this run — the next run scores them.

|---|---|---|---|---|
| 1 | [https://housingonmerit.org/our-leadership/](https://housing | 4.62 | 40.0 | none |
| 2 | can you help me create a loan document that needs to be reco | 43.22 | 24.6 | none |
| 3 | placer.ai revenues | 1.0 | 44.3 | none |
| 4 | master doc please | 9.94 | 41.2 | none |
| 5 | how can I get my m/w/db certification for my LLC? | 0.97 | 19.4 | none |
| 6 | search my emails - when was ara baljian originally served | 19.05 | 20.5 | none |
| 7 | least expensive garage disposals for sale in the united stat | 3.64 | 15.2 | none |
| 8 | master doc please | 7.95 | 31.5 | none |
| 9 | prepare an exhaustive list of map-based geospatial items I s | 2.22 | 36.4 | none |
| 10 | Send me a list of all water rebates in Columbia, SC for affo | 2.91 | 18.0 | none |
| 11 | 18140 parthenia st | 0.82 | 11.9 | none |
| 12 | government AI companies average acquisition price in terms o | 0.56 | 13.6 | none |
| 13 | steve goon rutan | 0.88 | 16.2 | structure_parity |
| 14 | greenville, sc cdbg 2025 application | 1.16 | 14.4 | none |
| 15 | kingsmen el cajon magnolia cost psf | 0.8 | 6.8 | none |
| 16 | What is the quadratic formula? Write it with LaTeX. | 3.54 | 12.7 | structure_parity |
| 17 | I am searching for the most affordable options for the produ | 2.08 | 13.6 | none |
| 18 | master doc please | 3.82 | 30.3 | none |
| 19 | can you upload all of the attachments in this email from Col | 6.73 | 56.3 | structure_parity |
| 20 | What is the current 10-year Treasury yield? research live | 0.82 | 12.2 | structure_parity, citation_parity |
| 21 | california case law outcomes civil and criminal for a real e | 1.48 | 20.1 | none |
| 22 | help me craft a text to someone affected by a mass shooting | 2.12 | 15.8 | none |
| 23 | could you please systematically zoom in and out to gather al | 3.48 | 23.0 | structure_parity |
| 24 | Please analyze this code | 0.27 | 17.5 | none |
| 25 | I want to put a billboard up on my apartment complex in colu | 2.96 | 23.2 | none |
| 26 | does pittsburgh, pa have high property taxes for multifamiol | 0.58 | 19.9 | none |
| 27 | find the assignment document in my emails that jaymie becket | 0.94 | 35.4 | citation_parity |
| 28 | jams arbitration rules | 0.4 | 15.2 | none |
| 29 | CAN YOU GO THROUGH MY STATEMENTS, EMAILS, INVOICES, ETC. AND | 1.73 | 47.6 | none |
| 30 | See attached complaint. Also, Jay Ramsey did not file his De | 0.72 | 20.8 | none |
| 31 | can I utilize swiss bonds to purchase real estate in the uni | 0.69 | 14.1 | none |
| 32 | master doc please | 10.1 | 27.0 | none |
| 33 | master doc please | 7.64 | 76.4 | none |
| 34 | if an entity is registered as an LP, can I register the same | 2.26 | 17.2 | structure_parity |
| 35 | being a "really intimidating person" | 2.76 | 15.2 | none |
| 36 | travis spier west hollywood, ca | 1.34 | 13.2 | none |
| 37 | california penalty for not meeting fiduciary obligations and | 1.51 | 18.6 | none |
| 38 | do founders typically sell portions of ownership in each fun | 0.73 | 15.0 | none |
| 39 | PLEASE GET ME THE LATEST UPDATE ON SHELL GAS EARNINGS | 1.95 | 13.6 | structure_parity |
| 40 | belfor property restoration reviews | 0.64 | 9.2 | none |
| 41 | if I sold villages at pacifica, but before doing so I added  | 0.8 | 43.4 | citation_parity |
| 42 | Cost to build (do not include land) 1-story modular housing, | 0.48 | 75.0 | latency_ok |
| 43 | noi after debt service caleld | 2.27 | 41.4 | none |
| 44 | los angeles weather forecast | 1.31 | 50.8 | latency_ok |
| 45 | What are the top selling products on hdsupplysolutions.com? | 2.88 | 13.9 | none |
| 46 | option 5 bbri increase contract upside on rents | 1.06 | 16.0 | citation_parity |
| 47 | dining chairs that pair well with this stool from lulu and g | 0.84 | 13.3 | none |
| 48 | What is the current 10-year Treasury yield? research live | 0.95 | 12.0 | structure_parity, citation_parity |
| 49 | hud 223(f) are you allowed to add subordinate financing? | 1.75 | 14.4 | none |
| 50 | bmr condos for sale in pacifica, CA | 1.14 | 12.7 | none |
| 51 | I want to collect contact information of everyone that lives | 1.54 | 17.4 | none |
| 52 | Help me summarize the general ledger into the largest paymen | 0.67 | 13.1 | none |
| 53 | highest rated isp hermosa beach, ca | 1.32 | 13.2 | none |
| 54 | Pull me all of the deeds in my Dropbox and/or email for each | 120.68 | 43.5 | none |
| 55 | other words for phone call | 2.04 | 47.9 | none |
| 56 | master doc please | 14.94 | 50.3 | none |
| 57 | HB23-1184 colorado | 0.4 | 33.9 | none |
| 58 | examples of affordable housing projects in ohio that receive | 2.42 | 16.3 | none |
| 59 | sc code for a for profit partner to inspect a non-profits re | 2.04 | 23.4 | none |
| 60 | Code and styles added to the header will not be validated an | 1.88 | 16.6 | none |
| 61 | generate photos with fancy cursive on it and maybe like a la | 1.44 | 14.3 | none |
| 62 | does american campus communities list the lessor's exemption | 0.7 | 13.1 | none |
| 63 | I need help building a catalogue of products with images and | 0.99 | 16.3 | none |
| 64 | Help me find website, contact name, and emails for these non | 1.33 | 78.7 | latency_ok |
| 65 | master doc please | 7.31 | 30.8 | none |
| 66 | HEART San Mateo County | 1.79 | 15.6 | none |
| 67 | Does this invoice seem reasonable for the work being complet | 2.23 | 11.2 | none |
| 68 | set up automated website scraping that pulls into google she | 40.98 | 22.1 | none |
| 69 | Affordable garage sensor lasers for sale | 1.15 | 18.6 | none |
| 70 | how fast is the hvac services industry growing? | 0.65 | 7.1 | none |
| 71 | what are some unique ways to make money for apartment commun | 1.58 | 24.4 | none |
| 72 | FRONT DOOR REPLACEMENT GREENVILLE, SC | 1.27 | 13.0 | none |
| 73 | Smartcomfort by Carrier Heat Pump 1.5 Ton most best price | 1.22 | 11.4 | none |
| 74 | now what does this mean? | 0.89 | 26.3 | none |
| 75 | master doc please | 8.32 | 38.1 | none |
| 76 | master doc please | 9.74 | 31.1 | none |
| 77 | How can I make money recycling my old appliances in South Ca | 1.61 | 14.8 | none |
| 78 | what is the typical response time for a submpoena | 1.57 | 11.9 | none |
| 79 | examples of the best internal workflow custom terminals in e | 0.51 | 15.8 | none |
| 80 | what is the "p" reactive protein your liver releases when in | 0.76 | 10.3 | none |
| 81 | how does hud calculate qct areas | 2.32 | 52.3 | latency_ok |
| 82 | What is the current 10-year Treasury yield? research live | 0.87 | 7.1 | structure_parity, citation_parity |
| 83 | California examples of bad faith contract negotiation settle | 1.14 | 16.3 | none |
| 84 | Create a list of every state that offers an affordable housi | 1.01 | 21.0 | none |
| 85 | any entities associated with marcella adelson mense | 1.46 | 16.6 | none |
| 86 | Klean-up Facility Wipes 2/Pkg | 6.26 | 7.2 | none |
| 87 | what are the counties in the country with the highest income | 1.04 | 15.9 | none |
| 88 | Bemis 1500TTT 000 Elongated Closed Front Toilet Seat in Whit | 2.63 | 10.9 | none |
| 89 | master doc please | 10.26 | 22.6 | none |
| 90 | provide an exhaustive list of ACC property tax exemption str | 0.4 | 18.3 | none |
| 91 | How to create your own memecoin | 0.64 | 31.5 | none |
| 92 | find any and all info you can on matt boelter in austin, tx  | 0.52 | 14.4 | none |
| 93 | can i find the ip address of an email sent to me? what if I  | 2.3 | 42.6 | none |
| 94 | master doc please | 9.0 | 33.5 | none |
| 95 | multifamily apartment markets with the lowest delinquency ra | 0.46 | 17.5 | none |
| 96 | Has the city of columbia, sc ever provided a PILOT for real  | 2.64 | 24.1 | structure_parity |
| 97 | ARE YOU AWARE THAT I CREATED BOUNDVIEW.COM? | 0.75 | 15.0 | citation_parity |
| 98 | What are some extremely unique investment signals/thesis I c | 23.65 | 44.9 | structure_parity |
| 99 | Are you able to create the code for a web crawler? | 1.62 | 16.4 | none |
| 100 | I need some ideas for privacy on the lower half portion of m | 1.25 | 24.9 | none |
| 101 | How soon after intiial acquisition will HUD allow for a 223( | 1.56 | 9.7 | none |
| 102 | based on the rentspire/spain terminal and the ontology frame | 0.25 | 51.3 | none |
| 103 | How many section 8 voucher holders are there in america | 1.04 | 33.2 | none |
| 104 | Based on this email and the fact I have not received any pay | 0.16 | 46.4 | structure_parity |
| 105 | columbia, sc converting Genercial Commercial Land use to Rei | 2.66 | 23.1 | none |
| 106 | Vapi what does it cost for each new phone number I add? | 1.38 | 8.8 | none |
| 107 | Can you run a code on this document that organizes all of th | 1.24 | 68.4 | latency_ok |
| 108 | COMPLIANCE.RENTSPIRE.COM: PLEASE GIVE A FULL REPORT CARD ON  | 106.13 | 54.7 | none |
| 109 | FANUC / A06B-0141-B075#7008 / A06B-0141-B075#7008 most cheap | 25.16 | 12.6 | none |
| 110 | LCW INVESTMENTS LLC | 4.86 | 7.7 | none |
| 111 | What is the current 10-year Treasury yield? research live | 1.59 | 15.3 | structure_parity, citation_parity |
| 112 | is it possible to tie in a check scanner with stripe and man | 1.21 | 12.7 | none |
| 113 | suing in california for work performed with no contract prom | 1.56 | 13.9 | none |
| 114 | I WANT TO CREATE AN ORCHESTRATOR/PERPLEXITY BUSINESS MODEL U | 0.35 | 96.9 | brand_hygiene, latency_ok |
| 115 | master doc please | 8.44 | 22.6 | none |
| 116 | my ex business partner stole $3M from me as part of a constr | 2.84 | 14.0 | structure_parity |
| 117 | hcd mhp funds - requesting $175k per unit can I request $80M | 0.94 | 50.1 | latency_ok |
| 118 | based on this document what fees was this person charged upo | 3.28 | 13.9 | structure_parity |
| 119 | Can you put a summary together of 42 + 5000 and Jemal with a | 0.85 | 47.6 | none |
| 120 | My ex-business partner has stolen over $1,000,000 from a rea | 0.21 | 40.4 | none |
| 121 | catchy slogans to show my apartment community accepts and we | 0.75 | 12.3 | none |
| 122 | master doc please | 12.27 | 75.0 | none |
| 123 | AB 1763 define 100% affordable housing development | 1.41 | 12.4 | none |
| 124 | Behavioral Health Subsidy | 1.9 | 10.4 | none |
| 125 | tatiana white houston, tx | 3.07 | 10.6 | structure_parity |
| 126 | california nonprofit board member legal liability | 2.09 | 11.8 | none |
| 127 | Tomik Sarkissian in burbank, ca | 2.52 | 8.6 | none |
| 128 | How does the USVI EDC program work? | 1.09 | 15.2 | none |
| 129 | cincinnati ahlf funding budgetary constraints | 1.52 | 11.0 | none |
| 130 | Can you find any records of any of these people working with | 2.85 | 17.8 | none |
| 131 | can you search my emails for all of the wire confirmations,  | 0.48 | 44.9 | brand_hygiene |
| 132 | find the following documents in either my gmail and/or dropb | 3.26 | 41.8 | none |
| 133 | can you figure out why perplexity is being so slow right now | 2.24 | 11.1 | none |
| 134 | can you review each of these documents and see if there are  | 0.36 | 21.1 | none |
| 135 | examples of master lease subsidy agreements in greenville, s | 2.66 | 18.2 | none |
| 136 | 18140 parthenia st completion date | 4.5 | 9.8 | none |
| 137 | find information about jaymie beckett | 0.85 | 8.8 | none |
| 138 | strongest currencies in the world | 1.25 | 19.8 | none |
| 139 | Cheapest place to buy https://hdsupplysolutions.com/p/niagar | 1.29 | 13.2 | citation_parity |
| 140 | examples of affordable housing properties in Des Moines or I | 2.75 | 18.4 | none |
| 141 | daniel mense lawsuit | 0.66 | 12.0 | none |
| 142 | temporary shoring of a 3-story staircase at an apartment bui | 1.12 | 61.5 | latency_ok |
| 143 | Impact Investor Mezzanine funding | 0.66 | 13.2 | none |
| 144 | the slo owner john | 1.97 | 13.2 | none |
| 145 | how easy is it to set-up starlink for multiple users? | 1.29 | 9.1 | none |
| 146 | Show me the most affordable 13 gallon black lines in rolls b | 1.32 | 11.8 | none |
| 147 | How much copper is in a typical 2.5 ton ac unit | 1.04 | 6.0 | none |
| 148 | INEXPENSIVE REFRIGERATORS FOR SALE IN COLUMBIA, SC | 3.44 | 14.2 | none |
| 149 | average electricity bills for a family of 3 in columbia, sc | 1.71 | 11.0 | structure_parity |
| 150 | Is $675 per square foot considered to be expensive for build | 0.5 | 55.6 | latency_ok |
| 151 | highest rated red light therapy mask | 0.89 | 8.6 | none |
| 152 | How to vacuum sand out of the filter for a pool | 1.8 | 37.9 | none |
| 153 | I need help analyzing this document for accuracy on invoicin | 0.21 | 12.9 | none |
| 154 | cdbg greenville, sc application | 2.54 | 11.1 | none |
| 155 | can you search my emails to find the TGHA incentive submissi | 0.76 | 37.3 | none |
| 156 | master doc please | 1.46 | 30.2 | none |
| 157 | In south carolina, are you allowed to bill back residents of | 1.96 | 14.6 | none |
| 158 | can you pull up any information on any sessions we've worked | 35.23 | 14.8 | none |
| 159 | How can I calculate my business license cost for my apartmen | 1.53 | 46.6 | latency_ok |
| 160 | i need the full address for the largest apartment community  | 2.49 | 18.8 | none |
| 161 | Most advanced apartment resident fraud and screening detecti | 0.74 | 47.9 | none |
| 162 | master doc please | 7.05 | 45.2 | none |
| 163 | Pull every list from G2's 2026 Best Software Awards and turn | 100.55 | 51.5 | none |
| 164 | what is 10 business days from the day before thanksgiving? | 6.02 | 14.3 | none |
| 165 | master doc please | 8.57 | 18.3 | none |
| 166 | Can you create a website for an apartment complex? | 1.14 | 35.2 | none |
| 167 | Show me the cheapest cordless 2" 59x48 blinds for sale onlin | 5.39 | 62.8 | citation_parity, latency_ok |
| 168 | greenville, sc large apartment community sales | 2.16 | 13.8 | none |
| 169 | Best appliance moving companies in Columbia, SC | 1.79 | 14.2 | none |
| 170 | texas pfc structure | 1.06 | 11.0 | none |
| 171 | master doc please | 6.67 | 19.4 | none |
| 172 | how fast does sugar make you fat | 0.88 | 37.6 | none |
| 173 | tyler triss los altos hills, ca | 1.97 | 8.9 | none |
| 174 | What is the current 10-year Treasury yield? research live | 1.77 | 8.0 | citation_parity |
| 175 | What is the current 10-year Treasury yield? research live | 0.93 | 8.7 | structure_parity, citation_parity |
| 176 | master doc please | 9.31 | 20.2 | none |
| 177 | I created the company [www.ahwave.com](https://www.ahwave.co | 0.44 | 50.2 | latency_ok |
| 178 | are there pills to take to make me tanner? | 1.15 | 10.1 | none |
| 179 | Pick up the Terminal layout-fidelity work from the handoff:  | 43.12 | 45.6 | none |
| 180 | Can I legally charge an inconvenience fee? | 1.37 | 14.6 | none |
| 181 | synthesize this RFP and tell me everything I need to submit  | 0.55 | 56.8 | latency_ok |
| 182 | master doc and deliverable.xlsx please | 9.51 | 54.2 | none |
| 183 | How profitable was quibids | 1.54 | 12.3 | none |
| 184 | can you find the spreadsheet or data or place I was saving d | 1.14 | 41.8 | none |
| 185 | Chris E hermosa beach speaker scam | 1.15 | 11.6 | citation_parity |
| 186 | master doc please | 8.6 | 29.8 | none |
| 187 | I need help with this code:  function importCSVFromEmail() { | 1.83 | 71.9 | latency_ok |
| 188 | spotify #1 artist in the world 2025 | 4.56 | 10.3 | none |
| 189 | master doc please | 7.81 | 26.3 | none |
| 190 | For the Smarty addresses (i think you said there's like 3m+  | 1.33 | 16.2 | none |
| 191 | How much is the total of the one-time startup fees | 4.98 | 31.2 | none |
| 192 | I need to create a template for a website for the attached c | 2.99 | 21.2 | structure_parity |
| 193 | 40-45 Gallon Black Trash Bags 40x46 1 Mil 100/Bags least exp | 2.64 | 64.0 | latency_ok |
| 194 | Who are the most affordable trip hazard contractors in Colum | 2.7 | 16.1 | structure_parity |
| 195 | CAN U FIX THESE THINGS. | 3.46 | 9.9 | structure_parity |
| 196 | ara eric baljian | 2.93 | 7.9 | structure_parity |
| 197 | master doc please | 8.32 | 28.9 | none |
| 198 | are you aware that I created boundview.com? can you tell me  | 0.63 | 39.7 | citation_parity |
| 199 | is there a time cut off to create Ohio LLCs and receive EINs | 1.14 | 15.8 | none |
| 200 | master doc please | 6.81 | 17.0 | none |
| 201 | how do private equity firms avoid litigation fallout when th | 0.92 | 24.6 | none |
| 202 | on canonintel.com remove all mentions of sample/test work co | 5.35 | 9.3 | structure_parity |
| 203 | costs to build/manage a water tank for a large apartment bui | 1.33 | 17.1 | none |
| 204 | master doc please | 14.21 | 26.7 | none |
| 205 | best SBA loan for owner-user office building in terms of pro | 1.27 | 16.3 | none |
| 206 | master doc please | 12.48 | 30.9 | none |
| 207 | Take each of the tables in this PDF and create a singular ta | 0.24 | 50.1 | latency_ok |
| 208 | low and wide room divider | 1.35 | 13.3 | none |
| 209 | master doc please | 8.37 | 25.9 | none |
| 210 | Find me affordable alternatives to: PROFLO® Two Handle Kitch | 2.24 | 19.0 | none |
| 211 | Create a contact list of all the directors/decision makers f | 2.6 | 50.2 | none |
| 212 | Take the current grants, soft debt, and RFP requirements you | 3.01 | 98.0 | latency_ok |
| 213 | Please change this code to make all of the borders #e3e3e3 | 0.27 | 12.0 | none |
| 214 | master doc please | 10.34 | 30.2 | none |
| 215 | to receive the affordable housing underwriting from a HUD 22 | 1.07 | 58.2 | latency_ok |
| 216 | can you list all sessions that have been active recently but | 1.69 | 16.9 | none |
| 217 | bill.com import recurring invoices | 0.78 | 10.2 | none |
| 218 | best phone number for 100 E Ave G 8 | 3.06 | 7.8 | structure_parity |
| 219 | what are the general construction costs for ADU construction | 1.23 | 12.1 | none |
| 220 | what is needed to place an emergency order on assets for som | 0.53 | 14.3 | none |
| 221 | Satin chrome deadbolts most affordable with masterkey option | 1.25 | 19.6 | none |
| 222 | what does the Author of a PDF mean? | 1.23 | 11.7 | none |
| 223 | BR250 cheapest place to buy | 6.64 | 11.6 | structure_parity |
| 224 | affordable housing government contracts available | 1.73 | 14.4 | none |
| 225 | esusu series b funding date | 2.83 | 9.2 | none |
| 226 | Promissory Estoppel in California examples where there were  | 1.45 | 16.4 | none |
| 227 | master doc please | 5.81 | 42.5 | none |
| 228 | master doc and deliverable.xlsx please | 8.97 | 54.1 | none |
| 229 | master doc please | 11.49 | 36.1 | none |
| 230 | master doc please | 9.92 | 31.8 | none |
| 231 | affordable refurbished appliances in south carolina | 1.04 | 15.8 | none |
| 232 | 32W G10Q Fluorescent Light Bulb with 4-Pin Base most afforda | 1.44 | 13.9 | none |
| 233 | cal poly undergrad enrollment over time | 0.98 | 11.8 | none |
| 234 | Fannie Mae’s historical P/E ratio | 1.35 | 11.0 | none |
| 235 | steven taylor daniel mense | 2.49 | 10.0 | none |
| 236 | current municipal tax exempt bond rates | 2.49 | 9.3 | structure_parity |
| 237 | average report costs of building ADUs in the bay area califo | 0.91 | 14.1 | none |
| 238 | Are millage rates for apartment buildings in Nebraska genera | 1.8 | 11.2 | none |
| 239 | air mover carpet blower rental prices in or near columbia, s | 24.16 | 14.0 | none |
| 240 | synthetic ground lease 30yr on a property I own - how can i  | 0.78 | 25.3 | none |
| 241 | [https://www.honestkey.com/](https://www.honestkey.com/) - w | 0.98 | 19.4 | none |
| 242 | What did people say about it? | 2.45 | 10.1 | brand_hygiene |
| 243 | Cost of a new bathtub affordable | 1.25 | 10.7 | none |
| 244 | college exemption lessor exemption potential options where b | 1.18 | 19.4 | none |
| 245 | master doc please | 13.12 | 20.6 | none |
| 246 | daniel mense lawsuit | 1.26 | 11.3 | none |
| 247 | California cases of non-profits that have been sued in contr | 1.43 | 13.9 | none |
| 248 | i need the email contacts at pep housing here: https://pepho | 1.59 | 34.7 | none |
| 249 | hellodata.ai revenues | 1.83 | 8.7 | none |
| 250 | master doc please | 10.52 | 32.2 | none |
| 251 | what are extremely nuanced alternative signals I can use to  | 0.75 | 42.7 | none |
| 252 | Greenville, sc hurricane helene state of emergency | 2.23 | 9.7 | structure_parity |
| 253 | What is the capital of France and its population in 2025? | 3.1 | 8.7 | citation_parity |
| 254 | Can you send me a list of the jurisdictions that have RECENT | 14.73 | 16.3 | structure_parity |
| 255 | Is there a cap on Amazon's 5% cash back chase visa? | 4.34 | 9.1 | structure_parity |
| 256 | master doc please | 17.94 | 28.9 | none |
| 257 | How many housing choice vouchers are there in the united sta | 2.11 | 12.7 | none |
| 258 | how mch does at&t fiber cost for a multifaimly property | 1.14 | 12.8 | none |
| 259 | help me create an active SAM.gov registration with Unique En | 2.12 | 17.2 | none |
| 260 | best value black refrigerator columbia, sc | 8.27 | 13.3 | none |
| 261 | what info do i need to create an EIN\ | 1.05 | 14.2 | none |
| 262 | any record of aztec village near sdsu ever selling recently? | 1.02 | 10.0 | none |
| 263 | trump pausing federal funding | 1.32 | 8.4 | none |
| 264 | best unlimited cash back cards | 2.48 | 16.9 | none |
| 265 | Write a google app script that searches for both of these to | 1.89 | 81.4 | structure_parity, latency_ok |
| 266 | What is the easiest way to install outdoor poles and industr | 1.15 | 26.5 | none |
| 267 | are billboards allowed on skyline boulevard in pacifica, ca? | 2.71 | 13.2 | none |
| 268 | does this chair pair with a blue and white striped bar stool | 2.97 | 12.6 | none |
| 269 | Is Bob Faith involved in any capacity in Intellinet? | 3.92 | 11.3 | structure_parity |
| 270 | master doc please | 6.48 | 27.5 | none |
| 271 | master doc please | 7.05 | 23.0 | none |
| 272 | master doc please | 8.99 | 28.2 | none |
| 273 | dallas county, iowa | 0.82 | 12.8 | none |
| 274 | pat luke blvd capital | 1.04 | 11.7 | none |
| 275 | instances of workforce housing properties receiving property | 1.82 | 21.1 | none |
| 276 | can a housing authority convert tenant based vouchers to pro | 1.85 | 12.0 | none |
| 277 | are there any startups focusing on the gig economy that are  | 10.72 | 19.2 | structure_parity |
| 278 | will adding a window to an already constructed building's fr | 1.36 | 16.9 | none |
| 279 | Sections 1282.6, 1283, and 1283.05 of the California Code of | 1.81 | 13.0 | none |
| 280 | lexco resident subsidies in Lexington County, SC? | 2.3 | 14.1 | none |
| 281 | Can you help me design this space in the style of Clint Nich | 0.1 | 17.7 | none |
| 282 | best value compostable can liners large for sale near columb | 0.93 | 30.3 | none |
| 283 | search my emails for my discussions w/ ray jones at parker p | 0.99 | 35.5 | none |
| 284 | spotify current top songs | 2.7 | 15.8 | none |
| 285 | master doc please | 10.35 | 30.5 | none |
| 286 | 468 westmont drive san luis obispo development stats\ | 1.18 | 13.7 | none |
| 287 | when a HUD223(f) is underwritten for HUD with market-rate un | 1.33 | 17.9 | none |
| 288 | inflation and rent increases | 2.26 | 16.9 | none |
| 289 | I want to obtain a permit for land in a ROW w/ CalTrans next | 0.06 | 14.5 | none |
| 290 | Find me cheaper alternatives with the same specs for this pr | 2.27 | 17.5 | structure_parity |
| 291 | what executive orders did trump sign on day 1 | 4.07 | 26.2 | none |
| 292 | CAN YOU DO A USPTO CHECK ON ALL OF MY DOMAINS THAT I'VE REGI | 0.93 | 14.5 | none |
| 293 | Cheapest place to buy https://leviton.com/products/88101 | 1.96 | 7.9 | none |
| 294 | fullstack modular | 1.12 | 12.9 | none |
| 295 | CAN YOU FOCUS ON GATHERING THE ENTIRE UNIVERSE OF DIGITAL MA | 55.3 | 73.7 | none |
| 296 | master doc please | 9.28 | 37.8 | none |
| 297 | exhaustive list of competitors to cash app, venmo, paypal, e | 1.74 | 40.4 | none |
| 298 | 11174 Fleetwood St.
Sun Valley, CA 91352 | 0.91 | 11.7 | none |
| 299 | Are there sales tax exemptions for nonprofits in south carol | 1.65 | 13.2 | none |
| 300 | is there a minimum percentage of ownership of an llc someone | 1.72 | 16.6 | none |
| 301 | amazon influencer program | 0.92 | 10.0 | none |
| 302 | master doc please | 11.04 | 24.9 | none |
| 303 | hud regulatory floodway exemptions | 0.66 | 16.6 | none |
| 304 | Alabama Workforce Housing Tax Credit what are the AMIs neede | 2.16 | 18.0 | none |
| 305 | Most valuable and best energy savings measures in California | 2.28 | 39.6 | none |
| 306 | are you able to go on apartments.com (or similar public site | 7.11 | 23.6 | structure_parity |
| 307 | can you take all of the images that appear to be images and/ | 0.47 | 52.9 | latency_ok |
| 308 | is there anything i can do to enforce william to pay the HFA | 1.23 | 21.4 | none |
| 309 | how can I hook my dropbox up to comet | 1.06 | 37.5 | none |
| 310 | summarize this: chrome-extension://efaidnbmnnnibpcajpcglclef | 2.88 | 19.0 | structure_parity |
| 311 | Can you put all of this information into a table? Can you al | 0.13 | 13.6 | none |
| 312 | FOR THE SPAIN DAILY INTELLIGENCE BRIEF, CAN YOU PLEASE WIDEN | 106.16 | 57.5 | none |
| 313 | Go to the first email in this chain and click the button tha | 5.52 | 34.0 | structure_parity |
| 314 | can you search for the settlement agreement between me and H | 0.7 | 38.5 | none |
| 315 | within this app, what does the bottom left corner of "receiv | 2.87 | 11.7 | structure_parity |
| 316 | Can you change this logo for me | 1.9 | 39.0 | structure_parity |
| 317 | Is it legal to paint an advertisement on the side of your ap | 3.25 | 21.2 | structure_parity |
| 318 | Columbia, SC Emergency Houisng | 2.21 | 17.6 | none |
| 319 | hard money loans | 1.24 | 19.2 | none |
| 320 | master doc please | 7.44 | 30.9 | none |
| 321 | haven ground lease reported bridge product rates 1st lien cu | 0.39 | 11.2 | none |
| 322 | HOW CAN I BEST POSITION MYSELF FOR ONGOING CLIMATE CRISES, W | 184.15 | 33.0 | none |
| 323 | how can i create my own local perplexity orchestrator/comput | 1.3 | 69.6 | latency_ok |
| 324 | master doc please | 15.78 | 28.2 | none |
| 325 | is Dine Brands Global Inc undervalued today | 2.0 | 11.6 | none |
| 326 | master doc please | 11.91 | 34.8 | none |
| 327 | if nef was negligent in not reviewing the documentation for  | 0.82 | 17.7 | none |
| 328 | master doc please | 10.22 | 29.6 | none |
| 329 | Read docs/ontology/HANDOFF_2026-10-19.md in rentspire-bspain | 18.98 | 85.1 | none |
| 330 | what are the best use cases of ethical hacking i can utilize | 1.56 | 27.5 | none |
| 331 | Deployment confirmed
The round-2 cold-load-race fix (PR #987 | 16.79 | 53.0 | none |
| 332 | master doc please | 8.87 | 22.1 | none |
| 333 | far buiding meaning | 1.75 | 24.7 | none |
| 334 | What is the current 10-year Treasury yield? research live | 1.25 | 7.7 | structure_parity, citation_parity |
| 335 | housing authorities that currently offer the most project ba | 0.7 | 13.7 | none |
| 336 | SP-WB21X22134 most afforable options | 2.54 | 51.0 | citation_parity, latency_ok |
| 337 | what is the unit mix of this property https://www.apartments | 2.43 | 12.2 | none |
| 338 | how can I dramatically reduce my electricity costs at my aff | 1.4 | 13.9 | none |
| 339 | read my emails - errors in wayback and vercel again | 1.63 | 25.0 | none |
| 340 | knock.io revenues | 2.34 | 9.5 | structure_parity |
| 341 | Based on the OAs that were executed on behalf of HFA by Will | 0.36 | 16.7 | none |
| 342 | Have any of these cities in Michigan ever given PILOT agreem | 2.08 | 17.6 | none |
| 343 | FOR PEOPLE WITH LARGE ACCOUNT BALANCES IN OFFSHORE BANKS AND | 1.27 | 22.4 | citation_parity |
| 344 | steven taylor fraud case | 0.2 | 15.7 | none |
| 345 | What are the best ways to fire prevent your home? | 0.73 | 17.0 | none |
| 346 | air mover sku or manufacturer or retailer part number 108236 | 1.59 | 14.2 | none |
| 347 | 10 year treasury yield | 3.82 | 8.6 | structure_parity |
| 348 | workforce housing tax credit | 0.77 | 11.5 | none |
| 349 | has TGHA awarded any pbv contracts recently | 1.02 | 10.8 | none |
| 350 | Sulfuric Acid Drain Opener: Contains 90-96% sulfuric acid, 3 | 1.55 | 49.7 | latency_ok |
| 351 | affordable condominiums hud columbia, sc | 0.8 | 14.2 | none |
| 352 | different types of fees as a general partner in real estate, | 3.01 | 17.1 | none |
| 353 | Accounting - can we create a dedicated receivables and payab | 1.44 | 37.2 | none |
| 354 | california process server what if someone lies about saying  | 1.21 | 12.1 | none |
| 355 | I need to write some copy for a website that provides online | 2.02 | 10.9 | none |
| 356 | List of all employees and their contact info at the Greenwoo | 2.08 | 14.0 | none |
| 357 | Find me options for this but cheaper, same specs: https://ww | 3.61 | 72.3 | structure_parity, latency_ok |
| 358 | Value Pack Black Flapper, Package Of 12 | 3.68 | 9.9 | none |
| 359 | inflated general contractor pricing california illegality fr | 1.11 | 18.1 | none |
| 360 | words that go well with LISI | 2.32 | 20.0 | none |
| 361 | Are there any renter's insurance policies that will cover a  | 2.05 | 13.5 | none |
| 362 | if I sue a contractor and their insurance only covers $25k,  | 2.51 | 12.4 | none |
| 363 | master doc please | 10.85 | 26.9 | none |
| 364 | Cheapest stainless steel or black 4.8 Cu. Ft. Freestanding E | 1.37 | 13.7 | citation_parity |
| 365 | has fedex used the word "labor" in any earnings calls in 202 | 1.89 | 10.1 | none |
| 366 | My litigator sent this to Daniel Mense, whom I am suing. Ove | 2.31 | 41.3 | none |
| 367 | Best prices for N95 respirators bulk | 0.9 | 13.0 | none |
| 368 | California possible to get paid with no signed contract with | 1.8 | 16.9 | none |
| 369 | Can you help me analyze the attachments? | 2.07 | 13.2 | none |
| 370 | I need to put together a detailed renovation budget for Wood | 1.15 | 24.0 | none |
| 371 | What is the current 10-year Treasury yield? research live | 1.35 | 7.6 | structure_parity, citation_parity |
| 372 | has sphy ever defaulted on dividends | 1.94 | 26.4 | none |
| 373 | section 1602 funds for TCAP in affordable housing deals. Can | 0.91 | 51.4 | none |
| 374 | what percentage of alcoholics get sober and stay sober | 5.83 | 14.3 | structure_parity |
| 375 | I want to purchase all of the apartment numbers and addresse | 15.79 | 14.4 | none |
| 376 | I want to buy the number 8675309 | 2.68 | 12.7 | none |
| 377 | In reference to Mike's email, can you prepare a letter ready | 4.95 | 32.6 | structure_parity |
| 378 | R-454B refrigerant for sale | 2.18 | 9.3 | none |
| 379 | EXCEL SEE PREVIOUS VERSIONS OF A DOCUMENT | 1.17 | 19.5 | none |
| 380 | find me their addresses: https://pephousing.org/about/board- | 2.27 | 13.6 | none |
| 381 | eastpark apartments madison, wi | 1.44 | 9.9 | none |
| 382 | Christine Chaaban Encino | 0.95 | 8.2 | none |
| 383 | Can you dumb this down for me? chrome-extension://efaidnbmnn | 2.69 | 14.3 | none |
| 384 | IS IT POSSIBLE TO CONTACT ENRICH ENTIRE UNIVERSITY STUDENT B | 0.86 | 29.1 | none |
| 385 | other name for phone | 0.86 | 9.3 | none |
| 386 | how many streams does bad bunny have versus taylor swift | 2.83 | 10.3 | none |
| 387 | cost for tuck under adu bay area 400 sqft in 2023 | 0.79 | 13.2 | none |
| 388 | master doc please | 8.87 | 29.1 | none |
| 389 | addresses that vicki mense is associated with | 1.44 | 11.8 | none |
| 390 | are there legal routes to get a resident to assign their sec | 0.45 | 20.4 | none |
| 391 | Summarize this document | 5.52 | 9.9 | none |
| 392 | master doc please | 9.68 | 30.9 | none |
| 393 | cheapest way to reline pipes apartment community. I've heard | 1.69 | 24.4 | none |
| 394 | CONSULTING GROUP STATING IN CALIFORNIA THAT THEIR RETAINERS  | 1.05 | 18.6 | citation_parity |
| 395 | can i automate my stock trades to match the best performing  | 1.54 | 16.2 | none |
| 396 | I need help coming with creative ways to get out of these co | 0.88 | 23.4 | none |
| 397 | columbia, sc population growth 2025 | 4.68 | 11.5 | none |
| 398 | what is a 4% interest rate per month compounded annually | 1.39 | 56.2 | none |
| 399 | How can I find all of the vendors that are currently set-up  | 27.04 | 15.7 | none |
| 400 | In California, my real estate partner has stolen approximate | 1.15 | 48.1 | none |
| 401 | find emails with patrice meepos talking about my will with a | 1.1 | 28.5 | none |
| 402 | industries similar to geofencing that are growing as fast as | 1.3 | 24.0 | none |
| 403 | does spoofcard app hide IP address | 2.62 | 14.6 | structure_parity |
| 404 | Digital Capacitor Tester best value under $50 | 2.79 | 16.9 | none |
| 405 | california welfare exemption what happens if you do not coll | 0.16 | 23.0 | none |
| 406 | how much %-age does venture capital take | 2.04 | 11.6 | none |
| 407 | master doc please | 8.59 | 24.8 | none |
| 408 | how would a synthetic ground lease payment be treated for ta | 1.33 | 13.5 | none |
| 409 | words that illiterate with occupy | 2.9 | 18.5 | none |
| 410 | HOME ARP funding developer fee | 0.84 | 25.3 | none |
| 411 | workforce housing loan products that allow for cash out refi | 0.64 | 49.0 | latency_ok |
| 412 | master doc please | 13.57 | 29.4 | none |
| 413 | master doc please | 8.71 | 19.9 | none |
| 414 | how wide on each side of skyline blvd in pacifica is the cal | 1.88 | 17.4 | none |
| 415 | least expensive options for commercial parking lot lighting  | 1.27 | 16.6 | citation_parity |
| 416 | highest price per unit sales for multifamily housing in san  | 1.23 | 52.5 | latency_ok |
| 417 | county for each of these zip codes | 0.63 | 10.8 | none |
| 418 | I want to gain control of the land that I have created a per | 0.76 | 77.2 | latency_ok |
| 419 | Availability of funding for displaced residents in Columbia, | 2.71 | 25.5 | none |
| 420 | based on this amended complaint, can you craft my responses? | 5.32 | 33.3 | structure_parity |
| 421 | i need a list of the largest affordable housing apartment co | 3.45 | 25.8 | none |
| 422 | cheapest places to buy W10196405RW Whirlpool Range Drip Pan  | 5.9 | 14.9 | none |
| 423 | desperate help for an affordable housing project in columbia | 0.75 | 13.0 | none |
| 424 | light colored wood stained with water and dog pee need to cl | 1.66 | 11.5 | none |
| 425 | are spoof numbers traceable | 2.53 | 9.1 | none |
| 426 | least expensive fiberglass bathtubs for sale in columbia, sc | 2.27 | 13.2 | none |
| 427 | is hud currently requiring upfront reserves for 223(f) refin | 2.74 | 12.3 | structure_parity |
| 428 | words that have similar hard consanants like yukon or kodak | 1.08 | 13.5 | none |
| 429 | what is my jams case info? | 1.0 | 9.6 | none |
| 430 | can you find where this screenshot is located on the interne | 5.7 | 9.7 | structure_parity |
| 431 | Apex Supply Company 7350 Varna Avenue | 1.48 | 8.4 | none |
| 432 | put a table together of the attached | 0.29 | 19.0 | none |
| 433 | bozeman, mt non-profit ownership property tax exemption mult | 0.93 | 12.4 | none |
| 434 | jimmy john founder | 1.02 | 8.8 | none |
| 435 | I want to arbitrage tennis sports betting by betting on both | 1.38 | 21.4 | none |
| 436 | form an ohio llc | 0.68 | 28.8 | none |
