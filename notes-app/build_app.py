#!/usr/bin/env python3
"""
Build the "Library" from the CONSOLIDATED books.

This replaces the old build_notes_app.py approach (which stapled every one of
the ~44 notes/<slug>/index.html pages in as its own chapter). Sihan's ask:
"one concept living in 20 sub notes becomes one clean entry, but detail stays,
nothing cut short." So the ~44 overlapping notes are merged into 13 clean books:

  - 9 MERGED books   -> notes-app/merged/<slug>.html  (authored: many notes
                        fused into one entry per concept, redundancy collapsed,
                        every unique detail kept)
  - 4 PASSTHROUGH    -> a single source note that had no real redundancy is
                        carried over verbatim (chrome stripped, scoped styles
                        preserved): cognitive, personality, lookalikes, textbook

Outputs: content/<slug>.html (reader pages), manifest.json, search-index.json,
search-full.json (via build_search.py),
and stamps sw.js with a content hash.
"""
import os, re, json, html, hashlib, time

ROOT = os.path.dirname(os.path.abspath(__file__))     # .../notes-app
SITE = os.path.dirname(ROOT)                           # repo root
NOTES = os.path.join(SITE, "notes")
MERGED = os.path.join(ROOT, "merged")
OUT_CONTENT = os.path.join(ROOT, "content")

# ---- Shelves (display order) -------------------------------------------
SECTIONS = [
    ("course",    "M.Clin.Psy Course",    "The DIMHANS M.Clin.Psy course itself: RCI's syllabus paper by paper, the marks, the placements, the records and the thesis", "#8A6A12", "#5C460A"),
    ("plans",     "Exam Plans & Syllabus", "The day-by-day plans, every college's paper pattern and syllabus, and what to read and watch", "#0369a1", "#0c4a6e"),
    ("interview", "Interview Prep",        "Your dissertation, the viva sheets, each college's interview prep and your own clinical voice", "#0f766e", "#134e4a"),
    ("final",     "Final Exam Textbook",  "One textbook for the JSS entrance, by subject, written Pinel style from every paper and syllabus, with A4 PDFs to print", "#155F6B", "#0F4650"),
    ("strategy",  "Exam Strategy",        "What actually gets tested, the repeated questions, the high-yield map", "#9d174d", "#831843"),
    ("depth",     "Textbooks in Full Depth", "The actual textbooks rewritten as explanatory prose, chapter by chapter, nothing compressed into fragments", "#7c2d12", "#431407"),
    ("coursework","MA Coursework",        "Your own MA course papers, built off the course reading list and taught from scratch", "#4d7c0f", "#365314"),
    ("core",      "Core Subjects",        "The syllabus, one merged book per subject", "#1d4ed8", "#1e3a8a"),
    ("dsm",       "DSM-5-TR",             "Every disorder in plain language, with comorbidity and differential under each one", "#1e40af", "#172554"),
    ("tests",     "Psychological Tests",  "Every test the entrances ask about: authors, versions, item counts, subtests, Indian adaptations", "#a16207", "#713f12"),
    ("requested", "Requested Topics",     "Topics you asked for by name, each taught from scratch with a self-check at the end", "#4338ca", "#312e81"),
    ("syllabus",  "Rodrick Sir's Syllabus","Every file in the shared Drive, built unit by unit to full depth, nothing left out", "#15803d", "#14532d"),
    ("stats",     "Statistics & Psychometrics", "Statistics for the entrances built from scratch, with a diagram on every idea that has a shape", "#0f766e", "#134e4a"),
    ("systems",   "Systems & Theories",    "The whole history of psychology, every school taught from the ground up", "#0e7490", "#155e75"),
    ("amity",     "Amity",                 "Everything Amity MA Clinical in one book", "#b45309", "#78350f"),
    ("rml",       "RML — CET-166",         "The whole RML MA Clinical entrance syllabus taught from scratch", "#b91c1c", "#7f1d1d"),
    ("sgt",       "SGT University",        "The general-psychology core the SGT MA Clinical entrance samples, taught from scratch", "#2f7fc9", "#1e4e7a"),
    ("psychodidi","Study with Psycho Didi", "The full MPhil Clinical / UGC NET JRF notes set (Psycho Didi, AIR-1 CIP), folded in chapter by chapter", "#7c3aed", "#4c1d95"),
    ("reference", "Quick Reference",       "Effects, theorists, lookalikes, the one-page cram", "#7e22ce", "#581c87"),
    ("doubles",   "Second Copies",         "Books that Textbooks covers better. Kept as they were on 30 Dec 2026, mistakes included", "#6D6E66", "#3f403b"),
    ("mocks",     "Mocks & Weak Spots",    "Every debrief reorganised by what kept costing marks", "#be123c", "#831843"),
]

TOPBAR = r'<div class="topbar">.*?</nav>\s*(?:<span class="countdown-chip"[^>]*>.*?</span>\s*)?</div>\s*</div>'  # the old site header on ../site.css pages
SW_REG = r'<script>\s*if \("serviceWorker" in navigator\).*?</script>'  # the prep site's own service worker, never from inside the Library

