#!/usr/bin/env python3
"""The case history tick list's "how to ask, how to report" boxes: course/hx.js.
Kannada comes from kannada.json (the checked phrasebook) wherever it has the question: P(section, start of the English,
which sentences). N(...) lines are not in the phrasebook; they were written for this list on 31 Dec 2026.
Every key below must be a line of HX in main.js, and every HX line needs one.
Run: python3 course/hx.py, then bump CACHE in sw.js."""
import json, pathlib, re

D = pathlib.Path(__file__).resolve().parent
KN = {s["id"]: s["items"] for s in json.loads((D / "kannada.json").read_text())["sections"]}


def P(sec, start, pick=None, who=""):
    hit = [r for r in KN["kn-" + sec] if r["en"].startswith(start)]
    if len(hit) != 1:
        raise SystemExit("%s: %d lines start with %r" % (sec, len(hit), start))
    r, o = hit[0], {}
    n = len(re.split(r"(?<=[?.]) ", r["kn"]))
    for k in ("kn", "ro", "dw", "dwro"):
        if not r.get(k):
            continue
        p = re.split(r"(?<=[?.]) ", r[k])
        if pick is None:
            o[k] = r[k]
        elif len(p) == n:
            o[k] = " ".join(p[i] for i in pick)
        elif k in ("kn", "ro"):
            raise SystemExit("sentences differ: " + r["en"])
        else:
            print("no Dharwad line, sentences differ:", r["en"])
    return dict(o, who=who)


def N(kn, ro, who=""):
    return dict(kn=kn, ro=ro, who=who)


