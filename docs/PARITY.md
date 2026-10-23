# PARITY: rajatsir.com original vs the new build

Built from the rendered mirror (`legacy-mirror/rajatsir.com/public-render`, 144 files) and `mirror-log.txt`, **before any code was written**. Status key: **kept**, **improved**, **new** (did not exist, added for a stated reason), **dropped** (with reason), **not reproducible** (with reason).

## 0. Finding that shapes everything
The live site is two generations of pages served side by side:
- **Generation A, the brochure** (root `index`, `about-rajatsir.php`): "Student Success Workshop by Rajat Sir", WhatsApp 852 773 6611, font Rajdhani/Rubik, Bootstrap + Font Awesome + AOS + Lenis + Owl from CDNs.
- **Generation B, the older "What Investors Want" template** (`Achieve_Rs_1_Crore_First.php`, `about/`, `services/`, `contact/`, `blog/`, `testimonials/`, `service-details/`): WhatsApp 852 778 4666, jQuery/Bootstrap/Owl theme. `blog`, `testimonials` and `service-details` still hold **only template placeholder text** (lorem ipsum, game-console list, invented names such as "Lords Evans", "Max Anderson CEO Switch Color Ltd", 2020/2021 dates). They are not the owner's content.

## 1. URLs
| # | Original URL | What it is | New handling | Status |
|---|---|---|---|---|
| U1 | `/` | Brochure home | `/` pre-rendered page | kept |
| U2 | `/index`, `/index.php`, `/index.html` (404 in crawl, linked as `index`) | Aliases of home | 301 to `/` | kept (301) |
| U3 | `/about-rajatsir.php` | Brochure About | 301 to `/about` (merged page) | kept (301) |
| U4 | `/about` | Gen-B About (Rajat, Pallavi Agarwal, 3 team members) | `/about` (merged with U3 into one About page) | improved |
| U5 | `/Achieve_Rs_1_Crore_First.php` | Gen-B home, "What Investors Want" landing | new real page `/what-investors-want`; old path (with and without `.php`) 301 | kept (301) |
| U6 | `/services` | "What Investors Want, 30+30+30 day mentorship" six services | `/services` | kept |
| U7 | `/service-details` | Placeholder lorem ipsum template | 301 to `/services` | dropped (placeholder, not owner content) |
| U8 | `/blog` | Placeholder template posts | 301 to `/` | dropped (placeholder) |
| U9 | `/testimonials` | Placeholder template quotes | 301 to `/` | dropped (placeholder) |
| U10 | `/contact` | "Enroll Now": WhatsApp, payment info, QR | `/contact` (enrol + payment info + form) | kept, improved |
| U11 | `/mailer` (form POST target, PHP) | Server mail script | replaced by `POST /api/enquiry`; `/mailer` 301 to `/contact` | improved |
| U12 | `/captcha.php` | Image captcha | dropped, replaced by Turnstile | dropped (reason: PM rule, reCAPTCHA/captcha out) |
| U13 | `/appointment` | **Does not exist in the original.** Named in the PM brief | new page with an appointment-request form | new |
| U14 | `/thank-you` | **Does not exist in the original.** Named in the PM brief | new page shown after a successful submit | new |
| U15 | `/privacy` | none | new DPDP privacy notice | new |
| U16 | 404 page | server default | branded 404 | new |
| U17 | `/whatsapp-icon.png`, `/img/*`, `/assets/img/*`, `/css/*`, `/js/*` asset paths | assets | not served at old paths (pages are rebuilt; no external site hot-links them that was found) | dropped (reason: hashed assets) |
| U18 | `/rajatsir-new/assets/img/favicon.png` (referenced as favicon on Gen-A) | favicon | new icon set in manifest and head | improved |
| U19 | `blog-details.html`, `blog-grid.html`, `services-1.html`, `contact.html`, `index.html` etc. (404 in the crawl) | dead links inside Gen-B template | not reproduced | not reproducible (404 on the original) |