# ---- Books -------------------------------------------------------------
# kind "merged"  -> merged/<slug>.html (inner article HTML, uses book.css classes)
# kind "note"    -> notes/<src>/index.html (or notes/<src>.html), chrome stripped
BOOKS = [
    # --- M.Clin.Psy Course: the DIMHANS course he joins 14 Dec 2026 (Sihan 11 Dec: "fetch the RCI syllabus") ---
    dict(slug="mclinpsy-syllabus", shelf="course", kind="merged", search_cap=40000,
         short="RCI Syllabus: M.Clin.Psy, Paper by Paper",
         blurb="The official RCI syllabus for your DIMHANS course (Master in Clinical Psychology, course code 0211), read off RCI's own 40-page PDF: all six theory papers unit by unit with the full topic lists, the 21 core tests, Clinical Placements I and II, the psychodiagnostic and therapy record formats, the thesis format, the marks for both years, attendance and leave, and what the document leaves to RGUHS."),
    dict(slug="mclinpsy-y1p1", shelf="course", kind="merged", search_cap=60000,
         short="Paper I Essay Answers: Psychosocial Foundations and Psychopathology",
         blurb="Year 1 Paper I in the same colour-coded boxes as Paper II and the ICD-11 Clinical Notes: all 12 RCI units, 119 topics (30 long essays and 89 short). Each has the main idea, who and when, key terms, evidence, how it's used, criticisms, the psychologist's role and Indian facts, and ends in simple words. Every topic keeps its exam question; long essays add the order to write it in and, where it helps, a diagram to draw. A Facts to quote list closes each unit. NMHS 2015-16, MHCA 2017, RPwD 2016 and the Nov 2026 disability guidelines, Indian studies and Indian thought are all in."),
    dict(slug="mclinpsy-y1p2", shelf="course", kind="merged", search_cap=60000,
         short="Paper II Essay Answers: Psychiatry",
         blurb="Year 1 Paper II in the same colour-coded boxes as the ICD-11 Clinical Notes: all 6 RCI units, 121 topics (33 long essays and 88 short). Disorders have criteria, duration, specifiers, how it shows up and differentials, then causes, treatment, the psychologist's role and Indian facts. Drugs, ECT, services and laws have boxes that suit them. Every topic keeps its exam question and ends in simple words; long essays add the order to write it in and, where it helps, a diagram to draw. A Facts to quote list closes each part."),
    dict(slug="mclinpsy-y1p3", shelf="course", kind="merged", search_cap=60000,
         short="Paper III Essay Answers: Statistics and Research Methods",
         blurb="Year 1 Paper III in the same colour-coded boxes as Papers I and II: all 6 RCI units (Units I, III and IV in parts), 120 topics (36 long essays and 84 short), from hypothesis testing to ANOVA, multivariate methods, epidemiology, qualitative research, AI and SPSS. Each has the main idea, key terms, how it's done with the formulas and SPSS or R steps, assumptions, examples with numbers, and ends in simple words. Every topic keeps its exam question; long essays add the order to write it in and, where it helps, a diagram to draw. 34 worked problems show every step with the APA line to write, and a Formulas and facts list closes each part."),
    dict(slug="mclinpsy-y2p1", shelf="course", kind="merged", search_cap=60000,
         short="Year 2 Paper I Essay Answers: Brain and Behaviour",
         blurb="Year 2 Paper I (Biological Determinants of Behavior and Neuropsychology) in the same colour-coded boxes as the Year 1 papers: both parts, 201 topics, 57 long essays and a Facts to quote list per part. Each topic has its exam question, the main idea, how it works, what goes wrong, evidence, tests or drugs, the psychologist's role, diagrams to draw and simple words last. Part A (4 units in 10 parts): brain structure, blood supply and CSF, neurons and synapses, hormones, brain biochemistry and medical genetics, sensory and motor systems, hunger, sex, emotion, memory, sleep, psychopharmacology and the neurobiology of mental disorders. Part B, Clinical Neuropsychology (5 units in 9 parts): history and lateralization, frontal, temporal, parietal and occipital lobe syndromes, assessment and batteries (HRB, LNNB, PGI-BBD, NIMHANS), profiles of dementias and psychiatric disorders, rehabilitation, neurofeedback and brain mapping."),
    dict(slug="mclinpsy-y2p2", shelf="course", kind="merged", search_cap=60000,
         short="Year 2 Paper II Essay Answers: Behavioral Medicine",
         blurb="Year 2 Paper II (Behavioral Medicine) in the same colour-coded boxes as your other papers: all 7 RCI units in 13 parts, 132 topics, 39 long essays and a Facts to quote list per part. Each topic has its exam question, the main idea, risk factors and evidence, assessment, treatment with its trial results, the psychologist's role and Indian facts, diagrams to draw and simple words last. Stress, the body and disease (HPA axis, psychoneuroimmunology, Type A and D, coping), health behaviour models and the biopsychosocial model, working in medical settings (communication, adherence, breaking bad news, dying, grief and crisis), stroke, Parkinson's, cerebral palsy, brain and spinal cord injury, epilepsy and HIV, the heart and the lungs, sexual dysfunction in medical illness, voiding problems and enuresis, kidney failure, dialysis and infertility, the gut (IBS, IBD, ulcers), the skin (psoriasis, eczema, alopecia, vitiligo), cancer and pain."),
    dict(slug="mclinpsy-y2p3", shelf="course", kind="merged", search_cap=60000,
         short="Year 2 Paper III Essay Answers: Psychotherapy and Counseling",
         blurb="Year 2 Paper III (Psychotherapy and Counseling) in the same colour-coded boxes as your other papers: all 7 RCI units in 18 parts, 179 topics, 53 long essays and a Facts to quote list per part. Each topic has its exam question, the main idea, technique step by step, who it suits, the empirical status, limits, the psychologist's role and Indian facts, diagrams to draw and simple words last. Training, ethics, Indian law and consent; planning therapy, goals, the relationship and measuring change (with RCI's 14 heads for your therapy records); psychodynamic, brief dynamic, supportive and hypnotherapy; person-centred, existential and gestalt; Adlerian, TA, reality therapy, play therapy and psychodrama; yoga, meditation and the Indian approaches; desensitization, exposure and the extinction procedures; skills training, operant, aversion and self-control; biofeedback, groups, couples and families; REBT and Beck's CBT; CAT, DBT, problem solving, MBCT, schema therapy, ACT and transdiagnostic CBT; family and marital therapy; group and sex therapy; IPT, relaxation, autogenic training, EMDR, MBT and motivational interviewing; counselling (approaches, process, skills and specific domains); psychoeducation, family work, relapse prevention and rehabilitation; psychotherapy research (effects, comparators, RCTs, bias, common factors, non-inferiority, mediation and moderators, therapist effects, nested designs, qualitative methods, preference and ethics)."),
    dict(slug="mclinpsy-oldpapers", shelf="course", kind="merged", search_cap=60000,
         short="Old M.Phil Papers with Model Answers",
         blurb="18 real university papers from the old M.Phil in Clinical Psychology (the RCI course your M.Clin.Psy replaced, same papers and units): BFUHS Faridkot Year 1 (2021 and 2022 sessions) and Year 2 (2022), and TN Dr. M.G.R. Medical University Year 2 (Oct 2021, May 2023, Oct 2023), printed exactly as set and sorted under your six M.Clin.Psy papers. A model answer to every one of the 166 questions, written to the length its marks deserve, with a plan line to mark yourself against, a diagram to draw, a time plan for each paper, the topics that came up again and again, a mixed drill paper per subject, and a link to the full essay in your paper books. Every name, year, figure and law section checked by a separate checker."),
    dict(slug="mclinpsy-icd11", shelf="course", kind="merged", search_cap=900000,
         short="ICD-11 Clinical Notes",
         blurb="Every main ICD-11 mental disorder in the ICD's own clinical terms, shortened. The same eight colour-coded boxes each time: diagnostic criteria, duration, specifiers with codes, how it shows up, differentials, a clinical case (written for the notes, not a real patient), management with risk and when to refer (general clinical knowledge, not from the ICD-11), and a line in simple words. Checked heading by heading against the CDDR. Code tables, DSM-5-TR differences and quick questions in each group, ICD-11's 160 symptom words for the MSE, last-page revision tables and plain word meanings. Sleep disorders, sexual dysfunctions and gender incongruence have their own chapters, from WHO's ICD-11 browser, and so do relationship problems and maltreatment, from the CDDR. At the end, test revision for 29 common disorders: an essay plan and viva questions with answers for each, and tables of what changed from ICD-10 and how DSM-5-TR differs. Follows WHO's CDDR (2024)."),
    dict(slug="mclinpsy-adult-adhd", shelf="course", kind="merged", search_cap=100000,
         short="Adult ADHD",
         blurb="ADHD in adults (6A05), in the same colour-coded boxes as the ICD-11 Clinical Notes: the ICD-11 criteria applied to an adult, how it looks compared to children, what to ask about school, work, money, driving and relationships, how to tell it apart from anxiety, depression, bipolar, substance use, poor sleep and personality disorder, a made-up case sheet example, the ASRS screener, and management."),
    dict(slug="mclinpsy-seasonal", shelf="course", kind="merged", search_cap=100000,
         short="Seasonal Affective Disorder",
         blurb="Mood episodes that come back at the same time every year (SAD, ICD-11 6A80.4), in the same colour-coded boxes as the ICD-11 Clinical Notes: winter and summer types at a glance, what the ICD-11 needs and how to code it, what DSM-5-TR does differently, what to ask, how to tell it apart from a yearly stressor, bipolar and thyroid disease, a made-up case sheet example, scales, causes, Indian studies, light therapy and CBT, and viva questions."),
    dict(slug="mclinpsy-perception", shelf="course", kind="merged", search_cap=100000,
         short="Distortions, Illusions and Hallucinations",
         blurb="Every type of distortion, illusion and hallucination in Fish's Clinical Psychopathology (5th ed., chapter 3), in the same colour-coded boxes as the ICD-11 Clinical Notes: three questions that tell them apart, one situation shown all three ways, clinical examples, pseudo-hallucinations, each sense, the special kinds, body image, what each disorder tends to show, what to ask, how to write it in the MSE, and practice cases."),
    dict(slug="mclinpsy-pathways", shelf="course", kind="merged", search_cap=100000,
         short="Dopamine and Other Brain Pathways",
         blurb="The four dopamine pathways and the smaller ones, then serotonin, noradrenaline, acetylcholine, histamine, orexin, glutamate and GABA, in coloured boxes. A diagram for each, receptors, what it does, disorders, drugs and evidence, what D2 blockers do in each pathway, what the newer scans changed, and last-day tables: disorder to pathway, side effect to receptor, and mixed-up pairs."),
    dict(slug="mclinpsy-workup", shelf="course", kind="merged", search_cap=100000,
         short="Case Workup Kit: History, MSE and Your 5 Records",
         blurb="In the same coloured boxes as your papers: how to work up a case from the first minute to the bound record. Green is what to ask at every step (the actual questions), dashed is how it looks written up. The history, the genogram, how to do and write the MSE, the formulation, differentials and prognosis, choosing and reporting tests, child and neuropsychology cases, DIMHANS's 7-page IDD form filled in for a made-up child, presenting in the practical exam, and the exact layout RCI wants for your five psychodiagnostic records. Checked against Sims 7th and Fish 5th editions."),
    dict(slug="mclinpsy-casewriting", shelf="course", kind="merged", search_cap=100000,
         short="Case Writing Practice",
         blurb="What to ask and how to write it, in the order of the DIMHANS brief work-up form: complaints, HOPI, negative history and risk, past, family and personal history, premorbid personality and MSE. Weak lines next to better ones, a made-up patient to write up part by part with the answers hidden until you tap, a one-minute presentation, a second patient to do on your own, and ten checks before you hand the sheet in."),
    dict(slug="mclinpsy-proforma", shelf="course", kind="merged", search_cap=100000,
         short="DIMHANS IDD Proforma in Kannada",
         blurb="How to fill DIMHANS's 7-page child work-up (IDD), section by section in the form's own order: what to say in Kannada script and English letters with the meaning, why you ask, what to write or tick, what to ask next, and what to watch for. Covers the complaint, family tree, birth, all 20 milestones, daily skills, school, periods, abuse, temperament, attachment, the MSE with suicidal thoughts, the five axes and what to tell the family."),
    dict(slug="mclinpsy-scales", shelf="course", kind="merged", search_cap=100000,
         short="Rating Scale Cards",
         blurb="All 31 scales in the Scales used in Psychiatry PDF plus DIVA-5 for adult ADHD, one card each in coloured boxes: HAM-D, MADRS, BDI, YMRS, HAM-A, GAD-7, DASS-21, Y-BOCS, PANSS, BPRS, SANS, SAPS, Bush-Francis, AIMS, Barnes, Simpson-Angus, ACE-III, MMSE, HMSE, AUDIT, CIWA-Ar, COWS and more. What each measures, how to give it, scoring, cut-offs, mistakes and viva questions, then every cut-off on one page and the mistakes in the PDF."),
    dict(slug="mclinpsy-spm", shelf="course", kind="merged", search_cap=100000,
         short="Raven's SPM: How to Give It",
         blurb="Raven's Standard Progressive Matrices (RSPM) from start to finish, in coloured boxes: setting up, what to say on A1 and what to do if it's wrong, A2 to E12, what you can and can't say, lines in Kannada, what to do when something goes wrong, what to note, scoring with a worked example, grades, which norms, what the score means, three sample reports, mistakes, viva questions and a one-page checklist."),
    dict(slug="mclinpsy-vsms", shelf="course", kind="merged", search_cap=100000,
         short="VSMS: How to Give It",
         blurb="The Vineland Social Maturity Scale (Malin's Indian adaptation) from start to finish, in coloured boxes: who to ask, where to start and stop, what to ask in each of the 8 areas, lines in Kannada, full, half and no-chance credit, social age both ways with a worked example, what the SQ means, certificates, sample reports, training goals, mistakes, viva questions and a one-page checklist."),
    dict(slug="mclinpsy-tests", shelf="course", kind="merged", search_cap=60000,
         short="Test Cards: the 21 Core Tests",
         blurb="In the same coloured boxes as your papers: one card for each of the 21 core tests you need the HOD's certificate on. What it measures, the Indian version, when to pick it, how to give it, how to score it, how to read it, a model report line, the usual mistakes and the viva questions. Every number checked against the publisher, the original papers or the Indian adaptation."),
    dict(slug="mclinpsy-viva", shelf="course", kind="merged", search_cap=60000,
         short="Viva Practice: Every Paper and Every Case",
         blurb="540 questions examiners ask in the viva, in 10 sets: one for each of your six papers, one each for presenting a diagnostic case, a neuropsychological case and a therapy case, and the viva questions from the 21 test cards. Every question has the answer to say out loud in under a minute, the follow-up they usually push with, the slip they catch, and a link to the full essay in your paper notes. The case sets follow sample patients (Kiran, Anusha, Basavaraj, Shanthamma, Lakshmi, Imran) so you can swap in your own case. To drill them (say it, check, Knew it or Again), use Tools > Viva practice in the M.Clin.Psy app. Every answer checked by a separate checker."),
    dict(slug="mclinpsy-therapy", shelf="course", kind="merged", search_cap=60000,
         short="Therapy Kit: Session Plans and Your 5 Records",
         blurb="In the same coloured boxes as your papers: how to run each therapy session by session with a real patient, and how to write it up the way RCI wants your five psychotherapy records (one a child case). The records part: RCI's 14 heads with what to write under each, a session note template, measuring change (reliable change worked out, goal attainment scaling, session feedback), consent and confidentiality, and a checklist before you bind, plus two complete worked records (an adult with depression, a child with ADHD). 56 session plans: CBT and behavioural activation for depression; panic, GAD, social anxiety and phobias; ERP for OCD and habit reversal; relaxation scripts, systematic desensitization, biofeedback, assertiveness and token economy; parent training, bedwetting, child anxiety, play therapy and behaviour support in ID and autism; family psychoeducation, structural family work, couple therapy and sex therapy with dhat counselling; motivational interviewing, relapse prevention and family work in alcohol and drugs; CBT for psychosis, social skills, relapse signatures and bipolar psychoeducation; suicide risk and the safety plan, crisis work and DBT skills; PTSD therapies, child trauma and grief; IPT, ACT, MBCT and CBT for insomnia; problem solving, supportive and brief dynamic therapy; running groups; and behavioural medicine (pain, headache, IBS, adherence, surgery, cancer). Green is what you do and say, with what goes home after each session. Each plan has who it suits, the measures, what to say, a worksheet to draw, how to make it work with rural Kannada-speaking families, what to do when it stalls, and what to write in your record. Every session count, scale, study and law section checked by a separate checker."),
    dict(slug="mclinpsy-thesis", shelf="course", kind="merged", search_cap=60000,
         short="Thesis Kit: Topic, Papers, SPSS and the RCI Layout",
         blurb="Everything for your Year 2 research thesis (Group C, 100 marks), in the order you need it: RCI's rules and the 12 heads, what RGUHS has put online (the old M.Phil ordinance, the 2026 synopsis guidelines, the DrillBit circular), the road from idea to bound copy and a month-by-month plan from Dec 2026; picking a topic that works at DIMHANS, with what DIMHANS authors have published and 40 topic ideas with designs, samples and tools (and which tools already have a Kannada version); finding papers (a tested PubMed search, Indian journals, HELINET, Shodhganga, Zotero) and writing the review chapters; methods (aims and hypotheses, designs, sample size worked out by formula and in G*Power, sampling, tools, translation into Kannada, ICMR ethics, MHCA section 99, IEC, CTRI and a model protocol); SPSS step by step on a practice dataset of 36 caregivers you can type in (setting up, cleaning, totals and reverse scoring, normality, Cronbach's alpha, t tests, ANOVA, chi-square, correlation, linear and logistic regression, non-parametric tests, APA write-ups); and writing it up: page order, chapter by chapter, APA 7 references, plagiarism and AI rules, a checklist before you bind, 20 viva questions and turning it into a paper. Every rule, number, menu and reference checked by a separate checker."),
    dict(slug="mclinpsy-rules", shelf="course", kind="merged", search_cap=40000,
         short="Course Rules: What RCI Leaves Out",
         blurb="The rules that decide whether you can sit each exam and whether you pass it, with the source of each: attendance (80% in each year, counted on biometrics) and casual leave (15 days a year), what 80% means in days, illness, breaks and the 4-year limit; the minimum clinical work (50 case histories, 40 interviews, 40 full-length psychodiagnostics and 5 neuro assessments in Year 1, 400 therapy hours with 50 in each of four areas) and what that means each week; the logbook and the HoD's certificate; where your 1,200 marks come from, the 50% pass mark in every head with what you need in the final for any internal mark, distinction and first class (first attempt only); what has to be in before each exam, who marks it, what happens if you fail one paper (all of Group A again), three attempts; and the exact questions to ask DIMHANS and RGUHS. RCI's M.Clin.Psy document is silent on most of these and RGUHS has no M.Clin.Psy ordinance online yet, so the gaps are filled from RGUHS's M.Phil Clinical Psychology ordinance and labelled as such. Every rule checked against the documents by a separate checker."),
    dict(slug="mclinpsy-kannada", shelf="course", kind="merged", search_cap=60000,
         short="Kannada Phrasebook: History, MSE and the Test Room",
         blurb="What to say in Kannada at every step of a workup at DIMHANS: greeting and consent, the full history, every symptom area including suicide risk, children, the MSE tasks, Kannada proverbs for abstraction and the test-room instructions, plus what patients and families mean by what they say. Each line in Kannada script and English letters, with the Dharwad way of saying it where it differs. Built by course/build.py from course/kannada.json."),
    dict(slug="mclinpsy-books", shelf="course", kind="merged", search_cap=20000,
         short="M.Clin.Psy Books, Paper by Paper",
         blurb="What to get for each paper of the course: the must-have books in their latest editions (two have new names now), the ones already in the Textbooks app, the free WHO and government texts, and RCI's own full reference list paper by paper. The same list as the Books tab in the M.Clin.Psy app."),
    # --- Exam Plans & Syllabus: old prep-site reading pages, moved here 3 Dec 2026 (kind "page", see main()) ---
    dict(slug="dimhans-plan", shelf="plans", kind="page", src="dimhans",
         short="DIMHANS: Plan to 7 Dec, then the Interview",
         blurb="Off the revised notice (20 Nov): the day-by-day plan to Mon 7 Dec, the paper (100 MCQs, 90 min, +1 / -0.25, blank 0), how to play the negative marking, exam day at DIMHANS Dharwad, and the interview on Thu 10 Dec."),
    dict(slug="syllabus-hub", shelf="plans", kind="page", src="syllabus",
         short="Entrance Syllabus Hub",
         blurb="IHBAS, CIP Ranchi, JSS Mysuru and DIMHANS Dharwad side by side: each one's paper pattern, syllabus, seats and eligibility, off the official notices, with the sources."),
    dict(slug="six-areas", shelf="plans", kind="page", src="six-areas", keep_js=True,
         short="Six Areas, One Syllabus",
         blurb="The whole prep for IHBAS, CIP, JSS and DIMHANS as seven blocks in one order. Tick a block off when you've read and drilled it; the ticks save on this device."),
    dict(slug="rci-syllabus", shelf="plans", kind="page", src="rci-syllabus",
         short="The RCI Syllabus vs the Six Entrances",
         blurb="The RCI course syllabus (official), what changed from M.Phil to MA, where each entrance's questions actually come from, and the overlap and gaps across IHBAS, NIMHANS, CIP, RML, DIMHANS and JSS."),
    dict(slug="ihbas-vs-rml", shelf="plans", kind="page", src="ihbas-vs-rml",
         short="IHBAS vs RML: What Carries Across",
         blurb="Off your RML 2020 attempt (364/400) and 292 real IHBAS questions: the two papers side by side, what is RML-only, and what IHBAS hits that RML barely touched."),
    dict(slug="last-minute-revision", shelf="plans", kind="page", src="last-minute-revision",
         short="Last-Minute Revision Read",
         blurb="The 15-minute read before you walk in, 10 sections: therapy founders, Vaillant's defence hierarchy, conditioning, personality theorists, developmental, stats, testing, biopsych, ICD-11 and Indian psych."),
    dict(slug="study-plan", shelf="plans", kind="page", src="study-plan",
         drop=[r'<div class="topbar">.*?</nav>\s*</div>\s*</div>', r'<a class="back"[^>]*>.*?</a>'],  # the old site header
         short="How Long the Complete Notes Take",
         blurb="The scope by syllabus area, a realistic 6-week first pass, and the smarter route instead of reading cover to cover."),
    dict(slug="flare-study", shelf="plans", kind="page", src="flare-study",
         short="Studying During a Flare-Up",
         blurb="Small-card study for bad days: eight high-yield cards, one familiar concept at a time, and where to stop."),
    dict(slug="what-to-watch", shelf="plans", kind="page", src="what-to-watch", keep_js=True,
         short="What to Watch: SWAYAM and NPTEL",
         blurb="Every free SWAYAM and NPTEL run that maps to your six areas, ranked watch, maybe or skip, with the enrolment links. Tick them off as you watch."),
    dict(slug="clinical-refs", shelf="plans", kind="page", src="clinical-refs",
         short="Foundations of Clinical Psychology: the Four References",
         blurb="The four references you forwarded, each with the correct citation and where to get it."),
    # second batch, moved 3 Dec 2026: papers, cut-offs and results
    dict(slug="pyq-order", shelf="plans", kind="page", src="pyq-order", keep_js=True,
         short="Which Paper to Solve First",
         blurb="Which past paper to sit first, second and third, and why that order. Tick a step off when you finish it; the ticks save on this device."),
    dict(slug="pyq-list", shelf="plans", kind="page", src="pyq-list", keep_js=True,
         short="PYQ Library: Every Paper You Have",
         blurb="Every past paper in your material: college, year, where it came from, pages, whether there's an answer key, and whether it's built into a mock yet."),
    dict(slug="nimhans-mclinpsy-2026", shelf="plans", kind="page", src="nimhans-mclinpsy-2026", keep_js=True,
         short="NIMHANS 2026: Where Your 163 Lands",
         blurb="Off the official merit list of the 29 to 31 May 2026 entrance: all 2,662 candidates by score, your rank (163, score 66.25) and how crowded the field is around your score."),
    dict(slug="nimhans-cutoff", shelf="plans", kind="page", src="nimhans-cutoff", keep_js=True,
         short="NIMHANS 2025: the Cut-offs",
         blurb="Off the two official NIMHANS PDFs: every selected and waitlisted candidate matched to their merit score, the cut-off for each category, and your row (69, waitlist 1, Karnataka OBC)."),
    dict(slug="ihbas-cutoff", shelf="plans", kind="page", src="ihbas-cutoff", keep_js=True,
         short="IHBAS: Top Scores and Cut-offs",
         blurb="Read off IHBAS's own lists: the October 2024 sitting (your paper), April 2024 and September 2025, with the top score and the last seat by category, and how the ties were broken."),
    dict(slug="pyq-coverage", shelf="plans", kind="page", src="pyq-coverage",
         short="PYQ Coverage: the 25 April Batch",
         blurb="The 60 documents you sent on 25 April 2026, matched one by one against what was already a live mock."),
    dict(slug="ihbas-last-days", shelf="plans", kind="page", src="ihbas",
         short="IHBAS: the Last 4 Days",
         blurb="The IHBAS entrance plan for 29 Nov 2026: paper, timing, centres and the last four days. You did not sit it; kept for the record."),
    # third batch, moved 3 Dec 2026: misses, gap maps, books. css= the site.css parts (site-parts.css),
    # js= data files the page's own script reads (paths as the page wrote them)
    dict(slug="ihbas-2024-topics", shelf="mocks", kind="page", src="ihbas-2024-topics", keep_js=True,
         short="IHBAS 2024: Every Topic, Rated and Studied",
         blurb="All 100 questions of the real IHBAS 2024 paper and every one of their options, as 84 topics: what each question asked, the topics sitting in the wrong options, rated by you and taught."),
    dict(slug="jss-misses", shelf="mocks", kind="page", src="jss-misses", css="site-parts.css", drop=[TOPBAR],
         short="JSS Mock: Your 20 Misses",
         blurb="Your JSS PYQ mock of 19 Oct: every one of the 20 misses taken apart, the answer, why your pick pulled you, and the concept from scratch. Arguable keys are flagged, not picked for you."),
    dict(slug="missed-concepts", shelf="mocks", kind="page", src="missed-concepts", keep_js=True,
         css="site-parts.css", drop=[TOPBAR], js=["../take/data-nimhans26.js?v=20261127-ugc13fc"],
         short="NIMHANS 31 May: the 9 Concepts You Asked About",
         blurb="Questions 36 to 41 and the rest you sent right after the NIMHANS paper on 31 May, each with the answer and the concept from scratch. Reads the same question file as the mock."),
    dict(slug="recall-14", shelf="mocks", kind="page", src="recall-14", keep_js=True,
         css="site-parts.css", drop=[TOPBAR], js=["../take/data-recall14.js?v=20261127-r14fc"],
         short="Your 14 Recall Questions: the Why",
         blurb="The 14 questions you typed from memory on 5 Aug, each with the answer, the concept from scratch and the trap. Reads the same question file as the recall mock."),
    dict(slug="gap-analysis", shelf="mocks", kind="page", src="results/gap-analysis", css="site-parts.css", drop=[TOPBAR],
         short="Gap Analysis: Every Paper, Every Miss",
         blurb="Every attempt where your answers came through question by question (RML 2020, IHBAS, JSS): what you missed, the pattern behind it, and the name-to-idea questions counted paper by paper."),
    dict(slug="gap-map", shelf="mocks", kind="page", src="results/gap-map", keep_js=True,
         css="site-parts.css", drop=[TOPBAR], js=["../analysis/data.js"],
         short="Gap Map: Your Misses Across Every Mock",
         blurb="Reads the mocks you've attempted on this device and shows which holes show up again and again, by section and by topic, then builds the study list straight from your own misses."),
    dict(slug="books", shelf="mocks", kind="page", src="books", css="site-parts.css", drop=[TOPBAR],
         short="Entrance Books: What to Buy, What You Have",
         blurb="The prep books and coaching for the RCI clinical psychology entrances: what each costs today, whether you already have it, and which Library book covers the same ground."),
    # --- Final Exam Textbook: one book per chapter, listed in merged/final-books.json by /tmp/fx_book/build/ship.py ---
    *[dict(slug=x["slug"], shelf="final", kind="merged", css="textbook.css", search_cap=60000, short=x["short"], blurb=x["blurb"])
      for x in (json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "merged", "final-books.json")))
                if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "merged", "final-books.json")) else [])],
    # --- Exam Strategy ---
    dict(slug="master-guide", shelf="strategy", kind="merged", search_cap=40000,
         short="Master Guide for Clinical Psychology (Amit Panwar)",
         blurb="The cheat-map of exactly what CIP, IHBAS, RML and NIMHANS test: the exam pattern analysis, the questions that actually repeat across papers, the high-yield strategy, plus an A–Z terminology glossary, 24 named therapies (founder · concepts · techniques) and 25 landmark experiments (who · year · where · what)."),
    # hand-written pages (May 2026), lost from content/ in a1c0449, back as merged books (T178)
    dict(slug="high-yield-gaps", shelf="strategy", kind="merged", search_cap=40000,
         short="High-Yield Gap Closer",
         blurb="The 34 topics the past-paper audit found missing or too thin in the other books, each built deep: the lead fact, the contrast tables, worked past-paper stems and the exact trap. Part A: Indian intelligence and developmental tests, which statistical test, nonparametric tests, special correlations, Indian mental health law, neuropsych batteries, amnesia, IRT, item analysis, sampling, defence levels, emotion theories, ICD-11 changes, projective scoring, reinforcement schedules, reliability and validity. Part B: every topic from the 30 May NIMHANS PhD paper widened into its own cluster. Part C: the carpentered-world illusion and who coined which term in psychiatry."),
    dict(slug="nimhans-2026-paper", shelf="strategy", kind="merged",
         short="NIMHANS 2026 Paper: Topic Clusters",
         blurb="The topics you recalled from the NIMHANS PhD paper of 30 May 2026 (items 1 to 18 and 28 to 30), each with the exam answer, the lead fact, the concepts around it and a trap box: Nagy and Minuchin family therapy, CGI, AUDIT, RAVLT, the Mental Healthcare Act, Gazette-notified tests, levodopa, Glasgow Coma Scale, Durkheim on suicide, special correlations, NMHS prevalence, functional hallucinations, PANSS, WASI, affect attunement, R squared, Floortime, levels of prevention and Heschl's gyrus."),
    # --- Textbooks in Full Depth (the un-condensing pass) ---
    dict(slug="pinel", shelf="depth", kind="merged", search_cap=40000,
         short="Biopsychology (Pinel & Barnes), full depth",
         blurb="All eighteen chapters of Pinel's Biopsychology written out as real explanatory prose rather than bullet fragments: every concept built from scratch in full sentences, every mechanism walked through step by step, the experiment or patient behind each claim named, the theorist named wherever there is one, and worked examples where a concept only clicks once you push a case through it. Same chapter order as the book, so it doubles as a map of it. Read a chapter cold and you finish it understanding the concept, not just recognising the words."),
    dict(slug="eysenck", shelf="depth", kind="merged", search_cap=40000,
         short="Cognitive Psychology (Eysenck & Keane), full depth",
         blurb="Book 2 of the un-condensing shelf. Eysenck and Keane's Cognitive Psychology: A Student's Handbook written out as real explanatory prose rather than bullet fragments, same house style as the Pinel: every concept built from scratch, every mechanism walked step by step, the experiment or patient behind each claim named, the theorist named wherever there is one, and a worked example closing each chapter that pushes a real case through the machinery. Part I is up now (the four approaches, then visual perception, object and face recognition, motion and action, attention and performance); memory, language, thinking and reasoning, emotion and consciousness are being written and ship in tranches."),
    # --- MA Coursework ---
    dict(slug="clinical-positive-foundations", shelf="coursework", kind="note", src="clinical-positive-foundations", search_cap=40000,
         short="Foundations of Clinical Psychology and Positive Psychology",
         blurb="The course paper built off its four references (Pomerantz, Trull and Phares, the Oxford Handbook of Positive Psychology, Baumgardner and Crothers) and taught from scratch in sixteen chapters. Part I is clinical psychology: what it is, its history in the West and in India, the models, abnormality and diagnosis, the interview and mental status examination, assessment, psychotherapy and its evidence, ethics and Indian law, and the specialties and culture. Part II is positive psychology: its origins, happiness and well-being, positive emotions, character strengths and flow, optimism, hope and resilience, relationships and meaning, and positive psychology in the clinic with Indian perspectives on well-being. Full prose, no abbreviations, every theorist named, and every chapter ends with a recap, its names and the long-answer questions it answers."),
    # --- Psychological Tests ---
    dict(slug="psych-tests", shelf="tests", kind="merged", search_cap=60000,
         short="Psychological Tests: authors, versions, items, subtests",
         blurb="One table per test for every instrument the Indian entrances ask about: intelligence (Wechsler, Stanford-Binet, Raven's, Bhatia, MISIC, Binet-Kamat), developmental and social maturity scales (VSMS, DST, Vineland, Bayley), objective personality inventories (MMPI family, MCMI-IV, 16PF, EPQ-R, NEO, BFI, MBTI, CPI), aptitude, interest and attitude measures, projective techniques (Rorschach with Exner and R-PAS, TAT, CAT, Rotter, Rosenzweig, DAP, HTP), neuropsychological batteries (Bender, Halstead-Reitan, Luria-Nebraska, NIMHANS, PGI-BBD, WCST, WMS-IV, MMSE, MoCA), clinical rating scales (BPRS, PANSS, SANS, SAPS, HAM-D, BDI-II, Y-BOCS, YMRS, CARS, ISAA, GHQ, SCL-90-R) and structured interviews with the MSE. Each gives author and year, current and earlier versions, publisher, age range, item count, subtests, scoring, Indian adaptation and the exam trap, with uncertain counts marked as uncertain."),
    # --- Requested Topics ---
    dict(slug="requested-topics", shelf="requested", kind="merged", search_cap=40000,
         short="Requested Topics: diathesis-stress, Bleuler's four A's, planned behaviour, brain scans, NIMHANS 31 May nine",
         blurb="Topics you asked for, each taught from scratch: the diathesis-stress model from Meehl's schizotaxia through Zubin and Spring to differential susceptibility; Bleuler's four A's against Kraepelin's dementia praecox and Schneider's first-rank symptoms; the theory of planned behaviour grown out of the theory of reasoned action, with its path diagram; and every kind of brain scan (CT, MRI, fMRI and BOLD, DTI, PET, SPECT, EEG and ERPs, MEG, fNIRS, angiography) with what each measures, its resolution and the traps. Chapter 5 is the nine concepts you asked about after the NIMHANS paper on 31 May (Vaillant's level for dissociation, systematic desensitization, awareness training in habit reversal, flashbulb-memory confidence, paradoxical intention, where ICD-11 puts gender incongruence, the gunas, dharana and the eight limbs, Kegels and the pelvic floor), each with its neighbours. Each chapter ends with a self-check in MCQ form, each answer laid out with the concept and why each other option is wrong."),
    dict(slug="blatt-spitz-depression", shelf="requested", kind="note", src="blatt-spitz-depression",
         short="Blatt & Spitz: anaclitic vs introjective depression",
         blurb="The two psychodynamic names from the NIMHANS paper that share one word: Sidney Blatt's adult anaclitic (dependent) vs introjective (self-critical) depression, with the DEQ, Beck's sociotropy and autonomy, and perfectionism and suicide; and René Spitz's infant anaclitic depression vs hospitalism, with the foundling-home study and the bridge to Bowlby."),
    # --- Core Subjects (one merged book per subject) ---
    dict(slug="biopsychology", shelf="core", kind="merged",
         short="Biopsychology & Neuroscience",
         blurb="Neurons, action potentials, neurotransmitters, brain anatomy, cranial nerves, the HPA axis, sleep and neuro/genetic disorders, fused into one primer."),
    dict(slug="cognitive", shelf="core", kind="note", src="cognitive",
         short="Cognitive Psychology",
         blurb="Memory, attention, perception, language, thinking and reasoning, the full cognitive deep dive."),
    dict(slug="developmental", shelf="core", kind="merged",
         short="Developmental Psychology",
         blurb="Lifespan theories, attachment, Piaget, Erikson, Kohlberg and Bronfenbrenner's systems, merged."),
    dict(slug="abnormal", shelf="core", kind="merged",
         short="Abnormal Psychology",
         blurb="DSM-5 and ICD classification, every major disorder, diagnostic criteria and the high-yield traps, merged into one."),
    dict(slug="abnormal-barlow-durand", shelf="core", kind="note", src="abnormal-barlow-durand",
         short="Abnormal Psychology — Barlow & Durand",
         blurb="The actual textbook on the shelf: Barlow & Durand's integrative approach, disorder by disorder, opening each with a clinical case, with side-by-side DSM-5-TR vs ICD-11 criteria boxes and the triple-vulnerability model."),
    # --- DSM-5-TR ---
    dict(slug="dsm5tr", shelf="dsm", kind="merged", search_cap=40000,
         short="DSM-5-TR, the Exam Cut",
         blurb="The whole manual cut down to what the entrances test, disorder by disorder, in plain language instead of manual English: the criteria as sentences you can actually hold, the numbers that carry the mark (duration, onset age, symptom counts, exclusion clauses), and then a Comorbidity line and a Differential line under every single disorder, because the stem never asks for a definition, it describes a person and asks which of four neighbouring diagnoses fits. Includes what changed in the 2022 Text Revision, the ICD-11 contrast wherever the two systems disagree, a number sheet with every duration, age and cut-off in one table, and the differential pairs examiners keep reusing."),
    dict(slug="personality", shelf="core", kind="note", src="personality",
         short="Personality",
         blurb="Trait, type, psychodynamic, humanistic and behavioural theories of personality, the full deep dive."),
    dict(slug="social", shelf="core", kind="merged",
         short="Social & General Psychology",
         blurb="Attribution, attitudes, conformity, groups, prejudice plus the general-psych core and every landmark study, merged."),
    dict(slug="assessment", shelf="core", kind="merged",
         short="Assessment & Testing",
         blurb="Reliability, validity, norms, and every intelligence, personality and projective test, merged with full detail."),
    dict(slug="therapy", shelf="core", kind="merged",
         short="Therapy, Counselling & Ethics",
         blurb="Learning and conditioning, every therapy school from Freud to SFBT, common factors and ethics, merged."),
    dict(slug="research", shelf="core", kind="merged",
         short="Research Methods & Statistics",
         blurb="Research design, sampling, distributions, every statistical test, and degrees of freedom from scratch, merged."),
    # --- Rodrick Sir's Syllabus (built from the shared Drive, unit by unit) ---
    dict(slug="unit3-psychometrics", shelf="syllabus", kind="merged",
         short="Unit 3 — Psychometrics & Test Construction",
         blurb="Scales of measurement, item writing and item analysis, reliability, validity, norms and standard scores, interest and aptitude tests, plus the applications of testing, built from Rodrick Sir's decks to full depth."),
    dict(slug="unit4-biopsych", shelf="syllabus", kind="merged",
         short="Unit 4 — Biological Basis of Behaviour",
         blurb="Neurons and the action potential, neurotransmitters, the nervous system and brain divisions, the motor and sensory systems, hunger, emotion, hormones, the glandular system, sleep, behavioural genetics and the research methods of biopsychology."),
    dict(slug="unit5-cognition1", shelf="syllabus", kind="merged",
         short="Unit 5 — Attention, Perception & Memory",
         blurb="Attention forms and models, classical and operant conditioning, the fundamental learning theories, memory processes and forgetting, perception, depth and form perception, and signal detection theory."),
    dict(slug="unit6-thinking", shelf="syllabus", kind="merged",
         short="Unit 6 — Intelligence, Creativity & Thinking",
         blurb="Every theory of intelligence, creativity and nurturing it, thinking and categorization, reasoning, problem solving and the factors that shape it, decision making, decision styles and the heuristics and biases."),
    dict(slug="unit7-personality", shelf="syllabus", kind="merged",
         short="Unit 7 — Personality, Emotion & Motivation",
         blurb="The full personality treatment (psychodynamic, trait/type, humanistic, behavioural and social-cognitive) plus emotion, stress, motivation, emotional and social development, and exploratory behaviour and curiosity."),
    dict(slug="unit8-social", shelf="syllabus", kind="merged",
         short="Unit 8 — Social Psychology",
         blurb="History and theories of social psychology, social perception and attribution, social influence and group dynamics, leadership, prosocial behaviour, aggression, intergroup relations and applied social psychology."),
    dict(slug="unit9-development", shelf="syllabus", kind="merged",
         short="Unit 9 — Human Development & Intervention",
         blurb="Lifespan development and its theories, psychopathology, the full set of psychotherapies, and successful aging, with the interventions for each."),
    dict(slug="unit10-emerging", shelf="syllabus", kind="merged",
         short="Unit 10 — Emerging Areas",
         blurb="Gender and feminist psychology, feminist therapy, poverty, wellbeing models, character strengths, post-traumatic growth and cyberpsychology."),
    dict(slug="research-stats", shelf="syllabus", kind="merged",
         short="Research Methods & Statistics",
         blurb="Research paradigms and methods, designs and sampling, the t-tests, ANOVA and experimental designs, MANOVA and ANCOVA, and the non-parametric family, with a which-test-when decision table."),
    dict(slug="exam-papers", shelf="syllabus", kind="merged", search_cap=40000,
         short="UGC NET Psychology — Past Papers & Syllabus",
         blurb="The official ten-unit syllabus, how the exam works, and three past papers (2020, December 2019 and June 2019) reproduced question by question. All three now have every answer worked out and explained (concept plus why each other option is wrong); no official key exists for June 2019 or 2020, and the one once printed against December 2019 did not line up with the paper."),
    # --- Statistics & Psychometrics ---
    dict(slug="statistics", shelf="stats", kind="note", src="statistics", search_cap=40000,
         short="Statistics & Research Methods, from scratch with diagrams",
         blurb="The whole statistics and research-methods syllabus these entrances test, built from zero to textbook depth. Part I is statistics across 17 sections with 27 computed diagrams: scales of measurement, central tendency and dispersion, skew and kurtosis, the normal curve and every standard score, sampling distributions and the central limit theorem, hypothesis testing with Type I and Type II error, power and effect size, the t tests, one-way and factorial and repeated-measures ANOVA with every post hoc test, ANCOVA, MANOVA and MANCOVA and the assumptions each one rests on, correlation in all its forms with partial and semi-partial, simple and multiple and logistic regression, the whole non-parametric family and when to switch, and the psychometrics side (reliability, validity, item analysis, item response theory, factor analysis, standardisation and norms). Ends with a which-test decision tree, a formula sheet, and a who-did-what index of sixty statisticians. Part II (sections 18 to 27, 37 more diagrams) is research methods from scratch: science, hypotheses and variables, the validity of a study and every threat to it, experimental, quasi-experimental, correlational, developmental and epidemiological designs, single-case designs (ABAB, multiple baseline, changing criterion), observation, interviews, questionnaires and attitude scaling, qualitative and mixed methods, clinical trials and meta-analysis, and research ethics, closing with a which-design tree, a research-methods name index and the traps."),
    # --- Systems & Theories ---
    dict(slug="systems-theories", shelf="systems", kind="merged", search_cap=40000,
         short="Systems & Theories of Psychology",
         blurb="The full history-and-systems unit taught from the ground up to NIMHANS depth: structuralism, functionalism, Gestalt, behaviorism, psychoanalysis and the whole psychodynamic tree, humanistic and existential, the cognitive revolution, and Indian psychology, with every key theorist, date, and exam trap inline. Read top to bottom to see how each school answers the one before it. The companion notes to the 119-question Systems & Theories mock."),
    dict(slug="systems-theories-explained", shelf="systems", kind="merged", search_cap=40000,
         short="Systems & Theories — Answer Explanations",
         blurb="Every one of the 119 Systems & Theories mock questions written out the way the test screen shows them: the correct answer and the theorist it belongs to up top, the concept built from scratch below, then each wrong option nailed to whose idea it actually is. The full-depth explanations, now readable straight through in the library, grouped by school."),
    # --- Amity ---
    dict(slug="amity", shelf="amity", kind="merged",
         short="Amity — MA Clinical Psychology",
         blurb="The whole entrance built to the official six-section syllabus and taught from scratch to NIMHANS depth: abnormal psychology & psychopathology, biopsychology, research methods & advanced statistics, psychological testing & psychodiagnostics, psychotherapy & ethics/law, and general & developmental psychology, plus two appendices off your own paper. Read it cover to cover and you walk in ready."),
    # --- RML ---
    dict(slug="rml-study-material", shelf="rml", kind="note", src="rml-study-material", search_cap=40000,
         short="RML Clinical Psychology, from scratch",
         blurb="The whole RML MA Clinical Psychology (CET-166) subject syllabus taught from zero across 12 sections, tuned to how the RML paper actually behaves: ICD-deep abnormal, who-developed-which-therapy and the acronyms, Indian psychology past and present, and the five carrying domains (stats, research methods, social, clinical, personality and developmental). Every theorist named in full, every test names its author, every therapy names its founder."),
    # --- SGT ---
    dict(slug="sgt-study-material", shelf="sgt", kind="note", src="sgt-study-material", search_cap=40000,
         short="SGT Clinical Psychology, from scratch",
         blurb="SGT publishes no syllabus, so this teaches the general-psychology core its MA Clinical entrance actually samples, taught from zero across fourteen chapters: biopsychology, developmental, abnormal and clinical, assessment and testing, psychotherapy and counselling, statistics and research methodology, general awareness (history and schools), and full stand-alone chapters on learning and conditioning, memory and cognition, motivation and emotion, social psychology, personality, and intelligence. Every theorist named in full, every test names its author, every therapy names its founder, plus a two-stage attack plan and an interview brief for the second gate."),
    # --- Quick Reference ---
    dict(slug="concepts", shelf="reference", kind="merged",
         short="Effects, Theories & Originators",
         blurb="Every named effect, phenomenon, theory, complex and 'who originated what', one cross-referenced lookup."),
    dict(slug="lookalikes", shelf="reference", kind="note", src="differentiators",
         short="Lookalikes",
         blurb="Confusable term pairs side by side, the fast way to stop mixing up the ones that look alike."),
    dict(slug="textbook", shelf="reference", kind="note", src="textbook",
         short="The Complete Textbook",
         blurb="The whole syllabus on one page, the single-scroll cram reference when you want everything at once."),
    # --- Mocks & Weak Spots ---
    dict(slug="mocks", shelf="mocks", kind="merged",
         short="Mock Debriefs & Weak-Spot Fixes",
         blurb="Every mock debrief reorganised by weak spot, the misses that recurred and exactly how to fix them."),
    # --- Study with Psycho Didi (the 127-page MPhil Clinical / UGC NET JRF set, chapter by chapter) ---
    dict(slug="psycho-didi-history", shelf="psychodidi", kind="note", src="psycho-didi-history",
         short="History of Psychology",
         blurb="The Western timeline from the first course and Wundt's lab to positive psychology, the Greek theorists and 17th-century philosophers, every school with its founder, plus the history of psychology and clinical psychology in India and the Indian systems."),
    dict(slug="psycho-didi-research", shelf="psychodidi", kind="note", src="psycho-didi-research",
         short="Research & Statistics",
         blurb="Research designs and sampling, reliability and validity, distributions and hypothesis testing, and the parametric vs non-parametric test families, laid out in comparison tables."),
    dict(slug="psycho-didi-biology", shelf="psychodidi", kind="note", src="psycho-didi-biology",
         short="Biological Basis of Behaviour",
         blurb="Neuron structure and the action potential, neurotransmitters and their disorders, CNS/PNS, brain anatomy and the limbic system, the cranial nerves, the endocrine system and the autonomic nervous system."),
    dict(slug="psycho-didi-psychopathology", shelf="psychodidi", kind="note", src="psycho-didi-psychopathology", search_cap=40000,
         short="Psychopathology",
         blurb="The core clinical chapter: MSE and classification, then every DSM-5 group disorder by disorder with duration cutoffs and criteria, the named/eponymous and culture-bound syndromes, and a psychopharmacology reference, with the classic differential-diagnosis traps flagged."),
    dict(slug="psycho-didi-testing", shelf="psychodidi", kind="note", src="psycho-didi-testing", search_cap=40000,
         short="Psychological Testing",
         blurb="Intelligence, personality, projective and neuropsychological tests paired to their authors, age ranges and what they measure, plus reliability and validity types, test construction, norms and IQ classification ranges."),
    dict(slug="psycho-didi-interventions", shelf="psychodidi", kind="note", src="psycho-didi-interventions",
         short="Psychological Interventions",
         blurb="Every therapy family from psychodynamic and behavioural to CBT's three waves, humanistic/existential, gestalt and TA, each technique tied to its founder, with the transference, desensitisation and Beck-vs-Ellis confusables called out."),
    dict(slug="psycho-didi-health", shelf="psychodidi", kind="note", src="psycho-didi-health",
         short="Health, Ethics & Laws",
         blurb="Stress models and coping, health-behaviour models, then the ethical principles, informed consent and confidentiality, and the Indian mental-health legislation (Mental Healthcare Act 2017, RCI, RPWD)."),
    dict(slug="psycho-didi-cognitive", shelf="psychodidi", kind="note", src="psycho-didi-cognitive", search_cap=40000,
         short="Cognitive Psychology",
         blurb="Sensation and perception, attention models, the memory stores and forgetting, learning, language, thinking and problem solving, and reasoning and decision-making, each named model tied to its theorist."),
    dict(slug="psycho-didi-personality", shelf="psychodidi", kind="note", src="psycho-didi-personality",
         short="Personality & Motivation",
         blurb="Psychodynamic, trait, type, humanistic and social-learning theories of personality, each with its theorist, plus the motivation and emotion theories (James-Lange, Cannon-Bard, Schachter-Singer, Maslow, McClelland)."),
    dict(slug="psycho-didi-developmental", shelf="psychodidi", kind="note", src="psycho-didi-developmental",
         short="Developmental Psychology",
         blurb="The stage theories as tables (Piaget, Erikson, Kohlberg, Freud's psychosexual) with age ranges, plus Vygotsky, attachment, prenatal and physical development, language development and ageing."),
    dict(slug="psycho-didi-social", shelf="psychodidi", kind="note", src="psycho-didi-social",
         short="Social Psychology",
         blurb="Attitudes and attribution, conformity, obedience and group processes, prejudice, prosocial behaviour and aggression, with each classic study pinned to its researcher (Asch, Milgram, Festinger, Latané & Darley)."),
    dict(slug="psycho-didi-cheatsheets", shelf="psychodidi", kind="note", src="psycho-didi-cheatsheets", search_cap=40000,
         short="Cheat Sheets",
         blurb="The rapid-revision recall bank: who-did-what for theories, tests, therapies and experiments, the named effects, a compressed DSM table and the full discipline timeline, all as scannable tables."),
    # --- Interview Prep ---
    # generated from the Name Lock viva cards (cv, dim, jss, sjc) for the 10 Dec 2026 DIMHANS interview
    dict(slug="dimhans-interview", shelf="interview", kind="merged", search_cap=40000,
         short="DIMHANS Interview: Concepts to Say",
         blurb="For the DIMHANS interview on Thu 10 Dec: 215 concept questions a hospital panel asks, each with an answer to say out loud, the key facts, the trap and the follow-up they push with. Core concepts and the MSE, disorders and how to tell them apart, the causal models, therapies, tests (Indian ones included), hospital and addiction tools, Karnataka's DMHP, Manochaitanya and Tele-MANAS, the RCI and MHCA 2017 sections, personality, learning, the brain, and the definitions bank. Drill mode hides every answer."),
    dict(slug="manipal-viva", shelf="interview", kind="merged", search_cap=40000, site="manipal-viva",
         short="The Full Manipal Viva Sheet",
         blurb="All 179 viva questions with the model answer written word for word, in the order a clinical psychology panel actually walks through them: openers, the Definitions Bank, core definitions, MSE and assessment, psychometrics, psychopathology, therapy schools, ethics, research and the dissertation, and the closing questions. The Definitions Bank is the general-concept section, 29 of them, personality through conformity, each one as a single-line definition with the theorist attached and the follow-up they always push with. Every answer is built to one shape, definition then theorist then example then stop, because that is what gets marked in an oral. Drill mode hides every answer so you can say it out loud first and tap the card to check yourself."),
    # old prep-site interview pages, moved here 3 Dec 2026 (kind "page")
    dict(slug="dissertation", shelf="interview", kind="page", src="dissertation",
         short="Your Dissertation: Interview Prep Sheet",
         blurb="Built off your final draft: the 30-second pitch, why these scales, why Spearman and logistic regression, your real findings and numbers, the hypothesis scorecard, limitations, ethics, and where people fumble."),
    dict(slug="dissertation-spoken", shelf="interview", kind="page", src="dissertation-spoken", keep_js=True,
         short="Dissertation: Answers to Say",
         blurb="The 10 questions a panel asks about your dissertation, each with an answer to say out loud: variables, hypotheses, findings, Shapiro-Wilk, Spearman, binary and ordinal logistic, Wald, and reading B, p, CIs and odds ratios."),
    dict(slug="dissertation-results", shelf="interview", kind="page", src="dissertation-results", keep_js=True,
         short="Dissertation: Results Revision",
         blurb="Your Results chapter reorganised by the ten proposed hypotheses, why each analysis was used, and what still needs checking."),
    dict(slug="dissertation-hypotheses", shelf="interview", kind="page", src="dissertation-hypotheses", keep_js=True,
         short="Dissertation: Ten Proposed Hypotheses",
         blurb="Non-directional wording for your original questions, how the original seven map onto them, and what to confirm before using them."),
    dict(slug="interview-brief", shelf="interview", kind="page", src="interview-brief", keep_js=True,
         short="Therapy Answer and Dissertation Brief",
         blurb="A first-person answer to \"what techniques did you use in therapy?\" from your YourDOST records, plus a very short revision card on the dissertation."),
    dict(slug="personality-viva", shelf="interview", kind="page", src="personality-viva", keep_js=True,
         short="Personality: the Whole Answer",
         blurb="The long version of the personality viva card: the Allport line word for word, trait vs type, nomothetic vs idiographic, ten theorists in order, the person-situation debate, biology, measurement, your dissertation hook and the traps."),
    dict(slug="therapy-style", shelf="interview", kind="note", src="therapy-style",
         short="Your Therapeutic Style",
         blurb="Interview-ready profile built only from your own YD sessions: 14 named techniques with the real mechanics, the most-difficult-case walkthrough, and answers you can give out loud."),
    dict(slug="st-johns", shelf="interview", kind="page", src="st-johns", keep_js=True,
         short="St John's: Paper and Interview",
         blurb="St John's M.Clin.Psy (25 Nov): the 14-day plan, the paper and Mocks 1 and 2, what the panel marks, the interview cards with Drill mode, and the day itself."),
    dict(slug="jss-interview", shelf="interview", kind="page", src="jss-interview", keep_js=True,
         short="JSS Interview Prep",
         blurb="JSS Mysuru viva (27 to 28 Oct): what goes wrong in an interview and the fix, openers, dissertation pushes, your clinical work, case vignettes, ethics, RCI and MHCA, first-sentence viva concepts, and your questions for them."),
    dict(slug="manipal-interview", shelf="interview", kind="page", src="manipal", keep_js=True,
         short="Manipal: Interview and Departmental Test",
         blurb="Manipal MAHE M.A. Clinical Psychology session (7 Aug 2026, MS Teams): model answers built from your M.Sc, your dissertation and your YourDOST clients, plus the departmental test."),
    # closed cycles, moved 3 Dec 2026 (shown on the Archive shelf, see app.js)
    dict(slug="rml-task", shelf="rml", kind="page", src="rml",
         short="The RML Task: Syllabus, Depth, Timeline",
         blurb="RML / ABVIMS MA Clinical Psychology through GGSIPU: the full syllabus with a prep section, the depth the entrance goes to, what the forums say, and the timeline. Carries the 23 Nov correction that CET-166 never led to RML."),
    dict(slug="rml-2020-cutoff", shelf="rml", kind="page", src="rml-2020-cutoff", keep_js=True,
         short="RML 2020: Top Score and Cut-off",
         blurb="Off GGSIPU's full mark-wise merit list for code 157 in 2020: all 426 candidates, the top score (360 / 400), the cut-off (344), and a converter that puts your mock score on the real 2020 scale."),
    dict(slug="rml-2020-nine", shelf="rml", kind="page", src="rml-2020-nine", keep_js=True,
         short="RML 2020: the Nine You Missed",
         blurb="The nine questions you missed on the real RML 2020 paper, each taken apart: the answer, why your pick pulled you, every option settled, plus a social-work primer from scratch."),
    dict(slug="amity-task", shelf="amity", kind="page", src="amity",
         short="The Amity Task: Jaipur and Noida",
         blurb="The one-page brief for both Amity campuses: full syllabus, PYQ depth off the paper you sat, what the forums say, the timeline, and the interview."),
    dict(slug="amity-study-pack", shelf="amity", kind="page", src="amity-study-pack",
         short="Amity Entrance Study Pack",
         blurb="Aimed at the Amity MA Clinical entrance: the topic patterns people reported, the English and aptitude part, and the interview."),
    dict(slug="amity-syllabus", shelf="amity", kind="page", src="amity-syllabus",
         short="Amity Jaipur: the Full MA Syllabus",
         blurb="The official Amity (AIBAS) MA Clinical / Counselling syllabus, topic by topic across both years."),
    dict(slug="rml-2020-wrong", shelf="rml", kind="page", src="rml-2020-wrong", keep_js=True,
         js=["data.js", "/sihan-met-flashcards/take/data-fig.js?v=20261121-fig"],
         short="RML 2020: Your 364, and the Nine Behind It",
         blurb="Whether your 364 was the x4 conversion or the result screen's own number, settled with the arithmetic, and the nine questions you missed, pulled off this device, each with the full answer and the trap."),
    dict(slug="sgt-plan", shelf="sgt", kind="page", src="sgt-plan", keep_js=True,
         css="site-parts.css", drop=[TOPBAR, SW_REG],
         short="SGT: the 6-Day Battle Plan",
         blurb="The SGT plan for 5 to 11 July: one spine instead of ten resources, the day-by-day blocks, the trap log and a checklist that saves on this device."),
    dict(slug="pinel-figures", shelf="depth", kind="page", src="pinel-figures", keep_js=True,
         short="Pinel Diagram Atlas",
         blurb="Every diagram and table in Pinel and Barnes, Biopsychology 11e, lifted straight out of the book and laid out chapter by chapter, each tagged with its sub-section in the full-depth book. Search by caption, section or figure number; tap to open full size."),
]