A = [0]
FAM = "To the family"
# The headings and their order follow the DIMHANS Out-Patient Brief Work-Up form and its Physical Examination Chart (1 Jan 2027).
# The lines under them come from Sihan's own case history format (9 handwritten pages, 31 Dec 2026). Added to those:
# age and sex, sleep to self-care, suicide and harm, substances by name, family illness, affect, cognition, judgment, insight.
X = {  # line: (questions, what to watch, ways to report it)
    "Name, age, sex": ([P("id", "What is your full name?", who="Name"), P("id", "How old are you?", A, "Age")], "", ["35-year-old man."]),
    "Top of the form: date, unit, hospital number": ([], "Nothing to ask. Copy the hospital number from the file. Worked up by is you. Fill in Discussed with after you talk to your senior.", []),
    "Marital status": ([P("id", "Are you married?", A)], "", ["Married."]),
    "Education, years studied": ([P("pers", "Up to which class")], "The form wants the years too. Leave out the years they repeated.", ["Studied till 10th, 10 years of education."]),
    "Occupation": ([P("id", "What work are you doing now?")], "", ["Works as a farmer."]),
    "Monthly income": ([P("id", "Roughly how much does the family earn")], "This asks for the whole family's income, so write that. Farmers may only know the yearly amount. Divide it by 12.", ["Family income is about 15,000 rupees a month."]),
    "Religion, language": ([P("id", "If you don't mind my asking", who="Religion"), P("id", "What language do you speak", A, "Language")], "", ["Hindu, speaks Kannada."]),
    "Place: urban or rural": ([P("id", "Which village", who="Place"), P("id", "Which taluk", who="Taluk, district")], "A village is rural, a town or city is urban.", ["Rural, from a village in Haveri district."]),
    "Who sent them here?": ([N("ನಿಮ್ಮನ್ನ ಇಲ್ಲಿಗೆ ಯಾರು ಕಳಿಸಿದ್ರು?", "nimmanna illige yaaru kalisidru?")], "The form gives: self, physician, neurologist, neurosurgeon, GP, others. Self means they came on their own or the family brought them.", ["Self.", "Referred by a GP."]),
    "Contact number": ([P("id", "Could you give me a mobile", who=FAM)], "The form wants the informant's number. Write whose it is.", []),
    "Name, relationship": ([P("id", "(To the patient) Who has come", who="To the patient"), P("id", "(To the informant) How are you related", who=FAM)], "", ["Informant: his wife."]),
    "How long they've known the patient": ([P("id", "(To the informant) How many years", who=FAM)], "", ["Has lived with him for 12 years and sees him every day."]),
    "Reliable? Enough information?": ([], "Nothing to ask. Judge it from how they talk: do they notice things, understand your questions, and seem concerned about the patient?",
        ["Information is reliable and adequate.", "Information is reliable but not adequate. She has lived with him for only 2 months."]),
    "Patient: what brings you here?": ([P("cc", "What is the trouble?")], "Write their own words, oldest complaint first.", ["Feels sad for 3 months, can't sleep for 1 month."]),
    "Family: what have you seen?": ([P("cc", "(To the family) Now you tell me", who=FAM)], "Write this separately from the patient's complaints.", ["Wife says: doesn't talk to anyone for 2 months, stopped work 1 month ago."]),
    "Since when? (each one)": ([P("cc", "Since when has this", A)], "", ["Low mood for 3 months, poor sleep for 1 month."]),
    "Last completely well": ([N("ನೀವು ಕೊನೆಯ ಸಲ ಪೂರ್ತಿ ಚೆನ್ನಾಗಿ ಇದ್ದಿದ್ದು ಯಾವಾಗ?", "neevu koneya sala poorti chennaagi iddiddu yaavaaga?")], "", ["He was well until 3 months ago."]),
    "Onset: sudden or slow": ([P("cc", "Did it start suddenly")], "", ["Onset was insidious, over about 3 months.", "Onset was acute, over 5 days."]),
    "Course: constant or in episodes": ([P("cc", "Does it come and go", who="Constant or not"), P("cc", "Since it started, is it", who="Better or worse")], "", ["Course is continuous, and getting worse."]),
    "Precipitating factors": ([P("cc", "Did anything happen shortly", who="Start with this"), P("cc", "Around that time, did anyone", who="Then ask")],
        "Check: money, family, relationship, job, legal trouble, recent childbirth, physical illness.", ["It started after a crop loss.", "No precipitating factor found."]),
    "Each complaint in detail": ([P("cc", "When does it get worse?", who="For each complaint"), P("cc", "(To the family) How was he/she before", who=FAM)], "Go one by one: when it started, how often, how bad, and what it stops them doing.", ["Sad most of the day, worse in the morning. Cries 2 to 3 times a week. Has stopped meeting friends."]),
    "Biological: sleep, appetite, weight": ([P("bio", "How has your sleep", who="Sleep"), P("bio", "How is your appetite?", A, "Appetite"), P("bio", "Has your weight", A, "Weight")], "", ["Sleep and appetite are reduced. Lost 4 kg in 2 months."]),
    "Social: work, self-care": ([P("cc", "Since this started, are you able", who="Work"), P("bio", "Do you bathe every day?", A, "Bathing")], "", ["Stopped going to work 1 month ago. Bathes only when told."]),
    "Low or very high mood": ([P("dep", "For most of the day", A, "Low"), P("mania", "Has there been a time", who="High")], "", ["Sad most of the day for 3 months. Never had a high mood phase."]),
    "Voices, suspicion": ([P("psy", "Do you sometimes hear", who="Voices"), P("psy", "Do you feel someone is trying to harm", A, "Suspicion")], "", ["Hears voices when alone. Feels his neighbours want to harm him.", "No voices or suspicion."]),
    "Suicidal thoughts, self-harm": (
        [P("risk", "When people feel very low", who="Start with this"), P("risk", "Have you had thoughts of dying", who="Then ask"), P("risk", "Have you thought about when", who="If yes"),
         N("ನಿಮಗೆ ನೀವೇ ಗಾಯ ಮಾಡ್ಕೊಂಡಿದ್ದೀರಾ?", "nimage neeve gaaya maadkondiddeeraa?", "Self-harm")],
        "Any yes: tell your senior before they leave.", ["Has thoughts of dying. No plan, no attempt.", "No suicidal thoughts when asked."]),
    "Harm to others": ([P("risk", "Have you had thoughts of hitting")], "Any yes: tell your senior before they leave.", ["No thoughts of harming others.", "Has thoughts of hitting his brother."]),
    "Fits, head injury, fever": ([P("past", "Have you ever had fits", A, "Fits"), P("past", "Have you ever had a head injury", who="Head injury"), N("ಇತ್ತೀಚೆಗೆ ಜ್ವರ ಬಂದಿತ್ತಾ?", "itteechege jvara bandittaa?", "Fever")], "", ["No fits, head injury or recent fever."]),
    "Legal: police or court case": ([N("ಪೊಲೀಸ್ ಕೇಸ್, ಕೋರ್ಟ್ ಕೇಸ್ ಏನಾದ್ರೂ ಇದೆಯಾ?", "polees kes, kort kes enaadroo ideyaa?")], "", ["No legal problems.", "Has a court case about land since 2024."]),
    "Negative history": ([], "Nothing new to ask. Write down what you asked about and they said no to.", ["No history of voices, suspicion, high mood phase, fits, head injury or substance use."]),
    "Treatment: medicines, dose, how long": ([P("cc", "What treatment", who="Treatment"), P("past", "Which medicines", who="Names"), P("past", "Are you still taking them?", who="Still taking them"), P("past", "Did the tablets cause", who="Side effects")],
        "Copy the name and dose from the strip or prescription. How taken means tablet or injection. Write ECT here too if it was for this episode.", ["On tablets for 2 months, takes them daily, no side effects.", "Stopped his tablets 1 month ago."]),
    "Temple or healer visits": ([P("past", "For this, did you go to a temple", who="Visits"), P("past", "What did they do there?", who="What was done")], "", ["Went to a temple twice for this. Was not beaten or tied up."]),
    "Same problem before?": ([P("past", "Has anything like this")], "", ["Same problem 2 years ago, lasted 3 months.", "This is the first time."]),
    "Fully well in between?": ([N("ನಡುವೆ ಪೂರ್ತಿ ಚೆನ್ನಾಗಿ ಇದ್ರಾ?", "naduve poorti chennaagi idraa?")], "", ["Fully well between episodes, went back to work.", "Never fully well after the first episode."]),
    "Past admissions, medicines, ECT": ([P("past", "Have you ever been admitted", who="Admission"), P("past", "Have you ever had shock", who="ECT")], "Only earlier episodes. Anything for this episode goes under Treatment in HOPI.", ["Admitted once, in 2024. Took tablets for 6 months. No ECT."]),
    "Past suicide attempts": ([P("risk", "Have you ever tried to end")], "", ["One attempt in 2023, swallowed tablets, was admitted.", "No past attempts."]),
    "Medical: BP, sugar, thyroid, surgery": ([P("past", "Do you have, or have you had, sugar", who="Illnesses"), P("past", "Have you had any operation", who="Surgery")], "", ["Has high BP, on tablets. No sugar or thyroid problem, no surgery."]),
    "Drug allergies": ([P("past", "Has any tablet or injection")], "", ["No known drug allergy."]),
    "Genogram: grandparents, parents, siblings": ([N("ನಿಮ್ಮ ಅಜ್ಜ ಅಜ್ಜಿ ಇದ್ದಾರಾ?", "nimma ajja ajji iddaaraa?", "Grandparents alive"), N("ನಿಮ್ಮ ಅಪ್ಪ ಅಮ್ಮ ಇದ್ದಾರಾ?", "nimma appa amma iddaaraa?", "Parents alive"), N("ನಿಮಗೆ ಅಣ್ಣ ತಮ್ಮ, ಅಕ್ಕ ತಂಗಿ ಎಷ್ಟು ಜನ?", "nimage anna tamma, akka tangi eshtu jana?", "Siblings")], "The form wants three generations: grandparents, parents, then the patient with brothers and sisters. Add the patient's children if there are any.", ["Second of 4 children. Both parents are alive."]),
    "Parents related by blood?": ([P("fam", "Were your parents related", who="Related"), P("fam", "How exactly were they related", who="If yes")], "", ["Parents are not blood relatives.", "Parents are first cousins."]),
    "Mental illness, suicide, alcohol": ([P("fam", "Has anyone in the family had a mental", A, "Mental illness"), P("fam", "Has anyone in the family taken", who="Suicide"), P("fam", "Does anyone in the family have a drinking", who="Alcohol")], "", ["Father drank daily. No mental illness or suicide in the family."]),
    "Who's at home, any conflict": ([P("id", "Who all live with you", who="At home"), P("fam", "Are there quarrels", who="Quarrels")], "", ["Lives with his wife, 2 children and mother. Quarrels often about money."]),
    "What the family thinks caused it": ([P("cc", "(To the family) What do you think", who=FAM)], "", ["Family thinks it is because of black magic."]),
    "Birth, milestones": ([P("child", "Was it a normal delivery", who="To the mother"), P("child", "When did the baby hold", [1], "To the mother")], "", ["Normal delivery. Sat and walked on time.", "Birth details not known."]),
    "Childhood: night terrors, sleep walking, breath holding": (
        [N("ಚಿಕ್ಕವರಿದ್ದಾಗ ರಾತ್ರಿ ನಿದ್ದೇಲಿ ಹೆದ್ರಿ ಕಿರುಚ್ತಿದ್ರಾ?", "chikkavariddaaga raatri niddeli hedri kiruchtidraa?", "Night terrors"), N("ನಿದ್ದೇಲಿ ಓಡಾಡ್ತಿದ್ರಾ, ಮಾತಾಡ್ತಿದ್ರಾ?", "niddeli odaadtidraa, maataadtidraa?", "Sleep walking, sleep talking"),
         N("ಅಳುವಾಗ ಉಸಿರು ಕಟ್ಟಿ ಹೋಗ್ತಿತ್ತಾ?", "aluvaaga usiru katti hogtittaa?", "Breath holding")], "These are the neurotic traits. The family may know better.", ["Used to walk in his sleep till age 8. No other neurotic traits."]),
    "Childhood: inattention, fighting, bullying": (
        [N("ಸ್ಕೂಲಲ್ಲಿ ಗಮನ ಇಟ್ಟು ಕೂರ್ತಿದ್ರಾ?", "skoolalli gamana ittu koortidraa?", "Attention"), N("ಚಿಕ್ಕವರಿದ್ದಾಗ ಬೇರೆ ಮಕ್ಕಳ ಜೊತೆ ಜಗಳ ಆಡ್ತಿದ್ರಾ, ಹೊಡೀತಿದ್ರಾ?", "chikkavariddaaga bere makkala jote jagala aadtidraa, hodeetidraa?", "Fighting, bullying"),
         N("ಕದಿಯೋದು, ಸ್ಕೂಲ್ ತಪ್ಪಿಸೋದು ಇತ್ತಾ?", "kadiyodu, skool tappisodu ittaa?", "Stealing, skipping school")], "These are the externalizing symptoms.", ["No externalizing symptoms in childhood."]),
    "Childhood health: infections, fits, chorea": ([N("ಚಿಕ್ಕವರಿದ್ದಾಗ ಏನಾದ್ರೂ ದೊಡ್ಡ ಕಾಯಿಲೆ, ಫಿಟ್ಸ್ ಬಂದಿತ್ತಾ?", "chikkavariddaaga enaadroo dodda kaayile, fits bandittaa?")], "Chorea means jerky movements they can't control.", ["No major illness or fits in childhood."]),
    "School": ([P("pers", "Up to which class", who="Studies"), P("pers", "Why did you stop studying?", who="Why they stopped")], "Age they started and finished, marks, any class repeated.", ["School from 6 to 16, average marks. Left after 10th because of money."]),
    "Work history": ([P("pers", "What work do you do now? What jobs", who="Jobs"), P("pers", "Why did you leave your last job?", who="Why they left")], "Age they started, jobs in order, if they liked them, and how often they changed.", ["Working since 17, same job for 10 years, happy with it."]),
    "Menstrual history, for women": ([P("pers", "Are your periods", who="Regular"), P("pers", "When was your last period?", who="Last period"), P("pers", "Have your periods stopped", who="Menopause"),
        N("ಎಷ್ಟು ದಿನ ಹೋಗುತ್ತೆ? ತುಂಬಾ ಹೊಟ್ಟೆ ನೋವು ಬರುತ್ತಾ?", "eshtu dina hogutte? tumbaa hotte novu baruttaa?", "Days, pain")], "Also write the age they started.", ["Started at 13. Regular, 4 days, no pain. Last one on 12 December."]),
    "Sexual history, in private": ([P("pers", "Now I will ask a few private", who="Say this first"), P("pers", "In the husband-wife", who="Then ask")], "Only if relevant, and never in front of the family.", ["Sexually active, no problems reported.", "Not asked today, no privacy."]),
    "Marriage": ([P("pers", "Are you married? At what age", who="Age at marriage"), P("pers", "Was the marriage arranged", who="Arranged or love"), P("fam", "Were your parents related", [1], "Blood relatives"), P("pers", "How is your relationship", who="How they get on"), P("pers", "Does anyone at home hit", who="Only when alone")],
        "", ["Married at 23, arranged, not blood relatives. Gets along with his wife. No violence at home."]),
    "Children": ([P("pers", "How many children")], "", ["2 children, aged 8 and 5, both healthy."]),
    "Habits: alcohol, tobacco, other drugs, last use": (
        [P("pers", "Do you have any habits", who="Any habit"), P("sub", "How much do you drink", A, "How much they drink"), P("sub", "For how many years", who="Since when"), P("sub", "When did you last drink", A, "Last drink"), P("sub", "How many beedis", A, "How much tobacco"), P("sub", "Have you ever smoked or eaten ganja", A, "Ganja")],
        "", ["Drinks 1 quarter daily for 5 years, last drink yesterday evening. No tobacco or ganja."]),
    "With family, friends, work": ([P("pmp", "Before this illness", who=FAM), P("pmp", "Did they mix well", who=FAM)], "", ["Before this, close to his family, had many friends and got on well at work."]),
    "Hobbies, interests": ([P("pmp", "What did they do in their free time", who=FAM)], "", ["Liked cricket and watching films."]),
    "Usual mood": ([P("pmp", "Were they usually cheerful", who=FAM)], "", ["Usually cheerful, mood was steady."]),
    "Character": ([P("pmp", "Did they get angry quickly", who="Anger"), P("pmp", "Did they worry a lot", who="Worry"), P("pmp", "Were they very strict", who="Strict"), P("pmp", "How religious", who="Religion")], "", ["Calm, responsible, not a worrier. Prayed daily."]),
    "Well adjusted?": ([P("pmp", "When problems came", who=FAM)], "", ["Well adjusted. Talked to his wife when he had problems.", "Found it hard to cope, drank when stressed."]),
    "Conscious, cooperative, oriented": ([], "Copy this whole chart from the doctor's notes. Write whose notes and the date. Don't fill in anything nobody checked.", ["Conscious, cooperative, oriented. General appearance: kempt."]),
    "Built, nourishment, height, weight, BMI": ([], "BMI is weight in kg divided by height in metres, and then by height again.", ["Moderately built and nourished. Height 165 cm, weight 60 kg, BMI 22."]),
    "P I C K L E": ([], "Circle a letter only if the doctor found it, and write the details below the row.", ["No pallor, icterus, cyanosis, koilonychia, lymphadenopathy or edema."]),
    "Pupils, fundus": ([], "The form prints FUNDS. It most likely means fundus, the back of the eye, so ask your senior. Leave it blank if nobody looked.", ["Pupils are equal and react to light. Fundus not examined."]),
    "Vitals: PR, RR, BP, temperature, SpO2": ([], "Write the unit next to each number. The form has no space for SpO2, so write it near RR.", ["PR 76 b/m, RR 16 cpm, BP 120/80 mmHg, temperature 98.4 \u00b0F, SpO2 99%."]),
    "CVS, RS, PA, genito-urinary": ([], "Write only the systems the doctor examined.", ["CVS: S1S2 heard. RS: air entry equal on both sides. PA: soft, not tender."]),
    "Neurological examination, tremor": ([], "Look for tremor, stiffness and restlessness too. They can be side effects of the tablets.", ["No focal neurological deficit. No tremor."]),
    "Identification marks": ([], "Two marks that don't change, like a birthmark. Write the size, which side, and where.", ["1. A 2 cm birthmark on the left elbow. 2. A dimple on the chin."]),
    "Injuries, reports, other details": ([], "For each injury: where, how big, new or old, and how it happened. Cuts or burns that may be self-harm: tell your senior.", ["No injuries. Blood reports dated 1 January are normal."]),
    "General appearance, behaviour": ([], "Nothing to ask, just look. Are they awake, do they follow you, are they cooperative? Check clothes, posture, eye contact and tics.", ["Conscious, follows questions, cooperative, kempt, good eye contact. No tics.", "Conscious, unkempt, hostile, poor eye contact."]),
    "Psychomotor activity": ([], "Nothing to ask. See how much and how fast they move.", ["Psychomotor activity is normal.", "Psychomotor activity is decreased. Sits still and answers slowly."]),
    "Speech": ([P("bio", "Tell me a little about what you do", who="Gets them talking")], "Listen for relevance, coherence, tone and tempo, and if they talk without being asked.", ["Spontaneous, relevant and coherent. Tone and tempo are normal.", "Speaks only when asked, softly and slowly, but relevant and coherent."]),
    "Thought": ([P("psy", "Do you feel someone is trying to harm", A, "Content: suspicion"), P("dep", "Do you feel 'I am of no use", who="Content: worthlessness"), P("ocd", "Do some thoughts keep", who="Possession: repeated thoughts"), P("psy", "Do you feel thoughts that are not", who="Possession: put in")],
        "You judge stream and form from how they talk. Write suicidal thoughts here too.", ["Stream and form normal. Believes his neighbours want to harm him, fully sure of it. No suicidal thoughts.", "Stream and form normal. No delusions, obsessions or suicidal thoughts."]),
    "Mood, affect": ([P("mse", "How are you feeling in your mind")], "Mood is what they say. Affect is what you see on the face.", ["Mood: sad, in his words. Affect: sad, matches what he says."]),
    "Perception": ([P("psy", "Do you sometimes hear", who="Hearing"), P("psy", "Do you see people", who="Seeing"), P("psy", "Do you hear it through your ears", who="If they hear voices")], "", ["Hears two men talking about him when no one is there.", "No illusions or hallucinations."]),
    "Orientation, attention, memory": (
        [P("mse", "What day of the week", who="Time"), P("mse", "Where are we now?", A, "Place"), P("mse", "Do you know who I am?", who="Person"), P("mse", "Take 3 away from 20", who="Attention, concentration"),
         P("mse", "I will say three words", who="Memory"), P("mse", "A few minutes ago", who="After 5 minutes")],
        "", ["Oriented to time, place and person. Attention and memory are intact.", "Didn't know the day. Recalled 1 of 3 words."]),
    "General information, abstract thinking": ([P("mse", "Who is the Prime Minister", who="Information"), P("mse", "Orange and banana", who="Abstract thinking"), P("mse", "A lie and a mistake", who="Abstract thinking")],
        "Write their actual answer, and their schooling next to it.", ["General information is adequate for his schooling. Abstract thinking is intact: orange and banana are both fruits."]),
    "Judgment": ([P("mse", "You are sitting in a cinema", who="Test"), P("mse", "What will you do after you go home", who="Personal")], "Social judgment is how they behave with you and others.", ["Test, social and personal judgment are intact."]),
    "Insight": ([P("mse", "Do you feel you have any illness?", A, "Illness"), P("mse", "Why do you think this is happening", who="Cause"), P("mse", "Do you feel you need treatment", who="Treatment")], "", ["Insight grade 1. Says nothing is wrong and refuses treatment.", "Insight grade 4. Knows he is ill and wants treatment, but not why it happened."]),
    "Anything I missed?": ([P("test", "Anything else?", A, "Anything else"), P("end", "Is there anything you want to ask", who="Any questions")], "", ["His wife adds that he stopped his tablets last month."]),
    "See patient and family separately": ([P("start", "(To the family) Could you please wait", who=FAM), P("cc", "(To the family) Now you tell me", who="Family, alone")], "", ["Seen separately. He says he doesn't drink, his wife says he drinks daily."]),
    "Any suicide or violence risk: tell your senior before they leave": (
        [P("risk", "If this thought comes strongly again", who="To the patient"), P("risk", "(To the family) Keep the crop", who=FAM)], "", ["He has suicidal thoughts with a plan. Please see him before he leaves."]),
}
for t, x in X.items():
    if len(x[0]) > 1 and not all(q["who"] for q in x[0]):
        raise SystemExit("no tag: " + t)