## 2. Sections, text and behaviours: Gen-A home (`/`)
| # | Item | Original | New | Status |
|---|---|---|---|---|
| H1 | Header | Logo `rajatsir.png`, nav "About Us", button "WHATSAPP : 852 773 6611" (wa.me link, phone=8527736611) | Sticky header, logo, nav (Home, About, What Investors Want, Contact), WhatsApp button | improved |
| H2 | Hidden nav items | "Achieve Rs 1 Crore, First" link commented out | footer link to `/what-investors-want` (owner decision recorded in DECISIONS) | improved |
| H3 | Hero h1 | "Student Success Workshop by Rajat Sir" | same | kept |
| H4 | Hero 3 icon points | Getting Funding / Generating Revenue / Getting Job (`funds-raising.png`, `revenue-generating.png`, `getting-job.png`) | same three, SVG-free optimised images | kept |
| H5 | Hero CTA | "Enquire Now" to WhatsApp | same (plain wa.me link) | kept |
| H6 | Hero image | `banner6.png` (2000x1317 PNG, 2.9 MB) | AVIF/WebP, sized, preloaded | improved |
| H7 | Commented hero text | "Achive Rs 1 Crore / College Startup Revenue Generation Accelerator" and paragraph, all commented out | not shown (hidden in original) | dropped (hidden) |
| H8 | About block images | hot-linked `chiper-react.vercel.app/.../about-1.jpg` (a third-party demo host), `global-connection.svg`, `about-bottom-col.png`, `award.svg` | third-party hot-link dropped; own images used; award badge kept | improved (removed external dependency) |
| H9 | Counter | "150 + Seminars" | same | kept |
| H10 | About heading | "COLLEGE STUDENT SUCCESS WORKSHOP / How Successfully Generate Funds and Get the Best Job" | same | kept |
| H11 | Two outcome cards | "How to Generate ₹1 Crore in Revenue: Without Risk" and "How to Raise ₹1 Crore in Funding: Without Investors" (`revenue-growth.png`, `invest.png`), Enquire Now | same | kept |
| H12 | Workshop block | "LEARN FROM THE MASTER" (commented h5), "4-Hour in-campus Workshop", "4-Hour in-campus practical Workshop for all your Students on", cards "Raise ₹1 Crore in Funding" / "Generate ₹1 Crore in Revenue" | same text (h5 label shown as eyebrow) | kept |
| H13 | Format and structure | "Workshop Format & Structure", "4 Hours - On Campus Program", "Covers:" two bullets ("How to Raise ₹1 Crore in Investment: Without Funding", "How to Generate ₹1 Crore in Revenue: Without Risk") | same | kept |
| H14 | Follow-up | "Weekly Online Follow-Up Sessions & Handholding": "Program 1: ... Raise ..." and "Program 1: ... Generate ..." | same wording (the duplicate "Program 1" is the original's; kept verbatim, see DECISIONS) | kept |
| H15 | 1:1 mentorship | "1:1 Mentorship": two "Individual Mentorship to ..." lines | same | kept |
| H16 | Who should attend | "All Students should attend (any stream / tech / non tech)", "Every Student who wants to become successful in life" | same | kept |
| H17 | Walk away with | "Will be able to Raise ₹1 Crore in Funding: Without Investors", "(o)Will be able to Generate ₹1 Crore in Revenue: Without Risk" (stray "o") | same, stray "o" removed | improved |
| H18 | Collage images | `collage1..6.jpg` (0.4-0.7 MB each) | AVIF/WebP, lazy, with alt text and dimensions | improved |
| H19 | About Rajat Sir | "Rajat Rajkamal Agarwal - The Expert in Raising Funds Without Investor & Revenue Generation Frameworks that works in real life." + silver-hair paragraph + "He doesn't give 'Gyan' - He delivers 'Result'" + "25+ years ... Airtel, Tata, and Ola ..." + "Know More" to about page; image `about1.png` | same, Know More to `/about` | kept |
| H20 | Contact section | "GET IN TOUCH", "Elevate your College with Success Stories", "Don't live with pain, elevate your college with success stories. To know how, WhatsApp today at +91-8527736611" | same | kept |
| H21 | Contact form fields | name, email, phone, institute ("Your Institute Name"), radio type Faculty-Staff / Student, message ("Leave a comment here"), image captcha (input + `captcha.php`), reCAPTCHA div (commented), Submit; POST to `mailer`; `validateCaptcha()` commented | same fields (name, email, phone, institute, type, message), client + server validation, Turnstile, honeypot, consent checkbox, posts to `/api/enquiry` | improved |
| H22 | Floating "Enquiry Now" tab | Opens a second form: name, email, phone, "Type of Business", location, comment; **form has no action, nothing is sent** | not reproduced as a dead form; the tab becomes a link to the real form (`/contact#enquiry`) | improved (original form never delivered anything) |
| H23 | Floating WhatsApp icon | `whatsapp-icon.png` to wa.me 8527736611 | plain wa.me link, no API | kept |
| H24 | Footer | Logo, "Rajat Sir, is an internationally renowned mentor, teacher and a consultant with real life practical industry experience of 25+ years.", Contact "Whatsapp : 852 773 6611", Follow Us (Facebook, Instagram, X, LinkedIn), Quick Links (About Rajat Sir, Contact Us; both `#`) | same; quick links point to real pages, plus Privacy | improved |
| H25 | Credit line | "Copyright © Rajat Sir is Proudly Crafted by TECHINNOVATOR" | "© Rajat Sir" only; vendor credit not carried to a rebuild by someone else | dropped (reason: no longer true) |

## 3. About (`/about`, from `about-rajatsir.php` and Gen-B `about`)
| # | Item | Original | New | Status |
|---|---|---|---|---|
| A1 | Heading "Rajat Rajkamal Agarwal", "The Expert in Revenue Generation & Raising Funds Without Investors Frameworks that works in real life." + silver-hair paragraph | Gen-A about | same | kept |
| A2 | Two frameworks: "Revenue Generation Framework", "Get Investment Without Investors Framework" (`revenue-growth.png`, `invest.png`) | Gen-A | same | kept |
| A3 | "Why Listen to Him?" 25+ years Airtel/Tata/Ola paragraph; "MBA from IMT Ghaziabad (2002, scholarship holder) and advisor, consultant to 50+ global companies" paragraph; photo `about-rajat.jpg` | Gen-A | same | kept |
| A4 | "Why College Startups Swear By His Program": "100% Practical & Action-Oriented", "No fluff, no gyan, just stuff that works.", "You walk away with frameworks, tools, and repeatable systems." | Gen-A | same | kept |
| A5 | "What You'll Learn" five cards: Revenue First, Always; Fund Without Chasing Investors; Templates. Playbooks. Systems.; Top-Level Strategy, Bottom-Level Hustle; For Students, Loved by Colleges (with the stated sentences) | Gen-A | same text, images `idea/investor-running/framework/strategy/graduating-student.png` | kept |
| A6 | "Bring This Program to Your Campus" three paragraphs, "With you always - Rajat Sir", "WhatsApp: +91 85277 36611" | Gen-A | same | kept |
| A7 | Gen-B bio "ALL ABOUT RAJAT SIR": "over 21 years' experience", "What Investors Want" course | Gen-B (conflicts with "25+ years") | "25+ years" used on brochure pages (newer); Gen-B 21-year sentence kept only on `/what-investors-want` where it is part of that page | kept, conflict recorded in DECISIONS |
| A8 | "ALL ABOUT PALLAVI AGARWAL": "PhD in Statistics ... 18 years ..." + photo `pallabi.jpg` | Gen-B | kept on `/about` | kept |
| A9 | Team: Mr. Suman P. (Program Director), Mr Subhadip C. (Content Director), Mr Suvajit G. (Campaign Director), three people, each with the text "He runs the show...", "He designs the content...", "He designs and run various digital campaigns." | Gen-B | kept for the three with text; photos `suman/subhadip/suvajit.jpg`; heading "Meet The Team Behind Spotlight" replaced by "Meet the team" (template leftover) | kept / improved |
| A10 | Unused team photos `Prempradeep.jpg`, `siddharthaGoel.jpg`, `RKAgarwal.jpg`, `team1-4.jpg` | present in mirror, no text on any page | not shown (no text to pair them with, shown on no live page) | dropped |
| A11 | JSON-LD (Gen-B about): type with name "Rajat Sir", telephone +91-852-778-4666, sameAs four social URLs, SearchAction to `query.www.rajatsir.com` | structured data | new JSON-LD `Person` + `Organization` + `Course`/`Event`-free: name, url, sameAs, telephone; SearchAction dropped (site has no search) | improved |

## 4. "What Investors Want" (`/what-investors-want` from `Achieve_Rs_1_Crore_First.php`, `/services`)
| # | Item | Original | New | Status |
|---|---|---|---|---|
| W1 | Hero slides (owl carousel of 3): "Hello Entrepreneur, Mentorship makes difference. Google Map helps you navigate better, Rajat Sir as a mentor, is the Google Map for Your Success." / "STARTUP INVESTMENT Learn - What Investors Want ?" / "STARTUP SUCCESS Success needs Right Direction" with buttons Enquiry Now, Book your Strategy Call, What Investors Want; `banner1-3.webp` | Gen-B | three stacked, accessible panels (no carousel library), same text | improved |
| W2 | About: "ALL ABOUT RAJAT SIR / Learn to fish yourself" + paragraph; chips Understand, Investors, Strategy; `about2.webp` | Gen-B | same | kept |
| W3 | Offer: "LEARN FROM THE MASTER / What Investors Want / “30 Days Coaching and Lifelong Mentorship”" and six items: INVESTOR ORIENTED BUSINESS PLAN, CASH FLOW, GROWTH INVESTMENT, INVESTOR MILESTONE, INVESTMENT DOCUMENTATION, FUND RAISING (full paragraphs), `services1-6.jpg` | Gen-B | same text (original typos fixed only where they are plainly keystroke errors, listed in DECISIONS) | kept |
| W4 | "REASON TO CHOOSE RAJAT SIR" two paragraphs + Investors Requirements / Business Success Coaching / Financials & Investment; `why-choose-us.webp` | Gen-B | same | kept |
| W5 | "Enroll Now": "Join the “What Investors Want” 30+30+30 program now and become successful." + **lorem ipsum paragraph (commented)** + a form with no fields and a button | Gen-B | text kept, lorem dropped, button links to `/contact`; `free-quote.webp` | improved |
| W6 | `/services` page title "What Investors Want / 30+30+30 day mentorship program" + six cards | Gen-B | same | kept |
| W7 | Sections with no content: Team, Funfacts, Partner (five placeholder logos `partner1-5.png`), Blog, Mission | empty/commented | not rebuilt | dropped (empty) |
| W8 | Top bar: "Follow us on" four social icons + "WhatsApp : +91 8527784666" | Gen-B | header uses the number of the page's generation (see Contacts C1) | kept |
| W9 | Gen-B nav: Home, About, "Mentoring & Consulting", "Enroll Now", "What Investors Want" (both last two to `contact`) | Gen-B | one shared nav | improved |
| W10 | Search overlay, "Subscribe to our newsletter" (blog), Archives, Tags, Categories, Popular Posts, pagination | template widgets that do nothing | dropped | dropped (non-functional) |

## 5. Contact / enrol (`/contact`)
| # | Item | Original | New | Status |
|---|---|---|---|---|
| C1 | Phones | brochure: WhatsApp +91 8527736611; Gen-B pages and the JSON-LD: +91 8527784666 | each generation keeps its own number; owner to choose one (DECISIONS D-03) | kept, open question |
| C2 | E-mail | `info@rajatsir.com` appears **only inside an HTML comment** on Gen-B footers/contact (never visible) | used as the owner-notification address for forms and shown nowhere publicly unless the owner decides to publish it | kept (private), owner decision |
| C3 | Address | "Main Office" box is commented out; **no postal address anywhere** | none shown | not reproducible |
| C4 | Title and meta | `/about`, `/services`, `/contact` etc. have **empty `<title>` and empty meta description**; home has title "Student Success Workshop by Rajat Sir", description "India's most practical and effective college students success workshop.", `keywords` empty | every page gets a unique title, description, canonical, Open Graph | improved |
| C5 | Payment text | "Join today and embark on the most important journey of your life. Its simple, its easy." / "Indian Students simple one time fees of Rs 15000 + 18% GST = Rs 17,700 only (all taxes included)." | same figures verbatim | kept |
| C6 | UPI / PayTM | "UPI ID / Bhim / Bharat Pe / Google Pay : 9650397480@paytm", "PayTM : 9650397480" | kept, copy-button added | kept, improved |
| C7 | QR | `qr.png` (912x1600) | optimised WebP with width/height | kept |
| C8 | International | "$299 only (all taxes included)", PayPal button `paypal.me/rajatsir` | kept | kept |
| C9 | SWIFT block | "Rajat Agarwal, HDFC Bank Limited, Bank Account Number - 00901050187846, SWIFT HDFCINBB, IFSC HDFC0000090, branch address Sector 14, Gurugram - 122001" | kept as published today (see DECISIONS D-05: a public bank account number is a risk the owner should consciously accept) | kept, flagged |
| C10 | Contact heading | "CONTACT US / Contact Us With Your Details & Ready To Start" | same | kept |
| C11 | Gen-B contact form | none (the page has no working form) | form added (same fields as H21) | new |

## 6. Third-party, SEO and tracking
| # | Item | Original | New | Status |
|---|---|---|---|---|
| T1 | Google Analytics `G-1NDBWBFKWP` (gtag) on all pages | tracking, no consent banner | not loaded; owner decision between none, Cloudflare Web Analytics (free, cookie-less) or GA behind consent (DECISIONS D-04) | dropped pending decision |
| T2 | reCAPTCHA (`6Lelu4IrAAAAA...` site key in markup, key is public by design) | script on home | replaced by Cloudflare Turnstile | dropped (PM rule) |
| T3 | Bootstrap 5.3.3, Font Awesome 6.7.2, Lenis, Owl Carousel, AOS, icomoon (CDN) and the Gen-B jQuery/Bootstrap/Owl/WOW/magnific/mixitup/odometer/meanmenu bundle, `remixicon` (1.2 MB svg font) | libraries | none; own CSS, inline SVG icons | dropped (PM budget) |
| T4 | Fonts Rajdhani and Rubik from Google Fonts | webfont | self-hosted subset woff2 | improved |
| T5 | `theme-color #eb7b03` | meta | same, plus manifest colours | kept |
| T6 | Primary button colour `#e13833` (red) on brochure | CSS | kept as accent CTA colour | kept |
| T7 | `robots.txt`, `sitemap.xml` | not present in the mirror | generated at build | new |
| T8 | Canonical, Open Graph, Twitter card | absent | added | new |
| T9 | Favicon | 394-byte PNG | full icon set + maskable icons | improved |
| T10 | PWA | none | installable PWA, offline shell | new |
| T11 | Language | `<html lang="en">` | `lang="en-IN"` | kept |

## 7. Image groups (all originals read-only in the mirror)
| # | Group | Files | New | Status |
|---|---|---|---|---|
| I1 | Brand | `rajatsir.png` (334x68), `assets/img/logo.png`, `white-logo.png`, `favicon.png` | SVG-less optimised PNG/WebP logo + icons | improved |
| I2 | Hero | `banner6.png`, `banner/rajat-sir1..5.png` (unused on live pages), `banner-bg.png`, Gen-B `banner1-3.webp`, `banner/banner-bg1-4` | hero + Gen-B banners converted; unused ones not carried | kept / dropped (unused) |
| I3 | Icons/illustrations | `funds-raising`, `revenue-generating`, `getting-job`, `revenue-growth`, `invest`, `idea`, `investor-running`, `framework`, `strategy`, `graduating-student`, `bg-1`, `shape-1/2.svg`, `award.svg`, `global-connection.svg`, `work-time.svg`, `quotation.svg` | used ones converted to WebP/AVIF/SVG; `work-time`, `quotation`, `testi1.jpg`, `start-up.jpg`, `why-choose.jpg`, `inner-pager-banner`, `footer0bg` unused on any rendered page | kept / dropped (unused) |
| I4 | Collage | `collage1..6.jpg` | AVIF/WebP | improved |
| I5 | People | `about1.png`, `about-rajat.jpg`, `pallabi.jpg`, `suman/subhadip/suvajit.jpg` | AVIF/WebP | kept |
| I6 | Gen-B | `about/about2.webp`, `why-choose-us.webp`, `free-quote.webp`, `services/services1-6.jpg`, `contact.png`, `qr.png` | optimised | kept |
| I7 | Template leftovers | `blog1-6`, `testimonial1-3`, `team1-4`, `partner1-5`, `coming-soon`, `page-title-bg`, `shape1-4` | not used | dropped (placeholder template) |

## 8. Links (every external href found)
| # | Link | Status |
|---|---|---|
| L1 | `https://api.whatsapp.com/send?phone=8527736611` (header, hero, cards, footer, floating) | kept as `https://wa.me/918527736611` equivalent plain link (no API) |
| L2 | `https://api.whatsapp.com/send?phone=8527784666` (Gen-B) | kept as wa.me equivalent |
| L3 | `facebook.com/Mr.RajatSir/`, `instagram.com/mr.rajatsir/`, `twitter.com/MrRajatSir` | kept, `rel="noopener"` |
| L4 | `linkedin.com/in/rajatrajkamal` (Gen-A) and `linkedin.com/company/80532128/admin/` (Gen-B, an admin URL) | Gen-A profile used everywhere; the `/admin/` URL is not publicly usable | improved |
| L5 | `paypal.me/rajatsir?country.x=IN&locale.x=en_GB` | kept |
| L6 | `wearetechinnovator.com` | dropped (credit line) |
| L7 | `mailto:info@rajatsir.com` (commented out) | see C2 |

## 9. Accessibility and quality gaps found in the original (fixed, not carried over)
Images with empty `alt`, no `width`/`height`, no `<main>`/landmarks, form inputs without labels (placeholders only), 2.9 MB hero, ~4 MB of unused images, CDN render-blocking CSS, no meta descriptions on 8 of 9 pages. All fixed in the rebuild (see PERF.md and the axe run in CHECKLIST.md).