# Sihan, 30 Dec 2026: "clear the duplicates", keep the better version. Both copies were checked against the real book
# (~/sihan-fx/dupes/*.md); the Textbooks copy won each time. The Notes copy keeps its slug, so old links and marks work.
DOUBLES = {"pinel": "Biopsychology (Pinel)", "eysenck": "Cognitive Psychology (Eysenck and Keane)", "abnormal-barlow-durand": "Abnormal Psychology (Barlow and Durand)",
           "dsm5tr": "DSM-5-TR", "statistics": "Statistics and Research Methods", "research-stats": "Statistics and Research Methods", "unit4-biopsych": "Biopsychology (Pinel)"}
for b in BOOKS:
    if b["slug"] in DOUBLES:
        b["shelf"] = "doubles"
        b["blurb"] = "Archived 30 Dec 2026. Read %s in Textbooks instead: it is fuller, and the mistakes found in this copy are fixed there. %s" % (DOUBLES[b["slug"]], b["blurb"])

GATE_STYLE = "html.gate-locked body{display:none!important}"

def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()

def rebase_links(content, src_dir, out_dir=OUT_CONTENT):
    """A copied page's relative links point from its own folder; re-point them
    from out_dir, where the copy is served, so they still reach the same pages."""
    def fix(m):
        url = m.group(2)
        if not url or re.match(r"[#/$?]|[a-z][a-z0-9+.-]*:", url, re.I):
            return m.group(0)
        path, rest = re.match(r"([^?#]*)(.*)", url, re.S).groups()
        new = os.path.relpath(os.path.join(src_dir, path), out_dir).replace(os.sep, "/")
        if path.endswith("/"):
            new += "/"
        return '%s="%s%s"' % (m.group(1), new, rest)
    return re.sub(r'\b(href|src)="([^"]*)"', fix, content)