# lists from Sihan's own pages (the cut-offs, course types and 5 Cs are theirs, the plain meanings are ours)
LISTS = {
    "Reliable? Enough information?": ("The 5 Cs of reliability", [("Consistency", "the story stays the same each time"), ("Corroborative", "it matches what others or old records say"), ("Continuous", "it runs in order, without gaps"),
        ("Closeness", "how close they are to the patient"), ("Clarity", "it is clear and easy to follow")]),
    "Onset: sudden or slow": ("Which word to write", [("Sudden or abrupt", "under 48 hours"), ("Acute", "2 days to 2 weeks"), ("Subacute", "2 weeks to 2 months"), ("Insidious", "more than 2 months")]),
    "Course: constant or in episodes": ("Which word to write", [("Continuous", "never went away"), ("Episodic remittent", "comes in episodes, well in between"), ("Episodic with stable deficits", "something is left between episodes, and it stays the same"),
        ("Episodic with progressive deficits", "more is left after each episode"), ("Incomplete remission", "better, but some symptoms are left"), ("Complete remission", "all symptoms are gone"), ("Progressive and deteriorating", "keeps getting worse")]),
}
LINKS = {"Genogram: grandparents, parents, siblings": [("Genogram guide in Notes", "wk-geno")]}

# MSE lines: the words to write, in plain English, and where the Notes workup explains them (31 Dec 2026)
WORDS = {
    "General appearance, behaviour": ("mse-gab", [
        ("Kempt", "clean and neatly dressed. Unkempt is the opposite"), ("Comprehension", "follows what you ask"),
        ("Guarded", "careful, holds back answers"), ("Poor rapport", "hard to connect with them, they don't open up"), 
        ("Tics", "sudden, quick movements or sounds that repeat"), ("Hallucinatory behaviour", "smiles or mutters to themselves, looks around as if hearing someone"), ("Catatonic signs", "stays in odd postures, doesn't move or respond, or copies you")]),
    "Psychomotor activity": ("mse-gab", [
        ("Increased", "restless, can't sit still. Also called agitation"), ("Decreased", "moves and answers slowly. Also called retardation")]),
    "Speech": ("mse-speech", [
        ("Tone", "loud, soft, or flat"), ("Tempo", "fast or slow"), ("Prosody", "the rise and fall of the voice"),
        ("Not spontaneous", "talks only when asked"), ("Reaction time increased", "long gap before answering"), ("Pressure of speech", "fast, nonstop, hard to interrupt"), ("Poverty of speech", "very few words"),
        ("Irrelevant", "the answer doesn't fit the question"), ("Incoherent", "you can't make sense of it")]),
    "Thought": ("mse-thought", [
        ("Delusion", "a false belief they are fully sure of, that their own family or community doesn't share. Write what it is and how sure they are"), ("Persecutory", "someone wants to harm them"),
        ("Reference", "people or the TV are talking about them"), ("Grandiose", "they have special power, money or importance"), ("Obsession", "their own unwanted thought that keeps coming back, and they try to stop it"),
        ("Insertion, withdrawal, broadcasting", "thoughts are put in, taken out, or known to everyone"), ("Flight of ideas", "jumps fast from one topic to the next, with a small link"),
        ("Loosening of associations", "the ideas don't connect"), ("Thought block", "stops suddenly, mind goes blank")]),
    "Perception": ("mse-perc", [
        ("Auditory hallucination", "hears what no one else hears. Write what the voices say, how many, and how often"), ("Second person", "the voices talk to them"), ("Third person", "the voices talk about them"),
        ("Command", "the voices give orders. Ask if they obey, and tell your senior"), ("Visual hallucination", "sees what isn't there"), ("Pseudohallucination", "the voice or image is felt inside the head, not outside like a real one"), ("Illusion", "sees or hears a real thing wrongly, like a rope as a snake"),
        ("Only while falling asleep or waking up", "usually normal, so write when it happens")]),
    "Mood, affect": ("mse-mood", [
        ("Euthymic", "normal"), ("Elated", "much too happy"), ("Restricted", "shows less feeling than usual"), ("Blunted", "shows very little feeling"), ("Flat", "shows almost none"),
        ("Labile", "changes quickly, like crying then laughing"), ("Incongruent", "doesn't match what they say, like smiling about a death")]),
    "Orientation, attention, memory": ("mse-cog", [
        ("Disoriented to time", "gets the day, month or year wrong. Place and person are written the same way"), ("Attention not sustained", "loses track partway"), ("Immediate memory", "repeats it straight away"),
        ("Recent memory", "what they ate today, how they came here"), ("Remote memory", "marriage year, children's ages"), ("Clouded or drowsy", "not fully awake or aware. Tell your senior now"),
        ("Education", "always write it next to the results")]),
    "General information, abstract thinking": ("mse-cog", [
        ("Abstract", "gives the real link: both are fruits"), ("Functional", "says what you do with it: both are eaten"), ("Concrete", "says only what it looks like: both are round or have a skin")]),
    "Judgment": ("mse-cog", [
        ("Test judgment", "their answer to a made-up situation"), ("Social judgment", "how they behave with people here"), ("Personal judgment", "their plans for themselves"), 
    ]),
    "Insight": ("mse-insight", [
        ("Grade 1", "says nothing is wrong"),
        ("Grade 2", "half accepts it, and denies it at the same time"), ("Grade 3", "knows they are ill, but blames others, outside things or a body problem"), ("Grade 4", "knows they are ill from something unknown in them"),
        ("Grade 5", "knows it is a mental illness, but it changes nothing they do"), ("Grade 6", "truly understands it, and it changes how they live")]),
}
# short forms DIMHANS writes on the form (1 Jan 2027). Only the abbreviations: nothing from a filled form may come in here
ASK = ". Most likely this, ask your senior"
SHORT = {
    "Patient: what brings you here?": [("C/O", "complains of")],
    "Each complaint in detail": [("K/C/O", "known case of"), ("H/O", "history of")],
    "Negative history": [("N/H/O", "no history of")],
    "Medical: BP, sugar, thyroid, surgery": [("K/C/O", "known case of"), ("N/K/C/O", "not a known case of"), ("H/O", "history of"), ("N/H/O", "no history of"), ("T2DM", "type 2 diabetes, sugar"), ("HTN", "hypertension, high BP")],
    "Mental illness, suicide, alcohol": [("H/O", "history of"), ("N/H/O", "no history of"), ("ADS", "alcohol dependence syndrome")],
    "Birth, milestones": [("NVD", "normal vaginal delivery"), ("LSCS", "caesarean")],
    "Menstrual history, for women": [("LMP", "last menstrual period. Write the date")],
    "General appearance, behaviour": [("O/E", "on examination"), ("T/P/P", "time, place, person"), ("ETEC", "eye to eye contact" + ASK), ("N in a circle", "normal")],
    "Psychomotor activity": [("PMA", "psychomotor activity"), ("N in a circle", "normal")],
    "Speech": [("T/T/V", "tone, tempo, volume"), ("RT", "reaction time" + ASK), ("Rel, Coh", "relevant, coherent"), ("N in a circle", "normal")],
    "Perception": [("AH, VH", "auditory, visual hallucinations"), ("2PAH", "second person auditory hallucinations"), ("3PAH", "third person auditory hallucinations")],
    "Orientation, attention, memory": [("T/P/P", "oriented to time, place, person")],
    "Built, nourishment, height, weight, BMI": [("WC", "waist circumference"), ("HC", "head circumference, mostly for children" + ASK)],
    "P I C K L E": [("P, pallor", "pale inside the lower eyelids"), ("I, icterus", "yellow eyes, jaundice"), ("C, cyanosis", "blue lips or fingertips"), ("K, koilonychia", "spoon-shaped nails. Some places use K for clubbing, so ask your senior"),
        ("L, lymphadenopathy", "swollen lymph nodes"), ("E, edema", "swelling, mostly in the feet")],
    "Vitals: PR, RR, BP, temperature, SpO2": [("PR", "pulse rate, in beats a minute (b/m)"), ("RR", "breathing rate, in cycles a minute (cpm)"), ("SpO2", "oxygen in the blood"), ("RA", "room air, breathing without oxygen support")],
    "CVS, RS, PA, genito-urinary": [("CVS S1S2+", "heart: both sounds heard"), ("RS B/L AE+", "lungs: air entry on both sides"), ("P/A", "per abdomen"), ("NAD", "nothing abnormal found")],
    "Neurological examination, tremor": [("FND", "focal neurological deficit, like weakness on one side")],
}
# the icon on the MSE heading: a whole normal MSE to write from, and the links
MSE = dict(ask=[], see="Write only what you checked. Change any line that doesn't fit.", say=[], head="A normal MSE", words=[
    ("Appearance, behaviour", "Conscious, cooperative, kempt, eye contact maintained, rapport established."),
    ("Psychomotor activity", "Normal."),
    ("Speech", "Spontaneous, normal rate and volume, relevant and coherent."),
    ("Thought", "Stream and form normal. No delusions or obsessions. No suicidal or homicidal ideas."),
    ("Perception", "No hallucinations or illusions."),
    ("Mood", "Their own words, like \u201cI am fine\u201d."),
    ("Affect", "Euthymic, full range, reactive, congruent."),
    ("Cognition", "Oriented to time, place and person. Attention, concentration and memory intact. General information adequate, abstract thinking intact."),
    ("Judgment", "Test, social and personal judgment intact."),
    ("Insight", "Grade 1 to 6."),
    ("The short way", "Conscious, cooperative, oriented to T/P/P, kempt, ETEC made, rapport established. PMA normal. Speech: T/T/V and RT normal, relevant, coherent. Thought: no delusions. Perception: no hallucinations. Mood: euthymic."),
], links=[("MSE guide in Notes", "wk-mse"), ("A full MSE, written up", "mse-full")])

main = (D / "main.js").read_text()
src = re.search(r"var HX = (\[.*?\n  \]);", main, re.S).group(1)
lines = [t for g in json.loads(src) for t in g[1]]
if sorted(lines) != sorted(X):
    raise SystemExit("main.js and hx.py differ: %s" % (set(lines) ^ set(X)))
out = {t: dict(ask=[{k: v for k, v in q.items() if v} for q in a], see=s, say=r) for t, (a, s, r) in X.items()}
if list(WORDS) != next(g[1] for g in json.loads(src) if g[0] == "MSE"):
    raise SystemExit("WORDS and the MSE lines differ")
for t, (h, w) in LISTS.items():
    out[t].update(head=h, words=w)
for t, l in LINKS.items():
    out[t]["links"] = l
for t, w in SHORT.items():
    out[t]["short"] = w
for t, (at, w) in WORDS.items():
    out[t].update(head="Words to write", words=w, links=[("More in Notes", at)])
out["MSE"] = MSE
notes = (D.parent / "notes-app/content/mclinpsy-workup.html").read_text()
for x in out.values():
    for _, at in x.get("links", []):
        if 'id="%s"' % at not in notes:
            raise SystemExit("no such place in the workup: " + at)
(D / "hx.js").write_text("/* generated by course/hx.py */\nself.HXD = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
for t, x in out.items():
    print("\n" + t, *["  %s: %s || %s || %s" % (q.get("who", ""), q["kn"], q["ro"], q.get("dwro", "")) for q in x["ask"]], sep="\n")