def extract_note(html_text, keep_js=False):
    """For passthrough notes: return (title, styles, content_html, plain).
    keep_js keeps the page's own inline scripts (Drill mode, tick boxes, copy
    buttons); site scripts loaded by src and the gate line are still dropped."""
    styles = []
    for m in re.finditer(r"<style[^>]*>(.*?)</style>", html_text, re.S | re.I):
        css = m.group(1)
        if GATE_STYLE in css:
            continue
        styles.append(css)
    bm = re.search(r"<body[^>]*>(.*)</body>", html_text, re.S | re.I)
    body = bm.group(1) if bm else html_text
    if keep_js:
        body = re.sub(r"<script[^>]*\bsrc=[^>]*>.*?</script>", "", body, flags=re.S | re.I)
        body = re.sub(r"<script[^>]*>\s*document\.documentElement\.classList\.add\(\"gate-locked\"\)\s*</script>",
                      "", body, flags=re.S | re.I)
    else:
        body = re.sub(r"<script[^>]*>.*?</script>", "", body, flags=re.S | re.I)
    body = re.sub(r"<style[^>]*>.*?</style>", "", body, flags=re.S | re.I)
    body = re.sub(r"<noscript[^>]*>.*?</noscript>", "", body, flags=re.S | re.I)
    body = re.sub(r"<nav[^>]*>.*?</nav>", "", body, count=1, flags=re.S | re.I)
    body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
    body = re.sub(r'<button[^>]*id="(pwaInstallBtn|forceSyncBtn)"[^>]*>.*?</button>',
                  "", body, flags=re.S | re.I)
    bs = body.strip()
    m = re.match(r'<div\s+class="wrap"\s*>', bs, re.I)
    if m:
        inner = bs[m.end():]
        # the wrap's own closing tag, not a "</div>" inside a kept script
        masked = re.sub(r"<script[^>]*>.*?</script>", lambda s: " " * len(s.group(0)), inner, flags=re.S | re.I)
        ci = masked.rfind("</div>")
        if ci != -1:
            inner = inner[:ci] + inner[ci + len("</div>"):]
        body = inner
    else:
        body = bs
    tm = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S | re.I)
    title = strip_tags(tm.group(1)) if tm else None
    plain = strip_tags(re.sub(r"<script[^>]*>.*?</script>", " ", body, flags=re.S | re.I))
    return title, "\n".join(styles), body.strip(), plain

# A prep-site reading page that moved into the Library (kind "page"): the
# original stays where it was, as this book's source and its archive copy, and
# a redirect at the top of its <head> sends visitors to the chapter instead.
# site= on a merged book: an old prep-site page whose content now lives in that book
MOVED = {(b["src"] if b["kind"] == "page" else b["site"]): b["slug"]
         for b in BOOKS if b["kind"] == "page" or b.get("site")}
REDIRECT_MARK = "data-library-redirect"

def redirect_block(slug, src):
    url = "../" * (src.count("/") + 1) + "notes-app/#/read/" + slug
    return ('<!-- library-redirect: this page now lives in the Library. It is kept here as the source of the\n'
            '     Library chapter "%s" and as the archive copy, and bounces on load. Edit it here, then run\n'
            '     notes-app/build_app.py. -->\n'
            '<script %s>location.replace("%s"+(location.hash.length>1?"?at="+location.hash.slice(1):""));</script>\n'
            '<noscript><meta http-equiv="refresh" content="0;url=%s"></noscript>\n') % (slug, REDIRECT_MARK, url, url)

def ensure_redirect(path, slug, src):
    raw = open(path, encoding="utf-8").read()
    if REDIRECT_MARK in raw:
        return
    m = re.search(r"<head[^>]*>\n?", raw, re.I)
    raw = raw[:m.end()] + redirect_block(slug, src) + raw[m.end():]
    open(path, "w", encoding="utf-8").write(raw)

def relink_moved(content):
    """A link to a moved page opens its Library chapter (same app, no bounce)."""
    def fix(m):
        slug = MOVED.get(m.group(1))
        if not slug:
            return m.group(0)
        return 'href="../#/read/%s%s"' % (slug, "?at=" + m.group(2) if m.group(2) else "")
    return re.sub(r'href="(?:(?:\.\./)+|/sihan-met-flashcards/)([a-z0-9-]+(?:/[a-z0-9-]+)?)/(?:index\.html)?(?:#([^"]*))?"',
                  fix, content)

READER_TMPL = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title} — Library</title>
<link rel="stylesheet" href="../../notes-style.css">
<link rel="stylesheet" href="/sihan-met-flashcards/notes/term-popover.css">
<link rel="stylesheet" href="../book.css">
<link rel="stylesheet" href="../reader.css">{extra_css}
<style>
{styles}
</style>
</head>
<body class="nfe-reader">
<article class="wrap nfe-article">
{content}
</article>
<script src="/sihan-met-flashcards/notes/term-popover.js" defer></script>
</body>
</html>
"""

def main():
    os.makedirs(OUT_CONTENT, exist_ok=True)
    # wipe old content pages (the previous 44-chapter build); we rebuild fresh
    for fn in os.listdir(OUT_CONTENT):
        if fn.endswith(".html"):
            os.remove(os.path.join(OUT_CONTENT, fn))

    built = []
    for b in BOOKS:
        slug = b["slug"]
        if b["kind"] == "merged":
            with open(os.path.join(MERGED, slug + ".html"), encoding="utf-8") as f:
                content = f.read().strip()
            styles = ""
            tm = re.search(r"<h1[^>]*>(.*?)</h1>", content, re.S | re.I)
            title = strip_tags(tm.group(1)) if tm else b["short"]
            # a book's own <style> block is not text (word count, search snippet)
            plain = strip_tags(re.sub(r"<style[^>]*>.*?</style>", " ", content, flags=re.S | re.I))
            if b.get("site"):
                ensure_redirect(os.path.join(SITE, b["site"], "index.html"), slug, b["site"])
        else:  # passthrough note, or a moved prep-site page
            src = b["src"]
            if b["kind"] == "page":
                p = os.path.join(SITE, src, "index.html")
                ensure_redirect(p, slug, src)
            else:
                p = os.path.join(NOTES, src, "index.html")
                if not os.path.isfile(p):
                    p = os.path.join(NOTES, src + ".html")
            with open(p, encoding="utf-8") as f:
                raw = f.read()
            for pat in b.get("drop", []):
                raw = re.sub(pat, "", raw, count=1, flags=re.S)
            title, styles, content, plain = extract_note(raw, keep_js=b.get("keep_js", False))
            content = "".join('<script src="%s"></script>\n' % s for s in b.get("js", [])) + content
            content = rebase_links(content, os.path.dirname(p))
            # drill cards answer to a tap, so a tap on one must not turn the page
            content = content.replace('<div class="qa"', '<div class="qa" data-notap')
            if not title:
                title = b["short"]
        content = relink_moved(content)

        extra_css = ('\n<link rel="stylesheet" href="../%s">' % b["css"]) if b.get("css") else ""
        out = READER_TMPL.format(title=html.escape(title), styles=styles, content=content, extra_css=extra_css)
        with open(os.path.join(OUT_CONTENT, slug + ".html"), "w", encoding="utf-8") as f:
            f.write(out)

        words = len(plain.split())
        # reference/glossary books carry their searchable terms past the usual
        # 6000-char window, so let a book opt into a longer search snippet.
        cap = b.get("search_cap", 6000)
        built.append(dict(
            slug=slug, title=title, short=b["short"], blurb=b["blurb"],
            shelf=b["shelf"], words=words, minutes=max(1, round(words / 220)),
            text=plain[:cap],
        ))

    # the day each book was added, for its New label (kept from the last build; a new book gets today)
    try:
        with open(os.path.join(ROOT, "manifest.json"), encoding="utf-8") as f:
            added = {c["slug"]: c.get("added") for s in json.load(f)["shelves"] for c in s["chapters"]}
    except FileNotFoundError:
        added = {}
    for c in built:
        c["added"] = added.get(c["slug"]) or time.strftime("%Y-%m-%d")

    # assemble shelves
    shelves = []
    for key, name, subtitle, ga, gb in SECTIONS:
        items = [c for c in built if c["shelf"] == key]
        if not items:
            continue
        shelves.append(dict(
            key=key, name=name, subtitle=subtitle, accent=ga, grad=[ga, gb],
            chapters=[{k: c[k] for k in ("slug", "title", "short", "blurb", "words", "minutes", "added")}
                      for c in items],
        ))

    total_words = sum(c["words"] for c in built)
    manifest = dict(name="Library", chapters=len(built),
                    words=total_words, shelves=shelves)
    with open(os.path.join(ROOT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)

    search = [{"slug": c["slug"], "title": c["title"], "section": c["shelf"], "text": c["text"]}
              for c in built]
    with open(os.path.join(ROOT, "search-index.json"), "w", encoding="utf-8") as f:
        json.dump(search, f, ensure_ascii=False)

    # stamp SW cache
    h = hashlib.md5()
    h.update(json.dumps(manifest, sort_keys=True).encode())
    for fn in sorted(os.listdir(OUT_CONTENT)):
        with open(os.path.join(OUT_CONTENT, fn), "rb") as f:
            h.update(f.read())
    stamp = h.hexdigest()[:10]
    sw_path = os.path.join(ROOT, "sw.js")
    if os.path.isfile(sw_path):
        sw = open(sw_path, encoding="utf-8").read()
        sw = re.sub(r'var CACHE = "[^"]*";',
                    f'var CACHE = "library-{stamp}";', sw)
        open(sw_path, "w", encoding="utf-8").write(sw)
        print(f"stamped sw cache: library-{stamp}")

    # the full-text index behind "Search every book" (search-index.json above is capped)
    import build_search
    build_search.main()

    print(f"built {len(built)} books across {len(shelves)} shelves, {total_words:,} words")
    for sh in shelves:
        print(f"  {sh['name']:24s} {len(sh['chapters'])} books")

if __name__ == "__main__":
    main()
